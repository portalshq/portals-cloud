import {fileURLToPath} from 'node:url'
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
import {createLiveGateway, liveGatewayConfigFromEnv, resolveAuthProtoPath, type LiveGatewayConfig} from './gateway-live'
import {AccountError} from './types'

const protoPath = fileURLToPath(new URL('../../../../packages/capability-identity/src/proto/auth_api.proto', import.meta.url))
const REPO = 'a'.repeat(32)

afterEach(() => vi.restoreAllMocks())

describe('liveGatewayConfigFromEnv', () => {
  const base = {
    AUTH_GATEWAY_GRPC_ADDRESS: 'auth.test:443',
    AUTH_GATEWAY_ADMIN_URL: 'https://admin.auth.test/',
    AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN: 'admin-token',
    AUTH_GATEWAY_PROTO_PATH: protoPath,
  }

  it('reads required settings, defaults to TLS, and trims the admin URL', () => {
    expect(liveGatewayConfigFromEnv(base as never)).toEqual({
      grpcAddress: 'auth.test:443',
      grpcTls: true,
      adminBaseUrl: 'https://admin.auth.test',
      internalAdminToken: 'admin-token',
      protoPath,
    })
    expect(liveGatewayConfigFromEnv({...base, AUTH_GATEWAY_GRPC_TLS: 'false'} as never).grpcTls).toBe(false)
  })

  it.each(['AUTH_GATEWAY_GRPC_ADDRESS', 'AUTH_GATEWAY_ADMIN_URL', 'AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN'])('requires %s', (name) => {
    expect(() => liveGatewayConfigFromEnv({...base, [name]: ' '} as never)).toThrow(AccountError)
  })

  it('requires an HTTPS admin URL in production only', () => {
    const http = {...base, AUTH_GATEWAY_ADMIN_URL: 'http://admin.local'}
    expect(() => liveGatewayConfigFromEnv({...http, NODE_ENV: 'production'} as never)).toThrow(/HTTPS/)
    expect(liveGatewayConfigFromEnv({...http, NODE_ENV: 'development'} as never).adminBaseUrl).toBe('http://admin.local')
  })
})

describe('resolveAuthProtoPath', () => {
  it('honors an override and otherwise finds the shared proto', () => {
    vi.stubEnv('AUTH_GATEWAY_PROTO_PATH', '/custom/auth.proto')
    expect(resolveAuthProtoPath()).toBe('/custom/auth.proto')
    vi.unstubAllEnvs()
    vi.stubEnv('AUTH_GATEWAY_PROTO_PATH', '')
    expect(resolveAuthProtoPath()).toMatch(/capability-identity[\\/]dist[\\/]proto[\\/]auth_api\.proto$/)
    vi.unstubAllEnvs()
  })
})

describe('admin HTTP API', () => {
  function gateway(response: Response | Error) {
    const fetchImpl = vi.fn(async (..._args: unknown[]) => {
      if (response instanceof Error) throw response
      return response
    })
    const config: LiveGatewayConfig = {grpcAddress: '127.0.0.1:1', grpcTls: false, adminBaseUrl: 'https://admin.test', internalAdminToken: 'admin-token', protoPath, fetchImpl: fetchImpl as never}
    return {gateway: createLiveGateway(config), fetchImpl}
  }
  const request = (fetchImpl: ReturnType<typeof vi.fn>) => ({url: fetchImpl.mock.calls[0][0] as string, init: fetchImpl.mock.calls[0][1] as RequestInit})

  it('issues an API key with the internal token only', async () => {
    const {gateway: live, fetchImpl} = gateway(Response.json({api_key: 'lore_sk_x'}))
    expect(await live.issueApiKey({serviceAccountId: 'sa', displayName: 'ci', lifetimeDays: 7})).toBe('lore_sk_x')
    const {url, init} = request(fetchImpl)
    expect(url).toBe('https://admin.test/v1/api-keys')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({Authorization: 'Bearer admin-token', 'Content-Type': 'application/json'})
    expect(JSON.parse(init.body as string)).toEqual({service_account_id: 'sa', display_name: 'ci', lifetime_days: 7})
  })

  it('fails when the gateway returns no key', async () => {
    await expect(gateway(Response.json({})).gateway.issueApiKey({serviceAccountId: 's', displayName: 'd', lifetimeDays: 1})).rejects.toMatchObject({code: 'unavailable'})
  })

  it('revokes keys by id', async () => {
    const {gateway: live, fetchImpl} = gateway(new Response(null, {status: 204}))
    await live.revokeApiKey('key/1')
    expect(request(fetchImpl).url).toBe('https://admin.test/v1/api-keys/key%2F1')
    expect(request(fetchImpl).init.method).toBe('DELETE')
  })

  it('upserts relationships with the urc- resource id and the actor token', async () => {
    const {gateway: live, fetchImpl} = gateway(new Response(null, {status: 204}))
    await live.upsertRelationship({repositoryId: REPO, actorToken: 'actor', subjectType: 'user', subjectId: 'sub', relation: 'collaborator'})
    const {url, init} = request(fetchImpl)
    expect(url).toBe(`https://admin.test/v1/repositories/urc-${REPO}/relationships`)
    expect(init.method).toBe('PUT')
    expect(init.headers).toMatchObject({Authorization: 'Bearer admin-token', 'x-portals-actor-token': 'Bearer actor'})
    expect(JSON.parse(init.body as string)).toEqual({subject_type: 'user', subject_id: 'sub', relation: 'collaborator'})
  })

  it('removes relationships by subject', async () => {
    const {gateway: live, fetchImpl} = gateway(new Response(null, {status: 204}))
    await live.removeRelationship({repositoryId: REPO, actorToken: 'actor', subjectType: 'service_account', subjectId: 'sa/1'})
    expect(request(fetchImpl).url).toBe(`https://admin.test/v1/repositories/urc-${REPO}/relationships/service_account/sa%2F1`)
    expect(request(fetchImpl).init.method).toBe('DELETE')
  })

  it('maps statuses and transport failures to presentable errors', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const call = (response: Response | Error) =>
      gateway(response).gateway.removeRelationship({repositoryId: REPO, actorToken: 'a', subjectType: 'user', subjectId: 's'})
    await expect(call(new Response(null, {status: 403}))).rejects.toMatchObject({code: 'forbidden'})
    await expect(call(new Response(null, {status: 400}))).rejects.toMatchObject({code: 'bad_request'})
    await expect(call(new Response(null, {status: 502}))).rejects.toMatchObject({code: 'unavailable'})
    const failure = await call(new TypeError('connect ECONNREFUSED 10.0.0.9')).catch((error: AccountError) => error)
    expect(failure).toMatchObject({code: 'unavailable'})
    expect((failure as AccountError).message).not.toContain('10.0.0.9')
  })
})

