import { describe, expect, it } from 'vitest'
import {
  INTERACTIVE_PILOT_OFFER,
  buildInteractivePilotLeadPayload,
  formatLabelForPilotFormat,
  validateInteractivePilotRequest,
  windowLabelForPilotWindow,
} from './pilot'

const validInput = {
  projectName: 'Midnight Express Episode 01',
  formatId: 'interactive-stories' as const,
  contactName: 'Jordan Vance',
  workEmail: 'jordan@northstar.studio',
  company: 'Northstar Studio',
  website: '   ',
  targetWindow: 'within-30-days' as const,
  conceptSummary:
    'A 20-minute live animated noir mystery where viewers decide which passenger the detective questions next.',
  scopeAccepted: true as const,
  marketingConsent: true,
}

describe('Interactive Pilot commercial model and boundary validation', () => {
  it('exposes the fixed $1,500 one-time pilot offer with explicit deliverables and exclusions', () => {
    expect(INTERACTIVE_PILOT_OFFER.priceAmountUsd).toBe(1500)
    expect(INTERACTIVE_PILOT_OFFER.priceDisplay).toBe('$1,500')
    expect(INTERACTIVE_PILOT_OFFER.deliverables).toHaveLength(7)
    expect(INTERACTIVE_PILOT_OFFER.exclusions).toHaveLength(5)
    expect(INTERACTIVE_PILOT_OFFER.expansionPath).toHaveLength(3)
    expect(formatLabelForPilotFormat('interactive-stories')).toContain('supported pilot template')
    expect(windowLabelForPilotWindow('within-30-days')).toBe('Within 30 days')
  })

  it('validates a complete request and normalizes blank optional website to undefined', () => {
    const result = validateInteractivePilotRequest(validInput)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.website).toBeUndefined()
    expect(result.data.projectName).toBe('Midnight Express Episode 01')

    const withWebsite = validateInteractivePilotRequest({
      ...validInput,
      website: ' https://northstar.studio ',
    })
    expect(withWebsite.ok).toBe(true)
    if (!withWebsite.ok) return
    expect(withWebsite.data.website).toBe('https://northstar.studio')
  })

  it('returns clear field-level validation errors at the boundary when invalid', () => {
    const result = validateInteractivePilotRequest({
      projectName: 'A',
      formatId: 'unknown',
      contactName: '',
      workEmail: 'not-an-email',
      company: '',
      website: 123,
      targetWindow: 'invalid',
      conceptSummary: 'Too short',
      scopeAccepted: false,
    })

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.fieldErrors.projectName).toBeDefined()
    expect(result.fieldErrors.formatId).toBeDefined()
    expect(result.fieldErrors.contactName).toBeDefined()
    expect(result.fieldErrors.workEmail).toBeDefined()
    expect(result.fieldErrors.company).toBeDefined()
    expect(result.fieldErrors.targetWindow).toBeDefined()
    expect(result.fieldErrors.conceptSummary).toBeDefined()
    expect(result.fieldErrors.scopeAccepted).toBeDefined()
  })

  it('builds a segmented interactive lead payload and rejects short idempotency keys', () => {
    const validated = validateInteractivePilotRequest(validInput)
    if (!validated.ok) throw new Error('Expected valid fixture')

    const payload = buildInteractivePilotLeadPayload(validated.data, {
      idempotencyKey: 'interactive-pilot-123456',
      attribution: {
        sourcePage: '',
        ctaLabel: '',
        intent: '',
        useCase: '',
        referrer: '',
        utmSource: 'linkedin',
        utmMedium: 'social',
        utmCampaign: 'interactive-launch',
        utmContent: '',
        utmTerm: '',
        clientIp: '',
        os: 'macOS',
      },
      analyticsConsentAccepted: true,
    })

    expect(payload.submissionType).toBe('contact')
    expect(payload.attribution.sourcePage).toBe('/interactive/pilot')
    expect(payload.attribution.intent).toBe('interactive')
    expect(payload.attribution.useCase).toBe('interactive-stories')
    expect(payload.consent.marketing).toBe(true)
    expect(payload.consent.analytics).toBe(true)
    expect(payload.whatBroughtYouHereOther).toBe('')
    if (payload.submissionType === 'contact') {
      expect(payload.answers.interest).toBe('interactive')
      expect(payload.answers.question).toContain('$1,500')
      expect(payload.answers.question).toContain('Midnight Express Episode 01')
    }

    expect(() =>
      buildInteractivePilotLeadPayload(validated.data, {
        idempotencyKey: 'short',
        attribution: payload.attribution,
        analyticsConsentAccepted: false,
      }),
    ).toThrow(/idempotency key/)
  })
})
