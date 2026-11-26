import {ASSESSMENT_VERSION, activeAssessmentAnswers, assessmentQuestions} from '@/lib/leads/assessment-definition'
import {diagnosticResult, pilotAssessmentPrefill} from '@/lib/leads/assessment-diagnostic'
import {inheritPilotAssessment} from '@/lib/leads/pilot-inheritance'
import { after, NextResponse } from 'next/server'
import {
  validatedLeadRequestSchema as leadRequestSchema,
  assessmentAnswersSchema,
  pilotRequestAnswersSchema,
  pilotRequiredAnswerFields,
  profileResetSchema,
  type LeadIdentity,
  type LeadRequest,
  type LeadResponse,
  type PilotAnswers,
} from '@/lib/leads/contracts'
import { hashValue, verifySignature } from '@/lib/leads/crypto'
import { APP_SESSION_COOKIE, currentApplicationUser, ensurePilotCustomerAccount, issueMagicLink, pilotMembershipRole } from '@/lib/leads/application-auth'
import { leadDownloadUrl } from '@/lib/leads/downloads'
import {
  normalizeEmail,
  validateIdentityForCapture,
  validatePilotRoleEmailDomains,
} from '@/lib/leads/identity'
import { extractClientIp, sanitizeIp } from '@/lib/leads/ip-utils'
import {
  applyTransition,
  buildCommercialSnapshot,
  buildSecurityDecisions,
  buildSuccessCriteria,
  classifyPilot,
  computeUnresolved,
} from '@/lib/leads/pilot'
import { processLeadOutbox } from '@/lib/leads/processor'
import { pilotRoomPath, pilotRoomPathForPilot } from '@/lib/leads/account-paths'
import { enqueueExceptionReviewTask } from '@/lib/leads/crm-events'
import {
  changedPilotRoomFields,
  notifyPilotRoomEvent,
  pilotRoomSectionsForChanges,
} from '@/lib/leads/pilot-room-notifications'
import { commitPilotTermRevision, pilotMutableTermsFromState } from '@/lib/leads/pilot-room-revisions'
import {
  attachSubmissionToPilot,
  consumeRateLimit,
  createPilotRecord,
  enqueuePilotEmail,
  getPilotById,
  getPilotBySubmissionId,
  withPilotSubmissionLock,
  getProfileByEmail,
  getProfileById,
  getProfileByToken,
  latestQualificationAnswers,
  leadPool,
  leadsDryRun,
  persistSubmission,
  PROFILE_COOKIE,
  PROFILE_MAX_AGE_SECONDS,
  setPilotCustomerAccountId,
  updatePilot,
} from '@/lib/leads/store'
import {
  calculateQualification,
  commercialReadinessComplete,
  mergeQualificationAnswers,
  missingReadinessFields,
  qualificationOutcome,
  qualificationReasonCodes,
  qualificationTier,
  recommendedWorkflow,
} from '@/lib/leads/scoring'
import { resolveCurrentPilotOffer } from '@/lib/leads/pilot-offers'
import {getPublishedPackageSpecifications} from '@/lib/package-specifications'

export const runtime = 'nodejs'

const MAX_BODY_BYTES = 64 * 1024

function productionConfigurationError(request: LeadRequest): string | null {
  if (leadsDryRun()) return null
  const required = [
    'LEADS_DATABASE_URL',
    'LEADS_HASH_KEY',
    'LEADS_ENCRYPTION_KEY',
  ]
  if (request.provider !== 'apollo') {
    required.push('APOLLO_API_KEY')
  }
  if (request.submissionType !== 'commercial_event') {
    required.push('RESEND_API_KEY', 'LEADS_EMAIL_FROM')
  }
  if (
    ['assessment', 'pilot_request', 'pilot_brief_download', 'commercial_readiness', 'workflow_review', 'contact', 'security_download'].includes(
      request.submissionType,
    )
  ) {
    required.push('LEADS_NOTIFICATION_EMAIL')
  }
  if (request.consent.analytics) {
    required.push('MIXPANEL_PROJECT_TOKEN')
  }
  const missing = required.filter((name) => !process.env[name])
  return missing.length ? `Lead operations are missing: ${missing.join(', ')}` : null
}

function requestIp(request: Request): string {
  const ip = sanitizeIp(extractClientIp(request))
  return ip || 'unknown'
}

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

