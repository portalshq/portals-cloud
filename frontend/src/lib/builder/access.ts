import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto'
import {type NextRequest, NextResponse} from 'next/server'
import {publicOrigin} from '@/lib/account/route.server'
import {APP_SESSION_COOKIE, currentApplicationUser, getCustomerAccountForUser, getCustomerAccountsForUser} from '@/lib/leads/application-auth'
import {consumeRateLimit, leadsDryRun} from '@/lib/leads/store'
import {BuilderError, type Owner} from './store'

export const sandboxCookie = 'portals_anon_builder'
const ttl = 7 * 24 * 60 * 60
export function builderDryRun() {
  return process.env.NODE_ENV !== 'production' && (leadsDryRun() || process.env.BUILDER_DRY_RUN === 'true')
}
function signature(value: string) {
  const key = process.env.LEADS_HASH_KEY || (builderDryRun() ? 'portals-local-builder-preview' : '')
  if (!key) throw new Error('LEADS_HASH_KEY is required for the builder')
  return createHmac('sha256', key).update(`builder:${value}`).digest('hex')
}
export function sandboxOwner(cookie?: string): Owner | undefined {
  if (!cookie || !/^[\da-f-]{36}\.\d{10}\.[\da-f]{64}$/.test(cookie)) return
  const [id, expires, mac] = cookie.split('.')
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return
  if (!timingSafeEqual(Buffer.from(mac, 'hex'), Buffer.from(signature(`${id}.${expires}`), 'hex'))) return
  return {key: `sandbox:${id}`, anonymous: true}
}
export function setSandbox(response: NextResponse) {
  const payload = `${randomUUID()}.${Math.floor(Date.now() / 1000) + ttl}`
  response.cookies.set(sandboxCookie, `${payload}.${signature(payload)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: ttl, path: '/',
  })
  return response
}
export const accountOwner = (id: string, actorUserId?: string): Owner => ({
  key: `account:${id}`, anonymous: false, ...(actorUserId ? {actorUserId} : {}),
})
export async function actor(request: NextRequest, accountId?: string, permission: 'read' | 'write' | 'billing' = 'read') {
  const user = await currentApplicationUser(request.cookies.get(APP_SESSION_COOKIE)?.value)
  if (user) {
    const account = accountId
      ? await getCustomerAccountForUser(accountId, user.id)
      : (await getCustomerAccountsForUser(user.id))[0]
    if (account) {
      if (permission === 'billing' && account.role !== 'owner' && account.role !== 'admin') {
        throw new BuilderError(403, 'forbidden', 'Only account owners and admins can manage billing or publish.')
      }
      return {owner: accountOwner(account.id, user.id), account, user}
    }
    if (accountId || permission === 'billing') {
      throw new BuilderError(403, 'forbidden', 'You do not have access to this account.')
    }
  }
  if (accountId || permission === 'billing') throw new BuilderError(401, 'auth_required', 'Sign in to continue.')
  const owner = sandboxOwner(request.cookies.get(sandboxCookie)?.value)
  if (!owner) throw new BuilderError(401, 'sandbox_required', 'Reload the studio to start a sandbox.')
  return {owner}
}
export function mutation(request: NextRequest) {
  if (request.headers.get('origin') !== publicOrigin(request)) throw new BuilderError(403, 'origin', 'Request origin is not allowed.')
}
export async function limit(request: NextRequest, scope: string, count: number) {
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!await consumeRateLimit(`builder:${scope}:${signature(ip)}`, count)) {
    throw new BuilderError(429, 'rate_limit', 'Please wait before trying again.')
  }
}
export async function bodyBytes(request: Request, max: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = request.body?.getReader()
  if (!reader) throw new BuilderError(400, 'invalid_body', 'A request body is required.')
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      size += value.length
      if (size > max) {
        await reader.cancel()
        throw new BuilderError(413, 'body_limit', 'The request is too large.')
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  return bytes
}
export async function json(request: Request): Promise<unknown> {
  const bytes = await bodyBytes(request, 32_768)
  try { return JSON.parse(new TextDecoder().decode(bytes)) }
  catch { throw new BuilderError(400, 'invalid_body', 'The request is not valid JSON.') }
}
export function failure(error: unknown) {
  if (error instanceof BuilderError) return NextResponse.json({code: error.code, error: error.message}, {status: error.status})
  if (error instanceof Error && error.name === 'ZodError') {
    return NextResponse.json({code: 'invalid_input', error: 'Check your program settings and try again.'}, {status: 400})
  }
  console.error('[channel-builder] request failed', {type: error instanceof Error ? error.name : typeof error})
  return NextResponse.json({code: 'unavailable', error: 'The studio is temporarily unavailable.'}, {status: 500})
}
