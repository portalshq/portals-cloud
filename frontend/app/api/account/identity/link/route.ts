import {accountService} from '@/lib/account/index.server'
import {respond} from '@/lib/account/route.server'
import {AccountError} from '@/lib/account/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BEARER = /^Bearer +(\S+) *$/i

/**
 * Links a verified Lore identity to the application user who owns it, then
 * reconciles repository access for every account they belong to. px clients
 * call this after `px auth login` and when a repository denies access, so
 * account-granted access works without a web sign-in. The bearer token is a
 * gateway user token — verified against the auth gateway, not a cookie.
 */
export function POST(request: Request) {
  return respond(async () => {
    const token = BEARER.exec(request.headers.get('authorization') ?? '')?.[1]
    if (!token) throw new AccountError('unauthenticated', 'Please provide a Lore identity token.')
    const result = await accountService().linkIdentity(token)
    if (!result.linked) {
      throw new AccountError('not_found', 'No Portals account uses this Lore identity.')
    }
    return result
  })
}
