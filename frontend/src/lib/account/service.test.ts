import {describe, expect, it, vi} from 'vitest'
import {AccountError} from './types'
import {
  ACCOUNT,
  FAR_FUTURE,
  PLATFORM_SUBJECT,
  REPO_A,
  REPO_B,
  connectIdentity,
  createHarness,
  type Harness,
} from './testing'

const OWNER_PERMISSIONS = ['read', 'write', 'share', 'delete']

function allowRepo(harness: Harness, repositoryId: string, permissions = OWNER_PERMISSIONS): void {
  harness.gateway.permissions = [...harness.gateway.permissions, {resourceId: `urc-${repositoryId}`, permissions}]
}

async function linkRepo(harness: Harness, repositoryId = REPO_A, name = 'Hero Assets') {
  allowRepo(harness, repositoryId)
  if (!(await harness.service.identityStatus(harness.owner.userId)).connected) {
    await connectIdentity(harness, harness.owner.userId, 'subject-owner')
  }
  return harness.service.linkProject(harness.owner, {repositoryId, name})
}

async function rejection(promise: Promise<unknown>): Promise<AccountError> {
  const error = await promise.then(
    () => undefined,
    (caught: unknown) => caught,
  )
  expect(error).toBeInstanceOf(AccountError)
  return error as AccountError
}

