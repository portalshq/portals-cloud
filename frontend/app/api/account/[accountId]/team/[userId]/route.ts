import {accountService} from '@/lib/account/index.server'
import {readJson, requireActor, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string; userId: string}>}

export function PATCH(request: Request, {params}: Context) {
  return respond(async () => {
    const {accountId, userId} = await params
    const {actor} = await requireActor(request, accountId)
    const body = await readJson(request)
    await accountService().changeMemberRole(actor, userId, body.role)
    return {ok: true}
  })
}

export function DELETE(request: Request, {params}: Context) {
  return respond(async () => {
    const {accountId, userId} = await params
    const {actor} = await requireActor(request, accountId)
    await accountService().revokeMember(actor, userId)
  })
}
