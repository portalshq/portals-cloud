import {randomUUID} from 'node:crypto'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {NextRequest, NextResponse} from 'next/server'
import {safeInternalPath} from '@/lib/leads/account-paths'
import {bodyBytes, builderDryRun, failure, json, mutation, sandboxOwner, sandboxCookie, setSandbox} from './access'
import {prototype} from './agent'
import {buildSchema, configSchema, programSpec, queryConfig, queryString} from './spec'

afterEach(() => vi.unstubAllEnvs())

describe('builder boundaries', () => {
  it('preserves repeated query values and safely falls back for malformed configuration', () => {
    expect(queryString({new: '1', utm_source: ['a', 'x y'], empty: undefined})).toBe('?new=1&utm_source=a&utm_source=x+y')
    expect(queryString({empty: undefined})).toBe('')
    expect(queryConfig({mode: 'new', format: ['live-shows', 'custom'], beats: '6', theme: 'prism', ratio: '9:16'}))
      .toMatchObject({isNew: true, config: {format: 'live-shows', beats: 6, theme: 'prism', ratio: '9:16'}})
    expect(queryConfig({beats: '-1', ratio: 'broken', prompt: 'a'.repeat(2100), program: 'bad'}))
      .toMatchObject({programId: undefined, prompt: 'a'.repeat(2000), config: {beats: 3, ratio: '16:9'}})
  })

  it('rejects backslash and control character redirects during sign-in', () => {
    expect(safeInternalPath('/\\foreign.test')).toBe('/account')
    expect(safeInternalPath('/\t/foreign.test')).toBe('/account')
    expect(safeInternalPath('/account?claim=1')).toBe('/account?claim=1')
  })

  it('rejects unsafe scene links and oversized or blank briefs', () => {
    const spec = prototype('Orbital mystery', configSchema.parse({beats: 3}), [randomUUID()])
    expect(spec.beats[0].choices).toHaveLength(2)
    expect(spec.beats[1].choices[0].next).toEqual(2)
    expect(spec.beats[2].choices[0].next).toBeNull()
    expect(programSpec.safeParse({...spec, beats: [{...spec.beats[0], choices: [{label: 'Missing', next: 5}]}]}).success).toBe(false)
    expect(buildSchema.safeParse({prompt: '  ', config: {}}).success).toBe(false)
    expect(buildSchema.safeParse({prompt: 'hello', config: {}, assets: Array.from({length: 5}, randomUUID)}).success).toBe(false)
  })

  it('uses signed expiring sandbox cookies and rejects tampering', () => {
    vi.stubEnv('LEADS_HASH_KEY', 'builder-test-secret')
    const result = setSandbox(NextResponse.json({ok: true}))
    const cookie = result.cookies.get(sandboxCookie)?.value
    expect(cookie).toBeTruthy()
    expect(sandboxOwner(cookie)).toMatchObject({anonymous: true, key: expect.stringMatching(/^sandbox:/)})
    expect(sandboxOwner(cookie?.replace(/^[\da-f]/, char => char === '0' ? '1' : '0'))).toBeUndefined()
    expect(sandboxOwner(cookie?.replace(/\.\d{10}\./, '.1000000000.'))).toBeUndefined()
    expect(sandboxOwner('malformed')).toBeUndefined()
  })

  it('rejects cross-origin writes, oversized requests and invalid JSON', async () => {
    expect(() => mutation(new NextRequest('https://portals.test/api/builder', {method: 'POST', headers: {origin: 'https://foreign.test'}}))).toThrow(/origin/)
    expect(() => mutation(new NextRequest('https://portals.test/api/builder', {method: 'POST', headers: {origin: 'https://portals.test'}}))).not.toThrow()
    expect(() => mutation(new NextRequest('http://localhost:3000/api/builder', {method: 'POST', headers: {
      origin: 'https://portals.test', 'x-forwarded-host': 'portals.test', 'x-forwarded-proto': 'https',
    }}))).not.toThrow()
    await expect(bodyBytes(new Request('https://portals.test', {method: 'POST', body: 'too long'}), 2)).rejects.toMatchObject({status: 413})
    await expect(bodyBytes(new Request('https://portals.test'), 20)).rejects.toMatchObject({status: 400})
    await expect(json(new Request('https://portals.test', {method: 'POST', body: 'not JSON'}))).rejects.toMatchObject({status: 400})
    await expect(json(new Request('https://portals.test', {method: 'POST', body: '{"ok":true}'}))).resolves.toEqual({ok: true})
    expect(failure(buildSchema.safeParse({}).error).status).toBe(400)
  })

  it('never enables offline mode in production', () => {
    vi.stubEnv('BUILDER_DRY_RUN', 'true')
    expect(builderDryRun()).toBe(true)
    vi.stubEnv('NODE_ENV', 'production')
    expect(builderDryRun()).toBe(false)
  })
})
