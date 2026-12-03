import type {Pool} from 'pg'
import {decryptJson} from '@/lib/leads/crypto'
import {
  AccountError,
  DEFAULT_PREFERENCES,
  type ApiKeyRecord,
  type ConnectSession,
  type GatewayCredential,
  type GrantRecord,
  type MemberRecord,
  type MemberRole,
  type PendingInvitation,
  type Preferences,
  type Project,
} from './types'

const UNIQUE_VIOLATION = '23505'

/**
 * Persistence for the account SaaS interface. Rows are retired with
 * timestamps or state columns; this interface deliberately has no delete
 * operations.
 */
export interface AccountStore {
  listLiveProjects(accountId: string): Promise<Project[]>
  getLiveProject(accountId: string, projectId: string): Promise<Project | null>
  insertProject(project: Project): Promise<void>
  retireProject(accountId: string, projectId: string, at: Date): Promise<boolean>

  listMembers(accountId: string): Promise<MemberRecord[]>
  getMember(accountId: string, userId: string): Promise<MemberRecord | null>
  setMemberRole(accountId: string, userId: string, role: MemberRole): Promise<void>
  revokeMember(accountId: string, userId: string, at: Date): Promise<void>
  listPendingInvitations(accountId: string): Promise<PendingInvitation[]>
  renameAccount(accountId: string, name: string): Promise<void>

  getGatewayCredential(userId: string): Promise<GatewayCredential | null>
  saveGatewayCredential(input: {userId: string; subjectId: string; refreshCiphertext: string}): Promise<void>
  rotateRefreshCiphertext(userId: string, refreshCiphertext: string): Promise<void>
  clearGatewayCredential(userId: string, at: Date): Promise<void>
  insertConnectSession(session: ConnectSession): Promise<void>
  consumeConnectSession(clientState: string, userId: string, now: Date): Promise<ConnectSession | null>
  /**
   * Resolve the application user whose Lore identity is the given gateway
   * subject, via a stored credential or the legacy cognito_subject bridge.
   */
  findUserIdByGatewaySubject(subjectId: string): Promise<string | null>
  /**
   * Bind a verified gateway subject to a user without touching the refresh
   * credential: rows inserted here carry no refresh_ciphertext, and an
   * existing row keeps the one the web connect flow stored.
   */
  bindGatewaySubject(input: {userId: string; subjectId: string}): Promise<void>
  /** Active customer_account ids the user belongs to. */
  listMembershipAccountIds(userId: string): Promise<string[]>

  listGrants(accountId: string): Promise<GrantRecord[]>
  saveGrant(grant: GrantRecord): Promise<void>

  getServiceAccountId(accountId: string): Promise<string | null>
  insertServiceAccountId(accountId: string, serviceAccountId: string): Promise<string>
  listApiKeys(accountId: string): Promise<ApiKeyRecord[]>
  insertApiKey(key: ApiKeyRecord): Promise<void>
  revokeApiKey(accountId: string, keyId: string, at: Date): Promise<boolean>

  getPreferences(userId: string): Promise<Preferences>
  savePreferences(userId: string, preferences: Preferences): Promise<void>
}

// ---------------------------------------------------------------------------
// PostgreSQL
// ---------------------------------------------------------------------------

type Queryable = Pick<Pool, 'query'>

const PROJECT_COLUMNS = `id, customer_account_id AS "customerAccountId",
  lore_repository_id AS "loreRepositoryId", name,
  linked_by_user_id AS "linkedByUserId", created_at AS "createdAt",
  unlinked_at AS "unlinkedAt"`

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as {code?: string}).code === UNIQUE_VIOLATION
}

function optionalDate(value: Date | null): Date | undefined {
  return value ?? undefined
}

function projectFromRow(row: Project & {unlinkedAt: Date | null}): Project {
  return {...row, unlinkedAt: optionalDate(row.unlinkedAt)}
}

export class PgAccountStore implements AccountStore {
  constructor(private readonly db: Queryable) {}

