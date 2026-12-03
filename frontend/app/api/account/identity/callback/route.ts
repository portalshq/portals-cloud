import {NextResponse} from 'next/server'
import {accountService} from '@/lib/account/index.server'
import {publicOrigin, requireUser} from '@/lib/account/route.server'
import {AccountError} from '@/lib/account/types'
import {getCustomerAccountsForUser} from '@/lib/leads/application-auth'
import {safeInternalPath} from '@/lib/leads/account-paths'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function redirectTo(request: Request, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, publicOrigin(request)), {status: 303, headers: {'Cache-Control': 'no-store'}})
}

/** Browser landing after the gateway sign-in: redeem the session, then resume. */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const sessionCode = url.searchParams.get('session_code') ?? ''
  const clientState = url.searchParams.get('state') ?? ''
  try {
    const user = await requireUser(request)
    const service = accountService()
    const {nextPath} = await service.completeIdentityConnect(user.id, {sessionCode, clientState})
    // The member's gateway subject is now known; converge access for their accounts.
    for (const account of await getCustomerAccountsForUser(user.id)) {
      await service.reconcileAccess(account.id).catch((error: unknown) => {
        console.warn('[account] post-connect reconcile failed', {accountId: account.id, error: error instanceof Error ? error.name : 'unknown'})
      })
    }
    const destination = new URL(safeInternalPath(nextPath), 'https://portals.invalid')
    destination.searchParams.set('lore', 'connected')
    return redirectTo(request, `${destination.pathname}${destination.search}`)
  } catch (error) {
    const code = error instanceof AccountError ? error.code : 'internal'
    if (code === 'unauthenticated') return redirectTo(request, `/auth/sign-in?next=${encodeURIComponent('/account')}`)
    console.warn('[account] identity callback failed', {code})
    return redirectTo(request, `/account?lore=${encodeURIComponent(code)}`)
  }
}
