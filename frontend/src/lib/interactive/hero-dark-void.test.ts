// @vitest-environment jsdom
import { createElement, act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import { InteractiveHero } from '@/components/interactive/CinematicHero'
import {
  HERO_PATH_STORAGE_KEY,
  type HeroPath,
  type HeroPhase,
} from './hero-state'

vi.mock('@/components/CTAButton', () => ({
  CTAButton: ({ children }: { children: React.ReactNode }) => createElement('span', null, children),
}))

let reportVisualState: ((detail: { readonly to: string }) => void) | null = null
let reportFatalError: (() => void) | null = null

vi.mock('@/components/interactive/HeroMotion', () => ({
  HeroMotionSlot: ({
    phase,
    onVisualStateChange,
    onFatalError,
  }: {
    phase: HeroPhase
    path: HeroPath | null
    onVisualStateChange?: (detail: { readonly to: string }) => void
    onFatalError?: () => void
  }) => {
    reportVisualState = onVisualStateChange ?? null
    reportFatalError = onFatalError ?? null

    return createElement('div', {
      'data-player-phase': phase,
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
  reportVisualState = null
  reportFatalError = null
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

function renderHero(scene: 'story' | 'idle' = 'story') {
  act(() => root?.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene }) })))
  act(() => notify(true))
}

function playerPhase(): string | null {
  return container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase') ?? null
}

describe('hero-driven Dark Void theme', () => {
  it('keeps the bands while Aval presents idle, pins Dark Void once idle playback finishes, and releases on unmount', () => {
    renderHero()
    expect(playerPhase()).toBe('idle')
    expect(setActive).not.toHaveBeenCalled()

    // Aval has presented the idle body; the idle clip is still playing.
    act(() => reportVisualState?.({ to: 'idle' }))
    expect(setActive).not.toHaveBeenCalled()

    // The idle duration elapses and the controller requests the world state,
    // but Aval has not finished transitioning out of idle yet.
    act(() => vi.advanceTimersByTime(8_000))
    expect(playerPhase()).toBe('world')
    expect(setActive).not.toHaveBeenCalled()

    // Aval finishes the idle body and presents the world state.
    act(() => reportVisualState?.({ to: 'world' }))
    expect(setActive).toHaveBeenCalledTimes(1)
    expect(setActive).toHaveBeenLastCalledWith(true)

    act(() => vi.advanceTimersByTime(30_000))
    expect(setActive).toHaveBeenCalledTimes(1)

    act(() => root?.unmount())
    root = null
    expect(setActive).toHaveBeenLastCalledWith(false)
    expect(setActive).toHaveBeenCalledTimes(2)
  })

  it('does not pin Dark Void for a resumed path until Aval replays past idle', () => {
    sessionStorage.setItem(HERO_PATH_STORAGE_KEY, 'sword')
    renderHero()
    // A persisted path resumes at the world phase, but Aval restarts from its
    // authored idle state, so the bands must stay until playback leaves idle.
    expect(playerPhase()).toBe('world')
    expect(setActive).not.toHaveBeenCalled()

    act(() => reportVisualState?.({ to: 'idle' }))
    expect(setActive).not.toHaveBeenCalled()

    act(() => reportVisualState?.({ to: 'world' }))
    expect(setActive).toHaveBeenCalledTimes(1)
    expect(setActive).toHaveBeenLastCalledWith(true)
  })

  it('never pins Dark Void when motion fails fatally before playback', () => {
    renderHero()
    act(() => reportVisualState?.({ to: 'idle' }))
    expect(setActive).not.toHaveBeenCalled()

    // The fatal reducer force-marks the visual state as presented without any
    // playback; the bands must stay because the idle clip never finished.
    act(() => reportFatalError?.())
    act(() => vi.advanceTimersByTime(30_000))
    expect(setActive).not.toHaveBeenCalled()
  })

  it('never pins Dark Void for the idle-only scene', () => {
    renderHero('idle')
    act(() => vi.advanceTimersByTime(30_000))
    expect(playerPhase()).toBe('idle')
    expect(setActive).not.toHaveBeenCalled()
  })
})
