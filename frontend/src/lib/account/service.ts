import {parseApiKey, type GatewayPort, type GatewayTokens} from './gateway'
import type {AccountStore} from './store'
import {
  ACCOUNT_NAME_MAX_LENGTH,
  API_KEY_LABEL_MAX_LENGTH,
  API_KEY_MAX_LIFETIME_DAYS,
  AccountError,
  DISPLAY_NAME_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  isManagerRole,
  parseMemberRole,
  parseRepositoryId,
  repositoryResourceId,
  requireText,
  type ApiKeyRecord,
  type GatewayCredential,
  type GrantRecord,
  type MemberRecord,
  type MemberRole,
  type PendingInvitation,
  type Preferences,
  type Project,
} from './types'

const CONNECT_SESSION_TTL_MS = 15 * 60 * 1000
const TOKEN_REUSE_MARGIN_SECONDS = 30
const OWNER_PERMISSION = 'delete'

/** The authenticated user acting on one account. */
export type Actor = {userId: string; accountId: string; role: MemberRole}

export type ServiceDeps = {
  store: AccountStore
  gateway: GatewayPort
  now: () => Date
  randomId: () => string
  encrypt: (value: unknown) => string
  decrypt: <T>(value: string) => T
  /** API key of the platform service account (repository owner and sync actor). */
  platformApiKey: () => string
  /** Gateway subject id of the platform service account. */
  platformSubjectId: () => string
  log: (event: string, fields?: Record<string, unknown>) => void
}

export type ReconcileSummary = {granted: number; revoked: number; failed: number; pendingMembers: number}

export type TeamView = {
  members: Array<MemberRecord & {repositoryAccess: 'synced' | 'pending_identity'}>
  invitations: PendingInvitation[]
}

export type IdentityStatus = {connected: boolean; subjectId?: string}

type CachedToken = {token: string; expiresAt: number}

export class AccountService {
  private readonly refreshInFlight = new Map<string, Promise<string>>()
  private platformToken?: CachedToken

  constructor(private readonly deps: ServiceDeps) {}

  // ---- gateway identity ---------------------------------------------------

  async startIdentityConnect(userId: string, nextPath: string, redirectUri: string): Promise<{loginUrl: string}> {
    const clientState = this.deps.randomId()
    const started = await this.deps.gateway.startAuthSession(clientState, redirectUri)
    await this.deps.store.insertConnectSession({
      clientState,
      userId,
      sessionCode: started.sessionCode,
      nextPath,
      expiresAt: new Date(this.deps.now().getTime() + CONNECT_SESSION_TTL_MS),
    })
    this.deps.log('identity.connect.started', {userId})
    return {loginUrl: started.loginUrl}
  }

  /** Redeems the gateway session handed back to the browser; returns the path to resume. */
  async completeIdentityConnect(userId: string, params: {sessionCode: string; clientState: string}): Promise<{nextPath: string}> {
    const session = await this.deps.store.consumeConnectSession(params.clientState, userId, this.deps.now())
    if (!session || session.sessionCode !== params.sessionCode) {
      this.deps.log('identity.connect.rejected', {userId})
      throw new AccountError('bad_request', 'This sign-in link is invalid or has expired. Please start again.')
    }
    const tokens = await this.deps.gateway.getAuthSession(params.sessionCode, params.clientState)
    if (!tokens?.refreshToken) {
      throw new AccountError('identity_required', 'The Lore sign-in was not completed. Please try again.')
    }
    await this.deps.store.saveGatewayCredential({
      userId,
      subjectId: tokens.userId,
      refreshCiphertext: this.deps.encrypt({refreshToken: tokens.refreshToken}),
    })
    this.deps.log('identity.connect.completed', {userId, subjectId: tokens.userId})
    return {nextPath: session.nextPath}
  }

  async disconnectIdentity(userId: string): Promise<void> {
    const credential = await this.deps.store.getGatewayCredential(userId)
    if (!credential || credential.disconnectedAt) return
    if (credential.refreshCiphertext) {
      const {refreshToken} = this.deps.decrypt<{refreshToken: string}>(credential.refreshCiphertext)
      await this.deps.gateway.revokeAuthSession(refreshToken).catch((error: unknown) => {
        this.deps.log('identity.disconnect.revoke_failed', {userId, error: (error as Error).message})
      })
    }
    await this.deps.store.clearGatewayCredential(userId, this.deps.now())
    this.deps.log('identity.disconnected', {userId})
  }

