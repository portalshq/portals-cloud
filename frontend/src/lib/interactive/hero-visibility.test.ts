// @vitest-environment jsdom
import { createElement, act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import { InteractiveHero } from '@/components/interactive/CinematicHero'
import {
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
    onVisualStateChange,
  }: {
    phase: HeroPhase
    path: HeroPath | null
    onVisualStateChange?: (detail: { readonly to: string }) => void
  }) => {
    useEffect(() => {
      onVisualStateChange?.({ to: heroPhaseToAvalState(phase, path) })
    }, [onVisualStateChange, path, phase])

    return createElement('div', { 'data-player-phase': phase })
  },
}))

let notify: (visible: boolean) => void
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.useFakeTimers()
  sessionStorage.clear()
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
  act(() => root.unmount())
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Aval hero visibility', () => {
  it('starts and advances the interactive showcase only while visible', () => {
    act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { embedded: true }) })))
    act(() => vi.advanceTimersByTime(20_000))
    expect(container.querySelector('[data-player-phase]')).toBeNull()
    act(() => notify(true))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    act(() => vi.advanceTimersByTime(8_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('world')
    act(() => vi.advanceTimersByTime(8_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('choice')
    expect(container.querySelector('fieldset')).not.toBeNull()
    act(() => container.querySelector<HTMLButtonElement>('fieldset button')?.click())
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('sword')
    act(() => notify(false))
    act(() => vi.advanceTimersByTime(20_000))
    expect(container.querySelector('[data-player-phase]')).toBeNull()
    act(() => notify(true))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('sword')
  })

  it('keeps the hero idle without interactive controls or story transitions', () => {
    act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene: 'idle' }) })))
    act(() => notify(true))
    act(() => vi.advanceTimersByTime(30_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    expect(container.querySelector('fieldset')).toBeNull()
    expect(sessionStorage.length).toBe(0)
  })
})
