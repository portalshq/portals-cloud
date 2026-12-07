import {diagnosticAnalyticsProperties} from './assessment-diagnostic'
import {assessmentScore} from './scoring'
import type {StoredSubmission} from './store'
import {createSegmentHttpTransport} from '@portalshq/analytics/adapters/segment'

type Event = {event: string; properties: Record<string, unknown>}

export async function trackSubmissionEvents(
  submission: StoredSubmission,
): Promise<void> {
  if (!submission.request.consent.analytics) return
  const writeKey = process.env.SEGMENT_SERVER_WRITE_KEY?.trim()
  if (!writeKey) return
  const startAt = Date.parse(process.env.ANALYTICS_START_AT ?? '')
  if (!process.env.ANALYTICS_START_AT?.endsWith('Z') || !Number.isFinite(startAt)) {
    throw new Error('ANALYTICS_START_AT must be a UTC ISO-8601 timestamp for lead analytics.')
  }
  const occurredAt = submission.createdAt
  if (occurredAt.getTime() < startAt) return
  const anonAnalyticsId = submission.request.anonAnalyticsId
  const common: Record<string, unknown> = {
    ...diagnosticAnalyticsProperties(submission.request.answers, submission.scores?.diagnostic),
    intent: submission.request.attribution.intent,
    source_page: submission.request.attribution.sourcePage.split(/[?#]/, 1)[0],
    cta_label: submission.request.attribution.ctaLabel,
    use_case: submission.request.attribution.useCase,
    qualification_score: submission.scores
      ? assessmentScore(submission.scores)
      : undefined,
    qualification_tier: submission.tier,
    qualification_outcome: submission.response.qualificationOutcome,
    workflow_risk_score: submission.scores?.workflowRiskScore,
    utm_source: submission.request.attribution.utmSource,
    utm_campaign: submission.request.attribution.utmCampaign,
    score_version: submission.scores?.diagnostic?.version || submission.scores?.version,
  }
  // Add OS information if available
  if (submission.request.attribution.os) {
    common.$os = submission.request.attribution.os
  }
  const events: Event[] = []
  if (submission.request.submissionType === 'commercial_event') {
    events.push({
      event: submission.request.answers.event,
      properties: {
        ...common,
        revenue_amount: submission.request.answers.revenueAmount,
        currency: submission.request.answers.currency,
      },
    })
  } else {
    events.push({event: 'form_submitted', properties: common})
  }
  if (
    ['guide_download', 'security_download', 'pilot_brief_download'].includes(
      submission.request.submissionType,
    )
  ) {
    events.push({event: 'guide_downloaded', properties: common})
  }
  if (submission.request.submissionType === 'assessment') {
    events.push({event: 'assessment_completed', properties: common})
    events.push({event: 'assessment_submitted', properties: common})
    if (submission.tier) events.push({event: `assessment_result_${submission.tier === 'medium' ? 'mid' : submission.tier}`, properties: common})
  }
  if (submission.request.submissionType === 'commercial_readiness') {
    events.push({event: 'commercial_clarification_completed', properties: common})
  }
  if (submission.scores) {
    events.push({event: 'qualification_assigned', properties: common})
  }
  if (submission.request.submissionType === 'pilot_request') {
    events.push({event: 'pilot_requested', properties: common})
    events.push({event: 'pilot_application_submitted', properties: common})
  }
  if (submission.response.nextAction === 'calendar') {
    events.push({event: 'calendar_shown', properties: common})
  }
  const transport = createSegmentHttpTransport({writeKey, timeoutMs: 2_000})
  for (const {event, properties} of events) {
    await transport.track({
      messageId: `portals:lead:${submission.id}:${event}`,
      timestamp: occurredAt.toISOString(),
      event,
      userId: submission.profile.analyticsPersonId,
      anonymousId: anonAnalyticsId || undefined,
      properties,
    })
  }
}