  async identityStatus(userId: string): Promise<IdentityStatus> {
    const credential = await this.activeCredential(userId)
    return credential ? {connected: true, subjectId: credential.subjectId} : {connected: false}
  }

  /**
   * Bind a verified gateway user token to the application user who owns that
   * Lore identity, then reconcile every account they belong to. px clients
   * call this after sign-in (or when a repository denies access) so access
   * granted through the account works without a web sign-in.
   */
  async linkIdentity(userToken: string): Promise<{linked: boolean; accountCount: number}> {
    const {userId: subjectId} = await this.deps.gateway.verifyUser(userToken)
    const applicationUserId = await this.deps.store.findUserIdByGatewaySubject(subjectId)
    if (!applicationUserId) {
      this.deps.log('identity.link.no_account', {subjectId})
      return {linked: false, accountCount: 0}
    }
    await this.deps.store.bindGatewaySubject({userId: applicationUserId, subjectId})
    const accountIds = await this.deps.store.listMembershipAccountIds(applicationUserId)
    for (const accountId of accountIds) {
      await this.reconcileAccess(accountId)
    }
    this.deps.log('identity.link.completed', {userId: applicationUserId, subjectId, accountCount: accountIds.length})
    return {linked: true, accountCount: accountIds.length}
  }

  private async activeCredential(userId: string): Promise<GatewayCredential | null> {
    const credential = await this.deps.store.getGatewayCredential(userId)
    return credential && !credential.disconnectedAt && credential.refreshCiphertext ? credential : null
  }

  /**
   * A fresh user token for a connected user. Refresh credentials rotate on
   * every use, so concurrent refreshes for one user share a single call.
   */
  freshUserToken(userId: string): Promise<string> {
    const pending = this.refreshInFlight.get(userId)
    if (pending) return pending
    const refresh = this.refreshUserToken(userId).finally(() => this.refreshInFlight.delete(userId))
    this.refreshInFlight.set(userId, refresh)
    return refresh
  }

  private async refreshUserToken(userId: string): Promise<string> {
    const credential = await this.activeCredential(userId)
    if (!credential?.refreshCiphertext) {
      throw new AccountError('identity_required', 'Please connect your Lore identity to continue.')
    }
    const {refreshToken} = this.deps.decrypt<{refreshToken: string}>(credential.refreshCiphertext)
    let tokens: GatewayTokens | null
    try {
      tokens = await this.deps.gateway.refreshAuthSession(refreshToken)
    } catch (error) {
      if (error instanceof AccountError && error.code === 'forbidden') {
        await this.deps.store.clearGatewayCredential(userId, this.deps.now())
        this.deps.log('identity.refresh.invalidated', {userId})
        throw new AccountError('identity_required', 'Your Lore session has ended. Please reconnect your Lore identity.')
      }
      throw error
    }
    if (!tokens) throw new AccountError('identity_required', 'Your Lore session has ended. Please reconnect your Lore identity.')
    if (tokens.refreshToken) {
      await this.deps.store.rotateRefreshCiphertext(userId, this.deps.encrypt({refreshToken: tokens.refreshToken}))
    }
    return tokens.userToken
  }

  private async platformActorToken(): Promise<string> {
    const nowSeconds = this.deps.now().getTime() / 1000
    if (this.platformToken && this.platformToken.expiresAt - TOKEN_REUSE_MARGIN_SECONDS > nowSeconds) {
      return this.platformToken.token
    }
    const tokens = await this.deps.gateway.exchangeApiKey(this.deps.platformApiKey())
    this.platformToken = {token: tokens.userToken, expiresAt: tokens.expiresAt}
    return tokens.userToken
  }

  // ---- projects -----------------------------------------------------------

  listProjects(actor: Actor): Promise<Project[]> {
    return this.deps.store.listLiveProjects(actor.accountId)
  }

  /** Authorizes viewing a project's repository for any active account member. */
  async requireProject(actor: Actor, projectId: string): Promise<Project> {
    const project = await this.deps.store.getLiveProject(actor.accountId, projectId)
    if (!project) throw new AccountError('not_found', 'That project was not found.')
    return project
  }

