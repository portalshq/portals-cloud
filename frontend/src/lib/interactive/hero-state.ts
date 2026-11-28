export type HeroPath = 'sword' | 'shield'

export type HeroPhase =
  | 'boot'
  | 'idle'
  | 'world'
  | 'choice'
  | 'knight-sword'
  | 'knight-shield'
  | 'aftermath-sword'
  | 'aftermath-shield'

export type HeroResolution = 'audience' | 'automatic' | null

export type HeroControllerState = {
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly resolution: HeroResolution
  readonly reducedMotion: boolean
}

export type HeroControllerEvent =
  | {
      readonly type: 'hydrate'
      readonly path: HeroPath | null
      readonly reducedMotion: boolean
    }
  | { readonly type: 'advance' }
  | { readonly type: 'select'; readonly path: HeroPath }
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
}

const HERO_PHASE_DURATIONS_MS: Partial<Record<HeroPhase, number>> = {
  idle: 2_000,
  world: 2_000,
  choice: 3_000,
  'knight-sword': 3_000,
  'knight-shield': 3_000,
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
      phase: aftermathPhase(path),
      path,
      resolution: null,
      reducedMotion,
    }
  }

  return {
    phase: reducedMotion ? 'choice' : 'idle',
    path: null,
    resolution: null,
    reducedMotion,
  }
}

function knightPhase(path: HeroPath): HeroPhase {
  return path === 'sword' ? 'knight-sword' : 'knight-shield'
}

function aftermathPhase(path: HeroPath): HeroPhase {
  return path === 'sword' ? 'aftermath-sword' : 'aftermath-shield'
}

function resolvePath(
  state: HeroControllerState,
  path: HeroPath,
  resolution: Exclude<HeroResolution, null>,
): HeroControllerState {
  if (state.phase !== 'choice') {
    return state
  }

  return {
    ...state,
    phase: state.reducedMotion ? aftermathPhase(path) : knightPhase(path),
    path,
    resolution,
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
    case 'automatic-resolution':
      return resolvePath(state, DEFAULT_HERO_PATH, 'automatic')
    case 'motion-preference-changed': {
      if (event.reducedMotion === state.reducedMotion) {
        return state
      }
      if (state.path) {
        return {
          ...state,
          phase: aftermathPhase(state.path),
          reducedMotion: event.reducedMotion,
        }
      }
      return {
        ...state,
        phase: event.reducedMotion ? 'choice' : state.phase,
        reducedMotion: event.reducedMotion,
      }
    }
    case 'advance':
      switch (state.phase) {
        case 'idle':
          return { ...state, phase: 'world' }
        case 'world':
          return { ...state, phase: 'choice' }
        case 'knight-sword':
          return { ...state, phase: 'aftermath-sword' }
        case 'knight-shield':
          return { ...state, phase: 'aftermath-shield' }
        default:
          return state
      }
  }
}

export function getScheduledHeroTransition(
  state: HeroControllerState,
): ScheduledHeroTransition | null {
  if (state.phase === 'boot' || state.reducedMotion) {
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

export function heroPhaseToAvalState(phase: HeroPhase): Exclude<HeroPhase, 'boot'> {
  return phase === 'boot' ? 'idle' : phase
}

export function isExpectedAvalAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
