import {afterEach, describe, expect, it, vi} from 'vitest'

const auth = vi.hoisted(() => ({
  currentApplicationUser: vi.fn(),
  getCustomerAccountForUser: vi.fn(),
}))
vi.mock('@/lib/leads/application-auth', () => ({
  APP_SESSION_COOKIE: 'portals_session',
  currentApplicationUser: auth.currentApplicationUser,
  getCustomerAccountForUser: auth.getCustomerAccountForUser,
}))

import {assertSameOrigin, publicOrigin, readJson, requireActor, requireUser, respond, sessionTokenFrom} from './route.server'
import {AccountError} from './types'

afterEach(() => {
  vi.restoreAllMocks()
  auth.currentApplicationUser.mockReset()
  auth.getCustomerAccountForUser.mockReset()
})

const request = (init: {method?: string; headers?: Record<string, string>; body?: string} = {}) =>
  new Request('https://portals.test/api/account/x', {method: init.method ?? 'GET', headers: init.headers, body: init.body})

describe('sessionTokenFrom', () => {
  it('extracts the session cookie among others', () => {
    expect(sessionTokenFrom(request({headers: {cookie: 'a=1; portals_session=tok; b=2'}}))).toBe('tok')
    expect(sessionTokenFrom(request({headers: {cookie: 'a=1'}}))).toBeUndefined()
    expect(sessionTokenFrom(request())).toBeUndefined()
  })
})

describe('assertSameOrigin', () => {
  it('allows safe methods without an Origin', () => {
    for (const method of ['GET', 'HEAD', 'OPTIONS']) expect(() => assertSameOrigin(request({method}))).not.toThrow()
  })

  it('accepts a matching Origin, honoring forwarded hosts', () => {
    expect(() => assertSameOrigin(request({method: 'POST', headers: {origin: 'https://portals.test', host: 'portals.test'}}))).not.toThrow()
    expect(() => assertSameOrigin(request({method: 'POST', headers: {origin: 'https://www.portals.test', host: 'internal:3000', 'x-forwarded-host': 'www.portals.test'}}))).not.toThrow()
  })

  it.each([
    ['missing Origin', {host: 'portals.test'}],
    ['foreign Origin', {origin: 'https://evil.test', host: 'portals.test'}],
    ['malformed Origin', {origin: 'not a url', host: 'portals.test'}],
    ['missing Host', {origin: 'https://portals.test'}],
  ])('rejects mutations with %s', (_label, headers) => {
    const call = () => assertSameOrigin(request({method: 'DELETE', headers: headers as Record<string, string>}))
    expect(call).toThrow(AccountError)
    expect(call).toThrow(/Portals site/)
  })
})

describe('publicOrigin', () => {
  it('prefers proxy headers and falls back to the request URL', () => {
    expect(publicOrigin(request({headers: {'x-forwarded-host': 'portals.works', 'x-forwarded-proto': 'https, http'}}))).toBe('https://portals.works')
    expect(publicOrigin(request())).toBe('https://portals.test')
    expect(publicOrigin(request({headers: {host: 'h.test'}}))).toBe('https://h.test')
  })
})

describe('requireUser and requireActor', () => {
  const user = {id: 'u1', email: 'u@x.test', displayName: 'U'}
  const headers = {cookie: 'portals_session=tok', origin: 'https://portals.test', host: 'portals.test'}

  it('rejects anonymous requests', async () => {
    auth.currentApplicationUser.mockResolvedValue(null)
    await expect(requireUser(request({headers}))).rejects.toMatchObject({code: 'unauthenticated'})
    expect(auth.currentApplicationUser).toHaveBeenCalledWith('tok')
  })

  it('checks Origin before touching the session on mutations', async () => {
    await expect(requireUser(request({method: 'POST', headers: {cookie: 'portals_session=tok'}}))).rejects.toMatchObject({code: 'forbidden'})
    expect(auth.currentApplicationUser).not.toHaveBeenCalled()
  })

  it('returns the actor with the role from the account membership', async () => {
    auth.currentApplicationUser.mockResolvedValue(user)
    auth.getCustomerAccountForUser.mockResolvedValue({id: 'acct', name: 'A', role: 'admin'})
    expect(await requireActor(request({headers}), 'acct')).toEqual({user, actor: {userId: 'u1', accountId: 'acct', role: 'admin'}})
  })

  it('reports non-members as not found without revealing the account', async () => {
    auth.currentApplicationUser.mockResolvedValue(user)
    auth.getCustomerAccountForUser.mockResolvedValue(null)
    await expect(requireActor(request({headers}), 'acct')).rejects.toMatchObject({code: 'not_found'})
    auth.getCustomerAccountForUser.mockResolvedValue({id: 'acct', name: 'A'})
    await expect(requireActor(request({headers}), 'acct')).rejects.toMatchObject({code: 'not_found'})
  })
})

describe('readJson', () => {
  it('accepts objects only', async () => {
    expect(await readJson(request({method: 'POST', body: '{"a":1}'}))).toEqual({a: 1})
    for (const body of ['[1]', '"x"', 'null', 'not json', '']) {
      await expect(readJson(request({method: 'POST', body}))).rejects.toMatchObject({code: 'bad_request'})
    }
  })
})

describe('respond', () => {
  it('returns JSON, a 204 for undefined, and custom statuses', async () => {
    const ok = await respond(async () => ({a: 1}))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('no-store')
    expect(await ok.json()).toEqual({a: 1})
    expect((await respond(async () => ({b: 2}), 201)).status).toBe(201)
    const empty = await respond(async () => undefined)
    expect(empty.status).toBe(204)
    expect(await empty.text()).toBe('')
  })

  it('maps AccountError to its status and code', async () => {
    const response = await respond(async () => {
      throw new AccountError('conflict', 'Already linked.')
    })
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({error: 'Already linked.', code: 'conflict'})
  })

  it('hides unexpected errors', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await respond(async () => {
      throw new Error('password=hunter2')
    })
    expect(response.status).toBe(500)
    expect(JSON.stringify(await response.json())).not.toContain('hunter2')
    expect(JSON.stringify(error.mock.calls)).not.toContain('hunter2')
    await respond(async () => {
      throw 'string failure'
    })
  })
})
