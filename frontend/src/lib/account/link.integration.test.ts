import {createHash, randomBytes, randomUUID} from 'node:crypto'
import {describe, expect, it, beforeAll, afterAll} from 'vitest'
import pg from 'pg'
import {createLiveGateway, liveGatewayConfigFromEnv} from './gateway-live'
import {encryptJson} from '@/lib/leads/crypto'
import {PgAccountStore} from './store'
import {AccountService} from './service'

/**
 * End-to-end test against a REAL auth gateway: the px identity-link contract
 * (bearer token -> VerifyUser -> subject bind -> access reconcile) over live
 * gRPC + internal admin HTTP, with real Postgres on both sides.
 *
 * scripts/test-account-integration.sh stands the whole stack up locally:
 * docker Postgres, control-plane + app migrations, and the real
 * lore-auth-gateway binary (sealed-file JWT + pepper providers).
 *
 * To point the same test at another environment, export:
 *   AUTH_GATEWAY_GRPC_ADDRESS      e.g. auth.portals.works:443
 *   AUTH_GATEWAY_GRPC_TLS          true | false
 *   AUTH_GATEWAY_ADMIN_URL         gateway internal admin base URL
 *   AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN
 *   CONTROL_PLANE_DATABASE_URL     gateway database (fixture seeding)
 *   ACCOUNT_TEST_DATABASE_URL      scratch application database
 *
 * Seeding requires direct database access, so production runs need the
 * fixtures pre-provisioned (principals, refresh session, repository owner)
 * rather than seeded by this test.
 */

const REQUIRED_ENV = [
  'AUTH_GATEWAY_GRPC_ADDRESS',
  'AUTH_GATEWAY_ADMIN_URL',
  'AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN',
  'CONTROL_PLANE_DATABASE_URL',
  'ACCOUNT_TEST_DATABASE_URL',
] as const

const ready = REQUIRED_ENV.every((name) => !!process.env[name]?.trim())

const runSuffix = randomUUID().slice(0, 8)
const userSubject = `integ-user-${runSuffix}`
const serviceAccountSubject = `integ-sa-${runSuffix}`
const repositoryId = randomBytes(16).toString('hex')
const refreshPlaintext = `integ-refresh-${randomBytes(24).toString('hex')}`
const appUserId = `integ-app-user-${runSuffix}`
const linkerUserId = `integ-linker-${runSuffix}`
const accountId = `integ-acct-${runSuffix}`
const projectId = `integ-proj-${runSuffix}`

