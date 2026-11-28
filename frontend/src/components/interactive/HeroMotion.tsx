'use client'

import { lazy, Suspense } from 'react'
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

export function HeroMotionSlot({ phase, path }: HeroMotionProps) {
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
