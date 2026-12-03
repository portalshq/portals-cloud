import {accountService} from '@/lib/account/index.server'
import {publicOrigin, readJson, requireUser, respond} from '@/lib/account/route.server'
import {safeInternalPath} from '@/lib/leads/account-paths'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Starts the Lore browser sign-in; the client navigates to the returned login URL. */
export function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser(request)
    const body = await readJson(request)
    const nextPath = safeInternalPath(typeof body.next === 'string' ? body.next : undefined)
    const redirectUri = `${publicOrigin(request)}/api/account/identity/callback`
    return accountService().startIdentityConnect(user.id, nextPath, redirectUri)
  })
}