describe('gateway identity', () => {
  it('starts a connect session bound to the user and returns the login URL', async () => {
    const h = createHarness()
    const {loginUrl} = await h.service.startIdentityConnect('owner-1', '/account/x', 'https://portals.test/cb')
    expect(loginUrl).toContain('https://gateway.test/login')
    const session = [...h.store.connectSessions.values()][0]
    expect(session).toMatchObject({userId: 'owner-1', nextPath: '/account/x'})
    expect(session.expiresAt.getTime()).toBe(h.clock.now.getTime() + 15 * 60 * 1000)
    expect(h.gateway.callsTo('startAuthSession')).toEqual([{clientState: session.clientState, redirectUri: 'https://portals.test/cb'}])
  })

  it('stores the encrypted refresh credential and returns the path to resume', async () => {
    const h = createHarness()
    const {loginUrl} = await h.service.startIdentityConnect('owner-1', '/account/x', 'https://portals.test/cb')
    const clientState = new URL(loginUrl).searchParams.get('state') as string
    const result = await h.service.completeIdentityConnect('owner-1', {sessionCode: `code-${clientState}`, clientState})
    expect(result).toEqual({nextPath: '/account/x'})
    const credential = h.store.credentials.get('owner-1')
    expect(credential).toMatchObject({subjectId: 'subject-1'})
    expect(credential?.refreshCiphertext).toBe('enc:{"refreshToken":"refresh-0"}')
    expect(await h.service.identityStatus('owner-1')).toEqual({connected: true, subjectId: 'subject-1'})
  })

  it('redeems a connect session only once', async () => {
    const h = createHarness()
    const {loginUrl} = await h.service.startIdentityConnect('owner-1', '/account', 'https://portals.test/cb')
    const clientState = new URL(loginUrl).searchParams.get('state') as string
    const params = {sessionCode: `code-${clientState}`, clientState}
    await h.service.completeIdentityConnect('owner-1', params)
    expect((await rejection(h.service.completeIdentityConnect('owner-1', params))).code).toBe('bad_request')
  })

  it('rejects mismatched codes, other users, expired sessions, and unknown state', async () => {
    const h = createHarness()
    const {loginUrl} = await h.service.startIdentityConnect('owner-1', '/account', 'https://portals.test/cb')
    const clientState = new URL(loginUrl).searchParams.get('state') as string
    expect((await rejection(h.service.completeIdentityConnect('owner-1', {sessionCode: 'wrong', clientState}))).code).toBe('bad_request')
    const again = await h.service.startIdentityConnect('owner-1', '/account', 'https://portals.test/cb')
    const secondState = new URL(again.loginUrl).searchParams.get('state') as string
    expect((await rejection(h.service.completeIdentityConnect('admin-1', {sessionCode: `code-${secondState}`, clientState: secondState}))).code).toBe('bad_request')
    h.clock.now = new Date(h.clock.now.getTime() + 16 * 60 * 1000)
    expect((await rejection(h.service.completeIdentityConnect('owner-1', {sessionCode: `code-${secondState}`, clientState: secondState}))).code).toBe('bad_request')
    expect((await rejection(h.service.completeIdentityConnect('owner-1', {sessionCode: 'x', clientState: 'unknown'}))).code).toBe('bad_request')
    expect(h.gateway.callsTo('getAuthSession')).toHaveLength(0)
  })

  it('asks the user to retry when the gateway sign-in was not completed', async () => {
    const h = createHarness()
    h.gateway.sessionCompleted = false
    const {loginUrl} = await h.service.startIdentityConnect('owner-1', '/account', 'https://portals.test/cb')
    const clientState = new URL(loginUrl).searchParams.get('state') as string
    expect((await rejection(h.service.completeIdentityConnect('owner-1', {sessionCode: `code-${clientState}`, clientState}))).code).toBe('identity_required')
  })

  it('refuses to connect a Lore identity already used by another user', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'shared-subject')
    expect((await rejection(connectIdentity(h, 'admin-1', 'shared-subject'))).code).toBe('conflict')
  })

  it('disconnects by revoking at the gateway and clearing the credential', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    await h.service.disconnectIdentity('owner-1')
    expect(h.gateway.callsTo('revokeAuthSession')).toEqual([{refreshToken: 'refresh-0'}])
    expect(await h.service.identityStatus('owner-1')).toEqual({connected: false})
    await h.service.disconnectIdentity('owner-1')
    await h.service.disconnectIdentity('never-connected')
    expect(h.gateway.callsTo('revokeAuthSession')).toHaveLength(1)
  })

  it('still clears the credential when gateway revocation fails', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    h.gateway.failOn.set('revokeAuthSession', new Error('boom'))
    await h.service.disconnectIdentity('owner-1')
    expect((await h.service.identityStatus('owner-1')).connected).toBe(false)
    expect(h.logs.some((entry) => entry.event === 'identity.disconnect.revoke_failed')).toBe(true)
  })

  it('rotates the stored refresh credential on every refresh', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    expect(await h.service.freshUserToken('owner-1')).toBe('user-token-1')
    expect(await h.service.freshUserToken('owner-1')).toBe('user-token-2')
    expect(h.gateway.callsTo('refreshAuthSession')).toEqual([{refreshToken: 'refresh-0'}, {refreshToken: 'refresh-1'}])
    expect(h.store.credentials.get('owner-1')?.refreshCiphertext).toBe('enc:{"refreshToken":"refresh-2"}')
  })

  it('shares one refresh among concurrent callers', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    const tokens = await Promise.all([h.service.freshUserToken('owner-1'), h.service.freshUserToken('owner-1'), h.service.freshUserToken('owner-1')])
    expect(new Set(tokens).size).toBe(1)
    expect(h.gateway.callsTo('refreshAuthSession')).toHaveLength(1)
  })

  it('requires a connected identity', async () => {
    const h = createHarness()
    expect((await rejection(h.service.freshUserToken('owner-1'))).code).toBe('identity_required')
  })

  it('clears the credential and asks to reconnect when the gateway rejects the session', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    h.gateway.failOn.set('refreshAuthSession', new AccountError('forbidden', 'expired'))
    expect((await rejection(h.service.freshUserToken('owner-1'))).code).toBe('identity_required')
    expect((await h.service.identityStatus('owner-1')).connected).toBe(false)
  })

  it('propagates unexpected refresh failures without clearing the credential', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    h.gateway.failOn.set('refreshAuthSession', new AccountError('unavailable', 'down'))
    expect((await rejection(h.service.freshUserToken('owner-1'))).code).toBe('unavailable')
    expect((await h.service.identityStatus('owner-1')).connected).toBe(true)
  })

  it('treats an empty refresh response as an ended session and keeps the credential when no new refresh token is issued', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    h.gateway.refreshAuthSession = async () => null
    expect((await rejection(h.service.freshUserToken('owner-1'))).code).toBe('identity_required')
    h.gateway.refreshAuthSession = async () => ({userToken: 'plain', expiresAt: FAR_FUTURE, userId: 'subject-owner'})
    expect(await h.service.freshUserToken('owner-1')).toBe('plain')
    expect(h.store.credentials.get('owner-1')?.refreshCiphertext).toBe('enc:{"refreshToken":"refresh-0"}')
  })
})

