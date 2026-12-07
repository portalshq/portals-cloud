import {NextResponse} from 'next/server'
import {createSegmentHttpTransport} from '@portalshq/analytics/adapters/segment'
import {randomUUID} from 'node:crypto'

export const runtime = 'nodejs'

const MAX_BODY_BYTES = 16 * 1024
const browserEvents = new Set([
  'assessment_branch_entered', 'assessment_stage_completed', 'assessment_started', 'assessment_viewed',
  'button_clicked', 'channel_builder_build_requested', 'channel_builder_result_viewed', 'channel_builder_viewed',
  'channel_claim_gate_shown', 'channel_credits_checkout_opened', 'channel_credits_paywall_shown',
  'channel_program_exported', 'channel_sandbox_interaction', 'channel_signup_started', 'cta_clicked',
  'faq_expanded', 'form_opened', 'form_started', 'form_url_params_used', 'interactive_pilot_requested',
  'link_clicked', 'newsletter_subscribed', 'page_leave', 'page_viewed', 'paid_pilot_page_viewed',
  'pilot_application_abandoned', 'pilot_application_stage_completed', 'pilot_application_started',
  'pilot_approved', 'pilot_assisted_review_requested', 'pilot_room_entered', 'pilot_room_opened',
  'pilot_scope_confirmed', 'pilot_scope_viewed', 'pilot_terms_adjustment_requested', 'pilot_terms_viewed',
  'pilot_validation_error', 'qualification_answers_submitted', 'qualification_call_outcome',
  'qualification_call_scheduled', 'qualified_assessment_pilot_arrival', 'scroll_depth',
])

function validBrowserOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return process.env.NODE_ENV !== 'production'
  if (process.env.NODE_ENV !== 'production') {
    try {
      const hostname = new URL(origin).hostname
      if (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === '::1' ||
        hostname.startsWith('10.') ||
        hostname.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
      ) {
        return true
      }
    } catch {
      return false
    }
  }
  const allowed = new Set([
    new URL(request.url).origin,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    ...(process.env.LEADS_ALLOWED_ORIGINS || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  ].filter(Boolean))
  return allowed.has(origin)
}

type TrackBody = {
  event: string
  properties: Record<string, unknown>
}

export async function POST(request: Request) {
  if (request.headers.get('sec-gpc') === '1') return new Response(null, {status: 204})
  if (!validBrowserOrigin(request)) {
    return NextResponse.json({ok: false, error: 'invalid origin'}, {status: 403})
  }
  const writeKey = process.env.SEGMENT_SERVER_WRITE_KEY?.trim()
  if (!writeKey) {
    return NextResponse.json(
      {ok: false, error: 'analytics is not configured'},
      {status: 503},
    )
  }
  const declaredLength = Number(request.headers.get('content-length') || 0)
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ok: false, error: 'request is too large'}, {status: 413})
  }
  let body: TrackBody
  try {
    const reader = request.body?.getReader()
    if (!reader) throw new Error('missing body')
    const bytes = new Uint8Array(MAX_BODY_BYTES)
    let length = 0
    try {
      for (;;) {
        const {done, value} = await reader.read()
        if (done) break
        if (length + value.length > bytes.length) {
          await reader.cancel()
          return NextResponse.json({ok: false, error: 'request is too large'}, {status: 413})
        }
        bytes.set(value, length)
        length += value.length
      }
    } finally {
      reader.releaseLock()
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length))) as TrackBody
    if (!browserEvents.has(parsed.event)) {
      throw new Error('invalid event')
    }
    if (typeof parsed.properties !== 'object' || parsed.properties === null || Array.isArray(parsed.properties)) {
      throw new Error('invalid properties')
    }
    body = parsed
  } catch {
    return NextResponse.json({ok: false, error: 'invalid request body'}, {status: 400})
  }
  const {anonymous_id: anonymousId, ...input} = body.properties
  if (typeof anonymousId !== 'string' || !/^(?:[a-f0-9-]{36}|anon:[a-z0-9-]{1,64})$/i.test(anonymousId)) {
    return NextResponse.json({ok: false, error: 'invalid anonymous identity'}, {status: 400})
  }
  const properties = Object.fromEntries(Object.entries(input).filter(([key, value]) =>
    /^[a-z][a-z0-9_]{0,63}$/.test(key) &&
    !/^(?:user_id|person_id|distinct_id|email|company_domain|ip|token|authorization)$/.test(key) &&
    (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) ||
      (typeof value === 'string' && value.length <= 256 && !/[@?#]/.test(value))),
  ))
  try {
    await createSegmentHttpTransport({writeKey, timeoutMs: 2_000}).track({
      messageId: randomUUID(), event: body.event, timestamp: new Date().toISOString(), anonymousId,
      properties: {...properties, portals_provenance: 'client'},
    })
  } catch (error) {
    console.warn('[analytics] browser delivery failed', {type: error instanceof Error ? error.name : typeof error})
    return NextResponse.json(
      {ok: false, error: 'analytics upstream failed'},
      {status: 502},
    )
  }
  return NextResponse.json({ok: true})
}
