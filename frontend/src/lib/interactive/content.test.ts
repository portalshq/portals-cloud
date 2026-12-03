import { describe, expect, it } from 'vitest'
import {
  BEARS_EXPERIENCE,
  CROSS_AWARENESS_PLACEMENTS,
  ECOSYSTEM_OFFERINGS,
  HOMEPAGE_CONTENT,
  HOMEPAGE_PROCESS_STEPS,
  INTERACTIVE_FAQS,
  INTERACTIVE_FORMATS,
  INTERACTIVE_JOURNAL_THEMES,
  INTERACTIVE_LANDING_CONTENT,
  HOMEPAGE_PROCESS_STEPS,
  INTERACTIVE_USE_CASES,
} from './content'

describe('Portals Interactive content architecture', () => {
  it('defines the homepage hero with Interactive spearhead and Production secondary entry', () => {
    expect(HOMEPAGE_CONTENT.hero.headlineSansBefore).toBe(
      'adaptive entertainment that earns every fan',
    )
    expect(HOMEPAGE_CONTENT.hero.subheadline).toBe(
      'Ship live experiences. Explore audience participation. Create emergent stories.',
    )
    expect(HOMEPAGE_CONTENT.hero.primaryCta.href).toBe('/interactive')
    expect(HOMEPAGE_CONTENT.hero.secondaryCta.href).toBe('/production')
    expect(HOMEPAGE_CONTENT.showcase.primaryCta.href).toBe('/interactive/channels/bears')
    expect(HOMEPAGE_CONTENT.finalCta.primaryCta.href).toBe('/interactive/pilot')
    expect(HOMEPAGE_CONTENT.finalCta.secondaryCta.href).toBe('/production')
  })

  it('keeps exactly one pilot-ready format and distinguishes conceptual formats honestly', () => {
    expect(INTERACTIVE_FORMATS).toHaveLength(3)
    const pilotReadyFormats = INTERACTIVE_FORMATS.filter((f) => f.availability === 'pilot-ready')
    const conceptFormats = INTERACTIVE_FORMATS.filter((f) => f.availability === 'concept')

    expect(pilotReadyFormats).toHaveLength(1)
    expect(pilotReadyFormats[0].id).toBe('interactive-stories')
    expect(conceptFormats).toHaveLength(2)
    for (const concept of conceptFormats) {
      expect(concept.ctaLabel).toBe('Explore the concept')
    }
  })

  it('keeps all three ecosystem offerings independently linkable', () => {
    expect(ECOSYSTEM_OFFERINGS.map((offering) => offering.id)).toEqual([
      'interactive',
      'production',
      'px',
    ])
    expect(ECOSYSTEM_OFFERINGS.map((offering) => offering.href)).toEqual([
      '/interactive',
      '/production',
      '/px',
    ])
    expect(ECOSYSTEM_OFFERINGS[0].accent).toContain('interactive-coral')
  })

  it('defines four-step sequences for both homepage and interactive landing page', () => {
    expect(HOMEPAGE_PROCESS_STEPS.map((s) => s.index)).toEqual(['01', '02', '03', '04'])
    expect(HOMEPAGE_PROCESS_STEPS.map((s) => s.index)).toEqual(['01', '02', '03', '04'])
    expect(INTERACTIVE_LANDING_CONTENT.proof.sequenceSteps).toHaveLength(5)
  })

  it('covers all eight required buyer FAQ topics for the interactive pilot', () => {
    expect(INTERACTIVE_FAQS).toHaveLength(8)
    const questionsText = INTERACTIVE_FAQS.map((item) => item.question.toLowerCase()).join(' ')
    expect(questionsText).toContain('developers')
    expect(questionsText).toContain('own characters')
    expect(questionsText).toContain('subscription')
    expect(questionsText).toContain('include')
    expect(questionsText).toContain('how many')
    expect(questionsText).toContain('multiple episodes')
    expect(questionsText).toContain('portals production')
    expect(questionsText).toContain('owns')
  })

  it('grounds Bears reference proof in real PX entities and honest prototype labeling', () => {
    expect(BEARS_EXPERIENCE.slug).toBe('bears')
    expect(BEARS_EXPERIENCE.pxEntities.some((e) => e.uri === 'px://bears/character/papa')).toBe(
      true,
    )
    expect(BEARS_EXPERIENCE.pxEntities.some((e) => e.uri === 'px://bears/location/forest')).toBe(
      true,
    )
    expect(BEARS_EXPERIENCE.honestProof.stage).toContain('Level 1')
    expect(BEARS_EXPERIENCE.mechanics).toHaveLength(3)
    expect(BEARS_EXPERIENCE.productionFlow).toHaveLength(4)
  })

  it('defines target segments, journal themes, and non-blocking cross-awareness placements', () => {
    expect(INTERACTIVE_USE_CASES).toHaveLength(4)
    expect(INTERACTIVE_JOURNAL_THEMES).toHaveLength(3)
    expect(CROSS_AWARENESS_PLACEMENTS.interactiveLanding.href).toBe('/production')
    expect(CROSS_AWARENESS_PLACEMENTS.interactiveDemo.href).toBe('/production-memory')
    expect(CROSS_AWARENESS_PLACEMENTS.productionPlatform.href).toBe('/interactive')
  })
})
