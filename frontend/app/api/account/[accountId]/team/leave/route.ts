import {accountService} from '@/lib/account/index.server'
import {requireActor, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string}>}

export function POST(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    await accountService().leaveAccount(actor)
  })
}