  async linkProject(actor: Actor, input: {repositoryId: unknown; name: unknown}): Promise<Project> {
    this.requireManager(actor)
    const repositoryId = parseRepositoryId(input.repositoryId)
    const name = requireText(input.name, 'Project name', PROJECT_NAME_MAX_LENGTH)

    const userToken = await this.freshUserToken(actor.userId)
    const permissions = await this.deps.gateway.lookupUserPermissions(userToken)
    const entry = permissions.find((permission) => permission.resourceId === repositoryResourceId(repositoryId))
    if (!entry?.permissions.includes(OWNER_PERMISSION)) {
      this.deps.log('project.link.denied', {userId: actor.userId, accountId: actor.accountId, repositoryId})
      throw new AccountError('forbidden', 'Only an owner of this Lore repository can link it to a project.')
    }

    // The platform service account becomes an owner so access can be managed
    // and the repository read on behalf of members after this user is gone.
    await this.deps.gateway.upsertRelationship({
      repositoryId,
      actorToken: userToken,
      subjectType: 'service_account',
      subjectId: this.deps.platformSubjectId(),
      relation: 'owner',
    })
    const project: Project = {
      id: this.deps.randomId(),
      customerAccountId: actor.accountId,
      loreRepositoryId: repositoryId,
      name,
      linkedByUserId: actor.userId,
      createdAt: this.deps.now(),
    }
    await this.deps.store.insertProject(project)
    this.deps.log('project.linked', {accountId: actor.accountId, projectId: project.id, repositoryId})
    await this.reconcileAccess(actor.accountId)
    return project
  }

  async unlinkProject(actor: Actor, projectId: unknown): Promise<void> {
    this.requireManager(actor)
    const id = requireText(projectId, 'Project', 128)
    const project = await this.requireProject(actor, id)
    await this.deps.store.retireProject(actor.accountId, project.id, this.deps.now())
    this.deps.log('project.unlinked', {accountId: actor.accountId, projectId: project.id})
    await this.reconcileAccess(actor.accountId)
    await this.releasePlatformOwnership(project.loreRepositoryId)
  }

  /** Best effort: the gateway refuses to remove a repository's final owner. */
  private async releasePlatformOwnership(repositoryId: string): Promise<void> {
    try {
      await this.deps.gateway.removeRelationship({
        repositoryId,
        actorToken: await this.platformActorToken(),
        subjectType: 'service_account',
        subjectId: this.deps.platformSubjectId(),
      })
    } catch (error) {
      this.deps.log('project.unlink.release_skipped', {repositoryId, error: (error as Error).message})
    }
  }

  // ---- repository access --------------------------------------------------

  /**
   * Converges gateway repository relationships on desired access: every active
   * member with a connected Lore identity, and the account's service account,
   * can access every live project. Only relationships recorded in the grant
   * ledger are ever revoked, and a project's linker keeps their owner relation.
   */
  async reconcileAccess(accountId: string): Promise<ReconcileSummary> {
    const [projects, members, ledger, serviceAccountId] = await Promise.all([
      this.deps.store.listLiveProjects(accountId),
      this.deps.store.listMembers(accountId),
      this.deps.store.listGrants(accountId),
      this.deps.store.getServiceAccountId(accountId),
    ])
    const desired = new Map<string, Pick<GrantRecord, 'repositoryId' | 'subjectType' | 'subjectId'>>()
    for (const project of projects) {
      for (const member of members) {
        if (!member.gatewaySubjectId || member.userId === project.linkedByUserId) continue
        const entry = {repositoryId: project.loreRepositoryId, subjectType: 'user' as const, subjectId: member.gatewaySubjectId}
        desired.set(grantIdentity(entry), entry)
      }
      if (serviceAccountId) {
        const entry = {repositoryId: project.loreRepositoryId, subjectType: 'service_account' as const, subjectId: serviceAccountId}
        desired.set(grantIdentity(entry), entry)
      }
    }
    const granted = new Map(ledger.filter((grant) => grant.state === 'granted').map((grant) => [grantIdentity(grant), grant]))
    const attempts = new Map(ledger.map((grant) => [grantIdentity(grant), grant.attempts]))
    const toGrant = [...desired.entries()].filter(([key]) => !granted.has(key)).map(([, entry]) => entry)
    const toRevoke = [...granted.entries()].filter(([key]) => !desired.has(key)).map(([, grant]) => grant)
    const pendingMembers = members.filter((member) => !member.gatewaySubjectId).length
    const summary: ReconcileSummary = {granted: 0, revoked: 0, failed: 0, pendingMembers}
    if (toGrant.length === 0 && toRevoke.length === 0) return summary

    const actorToken = await this.platformActorToken()
    for (const entry of toGrant) {
      const previousAttempts = attempts.get(grantIdentity(entry)) ?? 0
      try {
        await this.deps.gateway.upsertRelationship({...entry, actorToken, relation: 'collaborator'})
        await this.deps.store.saveGrant({customerAccountId: accountId, ...entry, state: 'granted', attempts: 0})
        summary.granted += 1
      } catch (error) {
        summary.failed += 1
        await this.recordFailure({customerAccountId: accountId, ...entry, state: 'revoked', attempts: previousAttempts}, error)
      }
    }
    for (const grant of toRevoke) {
      try {
        await this.deps.gateway.removeRelationship({
          repositoryId: grant.repositoryId,
          actorToken,
          subjectType: grant.subjectType,
          subjectId: grant.subjectId,
        })
        await this.deps.store.saveGrant({...grant, state: 'revoked', attempts: 0, lastError: undefined})
        summary.revoked += 1
      } catch (error) {
        summary.failed += 1
        await this.recordFailure(grant, error)
      }
    }
    this.deps.log('access.reconciled', {accountId, ...summary})
    return summary
  }

