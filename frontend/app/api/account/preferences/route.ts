import {accountService} from '@/lib/account/index.server'
import {readJson, requireUser, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return respond(async () => ({preferences: await accountService().getPreferences((await requireUser(request)).id)}))
}

export function PUT(request: Request) {
  return respond(async () => {
    const user = await requireUser(request)
    return {preferences: await accountService().updatePreferences(user.id, await readJson(request))}
  })
}
