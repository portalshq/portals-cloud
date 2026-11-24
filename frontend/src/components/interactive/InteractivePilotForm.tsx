'use client'

import { useMemo, useRef, useState } from 'react'
import { CTAButton } from '@/components/CTAButton'
import { analyticsConsent, buildAttribution, trackEvent } from '@/lib/leads/analytics-client'
import { newSubmissionId, submitLead } from '@/lib/leads/client'
import {
  INTERACTIVE_PILOT_FORMAT_IDS,
  INTERACTIVE_PILOT_OFFER,
  INTERACTIVE_PILOT_WINDOWS,
  buildInteractivePilotLeadPayload,
  formatLabelForPilotFormat,
  validateInteractivePilotRequest,
  windowLabelForPilotWindow,
  type InteractivePilotFormatId,
  type InteractivePilotRequestInput,
  type InteractivePilotWindow,
} from '@/lib/interactive/pilot'

type InteractivePilotFormProps = {
  initialFormat?: InteractivePilotFormatId
}

export function InteractivePilotForm({
  initialFormat = 'interactive-stories',
}: InteractivePilotFormProps) {
  const idempotencyKey = useMemo(() => newSubmissionId('interactive-pilot'), [])
  const [projectName, setProjectName] = useState('')
  const [formatId, setFormatId] = useState<InteractivePilotFormatId>(initialFormat)
  const [contactName, setContactName] = useState('')
  const [workEmail, setWorkEmail] = useState('')
  const [company, setCompany] = useState('')
  const [website, setWebsite] = useState('')
  const [targetWindow, setTargetWindow] = useState<InteractivePilotWindow>('within-30-days')
  const [conceptSummary, setConceptSummary] = useState('')
  const [scopeAccepted, setScopeAccepted] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [companyFax, setCompanyFax] = useState('')

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [confirmationMessage, setConfirmationMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof InteractivePilotRequestInput, string>>
  >({})

  const startedRef = useRef(false)
  function markStarted() {
    if (startedRef.current) return
    startedRef.current = true
    void trackEvent('form_started', {
      form_name: 'interactive_pilot',
      interest: 'interactive',
    })
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return

    setSubmitError('')
    const validation = validateInteractivePilotRequest({
      projectName,
      formatId,
      contactName,
      workEmail,
      company,
      website,
      targetWindow,
      conceptSummary,
      scopeAccepted,
      marketingConsent,
    })

    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      return
    }

    setFieldErrors({})
    setStatus('submitting')

    try {
      const payload = buildInteractivePilotLeadPayload(validation.data, {
        idempotencyKey,
        attribution: buildAttribution({
          sourcePage: '/interactive/pilot',
          ctaLabel: 'Request Interactive Pilot ($1,500)',
          intent: 'interactive',
          useCase: validation.data.formatId,
        }),
        analyticsConsentAccepted: analyticsConsent() === 'accepted',
        companyFax,
      })

      const result = await submitLead(payload)
      void trackEvent('interactive_pilot_requested', {
        format: validation.data.formatId,
        target_window: validation.data.targetWindow,
        interest: 'interactive',
      })
      setConfirmationMessage(
        result.message ||
          'Your Interactive Pilot brief has been received. Portals will reply directly to confirm format fit, session dates, and checkout details.',
      )
      setStatus('success')
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Please try again — we could not submit your pilot request.',
      )
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div
        role="status"
        className="interactive-stage space-y-20 p-28 text-white"
      >
        <p className="flex items-center gap-x-8 t-m2 text-white">
          <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
          <span>Pilot request received</span>
        </p>
        <h3 className="t-h3-sans text-white">We have your pilot brief for {projectName}.</h3>
        <p className="t-p-lg-serif text-white">{confirmationMessage}</p>
        <p className="t-p-sm-sans text-white/80">
          Next step: we confirm your selected format ({formatLabelForPilotFormat(formatId)}), verify schedule and asset requirements, and send the hosted $1,500 pilot checkout link and service agreement.
        </p>
        <div className="flex flex-wrap items-center gap-16 pt-8">
          <CTAButton href="/interactive/channels/bears" appearance="interactive">
            Inspect Bears prototype
          </CTAButton>
          <CTAButton href="/interactive" appearance="plain">
            Back to Portals Interactive
          </CTAButton>
        </div>
      </div>
    )
  }

  const inputBaseClass =
    'w-full rounded border border-white/25 bg-[var(--interactive-navy)] px-16 py-12 t-p-sm-sans text-white placeholder:text-white/50 outline-none transition-colors focus:border-[var(--interactive-coral)] interactive-focus'

  return (
    <form
      noValidate
      onFocus={markStarted}
      onSubmit={onSubmit}
      className="interactive-stage space-y-24 p-24 md:p-32 text-white"
    >
      <div className="space-y-8 border-b border-white/15 pb-20">
        <p className="t-m2 text-white/80">Fixed-scope pilot intake</p>
        <h3 className="t-h3-sans text-white">
          Reserve your {INTERACTIVE_PILOT_OFFER.priceDisplay} Interactive Pilot
        </h3>
        <p className="t-p-sm-sans text-white/80">
          Share your concept and preferred window. We confirm scope and asset readiness, then send your hosted checkout link and kickoff briefing schedule.
        </p>
      </div>

      {/* Honeypot field for abuse prevention */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="pilot-company-fax">Company fax</label>
        <input
          id="pilot-company-fax"
          name="companyFax"
          tabIndex={-1}
          autoComplete="off"
          value={companyFax}
          onChange={(event) => setCompanyFax(event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-20 md:grid-cols-2">
        <div className="space-y-8">
          <label htmlFor="pilot-project-name" className="block t-p-sm-sans text-white">
            Project or show name *
          </label>
          <input
            id="pilot-project-name"
            name="projectName"
            type="text"
            required
            value={projectName}
            onChange={(event) => setProjectName(event.target.value)}
            placeholder="e.g. Night Shift Episode 01"
            aria-invalid={Boolean(fieldErrors.projectName)}
            aria-describedby={fieldErrors.projectName ? 'pilot-project-name-error' : undefined}
            className={inputBaseClass}
          />
          {fieldErrors.projectName ? (
            <p id="pilot-project-name-error" role="alert" className="t-p-sm-sans text-[#F58C70]">
              {fieldErrors.projectName}
            </p>
          ) : null}
        </div>

        <div className="space-y-8">
          <label htmlFor="pilot-format" className="block t-p-sm-sans text-white">
            Interactive format *
          </label>
          <select
            id="pilot-format"
            name="formatId"
            required
            value={formatId}
            onChange={(event) => setFormatId(event.target.value as InteractivePilotFormatId)}
            aria-invalid={Boolean(fieldErrors.formatId)}
            className={inputBaseClass}
          >
            {INTERACTIVE_PILOT_FORMAT_IDS.map((id) => (
              <option key={id} value={id} className="bg-[#010528] text-white">
                {formatLabelForPilotFormat(id)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-8">
          <label htmlFor="pilot-contact-name" className="block t-p-sm-sans text-white">
            Your name *
          </label>
          <input
            id="pilot-contact-name"
            name="contactName"
            type="text"
            required
            autoComplete="name"
            value={contactName}
            onChange={(event) => setContactName(event.target.value)}
            placeholder="Alex Rivera"
            aria-invalid={Boolean(fieldErrors.contactName)}
            aria-describedby={fieldErrors.contactName ? 'pilot-contact-name-error' : undefined}
            className={inputBaseClass}
          />
          {fieldErrors.contactName ? (
            <p id="pilot-contact-name-error" role="alert" className="t-p-sm-sans text-[#F58C70]">
              {fieldErrors.contactName}
            </p>
          ) : null}
        </div>

        <div className="space-y-8">
          <label htmlFor="pilot-work-email" className="block t-p-sm-sans text-white">
            Work email *
          </label>
          <input
            id="pilot-work-email"
            name="workEmail"
            type="email"
            required
            autoComplete="email"
            value={workEmail}
            onChange={(event) => setWorkEmail(event.target.value)}
            placeholder="alex@studio.com"
            aria-invalid={Boolean(fieldErrors.workEmail)}
            aria-describedby={fieldErrors.workEmail ? 'pilot-work-email-error' : undefined}
            className={inputBaseClass}
          />
          {fieldErrors.workEmail ? (
            <p id="pilot-work-email-error" role="alert" className="t-p-sm-sans text-[#F58C70]">
              {fieldErrors.workEmail}
            </p>
          ) : null}
        </div>

        <div className="space-y-8">
          <label htmlFor="pilot-company" className="block t-p-sm-sans text-white">
            Studio, agency, brand, or channel *
          </label>
          <input
            id="pilot-company"
            name="company"
            type="text"
            required
            autoComplete="organization"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            placeholder="Northstar Creative Studio"
            aria-invalid={Boolean(fieldErrors.company)}
            aria-describedby={fieldErrors.company ? 'pilot-company-error' : undefined}
            className={inputBaseClass}
          />
          {fieldErrors.company ? (
            <p id="pilot-company-error" role="alert" className="t-p-sm-sans text-[#F58C70]">
              {fieldErrors.company}
            </p>
          ) : null}
        </div>

        <div className="space-y-8">
          <label htmlFor="pilot-target-window" className="block t-p-sm-sans text-white">
            Desired launch window *
          </label>
          <select
            id="pilot-target-window"
            name="targetWindow"
            required
            value={targetWindow}
            onChange={(event) => setTargetWindow(event.target.value as InteractivePilotWindow)}
            className={inputBaseClass}
          >
            {INTERACTIVE_PILOT_WINDOWS.map((windowValue) => (
              <option key={windowValue} value={windowValue} className="bg-[#010528] text-white">
                {windowLabelForPilotWindow(windowValue)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-8">
        <label htmlFor="pilot-website" className="block t-p-sm-sans text-white">
          Website or portfolio URL (optional)
        </label>
        <input
          id="pilot-website"
          name="website"
          type="url"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          placeholder="https://studio.com"
          className={inputBaseClass}
        />
      </div>

      <div className="space-y-8">
        <label htmlFor="pilot-concept-summary" className="block t-p-sm-sans text-white">
          Concept & audience decisions *
        </label>
        <textarea
          id="pilot-concept-summary"
          name="conceptSummary"
          rows={5}
          required
          value={conceptSummary}
          onChange={(event) => setConceptSummary(event.target.value)}
          placeholder="Describe your story, show, or brand experience, the audience you plan to invite, and the 1–2 decisions you want viewers to influence."
          aria-invalid={Boolean(fieldErrors.conceptSummary)}
          aria-describedby={fieldErrors.conceptSummary ? 'pilot-concept-summary-error' : undefined}
          className={inputBaseClass}
        />
        {fieldErrors.conceptSummary ? (
          <p id="pilot-concept-summary-error" role="alert" className="t-p-sm-sans text-[#F58C70]">
            {fieldErrors.conceptSummary}
          </p>
        ) : null}
      </div>

      <div className="space-y-12 border-t border-white/15 pt-20">
        <label className="flex items-start gap-12 cursor-pointer">
          <input
            type="checkbox"
            checked={scopeAccepted}
            onChange={(event) => setScopeAccepted(event.target.checked)}
            className="mt-4 size-18 shrink-0 accent-[var(--interactive-coral)] interactive-focus"
          />
          <span className="t-p-sm-sans text-white">
            I have reviewed the fixed {INTERACTIVE_PILOT_OFFER.priceDisplay} Interactive Pilot scope and exclusions (one supported format, up to two decision moments, one rehearsal, one live session, no custom platform engineering). *
          </span>
        </label>
        {fieldErrors.scopeAccepted ? (
          <p role="alert" className="t-p-sm-sans text-[#F58C70]">
            {fieldErrors.scopeAccepted}
          </p>
        ) : null}

        <label className="flex items-start gap-12 cursor-pointer">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(event) => setMarketingConsent(event.target.checked)}
            className="mt-4 size-18 shrink-0 accent-[var(--interactive-coral)] interactive-focus"
          />
          <span className="t-p-sm-sans text-white/80">
            Send occasional updates from the Portals Interactive Journal (optional).
          </span>
        </label>
      </div>

      {submitError ? (
        <p role="alert" className="rounded border border-[#F06C49] bg-[#F06C49]/15 p-14 t-p-sm-sans text-white">
          {submitError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-16 pt-8">
        <CTAButton
          type="submit"
          appearance="interactive"
          disabled={status === 'submitting'}
          analyticsLabel="Submit Interactive Pilot Request"
          analyticsIntent="interactive_pilot_submit"
        >
          {status === 'submitting'
            ? 'Submitting brief...'
            : `Continue to Interactive Pilot (${INTERACTIVE_PILOT_OFFER.priceDisplay})`}
        </CTAButton>
        <p className="t-p-sm-sans text-white/80">
          No card charged until scope and dates are confirmed.
        </p>
      </div>
    </form>
  )
}
