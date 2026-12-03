import {cookies} from 'next/headers'
import {notFound, redirect} from 'next/navigation'
import {ChannelStudio} from '@/components/builder/ChannelStudio'
import type {BuilderQuery} from '@/lib/builder/spec'
import {
  APP_SESSION_COOKIE,
  currentApplicationUser,
  getCustomerAccountForUser,
} from '@/lib/leads/application-auth'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{accountIdSlug: string}>
  searchParams: Promise<BuilderQuery>
}) {
  // Account landing pages still require account-wide membership. Pilot-room
  // routes perform their separate, room-scoped authorization in PilotRoomRoute.
  const {accountIdSlug} = await params
  const session = (await cookies()).get(APP_SESSION_COOKIE)?.value
  const user = await currentApplicationUser(session)
  if (!user) redirect('/auth/sign-in?next=/account')
  const account = await getCustomerAccountForUser(accountIdSlug, user.id)
  if (!account) notFound()

  return <ChannelStudio accountId={account.id} query={await searchParams} />
}
