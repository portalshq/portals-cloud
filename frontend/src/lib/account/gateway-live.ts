import 'server-only'
import {createRequire} from 'node:module'
import path from 'node:path'
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import {
  mapAdminStatus,
  mapGatewayError,
  type GatewayPort,
  type GatewayTokens,
  type RelationshipChange,
  type RepositoryPermission,
} from './gateway'
import {AccountError} from './types'

const GRPC_TIMEOUT_MS = 10_000
const ADMIN_TIMEOUT_MS = 10_000

export type LiveGatewayConfig = {
  /** gRPC `host:port` of the auth gateway. */
  grpcAddress: string
  grpcTls: boolean
  /** Base URL of the gateway's internal admin HTTP API. */
  adminBaseUrl: string
  internalAdminToken: string
  protoPath: string
  fetchImpl?: typeof fetch
}

type WireUserToken = {
  user_token?: string
  expires_at?: string | number
  user_id?: string
  refresh_token?: string
}

type WireTokenResponse = {user_token?: WireUserToken | null}

function tokensFromWire(token: WireUserToken | null | undefined): GatewayTokens | null {
  if (token === null || token === undefined) return null
  const expiresAt = Number(token.expires_at)
  if (!token.user_token || !token.user_id || !Number.isSafeInteger(expiresAt) || expiresAt <= 0) {
    throw new AccountError('unavailable', 'The authorization service returned an invalid token.')
  }
  return {
    userToken: token.user_token,
    expiresAt,
    userId: token.user_id,
    ...(token.refresh_token ? {refreshToken: token.refresh_token} : {}),
  }
}

/** Locate the shared gateway proto shipped with @portalshq/capability-identity. */
export function resolveAuthProtoPath(env: NodeJS.ProcessEnv = process.env): string {
  const override = env.AUTH_GATEWAY_PROTO_PATH
  if (override) return override
  const packageJson = createRequire(import.meta.url).resolve('@portalshq/capability-identity/package.json')
  return path.join(path.dirname(packageJson), 'dist', 'proto', 'auth_api.proto')
}

export function liveGatewayConfigFromEnv(env: NodeJS.ProcessEnv = process.env): LiveGatewayConfig {
  const required = (name: string): string => {
    const value = env[name]?.trim()
    if (!value) throw new AccountError('unavailable', `${name} is required for account authorization.`)
    return value
  }
  const adminBaseUrl = required('AUTH_GATEWAY_ADMIN_URL')
  if (new URL(adminBaseUrl).protocol !== 'https:' && env.NODE_ENV === 'production') {
    throw new AccountError('unavailable', 'AUTH_GATEWAY_ADMIN_URL must use HTTPS in production.')
  }
  return {
    grpcAddress: required('AUTH_GATEWAY_GRPC_ADDRESS'),
    grpcTls: env.AUTH_GATEWAY_GRPC_TLS !== 'false',
    adminBaseUrl: adminBaseUrl.replace(/\/$/, ''),
    internalAdminToken: required('AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN'),
    protoPath: resolveAuthProtoPath(env),
  }
}

