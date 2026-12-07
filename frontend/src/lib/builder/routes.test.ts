import {NextRequest} from 'next/server'
import {afterAll, describe, expect, it, vi} from 'vitest'
import {GET as openStudio, PATCH as changeProgram} from '../../../app/api/builder/route'
import {POST as buildProgram} from '../../../app/api/builder/agent/route'
import {POST as uploadAsset} from '../../../app/api/builder/assets/route'
import {GET as downloadAsset} from '../../../app/api/builder/assets/[assetId]/route'
import {GET as verifyMagicLink} from '../../../app/auth/verify/route'
import {APP_SESSION_COOKIE, ensureCustomerAccount, getApplicationUserByEmail, issueMagicLink} from '@/lib/leads/application-auth'
import {leadPool} from '@/lib/leads/store'
import {sandboxCookie} from './access'
import {idSchema} from './spec'

const database = process.env.BUILDER_TEST_DATABASE_URL
function request(path: string, cookie?: string, options?: RequestInit) {
  return new NextRequest(`https://portals.test${path}`, {
    ...options, headers: {...options?.headers, origin: 'https://portals.test', ...(cookie ? {cookie} : {})},
  } as ConstructorParameters<typeof NextRequest>[1])
}
const post = (data: unknown, method = 'POST') => ({method, body: JSON.stringify(data)})

describe.skipIf(!database)('builder route and magic-link flow', () => {
  vi.stubEnv('LEADS_DATABASE_URL', database)
  vi.stubEnv('LEADS_DRY_RUN', 'true')
  vi.stubEnv('LEADS_HASH_KEY', 'builder-integration-hash-key')
  vi.stubEnv('LEADS_ENCRYPTION_KEY', '')
  afterAll(async () => {
    await leadPool().end()
    vi.unstubAllEnvs()
  })

  it('lets a visitor build with a private asset, then transfers it to the verified account', async () => {
    const initialize = await openStudio(request('/api/builder'))
    expect(initialize.status).toBe(200)
    const cookie = `${sandboxCookie}=${initialize.cookies.get(sandboxCookie)?.value}`
    const studio = await openStudio(request('/api/builder', cookie))
    expect(await studio.json()).toMatchObject({credits: 5, programs: []})
    const upload = await uploadAsset(request('/api/builder/assets', cookie, {
      method: 'POST', headers: {'Content-Type': 'image/png'}, body: Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    }))
    expect(upload.status).toBe(201)
    const {id: assetId} = await upload.json()
    const params = {params: Promise.resolve({assetId})}
    expect((await downloadAsset(request(`/api/builder/assets/${assetId}`), params)).status).toBe(404)
    expect((await downloadAsset(request(`/api/builder/assets/${assetId}`, cookie), params)).status).toBe(200)
    const partial = await downloadAsset(request(`/api/builder/assets/${assetId}`, cookie, {headers: {range: 'bytes=2-3'}}), params)
    expect(partial.status).toBe(206)
    expect(partial.headers.get('content-range')).toBe('bytes 2-3/8')
    expect(new Uint8Array(await partial.arrayBuffer())).toEqual(Uint8Array.of(78, 71))
    expect((await buildProgram(request('/api/builder/agent', cookie, post({prompt: 'Mystery', config: {depth: 'production'}})))).status).toBe(401)
    const build = await buildProgram(request('/api/builder/agent', cookie, post({prompt: 'Orbital mystery', config: {beats: 3}, assets: [assetId]})))
    expect(build.status).toBe(200)
    const events = (await build.text()).split('\n').filter(line => line.startsWith('data: {')).map(line => JSON.parse(line.slice(6)))
    const result = events.find(event => event.type === 'data-program')
    expect(result?.data.spec.beats).toHaveLength(3)
    const id = idSchema.parse(result?.data.id)
    expect((await changeProgram(request('/api/builder', cookie, post({id, version: 1, action: 'publish'}, 'PATCH')))).status).toBe(401)

    const email = 'builder-route-test@studio-example.com'
    await ensureCustomerAccount({email})
    const user = await getApplicationUserByEmail(email)
    if (!user) throw new Error('Test account was not created')
    const token = await issueMagicLink({userId: user.id, purpose: 'sign_in', nextPath: `/account?claim=1&program=${id}`})
    const verified = await verifyMagicLink(request(`/auth/verify?token=${token}`, cookie))
    const destination = new URL(verified.headers.get('location') || '')
    expect(destination.searchParams.get('program')).toBe(id)
    expect(destination.searchParams.has('claim')).toBe(false)
    const session = `${APP_SESSION_COOKIE}=${verified.cookies.get(APP_SESSION_COOKIE)?.value}`
    const accountId = destination.pathname.split('/').at(-1)
    const claimed = await openStudio(request(`/api/builder?accountId=${accountId}`, session))
    expect(await claimed.json()).toMatchObject({credits: 500, programs: [{id, version: 1}], assets: [{id: assetId}]})
    const publish = (version: number) => changeProgram(request('/api/builder', session, post({id, accountId, version, action: 'publish'}, 'PATCH')))
    vi.stubEnv('BUILDER_CHANNELS_RELEASES_ENABLED', 'false')
    expect((await publish(1)).status).toBe(503)
    vi.stubEnv('BUILDER_CHANNELS_RELEASES_ENABLED', 'true')
    vi.stubEnv('BUILDER_CHANNELS_ORIGIN', 'https://channels.example')
    expect((await publish(2)).status).toBe(409)
    const queued = await publish(1)
    expect(queued.status).toBe(202)
    expect(await queued.json()).toEqual({release: {state: 'queued', version: 1}})
    expect((await publish(1)).status).toBe(202)
    expect((await leadPool().query('SELECT count(*)::int FROM builder_release_requests WHERE program_id=$1', [id])).rows[0].count).toBe(1)
    expect((await leadPool().query('SELECT published_document FROM builder_programs WHERE id=$1', [id])).rows[0].published_document).toBeNull()
    const release = () => openStudio(request(`/api/builder?accountId=${accountId}&releaseFor=${id}`, session))
    expect(await (await release()).json()).toEqual({release: {state: 'queued', version: 1}})
    await leadPool().query("UPDATE builder_release_requests SET state='published',channels_slug='orbital-mystery' WHERE program_id=$1", [id])
    expect(await (await release()).json()).toEqual({release: {state: 'published', version: 1, url: 'https://channels.example/orbital-mystery'}})
    expect((await openStudio(request('/api/builder?accountId=someone-else', session))).status).toBe(403)
    expect((await downloadAsset(request(`/api/builder/assets/${assetId}`, cookie), params)).status).toBe(404)
  })
})
