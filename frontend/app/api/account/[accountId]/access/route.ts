import {accountService} from '@/lib/account/index.server'
import {requireActor, respond} from '@/lib/account/route.server'
import {AccountError, isManagerRole} from '@/lib/account/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string}>}

/** Re-runs repository access reconciliation, e.g. after a member connects their Lore identity. */
export function POST(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    if (!isManagerRole(actor.role)) throw new AccountError('forbidden', 'Only account owners and admins can sync repository access.')
    return {summary: await accountService().reconcileAccess(actor.accountId)}
  })
}
