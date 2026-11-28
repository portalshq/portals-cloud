import {accountService} from '@/lib/account/index.server'
import {requireUser, respond} from '@/lib/account/route.server'
import {getCustomerAccountsForUser} from '@/lib/leads/application-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return respond(async () => {
    const user = await requireUser(request)
    const [accounts, identity] = await Promise.all([
      getCustomerAccountsForUser(user.id),
      accountService().identityStatus(user.id),
    ])
    return {
      user: {id: user.id, email: user.email, displayName: user.displayName},
      accounts: accounts.map((account) => ({id: account.id, name: account.name, role: account.role})),
      identity,
    }
  })
}
