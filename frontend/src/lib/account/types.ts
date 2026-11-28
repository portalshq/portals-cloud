// Shared types and boundary validation for the account SaaS interface.
// Values are validated once where they enter (route input, gateway responses,
// database rows); code below that boundary trusts them.

export const REPOSITORY_ID_PATTERN = /^[0-9a-f]{32}$/
export const PROJECT_NAME_MAX_LENGTH = 120
export const API_KEY_LABEL_MAX_LENGTH = 80
export const ACCOUNT_NAME_MAX_LENGTH = 120
export const DISPLAY_NAME_MAX_LENGTH = 64
export const API_KEY_MAX_LIFETIME_DAYS = 90

export type MemberRole = 'owner' | 'admin' | 'member'
export type SubjectType = 'user' | 'service_account'

export type AccountErrorCode =
  | 'unauthenticated'
  | 'bad_request'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'identity_required'
  | 'unavailable'

const STATUS_BY_CODE: Record<AccountErrorCode, number> = {
  unauthenticated: 401,
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  identity_required: 409,
  unavailable: 503,
}

/** An expected, user-presentable failure. Messages never contain secrets. */
export class AccountError extends Error {
  constructor(
    readonly code: AccountErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'AccountError'
  }

  get status(): number {
    return STATUS_BY_CODE[this.code]
  }
}

export type Project = {
  id: string
  customerAccountId: string
  loreRepositoryId: string
  name: string
  linkedByUserId: string
  createdAt: Date
  unlinkedAt?: Date
}

export type MemberRecord = {
  userId: string
  email: string
  displayName: string
  role: MemberRole
  joinedAt: Date
  gatewaySubjectId?: string
}

export type PendingInvitation = {
  id: string
  role: string
  expiresAt: Date
  createdAt: Date
}

export type GatewayCredential = {
  userId: string
  subjectId: string
  refreshCiphertext?: string
  connectedAt: Date
  disconnectedAt?: Date
}

export type ConnectSession = {
  clientState: string
  userId: string
  sessionCode: string
  nextPath: string
  expiresAt: Date
}

export type GrantRecord = {
  customerAccountId: string
  repositoryId: string
  subjectType: SubjectType
  subjectId: string
  state: 'granted' | 'revoked'
  attempts: number
  lastError?: string
}

export type ApiKeyRecord = {
  keyId: string
  customerAccountId: string
  label: string
  keyPrefix: string
  createdByUserId: string
  expiresAt: Date
  revokedAt?: Date
  createdAt: Date
}

export type Preferences = {
  notifyProductEmail: boolean
  notifySecurityEmail: boolean
  analyticsConsent: boolean
}

export const DEFAULT_PREFERENCES: Preferences = {
  notifyProductEmail: true,
  notifySecurityEmail: true,
  analyticsConsent: false,
}

/** Lore's ReBAC resource id for a repository: `urc-` + 32 lowercase hex. */
export function repositoryResourceId(repositoryId: string): string {
  return `urc-${repositoryId}`
}

/**
 * Accepts a bare repository id or a gateway resource id (`urc-<id>`) and
 * returns the 32-hex repository id. Throws a bad_request AccountError.
 */
export function parseRepositoryId(input: unknown): string {
  const value = typeof input === 'string' ? input.trim().toLowerCase() : ''
  const bare = value.startsWith('urc-') ? value.slice('urc-'.length) : value
  if (!REPOSITORY_ID_PATTERN.test(bare)) {
    throw new AccountError('bad_request', 'Please enter a valid repository id (32 hexadecimal characters).')
  }
  return bare
}

/** Trim and bound a required free-text field. */
export function requireText(input: unknown, field: string, maxLength: number): string {
  const value = typeof input === 'string' ? input.trim() : ''
  if (!value) throw new AccountError('bad_request', `${field} is required.`)
  if (value.length > maxLength) {
    throw new AccountError('bad_request', `${field} must be ${maxLength} characters or fewer.`)
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    throw new AccountError('bad_request', `${field} must not contain control characters.`)
  }
  return value
}

export function parseMemberRole(input: unknown): MemberRole {
  if (input === 'owner' || input === 'admin' || input === 'member') return input
  throw new AccountError('bad_request', 'Role must be owner, admin, or member.')
}

export function isManagerRole(role: MemberRole | undefined): boolean {
  return role === 'owner' || role === 'admin'
}
