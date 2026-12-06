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
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import { HeroIdleVideo } from './HeroMotionFallback'
import styles from './InteractiveHero.module.css'

export function AvalHeroMotion({
  sources,
  phase,
  onVisualStateChange,
  onFatalError,
}: {
  readonly sources: AvalRuntimeSources
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly onVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
  readonly onFatalError?: () => void
}) {
  const [fatalFailureCode, setFatalFailureCode] = useState<string | null>(null)
  const avalState = heroPhaseToAvalState(phase, path)
  const handleError = useCallback(
    (detail: Readonly<AvalErrorDetail>) => {
      if (!detail.fatal) {
        return
      }

      setFatalFailureCode(detail.failure.code)
      console.error('[homepage-hero] Aval entered a fatal fallback state.', {
        failureCode: detail.failure.code,
        operation: detail.failure.operation,
      })
      onFatalError?.()
    },
    [onFatalError],
  )

  const { AvalComponent } = useAval({
    sources,
    state: avalState,
    autoplay: true,
    autoBind: false,
    motion: 'auto',
    fit: 'contain',
    onVisualStateChange,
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
    <AvalComponent className={styles.avalPlayer} aria-hidden />
  )
}
