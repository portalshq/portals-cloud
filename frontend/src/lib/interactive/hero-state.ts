export type HeroPath = 'sword' | 'shield'

export type AvalHeroState =
  | 'idle'
  | 'world'
  | 'choice'
  | 'sword'
  | 'shield'
  | 'sword.aftermath'
  | 'shield.aftermath'
  | 'sword.end'
  | 'shield.end'

/** Controller phases track the story's authored progression. */
export type HeroPhase =
  | 'boot'
  | 'idle'
  | 'world'
  | 'choice'
  | 'sword'
  | 'shield'
  | 'sword.aftermath'
  | 'shield.aftermath'
  | 'sword.end'
  | 'shield.end'

export type HeroResolution = 'audience' | 'automatic' | null

export type HeroControllerState = {
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly resolution: HeroResolution
  readonly reducedMotion: boolean
  /** Aval state whose body clip is currently presented, not merely requested. */
  readonly visualState: AvalHeroState | null
}

export type HeroControllerEvent =
  | {
      readonly type: 'hydrate'
      readonly path: HeroPath | null
      readonly reducedMotion: boolean
    }
  | { readonly type: 'advance' }
  | { readonly type: 'select'; readonly path: HeroPath }
  | { readonly type: 'visual-state-changed'; readonly state: AvalHeroState }
  | { readonly type: 'motion-fatal' }
  | { readonly type: 'automatic-resolution' }
  | { readonly type: 'motion-preference-changed'; readonly reducedMotion: boolean }

export type ScheduledHeroTransition = {
  readonly delayMs: number
  readonly event: HeroControllerEvent
}

export const HERO_PATH_STORAGE_KEY = 'portals:homepage-hero-path'
export const DEFAULT_HERO_PATH: HeroPath = 'sword'

export const INITIAL_HERO_CONTROLLER_STATE: HeroControllerState = {
  phase: 'boot',
  path: null,
  resolution: null,
  reducedMotion: false,
  visualState: null,
}

const HERO_FRAME_RATE = 24

function bodyDurationMs(frameCount: number): number {
  return Math.ceil((frameCount * 1_000) / HERO_FRAME_RATE)
}

export const HERO_PHASE_DURATIONS_MS: Readonly<
  Partial<Record<HeroPhase, number>>
> = {
  // These frame counts match the authored body ranges in interactive-runtime-hero/aval.json.
  idle: bodyDurationMs(191),
  world: bodyDurationMs(192),
  choice: bodyDurationMs(185),
  sword: bodyDurationMs(91),
  shield: bodyDurationMs(91),
  'sword.aftermath': bodyDurationMs(144),
  'shield.aftermath': bodyDurationMs(144),
}

export function parseHeroPath(value: unknown): HeroPath | null {
  if (value === null || value === undefined) {
    return null
  }
  if (value === 'sword' || value === 'shield') {
    return value
  }
  throw new TypeError(`Invalid hero path value: ${String(value)}`)
}

export function createHydratedHeroState(
  path: HeroPath | null,
  reducedMotion: boolean,
): HeroControllerState {
  if (path) {
    const phase = endPhase(path)
    return {
      phase,
      path,
      resolution: null,
      reducedMotion,
      visualState: phase,
    }
  }

  const phase: HeroPhase = reducedMotion ? 'choice' : 'idle'
  return {
    phase,
    path: null,
    resolution: null,
    reducedMotion,
    // Reduced motion skips the opening clip and exposes the choice immediately.
    visualState: reducedMotion ? 'world' : null,
  }
}

type HeroEndPhase = 'sword.end' | 'shield.end'

function endPhase(path: HeroPath): HeroEndPhase {
  return path === 'sword' ? 'sword.end' : 'shield.end'
}

function isPhasePresented(state: HeroControllerState): boolean {
  return state.visualState === heroPhaseToAvalState(state.phase, state.path)
}

function resolvePath(
  state: HeroControllerState,
  path: HeroPath,
  resolution: Exclude<HeroResolution, null>,
): HeroControllerState {
  if (state.phase !== 'choice' || !isPhasePresented(state)) {
    return state
  }

  return {
    ...state,
    // Aval only authors result transitions from choice, so enter that bridge
    // after the audience selects without presenting the choice body beforehand.
    phase: state.reducedMotion ? endPhase(path) : 'choice',
    path,
    resolution,
  }
}

