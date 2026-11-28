import {afterEach, describe, expect, it, vi} from 'vitest'
import {createLazyGateway, mapAdminStatus, mapGatewayError, parseApiKey, type GatewayPort} from './gateway'
import {AccountError} from './types'

afterEach(() => vi.restoreAllMocks())

describe('parseApiKey', () => {
  it('extracts the key id and a display prefix', () => {
    expect(parseApiKey('lore_sk_0f8fad5b-d9cb-469f-a165-70867728950e.abc_DEF-123')).toEqual({
      keyId: '0f8fad5b-d9cb-469f-a165-70867728950e',
      keyPrefix: 'lore_sk_0f8fad5b…',
    })
  })

  it.each(['', 'lore_sk_nope.secret', 'lore_sk_0f8fad5b-d9cb-469f-a165-70867728950e', 'x_0f8fad5b-d9cb-469f-a165-70867728950e.s'])('rejects %j', (key) => {
    expect(() => parseApiKey(key)).toThrow(AccountError)
  })
})

describe('mapGatewayError', () => {
  it('passes AccountError through unchanged', () => {
    const error = new AccountError('conflict', 'x')
    expect(mapGatewayError(error, 'ctx')).toBe(error)
  })

  it.each([
    [16, 'forbidden'],
    [7, 'forbidden'],
    [3, 'bad_request'],
    [9, 'conflict'],
  ])('maps gRPC code %i to %s', (code, expected) => {
    expect(mapGatewayError({code, details: 'detail'}, 'ctx').code).toBe(expected)
  })

  it('uses a generic message when the gateway gives no detail and hides transport failures', () => {
    expect(mapGatewayError({code: 3}, 'ctx').message).toMatch(/rejected/)
    expect(mapGatewayError({code: 9}, 'ctx').message).toMatch(/conflicts/)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const unavailable = mapGatewayError({code: 14, details: 'connect ECONNREFUSED 10.0.0.1'}, 'ctx')
    expect(unavailable.code).toBe('unavailable')
    expect(unavailable.message).not.toContain('10.0.0.1')
    expect(mapGatewayError('plain string', 'ctx').code).toBe('unavailable')
  })
})

describe('mapAdminStatus', () => {
  it('distinguishes forbidden, bad request, and outages', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(mapAdminStatus(403, 'c').code).toBe('forbidden')
    expect(mapAdminStatus(400, 'c').code).toBe('bad_request')
    expect(mapAdminStatus(401, 'c').code).toBe('unavailable')
    expect(mapAdminStatus(500, 'c').code).toBe('unavailable')
  })
})

describe('createLazyGateway', () => {
  it('builds the gateway on first use only, once, and forwards calls', async () => {
    const build = vi.fn(() => ({revokeApiKey: vi.fn(async () => undefined), issueApiKey: async () => 'key'}) as unknown as GatewayPort)
    const gateway = createLazyGateway(build)
    expect(build).not.toHaveBeenCalled()
    await gateway.revokeApiKey('k')
    expect(await gateway.issueApiKey({serviceAccountId: 's', displayName: 'd', lifetimeDays: 1})).toBe('key')
    expect(build).toHaveBeenCalledTimes(1)
  })

  it('surfaces configuration errors at first use', async () => {
    const gateway = createLazyGateway(() => {
      throw new AccountError('unavailable', 'AUTH_GATEWAY_ADMIN_URL is required')
    })
    await expect(async () => gateway.revokeApiKey('k')).rejects.toThrow(/AUTH_GATEWAY_ADMIN_URL/)
  })
})
