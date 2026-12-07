import {randomUUID} from 'node:crypto'
import {afterAll, describe, expect, it, vi} from 'vitest'
import {leadPool} from '@/lib/leads/store'
import {configSchema, type Program} from './spec'
import {changeProgram, claimWorkspace, creditPurchase, failBuild, meter, publicationHistory, publicProgram, readAsset, reserveBuild, saveAsset, saveProgram, workspace} from './store'

// Use a disposable, migrated database; never fall back to a developer's lead DB.
const database = process.env.BUILDER_TEST_DATABASE_URL
const owner = (anonymous = false) => ({key: `${anonymous ? 'sandbox' : 'account'}:${randomUUID()}`, anonymous})
const program = (assetId?: string): Program => ({
  id: randomUUID(), prompt: 'An interactive mystery', config: configSchema.parse({beats: 1}),
  spec: {title: 'Mystery', tagline: 'Choose a direction', components: [], beats: [{title: 'Begin', body: 'Choose', choices: [{label: 'Finish', next: null}], assetId}]},
})

describe.skipIf(!database)('builder PostgreSQL invariants', () => {
  vi.stubEnv('LEADS_DATABASE_URL', database)
  afterAll(async () => {
    await leadPool().end()
    vi.unstubAllEnvs()
  })

  it('allows one active build per sandbox and enforces the five-turn limit', async () => {
    const sandbox = owner(true)
    const ids = Array.from({length: 3}, () => randomUUID())
    const attempts = await Promise.allSettled(ids.map(id => reserveBuild(sandbox, id, 10000)))
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    const winner = ids[attempts.findIndex(result => result.status === 'fulfilled')]
    await expect(claimWorkspace(sandbox, owner())).rejects.toMatchObject({code: 'build_in_progress'})
    await failBuild(sandbox, winner)
    for (let i = 0; i < 4; i++) {
      const run = randomUUID()
      await reserveBuild(sandbox, run, 10000)
      await failBuild(sandbox, run)
    }
    await expect(reserveBuild(sandbox, randomUUID(), 10000)).rejects.toMatchObject({code: 'auth_required'})
    expect((await workspace(sandbox)).credits).toBe(0)
    const account = owner()
    await expect(reserveBuild(account, randomUUID(), 1)).rejects.toMatchObject({status: 503})
    expect((await workspace(account)).credits).toBe(500)
  })

  it('transfers assets and revisions once, then exposes only the published version', async () => {
    const sandbox = owner(true)
    const account = owner()
    const otherAccount = owner()
    const asset = await saveAsset(sandbox, 'image/png', Uint8Array.of(137, 80, 78, 71))
    const privateAsset = await saveAsset(sandbox, 'video/mp4', Uint8Array.of(1))
    const draft = program(asset.id)
    await expect(saveProgram(otherAccount, draft, 0)).rejects.toMatchObject({code: 'invalid_asset'})
    await saveProgram(sandbox, draft, 0)
    await expect(changeProgram(sandbox, draft.id, 'publish')).rejects.toMatchObject({status: 401})
    expect(await readAsset(asset.id, otherAccount)).toBeUndefined()
    expect(await readAsset(asset.id, sandbox)).toMatchObject({mime: 'image/png'})
    expect(await publicProgram(draft.id)).toBeUndefined()
    expect(await claimWorkspace(sandbox, account, draft.id)).toBe(draft.id)
    expect(await claimWorkspace(sandbox, otherAccount)).toBeUndefined()
    await expect(workspace(sandbox)).rejects.toMatchObject({status: 401})
    expect(await readAsset(asset.id, sandbox)).toBeUndefined()
    expect((await workspace(account)).programs[0].version).toBe(1)
    await changeProgram(account, draft.id, 'publish', 1, 'test-creator')
    await changeProgram(account, draft.id, 'publish', 1, 'test-creator')
    expect((await workspace(account)).credits).toBe(500)
    expect(await readAsset(asset.id)).toMatchObject({mime: 'image/png'})
    expect(await readAsset(privateAsset.id)).toBeUndefined()
    expect((await publicProgram(draft.id))?.assetMime).toEqual({[asset.id]: 'image/png'})
    const iteration = {...draft, spec: {...draft.spec, title: 'New opening'}}
    await saveProgram(account, iteration, 1)
    await expect(changeProgram(account, draft.id, 'publish', 1)).rejects.toMatchObject({code: 'version_conflict'})
    await expect(saveProgram(account, iteration, 1)).rejects.toMatchObject({code: 'version_conflict'})
    expect((await publicProgram(draft.id))?.program.spec.title).toBe('Mystery')
    await changeProgram(account, draft.id, 'publish', 2, 'test-creator')
    expect((await publicationHistory(account, draft.id)).map(entry => entry.version)).toEqual([2, 1])
    expect(await publicationHistory(otherAccount, draft.id)).toEqual([])
    await changeProgram(account, draft.id, 'archive')
    expect(await publicProgram(draft.id)).toBeUndefined()
    expect(await readAsset(asset.id)).toBeUndefined()
    await changeProgram(account, draft.id, 'restore')
    expect(await publicProgram(draft.id)).toBeDefined()
    await expect(changeProgram(otherAccount, draft.id, 'archive')).rejects.toMatchObject({status: 404})
  })

  it('enforces asset caps and idempotent credit and refund operations', async () => {
    const sandbox = owner(true)
    for (let i = 0; i < 4; i++) await saveAsset(sandbox, 'image/png', Uint8Array.of(i))
    await expect(saveAsset(sandbox, 'image/png', Uint8Array.of(5))).rejects.toMatchObject({code: 'asset_limit'})
    const account = owner()
    const session = randomUUID()
    await Promise.all([creditPurchase(account, 1000, session), creditPurchase(account, 1000, session)])
    const spend = randomUUID()
    expect(await meter(account, -80, 'video_generation', spend)).toBe(1420)
    expect(await meter(account, -80, 'video_generation', spend)).toBe(1420)
    expect(await meter(account, 80, 'refund', `refund:${spend}`)).toBe(1500)
    await expect(meter(account, -2000, 'video_generation', randomUUID())).rejects.toMatchObject({status: 402})
    const failure = randomUUID()
    await reserveBuild(account, failure, 10000)
    await failBuild(account, failure)
    await failBuild(account, failure)
    expect((await workspace(account)).credits).toBe(1500)
  })
})