describe('identity linking', () => {
  it('binds a verified subject via the cognito bridge and reconciles every membership', async () => {
    const h = createHarness()
    await linkRepo(h)
    h.store.cognitoSubjects.set('subject-member', 'member-1')
    h.gateway.sessionSubject = 'subject-member'
    const result = await h.service.linkIdentity('ut-member')
    expect(result).toEqual({linked: true, accountCount: 1})
    expect(h.gateway.callsTo('verifyUser')).toEqual([{userToken: 'ut-member'}])
    expect(h.store.credentials.get('member-1')).toMatchObject({subjectId: 'subject-member'})
    expect(h.store.credentials.get('member-1')?.refreshCiphertext).toBeUndefined()
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(true)
    expect(h.logs.some((entry) => entry.event === 'identity.link.completed')).toBe(true)
  })

  it('relinks a connected user without touching the stored refresh credential', async () => {
    const h = createHarness()
    await connectIdentity(h, 'member-1', 'subject-member')
    h.gateway.sessionSubject = 'subject-member'
    const before = h.store.credentials.get('member-1')?.refreshCiphertext
    const result = await h.service.linkIdentity('ut')
    expect(result).toEqual({linked: true, accountCount: 1})
    expect(h.store.credentials.get('member-1')?.refreshCiphertext).toBe(before)
  })

  it('reports no_account for an identity with no application user', async () => {
    const h = createHarness()
    h.gateway.sessionSubject = 'subject-stranger'
    const result = await h.service.linkIdentity('ut')
    expect(result).toEqual({linked: false, accountCount: 0})
    expect(h.store.credentials.size).toBe(0)
    expect(h.logs.some((entry) => entry.event === 'identity.link.no_account')).toBe(true)
  })

  it('propagates gateway verification failures', async () => {
    const h = createHarness()
    h.gateway.failOn.set('verifyUser', new AccountError('forbidden', 'expired'))
    expect((await rejection(h.service.linkIdentity('bad'))).code).toBe('forbidden')
  })
})

