import { describe, expect, it } from 'vitest'
import {
  choiceBridgeFollowOnForTransitionStart,
  choiceBridgeRouteRequestForStateChange,
  resolveChoiceBridgePlaybackState,
} from './aval-choice-follow-on'

describe('choice bridge follow-on routing', () => {
  it('tracks the selected path only for the active choice request', () => {
    expect(
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'choice',
        selectedPath: 'sword',
        stateChangeTo: 'choice',
        stateChangeSequence: 7,
        stateChangeGeneration: 2,
      }),
    ).toEqual({ generation: 2, sequence: 7, path: 'sword' })

    expect(
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'world',
        controllerPhase: 'choice',
        selectedPath: 'sword',
        stateChangeTo: 'choice',
        stateChangeSequence: 7,
        stateChangeGeneration: 2,
      }),
    ).toBeNull()
    expect(
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'world',
        selectedPath: 'sword',
        stateChangeTo: 'choice',
        stateChangeSequence: 7,
        stateChangeGeneration: 2,
      }),
    ).toBeNull()
    expect(
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'choice',
        selectedPath: null,
        stateChangeTo: 'choice',
        stateChangeSequence: 7,
        stateChangeGeneration: 2,
      }),
    ).toBeNull()
    expect(
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'choice',
        selectedPath: 'sword',
        stateChangeTo: 'sword',
        stateChangeSequence: 7,
        stateChangeGeneration: 2,
      }),
    ).toBeNull()
  })

  it('rejects malformed Aval route ordinals at the runtime boundary', () => {
    expect(() =>
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'choice',
        selectedPath: 'shield',
        stateChangeTo: 'choice',
        stateChangeSequence: 1.5,
        stateChangeGeneration: 2,
      }),
    ).toThrow(/non-negative integer/)
    expect(() =>
      choiceBridgeRouteRequestForStateChange({
        requestedAvalState: 'choice',
        controllerPhase: 'choice',
        selectedPath: 'shield',
        stateChangeTo: 'choice',
        stateChangeSequence: 7,
        stateChangeGeneration: -1,
      }),
    ).toThrow(/non-negative integer/)
  })

  it('queues a follow-on only when the world-to-choice bridge belongs to the current request', () => {
    const routeRequest = { generation: 3, sequence: 11, path: 'shield' as const }

    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'world.bridge.choice',
        transitionSequence: 11,
        transitionGeneration: 3,
        routeRequest,
      }),
    ).toBe(routeRequest)
    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'choice.bridge.shield',
        transitionSequence: 11,
        transitionGeneration: 3,
        routeRequest,
      }),
    ).toBeNull()
    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'world.bridge.choice',
        transitionSequence: 12,
        transitionGeneration: 3,
        routeRequest,
      }),
    ).toBeNull()
    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'world.bridge.choice',
        transitionSequence: 11,
        transitionGeneration: 4,
        routeRequest,
      }),
    ).toBeNull()
    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'world.bridge.choice',
        transitionSequence: undefined,
        transitionGeneration: 3,
        routeRequest,
      }),
    ).toBeNull()
    expect(
      choiceBridgeFollowOnForTransitionStart({
        transitionEdge: 'world.bridge.choice',
        transitionSequence: 11,
        transitionGeneration: 3,
        routeRequest: null,
      }),
    ).toBeNull()
  })

  it('uses the follow-on path only while its matching choice request is active', () => {
    const routeRequest = { generation: 3, sequence: 11, path: 'sword' as const }

    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: routeRequest,
      }),
    ).toBe('sword')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'shield',
        routeRequest,
        followOnRequest: routeRequest,
      }),
    ).toBe('choice')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'world',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: routeRequest,
      }),
    ).toBe('world')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest: null,
        followOnRequest: routeRequest,
      }),
    ).toBe('choice')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: null,
      }),
    ).toBe('choice')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: { generation: 3, sequence: 12, path: 'sword' },
      }),
    ).toBe('choice')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: { generation: 4, sequence: 11, path: 'sword' },
      }),
    ).toBe('choice')
    expect(
      resolveChoiceBridgePlaybackState({
        requestedAvalState: 'choice',
        selectedPath: 'sword',
        routeRequest,
        followOnRequest: { generation: 3, sequence: 11, path: 'shield' },
      }),
    ).toBe('choice')
  })
})
