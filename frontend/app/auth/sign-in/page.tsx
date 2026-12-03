'use client'

import { CTAButton } from '@/components/CTAButton'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'

function SignInPage() {
  const search = useSearchParams()
  const [email, setEmail] = useState(() => {
    const hint = search.get('email') || ''
    return hint.includes('@') ? hint : ''
  })
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setFailed(false)
    try {
      const response = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, next: search.get('next') || '/account' }),
      })
      if (!response.ok) {
        setFailed(true)
      } else {
        setSent(true)
      }
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-24 py-40">
      <header className="absolute inset-x-0 top-0 z-(--z-header)">
        <div className="flex h-Header-h items-center justify-between px-sms">
          <Link href="/" className="t-h3-sans !font-medium text-white">
            portals
          </Link>
        </div>
      </header>
      <form className="w-full rounded border p-24 backdrop-md bg-white/20" onSubmit={submit}>
        <h1 className="t-h3-sans">sign in or create your account</h1>
        <p className="mt-8 t-p-sm-sans">we’ll send a one-time sign-in link to your work email. new here? the same link finishes your account setup — no invite or pilot application needed.</p>
        <label className="mt-20 block t-p-sm-sans" htmlFor="email">work email</label>
        <input
          className="mt-6 w-full rounded border border-[#AEB9CA] px-12 py-10"
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <CTAButton className="mt-16 px-16 py-10 text-white" disabled={busy} type="submit">
          {busy ? 'sending…' : 'email me a sign-in link'}
        </CTAButton>
        {sent ? <p className="mt-12 t-p-sm-sans">check your inbox for a sign-in link — it works for new and existing accounts.</p> : null}
        {failed ? <p className="mt-12 t-p-sm-sans">we couldn’t send the sign-in link — please try again.</p> : null}
        {search.get('error') ? <p className="mt-12 t-p-sm-sans">that sign-in link is invalid or has expired. request a new link.</p> : null}
      </form>
    </main>
  )
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInPage />
    </Suspense>
  )
}