describe('projects', () => {
  it('links a repository the user owns, grants the platform owner, and records the project', async () => {
    const h = createHarness()
    const project = await linkRepo(h)
    expect(project).toMatchObject({customerAccountId: ACCOUNT, loreRepositoryId: REPO_A, name: 'Hero Assets', linkedByUserId: 'owner-1'})
    expect(h.gateway.relationships.has(`${REPO_A}|service_account|${PLATFORM_SUBJECT}|owner`)).toBe(true)
    const grant = h.gateway.callsTo('upsertRelationship')[0] as {actorToken: string}
    expect(grant.actorToken).toBe('user-token-1')
    expect(await h.service.listProjects(h.member)).toEqual([project])
    expect((await h.service.requireProject(h.member, project.id)).id).toBe(project.id)
  })

  it('accepts a gateway resource id and trims the project name', async () => {
    const h = createHarness()
    allowRepo(h, REPO_A)
    await connectIdentity(h, 'owner-1', 'subject-owner')
    const project = await h.service.linkProject(h.owner, {repositoryId: `urc-${REPO_A}`, name: '  Spaced  '})
    expect(project).toMatchObject({loreRepositoryId: REPO_A, name: 'Spaced'})
  })

  it('denies linking when the user is not an owner of the repository', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    allowRepo(h, REPO_A, ['read', 'write'])
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: REPO_A, name: 'x'}))).code).toBe('forbidden')
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: REPO_B, name: 'x'}))).code).toBe('forbidden')
    expect(h.gateway.callsTo('upsertRelationship')).toHaveLength(0)
    expect(await h.service.listProjects(h.owner)).toEqual([])
  })

  it('requires a manager, a valid repository id, and a valid name', async () => {
    const h = createHarness()
    expect((await rejection(h.service.linkProject(h.member, {repositoryId: REPO_A, name: 'x'}))).code).toBe('forbidden')
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: 'nope', name: 'x'}))).code).toBe('bad_request')
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: REPO_A, name: ' '}))).code).toBe('bad_request')
  })

  it('requires the linking user to have connected their Lore identity', async () => {
    const h = createHarness()
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: REPO_A, name: 'x'}))).code).toBe('identity_required')
  })

  it('refuses to link a repository that is already linked', async () => {
    const h = createHarness()
    await linkRepo(h)
    expect((await rejection(h.service.linkProject(h.owner, {repositoryId: REPO_A, name: 'again'}))).code).toBe('conflict')
  })

  it('unlinks a project, revokes member access, and releases platform ownership', async () => {
    const h = createHarness()
    await connectIdentity(h, 'member-1', 'subject-member')
    const project = await linkRepo(h)
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(true)
    await h.service.unlinkProject(h.owner, project.id)
    expect(await h.service.listProjects(h.owner)).toEqual([])
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(false)
    expect(h.gateway.relationships.has(`${REPO_A}|service_account|${PLATFORM_SUBJECT}|owner`)).toBe(false)
    expect((await rejection(h.service.requireProject(h.owner, project.id))).code).toBe('not_found')
  })

  it('unlinks even when releasing platform ownership is refused', async () => {
    const h = createHarness()
    const project = await linkRepo(h)
    h.gateway.failOn.set('removeRelationship', new AccountError('forbidden', 'final owner'))
    await h.service.unlinkProject(h.owner, project.id)
    expect(await h.service.listProjects(h.owner)).toEqual([])
    expect(h.logs.some((entry) => entry.event === 'project.unlink.release_skipped')).toBe(true)
  })

  it('restricts unlinking to managers and to existing projects', async () => {
    const h = createHarness()
    const project = await linkRepo(h)
    expect((await rejection(h.service.unlinkProject(h.member, project.id))).code).toBe('forbidden')
    expect((await rejection(h.service.unlinkProject(h.owner, 'missing'))).code).toBe('not_found')
    expect((await rejection(h.service.unlinkProject(h.owner, ''))).code).toBe('bad_request')
  })
})

