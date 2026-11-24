'use client'

import { useState } from 'react'
import { CTAButton } from '@/components/CTAButton'
import { trackEvent } from '@/lib/leads/analytics-client'

type InteractiveNewsletterInlineProps = {
  placement?: string
}

export function InteractiveNewsletterInline({
  placement = 'journal-interactive',
}: InteractiveNewsletterInlineProps) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'confirmed' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.')
      setStatus('error')
      return
    }

    setStatus('submitting')
    setErrorMessage('')

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          product: 'interactive',
          topic: 'interactive-entertainment',
          placement,
          cta: 'Subscribe for Updates',
          landing_page: typeof window !== 'undefined' ? window.location.pathname : '/journal/interactive',
          signup_ts: new Date().toISOString(),
        }),
      })
      const result = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'Please try again — we could not complete your subscription.')
      }

      void trackEvent('newsletter_subscribed', {
        form_name: 'interactive_journal',
        placement,
        interest: 'interactive',
      })
      setStatus('confirmed')
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Please try again — we could not complete your subscription.',
      )
      setStatus('error')
    }
  }

  if (status === 'confirmed') {
    return (
      <div role="status" className="interactive-stage space-y-12 p-24 text-white">
        <p className="t-m2 text-[var(--interactive-coral-hover)]">Subscribed</p>
        <p className="t-h3-sans text-white">You are on the list.</p>
        <p className="t-p-sm-sans text-white">
          Watch your inbox for upcoming issues on interactive formats, production practice, and audience participation.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="interactive-stage space-y-16 p-24 text-white">
      <div className="space-y-6">
        <p className="t-m2 text-white/80">Massive Reality · Interactive Dispatch</p>
        <h3 className="t-h3-sans text-white">Subscribe for new essays and pilot notes.</h3>
      </div>

      <div className="flex flex-col gap-12 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-6">
          <label htmlFor="journal-newsletter-email" className="block t-p-sm-sans text-white">
            Email address
          </label>
          <input
            id="journal-newsletter-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@studio.com"
            className="h-48 w-full rounded border border-white/25 bg-[var(--interactive-navy)] px-16 t-p-sm-sans text-white placeholder:text-white/50 outline-none focus:border-[var(--interactive-coral)] interactive-focus"
          />
        </div>
        <CTAButton
          type="submit"
          appearance="interactive"
          disabled={status === 'submitting'}
          analyticsLabel="Subscribe to Interactive Journal"
          analyticsIntent="newsletter_subscribe"
        >
          {status === 'submitting' ? 'Subscribing...' : 'Subscribe'}
        </CTAButton>
      </div>

      {status === 'error' && errorMessage ? (
        <p role="alert" className="t-p-sm-sans text-[#F58C70]">
          {errorMessage}
        </p>
      ) : null}
    </form>
  )
}
