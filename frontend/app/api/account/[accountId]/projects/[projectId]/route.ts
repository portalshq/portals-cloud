import {accountService} from '@/lib/account/index.server'
import {requireActor, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string; projectId: string}>}

export function DELETE(request: Request, {params}: Context) {
  return respond(async () => {
    const {accountId, projectId} = await params
    const {actor} = await requireActor(request, accountId)
    await accountService().unlinkProject(actor, projectId)
  })
}
