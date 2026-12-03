'use client'

import { CTAButton } from '@/components/CTAButton'
import { useState } from 'react'

/**
 * Shared magic-link form for /auth/sign-in and the ungated /account landing.
 * Sign-in and sign-up are congruent: the same emailed link verifies the
 * address and either resumes an existing account or finishes self-serve
 * provisioning.
 */
export function MagicLinkForm({
  next = '/account',
  initialEmail = '',
  linkError = false,
  heading = 'sign in or create your account',
}: {
  next?: string
  initialEmail?: string
  linkError?: boolean
  heading?: string
}) {
  const [email, setEmail] = useState(initialEmail)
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
        body: JSON.stringify({ email, next }),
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
    <form className="w-full rounded border p-24 backdrop-md bg-white/20" onSubmit={submit}>
      <h1 className="t-h3-sans">{heading}</h1>
      <p className="mt-10 t-p-sm-sans">we’ll send a one-time sign-in link to your work email. </p>
      <label className="mt-20 block t-p-sm-sans" htmlFor="email">email</label>
      <input
        aria-label="email"
        className="mt-6 w-full rounded border border-[#AEB9CA] px-12 py-10"
        id="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <div className="flex">
      <CTAButton className="mt-16 px-16 py-10 text-white" disabled={busy} type="submit">
        {busy ? 'sending…' : 'send the sign-in link'}
      </CTAButton>
      </div>
      {sent ? <p className="mt-12 t-p-sm-sans">check your inbox for a sign-in link.</p> : null}
      {failed ? <p className="mt-12 t-p-sm-sans">we couldn’t send the sign-in link. please try again.</p> : null}
      {linkError ? <p className="mt-12 t-p-sm-sans">that sign-in link is invalid or has expired. request a new link.</p> : null}
    </form>
  )
}
