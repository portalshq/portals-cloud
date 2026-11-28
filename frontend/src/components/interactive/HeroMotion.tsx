'use client'

import {
  Component,
  lazy,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import type { HeroPath, HeroPhase } from '@/lib/interactive/hero-state'
import { configuredHeroAvalSources } from './heroMediaConfig'
import { HeroMotionPlaceholder } from './HeroMotionPlaceholder'

const AvalHeroMotion = lazy(async () => {
  const module = await import('./AvalHeroMotion')
  return { default: module.AvalHeroMotion }
})

type HeroMotionProps = {
  readonly phase: HeroPhase
  readonly path: HeroPath | null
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
  }

  override render(): ReactNode {
    if (this.state.failed) {
      return (
        <>
          <HeroMotionPlaceholder
            phase={this.props.phase}
            path={this.props.path}
            unavailable
          />
          <p className="sr-only" role="status">
            Interactive motion is unavailable. The story choices remain usable.
          </p>
        </>
      )
    }

    return this.props.children
  }
}

function HeroMotionContent({ phase, path }: HeroMotionProps) {
  const sources = configuredHeroAvalSources()

  if (!sources) {
    return <HeroMotionPlaceholder phase={phase} path={path} />
  }

  return (
    <Suspense fallback={<HeroMotionPlaceholder phase={phase} path={path} />}>
      <AvalHeroMotion sources={sources} phase={phase} path={path} />
    </Suspense>
  )
}

export function HeroMotionSlot({ phase, path }: HeroMotionProps) {
  return (
    <HeroMotionErrorBoundary phase={phase} path={path}>
      <HeroMotionContent phase={phase} path={path} />
    </HeroMotionErrorBoundary>
  )
}
