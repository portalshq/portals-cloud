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
  readonly motionUnavailable: boolean
  /** Aval state whose body clip is currently presented, not merely requested. */
  readonly visualState: AvalHeroState | null
  /** Keeps a selected path on the current world loop until its cycle boundary. */
  readonly holdWorldUntilCycleCompletes: boolean
  /** Debug requests wait for the current controller body to finish. */
  readonly pendingDebugState: AvalHeroState | null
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
  motionUnavailable: false,
  visualState: null,
  holdWorldUntilCycleCompletes: false,
  pendingDebugState: null,
}

const HERO_FRAME_RATE = 24

function bodyDurationMs(frameCount: number): number {
  return Math.ceil((frameCount * 1_000) / HERO_FRAME_RATE)
}

// Body ranges in interactive-runtime-hero/aval.json at 24 fps.
const AUTHORED_BODY_FRAME_COUNTS = {
  idle: 191,
  world: 192,
  choice: 185,
  sword: 91,
  shield: 91,
  'sword.aftermath': 144,
  'shield.aftermath': 144,
  'sword.end': 96,
  'shield.end': 135,
} as const

const BRANCH_AFTERMATH_PORTAL_ARMING_FRAMES = 6
const BRANCH_END_FINISH_ARMING_FRAMES = 6

const HERO_PHASE_FRAME_COUNTS = {
  idle: AUTHORED_BODY_FRAME_COUNTS.idle,
  world: AUTHORED_BODY_FRAME_COUNTS.world,
  // The vote window continues showing the looping world body.
  choice: AUTHORED_BODY_FRAME_COUNTS.world,
  sword:
    AUTHORED_BODY_FRAME_COUNTS.sword -
    BRANCH_AFTERMATH_PORTAL_ARMING_FRAMES,
  shield:
    AUTHORED_BODY_FRAME_COUNTS.shield -
    BRANCH_AFTERMATH_PORTAL_ARMING_FRAMES,
  // Queue the authored finish route before each finite aftermath body ends.
  'sword.aftermath':
    AUTHORED_BODY_FRAME_COUNTS['sword.aftermath'] -
    BRANCH_END_FINISH_ARMING_FRAMES,
  'shield.aftermath':
    AUTHORED_BODY_FRAME_COUNTS['shield.aftermath'] -
    BRANCH_END_FINISH_ARMING_FRAMES,
} as const

export const HERO_PHASE_DURATIONS_MS: Readonly<
  Partial<Record<HeroPhase, number>>
