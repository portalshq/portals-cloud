import type {Metadata} from 'next'
import {accountService} from '@/lib/account/index.server'
import {accountPageContext} from '@/lib/account/page.server'
import {TeamPanel} from '@/components/account/TeamPanel'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function TeamPage({params}: {params: Promise<{accountIdSlug: string}>}) {
  const {accountIdSlug} = await params
  const {user, account, actor} = await accountPageContext(accountIdSlug, 'team')
  const team = await accountService().getTeam(actor)
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
      <h1 className="t-h3-sans">Team</h1>
      <p className="mt-12 t-p-sm-sans">People with access to {account.name}.</p>
      <TeamPanel
        accountId={account.id}
        viewerRole={actor.role}
        viewerId={user.id}
        members={team.members.map((member) => ({userId: member.userId, email: member.email, displayName: member.displayName, role: member.role, repositoryAccess: member.repositoryAccess}))}
        invitations={team.invitations.map((invitation) => ({id: invitation.id, role: invitation.role, expiresAt: invitation.expiresAt.toISOString()}))}
      />
    </main>
  )
}