describe('gRPC session and token APIs (in-process server on the real proto)', () => {
  const definition = protoLoader.loadSync(protoPath, {keepCase: true, longs: String, enums: String, defaults: true, oneofs: true})
  const service = ((grpc.loadPackageDefinition(definition).epic_urc as grpc.GrpcObject).UrcAuthApi as grpc.ServiceClientConstructor).service
  const seen: Array<{method: string; request: unknown; authorization?: string}> = []
  let server: grpc.Server
  let live: ReturnType<typeof createLiveGateway>

  const token = (extra: object = {}) => ({user_token: 'ut', expires_at: '4000000000', user_id: 'sub-1', user_name: 'n', ...extra})

  function handler(method: string, respond: (request: any) => object | grpc.ServiceError) {
    return (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
      seen.push({method, request: call.request, authorization: call.metadata.get('authorization')[0] as string | undefined})
      const result = respond(call.request)
      if ('code' in result && 'details' in result) callback(result as grpc.ServiceError)
      else callback(null, result)
    }
  }

  beforeAll(async () => {
    server = new grpc.Server()
    server.addService(service, {
      StartAuthSession: handler('StartAuthSession', (r) => (r.client_state === 'empty' ? {} : {session_code: 'sc', login_url: `https://g.test/login?cb=${encodeURIComponent(r.post_login_redirect_uri)}`})),
      GetAuthSession: handler('GetAuthSession', (r) => (r.session_code === 'pending' ? {} : {user_token: token({refresh_token: 'rt-1'})})),
      RefreshAuthSession: handler('RefreshAuthSession', () => ({user_token: token({user_token: 'ut-2', refresh_token: 'rt-2'})})),
      RevokeAuthSession: handler('RevokeAuthSession', () => ({})),
      SetUserDisplayName: handler('SetUserDisplayName', (r) =>
        r.display_name === 'taken' ? ({code: grpc.status.FAILED_PRECONDITION, details: 'display name is already chosen'} as grpc.ServiceError) : {user_info: {user_id: 'sub-1', display_name: r.display_name}},
      ),
      ExchangeAPIKeyForUserToken: handler('ExchangeAPIKeyForUserToken', (r) =>
        r.api_key === 'bad' ? ({code: grpc.status.UNAUTHENTICATED, details: 'bad key'} as grpc.ServiceError) : r.api_key === 'empty' ? {} : {user_token: token({user_id: 'sa-1'})},
      ),
      LookupUserPermissions: handler('LookupUserPermissions', () => ({resource_permission: [{resource_id: `urc-${REPO}`, permission: ['read', 'write', 'share', 'delete']}, {resource_id: 'urc-other'}]})),
      VerifyUser: handler('VerifyUser', (r) =>
        r.target_user?.user_token === 'expired'
          ? ({code: grpc.status.UNAUTHENTICATED, details: 'token expired'} as grpc.ServiceError)
          : r.target_user?.user_token === 'ghost'
            ? {}
            : {user_info: {user_id: 'sub-9', display_name: ''}},
      ),
    })
    const port = await new Promise<number>((resolve, reject) => server.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (error, bound) => (error ? reject(error) : resolve(bound))))
    live = createLiveGateway({grpcAddress: `127.0.0.1:${port}`, grpcTls: false, adminBaseUrl: 'https://admin.test', internalAdminToken: 't', protoPath})
  })

  afterAll(() => {
    server.forceShutdown()
  })

  it('starts a session with the redirect URI and rejects an unusable response', async () => {
    const started = await live.startAuthSession('state-1', 'https://portals.test/cb')
    expect(started).toEqual({sessionCode: 'sc', loginUrl: 'https://g.test/login?cb=https%3A%2F%2Fportals.test%2Fcb'})
    expect(seen.find((entry) => entry.method === 'StartAuthSession')?.request).toMatchObject({client_state: 'state-1', post_login_redirect_uri: 'https://portals.test/cb'})
    await expect(live.startAuthSession('empty', 'https://portals.test/cb')).rejects.toMatchObject({code: 'unavailable'})
  })

  it('maps session tokens, including the refresh token, and pending sessions', async () => {
    expect(await live.getAuthSession('sc', 'state-1')).toEqual({userToken: 'ut', expiresAt: 4_000_000_000, userId: 'sub-1', refreshToken: 'rt-1'})
    expect(await live.getAuthSession('pending', 'state-1')).toBeNull()
  })

  it('sends credentials in the authorization metadata for refresh, revoke, and display name', async () => {
    expect(await live.refreshAuthSession('rt-1')).toMatchObject({userToken: 'ut-2', refreshToken: 'rt-2'})
    await live.revokeAuthSession('rt-2')
    await live.setUserDisplayName('ut-2', 'Studio Lead')
    const authorizations = Object.fromEntries(seen.filter((entry) => ['RefreshAuthSession', 'RevokeAuthSession', 'SetUserDisplayName'].includes(entry.method)).map((entry) => [entry.method, entry.authorization]))
    expect(authorizations).toEqual({RefreshAuthSession: 'Bearer rt-1', RevokeAuthSession: 'Bearer rt-2', SetUserDisplayName: 'Bearer ut-2'})
    await expect(live.setUserDisplayName('ut-2', 'taken')).rejects.toMatchObject({code: 'conflict', message: 'display name is already chosen'})
  })

  it('exchanges API keys and maps authentication failures', async () => {
    expect(await live.exchangeApiKey('good')).toEqual({userToken: 'ut', expiresAt: 4_000_000_000, userId: 'sa-1'})
    await expect(live.exchangeApiKey('bad')).rejects.toMatchObject({code: 'forbidden'})
    await expect(live.exchangeApiKey('empty')).rejects.toMatchObject({code: 'unavailable'})
  })

  it('looks up repository permissions with the urc- filter', async () => {
    const permissions = await live.lookupUserPermissions('ut')
    expect(permissions).toEqual([{resourceId: `urc-${REPO}`, permissions: ['read', 'write', 'share', 'delete']}, {resourceId: 'urc-other', permissions: []}])
    expect(seen.find((entry) => entry.method === 'LookupUserPermissions')).toMatchObject({request: {resource_filter: 'urc-'}, authorization: 'Bearer ut'})
  })

  it('verifies user tokens and maps failures', async () => {
    expect(await live.verifyUser('ut-1')).toEqual({userId: 'sub-9'})
    expect(seen.find((entry) => entry.method === 'VerifyUser')?.request).toMatchObject({target_user: {user_token: 'ut-1'}})
    await expect(live.verifyUser('expired')).rejects.toMatchObject({code: 'forbidden'})
    await expect(live.verifyUser('ghost')).rejects.toMatchObject({code: 'unavailable'})
  })

  it('treats malformed tokens as an outage', async () => {
    const malformed = new grpc.Server()
    malformed.addService(service, {GetAuthSession: handler('GetAuthSession', () => ({user_token: {user_token: '', expires_at: '0', user_id: ''}}))})
    const port = await new Promise<number>((resolve, reject) => malformed.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (error, bound) => (error ? reject(error) : resolve(bound))))
    const broken = createLiveGateway({grpcAddress: `127.0.0.1:${port}`, grpcTls: false, adminBaseUrl: 'https://admin.test', internalAdminToken: 't', protoPath})
    await expect(broken.getAuthSession('sc', 'st')).rejects.toMatchObject({code: 'unavailable'})
    malformed.forceShutdown()
  })

  it('reports an unreachable gateway without leaking the address', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const down = createLiveGateway({grpcAddress: '127.0.0.1:1', grpcTls: false, adminBaseUrl: 'https://admin.test', internalAdminToken: 't', protoPath})
    const error = await down.refreshAuthSession('rt').catch((caught: AccountError) => caught)
    expect(error).toMatchObject({code: 'unavailable'})
    expect((error as AccountError).message).not.toContain('127.0.0.1')
  })
})
