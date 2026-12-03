'use client'

import {
  Component,
  lazy,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import type { AvalVisualStateChangeDetail } from '@pixel-point/aval-react'
import type { HeroPath, HeroPhase } from '@/lib/interactive/hero-state'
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
  readonly scene?: HeroMotionScene
  readonly onVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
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

function HeroMotionContent({
  phase,
  path,
  scene = 'story',
  onVisualStateChange,
  onFatalError,
}: HeroMotionProps) {
  const sources = scene === 'idle' ? idleSources : storySources
  if (!sources) {
    return <HeroIdleVideo />
  }

  return (
    <Suspense fallback={<HeroMotionLoading />}>
      <AvalHeroMotion
        sources={sources}
        phase={phase}
        path={path}
        onVisualStateChange={onVisualStateChange}
        onFatalError={onFatalError}
      />
    </Suspense>
  )
}

export function HeroMotionSlot(props: HeroMotionProps) {
  return (
    <HeroMotionErrorBoundary {...props}>
      <HeroMotionContent {...props} />
    </HeroMotionErrorBoundary>
  )
}
