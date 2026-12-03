// Test support for the account module (not shipped in coverage).
import type {GatewayPort, GatewayTokens, RelationshipChange, RepositoryPermission} from './gateway'
import {AccountService, type Actor, type ServiceDeps} from './service'
import {MemoryAccountStore} from './store'

export const PLATFORM_SUBJECT = 'platform-sa'
export const FAR_FUTURE = 4_000_000_000
export const REPO_A = 'a'.repeat(32)
export const REPO_B = 'b'.repeat(32)

/** In-memory gateway that records calls and models repository relationships. */
export class FakeGateway implements GatewayPort {
  calls: Array<{method: string; args: unknown}> = []
  relationships = new Set<string>()
  permissions: RepositoryPermission[] = []
  failOn = new Map<string, Error>()
  sessionSubject = 'subject-1'
  sessionCompleted = true
  refreshCount = 0
  nextKey = 'lore_sk_11111111-2222-3333-4444-555555555555.c2VjcmV0'

  private record(method: string, args: unknown): void {
    this.calls.push({method, args})
    const failure = this.failOn.get(method)
    if (failure) throw failure
  }

  callsTo(method: string): unknown[] {
    return this.calls.filter((call) => call.method === method).map((call) => call.args)
  }

  async startAuthSession(clientState: string, redirectUri: string) {
    this.record('startAuthSession', {clientState, redirectUri})
    return {sessionCode: `code-${clientState}`, loginUrl: `https://gateway.test/login?state=${clientState}`}
  }

  async getAuthSession(sessionCode: string, clientState: string): Promise<GatewayTokens | null> {
    this.record('getAuthSession', {sessionCode, clientState})
    return this.sessionCompleted
      ? {userToken: 'session-user-token', expiresAt: FAR_FUTURE, userId: this.sessionSubject, refreshToken: 'refresh-0'}
      : null
  }

  async refreshAuthSession(refreshToken: string): Promise<GatewayTokens | null> {
    this.record('refreshAuthSession', {refreshToken})
    this.refreshCount += 1
    return {userToken: `user-token-${this.refreshCount}`, expiresAt: FAR_FUTURE, userId: this.sessionSubject, refreshToken: `refresh-${this.refreshCount}`}
  }

  async revokeAuthSession(refreshToken: string): Promise<void> {
    this.record('revokeAuthSession', {refreshToken})
  }

  async setUserDisplayName(userToken: string, displayName: string): Promise<void> {
    this.record('setUserDisplayName', {userToken, displayName})
  }

  async exchangeApiKey(apiKey: string): Promise<GatewayTokens> {
    this.record('exchangeApiKey', {apiKey})
    return {userToken: 'platform-token', expiresAt: FAR_FUTURE, userId: PLATFORM_SUBJECT}
  }

  async lookupUserPermissions(userToken: string): Promise<RepositoryPermission[]> {
    this.record('lookupUserPermissions', {userToken})
    return this.permissions
  }

  async verifyUser(userToken: string): Promise<{userId: string}> {
    this.record('verifyUser', {userToken})
    return {userId: this.sessionSubject}
  }

  async issueApiKey(input: {serviceAccountId: string; displayName: string; lifetimeDays: number}): Promise<string> {
    this.record('issueApiKey', input)
    return this.nextKey
  }

  async revokeApiKey(keyId: string): Promise<void> {
    this.record('revokeApiKey', {keyId})
  }

  async upsertRelationship(input: RelationshipChange & {relation: 'owner' | 'collaborator'}): Promise<void> {
    this.record('upsertRelationship', input)
    this.relationships.add(`${input.repositoryId}|${input.subjectType}|${input.subjectId}|${input.relation}`)
  }

  async removeRelationship(input: RelationshipChange): Promise<void> {
    this.record('removeRelationship', input)
    for (const relation of ['owner', 'collaborator']) {
      this.relationships.delete(`${input.repositoryId}|${input.subjectType}|${input.subjectId}|${relation}`)
    }
  }
}

export type Harness = {
  service: AccountService
  store: MemoryAccountStore
  gateway: FakeGateway
  clock: {now: Date}
  logs: Array<{event: string; fields?: Record<string, unknown>}>
  owner: Actor
  admin: Actor
  member: Actor
}

export const ACCOUNT = 'acct-1'

/** A service wired to memory store, fake gateway, fixed clock and counter ids. */
export function createHarness(overrides: Partial<ServiceDeps> = {}): Harness {
  const store = new MemoryAccountStore()
  const gateway = new FakeGateway()
  const clock = {now: new Date('2026-01-01T00:00:00Z')}
  const logs: Harness['logs'] = []
  let counter = 0
  const joined = new Date('2025-12-01T00:00:00Z')
  store.seedMember(ACCOUNT, {userId: 'owner-1', email: 'owner@example.com', displayName: 'Owner', role: 'owner', joinedAt: joined})
  store.seedMember(ACCOUNT, {userId: 'admin-1', email: 'admin@example.com', displayName: 'Admin', role: 'admin', joinedAt: joined})
  store.seedMember(ACCOUNT, {userId: 'member-1', email: 'member@example.com', displayName: 'Member', role: 'member', joinedAt: joined})
  const service = new AccountService({
    store,
    gateway,
    now: () => new Date(clock.now),
    randomId: () => `id-${++counter}`,
    encrypt: (value) => `enc:${JSON.stringify(value)}`,
    decrypt: <T>(value: string) => JSON.parse(value.slice('enc:'.length)) as T,
    platformApiKey: () => 'platform-api-key',
    platformSubjectId: () => PLATFORM_SUBJECT,
    log: (event, fields) => logs.push({event, fields}),
    ...overrides,
  })
  return {
    service,
    store,
    gateway,
    clock,
    logs,
    owner: {userId: 'owner-1', accountId: ACCOUNT, role: 'owner'},
    admin: {userId: 'admin-1', accountId: ACCOUNT, role: 'admin'},
    member: {userId: 'member-1', accountId: ACCOUNT, role: 'member'},
  }
}

/** Connect a user's Lore identity through the real service flow. */
export async function connectIdentity(harness: Harness, userId: string, subject: string): Promise<void> {
  harness.gateway.sessionSubject = subject
  const {loginUrl} = await harness.service.startIdentityConnect(userId, '/account', 'https://portals.test/api/account/identity/callback')
  const clientState = new URL(loginUrl).searchParams.get('state') as string
  await harness.service.completeIdentityConnect(userId, {sessionCode: `code-${clientState}`, clientState})
}