function advanceWorldAtCompletion(
  state: HeroControllerState,
): HeroControllerState {
  if (state.phase !== 'world' || !isPhasePresented(state)) {
    return state
  }

  return { ...state, phase: 'choice' }
}

function resolveChoiceAtCompletion(
  state: HeroControllerState,
): HeroControllerState {
  if (state.phase !== 'choice' || !isPhasePresented(state)) {
    return state
  }

  const path = state.path ?? DEFAULT_HERO_PATH
  return {
    ...state,
    phase: state.reducedMotion ? endPhase(path) : 'choice',
    path,
    resolution: state.resolution ?? 'automatic',
  }
}

export function heroControllerReducer(
  state: HeroControllerState,
  event: HeroControllerEvent,
): HeroControllerState {
  switch (event.type) {
    case 'hydrate':
      return createHydratedHeroState(event.path, event.reducedMotion)
    case 'select':
      return resolvePath(state, event.path, 'audience')
    case 'visual-state-changed':
      if (
        state.phase === 'choice' &&
        state.path &&
        !state.reducedMotion &&
        event.state === 'choice'
      ) {
        return { ...state, phase: state.path, visualState: event.state }
      }
      return state.visualState === event.state
        ? state
        : { ...state, visualState: event.state }
    case 'motion-fatal':
      return state.path
        ? {
            ...state,
            phase: endPhase(state.path),
            visualState: endPhase(state.path),
          }
        : { ...state, phase: 'choice', visualState: 'world' }
    case 'automatic-resolution':
      return resolveChoiceAtCompletion(state)
    case 'motion-preference-changed': {
      if (event.reducedMotion === state.reducedMotion) {
        return state
      }
      if (state.path) {
        const phase = endPhase(state.path)
        return {
          ...state,
          phase,
          visualState: event.reducedMotion ? phase : state.visualState,
          reducedMotion: event.reducedMotion,
        }
      }
      return {
        ...state,
        phase: event.reducedMotion ? 'choice' : state.phase,
        visualState: event.reducedMotion ? 'world' : state.visualState,
        reducedMotion: event.reducedMotion,
      }
    }
    case 'advance':
      switch (state.phase) {
        case 'idle':
          return { ...state, phase: 'world' }
        case 'world':
          return advanceWorldAtCompletion(state)
        case 'choice':
          return resolveChoiceAtCompletion(state)
        case 'sword':
          return { ...state, phase: 'sword.aftermath' }
        case 'shield':
          return { ...state, phase: 'shield.aftermath' }
        case 'sword.aftermath':
          return { ...state, phase: 'sword.end' }
        case 'shield.aftermath':
          return { ...state, phase: 'shield.end' }
        default:
          return state
      }
  }
}

export function getScheduledHeroTransition(
  state: HeroControllerState,
): ScheduledHeroTransition | null {
  if (
    state.phase === 'boot' ||
    state.reducedMotion ||
    !isPhasePresented(state)
  ) {
    return null
  }

  const delayMs = HERO_PHASE_DURATIONS_MS[state.phase]
  if (delayMs === undefined) {
    return null
  }

  return {
    delayMs,
    event:
      state.phase === 'choice'
        ? { type: 'automatic-resolution' }
        : { type: 'advance' },
  }
}

export function heroPhaseToAvalState(
  phase: HeroPhase,
  selectedPath: HeroPath | null = null,
): AvalHeroState {
  if (phase === 'boot') {
    return 'idle'
  }
  // Aval requires its authored choice bridge before it can reach either result.
  // Until a path is selected, keep the completed world body visible instead.
  return phase === 'choice' ? (selectedPath ? 'choice' : 'world') : phase
}

const AVAL_HERO_STATES: ReadonlySet<string> = new Set([
  'idle',
  'world',
  'choice',
  'sword',
  'shield',
  'sword.aftermath',
  'shield.aftermath',
  'sword.end',
  'shield.end',
])

/** Validate the state name received across Aval's runtime event boundary. */
export function isAvalHeroState(value: string): value is AvalHeroState {
  return AVAL_HERO_STATES.has(value)
}
