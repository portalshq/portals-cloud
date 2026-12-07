// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AvalReactInstance } from '@pixel-point/aval-react'
import { AvalPlaybackDebugPanel } from '@/components/interactive/AvalPlaybackDebugPanel'
import type { AvalHeroState } from './hero-state'
import { isAvalPlaybackDebugEnabled } from './hero-playback-debug'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

function createAvalStatus(overrides: Record<string, unknown> = {}) {
  return {
    isTransitioning: false,
    lastError: null,
    mounted: true,
    readiness: 'interactiveReady',
    readyFor: vi.fn((stateName: string) => stateName !== 'shield'),
    requestedState: 'world',
    stateNames: ['idle', 'world', 'choice', 'sword', 'shield', 'module.extra'],
    visualState: 'world',
    ...overrides,
  } as unknown as Pick<
    AvalReactInstance,
    | 'isTransitioning'
    | 'lastError'
    | 'mounted'
    | 'readiness'
    | 'readyFor'
    | 'requestedState'
    | 'stateNames'
    | 'visualState'
  >
}

function renderDebugPanel({
  aval = createAvalStatus(),
  controllerReady = true,
  phase = 'world',
  path = null,
  queuedDebugState = null,
  onStartAtState = vi.fn(),
}: {
  readonly aval?: ReturnType<typeof createAvalStatus>
  readonly controllerReady?: boolean
  readonly phase?: 'boot' | AvalHeroState
  readonly path?: 'sword' | 'shield' | null
  readonly queuedDebugState?: AvalHeroState | null
  readonly onStartAtState?: (state: AvalHeroState) => void
} = {}) {
  act(() => {
    root.render(
      createElement(AvalPlaybackDebugPanel, {
        aval,
        controllerReady,
        phase,
        path,
        queuedDebugState,
        onStartAtState,
      }),
    )
  })
  return { aval, onStartAtState }
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Aval playback debug panel', () => {
  it.each([
    ['development', 'true', true],
    ['development', 'false', false],
    ['production', 'true', false],
    ['test', 'true', false],
    ['development', undefined, false],
  ] as const)(
    'enables only for NODE_ENV=%s and NEXT_PUBLIC_AVAL_DEBUG=%s',
    (nodeEnvironment, publicDebugFlag, expected) => {
      expect(isAvalPlaybackDebugEnabled(nodeEnvironment, publicDebugFlag)).toBe(
        expected,
      )
    },
  )

  it('defaults to disabled in the Vitest environment', () => {
    expect(isAvalPlaybackDebugEnabled()).toBe(false)
  })

  it('shows an unready player without module states or controller state', () => {
    renderDebugPanel({
      aval: createAvalStatus({
        mounted: false,
        readiness: 'unready',
        requestedState: null,
        stateNames: [],
        visualState: null,
      }),
      phase: 'sword',
      path: 'shield',
    })

    expect(container.textContent).toContain('unready')
    expect(container.textContent).toContain('sword / shield')
    expect(container.textContent).toContain('Waiting for Aval state graph')
    expect(container.textContent).toContain('none')
    expect(container.querySelector('select')?.disabled).toBe(true)
  })

  it('shows live module/controller state and every module-reported state', () => {
    renderDebugPanel({
      aval: createAvalStatus({
        isTransitioning: true,
        readiness: 'interactiveReady',
        requestedState: 'sword',
        visualState: 'choice',
      }),
    })

    expect(container.textContent).toContain('Controller')
    expect(container.textContent).toContain('Requested')
    expect(container.textContent).toContain('sword')
    expect(container.textContent).toContain('choice')
    expect(
      container.querySelector('option[value="module.extra"]')?.disabled,
    ).toBe(true)
    expect(container.querySelector('option[value="sword"]')?.disabled).toBe(
      false,
    )
    expect(container.querySelector('option[value="shield"]')?.disabled).toBe(
      true,
    )
  })

  it('shows the debug state queued behind the current body', () => {
    renderDebugPanel({ queuedDebugState: 'sword' })

    expect(container.textContent).toContain('Queued')
    expect(container.textContent).toContain('sword')
  })

  it('starts a supported, reachable state through the supplied controller callback', () => {
    const onStartAtState = vi.fn()
    const debugTrace = vi
      .spyOn(console, 'trace')
      .mockImplementation(() => undefined)
    renderDebugPanel({ onStartAtState })
    const stateSelect = container.querySelector('select')

    expect(stateSelect).not.toBeNull()
    act(() => {
      stateSelect!.value = 'sword'
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(onStartAtState).toHaveBeenCalledWith('sword')
    expect(debugTrace).toHaveBeenCalledOnce()
  })

  it('ignores the select placeholder without changing the panel status', () => {
    const onStartAtState = vi.fn()
    renderDebugPanel({ onStartAtState })
    const stateSelect = container.querySelector('select')

    act(() => {
      stateSelect!.value = ''
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(onStartAtState).not.toHaveBeenCalled()
    expect(container.querySelector('[role="status"]')).toBeNull()
  })

  it('surfaces a route that became unavailable before selection', () => {
    const aval = createAvalStatus({
      readyFor: vi.fn(() => false),
    })
    const onStartAtState = vi.fn()
    renderDebugPanel({ aval, onStartAtState })
    const stateSelect = container.querySelector('select')

    act(() => {
      stateSelect!.value = 'sword'
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(onStartAtState).not.toHaveBeenCalled()
    expect(container.textContent).toContain(
      'Aval has no available route to "sword"',
    )
  })

  it('rejects unsupported module states and waits for controller hydration', () => {
    const onStartAtState = vi.fn()
    renderDebugPanel({ onStartAtState })
    const stateSelect = container.querySelector('select')

    act(() => {
      stateSelect!.value = 'module.extra'
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(container.textContent).toContain(
      'not supported by the hero controller',
    )
    expect(onStartAtState).not.toHaveBeenCalled()

    act(() => {
      root.render(
        createElement(AvalPlaybackDebugPanel, {
          aval: createAvalStatus(),
          controllerReady: false,
          phase: 'boot',
          path: null,
          onStartAtState,
        }),
      )
    })
    const bootStateSelect = container.querySelector('select')
    expect(bootStateSelect?.disabled).toBe(true)
    act(() => {
      bootStateSelect!.value = 'sword'
      bootStateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(container.textContent).toContain('still initializing')
  })

  it('does not start a state that is already visibly active', () => {
    const onStartAtState = vi.fn()
    renderDebugPanel({
      aval: createAvalStatus({
        requestedState: 'sword',
        visualState: 'sword',
        stateNames: ['sword'],
        readyFor: vi.fn(() => true),
      }),
      onStartAtState,
    })
    const stateSelect = container.querySelector('select')

    act(() => {
      stateSelect!.value = 'sword'
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(onStartAtState).not.toHaveBeenCalled()
    expect(container.textContent).toContain('is already visible')
  })

  it('allows the current destination to be selected while its transition is active', () => {
    const onStartAtState = vi.fn()
    vi.spyOn(console, 'trace').mockImplementation(() => undefined)
    renderDebugPanel({
      aval: createAvalStatus({
        isTransitioning: true,
        requestedState: 'sword',
        visualState: 'sword',
        stateNames: ['sword'],
        readyFor: vi.fn(() => true),
      }),
      onStartAtState,
    })
    const stateSelect = container.querySelector('select')

    act(() => {
      stateSelect!.value = 'sword'
      stateSelect!.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(onStartAtState).toHaveBeenCalledWith('sword')
  })

  it('shows a fatal runtime failure code', () => {
    renderDebugPanel({
      aval: createAvalStatus({
        lastError: { failure: { code: 'unsupported-browser' } },
      }),
    })

    expect(container.textContent).toContain('unsupported-browser')
  })
})
