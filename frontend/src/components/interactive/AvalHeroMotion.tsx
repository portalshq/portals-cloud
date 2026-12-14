'use client'

import { useCallback, useRef, useState } from 'react'
import {
  useAval,
  type AvalErrorDetail,
  type AvalRequestedStateChangeDetail,
  type AvalSources as AvalRuntimeSources,
  type AvalTransitionDetail,
  type AvalVisualStateChangeDetail,
} from '@pixel-point/aval-react'
import {
  choiceBridgeFollowOnForTransitionStart,
  choiceBridgeRouteRequestForStateChange,
  resolveChoiceBridgePlaybackState,
  type ChoiceBridgeRouteRequest,
} from '@/lib/interactive/aval-choice-follow-on'
import {
  type AvalHeroState,
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import { isAvalPlaybackDebugEnabled } from '@/lib/interactive/hero-playback-debug'
import { AvalPlaybackDebugPanel } from './AvalPlaybackDebugPanel'
import { HeroIdleVideo } from './HeroMotionFallback'
import styles from './InteractiveHero.module.css'

export function AvalHeroMotion({
  sources,
  avalState,
  phase,
  path,
  pendingDebugState,
  onVisualStateChange,
  onTransitionStart,
  onDebugStateSelect,
  onReady,
  onFatalError,
}: {
  readonly sources: AvalRuntimeSources
  readonly avalState: AvalHeroState
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly pendingDebugState: AvalHeroState | null
  readonly onVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
  readonly onTransitionStart?: (
    detail: Readonly<AvalTransitionDetail>,
  ) => void
  readonly onDebugStateSelect?: (state: AvalHeroState) => void
  readonly onReady?: () => void
  readonly onFatalError?: () => void
}) {
  const [fatalFailureCode, setFatalFailureCode] = useState<string | null>(null)
  const choiceRouteRequestRef = useRef<ChoiceBridgeRouteRequest | null>(null)
  const [choiceRouteRequest, setChoiceRouteRequest] =
    useState<ChoiceBridgeRouteRequest | null>(null)
  const [choiceFollowOnRequest, setChoiceFollowOnRequest] =
    useState<ChoiceBridgeRouteRequest | null>(null)
  const showDebugPanel =
    isAvalPlaybackDebugEnabled() && onDebugStateSelect !== undefined
  const handleRequestedStateChange = useCallback(
    (detail: Readonly<AvalRequestedStateChangeDetail>) => {
      const nextChoiceRouteRequest = choiceBridgeRouteRequestForStateChange({
        requestedAvalState: avalState,
        controllerPhase: phase,
        selectedPath: path,
        stateChangeTo: detail.to,
        stateChangeSequence: detail.sequence,
        stateChangeGeneration: detail.generation,
      })
      if (!nextChoiceRouteRequest) {
        return
      }

      choiceRouteRequestRef.current = nextChoiceRouteRequest
      setChoiceRouteRequest(nextChoiceRouteRequest)
      if (showDebugPanel) {
        console.debug('[homepage-hero:aval-debug] Choice bridge request armed.', {
          detail,
          nextChoiceRouteRequest,
          phase,
          path,
          requestedState: avalState,
        })
      }
    },
    [avalState, path, phase, showDebugPanel],
  )
  const handleTransitionStart = useCallback(
    (detail: Readonly<AvalTransitionDetail>) => {
      onTransitionStart?.(detail)
      const nextChoiceFollowOnRequest = choiceBridgeFollowOnForTransitionStart({
        transitionEdge: detail.edge,
        transitionSequence: detail.sequence,
        transitionGeneration: detail.generation,
        routeRequest: choiceRouteRequestRef.current,
      })
      if (!nextChoiceFollowOnRequest) {
        return
      }

      setChoiceFollowOnRequest(nextChoiceFollowOnRequest)
      if (showDebugPanel) {
        console.debug(
          '[homepage-hero:aval-debug] Queueing the selected path as a choice follow-on.',
          {
            detail,
            nextChoiceFollowOnRequest,
            phase,
            path,
            requestedState: avalState,
          },
        )
      }
    },
    [avalState, onTransitionStart, path, phase, showDebugPanel],
  )
  const playbackAvalState = resolveChoiceBridgePlaybackState({
    requestedAvalState: avalState,
    selectedPath: path,
    routeRequest: choiceRouteRequest,
    followOnRequest: choiceFollowOnRequest,
  })
  const handleVisualStateChange = useCallback(
    (detail: Readonly<AvalVisualStateChangeDetail>) => {
      if (showDebugPanel) {
        console.debug('[homepage-hero:aval-debug] Visual state changed.', {
          detail,
          phase,
          path,
          requestedState: avalState,
        })
      }
      onVisualStateChange?.(detail)
    },
    [avalState, onVisualStateChange, path, phase, showDebugPanel],
  )
  const handleReady = useCallback(() => onReady?.(), [onReady])
  const handleError = useCallback(
    (detail: Readonly<AvalErrorDetail>) => {
      if (!detail.fatal) {
        if (showDebugPanel) {
          console.debug('[homepage-hero:aval-debug] Non-fatal runtime error.', {
            failureCode: detail.failure.code,
            operation: detail.failure.operation,
          })
        }
        return
      }

      setFatalFailureCode(detail.failure.code)
      console.error('[homepage-hero] Aval entered a fatal fallback state.', {
        failureCode: detail.failure.code,
        operation: detail.failure.operation,
      })
      onFatalError?.()
    },
    [onFatalError, showDebugPanel],
  )

  const { aval, AvalComponent } = useAval({
    sources,
    state: playbackAvalState,
    autoplay: true,
    autoBind: false,
    motion: 'auto',
    fit: 'cover',
    onReady: handleReady,
    onRequestedStateChange: handleRequestedStateChange,
    onVisualStateChange: handleVisualStateChange,
    onTransitionStart: handleTransitionStart,
    onError: handleError,
  })

  if (fatalFailureCode) {
    return (
      <>
        <HeroIdleVideo />
        <p className="sr-only" role="status">
          Interactive motion is unavailable. The story choices remain usable.
        </p>
      </>
    )
  }

  return (
    <>
      <AvalComponent className={styles.avalPlayer} aria-hidden />
      {showDebugPanel ? (
        <AvalPlaybackDebugPanel
          aval={aval}
          controllerReady={phase !== 'boot'}
          phase={phase}
          path={path}
          queuedDebugState={pendingDebugState}
          onStartAtState={onDebugStateSelect}
        />
      ) : null}
    </>
  )
}
