import {createTeamInvitationForActor} from '@/lib/backend-api.server'
import {readJson, requireActor, respond} from '@/lib/account/route.server'
import {AccountError, isManagerRole, requireText} from '@/lib/account/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string}>}

/** Invitations are issued by the backend invitation service, which re-checks the actor. */
export function POST(request: Request, {params}: Context) {
  return respond(async () => {
    const {user, actor} = await requireActor(request, (await params).accountId)
    if (!isManagerRole(actor.role)) throw new AccountError('forbidden', 'Only account owners and admins can invite members.')
    const body = await readJson(request)
    const email = requireText(body.email, 'Email', 254)
    if (body.role !== 'admin' && body.role !== 'member') {
      throw new AccountError('bad_request', 'An invitation role must be admin or member.')
    }
    if (body.role === 'admin' && actor.role !== 'owner') {
      throw new AccountError('forbidden', 'Only the account owner can invite admins.')
    }
    try {
      return {invitation: await createTeamInvitationForActor(user.id, {email, customerAccountId: actor.accountId, role: body.role})}
    } catch (error) {
      console.warn('[account] team invitation failed', {accountId: actor.accountId, error: error instanceof Error ? error.name : 'unknown'})
      throw new AccountError('unavailable', 'The invitation could not be sent. Please try again shortly.')
    }
  }, 201)
}
