import {type NextRequest, NextResponse} from 'next/server'
import {publicOrigin} from '@/lib/account/route.server'
import {accountOwner, sandboxCookie, sandboxOwner} from '@/lib/builder/access'
import {claimWorkspace} from '@/lib/builder/store'
import {idSchema} from '@/lib/builder/spec'
import {
  APP_SESSION_COOKIE,
  APP_SESSION_MAX_AGE_SECONDS,
  consumeMagicLink,
  getCustomerAccountsForUser,
} from '@/lib/leads/application-auth'
import {accountPath, extractLegacyPilotId, pilotRoomPath, safeInternalPath} from '@/lib/leads/account-paths'
import {getPilotById} from '@/lib/leads/store'

export const runtime = 'nodejs'

export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url)
  const token = url.searchParams.get('token')
  if (!token) return NextResponse.redirect(new URL('/auth/sign-in?error=invalid', url))
  const result = await consumeMagicLink(token)
  if (!result) {
    return NextResponse.redirect(
      new URL(`/auth/recover?token=${encodeURIComponent(token)}`, url),
    )
  }
  let next = safeInternalPath(url.searchParams.get('next') || result.nextPath)
  const legacyPilotId = extractLegacyPilotId(next)
  if (legacyPilotId) {
    try {
      const pilot = await getPilotById(legacyPilotId)
      if (pilot?.customerAccountId) {
        const legacyUrl = new URL(next, 'https://example.com')
        next = pilotRoomPath(pilot.customerAccountId, pilot.id) + legacyUrl.search
      } else if (pilot) {
        next = '/account'
      }
    } catch {}
  }
  let claimed = false
  const destination = new URL(next, publicOrigin(request))
  const issuedDestination = new URL(safeInternalPath(result.nextPath), url)
  if (destination.pathname === '/account' && issuedDestination.pathname === '/account') {
    try {
      const sandbox = sandboxOwner(request.cookies?.get(sandboxCookie)?.value)
      const account = sandbox && (await getCustomerAccountsForUser(result.user.id)).find(account => account.role === 'owner')
      if (sandbox && account) {
        const program = await claimWorkspace(sandbox, accountOwner(account.id, result.user.id), idSchema.safeParse(destination.searchParams.get('program')).data)
        destination.pathname = accountPath(account.id)
        if (program) destination.searchParams.set('program', program)
        destination.searchParams.delete('claim')
        claimed = true
      }
    } catch (error) {
      console.error('[channel-builder] claim deferred', {type: error instanceof Error ? error.name : typeof error})
      destination.searchParams.set('claim', '1')
    }
  }
  const response = NextResponse.redirect(destination)
  if (claimed) response.cookies.delete(sandboxCookie)
  response.cookies.set(APP_SESSION_COOKIE, result.sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: APP_SESSION_MAX_AGE_SECONDS,
  })
  return response
}