function routeResponse(
  request: LeadRequest,
  scores?: ReturnType<typeof calculateQualification>,
  qualificationAnswers?: Record<string, unknown>,
): LeadResponse {
  const tier = scores ? qualificationTier(scores, qualificationAnswers || request.answers) : undefined
  const outcome = tier ? qualificationOutcome(tier) : undefined
  const reasonCodes = scores && outcome
    ? qualificationReasonCodes(qualificationAnswers || request.answers, scores, outcome)
    : undefined
  const publicQualification = scores && tier && outcome
    ? {
      qualificationOutcome: outcome,
      reasonCodes,
      missingFields: outcome === 'clarify'
        ? missingReadinessFields(qualificationAnswers || request.answers)
        : [],
      workflowRiskScore: scores.workflowRiskScore,
    }
    : {}
  const workflow = recommendedWorkflow({
    ...(qualificationAnswers || request.answers),
    workflowRisk: request.attribution.useCase,
  })
  const downloadUrl = leadDownloadUrl(request.submissionType)
  if (downloadUrl) {
    return { ok: true, nextAction: 'download', downloadUrl }
  }
  if (request.submissionType === 'pilot_request') {
    const calendarUrl = process.env.PILOT_CALENDAR_URL
    return {
      ok: true,
      nextAction: calendarUrl ? 'calendar' : 'follow_up',
      ...(calendarUrl ? { calendarUrl } : {}),
      downloadUrl: '/api/leads/documents/pilot-packet',
      message: 'Your paid pilot request is recorded for review.',
    }
  }
  if (request.submissionType === 'contact') {
    return { ok: true, nextAction: 'follow_up', message: 'Your request is recorded.' }
  }
  if (request.submissionType === 'assessment' && scores?.diagnostic) {
    const result = diagnosticResult(qualificationAnswers || request.answers, scores.diagnostic)
    return {ok: true, nextAction: tier === 'low' ? 'use_case' : 'pilot_scope', qualificationTier: tier,
      qualificationOutcome: tier === 'low' ? 'education' : tier === 'high' ? 'pilot_candidate' : 'clarify',
      diagnosticResult: result, recommendedWorkflow: workflow, downloadUrl: '/api/leads/documents/assessment-result',
      message: tier === 'low' ? 'Explore the production patterns that may become relevant as your work grows.' : 'Make one live AI production team-operable without replacing the tools your team already uses.'}
  }
  if (
    ['assessment', 'commercial_readiness'].includes(request.submissionType) &&
    scores &&
    scores.fit.normalized >= 50 &&
    scores.pain.normalized >= 40 &&
    commercialReadinessComplete(qualificationAnswers || request.answers)
  ) {
    return {
      ok: true,
      nextAction: 'pilot_scope',
      ...publicQualification,
      qualificationOutcome: 'pilot_candidate',
      reasonCodes: qualificationReasonCodes(
        qualificationAnswers || request.answers,
        scores,
        'pilot_candidate',
      ),
      missingFields: [],
      recommendedWorkflow: workflow,
      message: 'Your workflow, the problem you described, and the practical context you shared support building a customized pilot plan.',
    }
  }
  if (request.submissionType === 'commercial_readiness' && scores) {
    return {
      ok: true,
      nextAction: 'use_case',
      qualificationOutcome: 'education',
      reasonCodes: qualificationReasonCodes(
        qualificationAnswers || request.answers,
        scores,
        'education',
      ),
      missingFields: [],
      workflowRiskScore: scores.workflowRiskScore,
      recommendedWorkflow: workflow,
      message:
        'The added context did not yet establish pilot readiness. Explore the relevant workflow, or build a free customized pilot plan if the assessment missed important context.',
    }
  }
  if (tier === 'high') {
    return {
      ok: true,
      nextAction: 'pilot_scope',
      ...publicQualification,
      recommendedWorkflow: workflow,
      ...(request.submissionType === 'assessment'
        ? { downloadUrl: '/api/leads/documents/assessment-result' }
        : {}),
      message: 'This workflow is a viable candidate for a paid production pilot.',
    }
  }
  if (tier === 'medium' || tier === 'incomplete') {
    if (request.submissionType === 'assessment' || request.submissionType === 'commercial_readiness') {
      return {
        ok: true,
        nextAction: 'use_case',
        ...publicQualification,
        qualificationOutcome: 'education',
        reasonCodes: qualificationReasonCodes(
          qualificationAnswers || request.answers,
          scores!,
          'education',
        ),
        missingFields: [],
        recommendedWorkflow: workflow,
        ...(request.submissionType === 'assessment'
          ? { downloadUrl: '/api/leads/documents/assessment-result' }
          : {}),
        message: 'Your answers point to a concrete workflow to improve. Explore that production pattern to see how Portals can reduce repeat work before deciding on a pilot.',
      }
    }
    return {
      ok: true,
      nextAction: 'commercial_clarification',
      ...publicQualification,
      recommendedWorkflow: workflow,
      message: 'This workflow may be viable; a few practical details will clarify pilot readiness.',
    }
  }
  return {
    ok: true,
    nextAction: 'use_case',
    ...publicQualification,
    recommendedWorkflow: workflow,
    ...(request.submissionType === 'assessment'
      ? { downloadUrl: '/api/leads/documents/assessment-result' }
      : {}),
    message: 'Based on the available information, education is the most useful next step.',
  }
}

