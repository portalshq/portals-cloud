import type {Metadata} from 'next'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {accountService} from '@/lib/account/index.server'
import {accountPageContext} from '@/lib/account/page.server'
import {AccountError} from '@/lib/account/types'
import {accountPath} from '@/lib/leads/account-paths'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function ProjectPage({params}: {params: Promise<{accountIdSlug: string; projectId: string}>}) {
  const {accountIdSlug, projectId} = await params
  const {account, actor} = await accountPageContext(accountIdSlug, `projects/${projectId}`)
  const project = await accountService().requireProject(actor, projectId).catch((error: unknown) => {
    if (error instanceof AccountError && error.code === 'not_found') notFound()
    throw error
  })
  const viewer = new URLSearchParams({api: `/api/repo-view/${account.id}`, repo: project.loreRepositoryId})
  return (
    <main className="flex min-h-[100dvh] flex-col px-24 py-24">
      <Link href={`${accountPath(account.id)}/projects`} className="t-p-sm-sans underline">Back to projects</Link>
      <h1 className="mt-12 t-h3-sans">{project.name}</h1>
      <iframe
        title={`${project.name} repository viewer`}
        src={`/viewer/index.html?${viewer}`}
        className="mt-16 min-h-[70vh] w-full flex-1 rounded border border-white/20 bg-black"
        sandbox="allow-scripts allow-same-origin allow-downloads"
        referrerPolicy="no-referrer"
      />
    </main>
  )
}