  async listLiveProjects(accountId: string): Promise<Project[]> {
    const result = await this.db.query(
      `SELECT ${PROJECT_COLUMNS} FROM projects
        WHERE customer_account_id = $1 AND unlinked_at IS NULL
        ORDER BY created_at DESC`,
      [accountId],
    )
    return result.rows.map(projectFromRow)
  }

  async getLiveProject(accountId: string, projectId: string): Promise<Project | null> {
    const result = await this.db.query(
      `SELECT ${PROJECT_COLUMNS} FROM projects
        WHERE customer_account_id = $1 AND id = $2 AND unlinked_at IS NULL`,
      [accountId, projectId],
    )
    return result.rows[0] ? projectFromRow(result.rows[0]) : null
  }

  async insertProject(project: Project): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO projects(id, customer_account_id, lore_repository_id, name, linked_by_user_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [project.id, project.customerAccountId, project.loreRepositoryId, project.name, project.linkedByUserId, project.createdAt],
      )
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AccountError('conflict', 'This repository is already linked to a project.')
      }
      throw error
    }
  }

  async retireProject(accountId: string, projectId: string, at: Date): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE projects SET unlinked_at = $3
        WHERE customer_account_id = $1 AND id = $2 AND unlinked_at IS NULL
        RETURNING id`,
      [accountId, projectId, at],
    )
    return result.rows.length > 0
  }

  async listMembers(accountId: string): Promise<MemberRecord[]> {
    const result = await this.db.query(
      `SELECT membership.user_id AS "userId", membership.role,
              membership.created_at AS "joinedAt", account_user.display_name AS "displayName",
              account_user.identity_ciphertext AS "identityCiphertext",
              credential.subject_id AS "gatewaySubjectId"
         FROM customer_memberships membership
         JOIN application_users account_user ON account_user.id = membership.user_id
         LEFT JOIN gateway_credentials credential
           ON credential.user_id = membership.user_id AND credential.disconnected_at IS NULL
        WHERE membership.customer_account_id = $1 AND membership.revoked_at IS NULL
        ORDER BY CASE membership.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,
                 membership.created_at ASC`,
      [accountId],
    )
    return result.rows.map(memberFromRow)
  }

  async getMember(accountId: string, userId: string): Promise<MemberRecord | null> {
    return (await this.listMembers(accountId)).find((member) => member.userId === userId) ?? null
  }

  async setMemberRole(accountId: string, userId: string, role: MemberRole): Promise<void> {
    await this.db.query(
      `UPDATE customer_memberships SET role = $3
        WHERE customer_account_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [accountId, userId, role],
    )
  }

  async revokeMember(accountId: string, userId: string, at: Date): Promise<void> {
    await this.db.query(
      `UPDATE customer_memberships SET revoked_at = $3
        WHERE customer_account_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [accountId, userId, at],
    )
  }

  async listPendingInvitations(accountId: string): Promise<PendingInvitation[]> {
    const result = await this.db.query(
      `SELECT id, role, expires_at AS "expiresAt", created_at AS "createdAt"
         FROM invitations
        WHERE customer_account_id = $1 AND type = 'team_member'
          AND status = 'pending' AND expires_at > now()
        ORDER BY created_at DESC`,
      [accountId],
    )
    return result.rows
  }

  async renameAccount(accountId: string, name: string): Promise<void> {
    await this.db.query(`UPDATE customer_accounts SET name = $2, updated_at = now() WHERE id = $1`, [accountId, name])
  }

  async getGatewayCredential(userId: string): Promise<GatewayCredential | null> {
    const result = await this.db.query(
      `SELECT user_id AS "userId", subject_id AS "subjectId", refresh_ciphertext AS "refreshCiphertext",
              connected_at AS "connectedAt", disconnected_at AS "disconnectedAt"
         FROM gateway_credentials WHERE user_id = $1`,
      [userId],
    )
    const row = result.rows[0]
    if (!row) return null
    return {
      ...row,
      refreshCiphertext: row.refreshCiphertext ?? undefined,
      disconnectedAt: optionalDate(row.disconnectedAt),
    }
  }

  async saveGatewayCredential(input: {userId: string; subjectId: string; refreshCiphertext: string}): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO gateway_credentials(user_id, subject_id, refresh_ciphertext)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE
           SET subject_id = EXCLUDED.subject_id,
               refresh_ciphertext = EXCLUDED.refresh_ciphertext,
               connected_at = now(), disconnected_at = NULL, updated_at = now()`,
        [input.userId, input.subjectId, input.refreshCiphertext],
      )
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AccountError('conflict', 'That Lore identity is already connected to another user.')
      }
      throw error
    }
  }

  async rotateRefreshCiphertext(userId: string, refreshCiphertext: string): Promise<void> {
    await this.db.query(
      `UPDATE gateway_credentials SET refresh_ciphertext = $2, updated_at = now()
        WHERE user_id = $1 AND disconnected_at IS NULL`,
      [userId, refreshCiphertext],
    )
  }

  async clearGatewayCredential(userId: string, at: Date): Promise<void> {
    await this.db.query(
      `UPDATE gateway_credentials SET refresh_ciphertext = NULL, disconnected_at = $2, updated_at = now()
        WHERE user_id = $1`,
      [userId, at],
    )
  }

  async findUserIdByGatewaySubject(subjectId: string): Promise<string | null> {
    const result = await this.db.query(
      `SELECT user_id AS "userId" FROM gateway_credentials WHERE subject_id = $1
       UNION
       SELECT id AS "userId" FROM application_users WHERE cognito_subject = $1
       LIMIT 1`,
      [subjectId],
    )
    return result.rows[0]?.userId ?? null
  }

  async bindGatewaySubject(input: {userId: string; subjectId: string}): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO gateway_credentials(user_id, subject_id)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE
           SET subject_id = EXCLUDED.subject_id,
               disconnected_at = NULL, updated_at = now()`,
        [input.userId, input.subjectId],
      )
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AccountError('conflict', 'That Lore identity is already connected to another user.')
      }
      throw error
    }
  }

  async listMembershipAccountIds(userId: string): Promise<string[]> {
    const result = await this.db.query(
      `SELECT customer_account_id AS "accountId" FROM customer_memberships
        WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId],
    )
    return result.rows.map((row: {accountId: string}) => row.accountId)
  }

  async insertConnectSession(session: ConnectSession): Promise<void> {
    await this.db.query(
      `INSERT INTO gateway_connect_sessions(client_state, user_id, session_code, next_path, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [session.clientState, session.userId, session.sessionCode, session.nextPath, session.expiresAt],
    )
  }

  async consumeConnectSession(clientState: string, userId: string, now: Date): Promise<ConnectSession | null> {
    const result = await this.db.query(
      `UPDATE gateway_connect_sessions SET consumed_at = $3
        WHERE client_state = $1 AND user_id = $2 AND consumed_at IS NULL AND expires_at > $3
        RETURNING client_state AS "clientState", user_id AS "userId",
                  session_code AS "sessionCode", next_path AS "nextPath", expires_at AS "expiresAt"`,
      [clientState, userId, now],
    )
    return result.rows[0] ?? null
  }

  async listGrants(accountId: string): Promise<GrantRecord[]> {
    const result = await this.db.query(
      `SELECT customer_account_id AS "customerAccountId", repository_id AS "repositoryId",
              subject_type AS "subjectType", subject_id AS "subjectId", state, attempts,
              last_error AS "lastError"
         FROM repo_access_grants WHERE customer_account_id = $1`,
      [accountId],
    )
    return result.rows.map((row) => ({...row, lastError: row.lastError ?? undefined}))
  }

  async saveGrant(grant: GrantRecord): Promise<void> {
    await this.db.query(
      `INSERT INTO repo_access_grants(customer_account_id, repository_id, subject_type, subject_id, state, attempts, last_error)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (customer_account_id, repository_id, subject_type, subject_id) DO UPDATE
         SET state = EXCLUDED.state, attempts = EXCLUDED.attempts,
             last_error = EXCLUDED.last_error, updated_at = now()`,
      [grant.customerAccountId, grant.repositoryId, grant.subjectType, grant.subjectId, grant.state, grant.attempts, grant.lastError ?? null],
    )
  }

  async getServiceAccountId(accountId: string): Promise<string | null> {
    const result = await this.db.query(
      `SELECT service_account_id AS "serviceAccountId" FROM account_service_principals WHERE customer_account_id = $1`,
      [accountId],
    )
    return result.rows[0]?.serviceAccountId ?? null
  }

  async insertServiceAccountId(accountId: string, serviceAccountId: string): Promise<string> {
    await this.db.query(
      `INSERT INTO account_service_principals(customer_account_id, service_account_id)
       VALUES ($1, $2) ON CONFLICT (customer_account_id) DO NOTHING`,
      [accountId, serviceAccountId],
    )
    return (await this.getServiceAccountId(accountId)) as string
  }

  async listApiKeys(accountId: string): Promise<ApiKeyRecord[]> {
    const result = await this.db.query(
      `SELECT key_id AS "keyId", customer_account_id AS "customerAccountId", label,
              key_prefix AS "keyPrefix", created_by_user_id AS "createdByUserId",
              expires_at AS "expiresAt", revoked_at AS "revokedAt", created_at AS "createdAt"
         FROM account_api_keys WHERE customer_account_id = $1 ORDER BY created_at DESC`,
      [accountId],
    )
    return result.rows.map((row) => ({...row, revokedAt: optionalDate(row.revokedAt)}))
  }

  async insertApiKey(key: ApiKeyRecord): Promise<void> {
    await this.db.query(
      `INSERT INTO account_api_keys(key_id, customer_account_id, label, key_prefix, created_by_user_id, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [key.keyId, key.customerAccountId, key.label, key.keyPrefix, key.createdByUserId, key.expiresAt, key.createdAt],
    )
  }

  async revokeApiKey(accountId: string, keyId: string, at: Date): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE account_api_keys SET revoked_at = $3
        WHERE customer_account_id = $1 AND key_id = $2 AND revoked_at IS NULL
        RETURNING key_id`,
      [accountId, keyId, at],
    )
    return result.rows.length > 0
  }

  async getPreferences(userId: string): Promise<Preferences> {
    const result = await this.db.query(
      `SELECT notify_product_email AS "notifyProductEmail", notify_security_email AS "notifySecurityEmail",
              analytics_consent AS "analyticsConsent"
         FROM user_preferences WHERE user_id = $1`,
      [userId],
    )
    return result.rows[0] ?? {...DEFAULT_PREFERENCES}
  }

  async savePreferences(userId: string, preferences: Preferences): Promise<void> {
    await this.db.query(
      `INSERT INTO user_preferences(user_id, notify_product_email, notify_security_email, analytics_consent)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE
         SET notify_product_email = EXCLUDED.notify_product_email,
             notify_security_email = EXCLUDED.notify_security_email,
             analytics_consent = EXCLUDED.analytics_consent, updated_at = now()`,
      [userId, preferences.notifyProductEmail, preferences.notifySecurityEmail, preferences.analyticsConsent],
    )
  }
}

type MemberRow = {
  userId: string
  role: MemberRole
  joinedAt: Date
  displayName: string
  identityCiphertext: string
  gatewaySubjectId: string | null
}

function memberFromRow(row: MemberRow): MemberRecord {
  const identity = decryptJson<{email: string}>(row.identityCiphertext)
  return {
    userId: row.userId,
    email: identity.email,
    displayName: row.displayName,
    role: row.role,
    joinedAt: row.joinedAt,
    gatewaySubjectId: row.gatewaySubjectId ?? undefined,
  }
}

// ---------------------------------------------------------------------------
// In-memory (tests and explicit LEADS_DRY_RUN previews)
// ---------------------------------------------------------------------------

function grantKey(grant: Pick<GrantRecord, 'customerAccountId' | 'repositoryId' | 'subjectType' | 'subjectId'>): string {
  return [grant.customerAccountId, grant.repositoryId, grant.subjectType, grant.subjectId].join('|')
}

export class MemoryAccountStore implements AccountStore {
  readonly projects = new Map<string, Project>()
  readonly members = new Map<string, MemberRecord & {accountId: string; revokedAt?: Date}>()
  readonly invitations: Array<PendingInvitation & {accountId: string}> = []
  readonly accountNames = new Map<string, string>()
  readonly credentials = new Map<string, GatewayCredential>()
  readonly connectSessions = new Map<string, ConnectSession & {consumedAt?: Date}>()
  readonly grants = new Map<string, GrantRecord>()
  readonly serviceAccounts = new Map<string, string>()
  readonly apiKeys = new Map<string, ApiKeyRecord>()
  readonly preferences = new Map<string, Preferences>()
  /** Test/preview helper: gateway subject → application user (cognito_subject rows). */
  readonly cognitoSubjects = new Map<string, string>()

  /** Test/preview helper: add an active member to an account. */
  seedMember(accountId: string, member: Omit<MemberRecord, 'gatewaySubjectId'>): void {
    this.members.set(`${accountId}:${member.userId}`, {...member, accountId})
  }

  async listLiveProjects(accountId: string): Promise<Project[]> {
    return [...this.projects.values()]
      .filter((project) => project.customerAccountId === accountId && !project.unlinkedAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async getLiveProject(accountId: string, projectId: string): Promise<Project | null> {
    const project = this.projects.get(projectId)
    return project && project.customerAccountId === accountId && !project.unlinkedAt ? project : null
  }

  async insertProject(project: Project): Promise<void> {
    const taken = [...this.projects.values()].some(
      (existing) => existing.loreRepositoryId === project.loreRepositoryId && !existing.unlinkedAt,
    )
    if (taken) throw new AccountError('conflict', 'This repository is already linked to a project.')
    this.projects.set(project.id, {...project})
  }

  async retireProject(accountId: string, projectId: string, at: Date): Promise<boolean> {
    const project = await this.getLiveProject(accountId, projectId)
    if (!project) return false
    this.projects.set(projectId, {...project, unlinkedAt: at})
    return true
  }

  async listMembers(accountId: string): Promise<MemberRecord[]> {
    const rank: Record<MemberRole, number> = {owner: 0, admin: 1, member: 2}
    return [...this.members.values()]
      .filter((member) => member.accountId === accountId && !member.revokedAt)
      .map(({accountId: _account, revokedAt: _revoked, ...member}) => ({
        ...member,
        gatewaySubjectId: this.activeSubject(member.userId),
      }))
      .sort((a, b) => rank[a.role] - rank[b.role] || a.joinedAt.getTime() - b.joinedAt.getTime())
  }

  async getMember(accountId: string, userId: string): Promise<MemberRecord | null> {
    return (await this.listMembers(accountId)).find((member) => member.userId === userId) ?? null
  }

  async setMemberRole(accountId: string, userId: string, role: MemberRole): Promise<void> {
    const member = this.members.get(`${accountId}:${userId}`)
    if (member && !member.revokedAt) member.role = role
  }

  async revokeMember(accountId: string, userId: string, at: Date): Promise<void> {
    const member = this.members.get(`${accountId}:${userId}`)
    if (member && !member.revokedAt) member.revokedAt = at
  }

  async listPendingInvitations(accountId: string): Promise<PendingInvitation[]> {
    return this.invitations
      .filter((invitation) => invitation.accountId === accountId && invitation.expiresAt.getTime() > Date.now())
      .map(({accountId: _account, ...invitation}) => invitation)
  }

  async renameAccount(accountId: string, name: string): Promise<void> {
    this.accountNames.set(accountId, name)
  }

  private activeSubject(userId: string): string | undefined {
    const credential = this.credentials.get(userId)
    return credential && !credential.disconnectedAt ? credential.subjectId : undefined
  }

  async getGatewayCredential(userId: string): Promise<GatewayCredential | null> {
    return this.credentials.get(userId) ?? null
  }

  async saveGatewayCredential(input: {userId: string; subjectId: string; refreshCiphertext: string}): Promise<void> {
    const takenByOther = [...this.credentials.values()].some(
      (credential) => credential.subjectId === input.subjectId && credential.userId !== input.userId,
    )
    if (takenByOther) throw new AccountError('conflict', 'That Lore identity is already connected to another user.')
    this.credentials.set(input.userId, {
      userId: input.userId,
      subjectId: input.subjectId,
      refreshCiphertext: input.refreshCiphertext,
      connectedAt: new Date(),
    })
  }

  async rotateRefreshCiphertext(userId: string, refreshCiphertext: string): Promise<void> {
    const credential = this.credentials.get(userId)
    if (credential && !credential.disconnectedAt) credential.refreshCiphertext = refreshCiphertext
  }

  async clearGatewayCredential(userId: string, at: Date): Promise<void> {
    const credential = this.credentials.get(userId)
    if (credential) this.credentials.set(userId, {...credential, refreshCiphertext: undefined, disconnectedAt: at})
  }

  async insertConnectSession(session: ConnectSession): Promise<void> {
    this.connectSessions.set(session.clientState, {...session})
  }

  async consumeConnectSession(clientState: string, userId: string, now: Date): Promise<ConnectSession | null> {
    const session = this.connectSessions.get(clientState)
    if (!session || session.userId !== userId || session.consumedAt || session.expiresAt.getTime() <= now.getTime()) {
      return null
    }
    session.consumedAt = now
    return session
  }

  async findUserIdByGatewaySubject(subjectId: string): Promise<string | null> {
    const credential = [...this.credentials.values()].find((entry) => entry.subjectId === subjectId)
    return credential?.userId ?? this.cognitoSubjects.get(subjectId) ?? null
  }

  async bindGatewaySubject(input: {userId: string; subjectId: string}): Promise<void> {
    const takenByOther = [...this.credentials.values()].some(
      (credential) => credential.subjectId === input.subjectId && credential.userId !== input.userId,
    )
    if (takenByOther) throw new AccountError('conflict', 'That Lore identity is already connected to another user.')
    const existing = this.credentials.get(input.userId)
    this.credentials.set(input.userId, {
      userId: input.userId,
      subjectId: input.subjectId,
      refreshCiphertext: existing?.refreshCiphertext,
      connectedAt: existing?.connectedAt ?? new Date(),
    })
  }

  async listMembershipAccountIds(userId: string): Promise<string[]> {
    return [...new Set(
      [...this.members.values()]
        .filter((member) => member.userId === userId && !member.revokedAt)
        .map((member) => member.accountId),
    )]
  }

  async listGrants(accountId: string): Promise<GrantRecord[]> {
    return [...this.grants.values()].filter((grant) => grant.customerAccountId === accountId)
  }

  async saveGrant(grant: GrantRecord): Promise<void> {
    this.grants.set(grantKey(grant), {...grant})
  }

  async getServiceAccountId(accountId: string): Promise<string | null> {
    return this.serviceAccounts.get(accountId) ?? null
  }

  async insertServiceAccountId(accountId: string, serviceAccountId: string): Promise<string> {
    if (!this.serviceAccounts.has(accountId)) this.serviceAccounts.set(accountId, serviceAccountId)
    return this.serviceAccounts.get(accountId) as string
  }

  async listApiKeys(accountId: string): Promise<ApiKeyRecord[]> {
    return [...this.apiKeys.values()]
      .filter((key) => key.customerAccountId === accountId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async insertApiKey(key: ApiKeyRecord): Promise<void> {
    this.apiKeys.set(key.keyId, {...key})
  }

  async revokeApiKey(accountId: string, keyId: string, at: Date): Promise<boolean> {
    const key = this.apiKeys.get(keyId)
    if (!key || key.customerAccountId !== accountId || key.revokedAt) return false
    this.apiKeys.set(keyId, {...key, revokedAt: at})
    return true
  }

  async getPreferences(userId: string): Promise<Preferences> {
    return this.preferences.get(userId) ?? {...DEFAULT_PREFERENCES}
  }

  async savePreferences(userId: string, preferences: Preferences): Promise<void> {
    this.preferences.set(userId, {...preferences})
  }
}