async function syncPilotRecord(
  leadRequest: LeadRequest,
  submissionId: string,
  profileId: string,
  response: LeadResponse,
  immediateAccess = false,
): Promise<LeadResponse> {
  if (leadRequest.submissionType !== 'pilot_request') return response
  const existingPilot = await getPilotBySubmissionId(submissionId)
  if (existingPilot?.customerAccountId && existingPilot.proposal) {
    return {...response, nextAction: 'pilot_room', pilotUrl: pilotRoomPathForPilot(existingPilot),
      pilotState: existingPilot.state, pilotRoute: existingPilot.route}
  }
  const answers = leadRequest.answers as PilotAnswers
  const baseClassification = classifyPilot(answers)
  const assessmentOverride = answers.assessmentOrigin === 'assessment_override'
  const classification = assessmentOverride
    ? {
      ...baseClassification,
      route: 'one-call' as const,
      reasons: [
        ...baseClassification.reasons,
        'assessment override requires a qualification decision',
      ],
      exceptions: baseClassification.exceptions.some(
        (item) => item.kind === 'assessment-qualification',
      )
        ? baseClassification.exceptions
        : [
          ...baseClassification.exceptions,
          {
            kind: 'assessment-qualification',
            summary:
              'The assessment did not establish a credible active workflow or sufficient fit and pain.',
            amendment:
              'A founder qualification call must confirm or decline this pilot request.',
          },
        ],
    }
    : baseClassification
  const successCriteria = buildSuccessCriteria(answers)
  const securityDecisions = buildSecurityDecisions(answers)
  const unresolved = computeUnresolved(answers, { route: classification.route })
  const submitterEmail = leadRequest.identity?.email
  const submitterName = leadRequest.identity?.name
  const initialAnswers = Object.fromEntries(
    Object.entries(answers).filter(
      ([key]) => ![
        'economicBuyer', 'economicBuyerEmail',
        'technicalEvaluator', 'technicalEvaluatorEmail',
        'approverName', 'approverRole', 'approverEmail',
        'signerName', 'signerEmail',
      ].includes(key),
    ),
  )
  const pilotAnswers = {
    ...initialAnswers,
    ...(submitterName && !String(answers.productionOwner || '').trim()
      ? { productionOwner: submitterName }
      : {}),
    ...(submitterEmail ? { email: submitterEmail } : {}),
    ...(submitterName ? { name: submitterName } : {}),
    ...(!answers.productionOwnerEmail && submitterEmail && (!answers.productionOwner || answers.productionOwner === submitterName)
      ? { productionOwnerEmail: submitterEmail } : {}),
  }

  if (leadRequest.pilotId) {
    const pilot = await getPilotById(leadRequest.pilotId)
    if (!pilot) return response
    if (pilot.profileId !== profileId) return response
    const transition = applyTransition(pilot.state, 'revise')
    if (!transition.allowed && pilot.state !== 'not_eligible') return response
    // Preserve existing reviewer emails on revision; don't overwrite with empty strings from form
    // (invites are now in-room only, form may send empty values)
    const existingAnswers = pilot.answers as Record<string, unknown>
    const reviewerEmailFields = [
      'economicBuyerEmail', 'technicalEvaluatorEmail', 'approverEmail', 'signerEmail'
    ]
    const nextAnswers = {
      ...existingAnswers,
      ...answers,
      // Restore existing reviewer emails if form sends empty strings
      ...Object.fromEntries(
        reviewerEmailFields
          .filter(field => existingAnswers[field] && !String((answers as Record<string, unknown>)[field] || '').trim())
          .map(field => [field, existingAnswers[field]])
      ),
      ...(submitterEmail ? { email: submitterEmail } : {}),
      ...(submitterName ? { name: submitterName } : {}),
    }
    const packageSpecifications = pilot.proposal ? [] : await getPublishedPackageSpecifications()
    const proposal = pilot.proposal || buildCommercialSnapshot(answers, packageSpecifications, {
      startDate: pilot.resolvedStartDate || undefined,
    })
    const at = new Date().toISOString()
    const roomChanges = changedPilotRoomFields({
      before: pilot,
      after: { answers: nextAnswers, securityDecisions },
      at,
      by: submitterEmail,
    })
    const committed = commitPilotTermRevision({
      pilot,
      nextTerms: pilotMutableTermsFromState({
        resolvedStartDate: pilot.resolvedStartDate,
        proposal,
        successCriteria,
        answers: nextAnswers,
      }),
      actor: submitterEmail,
      extraChanges: roomChanges,
      at,
    })
    const updated = await updatePilot(pilot.id, {
      state: assessmentOverride ? 'exception_review' : 'reviewing',
      action: 'revise',
      route: classification.route,
      answers: nextAnswers,
      exceptions: classification.exceptions,
      unresolved,
      successCriteria,
      securityDecisions,
      proposal,
      version: committed.version,
      draft: committed.draft,
      revisions: committed.revisions,
      historyNote: 'revision submitted',
    })
    if (committed.version > pilot.version) {
      const staleEmails = new Set(updated.reviewers
        .filter(
          (reviewer) =>
            reviewer.status !== 'revoked' &&
            reviewer.status !== 'proposed' &&
            reviewer.versionSeen < committed.version &&
            reviewer.email,
        )
        .map((reviewer) => reviewer.email.trim().toLowerCase()))
      for (const email of staleEmails) {
        try {
          await enqueuePilotEmail(updated.id, 'revised_ready', email, `revision:${updated.version}`)
        } catch (cause) {
          console.error('revised_ready email failed', cause)
        }
      }
      await notifyPilotRoomEvent({
        pilot: updated,
        event: 'terms_changed',
        sections: pilotRoomSectionsForChanges(committed.changes),
        eventKey: `revision:${updated.version}`,
      })
    }
    try {
      await enqueuePilotEmail(updated.id, 'revised')
    } catch (cause) {
      console.error('revised email failed', cause)
    }
    if (assessmentOverride) {
      const eventKey = `exception-review:${updated.id}:${updated.updatedAt}`
      await notifyPilotRoomEvent({
        pilot: updated,
        event: 'exception_review_requested',
        eventKey,
      })
      await enqueueExceptionReviewTask(updated.id, eventKey)
    }
    await attachSubmissionToPilot(submissionId, updated.id)
    return {
      ...response,
      nextAction: 'pilot_room',
      pilotUrl: pilotRoomPathForPilot(updated),
      pilotState: updated.state,
      pilotRoute: updated.route,
      message: 'Your revised pilot plan is back under review in your approval room.',
    }
  }

  const profile = await getProfileById(profileId)
  const packages = await getPublishedPackageSpecifications()
  const offer = await resolveCurrentPilotOffer(leadRequest.offer, leadRequest.identity?.email).catch((cause) => {
    console.error('pilot offer resolution failed', cause)
    return null
  })
  const pilot = existingPilot || await createPilotRecord({
    profileId,
    initialSubmissionId: submissionId,
    answers: pilotAnswers,
    route: classification.route,
    mode: leadRequest.pilotMode || 'standard',
    state: assessmentOverride
      ? 'exception_review'
      : classification.route === 'disqualified'
        ? 'not_eligible'
        : 'reviewing',
    exceptions: classification.exceptions,
    unresolved,
    successCriteria,
    securityDecisions,
    customerAccountId: null,
  })
  const account = await ensurePilotCustomerAccount({
    pilotId: pilot.id,
    profile,
    companyName: leadRequest.identity?.company,
  })
  await setPilotCustomerAccountId(pilot.id, account.customer.id)
  const proposal = buildCommercialSnapshot(pilotAnswers as PilotAnswers, packages, { offer })
  const immutableProposal = offer
    ? {
      ...proposal,
      basePackageSlug: offer.basePackageSlug,
      offerResolvedAt: new Date().toISOString(),
      offerSnapshotHash: hashValue(JSON.stringify(offer)),
    }
    : proposal
  const updatedPilot = await updatePilot(pilot.id, { proposal: immutableProposal })
  // Typing an email is not proof of ownership. Only a signed-in applicant
  // receives immediate access; everyone else uses the existing emailed link.
  const pilotRoomPath = pilotRoomPathForPilot(updatedPilot)
  const pilotAuthToken = immediateAccess ? await issueMagicLink({
    userId: account.user.id,
    purpose: 'sign_in',
    customerAccountId: account.customer.id,
    nextPath: pilotRoomPath,
    maxAgeSeconds: 10 * 60,
  }) : undefined
  await attachSubmissionToPilot(submissionId, pilot.id)
  try {
    await enqueuePilotEmail(pilot.id, 'reviewing', undefined, `revision:${pilot.version}:reviewing`)
  } catch (cause) {
    console.error('pilot email failed', cause)
  }
  if (assessmentOverride) {
    const eventKey = `exception-review:${pilot.id}:${pilot.updatedAt}`
    await notifyPilotRoomEvent({
      pilot,
      event: 'exception_review_requested',
      eventKey,
    })
    await enqueueExceptionReviewTask(pilot.id, eventKey)
  }
  return {
    ...response,
    nextAction: 'pilot_room',
    pilotUrl: pilotRoomPath,
    pilotAuthToken,
    pilotState: updatedPilot.state,
    pilotRoute: updatedPilot.route,
    message:
      assessmentOverride
        ? 'Your free customized pilot plan is ready in the approval room. A qualification call is required before the pilot can proceed.'
        : pilot.route === 'disqualified'
          ? 'Your pilot request needs clarification before it can proceed.'
          : pilot.route === 'one-call'
            ? 'Your pilot approval room is ready with your customized plan. Review any flagged items before signing.'
            : 'Your pilot approval room is ready with your customized plan. Review the scope, accept the terms, and pay when ready.',
  }
}

