import type {Metadata} from 'next'
import {accountPageContext} from '@/lib/account/page.server'
import {SettingsPanel} from '@/components/account/SettingsPanel'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function SettingsPage({params}: {params: Promise<{accountIdSlug: string}>}) {
  const {accountIdSlug} = await params
  const {account, actor} = await accountPageContext(accountIdSlug, 'settings')
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
      <h1 className="t-h3-sans">Settings</h1>
      <SettingsPanel accountId={account.id} accountName={account.name} role={actor.role} />
    </main>
  )
}
