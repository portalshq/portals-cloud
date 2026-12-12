// @vitest-environment jsdom
import { createElement, act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import { InteractiveHero } from '@/components/interactive/CinematicHero'
import {
  HERO_PATH_STORAGE_KEY,
  heroPhaseToAvalState,
  type HeroPath,
  type HeroPhase,
} from './hero-state'

vi.mock('@/components/CTAButton', () => ({
  CTAButton: ({ children }: { children: React.ReactNode }) => createElement('span', null, children),
}))
vi.mock('@/components/interactive/HeroMotion', () => ({
  HeroMotionSlot: ({
    phase,
    path,
    avalState = heroPhaseToAvalState(phase, path),
    onVisualStateChange,
  }: {
    phase: HeroPhase
    path: HeroPath | null
    avalState?: string
    onVisualStateChange?: (detail: { readonly to: string }) => void
  }) => {
    useEffect(() => {
      onVisualStateChange?.({ to: avalState })
    }, [avalState, onVisualStateChange, path, phase])

    return createElement('div', {
      'data-player-phase': phase,
      'data-player-aval-state': avalState,
    })
  },
}))

let notify: (visible: boolean) => void
let container: HTMLDivElement
let root: ReturnType<typeof createRoot> | null
let setActive: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers()
  sessionStorage.clear()
  setActive = vi.fn()
  window.__sagaDarkVoidTheme = { setActive }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) {
      notify = (visible) => callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    }
    observe() {}
    disconnect() {}
  })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  if (root) {
    act(() => root?.unmount())
    root = null
  }
  container.remove()
  delete window.__sagaDarkVoidTheme
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('hero-driven Dark Void theme', () => {
  it('pins Dark Void once the story scene leaves idle and releases it on unmount', () => {
    act(() => root?.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene: 'story' }) })))
    act(() => notify(true))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    expect(setActive).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(8_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('world')
    expect(setActive).toHaveBeenCalledTimes(1)
    expect(setActive).toHaveBeenLastCalledWith(true)

    act(() => vi.advanceTimersByTime(30_000))
    expect(setActive).toHaveBeenCalledTimes(1)

    act(() => root?.unmount())
    root = null
    expect(setActive).toHaveBeenLastCalledWith(false)
    expect(setActive).toHaveBeenCalledTimes(2)
  })

  it('never pins Dark Void for the idle-only scene', () => {
    act(() => root?.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene: 'idle' }) })))
    act(() => notify(true))
    act(() => vi.advanceTimersByTime(30_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    expect(setActive).not.toHaveBeenCalled()
  })

  it('pins Dark Void immediately when a persisted path resumes the story', () => {
    sessionStorage.setItem(HERO_PATH_STORAGE_KEY, 'sword')
    act(() => root?.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene: 'story' }) })))
    act(() => notify(true))
    const playerPhase = container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')
    expect(playerPhase === 'idle' || playerPhase === 'boot').toBe(false)
    expect(setActive).toHaveBeenCalledTimes(1)
    expect(setActive).toHaveBeenLastCalledWith(true)
  })
})
