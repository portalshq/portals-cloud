import { describe, expect, it } from 'vitest'
import { configuredHeroAvalSources } from '@/components/interactive/heroMediaConfig'
import {
  DEFAULT_HERO_PATH,
  HERO_PHASE_DURATIONS_MS,
  INITIAL_HERO_CONTROLLER_STATE,
  createHydratedHeroState,
  getScheduledHeroTransition,
  heroControllerReducer,
  heroPhaseToAvalState,
  parseHeroPath,
  type HeroControllerState,
} from './hero-state'

describe('homepage hero state controller', () => {
  it('validates persisted paths at the session-storage boundary', () => {
    expect(parseHeroPath(null)).toBeNull()
    expect(parseHeroPath(undefined)).toBeNull()
    expect(parseHeroPath('sword')).toBe('sword')
    expect(parseHeroPath('shield')).toBe('shield')
    expect(() => parseHeroPath('wand')).toThrow(/Invalid hero path/)
  })

  it('hydrates into autoplay, reduced-motion, or persisted aftermath states', () => {
    expect(createHydratedHeroState(null, false)).toEqual({
      phase: 'idle',
      path: null,
      resolution: null,
      reducedMotion: false,
    })
    expect(createHydratedHeroState(null, true).phase).toBe('choice')
    expect(createHydratedHeroState('sword', false).phase).toBe('aftermath-sword')
    expect(createHydratedHeroState('shield', true)).toMatchObject({
      phase: 'aftermath-shield',
      path: 'shield',
      reducedMotion: true,
    })
  })

  it('advances through the explicit autoplay states and resolves deterministically', () => {
    let state = heroControllerReducer(INITIAL_HERO_CONTROLLER_STATE, {
      type: 'hydrate',
      path: null,
      reducedMotion: false,
    })

    state = heroControllerReducer(state, { type: 'advance' })
    expect(state.phase).toBe('world')
    state = heroControllerReducer(state, { type: 'advance' })
    expect(state.phase).toBe('choice')
    state = heroControllerReducer(state, { type: 'automatic-resolution' })
    expect(state).toMatchObject({
      phase: 'knight-sword',
      path: DEFAULT_HERO_PATH,
      resolution: 'automatic',
    })
    state = heroControllerReducer(state, { type: 'advance' })
    expect(state.phase).toBe('aftermath-sword')
    expect(heroControllerReducer(state, { type: 'advance' })).toBe(state)
  })

  it('lets a visitor choice win and sends both paths through a knight state', () => {
    const choiceState: HeroControllerState = {
      phase: 'choice',
      path: null,
      resolution: null,
      reducedMotion: false,
    }
    const swordState = heroControllerReducer(choiceState, {
      type: 'select',
      path: 'sword',
    })
    const shieldState = heroControllerReducer(choiceState, {
      type: 'select',
      path: 'shield',
    })

    expect(swordState.phase).toBe('knight-sword')
    expect(shieldState.phase).toBe('knight-shield')
    expect(swordState.resolution).toBe('audience')
    expect(heroControllerReducer(swordState, { type: 'automatic-resolution' })).toBe(
      swordState,
    )
  })

  it('commits reduced-motion choices directly to a static aftermath', () => {
    const choiceState = createHydratedHeroState(null, true)
    const shieldState = heroControllerReducer(choiceState, {
      type: 'select',
      path: 'shield',
    })

    expect(shieldState.phase).toBe('aftermath-shield')
    expect(getScheduledHeroTransition(choiceState)).toBeNull()
  })

  it('updates a live motion preference without replaying resolved state', () => {
    const idleState = createHydratedHeroState(null, false)
    const reducedState = heroControllerReducer(idleState, {
      type: 'motion-preference-changed',
      reducedMotion: true,
    })
    expect(reducedState.phase).toBe('choice')
    expect(
      heroControllerReducer(reducedState, {
        type: 'motion-preference-changed',
        reducedMotion: true,
      }),
    ).toBe(reducedState)

    const resolvedState = createHydratedHeroState('shield', false)
    expect(
      heroControllerReducer(resolvedState, {
        type: 'motion-preference-changed',
        reducedMotion: true,
      }),
    ).toMatchObject({
      phase: 'aftermath-shield',
      path: 'shield',
      reducedMotion: true,
    })
  })

  it('centralizes one scheduled transition per timed state', () => {
    const idle = createHydratedHeroState(null, false)
    expect(getScheduledHeroTransition(idle)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.idle,
      event: { type: 'advance' },
    })

    const world = heroControllerReducer(idle, { type: 'advance' })
    expect(getScheduledHeroTransition(world)?.delayMs).toBe(
      HERO_PHASE_DURATIONS_MS.world,
    )

    const choice = heroControllerReducer(world, { type: 'advance' })
    expect(getScheduledHeroTransition(choice)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.choice,
      event: { type: 'automatic-resolution' },
    })

    const knight = heroControllerReducer(choice, {
      type: 'select',
      path: 'shield',
    })
    expect(getScheduledHeroTransition(knight)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS['knight-shield'],
      event: { type: 'advance' },
    })

    const aftermath = heroControllerReducer(knight, { type: 'advance' })
    expect(getScheduledHeroTransition(aftermath)).toBeNull()
    expect(getScheduledHeroTransition(INITIAL_HERO_CONTROLLER_STATE)).toBeNull()
  })

  it('maps boot to the authored Aval idle state', () => {
    expect(heroPhaseToAvalState('boot')).toBe('idle')
    expect(heroPhaseToAvalState('knight-shield')).toBe('knight-shield')
  })

  it('keeps the Aval media boundary empty by default and rejects blank configured URLs', () => {
    expect(configuredHeroAvalSources({})).toBeNull()
    expect(configuredHeroAvalSources({ h264: '/hero.h264.avl' })).toEqual({
      h264: '/hero.h264.avl',
    })
    expect(() => configuredHeroAvalSources({ av1: '   ' })).toThrow(
      /non-empty URL/,
    )
  })
})
