'use client'

import { useCallback, useState } from 'react'
import {
  useAval,
  type AvalErrorDetail,
  type AvalSources as AvalRuntimeSources,
  type AvalVisualStateChangeDetail,
} from '@pixel-point/aval-react'
import {
  heroPhaseToAvalState,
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
  phase,
  path,
  onVisualStateChange,
  onDebugStateSelect,
  onReady,
  onFatalError,
}: {
  readonly sources: AvalRuntimeSources
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly onVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
  readonly onDebugStateSelect?: (state: AvalHeroState) => void
  readonly onReady?: () => void
  readonly onFatalError?: () => void
}) {
  const [fatalFailureCode, setFatalFailureCode] = useState<string | null>(null)
  const avalState = heroPhaseToAvalState(phase, path)
  const showDebugPanel =
    isAvalPlaybackDebugEnabled() && onDebugStateSelect !== undefined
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
    state: avalState,
    autoplay: true,
    autoBind: false,
    motion: 'auto',
    fit: 'contain',
    onReady: handleReady,
    onVisualStateChange: handleVisualStateChange,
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
          onStartAtState={onDebugStateSelect}
        />
      ) : null}
    </>
  )
}
