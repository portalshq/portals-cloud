import 'server-only'
import {cookies} from 'next/headers'
import {notFound, redirect} from 'next/navigation'
import {accountPath} from '@/lib/leads/account-paths'
import {
  APP_SESSION_COOKIE,
  currentApplicationUser,
  getCustomerAccountForUser,
  type ApplicationUser,
  type CustomerAccount,
} from '@/lib/leads/application-auth'
import type {Actor} from './service'

/** Authenticates a server-rendered account page and resolves the user's role, or redirects/404s. */
export async function accountPageContext(
  accountIdSlug: string,
  section: string,
): Promise<{user: ApplicationUser; account: CustomerAccount; actor: Actor}> {
  const session = (await cookies()).get(APP_SESSION_COOKIE)?.value
  const user = await currentApplicationUser(session)
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(`${accountPath(accountIdSlug)}/${section}`)}`)
  const account = await getCustomerAccountForUser(accountIdSlug, user.id)
  if (!account?.role) notFound()
  return {user, account, actor: {userId: user.id, accountId: account.id, role: account.role}}
}
