export type HeroPath = 'sword' | 'shield'

export const AVAL_HERO_STATE_NAMES = [
  'idle',
  'world',
  'choice',
  'sword',
  'shield',
  'sword.aftermath',
  'shield.aftermath',
  'sword.end',
  'shield.end',
] as const

export type AvalHeroState = (typeof AVAL_HERO_STATE_NAMES)[number]

/** Controller phases track the story's authored progression. */
export type HeroPhase = 'boot' | AvalHeroState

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
  | { readonly type: 'debug-start'; readonly state: AvalHeroState }
  | { readonly type: 'visual-state-changed'; readonly state: AvalHeroState }
  | { readonly type: 'motion-fatal' }
  | { readonly type: 'automatic-resolution' }
  | {
      readonly type: 'motion-preference-changed'
      readonly reducedMotion: boolean
    }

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
    return {
      // Restart at the first reachable bridge; Aval starts from its authored idle state.
      phase: 'world',
      path,
      resolution: null,
      reducedMotion,
      visualState: 'idle',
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

function pathForAvalHeroState(state: AvalHeroState): HeroPath | null {
  switch (state) {
    case 'choice':
      return DEFAULT_HERO_PATH
    case 'sword':
    case 'sword.aftermath':
    case 'sword.end':
      return 'sword'
    case 'shield':
    case 'shield.aftermath':
    case 'shield.end':
      return 'shield'
    default:
      return null
  }
}

function phaseAfterAvalStateChange(
  state: HeroControllerState,
  visualState: AvalHeroState | null,
): HeroPhase | null {
  if (!state.path) {
    return null
  }

  if (state.phase === 'world' && visualState === 'world') {
    return 'choice'
  }
  if (state.phase === 'choice' && visualState === 'choice') {
    return state.path
  }
  if (!state.reducedMotion || visualState !== state.phase) {
    return null
  }

  switch (state.phase) {
    case 'sword':
      return state.path === 'sword' ? 'sword.aftermath' : null
    case 'shield':
      return state.path === 'shield' ? 'shield.aftermath' : null
    case 'sword.aftermath':
      return state.path === 'sword' ? 'sword.end' : null
    case 'shield.aftermath':
      return state.path === 'shield' ? 'shield.end' : null
    default:
      return null
  }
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
    phase: 'choice',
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
    phase: 'choice',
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
    case 'debug-start': {
      const path = pathForAvalHeroState(event.state)
      return {
        ...state,
        phase: event.state,
        path,
        resolution: path ? 'automatic' : null,
        // Wait for Aval to confirm the new state's pixels before scheduling its body.
        visualState: null,
      }
    }
    case 'visual-state-changed': {
      if (state.visualState === event.state) {
        return state
      }
      const phase = phaseAfterAvalStateChange(state, event.state)
      return {
        ...state,
        phase: phase ?? state.phase,
        visualState: event.state,
      }
    }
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
        const stateWithMotionPreference = {
          ...state,
          reducedMotion: event.reducedMotion,
        }
        const phase = event.reducedMotion
          ? phaseAfterAvalStateChange(
              stateWithMotionPreference,
              state.visualState,
            )
          : null
        return phase
          ? { ...stateWithMotionPreference, phase }
          : stateWithMotionPreference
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

const AVAL_HERO_STATES: ReadonlySet<string> = new Set(AVAL_HERO_STATE_NAMES)

/** Validate the state name received across Aval's runtime event boundary. */
export function isAvalHeroState(value: string): value is AvalHeroState {
  return AVAL_HERO_STATES.has(value)
}
