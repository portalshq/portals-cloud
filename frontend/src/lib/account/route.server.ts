import 'server-only'
import {NextResponse} from 'next/server'
import {
  APP_SESSION_COOKIE,
  currentApplicationUser,
  getCustomerAccountForUser,
  type ApplicationUser,
} from '@/lib/leads/application-auth'
import type {Actor} from './service'
import {AccountError} from './types'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function sessionTokenFrom(request: Request): string | undefined {
  return request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${APP_SESSION_COOKIE}=`))
    ?.slice(APP_SESSION_COOKIE.length + 1)
}

/**
 * Cookie-authenticated mutations must come from this site: browsers always
 * send Origin on cross-site and same-site POST/PUT/PATCH/DELETE, so a missing
 * or foreign Origin is rejected.
 */
/** The site's public origin, honoring the proxy headers set by the platform. */
export function publicOrigin(request: Request): string {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host
  const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ?? new URL(request.url).protocol.replace(':', '')
  return `${protocol}://${host}`
}

export function assertSameOrigin(request: Request): void {
  if (SAFE_METHODS.has(request.method)) return
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  let originHost: string | undefined
  try {
    originHost = origin ? new URL(origin).host : undefined
  } catch {
    originHost = undefined
  }
  if (!originHost || !host || originHost !== host) {
    throw new AccountError('forbidden', 'This request was not made from the Portals site.')
  }
}

export async function requireUser(request: Request): Promise<ApplicationUser> {
  assertSameOrigin(request)
  const user = await currentApplicationUser(sessionTokenFrom(request))
  if (!user) throw new AccountError('unauthenticated', 'Please sign in to continue.')
  return user
}

/** Authenticates the user and resolves their role in the account, or 404s. */
export async function requireActor(request: Request, accountIdSlug: string): Promise<{user: ApplicationUser; actor: Actor}> {
  const user = await requireUser(request)
  const account = await getCustomerAccountForUser(accountIdSlug, user.id)
  if (!account?.role) throw new AccountError('not_found', 'That account was not found.')
  return {user, actor: {userId: user.id, accountId: account.id, role: account.role}}
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json()
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>
  } catch {
    // Falls through to the error below.
  }
  throw new AccountError('bad_request', 'The request body must be a JSON object.')
}

/** Runs a route body, mapping AccountError to its status and hiding unexpected errors. */
export async function respond(run: () => Promise<unknown>, status = 200): Promise<NextResponse> {
  try {
    const body = await run()
    return body === undefined ? new NextResponse(null, {status: 204}) : NextResponse.json(body, {status, headers: {'Cache-Control': 'no-store'}})
  } catch (error) {
    if (error instanceof AccountError) {
      return NextResponse.json({error: error.message, code: error.code}, {status: error.status, headers: {'Cache-Control': 'no-store'}})
    }
    console.error('[account] unexpected route failure', {error: error instanceof Error ? error.name : 'unknown'})
    return NextResponse.json({error: 'Something went wrong. Please try again.', code: 'internal'}, {status: 500})
  }
}