export function createLiveGateway(config: LiveGatewayConfig): GatewayPort {
  const fetchImpl = config.fetchImpl ?? fetch
  const definition = protoLoader.loadSync(config.protoPath, {keepCase: true, longs: String, enums: String, defaults: true, oneofs: true})
  const methods = definition['epic_urc.UrcAuthApi'] as protoLoader.ServiceDefinition
  const Constructor = (grpc.loadPackageDefinition(definition).epic_urc as grpc.GrpcObject).UrcAuthApi as grpc.ServiceClientConstructor
  const client = new Constructor(config.grpcAddress, config.grpcTls ? grpc.credentials.createSsl() : grpc.credentials.createInsecure())

  function bearer(credential: string): grpc.Metadata {
    const metadata = new grpc.Metadata()
    metadata.add('authorization', `Bearer ${credential}`)
    return metadata
  }

  function unary<TResponse>(method: string, request: object, metadata?: grpc.Metadata): Promise<TResponse> {
    return new Promise<TResponse>((resolve, reject) => {
      client.makeUnaryRequest(
        `/epic_urc.UrcAuthApi/${method}`,
        (value: object) => methods[method].requestSerialize(value),
        (value: Buffer) => methods[method].responseDeserialize(value) as TResponse,
        request,
        metadata ?? new grpc.Metadata(),
        {deadline: Date.now() + GRPC_TIMEOUT_MS},
        (error, result: TResponse | undefined) => (error ? reject(mapGatewayError(error, method)) : resolve(result ?? ({} as TResponse))),
      )
    })
  }

  async function admin(method: string, route: string, init: {actorToken?: string; body?: unknown}): Promise<Response> {
    const headers: Record<string, string> = {Authorization: `Bearer ${config.internalAdminToken}`}
    if (init.actorToken) headers['x-portals-actor-token'] = `Bearer ${init.actorToken}`
    if (init.body !== undefined) headers['Content-Type'] = 'application/json'
    const response = await fetchImpl(`${config.adminBaseUrl}${route}`, {
      method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(ADMIN_TIMEOUT_MS),
    }).catch((error: unknown) => {
      console.warn('[account:gateway] admin transport failure', {route: route.split('/').slice(0, 3).join('/'), error: (error as Error).name})
      throw new AccountError('unavailable', 'The authorization service is temporarily unavailable. Please try again shortly.')
    })
    if (!response.ok) throw mapAdminStatus(response.status, `${method} ${route.split('/').slice(0, 3).join('/')}`)
    return response
  }

  const relationshipRoute = (repositoryId: string) => `/v1/repositories/${encodeURIComponent(`urc-${repositoryId}`)}/relationships`

  return {
    async startAuthSession(clientState, redirectUri) {
      const response = await unary<{session_code?: string; login_url?: string}>('StartAuthSession', {
        client_state: clientState,
        post_login_redirect_uri: redirectUri,
      })
      if (!response.session_code || !response.login_url) {
        throw new AccountError('unavailable', 'The authorization service did not return a sign-in session.')
      }
      return {sessionCode: response.session_code, loginUrl: response.login_url}
    },
    getAuthSession: (sessionCode, clientState) =>
      unary<WireTokenResponse>('GetAuthSession', {session_code: sessionCode, client_state: clientState}).then((r) => tokensFromWire(r.user_token)),
    refreshAuthSession: (refreshToken) =>
      unary<WireTokenResponse>('RefreshAuthSession', {}, bearer(refreshToken)).then((r) => tokensFromWire(r.user_token)),
    async revokeAuthSession(refreshToken) {
      await unary('RevokeAuthSession', {}, bearer(refreshToken))
    },
    async setUserDisplayName(userToken, displayName) {
      await unary('SetUserDisplayName', {display_name: displayName}, bearer(userToken))
    },
    async exchangeApiKey(apiKey) {
      const response = await unary<WireTokenResponse>('ExchangeAPIKeyForUserToken', {api_key: apiKey})
      const tokens = tokensFromWire(response.user_token)
      if (!tokens) throw new AccountError('unavailable', 'The authorization service did not return a token.')
      return tokens
    },
    async lookupUserPermissions(userToken): Promise<RepositoryPermission[]> {
      const response = await unary<{resource_permission?: Array<{resource_id: string; permission?: string[]}>}>(
        'LookupUserPermissions',
        {resource_filter: 'urc-'},
        bearer(userToken),
      )
      return (response.resource_permission ?? []).map((entry) => ({resourceId: entry.resource_id, permissions: entry.permission ?? []}))
    },
    async verifyUser(userToken) {
      const response = await unary<{user_info?: {user_id?: string}}>(
        'VerifyUser',
        {target_user: {user_token: userToken}, requirements: []},
      )
      const userId = response.user_info?.user_id
      if (!userId) throw new AccountError('unavailable', 'The authorization service did not identify the user.')
      return {userId}
    },
    async issueApiKey(input) {
      const response = await admin('POST', '/v1/api-keys', {
        body: {service_account_id: input.serviceAccountId, display_name: input.displayName, lifetime_days: input.lifetimeDays},
      })
      const body = (await response.json()) as {api_key?: string}
      if (!body.api_key) throw new AccountError('unavailable', 'The authorization service did not return an API key.')
      return body.api_key
    },
    async revokeApiKey(keyId) {
      await admin('DELETE', `/v1/api-keys/${encodeURIComponent(keyId)}`, {})
    },
    async upsertRelationship(input: RelationshipChange & {relation: 'owner' | 'collaborator'}) {
      await admin('PUT', relationshipRoute(input.repositoryId), {
        actorToken: input.actorToken,
        body: {subject_type: input.subjectType, subject_id: input.subjectId, relation: input.relation},
      })
    },
    async removeRelationship(input) {
      await admin(
        'DELETE',
        `${relationshipRoute(input.repositoryId)}/${encodeURIComponent(input.subjectType)}/${encodeURIComponent(input.subjectId)}`,
        {actorToken: input.actorToken},
      )
    },
  }
}
