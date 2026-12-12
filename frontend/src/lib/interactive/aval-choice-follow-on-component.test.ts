// @vitest-environment jsdom
import { createElement, act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  AvalRequestedStateChangeDetail,
  AvalTransitionDetail,
} from '@pixel-point/aval-react'
import { AvalHeroMotion } from '@/components/interactive/AvalHeroMotion'

const useAvalMock = vi.hoisted(() => vi.fn())

vi.mock('@pixel-point/aval-react', () => ({
  useAval: useAvalMock,
}))

type CapturedUseAvalOptions = {
  state: string
  onRequestedStateChange?: (
    detail: Readonly<AvalRequestedStateChangeDetail>,
  ) => void
  onTransitionStart?: (detail: Readonly<AvalTransitionDetail>) => void
}

let container: HTMLDivElement
let root: Root
let latestUseAvalOptions!: CapturedUseAvalOptions

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  useAvalMock.mockReset()
  useAvalMock.mockImplementation((options: CapturedUseAvalOptions) => {
    latestUseAvalOptions = options
    return {
      aval: {
        status: 'ready',
        requestedState: options.state,
        visualState: options.state,
        isTransitioning: false,
      },
      AvalComponent: () => createElement('div', { 'data-testid': 'aval-player' }),
    }
  })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

function renderHeroMotion() {
  act(() => {
    root.render(
      createElement(AvalHeroMotion, {
        sources: { h264: '/media/test.avl' },
        avalState: 'choice',
        phase: 'choice',
        path: 'sword',
        pendingDebugState: null,
      }),
    )
  })
}

function emitChoiceRouteRequest(sequence: number) {
  latestUseAvalOptions.onRequestedStateChange?.({
    generation: 2,
    from: 'world',
    to: 'choice',
    sequence,
  })
}

function emitWorldChoiceTransitionStart(sequence: number) {
  latestUseAvalOptions.onTransitionStart?.({
    generation: 2,
    edge: 'world.bridge.choice',
    from: 'world',
    to: 'choice',
    sequence,
  })
}

describe('AvalHeroMotion choice follow-on wiring', () => {
  it('passes the selected path to Aval after the matching world bridge starts', () => {
    renderHeroMotion()
    expect(latestUseAvalOptions.state).toBe('choice')

    act(() => emitChoiceRouteRequest(9))
    expect(latestUseAvalOptions.state).toBe('choice')

    act(() => emitWorldChoiceTransitionStart(9))
    expect(latestUseAvalOptions.state).toBe('sword')
  })

  it('handles route and transition events published in one batch', () => {
    renderHeroMotion()

    act(() => {
      emitChoiceRouteRequest(9)
      emitWorldChoiceTransitionStart(9)
    })

    expect(latestUseAvalOptions.state).toBe('sword')
  })

  it('does not reuse a follow-on across a mismatched route sequence', () => {
    renderHeroMotion()

    act(() => emitChoiceRouteRequest(9))
    act(() => emitWorldChoiceTransitionStart(10))

    expect(latestUseAvalOptions.state).toBe('choice')
  })
})
