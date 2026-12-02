import {AccountError, type SubjectType} from './types'

/** A token minted by the auth gateway. `expiresAt` is epoch seconds. */
export type GatewayTokens = {
  userToken: string
  expiresAt: number
  userId: string
  /** Present on session creation/refresh; rotates on every refresh. */
  refreshToken?: string
}

export type RepositoryPermission = {
  /** Gateway resource id, `urc-<32 hex>`. */
  resourceId: string
  permissions: string[]
}

export type RelationshipChange = {
  repositoryId: string
  /** Token whose subject is a current owner of the repository. */
  actorToken: string
  subjectType: SubjectType
  subjectId: string
}

/**
 * The slice of the auth gateway this application uses: the gRPC session and
 * token APIs, and the internal-admin HTTP API for API keys and repository
 * relationships. Implementations map transport failures to AccountError.
 */
export interface GatewayPort {
  startAuthSession(clientState: string, redirectUri: string): Promise<{sessionCode: string; loginUrl: string}>
  /** Resolves null while the browser sign-in has not completed. */
  getAuthSession(sessionCode: string, clientState: string): Promise<GatewayTokens | null>
  refreshAuthSession(refreshToken: string): Promise<GatewayTokens | null>
  revokeAuthSession(refreshToken: string): Promise<void>
  setUserDisplayName(userToken: string, displayName: string): Promise<void>
  exchangeApiKey(apiKey: string): Promise<GatewayTokens>
  lookupUserPermissions(userToken: string): Promise<RepositoryPermission[]>
  /** Verifies a user token and returns its gateway subject (user id). */
  verifyUser(userToken: string): Promise<{userId: string}>

  issueApiKey(input: {serviceAccountId: string; displayName: string; lifetimeDays: number}): Promise<string>
  revokeApiKey(keyId: string): Promise<void>
  upsertRelationship(input: RelationshipChange & {relation: 'owner' | 'collaborator'}): Promise<void>
  removeRelationship(input: RelationshipChange): Promise<void>
}

const API_KEY_PATTERN = /^(lore_sk_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))\.[A-Za-z0-9_-]+$/

/** Extract the key id and a display prefix from a gateway-issued API key. */
export function parseApiKey(apiKey: string): {keyId: string; keyPrefix: string} {
  const match = API_KEY_PATTERN.exec(apiKey)
  if (!match) throw new AccountError('unavailable', 'The gateway returned an unrecognized API key format.')
  return {keyId: match[2], keyPrefix: `lore_sk_${match[2].slice(0, 8)}…`}
}

/** gRPC status codes this application distinguishes. */
const GRPC = {FAILED_PRECONDITION: 9, UNAUTHENTICATED: 16, PERMISSION_DENIED: 7, INVALID_ARGUMENT: 3, NOT_FOUND: 5} as const

/** Map a transport error from the gateway to a presentable AccountError. */
export function mapGatewayError(error: unknown, context: string): AccountError {
  if (error instanceof AccountError) return error
  const code = (error as {code?: unknown})?.code
  const details = (error as {details?: unknown})?.details
  if (code === GRPC.UNAUTHENTICATED || code === GRPC.PERMISSION_DENIED) {
    return new AccountError('forbidden', 'Your Lore session is no longer valid. Please reconnect your Lore identity.')
  }
  if (code === GRPC.INVALID_ARGUMENT) {
    return new AccountError('bad_request', typeof details === 'string' && details ? details : 'The gateway rejected the request.')
  }
  if (code === GRPC.FAILED_PRECONDITION) {
    return new AccountError('conflict', typeof details === 'string' && details ? details : 'The request conflicts with the current state.')
  }
  console.warn('[account:gateway] request failed', {context, code: typeof code === 'number' ? code : 'unknown'})
  return new AccountError('unavailable', 'The authorization service is temporarily unavailable. Please try again shortly.')
}

/** Map an internal-admin HTTP status from the gateway. */
export function mapAdminStatus(status: number, context: string): AccountError {
  if (status === 403) return new AccountError('forbidden', 'Only a current owner of this repository can change its access.')
  if (status === 400) return new AccountError('bad_request', 'The authorization service rejected the request.')
  console.warn('[account:gateway] admin request failed', {context, status})
  return new AccountError('unavailable', 'The authorization service is temporarily unavailable. Please try again shortly.')
}

/**
 * Defer building a gateway (which reads required environment variables) until
 * its first use, so pages that never touch the gateway work when it is not
 * configured.
 */
export function createLazyGateway(build: () => GatewayPort): GatewayPort {
  let instance: GatewayPort | undefined
  const resolve = (): GatewayPort => (instance ??= build())
  return new Proxy({} as GatewayPort, {
    get: (_target, property: string) => (...args: unknown[]) =>
      (resolve() as unknown as Record<string, (...input: unknown[]) => unknown>)[property](...args),
  })
}
