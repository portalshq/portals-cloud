'use client'

import {useRouter} from 'next/navigation'
import {useState, type FormEvent} from 'react'
import {accountApi, buttonClass, inputClass} from './api'
import {ErrorNote} from './Feedback'
import {LoreIdentityCard} from './LoreIdentityCard'

type Preferences = {notifyProductEmail: boolean; notifySecurityEmail: boolean; analyticsConsent: boolean}

const FIELDS: Array<{key: keyof Preferences; label: string}> = [
  {key: 'notifyProductEmail', label: 'Send me product updates by email'},
  {key: 'notifySecurityEmail', label: 'Send me security and account notices by email'},
  {key: 'analyticsConsent', label: 'Allow analytics to help improve Portals'},
]

export function PreferencesPanel({initial, identityConnected, returnPath}: {initial: Preferences; identityConnected: boolean; returnPath: string}) {
  const router = useRouter()
  const [preferences, setPreferences] = useState(initial)
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [status, setStatus] = useState<string>()

  async function run(action: () => Promise<string>) {
    setBusy(true)
    setError(undefined)
    setStatus(undefined)
    try {
      setStatus(await action())
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    return run(async () => {
      await accountApi('preferences', {method: 'PUT', body: preferences})
      return 'Your preferences have been saved.'
    })
  }

  function saveDisplayName(event: FormEvent) {
    event.preventDefault()
    return run(async () => {
      await accountApi('preferences/lore-display-name', {method: 'POST', body: {displayName}})
      setDisplayName('')
      return 'Your Lore display name has been set.'
    })
  }

  return (
    <>
      <form onSubmit={save} className="mt-24 space-y-12">
        {FIELDS.map(({key, label}) => (
          <label key={key} className="flex items-center gap-12 t-p-sm-sans">
            <input type="checkbox" checked={preferences[key]} onChange={(e) => setPreferences({...preferences, [key]: e.target.checked})} />
            {label}
          </label>
        ))}
        <button type="submit" disabled={busy} className={buttonClass}>Save preferences</button>
      </form>
      <div className="mt-40 space-y-24">
        <LoreIdentityCard connected={identityConnected} next={returnPath} />
        {identityConnected ? (
          <form onSubmit={saveDisplayName} className="space-y-12">
            <label className="block t-p-sm-sans">
              Lore display name (can be set once)
              <input className={`mt-4 ${inputClass}`} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={64} required />
            </label>
            <button type="submit" disabled={busy} className={buttonClass}>Set display name</button>
          </form>
        ) : null}
      </div>
      {status ? <p role="status" className="mt-12 t-p-sm-sans">{status}</p> : null}
      <ErrorNote message={error} />
    </>
  )
}