async function handleLeadRequest(
  request: Request,
  leadRequest: LeadRequest,
  verified: boolean,
  boundProfileId?: string,
  immediateAccess = false,
  suppliedAnswerFields?: string[],
): Promise<NextResponse> {
  const configurationError = productionConfigurationError(leadRequest)
  if (configurationError) {
    console.error(configurationError)
    return NextResponse.json(
      { ok: false, error: 'requests are temporarily unavailable. please try again.' },
      { status: 503 },
    )
  }
  if (leadRequest.companyFax) {
    return NextResponse.json({ ok: true, nextAction: 'follow_up' })
  }

  // Capture client IP for geolocation
  let clientIp: string | null = null
  try {
    clientIp = sanitizeIp(extractClientIp(request))
  } catch (error) {
    console.error('Error extracting client IP for lead request:', error)
  }
  const effectiveLeadRequest: LeadRequest = {
    ...leadRequest,
    attribution: {
      ...leadRequest.attribution,
      clientIp: clientIp || '',
    },
  }

  const profileToken = request.headers.get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${PROFILE_COOKIE}=`))
    ?.slice(PROFILE_COOKIE.length + 1)
  let profile = boundProfileId
    ? await getProfileById(boundProfileId).catch(() => null)
    : await getProfileByToken(profileToken)
  const incomingIdentity: Partial<LeadIdentity> = effectiveLeadRequest.identity || {}
  if (
    profile?.identity.email &&
    incomingIdentity.email &&
    normalizeEmail(profile.identity.email) !== normalizeEmail(incomingIdentity.email)
  ) {
    profile = null
  }
  const identity: LeadIdentity = {
    name: incomingIdentity.name || profile?.identity.name,
    email: incomingIdentity.email || profile?.identity.email,
    company: incomingIdentity.company || profile?.identity.company,
    role: incomingIdentity.role || profile?.identity.role,
    website: incomingIdentity.website || profile?.identity.website || '',
  }
  const identityError = validateIdentityForCapture(identity)
  if (identityError) {
    return NextResponse.json({ ok: false, error: identityError }, { status: 400 })
  }

  // Returning identities must resume through their existing session or email
  // verification, rather than minting a profile token from a claimed address.
  const claimedProfile =
    !profile && effectiveLeadRequest.provider === 'browser'
      ? await getProfileByEmail(identity.email)
      : null
  // Assessments and pilot requests are the exception: assessment results render
  // for the applicant without an account, and a pilot request creates its
  // approval room up front so room access can be granted through the emailed
  // secure link instead of interrupting the form with sign-in. The submission
  // is still captured on the claimed profile, but no profile token is issued,
  // so this browser never gains access to the stored identity, prior answers,
  // or documents. Account binding happens through verified sign-in.
  const unboundClaimedSubmission = Boolean(
    claimedProfile &&
      ['assessment', 'pilot_request', 'guide_download', 'security_download', 'pilot_brief_download'].includes(
        effectiveLeadRequest.submissionType,
      ),
  )
  if (claimedProfile && !unboundClaimedSubmission) {
    return NextResponse.json({ok: false, error: 'Sign in with your work email to resume securely.'}, {status: 403})
  }
  // An unbound claimed submission still merges into the claimed profile, so its
  // stored answers must seed the merge — otherwise persistQualification would
  // overwrite the profile's historical fields with the fresh diagnostic alone.
  const mergeBaseProfile = profile || claimedProfile
  const priorAnswers = mergeBaseProfile
    ? await latestQualificationAnswers(mergeBaseProfile.id)
    : {}
  let qualificationAnswers = mergeQualificationAnswers(
    priorAnswers,
    effectiveLeadRequest.answers,
    ...(effectiveLeadRequest.submissionType === 'workflow_review'
      ? [{ workflowReviewRequested: true }]
      : []),
    ...(effectiveLeadRequest.submissionType === 'assessment' || effectiveLeadRequest.submissionType === 'commercial_readiness'
      ? [{ commercialReadinessCompleted: true }]
      : []),
    ...(effectiveLeadRequest.submissionType === 'pilot_request'
      ? [{
        activeWorkflow: effectiveLeadRequest.answers.pilotWorkflow,
        targetStartPeriod: effectiveLeadRequest.answers.targetStartPeriod,
        stakeholderInvolved: true,
        pricingOrPilotViewed: true,
      }]
      : []),
  )
  if (effectiveLeadRequest.submissionType === 'assessment' && effectiveLeadRequest.answers.assessment_version === ASSESSMENT_VERSION) {
    // A fresh diagnostic replaces its own answers, including cleared and inactive branches.
    // Historical fields remain intact; they must not revive obsolete branch evidence.
    qualificationAnswers = mergeQualificationAnswers(priorAnswers, effectiveLeadRequest.answers)
    const active = activeAssessmentAnswers(effectiveLeadRequest.answers)
    for (const {id} of assessmentQuestions) if (!(id in active)) delete qualificationAnswers[id]
    qualificationAnswers = {...qualificationAnswers, ...pilotAssessmentPrefill(qualificationAnswers)}
  }
  if (effectiveLeadRequest.submissionType === 'pilot_request') {
    // A pilot override cannot rewrite the assessment's diagnostic or lift its tier.
    qualificationAnswers = Object.keys(priorAnswers).length ? priorAnswers :
      inheritPilotAssessment({}, effectiveLeadRequest.answers)
  }
  if (effectiveLeadRequest.submissionType === 'assessment' || effectiveLeadRequest.submissionType === 'commercial_readiness') {
    const readiness = effectiveLeadRequest.answers
    qualificationAnswers = mergeQualificationAnswers(qualificationAnswers, {
      ...(readiness.objectionDetail
        ? { pilotBlocker: readiness.objectionDetail }
        : {}),
      ...(readiness.primaryObjection === 'integration' && readiness.objectionDetail
        ? { requiredIntegrations: readiness.objectionDetail }
        : {}),
      ...(readiness.primaryObjection === 'security' && readiness.objectionDetail
        ? { securityRequirements: readiness.objectionDetail }
        : {}),
    })
  }
  const finalLeadRequest: LeadRequest =
    effectiveLeadRequest.submissionType === 'pilot_request'
      ? {
        ...effectiveLeadRequest,
        identity,
        answers: inheritPilotAssessment(priorAnswers, effectiveLeadRequest.answers, {
          profileId: (profile || claimedProfile)?.id,
          assessedAt: typeof priorAnswers.assessmentSubmittedAt === 'string' ? priorAnswers.assessmentSubmittedAt : profile?.qualification?.updatedAt,
          submissionId: typeof priorAnswers.assessmentSubmissionId === 'string' ? priorAnswers.assessmentSubmissionId : undefined,
          explicitFields: suppliedAnswerFields,
        }),
      }
      : effectiveLeadRequest.submissionType === 'assessment' && effectiveLeadRequest.answers.assessment_version === ASSESSMENT_VERSION
        ? {...effectiveLeadRequest, identity, answers: assessmentAnswersSchema.parse({...effectiveLeadRequest.answers, ...pilotAssessmentPrefill(qualificationAnswers)})}
        : { ...effectiveLeadRequest, identity }
  if (
    finalLeadRequest.submissionType === 'pilot_request' &&
    pilotRequiredAnswerFields.some(
      (field) => !finalLeadRequest.answers[field].trim(),
    )
  ) {
    return NextResponse.json(
      { ok: false, error: 'please complete every required pilot field' },
      { status: 400 },
    )
  }
  if (finalLeadRequest.submissionType === 'pilot_request') {
    const roleEmailError = validatePilotRoleEmailDomains(finalLeadRequest.answers)
    if (roleEmailError) {
      return NextResponse.json({ ok: false, error: roleEmailError }, { status: 400 })
    }
  }
  const scoreable = ['assessment', 'commercial_readiness', 'workflow_review', 'pilot_request'].includes(
    finalLeadRequest.submissionType,
  )
  const scores = scoreable ? calculateQualification(qualificationAnswers) : undefined
  const tier = scores ? qualificationTier(scores, qualificationAnswers) : undefined
  if (finalLeadRequest.submissionType === 'pilot_request' && scores?.diagnostic?.tier === 'low') {
    finalLeadRequest.answers.assessmentOrigin = 'assessment_override'
  }
  const response = routeResponse(finalLeadRequest, scores, qualificationAnswers)
  const persist = () => persistSubmission({
    request: finalLeadRequest,
    identity,
    scores,
    tier,
    response: {
      ...response,
      provisional: !verified || undefined,
      dryRun: leadsDryRun() || undefined,
      message: leadsDryRun()
        ? `${response.message || ''} Local dry-run mode: no external systems were contacted.`.trim()
        : response.message,
    },
    verified,
    currentProfileToken: profileToken,
    suppressProfileToken: unboundClaimedSubmission,
    qualificationAnswers: scoreable && finalLeadRequest.submissionType !== 'pilot_request' ? qualificationAnswers : undefined,
  })
  const persisted = finalLeadRequest.submissionType === 'pilot_request'
    ? await withPilotSubmissionLock(`intake:${finalLeadRequest.idempotencyKey}`, persist)
    : await persist()
  if (normalizeEmail(persisted.submission.identity.email || '') !== normalizeEmail(identity.email || '')) {
    return NextResponse.json({ok: false, error: 'This submission could not be resumed.'}, {status: 409})
  }
  const finalResponse: LeadResponse = {
    ...persisted.submission.response,
    profileId: persisted.submission.profile.id,
    analyticsPersonId: persisted.submission.profile.analyticsPersonId,
  }
  // Document downloads require a bound profile token, which is intentionally
  // withheld for unbound claimed-email submissions. Drop the CTA instead of
  // returning a URL that would only produce a 401. The claimed profile's
  // identifiers are also withheld: profileId is unusable without a token, and
  // analyticsPersonId would alias this unverified browser to the claimed
  // profile's analytics identity.
  if (unboundClaimedSubmission) {
    delete finalResponse.downloadUrl
    delete finalResponse.profileId
    delete finalResponse.analyticsPersonId
  }
  const pilotResponse =
    finalLeadRequest.submissionType === 'pilot_request'
      ? await withPilotSubmissionLock(persisted.submission.id, () => syncPilotRecord(
        persisted.submission.request,
        persisted.submission.id,
        persisted.submission.profile.id,
        finalResponse,
        immediateAccess && Boolean(profile && profile.id === boundProfileId),
      ))
      : finalResponse
  const nextResponse = NextResponse.json(pilotResponse)
  if (persisted.profileToken) {
    nextResponse.cookies.set(PROFILE_COOKIE, persisted.profileToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: PROFILE_MAX_AGE_SECONDS,
    })
  }
  if (verified && !leadsDryRun()) after(() => processLeadOutbox(10))
  return nextResponse
}

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') || 0)
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: 'request is too large' }, { status: 413 })
  }
  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: 'request is too large' }, { status: 413 })
  }

  const providerSignature = request.headers.get('x-portals-signature')
  if (providerSignature) {
    if (!process.env.APOLLO_CALLBACK_SECRET) {
      return NextResponse.json({ ok: false, error: 'provider callback unavailable' }, { status: 503 })
    }
    if (!verifySignature(rawBody, providerSignature, 'APOLLO_CALLBACK_SECRET')) {
      return NextResponse.json({ ok: false, error: 'invalid signature' }, { status: 401 })
    }
    let parsedBody: unknown
    try {
      parsedBody = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ ok: false, error: 'invalid request body' }, { status: 400 })
    }
    const parsed = leadRequestSchema.safeParse(parsedBody)
    if (
      !parsed.success ||
      parsed.data.submissionType !== 'commercial_event' ||
      parsed.data.provider !== 'apollo'
    ) {
      return NextResponse.json({ ok: false, error: 'invalid provider event' }, { status: 400 })
    }
    const profile = await getProfileByEmail(parsed.data.identity?.email)
    if (!profile) {
      return NextResponse.json({ ok: false, error: 'lead profile not found' }, { status: 404 })
    }
    return handleLeadRequest(
      request,
      {
        ...parsed.data,
        consent: {
          ...parsed.data.consent,
          marketing: profile.marketingConsent,
          analytics: profile.analyticsConsent,
        },
      },
      true,
      profile.id,
    )
  }

  if (!validBrowserOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'invalid origin' }, { status: 403 })
  }
  let json: unknown
  try {
    json = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid request body' }, { status: 400 })
  }
  const reset = profileResetSchema.safeParse(json)
  if (reset.success) {
    const response = NextResponse.json({ ok: true, nextAction: 'follow_up' })
    const cookieOptions = {
      path: '/',
      maxAge: 0,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      expires: new Date(0),
    }
    response.cookies.set(PROFILE_COOKIE, '', cookieOptions)
    response.cookies.set(APP_SESSION_COOKIE, '', cookieOptions)
    return response
  }
  if (
    !leadsDryRun() &&
    (!process.env.LEADS_DATABASE_URL || !process.env.LEADS_HASH_KEY)
  ) {
    console.error('Lead intake requires LEADS_DATABASE_URL and LEADS_HASH_KEY.')
    return NextResponse.json(
      { ok: false, error: 'requests are temporarily unavailable. please try again.' },
      { status: 503 },
    )
  }
  const sessionToken = request.headers.get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${PROFILE_COOKIE}=`))
    ?.slice(PROFILE_COOKIE.length + 1)
  const allowed = await consumeRateLimit(
    hashValue(`lead:${requestIp(request)}:${sessionToken || 'anonymous'}`),
  )
  if (!allowed) {
    return NextResponse.json({ ok: false, error: 'too many requests' }, { status: 429 })
  }
  const parsed = leadRequestSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'please complete every required field' },
      { status: 400 },
    )
  }
  if (parsed.data.provider !== 'browser') {
    return NextResponse.json({ ok: false, error: 'invalid provider' }, { status: 400 })
  }
  if (parsed.data.submissionType === 'show_subscription') {
    return NextResponse.json({ ok: false, error: 'invalid submission type' }, { status: 400 })
  }
  const applicationSession = request.headers.get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${APP_SESSION_COOKIE}=`))
    ?.slice(APP_SESSION_COOKIE.length + 1)
  const applicationUser = await currentApplicationUser(applicationSession)
  const revisedPilotId = 'pilotId' in parsed.data ? parsed.data.pilotId : undefined
  if (revisedPilotId) {
    const role = applicationUser
      ? await pilotMembershipRole(revisedPilotId, applicationUser.id)
      : null
    if (!applicationUser?.profileId || role !== 'owner') {
      return NextResponse.json({ ok: false, error: 'only the pilot account owner can submit a revision' }, { status: 403 })
    }
    return handleLeadRequest(request, parsed.data, true, applicationUser.profileId, true, Object.keys((json as {answers?: Record<string, unknown>}).answers || {}))
  }
  return handleLeadRequest(request, parsed.data, true, applicationUser?.profileId || undefined, Boolean(applicationUser), Object.keys((json as {answers?: Record<string, unknown>}).answers || {}))
}
