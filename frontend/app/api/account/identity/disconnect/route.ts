import {accountService} from '@/lib/account/index.server'
import {requireUser, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function POST(request: Request) {
  return respond(async () => {
    await accountService().disconnectIdentity((await requireUser(request)).id)
  })
}
