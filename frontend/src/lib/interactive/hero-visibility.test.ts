// @vitest-environment jsdom
import { createElement, act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import { InteractiveHero } from '@/components/interactive/CinematicHero'
import {
  HERO_PHASE_DURATIONS_MS,
  heroPhaseToAvalState,
  type HeroPath,
  type HeroPhase,
} from './hero-state'

let deferAvalVisualStateChange = false
let emitDeferredAvalVisualStateChange: (() => void) | null = null
let failAvalMotion = false
let reducedMotion = false

vi.mock('@/components/CTAButton', () => ({
  CTAButton: ({ children }: { children: React.ReactNode }) => createElement('span', null, children),
}))
vi.mock('@/components/interactive/HeroMotion', () => ({
  HeroMotionSlot: ({
    phase,
    path,
    avalState = heroPhaseToAvalState(phase, path),
    onVisualStateChange,
    onFatalError,
  }: {
    phase: HeroPhase
    path: HeroPath | null
    avalState?: string
    onVisualStateChange?: (detail: { readonly to: string }) => void
    onFatalError?: () => void
  }) => {
    useEffect(() => {
      if (failAvalMotion) onFatalError?.()
    }, [onFatalError])

    useEffect(() => {
      if (failAvalMotion) return
      const publishVisualState = () =>
        onVisualStateChange?.({ to: avalState })
      if (deferAvalVisualStateChange) {
        emitDeferredAvalVisualStateChange = publishVisualState
        return
      }
      publishVisualState()
    }, [avalState, onVisualStateChange, path, phase])

    return createElement('div', {
      'data-player-phase': phase,
      'data-player-aval-state': avalState,
    })
  },
}))

let notify: (visible: boolean) => void
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.useFakeTimers()
  deferAvalVisualStateChange = false
  emitDeferredAvalVisualStateChange = null
  failAvalMotion = false
  reducedMotion = false
  sessionStorage.clear()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({
    matches: reducedMotion,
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
  it.each(['sword', 'shield'])(
    'opens the %s outcome on click when Aval cannot play',
    (path) => {
      failAvalMotion = true
      act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero) })))
      act(() => notify(true))

      const option = container.querySelector<HTMLButtonElement>(`[data-option="${path}"]`)
      expect(option?.matches(':enabled')).toBe(true)
      act(() => option?.click())

      const outcome = container.querySelector(`[data-outcome-path="${path}"]`)
      expect(outcome?.getAttribute('data-outcome-visible')).toBe('true')
      expect(outcome?.textContent).toContain('You joined')
      expect(container.querySelector('main')?.dataset.heroPath).toBe(path)
    },
  )

  it.each([false, true])(
    'resolves to Sword without marking either choice as voted (reduced motion: %s)',
    (prefersReducedMotion) => {
      reducedMotion = prefersReducedMotion
      failAvalMotion = true
      act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero) })))
      act(() => notify(true))

      expect(container.querySelectorAll('button[aria-pressed="false"]')).toHaveLength(2)
      expect(container.querySelector('main')?.dataset.heroPath).toBeUndefined()
      act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.choice ?? 0))

      const outcome = container.querySelector('[data-outcome-path="sword"]')
      expect(outcome?.getAttribute('data-outcome-visible')).toBe('true')
      expect(outcome?.textContent).toContain('Sword 121')
      expect(outcome?.textContent).not.toContain('You joined')
      expect(container.querySelectorAll('button[aria-pressed="true"]')).toHaveLength(0)
      expect(container.querySelector('main')?.dataset.heroPath).toBe('sword')
    },
  )

  it('shows the automatic Sword outcome while Aval is still in the world-to-choice bridge', () => {
    act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero) })))
    act(() => notify(true))
    act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.idle ?? 0))
    act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.world ?? 0))

    const sword = container.querySelector('[data-option="sword"]')
    expect(sword?.matches(':enabled')).toBe(true)
    expect(sword?.getAttribute('data-selected')).toBe('false')

    deferAvalVisualStateChange = true
    act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.choice ?? 0))

    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('choice')
    expect(sword?.matches(':disabled')).toBe(true)
    expect(sword?.getAttribute('data-selected')).toBe('false')
    const outcome = container.querySelector('[data-outcome-path="sword"]')
    expect(outcome?.getAttribute('data-outcome-visible')).toBe('true')
    expect(outcome?.textContent).toContain('Sword 121')
    expect(outcome?.textContent).not.toContain('You joined')
  })

  it('starts and advances the interactive showcase only while visible', () => {
    act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { embedded: true }) })))
    act(() => vi.advanceTimersByTime(20_000))
    expect(container.querySelector('[data-player-phase]')).toBeNull()
    const decisionPanel = container.querySelector('[data-decision-visible]')
    expect(decisionPanel?.getAttribute('aria-hidden')).toBe('true')
    expect(decisionPanel?.querySelector('fieldset')?.disabled).toBe(true)
    expect(container.querySelector('[data-outcome-path]')).toBeNull()
    act(() => notify(true))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    act(() => vi.advanceTimersByTime(8_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('world')
    act(() => vi.advanceTimersByTime(8_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('choice')
    expect(container.querySelector('[data-decision-visible]')).toBe(decisionPanel)
    expect(decisionPanel?.getAttribute('aria-hidden')).toBe('false')
    const choiceFieldset = container.querySelector('fieldset')
    const choiceOptionsBeforeSelection = container.querySelector<HTMLElement>(
      '[data-choice-options="true"]',
    )
    expect(choiceFieldset).not.toBeNull()
    const audienceVoteHint = choiceFieldset?.querySelector('p')
    expect(audienceVoteHint?.textContent).toBe('Audience vote')
    expect(choiceOptionsBeforeSelection?.dataset.choiceClosed).toBe('false')
    expect(container.querySelector('[data-outcome-path]')).toBeNull()

    deferAvalVisualStateChange = true
    act(() => choiceFieldset?.querySelector<HTMLButtonElement>('button')?.click())
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('choice')
    expect(container.querySelector('fieldset')).toBe(choiceFieldset)
    expect((choiceFieldset as HTMLFieldSetElement).disabled).toBe(true)
    expect(choiceFieldset?.querySelector('p')).toBe(audienceVoteHint)
    expect(container.querySelector('[data-option="sword"][aria-pressed="true"]')).not.toBeNull()
    expect(container.querySelector('[data-player-aval-state]')?.getAttribute('data-player-aval-state')).toBe('world')
    expect(choiceOptionsBeforeSelection?.dataset.choiceClosed).toBe('false')
    const preparedOutcome = container.querySelector<HTMLElement>('[data-outcome-path="sword"]')
    expect(preparedOutcome?.dataset.outcomeVisible).toBe('false')
    expect(preparedOutcome?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('[data-choice-options="true"]')).toBe(
      choiceOptionsBeforeSelection,
    )

    expect(emitDeferredAvalVisualStateChange).toBeTypeOf('function')
    act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.choice ?? 0))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('choice')
    expect(container.querySelector('[data-player-aval-state]')?.getAttribute('data-player-aval-state')).toBe('choice')
    const publishDeferredVisualState = emitDeferredAvalVisualStateChange
    expect(publishDeferredVisualState).toBeTypeOf('function')
    deferAvalVisualStateChange = false
    emitDeferredAvalVisualStateChange = null
    act(() => publishDeferredVisualState?.())
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('sword')
    expect(container.querySelector('fieldset')).toBe(choiceFieldset)
    expect((choiceFieldset as HTMLFieldSetElement).disabled).toBe(true)
    expect(choiceFieldset?.querySelector('p')).toBe(audienceVoteHint)
    const choiceOptions = container.querySelector<HTMLElement>(
      '[data-choice-options="true"]',
    )
    expect(choiceOptions?.dataset.choiceClosed).toBe('true')
    expect(choiceOptions?.dataset.selectedPath).toBe('sword')
    expect(choiceFieldset?.dataset.choiceVisible).toBe('false')
    const outcome = container.querySelector<HTMLElement>('[data-outcome-path="sword"]')
    expect(outcome).toBe(preparedOutcome)
    expect(outcome?.dataset.outcomeVisible).toBe('true')
    expect(outcome?.getAttribute('aria-hidden')).toBe('false')
    expect(decisionPanel?.contains(outcome)).toBe(true)

    act(() => vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.sword ?? 0))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('sword.aftermath')
    expect(container.querySelector('[data-choice-options="true"]')).toBe(
      choiceOptionsBeforeSelection,
    )
    expect(container.querySelector('[data-outcome-path="sword"]')).not.toBeNull()
    act(() => notify(false))
    act(() => vi.advanceTimersByTime(20_000))
    expect(container.querySelector('[data-player-phase]')).toBeNull()
    act(() => notify(true))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('sword.aftermath')
  })

  it.each([
    {
      path: 'sword' as const,
      aftermathPhase: 'sword.aftermath' as const,
      endPhase: 'sword.end' as const,
      transformingCopy: 'The path of the sword.',
      finalCopy: 'Our hero gazes into the mouth of danger.',
    },
    {
      path: 'shield' as const,
      aftermathPhase: 'shield.aftermath' as const,
      endPhase: 'shield.end' as const,
      transformingCopy: 'The path of the shield.',
      finalCopy: 'Artie joins the village guard.',
    },
  ])(
    'shows the $path transformation copy before its final consequence copy',
    ({ path, aftermathPhase, endPhase, transformingCopy, finalCopy }) => {
      act(() =>
        root.render(
          createElement(HeroPathRoot, {
            children: createElement(InteractiveHero, { embedded: true }),
          }),
        ),
      )
      act(() => notify(true))
      act(() =>
        vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.idle ?? 0),
      )
      act(() =>
        vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.world ?? 0),
      )
      expect(
        container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase'),
      ).toBe('choice')

      act(() =>
        container
          .querySelector<HTMLButtonElement>(`[data-option="${path}"]`)
          ?.click(),
      )
      act(() =>
        vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS.choice ?? 0),
      )

      const outcome = container.querySelector<HTMLElement>(
        `[data-outcome-path="${path}"]`,
      )
      expect(
        container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase'),
      ).toBe(path)
      expect(outcome?.dataset.outcomeVisible).toBe('true')
      expect(outcome?.textContent).toContain(transformingCopy)
      expect(outcome?.textContent).not.toContain(finalCopy)

      act(() =>
        vi.advanceTimersByTime(HERO_PHASE_DURATIONS_MS[path] ?? 0),
      )
      expect(
        container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase'),
      ).toBe(`${path}.aftermath`)
      expect(outcome?.textContent).toContain(transformingCopy)
      expect(outcome?.textContent).not.toContain(finalCopy)

      act(() =>
        vi.advanceTimersByTime(
          HERO_PHASE_DURATIONS_MS[aftermathPhase] ?? 0,
        ),
      )
      expect(
        container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase'),
      ).toBe(`${path}.end`)
      expect(outcome?.textContent).toContain(finalCopy)
      expect(outcome?.textContent).not.toContain(transformingCopy)
    },
  )

  it('keeps the hero idle without interactive controls or story transitions', () => {
    act(() => root.render(createElement(HeroPathRoot, { children: createElement(InteractiveHero, { scene: 'idle' }) })))
    act(() => notify(true))
    act(() => vi.advanceTimersByTime(30_000))
    expect(container.querySelector('[data-player-phase]')?.getAttribute('data-player-phase')).toBe('idle')
    expect(container.querySelector('fieldset')).toBeNull()
    expect(sessionStorage.length).toBe(0)
  })
})
