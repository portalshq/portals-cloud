import type {Metadata} from 'next'
import {accountService} from '@/lib/account/index.server'
import {accountPageContext} from '@/lib/account/page.server'
import {accountPath} from '@/lib/leads/account-paths'
import {ProjectsPanel} from '@/components/account/ProjectsPanel'

export const metadata: Metadata = {robots: {index: false, follow: false}}
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export default async function ProjectsPage({params}: {params: Promise<{accountIdSlug: string}>}) {
  const {accountIdSlug} = await params
  const {user, account, actor} = await accountPageContext(accountIdSlug, 'projects')
  const service = accountService()
  const [projects, identity] = await Promise.all([service.listProjects(actor), service.identityStatus(user.id)])
  const base = `${accountPath(account.id)}/projects`
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-24 py-40">
      <h1 className="t-h3-sans">Projects</h1>
      <p className="mt-12 t-p-sm-sans">Repositories linked to {account.name}. Open a project to browse and preview its files.</p>
      <ProjectsPanel
        accountId={account.id}
        canManage={actor.role !== 'member'}
        identityConnected={identity.connected}
        returnPath={base}
        projects={projects.map((project) => ({id: project.id, name: project.name, loreRepositoryId: project.loreRepositoryId, href: `${base}/${encodeURIComponent(project.id)}`}))}
      />
    </main>
  )
}
