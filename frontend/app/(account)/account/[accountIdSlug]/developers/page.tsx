import type {Metadata} from 'next'
import {accountService} from '@/lib/account/index.server'
import {accountPageContext} from '@/lib/account/page.server'
import {ApiKeysPanel} from '@/components/account/ApiKeysPanel'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function DevelopersPage({params}: {params: Promise<{accountIdSlug: string}>}) {
  const {accountIdSlug} = await params
  const {account, actor} = await accountPageContext(accountIdSlug, 'developers')
  if (actor.role === 'member') {
    return (
      <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
        <h1 className="t-h3-sans">Developers</h1>
        <p className="mt-12 t-p-sm-sans">Only account owners and admins can manage API keys.</p>
      </main>
    )
  }
  const keys = await accountService().listApiKeys(actor)
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
      <h1 className="t-h3-sans">Developers</h1>
      <p className="mt-12 t-p-sm-sans">API keys let automation such as CI use px with the repositories linked to {account.name}.</p>
      <ApiKeysPanel
        accountId={account.id}
        keys={keys.map((key) => ({keyId: key.keyId, label: key.label, keyPrefix: key.keyPrefix, expiresAt: key.expiresAt.toISOString(), revokedAt: key.revokedAt?.toISOString()}))}
      />
    </main>
  )
}
