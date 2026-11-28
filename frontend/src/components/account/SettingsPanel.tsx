'use client'

import {useRouter} from 'next/navigation'
import {useState, type FormEvent} from 'react'
import {accountApi, buttonClass, inputClass} from './api'
import {ErrorNote} from './Feedback'

export function SettingsPanel({accountId, accountName, role}: {accountId: string; accountName: string; role: 'owner' | 'admin' | 'member'}) {
  const router = useRouter()
  const [name, setName] = useState(accountName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [saved, setSaved] = useState(false)
  const base = encodeURIComponent(accountId)

  async function rename(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(undefined)
    setSaved(false)
    try {
      await accountApi(base, {method: 'PATCH', body: {name}})
      setSaved(true)
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  async function leave() {
    if (!window.confirm('Leave this account? You will lose access to its projects.')) return
    setBusy(true)
    try {
      await accountApi(`${base}/team/leave`, {method: 'POST'})
      window.location.assign('/account')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <>
      {role !== 'member' ? (
        <form onSubmit={rename} className="mt-24 space-y-12">
          <label className="block t-p-sm-sans">
            Account name
            <input className={`mt-4 ${inputClass}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
          </label>
          <button type="submit" disabled={busy} className={buttonClass}>Save name</button>
          {saved ? <p role="status" className="t-p-sm-sans">Your account name has been saved.</p> : null}
        </form>
      ) : (
        <p className="mt-24 t-p-sm-sans">Only account owners and admins can change account settings.</p>
      )}
      {role !== 'owner' ? (
        <div className="mt-40">
          <h2 className="t-p-sm-sans">Leave this account</h2>
          <button type="button" disabled={busy} className={`mt-12 ${buttonClass}`} onClick={leave}>Leave account</button>
        </div>
      ) : null}
      <ErrorNote message={error} />
    </>
  )
}
