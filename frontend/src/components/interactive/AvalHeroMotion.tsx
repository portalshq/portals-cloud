'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  useAval,
  type AvalErrorDetail,
  type AvalSources as AvalRuntimeSources,
} from '@pixel-point/aval-react'
import {
  heroPhaseToAvalState,
  isExpectedAvalAbortError,
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import { HeroMotionPlaceholder } from './HeroMotionPlaceholder'
import styles from './InteractiveHero.module.css'

export function AvalHeroMotion({
  sources,
  phase,
  path,
}: {
  readonly sources: AvalRuntimeSources
  readonly phase: HeroPhase
  readonly path: HeroPath | null
}) {
  const [fatalFailureCode, setFatalFailureCode] = useState<string | null>(null)
  const avalState = heroPhaseToAvalState(phase)
  const handleError = useCallback((detail: Readonly<AvalErrorDetail>) => {
    if (!detail.fatal) {
      return
    }

    setFatalFailureCode(detail.failure.code)
    console.error('[homepage-hero] Aval entered a fatal fallback state.', {
      failureCode: detail.failure.code,
      operation: detail.failure.operation,
    })
  }, [])

  const { aval, AvalComponent } = useAval({
    sources,
    state: 'idle',
    autoplay: true,
    autoBind: false,
    motion: 'auto',
    fit: 'contain',
    onError: handleError,
  })

  useEffect(() => {
    if (
      fatalFailureCode ||
      !aval.mounted ||
      !aval.readyFor(avalState) ||
      aval.requestedState === avalState
    ) {
      return
    }

    let active = true
    void aval.setState(avalState).catch((error: unknown) => {
      if (isExpectedAvalAbortError(error)) {
        return
      }
      if (active) {
        console.error('[homepage-hero] Aval state transition failed.', {
          error,
          requestedState: avalState,
        })
      }
    })

    return () => {
      active = false
    }
  }, [aval, avalState, fatalFailureCode])

  if (fatalFailureCode) {
    return (
      <>
        <HeroMotionPlaceholder phase={phase} path={path} unavailable />
        <p className="sr-only" role="status">
          Interactive motion is unavailable. The story choices remain usable.
        </p>
      </>
    )
  }

  return (
    <AvalComponent
      className={styles.avalPlayer}
      width={960}
      height={960}
      aria-hidden
    />
  )
}
