'use client'

import {useRouter} from 'next/navigation'
import {useState, type FormEvent} from 'react'
import {accountApi, buttonClass, inputClass} from './api'
import {ErrorNote} from './Feedback'

export type MemberView = {userId: string; email: string; displayName: string; role: 'owner' | 'admin' | 'member'; repositoryAccess: 'synced' | 'pending_identity'}
export type InvitationView = {id: string; role: string; expiresAt: string}

export function TeamPanel({accountId, viewerRole, viewerId, members, invitations}: {
  accountId: string
  viewerRole: 'owner' | 'admin' | 'member'
  viewerId: string
  members: MemberView[]
  invitations: InvitationView[]
}) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'member' | 'admin'>('member')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const base = `${encodeURIComponent(accountId)}/team`
  const isManager = viewerRole !== 'member'

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(undefined)
    try {
      await action()
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  function invite(event: FormEvent) {
    event.preventDefault()
    return run(async () => {
      await accountApi(`${base}/invitations`, {method: 'POST', body: {email, role}})
      setEmail('')
    })
  }

  return (
    <>
      <ul className="mt-24 space-y-12">
        {members.map((member) => {
          const manageable = isManager && member.role !== 'owner' && member.userId !== viewerId && (viewerRole === 'owner' || member.role === 'member')
          return (
            <li key={member.userId} className="flex flex-wrap items-center justify-between gap-12 rounded border border-white/20 p-16">
              <div className="min-w-0">
                <p className="break-all t-p-sm-sans">{member.displayName || member.email}</p>
                <p className="break-all t-p-sm-sans">{member.email} · {member.role}</p>
                <p className="t-p-sm-sans">{member.repositoryAccess === 'synced' ? 'Repository access active' : 'Repository access pending: Lore identity not connected'}</p>
              </div>
              <div className="flex gap-8">
                {viewerRole === 'owner' && member.role !== 'owner' && member.userId !== viewerId ? (
                  <select
                    aria-label={`Role for ${member.email}`}
                    className={inputClass.replace('w-full', 'w-auto')}
                    value={member.role}
                    disabled={busy}
                    onChange={(e) => run(() => accountApi(`${base}/${encodeURIComponent(member.userId)}`, {method: 'PATCH', body: {role: e.target.value}}))}
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                  </select>
                ) : null}
                {manageable ? (
                  <button type="button" disabled={busy} className={buttonClass} onClick={() => window.confirm(`Remove ${member.email} from this account?`) && run(() => accountApi(`${base}/${encodeURIComponent(member.userId)}`, {method: 'DELETE'}))}>
                    Remove
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {isManager ? (
        <>
          {invitations.length > 0 ? (
            <div className="mt-32">
              <h2 className="t-p-sm-sans">Pending invitations</h2>
              <ul className="mt-12 space-y-8">
                {invitations.map((invitation) => (
                  <li key={invitation.id} className="t-p-sm-sans">{invitation.role} · expires {new Date(invitation.expiresAt).toLocaleDateString()}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <form onSubmit={invite} className="mt-32 space-y-12">
            <h2 className="t-p-sm-sans">Invite a teammate</h2>
            <label className="block t-p-sm-sans">
              Work email
              <input type="email" className={`mt-4 ${inputClass}`} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="block t-p-sm-sans">
              Role
              <select className={`mt-4 ${inputClass}`} value={role} onChange={(e) => setRole(e.target.value as 'member' | 'admin')}>
                <option value="member">Member</option>
                {viewerRole === 'owner' ? <option value="admin">Admin</option> : null}
              </select>
            </label>
            <button type="submit" disabled={busy} className={buttonClass}>Send invitation</button>
            <p className="t-p-sm-sans">Invited teammates connect their Lore identity once to receive repository access.</p>
          </form>
          <button type="button" disabled={busy} className={`mt-24 ${buttonClass}`} onClick={() => run(async () => { await accountApi(`${encodeURIComponent(accountId)}/access`, {method: 'POST'}) })}>
            Sync repository access
          </button>
        </>
      ) : null}
      <ErrorNote message={error} />
    </>
  )
}
