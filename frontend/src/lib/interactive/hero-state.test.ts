import { describe, expect, expectTypeOf, it } from 'vitest'
import { configuredHeroAvalSources } from '@/components/interactive/heroMediaConfig'
import {
  AVAL_HERO_STATE_NAMES,
  DEFAULT_HERO_PATH,
  type HeroPhase,
  HERO_PHASE_DURATIONS_MS,
  INITIAL_HERO_CONTROLLER_STATE,
  createHydratedHeroState,
  getScheduledHeroTransition,
  heroControllerToAvalState,
  heroControllerReducer,
  heroPhaseToAvalState,
  isAvalHeroState,
  parseHeroPath,
} from './hero-state'

function enteredWorldState() {
  const worldTarget = heroControllerReducer(
    createHydratedHeroState(null, false),
    { type: 'advance' },
  )
  return heroControllerReducer(worldTarget, {
    type: 'visual-state-changed',
    state: 'world',
  })
}

describe('homepage hero state controller', () => {
  it.each([
    ['idle', null, null],
    ['world', null, null],
    ['choice', 'sword', 'automatic'],
    ['sword', 'sword', 'automatic'],
    ['shield', 'shield', 'automatic'],
    ['sword.aftermath', 'sword', 'automatic'],
    ['shield.aftermath', 'shield', 'automatic'],
    ['sword.end', 'sword', 'automatic'],
    ['shield.end', 'shield', 'automatic'],
  ] as const)(
    'starts debug playback at the authored %s state with its branch context',
    (avalState, path, resolution) => {
      const debugState = heroControllerReducer(
        {
          ...INITIAL_HERO_CONTROLLER_STATE,
          reducedMotion: true,
          visualState: 'world',
        },
        { type: 'debug-start', state: avalState },
      )

      expect(debugState).toMatchObject({
        phase: avalState,
        path,
        resolution,
        reducedMotion: true,
        visualState: avalState === 'world' ? 'world' : null,
      })
      expect(getScheduledHeroTransition(debugState)).toBeNull()
    },
  )

  it('continues from a debug-selected body through the normal branch order', () => {
    const debugShield = heroControllerReducer(INITIAL_HERO_CONTROLLER_STATE, {
      type: 'debug-start',
      state: 'shield',
    })
    const visibleShield = heroControllerReducer(debugShield, {
      type: 'visual-state-changed',
      state: 'shield',
    })

    expect(getScheduledHeroTransition(visibleShield)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.shield,
      event: { type: 'advance' },
    })
    expect(
      heroControllerReducer(visibleShield, { type: 'advance' }).phase,
    ).toBe('shield.aftermath')
    expect(AVAL_HERO_STATE_NAMES).toHaveLength(9)
  })

  it('preserves an already visible debug state and follows reduced-motion ordering', () => {
    const visibleSword = {
      ...createHydratedHeroState('sword', true),
      phase: 'sword' as const,
      visualState: 'sword' as const,
    }
    const resumedSword = heroControllerReducer(visibleSword, {
      type: 'debug-start',
      state: 'sword',
    })

    expect(resumedSword).toMatchObject({
      phase: 'sword.aftermath',
      path: 'sword',
      visualState: 'sword',
      pendingDebugState: null,
    })
  })

  it('queues debug state changes until the current loop reaches its phase boundary', () => {
    const choicePhase = heroControllerReducer(enteredWorldState(), {
      type: 'advance',
    })
    const queuedDebug = heroControllerReducer(choicePhase, {
      type: 'debug-start',
      state: 'shield',
    })

    expect(queuedDebug).toMatchObject({
      phase: 'choice',
      path: null,
      visualState: 'world',
      pendingDebugState: 'shield',
    })
    expect(heroControllerToAvalState(queuedDebug)).toBe('world')
    expect(getScheduledHeroTransition(queuedDebug)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.choice,
      event: { type: 'automatic-resolution' },
    })

    const startedDebug = heroControllerReducer(queuedDebug, {
      type: 'automatic-resolution',
    })
    expect(startedDebug).toMatchObject({
      phase: 'shield',
      path: 'shield',
      visualState: null,
      pendingDebugState: null,
    })
    expect(heroControllerToAvalState(startedDebug)).toBe('shield')
  })

  it('queues debug requests during an AVAL transition without changing its target', () => {
    const choiceBridge = {
      ...createHydratedHeroState('sword', false),
      phase: 'choice' as const,
      visualState: 'world' as const,
    }
    const queuedDebug = heroControllerReducer(choiceBridge, {
      type: 'debug-start',
      state: 'shield',
    })

    expect(queuedDebug).toMatchObject({
      phase: 'choice',
      visualState: 'world',
      pendingDebugState: 'shield',
    })
    expect(heroControllerToAvalState(queuedDebug)).toBe('choice')
    expect(getScheduledHeroTransition(queuedDebug)).toBeNull()
  })

  it('applies queued debug state at the body timer and immediately when motion is reduced', () => {
    const activeSword = {
      ...createHydratedHeroState('sword', false),
      phase: 'sword' as const,
      visualState: 'sword' as const,
    }
    const queuedDebug = heroControllerReducer(activeSword, {
      type: 'debug-start',
      state: 'shield',
    })
    expect(queuedDebug.pendingDebugState).toBe('shield')
    expect(
      heroControllerReducer(queuedDebug, { type: 'advance' }),
    ).toMatchObject({ phase: 'shield', pendingDebugState: null })

    const queuedChoice = heroControllerReducer(
      heroControllerReducer(enteredWorldState(), { type: 'advance' }),
      { type: 'debug-start', state: 'shield' },
    )
    expect(
      heroControllerReducer(queuedChoice, {
        type: 'motion-preference-changed',
        reducedMotion: true,
      }),
    ).toMatchObject({
      phase: 'shield',
      reducedMotion: true,
      pendingDebugState: null,
    })
  })

  it('validates persisted paths and Aval visual states at their boundaries', () => {
    expect(parseHeroPath(null)).toBeNull()
    expect(parseHeroPath(undefined)).toBeNull()
    expect(parseHeroPath('sword')).toBe('sword')
    expect(parseHeroPath('shield')).toBe('shield')
    expect(() => parseHeroPath('wand')).toThrow(/Invalid hero path/)
    expect(isAvalHeroState('choice')).toBe(true)
    expect(isAvalHeroState('unknown')).toBe(false)
    expectTypeOf<Extract<HeroPhase, 'choice'>>().toEqualTypeOf<'choice'>()
  })

  it('hydrates a saved path at the first authored bridge without assuming completion', () => {
    expect(createHydratedHeroState(null, false)).toMatchObject({
      phase: 'idle',
      path: null,
      visualState: null,
    })
    expect(createHydratedHeroState(null, true)).toMatchObject({
      phase: 'choice',
      visualState: 'world',
    })
    expect(createHydratedHeroState('sword', false)).toMatchObject({
      phase: 'world',
      path: 'sword',
      visualState: 'idle',
    })
    expect(
      getScheduledHeroTransition(createHydratedHeroState('sword', false)),
    ).toBeNull()

    const resumedWorld = heroControllerReducer(
      createHydratedHeroState('sword', false),
      { type: 'visual-state-changed', state: 'world' },
    )
    expect(resumedWorld).toMatchObject({
      phase: 'choice',
      path: 'sword',
      visualState: 'world',
    })
    const resumedChoice = heroControllerReducer(resumedWorld, {
      type: 'visual-state-changed',
      state: 'choice',
    })
    expect(resumedChoice).toMatchObject({
      phase: 'sword',
      path: 'sword',
      visualState: 'choice',
    })
    expect(getScheduledHeroTransition(resumedChoice)).toBeNull()
    const resumedResult = heroControllerReducer(resumedChoice, {
      type: 'visual-state-changed',
      state: 'sword',
    })
    expect(getScheduledHeroTransition(resumedResult)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.sword,
      event: { type: 'advance' },
    })

    expect(createHydratedHeroState('shield', true)).toMatchObject({
      phase: 'world',
      path: 'shield',
      visualState: 'idle',
      reducedMotion: true,
    })
  })

  it('starts each phase timer only after Aval presents that body state', () => {
    const idle = createHydratedHeroState(null, false)
    expect(getScheduledHeroTransition(idle)).toBeNull()

    const visibleIdle = heroControllerReducer(idle, {
      type: 'visual-state-changed',
      state: 'idle',
    })
    expect(getScheduledHeroTransition(visibleIdle)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.idle,
      event: { type: 'advance' },
    })

    const worldTarget = heroControllerReducer(visibleIdle, { type: 'advance' })
    expect(worldTarget.phase).toBe('world')
    expect(getScheduledHeroTransition(worldTarget)).toBeNull()
    const visibleWorld = heroControllerReducer(worldTarget, {
      type: 'visual-state-changed',
      state: 'world',
    })
    expect(getScheduledHeroTransition(visibleWorld)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.world,
      event: { type: 'advance' },
    })
    expect(
      heroControllerReducer(visibleWorld, {
        type: 'visual-state-changed',
        state: 'world',
      }),
    ).toBe(visibleWorld)

    const choicePhase = heroControllerReducer(visibleWorld, {
      type: 'advance',
    })
    expect(choicePhase.phase).toBe('choice')
    expect(choicePhase.visualState).toBe('world')
    expect(getScheduledHeroTransition(choicePhase)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.world,
      event: { type: 'automatic-resolution' },
    })
  })

  it('keeps a selected path on the current world cycle before entering its bridge', () => {
    const visibleWorld = enteredWorldState()
    const choicePhase = heroControllerReducer(visibleWorld, {
      type: 'advance',
    })
    const branchTarget = heroControllerReducer(choicePhase, {
      type: 'select',
      path: 'sword',
    })

    expect(branchTarget).toMatchObject({
      phase: 'choice',
      path: 'sword',
      resolution: 'audience',
      visualState: 'world',
      holdWorldUntilCycleCompletes: true,
    })
    expect(heroControllerToAvalState(branchTarget)).toBe('world')
    expect(getScheduledHeroTransition(branchTarget)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.world,
      event: { type: 'automatic-resolution' },
    })

    const readyChoiceBridge = heroControllerReducer(branchTarget, {
      type: 'automatic-resolution',
    })
    expect(readyChoiceBridge).toMatchObject({
      phase: 'choice',
      path: 'sword',
      visualState: 'world',
      holdWorldUntilCycleCompletes: false,
    })
    expect(heroControllerToAvalState(readyChoiceBridge)).toBe('choice')
    expect(getScheduledHeroTransition(readyChoiceBridge)).toBeNull()

    const selectedChoiceBridge = heroControllerReducer(readyChoiceBridge, {
      type: 'visual-state-changed',
      state: 'choice',
    })
    expect(selectedChoiceBridge).toMatchObject({
      phase: 'sword',
      path: 'sword',
      visualState: 'choice',
    })
    expect(getScheduledHeroTransition(selectedChoiceBridge)).toBeNull()

    const visibleResult = heroControllerReducer(selectedChoiceBridge, {
      type: 'visual-state-changed',
      state: 'sword',
    })
    expect(visibleResult).toMatchObject({
      phase: 'sword',
      visualState: 'sword',
    })
    expect(getScheduledHeroTransition(visibleResult)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.sword,
      event: { type: 'advance' },
    })

    const aftermathTarget = heroControllerReducer(visibleResult, {
      type: 'advance',
    })
    expect(aftermathTarget).toMatchObject({
      phase: 'sword.aftermath',
      visualState: 'sword',
    })
    expect(getScheduledHeroTransition(aftermathTarget)).toBeNull()

    const visibleAftermath = heroControllerReducer(aftermathTarget, {
      type: 'visual-state-changed',
      state: 'sword.aftermath',
    })
    expect(getScheduledHeroTransition(visibleAftermath)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS['sword.aftermath'],
      event: { type: 'advance' },
    })
    expect(
      heroControllerReducer(visibleAftermath, { type: 'advance' }).phase,
    ).toBe('sword.end')
  })

  it('automatically selects the default path when choice finishes without a vote', () => {
    const visibleWorld = enteredWorldState()
    const choicePhase = heroControllerReducer(visibleWorld, {
      type: 'advance',
    })
    expect(choicePhase.phase).toBe('choice')
    expect(heroControllerReducer(choicePhase, { type: 'advance' }).phase).toBe(
      'choice',
    )
    expect(
      heroControllerReducer(choicePhase, { type: 'automatic-resolution' }),
    ).toMatchObject({
      phase: 'choice',
      path: DEFAULT_HERO_PATH,
      resolution: 'automatic',
    })
    expect(
      heroControllerReducer(createHydratedHeroState(null, false), {
        type: 'automatic-resolution',
      }).phase,
    ).toBe('idle')
    expect(
      heroControllerReducer(createHydratedHeroState(null, false), {
        type: 'select',
        path: 'sword',
      }).path,
    ).toBeNull()
  })

  it('ignores selection or timers while Aval is still playing a bridge', () => {
    const unpresentedWorld = {
      ...createHydratedHeroState(null, false),
      phase: 'world' as const,
      visualState: 'idle' as const,
    }
    expect(heroControllerReducer(unpresentedWorld, { type: 'advance' })).toBe(
      unpresentedWorld,
    )

    const worldBridge = {
      ...createHydratedHeroState(null, false),
      phase: 'sword' as const,
      path: 'sword' as const,
      visualState: 'world' as const,
      resolution: 'audience' as const,
    }
    expect(getScheduledHeroTransition(worldBridge)).toBeNull()
    expect(
      heroControllerReducer(worldBridge, {
        type: 'visual-state-changed',
        state: 'sword',
      }).visualState,
    ).toBe('sword')
  })

  it('derives phase timing at 24 fps and leaves terminal loops playing', () => {
    expect(HERO_PHASE_DURATIONS_MS).toEqual({
      idle: 7_959,
      world: 8_000,
      choice: 8_000,
      sword: 3_542,
      shield: 3_542,
      'sword.aftermath': 5_750,
      'shield.aftermath': 5_750,
    })

    const swordBody = {
      ...createHydratedHeroState('sword', false),
      phase: 'sword' as const,
      visualState: 'sword' as const,
    }
    expect(getScheduledHeroTransition(swordBody)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.sword,
      event: { type: 'advance' },
    })
    const aftermath = heroControllerReducer(swordBody, { type: 'advance' })
    expect(aftermath.phase).toBe('sword.aftermath')
    expect(getScheduledHeroTransition(aftermath)).toBeNull()
    const visibleAftermath = heroControllerReducer(aftermath, {
      type: 'visual-state-changed',
      state: 'sword.aftermath',
    })
    expect(getScheduledHeroTransition(visibleAftermath)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS['sword.aftermath'],
      event: { type: 'advance' },
    })
    const end = heroControllerReducer(visibleAftermath, { type: 'advance' })
    expect(end.phase).toBe('sword.end')
    expect(getScheduledHeroTransition(end)).toBeNull()
    expect(heroControllerReducer(end, { type: 'advance' })).toBe(end)

    expect(
      getScheduledHeroTransition({
        ...createHydratedHeroState('sword', false),
        phase: 'sword.end',
        visualState: 'sword.end',
      }),
    ).toBeNull()
  })

  it('keeps a vote window in reduced motion but does not wait on clip timers', () => {
    const world = createHydratedHeroState(null, true)
    expect(getScheduledHeroTransition(world)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS.choice,
      event: { type: 'automatic-resolution' },
    })
    const selected = heroControllerReducer(world, {
      type: 'select',
      path: 'shield',
    })
    expect(selected).toMatchObject({
      phase: 'choice',
      path: 'shield',
      resolution: 'audience',
    })
    expect(getScheduledHeroTransition(selected)).toBeNull()
    const selectedChoice = heroControllerReducer(selected, {
      type: 'visual-state-changed',
      state: 'choice',
    })
    expect(selectedChoice.phase).toBe('shield')
    const visibleShield = heroControllerReducer(selectedChoice, {
      type: 'visual-state-changed',
      state: 'shield',
    })
    expect(visibleShield.phase).toBe('shield.aftermath')
    const visibleAftermath = heroControllerReducer(visibleShield, {
      type: 'visual-state-changed',
      state: 'shield.aftermath',
    })
    expect(visibleAftermath.phase).toBe('shield.end')
    const visibleEnd = heroControllerReducer(visibleAftermath, {
      type: 'visual-state-changed',
      state: 'shield.end',
    })
    expect(visibleEnd).toMatchObject({
      phase: 'shield.end',
      visualState: 'shield.end',
    })
    expect(getScheduledHeroTransition(visibleEnd)).toBeNull()

    expect(
      heroControllerReducer(INITIAL_HERO_CONTROLLER_STATE, {
        type: 'hydrate',
        path: 'sword',
        reducedMotion: false,
      }),
    ).toEqual(createHydratedHeroState('sword', false))
  })

  it('handles motion changes and fatal Aval errors without trapping the choice flow', () => {
    const reducedWorld = createHydratedHeroState(null, true)
    expect(
      heroControllerReducer(reducedWorld, {
        type: 'motion-preference-changed',
        reducedMotion: false,
      }),
    ).toMatchObject({
      phase: 'choice',
      visualState: 'world',
      reducedMotion: false,
    })

    const choicePhase = heroControllerReducer(enteredWorldState(), {
      type: 'advance',
    })
    const selected = heroControllerReducer(choicePhase, {
      type: 'select',
      path: 'shield',
    })
    expect(
      heroControllerReducer(selected, {
        type: 'motion-preference-changed',
        reducedMotion: true,
      }),
    ).toMatchObject({
      phase: 'choice',
      path: 'shield',
      reducedMotion: true,
    })
    const resumedReducedMotionPath = createHydratedHeroState('shield', true)
    expect(
      heroControllerReducer(resumedReducedMotionPath, {
        type: 'motion-preference-changed',
        reducedMotion: false,
      }),
    ).toMatchObject({
      phase: 'world',
      path: 'shield',
      visualState: 'idle',
      reducedMotion: false,
    })

    const visibleSwordAftermath = {
      ...createHydratedHeroState('sword', false),
      phase: 'sword.aftermath' as const,
      visualState: 'sword.aftermath' as const,
    }
    expect(
      heroControllerReducer(visibleSwordAftermath, {
        type: 'motion-preference-changed',
        reducedMotion: true,
      }),
    ).toMatchObject({
      phase: 'sword.end',
      visualState: 'sword.aftermath',
      reducedMotion: true,
    })
    expect(
      heroControllerReducer(INITIAL_HERO_CONTROLLER_STATE, {
        type: 'motion-fatal',
      }),
    ).toMatchObject({ phase: 'choice', visualState: 'world' })
    expect(
      heroControllerReducer(selected, { type: 'motion-fatal' }),
    ).toMatchObject({ phase: 'shield.end', visualState: 'shield.end' })
    expect(
      heroControllerReducer(INITIAL_HERO_CONTROLLER_STATE, {
        type: 'motion-preference-changed',
        reducedMotion: false,
      }),
    ).toBe(INITIAL_HERO_CONTROLLER_STATE)
  })

  it('advances the shield branch through its full aftermath body', () => {
    const shieldBody = {
      ...createHydratedHeroState('shield', false),
      phase: 'shield' as const,
      visualState: 'shield' as const,
    }
    const aftermath = heroControllerReducer(shieldBody, { type: 'advance' })
    expect(aftermath.phase).toBe('shield.aftermath')
    expect(getScheduledHeroTransition(aftermath)).toBeNull()

    const visibleAftermath = heroControllerReducer(aftermath, {
      type: 'visual-state-changed',
      state: 'shield.aftermath',
    })
    expect(getScheduledHeroTransition(visibleAftermath)).toEqual({
      delayMs: HERO_PHASE_DURATIONS_MS['shield.aftermath'],
      event: { type: 'advance' },
    })
    expect(
      heroControllerReducer(visibleAftermath, { type: 'advance' }).phase,
    ).toBe('shield.end')
  })

  it.each(['sword', 'shield'] as const)(
    'adopts the %s end phase when Aval completion reaches it first',
    (path) => {
      const aftermathPhase = `${path}.aftermath` as const
      const endPhase = `${path}.end` as const
      const visibleAftermath = {
        ...createHydratedHeroState(path, false),
        phase: aftermathPhase,
        visualState: aftermathPhase,
      }

      expect(
        heroControllerReducer(visibleAftermath, {
          type: 'visual-state-changed',
          state: endPhase,
        }),
      ).toMatchObject({
        phase: endPhase,
        path,
        visualState: endPhase,
      })
    },
  )

  it('maps requested phases to authored Aval states', () => {
    expect(heroPhaseToAvalState('boot')).toBe('idle')
    expect(heroPhaseToAvalState('choice')).toBe('world')
    expect(heroPhaseToAvalState('choice', 'shield')).toBe('choice')
    expect(heroPhaseToAvalState('shield')).toBe('shield')
    expect(heroPhaseToAvalState('sword.aftermath')).toBe('sword.aftermath')
    expect(heroPhaseToAvalState('sword.end')).toBe('sword.end')
  })

  it('accepts empty media configuration and rejects blank URLs', () => {
    expect(configuredHeroAvalSources({})).toBeNull()
    expect(configuredHeroAvalSources({ h264: '/hero.h264.avl' })).toEqual({
      h264: '/hero.h264.avl',
    })
    expect(() => configuredHeroAvalSources({ av1: '   ' })).toThrow(
      /non-empty URL/,
    )
  })
})