  private async recordFailure(grant: GrantRecord, error: unknown): Promise<void> {
    const message = error instanceof AccountError ? error.message : 'Unexpected error'
    this.deps.log('access.reconcile.failed', {
      accountId: grant.customerAccountId,
      repositoryId: grant.repositoryId,
      subjectType: grant.subjectType,
      error: message,
    })
    await this.deps.store.saveGrant({...grant, attempts: grant.attempts + 1, lastError: message})
  }

  // ---- team ---------------------------------------------------------------

  async getTeam(actor: Actor): Promise<TeamView> {
    const [members, invitations] = await Promise.all([
      this.deps.store.listMembers(actor.accountId),
      isManagerRole(actor.role) ? this.deps.store.listPendingInvitations(actor.accountId) : Promise.resolve([]),
    ])
    return {
      members: members.map((member) => ({...member, repositoryAccess: member.gatewaySubjectId ? 'synced' : 'pending_identity'})),
      invitations,
    }
  }

  async changeMemberRole(actor: Actor, targetUserId: string, roleInput: unknown): Promise<void> {
    this.requireManager(actor)
    const role = parseMemberRole(roleInput)
    if (role === 'owner') throw new AccountError('bad_request', 'Account ownership cannot be assigned here.')
    if (actor.role !== 'owner') throw new AccountError('forbidden', 'Only the account owner can change roles.')
    const target = await this.requireTarget(actor, targetUserId)
    await this.deps.store.setMemberRole(actor.accountId, target.userId, role)
    this.deps.log('team.role_changed', {accountId: actor.accountId, targetUserId: target.userId, role})
  }

  async revokeMember(actor: Actor, targetUserId: string): Promise<void> {
    this.requireManager(actor)
    const target = await this.requireTarget(actor, targetUserId)
    if (actor.role === 'admin' && target.role !== 'member') {
      throw new AccountError('forbidden', 'Admins can only remove members.')
    }
    await this.deps.store.revokeMember(actor.accountId, target.userId, this.deps.now())
    this.deps.log('team.member_revoked', {accountId: actor.accountId, targetUserId: target.userId})
    await this.reconcileAccess(actor.accountId)
  }

  /** A member removes their own membership; the owner cannot leave. */
  async leaveAccount(actor: Actor): Promise<void> {
    if (actor.role === 'owner') throw new AccountError('forbidden', 'The account owner cannot leave the account.')
    await this.deps.store.revokeMember(actor.accountId, actor.userId, this.deps.now())
    this.deps.log('team.member_left', {accountId: actor.accountId, userId: actor.userId})
    await this.reconcileAccess(actor.accountId)
  }

  private async requireTarget(actor: Actor, targetUserId: string): Promise<MemberRecord> {
    const id = requireText(targetUserId, 'Member', 128)
    if (id === actor.userId) throw new AccountError('bad_request', 'Please choose another team member.')
    const target = await this.deps.store.getMember(actor.accountId, id)
    if (!target) throw new AccountError('not_found', 'That team member was not found.')
    if (target.role === 'owner') throw new AccountError('forbidden', 'The account owner cannot be changed.')
    return target
  }

