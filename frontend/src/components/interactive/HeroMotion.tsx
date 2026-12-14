'use client'

import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import type {
  AvalTransitionDetail,
  AvalVisualStateChangeDetail,
} from '@pixel-point/aval-react'
import {
  heroPhaseToAvalState,
  type AvalHeroState,
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import {
  HERO_AVAL_SOURCES,
  HERO_IDLE_AVAL_SOURCES,
  configuredHeroAvalSources,
} from './heroMediaConfig'
import { HeroIdleVideo, HeroMotionLoading } from './HeroMotionFallback'

const AvalHeroMotion = lazy(async () => {
  const module = await import('./AvalHeroMotion')
  return { default: module.AvalHeroMotion }
})

const storySources = configuredHeroAvalSources(HERO_AVAL_SOURCES)
const idleSources = configuredHeroAvalSources(HERO_IDLE_AVAL_SOURCES)

type HeroMotionScene = 'idle' | 'story'

type HeroMotionProps = {
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly avalState?: AvalHeroState
  readonly pendingDebugState?: AvalHeroState | null
  readonly scene?: HeroMotionScene
  readonly onVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
  readonly onTransitionStart?: (
    detail: Readonly<AvalTransitionDetail>,
  ) => void
  readonly onDebugStateSelect?: (state: AvalHeroState) => void
  readonly onFatalError?: () => void
}

type HeroMotionErrorBoundaryState = {
  readonly failed: boolean
}

class HeroMotionErrorBoundary extends Component<
  HeroMotionProps & { readonly children: ReactNode },
  HeroMotionErrorBoundaryState
> {
  override state: HeroMotionErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): HeroMotionErrorBoundaryState {
    return { failed: true }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(
      '[homepage-hero] Hero motion failed; using the static fallback.',
      {
        componentStack: errorInfo.componentStack,
        error,
      },
    )
    this.props.onFatalError?.()
  }

  override render(): ReactNode {
    if (this.state.failed) {
      return (
        <>
          <HeroIdleVideo />
          <p className="sr-only" role="status">
            Interactive motion is unavailable. The story choices remain usable.
          </p>
        </>
      )
    }

    return this.props.children
  }
}

export function HeroMotionSlot(props: HeroMotionProps) {
  const sources =
    (props.scene ?? 'story') === 'idle' ? idleSources : storySources
  const [loadPhase, setLoadPhase] = useState<'loading' | 'exiting' | 'ready'>(
    'loading',
  )
  const beginLoadingExit = useCallback(() => {
    setLoadPhase((current) => (current === 'loading' ? 'exiting' : current))
  }, [])
  const handleVisualStateChange = useCallback(
    (detail: Readonly<AvalVisualStateChangeDetail>) => {
      beginLoadingExit()
      props.onVisualStateChange?.(detail)
    },
    [beginLoadingExit, props.onVisualStateChange],
  )
  const handleFatalError = useCallback(() => {
    beginLoadingExit()
    props.onFatalError?.()
  }, [beginLoadingExit, props.onFatalError])

  if (!sources) {
    return <HeroIdleVideo />
  }

  return (
    <>
      {loadPhase !== 'ready' && (
        <HeroMotionLoading
          exiting={loadPhase === 'exiting'}
          onExitComplete={() => setLoadPhase('ready')}
        />
      )}
      {/* {(
        <HeroMotionLoading
          exiting={false}
          onExitComplete={() => {
            // noop
          }}
        />
      )} */}
      <HeroMotionErrorBoundary {...props} onFatalError={handleFatalError}>
        <Suspense fallback={null}>
          <AvalHeroMotion
            sources={sources}
            avalState={
              props.avalState ?? heroPhaseToAvalState(props.phase, props.path)
            }
            phase={props.phase}
            path={props.path}
            pendingDebugState={props.pendingDebugState ?? null}
            onReady={beginLoadingExit}
            onVisualStateChange={handleVisualStateChange}
            onTransitionStart={props.onTransitionStart}
            onDebugStateSelect={props.onDebugStateSelect}
            onFatalError={handleFatalError}
          />
        </Suspense>
      </HeroMotionErrorBoundary>
    </>
  )
}
