import {afterEach, expect, it, vi} from 'vitest'
import {POST as track} from '../../../app/api/analytics/track/route'

const origin = 'https://portals.test'
const anonymousId = '3989b630-3e65-43d7-8b27-388b459c215d'
const request = (event: string, headers: Record<string, string> = {}) => new Request(`${origin}/api/analytics/track`, {
  method: 'POST',
  headers: {origin, ...headers},
  body: JSON.stringify({event, properties: {anonymous_id: anonymousId, format: 'live-shows', user_id: 'unverified', email: 'name@example.test'}}),
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('uses only the Segment transport and strips browser-asserted identity', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(null, {status: 200}))
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('SEGMENT_SERVER_WRITE_KEY', 'test-key')
  expect((await track(request('channel_builder_viewed'))).status).toBe(200)
  expect(fetch).toHaveBeenCalledTimes(1)
  const [url, init] = fetch.mock.calls[0]
  expect(String(url)).toBe('https://api.segment.io/v1/track')
  expect(JSON.parse(String(init?.body))).toMatchObject({
    event: 'channel_builder_viewed', anonymousId,
    properties: {format: 'live-shows', portals_provenance: 'client'},
  })
  expect(String(init?.body)).not.toMatch(/unverified|example\.test/)
  fetch.mockResolvedValueOnce(new Response(null, {status: 429}))
  expect((await track(request('channel_builder_viewed'))).status).toBe(502)
})

it('does not forward privacy opt-outs, unknown origins, unregistered actions, or oversized bodies', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('SEGMENT_SERVER_WRITE_KEY', 'test-key')
  expect((await track(request('page_viewed', {'sec-gpc': '1'}))).status).toBe(204)
  expect((await track(request('page_viewed', {origin: 'https://other.test'}))).status).toBe(403)
  expect((await track(request('channel_credits_purchased'))).status).toBe(400)
  const big = new Request(`${origin}/api/analytics/track`, {method: 'POST', headers: {origin}, body: 'x'.repeat(16_385)})
  expect((await track(big)).status).toBe(413)
  expect(fetch).not.toHaveBeenCalled()
})