describe('repository access reconciliation', () => {
  it('grants connected members except the linker and reports members without an identity', async () => {
    const h = createHarness()
    await connectIdentity(h, 'admin-1', 'subject-admin')
    await linkRepo(h)
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-admin|collaborator`)).toBe(true)
    expect([...h.gateway.relationships].some((entry) => entry.includes('subject-owner'))).toBe(false)
    const summary = await h.service.reconcileAccess(ACCOUNT)
    expect(summary).toEqual({granted: 0, revoked: 0, failed: 0, pendingMembers: 1})
  })

  it('grants access when a member connects later', async () => {
    const h = createHarness()
    await linkRepo(h)
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(false)
    await connectIdentity(h, 'member-1', 'subject-member')
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({granted: 1, failed: 0})
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(true)
  })

  it('revokes access when a member is removed', async () => {
    const h = createHarness()
    await connectIdentity(h, 'member-1', 'subject-member')
    await linkRepo(h)
    await h.service.revokeMember(h.owner, 'member-1')
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(false)
    expect([...h.store.grants.values()].find((grant) => grant.subjectId === 'subject-member')?.state).toBe('revoked')
  })

  it('revokes access when a member disconnects their identity', async () => {
    const h = createHarness()
    await connectIdentity(h, 'member-1', 'subject-member')
    await linkRepo(h)
    await h.service.disconnectIdentity('member-1')
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({revoked: 1})
    expect(h.gateway.relationships.has(`${REPO_A}|user|subject-member|collaborator`)).toBe(false)
  })

  it('records failures, counts attempts, and succeeds on retry', async () => {
    const h = createHarness()
    await linkRepo(h)
    await connectIdentity(h, 'member-1', 'subject-member')
    h.gateway.failOn.set('upsertRelationship', new AccountError('unavailable', 'down'))
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({granted: 0, failed: 1})
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({failed: 1})
    const failed = [...h.store.grants.values()].find((grant) => grant.subjectId === 'subject-member')
    expect(failed).toMatchObject({state: 'revoked', attempts: 2, lastError: 'down'})
    h.gateway.failOn.clear()
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({granted: 1, failed: 0})
    const recovered = [...h.store.grants.values()].find((grant) => grant.subjectId === 'subject-member')
    expect(recovered).toMatchObject({state: 'granted', attempts: 0})
  })

  it('keeps a grant when revocation fails and hides unexpected error details', async () => {
    const h = createHarness()
    await connectIdentity(h, 'member-1', 'subject-member')
    await linkRepo(h)
    await h.service.disconnectIdentity('member-1')
    h.gateway.failOn.set('removeRelationship', new Error('secret internals'))
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({revoked: 0, failed: 1})
    const grant = [...h.store.grants.values()].find((entry) => entry.subjectId === 'subject-member')
    expect(grant).toMatchObject({state: 'granted', attempts: 1, lastError: 'Unexpected error'})
  })

  it('does nothing and skips the platform token when access already matches', async () => {
    const h = createHarness()
    await linkRepo(h)
    const before = h.gateway.callsTo('exchangeApiKey').length
    expect(await h.service.reconcileAccess(ACCOUNT)).toMatchObject({granted: 0, revoked: 0, failed: 0})
    expect(h.gateway.callsTo('exchangeApiKey')).toHaveLength(before)
  })

  it('reuses the platform token until it nears expiry', async () => {
    const h = createHarness()
    await linkRepo(h)
    await connectIdentity(h, 'member-1', 'subject-member')
    await h.service.reconcileAccess(ACCOUNT)
    await connectIdentity(h, 'admin-1', 'subject-admin')
    await h.service.reconcileAccess(ACCOUNT)
    expect(h.gateway.callsTo('exchangeApiKey')).toHaveLength(1)
    h.clock.now = new Date((FAR_FUTURE - 10) * 1000)
    await h.service.disconnectIdentity('admin-1')
    await h.service.reconcileAccess(ACCOUNT)
    expect(h.gateway.callsTo('exchangeApiKey')).toHaveLength(2)
  })

  it('grants the account service account on every linked project', async () => {
    const h = createHarness()
    await linkRepo(h)
    await linkRepo(h, REPO_B, 'Second')
    await h.service.issueApiKey(h.owner, {label: 'ci', lifetimeDays: 30})
    expect(h.gateway.relationships.has(`${REPO_A}|service_account|acct-${ACCOUNT}|collaborator`)).toBe(true)
    expect(h.gateway.relationships.has(`${REPO_B}|service_account|acct-${ACCOUNT}|collaborator`)).toBe(true)
  })
})

describe('team', () => {
  it('shows invitations to managers only and flags members without a Lore identity', async () => {
    const h = createHarness()
    h.store.invitations.push({accountId: ACCOUNT, id: 'inv-1', role: 'member', expiresAt: new Date(Date.now() + 86_400_000), createdAt: h.clock.now})
    await connectIdentity(h, 'admin-1', 'subject-admin')
    const managerView = await h.service.getTeam(h.owner)
    expect(managerView.invitations).toHaveLength(1)
    expect(managerView.members.map((member) => [member.userId, member.repositoryAccess])).toEqual([
      ['owner-1', 'pending_identity'],
      ['admin-1', 'synced'],
      ['member-1', 'pending_identity'],
    ])
    expect((await h.service.getTeam(h.member)).invitations).toEqual([])
  })

  it('lets only the owner change roles, never to or from owner', async () => {
    const h = createHarness()
    await h.service.changeMemberRole(h.owner, 'member-1', 'admin')
    expect((await h.store.getMember(ACCOUNT, 'member-1'))?.role).toBe('admin')
    expect((await rejection(h.service.changeMemberRole(h.owner, 'member-1', 'owner'))).code).toBe('bad_request')
    expect((await rejection(h.service.changeMemberRole(h.owner, 'member-1', 'root'))).code).toBe('bad_request')
    expect((await rejection(h.service.changeMemberRole(h.admin, 'member-1', 'member'))).code).toBe('forbidden')
    expect((await rejection(h.service.changeMemberRole(h.member, 'admin-1', 'member'))).code).toBe('forbidden')
    expect((await rejection(h.service.changeMemberRole(h.owner, 'owner-1', 'admin'))).code).toBe('bad_request')
    expect((await rejection(h.service.changeMemberRole(h.owner, 'ghost', 'admin'))).code).toBe('not_found')
  })

  it('lets admins remove members but not admins or the owner', async () => {
    const h = createHarness()
    expect((await rejection(h.service.revokeMember(h.admin, 'owner-1'))).code).toBe('forbidden')
    expect((await rejection(h.service.revokeMember(h.admin, 'admin-1'))).code).toBe('bad_request')
    await h.service.changeMemberRole(h.owner, 'member-1', 'admin')
    expect((await rejection(h.service.revokeMember(h.admin, 'member-1'))).code).toBe('forbidden')
    await h.service.revokeMember(h.owner, 'member-1')
    expect(await h.store.getMember(ACCOUNT, 'member-1')).toBeNull()
    expect((await rejection(h.service.revokeMember(h.member, 'admin-1'))).code).toBe('forbidden')
  })

  it('lets a member leave but not the owner', async () => {
    const h = createHarness()
    await h.service.leaveAccount(h.member)
    expect(await h.store.getMember(ACCOUNT, 'member-1')).toBeNull()
    expect((await rejection(h.service.leaveAccount(h.owner))).code).toBe('forbidden')
  })

  it('renames the account for managers with a valid name', async () => {
    const h = createHarness()
    expect(await h.service.renameAccount(h.admin, '  New Name ')).toBe('New Name')
    expect(h.store.accountNames.get(ACCOUNT)).toBe('New Name')
    expect((await rejection(h.service.renameAccount(h.member, 'x'))).code).toBe('forbidden')
    expect((await rejection(h.service.renameAccount(h.owner, ''))).code).toBe('bad_request')
  })
})

describe('preferences', () => {
  it('returns defaults, applies partial updates, and rejects non-boolean values', async () => {
    const h = createHarness()
    expect(await h.service.getPreferences('owner-1')).toEqual({notifyProductEmail: true, notifySecurityEmail: true, analyticsConsent: false})
    expect(await h.service.updatePreferences('owner-1', {analyticsConsent: true})).toEqual({notifyProductEmail: true, notifySecurityEmail: true, analyticsConsent: true})
    expect(await h.service.updatePreferences('owner-1', {notifyProductEmail: false})).toEqual({notifyProductEmail: false, notifySecurityEmail: true, analyticsConsent: true})
    expect((await rejection(h.service.updatePreferences('owner-1', {analyticsConsent: 'yes'}))).code).toBe('bad_request')
  })

  it('sets the Lore display name through the gateway with a fresh token', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    await h.service.setLoreDisplayName('owner-1', ' Studio Lead ')
    expect(h.gateway.callsTo('setUserDisplayName')).toEqual([{userToken: 'user-token-1', displayName: 'Studio Lead'}])
  })

  it('rejects email-like names and requires a connected identity', async () => {
    const h = createHarness()
    expect((await rejection(h.service.setLoreDisplayName('owner-1', 'me@example.com'))).code).toBe('bad_request')
    expect((await rejection(h.service.setLoreDisplayName('owner-1', 'Fine Name'))).code).toBe('identity_required')
    expect((await rejection(h.service.setLoreDisplayName('owner-1', ''))).code).toBe('bad_request')
  })
})

describe('API keys', () => {
  it('issues a key through the gateway and stores only its metadata', async () => {
    const h = createHarness()
    const {plaintext, record} = await h.service.issueApiKey(h.owner, {label: ' CI ', lifetimeDays: 30})
    expect(plaintext).toBe(h.gateway.nextKey)
    expect(record).toMatchObject({keyId: '11111111-2222-3333-4444-555555555555', label: 'CI', keyPrefix: 'lore_sk_11111111…', createdByUserId: 'owner-1'})
    expect(record.expiresAt.getTime()).toBe(h.clock.now.getTime() + 30 * 86_400_000)
    expect(JSON.stringify([...h.store.apiKeys.values()])).not.toContain('c2VjcmV0')
    expect(h.gateway.callsTo('issueApiKey')).toEqual([{serviceAccountId: `acct-${ACCOUNT}`, displayName: 'CI', lifetimeDays: 30}])
    expect(await h.service.listApiKeys(h.owner)).toHaveLength(1)
  })

  it('reuses the account service account across keys', async () => {
    const h = createHarness()
    await h.service.issueApiKey(h.owner, {label: 'a', lifetimeDays: 1})
    await h.service.issueApiKey(h.owner, {label: 'b', lifetimeDays: 1})
    expect(new Set((h.gateway.callsTo('issueApiKey') as Array<{serviceAccountId: string}>).map((call) => call.serviceAccountId)).size).toBe(1)
  })

  it('validates label and lifetime and restricts to managers', async () => {
    const h = createHarness()
    expect((await rejection(h.service.issueApiKey(h.member, {label: 'a', lifetimeDays: 1}))).code).toBe('forbidden')
    expect((await rejection(h.service.issueApiKey(h.owner, {label: '', lifetimeDays: 1}))).code).toBe('bad_request')
    for (const lifetimeDays of [0, 91, 1.5, 'abc', undefined]) {
      expect((await rejection(h.service.issueApiKey(h.owner, {label: 'a', lifetimeDays}))).code).toBe('bad_request')
    }
    expect((await rejection(h.service.listApiKeys(h.member))).code).toBe('forbidden')
  })

  it('rejects a key in an unexpected format and stores nothing', async () => {
    const h = createHarness()
    h.gateway.nextKey = 'not-a-key'
    expect((await rejection(h.service.issueApiKey(h.owner, {label: 'a', lifetimeDays: 1}))).code).toBe('unavailable')
    expect(h.store.apiKeys.size).toBe(0)
  })

  it('revokes at the gateway before marking the key revoked', async () => {
    const h = createHarness()
    const {record} = await h.service.issueApiKey(h.owner, {label: 'a', lifetimeDays: 1})
    h.gateway.failOn.set('revokeApiKey', new AccountError('unavailable', 'down'))
    expect((await rejection(h.service.revokeApiKey(h.owner, record.keyId))).code).toBe('unavailable')
    expect(h.store.apiKeys.get(record.keyId)?.revokedAt).toBeUndefined()
    h.gateway.failOn.clear()
    await h.service.revokeApiKey(h.owner, record.keyId)
    expect(h.store.apiKeys.get(record.keyId)?.revokedAt).toEqual(h.clock.now)
    expect((await rejection(h.service.revokeApiKey(h.owner, record.keyId))).code).toBe('not_found')
  })

  it('treats unknown keys as not found and restricts revocation to managers', async () => {
    const h = createHarness()
    expect((await rejection(h.service.revokeApiKey(h.owner, 'unknown'))).code).toBe('not_found')
    expect((await rejection(h.service.revokeApiKey(h.member, 'unknown'))).code).toBe('forbidden')
    expect((await rejection(h.service.revokeApiKey(h.owner, ''))).code).toBe('bad_request')
  })
})

describe('logging', () => {
  it('never logs tokens, emails, or credentials', async () => {
    const h = createHarness()
    await connectIdentity(h, 'owner-1', 'subject-owner')
    await linkRepo(h)
    await h.service.issueApiKey(h.owner, {label: 'ci', lifetimeDays: 1})
    const serialized = JSON.stringify(h.logs)
    for (const secret of ['refresh-', 'user-token', 'platform-token', 'c2VjcmV0', 'example.com', 'platform-api-key']) {
      expect(serialized).not.toContain(secret)
    }
    expect(h.logs.length).toBeGreaterThan(3)
  })

  it('supports an injected logger spy', async () => {
    const log = vi.fn()
    const h = createHarness({log})
    await h.service.renameAccount(h.owner, 'Renamed')
    expect(log).toHaveBeenCalledWith('account.renamed', {accountId: ACCOUNT})
  })
})
