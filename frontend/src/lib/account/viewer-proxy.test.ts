import {afterEach, describe, expect, it, vi} from 'vitest'
import {proxyToViewer, viewerConfigFromEnv} from './viewer-proxy'
import {AccountError, type Project} from './types'

afterEach(() => vi.restoreAllMocks())

const repo = 'a'.repeat(32)
const projects: Project[] = [{id: 'p', customerAccountId: 'acct', loreRepositoryId: repo, name: 'Hero', linkedByUserId: 'u', createdAt: new Date()}]

function config(fetchImpl: typeof fetch) {
  return {baseUrl: 'https://view.internal', internalToken: 'secret-token', fetchImpl}
}

describe('viewerConfigFromEnv', () => {
  it('requires both settings and strips a trailing slash', () => {
    expect(viewerConfigFromEnv({PX_VIEW_SERVER_URL: 'https://v.test/', PX_VIEW_INTERNAL_TOKEN: 't'} as never)).toEqual({baseUrl: 'https://v.test', internalToken: 't'})
    expect(() => viewerConfigFromEnv({PX_VIEW_SERVER_URL: 'https://v.test'} as never)).toThrow(AccountError)
    expect(() => viewerConfigFromEnv({PX_VIEW_INTERNAL_TOKEN: 't'} as never)).toThrow(AccountError)
  })
})

describe('proxyToViewer', () => {
  it('answers info and repos locally without contacting the viewer', async () => {
    const fetchImpl = vi.fn()
    expect(await (await proxyToViewer({route: 'info', search: new URLSearchParams(), projects, config: config(fetchImpl)})).json()).toEqual({mode: 'cloud'})
    expect(await (await proxyToViewer({route: 'repos', search: new URLSearchParams(), projects, config: config(fetchImpl)})).json()).toEqual({repos: [{name: repo, label: 'Hero'}]})
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('rejects unknown routes and repositories that are not linked', async () => {
    const fetchImpl = vi.fn()
    const unknown = await proxyToViewer({route: 'admin', search: new URLSearchParams({repo}), projects, config: config(fetchImpl)})
    expect(unknown.status).toBe(404)
    for (const search of [new URLSearchParams(), new URLSearchParams({repo: 'b'.repeat(32)}), new URLSearchParams({repo: 'my-repo'})]) {
      expect((await proxyToViewer({route: 'tree', search, projects, config: config(fetchImpl)})).status).toBe(404)
    }
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('forwards only allowed query parameters with the internal token', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"ok":true}', {status: 200, headers: {'content-type': 'application/json', 'set-cookie': 'leak=1', 'x-internal': 'y'}}))
    const response = await proxyToViewer({
      route: 'tree',
      search: new URLSearchParams({repo, path: 'a/b', depth: '1', evil: 'x', nonce: 'n'}),
      projects,
      config: config(fetchImpl as never),
    })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(`https://view.internal/api/v1/tree?repo=${repo}&path=a%2Fb&depth=1`)
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-token')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json')
    expect(response.headers.get('set-cookie')).toBeNull()
    expect(response.headers.get('x-internal')).toBeNull()
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({ok: true})
  })

  it('preserves safe file headers and 4xx statuses', async () => {
    const fetchImpl = vi.fn(async () => new Response('bytes', {status: 200, headers: {'content-type': 'image/png', 'content-disposition': 'inline', 'x-content-type-options': 'nosniff', 'cache-control': 'private, no-store'}}))
    const file = await proxyToViewer({route: 'file', search: new URLSearchParams({repo, address: 'x', name: 'a.png'}), projects, config: config(fetchImpl as never)})
    expect(file.headers.get('content-disposition')).toBe('inline')
    expect(file.headers.get('cache-control')).toBe('private, no-store')
    const denied = vi.fn(async () => new Response('{"error":"nope","code":"FORBIDDEN"}', {status: 403, headers: {'content-type': 'application/json'}}))
    expect((await proxyToViewer({route: 'head', search: new URLSearchParams({repo}), projects, config: config(denied as never)})).status).toBe(403)
  })

  it('hides upstream server errors and outages', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const broken = vi.fn(async () => new Response('stack trace at /srv/secret', {status: 500}))
    const response = await proxyToViewer({route: 'head', search: new URLSearchParams({repo}), projects, config: config(broken as never)})
    expect(response.status).toBe(502)
    expect(await response.text()).not.toContain('secret')
    const down = vi.fn(async () => {
      throw new TypeError('connect ECONNREFUSED')
    })
    const outage = await proxyToViewer({route: 'head', search: new URLSearchParams({repo}), projects, config: config(down as never)})
    expect(outage.status).toBe(503)
    expect(await outage.text()).not.toContain('ECONNREFUSED')
    const plain = await proxyToViewer({route: 'head', search: new URLSearchParams({repo}), projects, config: config(vi.fn(async () => new Response('{}', {status: 200})) as never)})
    expect(plain.headers.get('cache-control')).toBe('no-store')
  })
})