> = {
  idle: bodyDurationMs(HERO_PHASE_FRAME_COUNTS.idle),
  world: bodyDurationMs(HERO_PHASE_FRAME_COUNTS.world),
  choice: bodyDurationMs(HERO_PHASE_FRAME_COUNTS.choice),
  sword: bodyDurationMs(HERO_PHASE_FRAME_COUNTS.sword),
  shield: bodyDurationMs(HERO_PHASE_FRAME_COUNTS.shield),
  'sword.aftermath': bodyDurationMs(HERO_PHASE_FRAME_COUNTS['sword.aftermath']),
  'shield.aftermath': bodyDurationMs(
    HERO_PHASE_FRAME_COUNTS['shield.aftermath'],
  ),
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
      ...INITIAL_HERO_CONTROLLER_STATE,
      // Restart at the first reachable bridge; Aval starts from its authored idle state.
      phase: 'world',
      path,
      reducedMotion,
      visualState: 'idle',
    }
  }

  const phase: HeroPhase = reducedMotion ? 'choice' : 'idle'
  return {
    ...INITIAL_HERO_CONTROLLER_STATE,
    phase,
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

  const branchAftermathPhase =
    state.path === 'sword' ? 'sword.aftermath' : 'shield.aftermath'
  const branchEndPhase = endPhase(state.path)
  if (
    state.phase === branchAftermathPhase &&
    visualState === branchEndPhase
  ) {
    return branchEndPhase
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
  return state.visualState === heroControllerToAvalState(state)
}

function completeWithoutMotion(
  state: HeroControllerState,
  path: HeroPath,
): HeroControllerState {
  const phase = endPhase(path)
  return { ...state, path, phase, visualState: phase }
}

function resolvePath(
  state: HeroControllerState,
  path: HeroPath,
  resolution: Exclude<HeroResolution, null>,
): HeroControllerState {
  if (
    state.phase !== 'choice' ||
    state.path !== null ||
    !isPhasePresented(state)
  ) {
    return state
  }

  const selectedState: HeroControllerState = {
    ...state,
    path,
    resolution,
    holdWorldUntilCycleCompletes: !state.reducedMotion && !state.motionUnavailable,
    pendingDebugState: null,
  }
  return state.motionUnavailable
    ? completeWithoutMotion(selectedState, path)
    : selectedState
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
  const resolvedState: HeroControllerState = {
    ...state,
    path,
    resolution: state.resolution ?? 'automatic',
    holdWorldUntilCycleCompletes: false,
  }
  return state.motionUnavailable
    ? completeWithoutMotion(resolvedState, path)
    : resolvedState
}

function startDebugPlaybackAtState(
  state: HeroControllerState,
  debugState: AvalHeroState,
): HeroControllerState {
  const path = pathForAvalHeroState(debugState)
  const visualState = state.visualState === debugState ? debugState : null
  const nextState: HeroControllerState = {
    ...state,
    phase: debugState,
    path,
    resolution: path ? 'automatic' : null,
    visualState,
    holdWorldUntilCycleCompletes: false,
    pendingDebugState: null,
  }
  const phase = visualState
    ? phaseAfterAvalStateChange(nextState, visualState)
    : null

  return phase ? { ...nextState, phase } : nextState
}

export function shouldDeferDebugStart(state: HeroControllerState): boolean {
  return (
    state.phase !== 'boot' &&
    !state.reducedMotion &&
    (!isPhasePresented(state) || getScheduledHeroTransition(state) !== null)
  )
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
    case 'debug-start':
      return shouldDeferDebugStart(state)
        ? { ...state, pendingDebugState: event.state }
        : startDebugPlaybackAtState(state, event.state)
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
    case 'motion-fatal': {
      const fallbackState = {
        ...state,
        motionUnavailable: true,
        holdWorldUntilCycleCompletes: false,
        pendingDebugState: null,
      }
      return state.path
        ? completeWithoutMotion(fallbackState, state.path)
        : { ...fallbackState, phase: 'choice', visualState: 'world' }
    }
    case 'automatic-resolution':
      return state.pendingDebugState
        ? startDebugPlaybackAtState(state, state.pendingDebugState)
        : resolveChoiceAtCompletion(state)
    case 'motion-preference-changed': {
      if (event.reducedMotion === state.reducedMotion) {
        return state
      }
      const stateWithMotionPreference = {
        ...state,
        reducedMotion: event.reducedMotion,
        holdWorldUntilCycleCompletes: event.reducedMotion
          ? false
          : state.holdWorldUntilCycleCompletes,
      }
      if (event.reducedMotion && state.pendingDebugState) {
        return startDebugPlaybackAtState(
          stateWithMotionPreference,
          state.pendingDebugState,
        )
      }
      if (state.path) {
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
        ...stateWithMotionPreference,
        phase: event.reducedMotion ? 'choice' : state.phase,
        visualState: event.reducedMotion ? 'world' : state.visualState,
      }
    }
    case 'advance':
      if (state.pendingDebugState) {
        return startDebugPlaybackAtState(state, state.pendingDebugState)
      }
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
    (state.reducedMotion && state.phase !== 'choice') ||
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

export function heroControllerToAvalState(
  state: HeroControllerState,
): AvalHeroState {
  return state.holdWorldUntilCycleCompletes
    ? 'world'
    : heroPhaseToAvalState(state.phase, state.path)
}

const AVAL_HERO_STATES: ReadonlySet<string> = new Set(AVAL_HERO_STATE_NAMES)

/** Validate the state name received across Aval's runtime event boundary. */
export function isAvalHeroState(value: string): value is AvalHeroState {
  return AVAL_HERO_STATES.has(value)
}
