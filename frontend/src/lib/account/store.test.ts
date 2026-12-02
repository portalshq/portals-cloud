import {beforeEach, describe, expect, it, vi} from 'vitest'

vi.mock('@/lib/leads/crypto', () => ({decryptJson: (value: string) => JSON.parse(value)}))

import {MemoryAccountStore, PgAccountStore} from './store'
import {AccountError, type ApiKeyRecord, type Project} from './types'

const at = new Date('2026-01-01T00:00:00Z')
const project = (overrides: Partial<Project> = {}): Project => ({
  id: 'p1', customerAccountId: 'acct', loreRepositoryId: 'a'.repeat(32), name: 'One', linkedByUserId: 'u1', createdAt: at, ...overrides,
})
const apiKey = (overrides: Partial<ApiKeyRecord> = {}): ApiKeyRecord => ({
  keyId: 'k1', customerAccountId: 'acct', label: 'ci', keyPrefix: 'lore_sk_1…', createdByUserId: 'u1', expiresAt: at, createdAt: at, ...overrides,
})

describe('MemoryAccountStore', () => {
  let store: MemoryAccountStore
  beforeEach(() => {
    store = new MemoryAccountStore()
  })

  it('manages projects with a global uniqueness rule on live repositories', async () => {
    await store.insertProject(project())
    await expect(store.insertProject(project({id: 'p2', customerAccountId: 'other'}))).rejects.toBeInstanceOf(AccountError)
    expect(await store.listLiveProjects('acct')).toHaveLength(1)
    expect(await store.getLiveProject('other', 'p1')).toBeNull()
    expect(await store.retireProject('other', 'p1', at)).toBe(false)
    expect(await store.retireProject('acct', 'p1', at)).toBe(true)
    expect(await store.retireProject('acct', 'p1', at)).toBe(false)
    await store.insertProject(project({id: 'p3'}))
    expect((await store.listLiveProjects('acct')).map((p) => p.id)).toEqual(['p3'])
  })

  it('orders projects newest first', async () => {
    await store.insertProject(project({id: 'old', loreRepositoryId: 'b'.repeat(32), createdAt: new Date(1)}))
    await store.insertProject(project({id: 'new', createdAt: new Date(2)}))
    expect((await store.listLiveProjects('acct')).map((p) => p.id)).toEqual(['new', 'old'])
  })

  it('lists active members by role then join date and exposes connected subjects', async () => {
    store.seedMember('acct', {userId: 'm', email: 'm@x', displayName: 'M', role: 'member', joinedAt: new Date(1)})
    store.seedMember('acct', {userId: 'o', email: 'o@x', displayName: 'O', role: 'owner', joinedAt: new Date(5)})
    store.seedMember('acct', {userId: 'a', email: 'a@x', displayName: 'A', role: 'admin', joinedAt: new Date(3)})
    store.seedMember('acct', {userId: 'b', email: 'b@x', displayName: 'B', role: 'member', joinedAt: new Date(0)})
    await store.saveGatewayCredential({userId: 'a', subjectId: 's-a', refreshCiphertext: 'c'})
    const members = await store.listMembers('acct')
    expect(members.map((m) => m.userId)).toEqual(['o', 'a', 'b', 'm'])
    expect(members.find((m) => m.userId === 'a')?.gatewaySubjectId).toBe('s-a')
    expect(await store.getMember('acct', 'zzz')).toBeNull()
    await store.setMemberRole('acct', 'm', 'admin')
    await store.setMemberRole('acct', 'ghost', 'admin')
    expect((await store.getMember('acct', 'm'))?.role).toBe('admin')
    await store.revokeMember('acct', 'm', at)
    await store.revokeMember('acct', 'ghost', at)
    await store.setMemberRole('acct', 'm', 'member')
    expect(await store.getMember('acct', 'm')).toBeNull()
    expect(await store.listMembers('other')).toEqual([])
  })

  it('filters expired and foreign invitations and records renames', async () => {
    store.invitations.push(
      {accountId: 'acct', id: 'live', role: 'member', expiresAt: new Date(Date.now() + 60_000), createdAt: at},
      {accountId: 'acct', id: 'old', role: 'member', expiresAt: new Date(1), createdAt: at},
      {accountId: 'other', id: 'x', role: 'member', expiresAt: new Date(Date.now() + 60_000), createdAt: at},
    )
    expect((await store.listPendingInvitations('acct')).map((i) => i.id)).toEqual(['live'])
    await store.renameAccount('acct', 'New')
    expect(store.accountNames.get('acct')).toBe('New')
  })

  it('stores credentials, rotates and clears them, and hides disconnected subjects', async () => {
    expect(await store.getGatewayCredential('u')).toBeNull()
    await store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c1'})
    await store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c1b'})
    await expect(store.saveGatewayCredential({userId: 'v', subjectId: 's', refreshCiphertext: 'c'})).rejects.toBeInstanceOf(AccountError)
    await store.rotateRefreshCiphertext('u', 'c2')
    await store.rotateRefreshCiphertext('nobody', 'c2')
    expect((await store.getGatewayCredential('u'))?.refreshCiphertext).toBe('c2')
    await store.clearGatewayCredential('u', at)
    await store.clearGatewayCredential('nobody', at)
    await store.rotateRefreshCiphertext('u', 'c3')
    expect(await store.getGatewayCredential('u')).toMatchObject({refreshCiphertext: undefined, disconnectedAt: at})
  })

  it('resolves users by gateway subject and binds without clobbering refresh credentials', async () => {
    store.cognitoSubjects.set('s-cognito', 'u-cognito')
    await store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c1'})
    expect(await store.findUserIdByGatewaySubject('s')).toBe('u')
    expect(await store.findUserIdByGatewaySubject('s-cognito')).toBe('u-cognito')
    expect(await store.findUserIdByGatewaySubject('none')).toBeNull()

    await store.bindGatewaySubject({userId: 'u-cognito', subjectId: 's-cognito'})
    expect(await store.getGatewayCredential('u-cognito')).toMatchObject({subjectId: 's-cognito', refreshCiphertext: undefined})
    await store.bindGatewaySubject({userId: 'u', subjectId: 's'})
    expect((await store.getGatewayCredential('u'))?.refreshCiphertext).toBe('c1')
    await expect(store.bindGatewaySubject({userId: 'v', subjectId: 's'})).rejects.toBeInstanceOf(AccountError)
  })

  it('lists the accounts an active member belongs to', async () => {
    store.seedMember('a1', {userId: 'u', email: 'u@x.test', displayName: 'U', role: 'member', joinedAt: at})
    store.seedMember('a2', {userId: 'u', email: 'u@x.test', displayName: 'U', role: 'owner', joinedAt: at})
    store.seedMember('a3', {userId: 'u', email: 'u@x.test', displayName: 'U', role: 'member', joinedAt: at})
    await store.revokeMember('a3', 'u', at)
    expect(await store.listMembershipAccountIds('u')).toEqual(['a1', 'a2'])
    expect(await store.listMembershipAccountIds('nobody')).toEqual([])
  })

  it('consumes connect sessions once for the owning user before expiry', async () => {
    const session = {clientState: 's', userId: 'u', sessionCode: 'code', nextPath: '/a', expiresAt: new Date(at.getTime() + 1000)}
    await store.insertConnectSession(session)
    expect(await store.consumeConnectSession('s', 'other', at)).toBeNull()
    expect(await store.consumeConnectSession('s', 'u', new Date(at.getTime() + 2000))).toBeNull()
    expect(await store.consumeConnectSession('s', 'u', at)).toMatchObject({sessionCode: 'code'})
    expect(await store.consumeConnectSession('s', 'u', at)).toBeNull()
    expect(await store.consumeConnectSession('none', 'u', at)).toBeNull()
  })

  it('tracks grants, service accounts, api keys and preferences', async () => {
    const grant = {customerAccountId: 'acct', repositoryId: 'r', subjectType: 'user' as const, subjectId: 's', state: 'granted' as const, attempts: 0}
    await store.saveGrant(grant)
    await store.saveGrant({...grant, state: 'revoked', attempts: 1})
    expect(await store.listGrants('acct')).toEqual([{...grant, state: 'revoked', attempts: 1}])
    expect(await store.listGrants('other')).toEqual([])

    expect(await store.getServiceAccountId('acct')).toBeNull()
    expect(await store.insertServiceAccountId('acct', 'sa-1')).toBe('sa-1')
    expect(await store.insertServiceAccountId('acct', 'sa-2')).toBe('sa-1')

    await store.insertApiKey(apiKey())
    await store.insertApiKey(apiKey({keyId: 'k2', createdAt: new Date(at.getTime() + 1)}))
    expect((await store.listApiKeys('acct')).map((k) => k.keyId)).toEqual(['k2', 'k1'])
    expect(await store.revokeApiKey('other', 'k1', at)).toBe(false)
    expect(await store.revokeApiKey('acct', 'k1', at)).toBe(true)
    expect(await store.revokeApiKey('acct', 'k1', at)).toBe(false)
    expect(await store.revokeApiKey('acct', 'none', at)).toBe(false)

    expect(await store.getPreferences('u')).toEqual({notifyProductEmail: true, notifySecurityEmail: true, analyticsConsent: false})
    await store.savePreferences('u', {notifyProductEmail: false, notifySecurityEmail: true, analyticsConsent: true})
    expect((await store.getPreferences('u')).analyticsConsent).toBe(true)
  })
})

