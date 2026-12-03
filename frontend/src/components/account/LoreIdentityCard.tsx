'use client'

import {useRouter} from 'next/navigation'
import {useState} from 'react'
import {accountApi, buttonClass, connectLoreIdentity} from './api'
import {ErrorNote} from './Feedback'

export function LoreIdentityCard({connected, next}: {connected: boolean; next: string}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(undefined)
    try {
      await action()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="rounded border border-white/20 p-16">
      <h2 className="t-p-sm-sans">Lore identity</h2>
      <p className="mt-8 t-p-sm-sans">
        {connected
          ? 'Your Lore identity is connected. You can use px and the repository viewer with your team’s repositories.'
          : 'Connect your Lore identity so repositories linked to this account are available to you in px and the repository viewer.'}
      </p>
      {connected ? (
        <button
          type="button"
          disabled={busy}
          className={`mt-12 ${buttonClass}`}
          onClick={() => run(async () => {
            await accountApi('identity/disconnect', {method: 'POST'})
            router.refresh()
            setBusy(false)
          })}
        >
          Disconnect Lore identity
        </button>
      ) : (
        <button type="button" disabled={busy} className={`mt-12 ${buttonClass}`} onClick={() => run(() => connectLoreIdentity(next))}>
          Connect Lore identity
        </button>
      )}
      <ErrorNote message={error} />
    </div>
  )
}
