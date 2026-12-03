import {describe, expect, it} from 'vitest'
import {
  AccountError,
  isManagerRole,
  parseMemberRole,
  parseRepositoryId,
  repositoryResourceId,
  requireText,
  type AccountErrorCode,
} from './types'

describe('AccountError', () => {
  it('maps every code to its HTTP status', () => {
    const expected: Record<AccountErrorCode, number> = {
      unauthenticated: 401,
      bad_request: 400,
      forbidden: 403,
      not_found: 404,
      conflict: 409,
      identity_required: 409,
      unavailable: 503,
    }
    for (const [code, status] of Object.entries(expected)) {
      const error = new AccountError(code as AccountErrorCode, 'message')
      expect(error.status).toBe(status)
      expect(error.name).toBe('AccountError')
      expect(error.message).toBe('message')
    }
  })
})

describe('repository ids', () => {
  const id = '0194b726b34e72b0b45550b88a967076'

  it('accepts bare ids, resource ids, and mixed case', () => {
    expect(parseRepositoryId(id)).toBe(id)
    expect(parseRepositoryId(` URC-${id.toUpperCase()} `)).toBe(id)
  })

  it('rejects anything that is not 32 lowercase hex characters', () => {
    for (const input of ['', 'my-repo', id.slice(1), `${id}0`, 42, undefined, `urc-${id.slice(2)}`, `${id.slice(0, 31)}g`]) {
      expect(() => parseRepositoryId(input)).toThrow(AccountError)
    }
  })

  it('formats the gateway resource id with the urc- prefix', () => {
    expect(repositoryResourceId(id)).toBe(`urc-${id}`)
  })
})

describe('requireText', () => {
  it('trims and returns valid text', () => {
    expect(requireText('  hello  ', 'Name', 10)).toBe('hello')
  })

  it.each([
    ['empty', '', /required/],
    ['blank', '   ', /required/],
    ['non-string', 7, /required/],
    ['too long', 'x'.repeat(11), /10 characters or fewer/],
    ['control characters', 'a\u0007b', /control characters/],
  ])('rejects %s input', (_label, input, message) => {
    expect(() => requireText(input, 'Name', 10)).toThrow(message)
  })
})

describe('roles', () => {
  it('parses known roles and rejects others', () => {
    expect(parseMemberRole('owner')).toBe('owner')
    expect(parseMemberRole('admin')).toBe('admin')
    expect(parseMemberRole('member')).toBe('member')
    expect(() => parseMemberRole('root')).toThrow(AccountError)
    expect(() => parseMemberRole(undefined)).toThrow(AccountError)
  })

  it('treats only owners and admins as managers', () => {
    expect(isManagerRole('owner')).toBe(true)
    expect(isManagerRole('admin')).toBe(true)
    expect(isManagerRole('member')).toBe(false)
    expect(isManagerRole(undefined)).toBe(false)
  })
})