describe('PgAccountStore', () => {
  function fake(rows: unknown[] = [], error?: unknown) {
    const query = vi.fn(async (..._args: unknown[]) => {
      if (error) throw error
      return {rows}
    })
    return {store: new PgAccountStore({query} as never), query}
  }
  const sqlOf = (query: ReturnType<typeof vi.fn>, index = 0) => String(query.mock.calls[index][0]).replace(/\s+/g, ' ')

  it('never issues DELETE statements', async () => {
    const {store, query} = fake([{id: 'x'}])
    await store.listLiveProjects('a')
    await store.retireProject('a', 'p', at)
    await store.revokeMember('a', 'u', at)
    await store.clearGatewayCredential('u', at)
    await store.revokeApiKey('a', 'k', at)
    expect(query.mock.calls.every((call) => !/\bDELETE\b/i.test(String(call[0])))).toBe(true)
  })

  it('reads and scopes projects to the live, owning account', async () => {
    const {store, query} = fake([{...project(), unlinkedAt: null}])
    expect(await store.listLiveProjects('acct')).toEqual([{...project(), unlinkedAt: undefined}])
    expect(sqlOf(query)).toContain('customer_account_id = $1 AND unlinked_at IS NULL')
    expect(await store.getLiveProject('acct', 'p1')).toMatchObject({id: 'p1'})
    expect(query.mock.calls[1][1]).toEqual(['acct', 'p1'])
    expect(await fake([]).store.getLiveProject('acct', 'p1')).toBeNull()
  })

  it('maps unique violations to conflicts and rethrows other errors', async () => {
    await expect(fake([], {code: '23505'}).store.insertProject(project())).rejects.toMatchObject({code: 'conflict'})
    await expect(fake([], new Error('db down')).store.insertProject(project())).rejects.toThrow('db down')
    await expect(fake([], {code: '23505'}).store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c'})).rejects.toMatchObject({code: 'conflict'})
    await expect(fake([], 'weird').store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c'})).rejects.toBe('weird')
    const {store, query} = fake()
    await store.insertProject(project())
    expect(query.mock.calls[0][1]).toEqual(['p1', 'acct', 'a'.repeat(32), 'One', 'u1', at])
  })

  it('reports whether a project or key was actually retired', async () => {
    expect(await fake([{id: 'p'}]).store.retireProject('a', 'p', at)).toBe(true)
    expect(await fake([]).store.retireProject('a', 'p', at)).toBe(false)
    expect(await fake([{key_id: 'k'}]).store.revokeApiKey('a', 'k', at)).toBe(true)
    expect(await fake([]).store.revokeApiKey('a', 'k', at)).toBe(false)
  })

  it('decrypts member emails and surfaces connected subjects', async () => {
    const row = {userId: 'u', role: 'owner', joinedAt: at, displayName: 'U', identityCiphertext: JSON.stringify({email: 'u@x.test'}), gatewaySubjectId: 's'}
    const {store, query} = fake([row, {...row, userId: 'v', role: 'member', gatewaySubjectId: null}])
    const members = await store.listMembers('acct')
    expect(members[0]).toMatchObject({email: 'u@x.test', gatewaySubjectId: 's'})
    expect(members[1].gatewaySubjectId).toBeUndefined()
    expect(sqlOf(query)).toContain('membership.revoked_at IS NULL')
    expect(sqlOf(query)).toContain('credential.disconnected_at IS NULL')
    expect((await store.getMember('acct', 'v'))?.userId).toBe('v')
    expect(await store.getMember('acct', 'none')).toBeNull()
  })

  it('updates roles, revocations, names and invitations with scoped statements', async () => {
    const {store, query} = fake([{id: 'i', role: 'member'}])
    await store.setMemberRole('a', 'u', 'admin')
    await store.revokeMember('a', 'u', at)
    await store.renameAccount('a', 'N')
    expect(await store.listPendingInvitations('a')).toEqual([{id: 'i', role: 'member'}])
    expect(sqlOf(query, 0)).toContain('revoked_at IS NULL')
    expect(query.mock.calls[0][1]).toEqual(['a', 'u', 'admin'])
    expect(sqlOf(query, 3)).toContain("status = 'pending'")
  })

  it('maps gateway credentials, nulls, and clears without deleting', async () => {
    const {store, query} = fake([{userId: 'u', subjectId: 's', refreshCiphertext: null, connectedAt: at, disconnectedAt: null}])
    expect(await store.getGatewayCredential('u')).toEqual({userId: 'u', subjectId: 's', refreshCiphertext: undefined, connectedAt: at, disconnectedAt: undefined})
    expect(await fake([]).store.getGatewayCredential('u')).toBeNull()
    await store.saveGatewayCredential({userId: 'u', subjectId: 's', refreshCiphertext: 'c'})
    await store.rotateRefreshCiphertext('u', 'c2')
    await store.clearGatewayCredential('u', at)
    expect(sqlOf(query, 1)).toContain('ON CONFLICT (user_id) DO UPDATE')
    expect(sqlOf(query, 3)).toContain('refresh_ciphertext = NULL')
  })

  it('resolves users by gateway subject and binds subjects without touching refresh', async () => {
    const {store, query} = fake([{userId: 'u'}])
    expect(await store.findUserIdByGatewaySubject('s')).toBe('u')
    expect(sqlOf(query)).toContain('FROM gateway_credentials WHERE subject_id = $1')
    expect(sqlOf(query)).toContain('cognito_subject = $1')
    expect(await fake([]).store.findUserIdByGatewaySubject('s')).toBeNull()

    const bind = fake()
    await bind.store.bindGatewaySubject({userId: 'u', subjectId: 's'})
    expect(sqlOf(bind.query)).toContain('INSERT INTO gateway_credentials(user_id, subject_id)')
    expect(sqlOf(bind.query)).not.toContain('refresh_ciphertext')
    expect(bind.query.mock.calls[0][1]).toEqual(['u', 's'])
    await expect(fake([], {code: '23505'}).store.bindGatewaySubject({userId: 'u', subjectId: 's'})).rejects.toMatchObject({code: 'conflict'})
    await expect(fake([], 'weird').store.bindGatewaySubject({userId: 'u', subjectId: 's'})).rejects.toBe('weird')

    const memberships = fake([{accountId: 'a1'}, {accountId: 'a2'}])
    expect(await memberships.store.listMembershipAccountIds('u')).toEqual(['a1', 'a2'])
    expect(sqlOf(memberships.query)).toContain('revoked_at IS NULL')
  })

  it('consumes connect sessions atomically', async () => {
    const session = {clientState: 's', userId: 'u', sessionCode: 'c', nextPath: '/a', expiresAt: at}
    const {store, query} = fake([session])
    await store.insertConnectSession(session)
    expect(await store.consumeConnectSession('s', 'u', at)).toEqual(session)
    expect(sqlOf(query, 1)).toContain('consumed_at IS NULL AND expires_at > $3')
    expect(await fake([]).store.consumeConnectSession('s', 'u', at)).toBeNull()
  })

  it('reads and upserts grants', async () => {
    const {store, query} = fake([{customerAccountId: 'a', repositoryId: 'r', subjectType: 'user', subjectId: 's', state: 'granted', attempts: 0, lastError: null}])
    expect(await store.listGrants('a')).toEqual([{customerAccountId: 'a', repositoryId: 'r', subjectType: 'user', subjectId: 's', state: 'granted', attempts: 0, lastError: undefined}])
    await store.saveGrant({customerAccountId: 'a', repositoryId: 'r', subjectType: 'user', subjectId: 's', state: 'revoked', attempts: 2, lastError: 'x'})
    await store.saveGrant({customerAccountId: 'a', repositoryId: 'r', subjectType: 'user', subjectId: 's', state: 'granted', attempts: 0})
    expect(query.mock.calls[1][1]).toEqual(['a', 'r', 'user', 's', 'revoked', 2, 'x'])
    expect(query.mock.calls[2][1]?.[6]).toBeNull()
  })

  it('handles service accounts, keys and preferences', async () => {
    expect(await fake([{serviceAccountId: 'sa'}]).store.getServiceAccountId('a')).toBe('sa')
    expect(await fake([]).store.getServiceAccountId('a')).toBeNull()
    const inserted = fake([{serviceAccountId: 'sa'}])
    expect(await inserted.store.insertServiceAccountId('a', 'sa')).toBe('sa')
    expect(sqlOf(inserted.query)).toContain('ON CONFLICT (customer_account_id) DO NOTHING')

    const keys = fake([{...apiKey(), revokedAt: null}])
    expect(await keys.store.listApiKeys('acct')).toEqual([{...apiKey(), revokedAt: undefined}])
    await keys.store.insertApiKey(apiKey())

    const prefs = fake([{notifyProductEmail: false, notifySecurityEmail: true, analyticsConsent: true}])
    expect(await prefs.store.getPreferences('u')).toEqual({notifyProductEmail: false, notifySecurityEmail: true, analyticsConsent: true})
    expect(await fake([]).store.getPreferences('u')).toEqual({notifyProductEmail: true, notifySecurityEmail: true, analyticsConsent: false})
    await prefs.store.savePreferences('u', {notifyProductEmail: true, notifySecurityEmail: false, analyticsConsent: false})
    expect(prefs.query.mock.calls[1][1]).toEqual(['u', true, false, false])
  })
})
