'use client'

import {useRouter} from 'next/navigation'
import {useState, type FormEvent} from 'react'
import {accountApi, buttonClass, inputClass} from './api'
import {ErrorNote} from './Feedback'

export type ApiKeyView = {keyId: string; label: string; keyPrefix: string; expiresAt: string; revokedAt?: string}

export function ApiKeysPanel({accountId, keys}: {accountId: string; keys: ApiKeyView[]}) {
  const router = useRouter()
  const [label, setLabel] = useState('')
  const [lifetimeDays, setLifetimeDays] = useState('30')
  const [issued, setIssued] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const base = `${encodeURIComponent(accountId)}/api-keys`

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

  function issue(event: FormEvent) {
    event.preventDefault()
    return run(async () => {
      const result = await accountApi<{apiKey: string}>(base, {method: 'POST', body: {label, lifetimeDays: Number(lifetimeDays)}})
      setIssued(result.apiKey)
      setLabel('')
    })
  }

  return (
    <>
      {issued ? (
        <div role="status" className="mt-24 rounded border border-white p-16">
          <p className="t-p-sm-sans">Copy this key now. It will not be shown again.</p>
          <code className="mt-8 block break-all t-p-sm-sans">{issued}</code>
          <button type="button" className={`mt-12 ${buttonClass}`} onClick={() => setIssued(undefined)}>I have saved this key</button>
        </div>
      ) : null}
      {keys.length === 0 ? (
        <p className="mt-24 t-p-sm-sans">No API keys have been issued.</p>
      ) : (
        <ul className="mt-24 space-y-12">
          {keys.map((key) => (
            <li key={key.keyId} className="flex items-center justify-between gap-12 rounded border border-white/20 p-16">
              <div className="min-w-0">
                <p className="break-all t-p-sm-sans">{key.label}</p>
                <p className="break-all t-p-sm-sans">{key.keyPrefix} · {key.revokedAt ? 'revoked' : `expires ${new Date(key.expiresAt).toLocaleDateString()}`}</p>
              </div>
              {key.revokedAt ? null : (
                <button type="button" disabled={busy} className={buttonClass} onClick={() => window.confirm(`Revoke “${key.label}”? Automation using it will stop working.`) && run(() => accountApi(`${base}/${encodeURIComponent(key.keyId)}`, {method: 'DELETE'}))}>
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={issue} className="mt-32 space-y-12">
        <h2 className="t-p-sm-sans">Issue a key</h2>
        <label className="block t-p-sm-sans">
          Label
          <input className={`mt-4 ${inputClass}`} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} required />
        </label>
        <label className="block t-p-sm-sans">
          Lifetime (days, up to 90)
          <input type="number" min={1} max={90} className={`mt-4 ${inputClass}`} value={lifetimeDays} onChange={(e) => setLifetimeDays(e.target.value)} required />
        </label>
        <button type="submit" disabled={busy} className={buttonClass}>Issue API key</button>
        <p className="t-p-sm-sans">Use a key with <code>px auth login --api-key</code> in CI. It can access every repository linked to this account.</p>
      </form>
      <ErrorNote message={error} />
    </>
  )
}
