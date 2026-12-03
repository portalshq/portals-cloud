import {accountService} from '@/lib/account/index.server'
import {readJson, requireUser, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** The gateway allows a Lore display name to be set exactly once. */
export function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser(request)
    await accountService().setLoreDisplayName(user.id, (await readJson(request)).displayName)
    return {ok: true}
  })
}
