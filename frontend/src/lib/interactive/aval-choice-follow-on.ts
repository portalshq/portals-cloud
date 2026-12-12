import type {
  AvalHeroState,
  HeroPath,
  HeroPhase,
} from './hero-state'

export type ChoiceBridgeRouteRequest = {
  readonly generation: number
  readonly sequence: number
  readonly path: HeroPath
}

function requireRuntimeOrdinal(label: string, value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(
      `${label} must be a non-negative integer: ${String(value)}`,
    )
  }
  return value
}

export function choiceBridgeRouteRequestForStateChange({
  requestedAvalState,
  controllerPhase,
  selectedPath,
  stateChangeTo,
  stateChangeSequence,
  stateChangeGeneration,
}: {
  readonly requestedAvalState: AvalHeroState
  readonly controllerPhase: HeroPhase
  readonly selectedPath: HeroPath | null
  readonly stateChangeTo: string
  readonly stateChangeSequence: number
  readonly stateChangeGeneration: number
}): ChoiceBridgeRouteRequest | null {
  if (
    requestedAvalState !== 'choice' ||
    controllerPhase !== 'choice' ||
    selectedPath === null ||
    stateChangeTo !== 'choice'
  ) {
    return null
  }

  return {
    generation: requireRuntimeOrdinal(
      'Aval choice route generation',
      stateChangeGeneration,
    ),
    sequence: requireRuntimeOrdinal(
      'Aval choice route sequence',
      stateChangeSequence,
    ),
    path: selectedPath,
  }
}

export function choiceBridgeFollowOnForTransitionStart({
  transitionEdge,
  transitionSequence,
  transitionGeneration,
  routeRequest,
}: {
  readonly transitionEdge: string
  readonly transitionSequence: number | undefined
  readonly transitionGeneration: number
  readonly routeRequest: ChoiceBridgeRouteRequest | null
}): ChoiceBridgeRouteRequest | null {
  if (
    transitionEdge !== 'world.bridge.choice' ||
    transitionSequence === undefined ||
    routeRequest === null ||
    transitionGeneration !== routeRequest.generation ||
    transitionSequence !== routeRequest.sequence
  ) {
    return null
  }

  return routeRequest
}

export function resolveChoiceBridgePlaybackState({
  requestedAvalState,
  selectedPath,
  routeRequest,
  followOnRequest,
}: {
  readonly requestedAvalState: AvalHeroState
  readonly selectedPath: HeroPath | null
  readonly routeRequest: ChoiceBridgeRouteRequest | null
  readonly followOnRequest: ChoiceBridgeRouteRequest | null
}): AvalHeroState {
  if (
    requestedAvalState === 'choice' &&
    selectedPath !== null &&
    routeRequest !== null &&
    followOnRequest !== null &&
    routeRequest.generation === followOnRequest.generation &&
    routeRequest.sequence === followOnRequest.sequence &&
    routeRequest.path === followOnRequest.path &&
    selectedPath === followOnRequest.path
  ) {
    return followOnRequest.path
  }

  return requestedAvalState
}
