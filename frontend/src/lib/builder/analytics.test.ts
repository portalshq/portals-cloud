import {randomUUID} from 'node:crypto'
import {afterAll, afterEach, describe, expect, it, vi} from 'vitest'
import {leadPool} from '@/lib/leads/store'
import {builderEvent} from './store'
import {deliverBuilderAnalytics} from './analytics'

const database = process.env.BUILDER_TEST_DATABASE_URL
describe.skipIf(!database)('builder analytics delivery', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  afterAll(async () => { await leadPool().end() })

  it('sends committed, opted-in events once with a stable ID and suppresses revoked consent', async () => {
    vi.stubEnv('LEADS_DATABASE_URL', database)
    vi.stubEnv('SEGMENT_SERVER_WRITE_KEY', 'test-segment-key')
    const db = leadPool()
    const userId = randomUUID()
    await db.query('INSERT INTO application_users(id,email_hash,identity_ciphertext) VALUES ($1,$2,$3)', [userId, userId, 'fixture'])
    const owner = {key: `account:${randomUUID()}`, anonymous: false, actorUserId: userId}
    await builderEvent(owner, 'no_consent')
    await db.query('INSERT INTO user_preferences(user_id,analytics_consent) VALUES ($1,true)', [userId])
    await builderEvent(owner, 'opted_in')
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response(null, {status: 429}))
      .mockResolvedValue(new Response(null, {status: 200}))
    vi.stubGlobal('fetch', fetch)
    await deliverBuilderAnalytics()
    await db.query(`UPDATE builder_analytics_outbox SET available_at=now()
                    WHERE actor_user_id=$1 AND finished_at IS NULL`, [userId])
    await deliverBuilderAnalytics()
    await builderEvent(owner, 'revoked')
    await db.query('UPDATE user_preferences SET analytics_consent=false WHERE user_id=$1', [userId])
    await deliverBuilderAnalytics()
    expect(fetch).toHaveBeenCalledTimes(2)
    const [first, second] = fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)))
    expect(first).toMatchObject({event: 'opted_in', messageId: expect.stringMatching(/^portals:builder:/)})
    expect(second.messageId).toBe(first.messageId)
    expect(second.userId).not.toBe(userId)
    const {rows} = await db.query('SELECT outcome FROM builder_analytics_outbox WHERE actor_user_id=$1 ORDER BY outcome', [userId])
    expect(rows).toEqual([{outcome: 'delivered'}, {outcome: 'suppressed'}])
  })
})
