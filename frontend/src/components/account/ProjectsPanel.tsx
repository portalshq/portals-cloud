'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useState, type FormEvent} from 'react'
import {AccountApiError, accountApi, buttonClass, connectLoreIdentity, inputClass} from './api'
import {ErrorNote} from './Feedback'

export type ProjectView = {id: string; name: string; loreRepositoryId: string; href: string}

export function ProjectsPanel({accountId, projects, canManage, identityConnected, returnPath}: {
  accountId: string
  projects: ProjectView[]
  canManage: boolean
  identityConnected: boolean
  returnPath: string
}) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [repositoryId, setRepositoryId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function link(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      await accountApi(`${encodeURIComponent(accountId)}/projects`, {method: 'POST', body: {name, repositoryId}})
      setName('')
      setRepositoryId('')
      router.refresh()
    } catch (caught) {
      if (caught instanceof AccountApiError && caught.code === 'identity_required') {
        await connectLoreIdentity(returnPath)
        return
      }
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  async function unlink(project: ProjectView) {
    if (!window.confirm(`Unlink “${project.name}”? Team members will lose access through this account. The repository itself is not deleted.`)) return
    setBusy(true)
    setError(undefined)
    try {
      await accountApi(`${encodeURIComponent(accountId)}/projects/${encodeURIComponent(project.id)}`, {method: 'DELETE'})
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <>
      {projects.length === 0 ? (
        <p className="mt-24 t-p-sm-sans">No repositories are linked yet.{canManage ? ' Link a Lore repository below to browse it here.' : ''}</p>
      ) : (
        <ul className="mt-24 space-y-12">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center justify-between gap-12 rounded border border-white/20 p-16">
              <div className="min-w-0">
                <Link href={project.href} className="t-p-sm-sans underline">{project.name}</Link>
                <p className="mt-4 break-all t-p-sm-sans">Repository {project.loreRepositoryId}</p>
              </div>
              {canManage ? (
                <button type="button" disabled={busy} className={buttonClass} onClick={() => unlink(project)}>Unlink</button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canManage ? (
        <form onSubmit={link} className="mt-32 space-y-12">
          <h2 className="t-p-sm-sans">Link a repository</h2>
          {!identityConnected ? (
            <p className="t-p-sm-sans">You will be asked to connect your Lore identity first, so Portals can confirm you own the repository.</p>
          ) : null}
          <label className="block t-p-sm-sans">
            Project name
            <input className={`mt-4 ${inputClass}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
          </label>
          <label className="block t-p-sm-sans">
            Lore repository id
            <input className={`mt-4 ${inputClass}`} value={repositoryId} onChange={(e) => setRepositoryId(e.target.value)} placeholder="32 hexadecimal characters" pattern="[0-9a-fA-F]{32}|urc-[0-9a-fA-F]{32}" required />
          </label>
          <button type="submit" disabled={busy} className={buttonClass}>Link repository</button>
        </form>
      ) : null}
      <ErrorNote message={error} />
    </>
  )
}
