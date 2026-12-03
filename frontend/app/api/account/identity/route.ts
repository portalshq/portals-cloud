import {accountService} from '@/lib/account/index.server'
import {requireUser, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return respond(async () => accountService().identityStatus((await requireUser(request)).id))
}