  async renameAccount(actor: Actor, nameInput: unknown): Promise<string> {
    this.requireManager(actor)
    const name = requireText(nameInput, 'Account name', ACCOUNT_NAME_MAX_LENGTH)
    await this.deps.store.renameAccount(actor.accountId, name)
    this.deps.log('account.renamed', {accountId: actor.accountId})
    return name
  }

  // ---- preferences --------------------------------------------------------

  getPreferences(userId: string): Promise<Preferences> {
    return this.deps.store.getPreferences(userId)
  }

  async updatePreferences(userId: string, input: Partial<Record<keyof Preferences, unknown>>): Promise<Preferences> {
    const current = await this.deps.store.getPreferences(userId)
    const next = {...current}
    for (const key of Object.keys(current) as Array<keyof Preferences>) {
      const value = input[key]
      if (value === undefined) continue
      if (typeof value !== 'boolean') throw new AccountError('bad_request', `${key} must be true or false.`)
      next[key] = value
    }
    await this.deps.store.savePreferences(userId, next)
    this.deps.log('preferences.updated', {userId})
    return next
  }

  /** Sets the Lore display name once, as enforced by the gateway. */
  async setLoreDisplayName(userId: string, nameInput: unknown): Promise<void> {
    const name = requireText(nameInput, 'Display name', DISPLAY_NAME_MAX_LENGTH)
    if (name.includes('@')) throw new AccountError('bad_request', 'Display name cannot look like an email address.')
    const userToken = await this.freshUserToken(userId)
    await this.deps.gateway.setUserDisplayName(userToken, name)
    this.deps.log('preferences.lore_display_name_set', {userId})
  }

  // ---- API keys -----------------------------------------------------------

  async listApiKeys(actor: Actor): Promise<ApiKeyRecord[]> {
    this.requireManager(actor)
    return this.deps.store.listApiKeys(actor.accountId)
  }

  async issueApiKey(actor: Actor, input: {label: unknown; lifetimeDays: unknown}): Promise<{plaintext: string; record: ApiKeyRecord}> {
    this.requireManager(actor)
    const label = requireText(input.label, 'Key label', API_KEY_LABEL_MAX_LENGTH)
    const lifetimeDays = Number(input.lifetimeDays)
    if (!Number.isInteger(lifetimeDays) || lifetimeDays < 1 || lifetimeDays > API_KEY_MAX_LIFETIME_DAYS) {
      throw new AccountError('bad_request', `Lifetime must be between 1 and ${API_KEY_MAX_LIFETIME_DAYS} days.`)
    }
    const serviceAccountId =
      (await this.deps.store.getServiceAccountId(actor.accountId)) ??
      (await this.deps.store.insertServiceAccountId(actor.accountId, `acct-${actor.accountId}`))
    const plaintext = await this.deps.gateway.issueApiKey({serviceAccountId, displayName: label, lifetimeDays})
    const {keyId, keyPrefix} = parseApiKey(plaintext)
    const now = this.deps.now()
    const record: ApiKeyRecord = {
      keyId,
      customerAccountId: actor.accountId,
      label,
      keyPrefix,
      createdByUserId: actor.userId,
      expiresAt: new Date(now.getTime() + lifetimeDays * 86_400_000),
      createdAt: now,
    }
    await this.deps.store.insertApiKey(record)
    this.deps.log('api_key.issued', {accountId: actor.accountId, keyId})
    await this.reconcileAccess(actor.accountId)
    return {plaintext, record}
  }

  async revokeApiKey(actor: Actor, keyIdInput: unknown): Promise<void> {
    this.requireManager(actor)
    const keyId = requireText(keyIdInput, 'Key', 64)
    const key = (await this.deps.store.listApiKeys(actor.accountId)).find((candidate) => candidate.keyId === keyId)
    if (!key || key.revokedAt) throw new AccountError('not_found', 'That API key was not found.')
    await this.deps.gateway.revokeApiKey(keyId)
    await this.deps.store.revokeApiKey(actor.accountId, keyId, this.deps.now())
    this.deps.log('api_key.revoked', {accountId: actor.accountId, keyId})
  }

  private requireManager(actor: Actor): void {
    if (!isManagerRole(actor.role)) throw new AccountError('forbidden', 'Only account owners and admins can do this.')
  }
}

function grantIdentity(grant: Pick<GrantRecord, 'repositoryId' | 'subjectType' | 'subjectId'>): string {
  return [grant.repositoryId, grant.subjectType, grant.subjectId].join('|')
}