describe.skipIf(!ready)('identity link: real auth gateway', () => {
  let gatewayDb: pg.Pool
  let appDb: pg.Pool
  let service: AccountService
  let issuedApiKey: string
  let issuedKeyId: string
  let userToken: string
  let actorToken: string

  const adminRequest = async (method: string, route: string, body?: unknown) => {
    const response = await fetch(`${process.env.AUTH_GATEWAY_ADMIN_URL}${route}`, {
      method,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${process.env.AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return response
  }

  beforeAll(async () => {
    gatewayDb = new pg.Pool({connectionString: process.env.CONTROL_PLANE_DATABASE_URL, max: 2})
    appDb = new pg.Pool({connectionString: process.env.ACCOUNT_TEST_DATABASE_URL, max: 2})
    const gateway = createLiveGateway(liveGatewayConfigFromEnv())

    // Provision a real service account through the internal admin API; this
    // doubles as the platform actor whose token authorizes relationship writes.
    const issue = await adminRequest('POST', '/v1/api-keys', {
      service_account_id: serviceAccountSubject,
      display_name: 'Integration test service account',
      lifetime_days: 1,
    })
    expect(issue.status).toBe(200)
    issuedApiKey = ((await issue.json()) as {api_key: string}).api_key
    issuedKeyId = issuedApiKey.split('.')[0].replace('lore_sk_', '')
    actorToken = (await gateway.exchangeApiKey(issuedApiKey))!.userToken

    // Seed the gateway's own tables: a user principal + refresh session is
    // what the OIDC login flow would have produced for a signed-in user.
    // The owner relationship mirrors RebacApi.CreateResource, which Lore calls
    // privately when a repository is created.
    await gatewayDb.query(
      `INSERT INTO auth_principals (subject_type, subject_id, display_name, preferred_username)
       VALUES ('user', $1, 'Integration User', $2)`,
      [userSubject, `integ-user-${runSuffix}`],
    )
    await gatewayDb.query(
      `INSERT INTO auth_refresh_sessions
         (token_hash, family_id, subject_type, subject_id, display_name, preferred_username, idp, expires_at, originating_key_id)
       VALUES (decode($1, 'hex'), gen_random_uuid(), 'user', $2, 'Integration User', $3, 'integ-test', NOW() + interval '1 hour', NULL)`,
      [createHash('sha256').update(refreshPlaintext).digest('hex'), userSubject, `integ-user-${runSuffix}`],
    )
    await gatewayDb.query(
      `INSERT INTO resource_relationships (resource_type, resource_id, subject_type, subject_id, relation)
       VALUES ('repository', $1, 'service_account', $2, 'owner')`,
      [`urc-${repositoryId}`, serviceAccountSubject],
    )

    // Mint a real user-typed JWT through the real rotation path.
    const refreshed = await gateway.refreshAuthSession(refreshPlaintext)
    expect(refreshed?.userToken).toBeTruthy()
    userToken = refreshed!.userToken

    // Seed the application side: a pilot member whose Cognito subject is the
    // gateway user (the invitation-service bridge the link endpoint matches).
    await appDb.query(
      `INSERT INTO application_users (id, email_hash, identity_ciphertext, display_name, cognito_subject)
       VALUES ($1, $2, $3, 'Integration User', $4)`,
      [appUserId, `integ-hash-${runSuffix}`, encryptJson({email: 'integ-user@example.com'}), userSubject],
    )
    await appDb.query(
      `INSERT INTO application_users (id, email_hash, identity_ciphertext, display_name)
       VALUES ($1, $2, $3, 'Integration Linker')`,
      [linkerUserId, `integ-hash-2-${runSuffix}`, encryptJson({email: 'integ-linker@example.com'})],
    )
    await appDb.query(
      `INSERT INTO customer_accounts (id, name) VALUES ($1, 'Integration Account')`,
      [accountId],
    )
    await appDb.query(
      `INSERT INTO customer_memberships (customer_account_id, user_id, role) VALUES ($1, $2, 'member')`,
      [accountId, appUserId],
    )
    await appDb.query(
      `INSERT INTO projects (id, customer_account_id, lore_repository_id, name, linked_by_user_id)
       VALUES ($1, $2, $3, 'Integration Repository', $4)`,
      [projectId, accountId, repositoryId, linkerUserId],
    )

    service = new AccountService({
      store: new PgAccountStore(appDb),
      gateway,
      now: () => new Date(),
      randomId: () => randomUUID(),
      encrypt: (value) => `enc:${JSON.stringify(value)}`,
      decrypt: <T>(value: string) => JSON.parse(value.slice(4)) as T,
      platformApiKey: () => issuedApiKey,
      platformSubjectId: () => serviceAccountSubject,
      log: () => {},
    })
  })

  afterAll(async () => {
    // Revoke the issued key through the real admin lifecycle; fixture rows stay
    // in the scratch databases and are discarded when the stack recreates them.
    if (issuedKeyId) {
      await adminRequest('DELETE', `/v1/api-keys/${issuedKeyId}`)
    }
    await appDb?.end()
    await gatewayDb?.end()
  })

  it('links a real user token to the account member and reconciles repository access', async () => {
    const result = await service.linkIdentity(userToken)
    expect(result).toEqual({linked: true, accountCount: 1})

    // Subject-only binding landed on the application side.
    const credential = await appDb.query(
      `SELECT subject_id, refresh_ciphertext FROM gateway_credentials WHERE user_id = $1`,
      [appUserId],
    )
    expect(credential.rows).toEqual([{subject_id: userSubject, refresh_ciphertext: null}])

    // The grant ledger recorded the real relationship write.
    const grant = await appDb.query(
      `SELECT repository_id, subject_type, subject_id, state FROM repo_access_grants WHERE customer_account_id = $1`,
      [accountId],
    )
    expect(grant.rows).toEqual([
      {repository_id: repositoryId, subject_type: 'user', subject_id: userSubject, state: 'granted'},
    ])

    // The gateway's relationship table carries the collaborator grant.
    const relationship = await gatewayDb.query(
      `SELECT subject_type, subject_id, relation FROM resource_relationships
       WHERE resource_type = 'repository' AND resource_id = $1 AND subject_id = $2`,
      [`urc-${repositoryId}`, userSubject],
    )
    expect(relationship.rows).toEqual([{subject_type: 'user', subject_id: userSubject, relation: 'collaborator'}])
  })

  it('rejects a token the real gateway cannot verify', async () => {
    await expect(service.linkIdentity('not-a-real-token')).rejects.toMatchObject({
      name: 'AccountError',
    })
  })

  it('returns no_account for a verified subject with no application user', async () => {
    // The service-account token verifies (its principal exists) but no
    // application user or credential references its subject.
    const result = await service.linkIdentity(actorToken)
    expect(result).toEqual({linked: false, accountCount: 0})
  })
})
