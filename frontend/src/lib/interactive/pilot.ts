import { z } from 'zod'
import type { LeadAttribution, LeadRequest } from '@/lib/leads/contracts'
import { DISCLOSURE_VERSION } from '@/lib/leads/contracts'

export const INTERACTIVE_PILOT_FORMAT_IDS = [
  'interactive-stories',
  'live-shows',
  'brand-experiences',
] as const

export type InteractivePilotFormatId = (typeof INTERACTIVE_PILOT_FORMAT_IDS)[number]

export const INTERACTIVE_PILOT_WINDOWS = [
  'within-30-days',
  'within-60-days',
  'this-quarter',
  'exploring',
] as const

export type InteractivePilotWindow = (typeof INTERACTIVE_PILOT_WINDOWS)[number]

export const INTERACTIVE_PILOT_OFFER = {
  eyebrow: 'Launch offer',
  name: 'Interactive Pilot',
  tagline: 'Turn one creative concept into a real audience-participation experience.',
  priceAmountUsd: 1500,
  priceDisplay: '$1,500',
  billingCadence: 'one-time · upfront',
  deliverables: [
    'One interactive experience using an existing Portals format',
    'One guided setup and creative briefing',
    'Up to two predefined audience decision moments',
    'One rehearsal and one live session',
    'Client-supplied or pre-approved production assets',
    'A simple post-event engagement report',
    'Defined email support during the pilot',
  ],
  exclusions: [
    'Custom platform engineering or bespoke runtime development',
    'Unrestricted production revisions beyond the agreed briefing',
    'Novel untested interaction mechanics outside the supported template',
    'Paid audience acquisition or media buying',
    'Untested large-scale concurrency guarantees prior to load verification',
  ],
  commercialTermsNote:
    'No annual contract. No required Portals Production subscription. Episode duration, audience capacity, delivery schedule, and rights terms are confirmed in writing before session launch.',
  expansionPath: [
    {
      name: 'Interactive Pilot',
      price: '$1,500 once',
      motion: 'Self-serve scope request, guided delivery on one supported format',
    },
    {
      name: 'Recurring Channel Program',
      price: 'Scoped after pilot',
      motion: 'Ongoing multi-episode schedule for teams validating repeat audience demand',
    },
    {
      name: 'Custom Production / Enterprise',
      price: 'Scoped agreement',
      motion: 'Custom mechanics, dedicated capacity, and deeper production infrastructure integration',
    },
  ],
} as const

function normalizeOptionalBlank(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

export const interactivePilotRequestSchema = z.object({
  projectName: z
    .string()
    .trim()
    .min(2, 'Please enter a project or show name (at least 2 characters).')
    .max(120, 'Project name must be 120 characters or fewer.'),
  formatId: z.enum(INTERACTIVE_PILOT_FORMAT_IDS, {
    error: 'Please select an interactive format.',
  }),
  contactName: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(120, 'Name must be 120 characters or fewer.'),
  workEmail: z
    .string()
    .trim()
    .email('Please enter a valid work email address.')
    .max(254, 'Email address is too long.'),
  company: z
    .string()
    .trim()
    .min(2, 'Please enter your studio, agency, brand, or channel name.')
    .max(160, 'Organization name must be 160 characters or fewer.'),
  website: z.preprocess(
    normalizeOptionalBlank,
    z.string().max(300, 'Website URL must be 300 characters or fewer.').optional(),
  ),
  targetWindow: z.enum(INTERACTIVE_PILOT_WINDOWS, {
    error: 'Please choose a target launch window.',
  }),
  conceptSummary: z
    .string()
    .trim()
    .min(20, 'Please share at least a short paragraph describing your concept and audience (20+ characters).')
    .max(1800, 'Concept summary must be 1,800 characters or fewer.'),
  scopeAccepted: z.literal(true, {
    error: 'Please confirm you have reviewed the fixed $1,500 pilot scope and exclusions.',
  }),
  marketingConsent: z.boolean().default(false),
})

export type InteractivePilotRequestInput = z.input<typeof interactivePilotRequestSchema>
export type ValidatedInteractivePilotRequest = z.infer<typeof interactivePilotRequestSchema>

export type InteractivePilotValidationResult =
  | { readonly ok: true; readonly data: ValidatedInteractivePilotRequest }
  | { readonly ok: false; readonly fieldErrors: Partial<Record<keyof InteractivePilotRequestInput, string>> }

export function validateInteractivePilotRequest(
  rawInput: unknown,
): InteractivePilotValidationResult {
  const parsed = interactivePilotRequestSchema.safeParse(rawInput)
  if (parsed.success) {
    return { ok: true, data: parsed.data }
  }

  const fieldErrors: Partial<Record<keyof InteractivePilotRequestInput, string>> = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof InteractivePilotRequestInput | undefined
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message
    }
  }

  return { ok: false, fieldErrors }
}

const FORMAT_LABELS: Record<InteractivePilotFormatId, string> = {
  'interactive-stories': 'Interactive Story Episode (supported pilot template)',
  'live-shows': 'Live Participatory Show (concept / scoped)',
  'brand-experiences': 'Interactive Brand Experience (concept / scoped)',
}

const WINDOW_LABELS: Record<InteractivePilotWindow, string> = {
  'within-30-days': 'Within 30 days',
  'within-60-days': 'Within 60 days',
  'this-quarter': 'This quarter',
  exploring: 'Exploring timeline',
}

export function formatLabelForPilotFormat(formatId: InteractivePilotFormatId): string {
  return FORMAT_LABELS[formatId]
}

export function windowLabelForPilotWindow(targetWindow: InteractivePilotWindow): string {
  return WINDOW_LABELS[targetWindow]
}

export function buildInteractivePilotLeadPayload(
  request: ValidatedInteractivePilotRequest,
  options: {
    readonly idempotencyKey: string
    readonly attribution: LeadAttribution
    readonly analyticsConsentAccepted: boolean
    readonly companyFax?: string
  },
): LeadRequest {
  if (options.idempotencyKey.trim().length < 8) {
    throw new Error('Interactive pilot submission requires an idempotency key of at least 8 characters.')
  }

  const briefLines = [
    `Offer: Interactive Pilot (${INTERACTIVE_PILOT_OFFER.priceDisplay}, ${INTERACTIVE_PILOT_OFFER.billingCadence})`,
    `Project: ${request.projectName}`,
    `Format: ${FORMAT_LABELS[request.formatId]}`,
    `Target window: ${WINDOW_LABELS[request.targetWindow]}`,
    `Fixed scope reviewed: Yes`,
    `Concept: ${request.conceptSummary}`,
  ]

  return {
    submissionType: 'contact',
    idempotencyKey: options.idempotencyKey,
    formVersion: 'interactive-pilot.v1',
    provider: 'browser',
    identity: {
      email: request.workEmail,
      name: request.contactName,
      company: request.company,
      role: 'interactive-pilot-requester',
      website: request.website ?? '',
    },
    attribution: {
      ...options.attribution,
      sourcePage: options.attribution.sourcePage || '/interactive/pilot',
      ctaLabel: 'Start Interactive Pilot ($1,500)',
      intent: 'interactive',
      useCase: request.formatId,
    },
    consent: {
      disclosureVersion: DISCLOSURE_VERSION,
      marketing: request.marketingConsent,
      analytics: options.analyticsConsentAccepted,
    },
    companyFax: options.companyFax ?? '',
    whatBroughtYouHereOther: '',
    answers: {
      interest: 'interactive',
      question: briefLines.join('\n').slice(0, 2000),
    },
  }
}
