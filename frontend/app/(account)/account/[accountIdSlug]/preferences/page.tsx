import type {Metadata} from 'next'
import {accountService} from '@/lib/account/index.server'
import {accountPageContext} from '@/lib/account/page.server'
import {accountPath} from '@/lib/leads/account-paths'
import {PreferencesPanel} from '@/components/account/PreferencesPanel'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function PreferencesPage({params}: {params: Promise<{accountIdSlug: string}>}) {
  const {accountIdSlug} = await params
  const {user, account} = await accountPageContext(accountIdSlug, 'preferences')
  const service = accountService()
  const [preferences, identity] = await Promise.all([service.getPreferences(user.id), service.identityStatus(user.id)])
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
      <h1 className="t-h3-sans">Preferences</h1>
      <p className="mt-12 t-p-sm-sans">Signed in as {user.email}.</p>
      <PreferencesPanel initial={preferences} identityConnected={identity.connected} returnPath={`${accountPath(account.id)}/preferences`} />
    </main>
  )
}
