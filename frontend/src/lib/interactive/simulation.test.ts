import { describe, expect, it } from 'vitest'
import {
  BEARS_SIMULATION_SCENARIO,
  HERO_PREVIEW_SCENARIO,
  advanceSimulationStep,
  computeSimulatedVoteShares,
  createSimulationState,
  resetSimulation,
  selectSimulationOption,
  validateDecisionScenario,
  type DecisionScenario,
} from './simulation'

describe('Interactive decision simulation state machine', () => {
  it('initializes valid built-in scenarios cleanly', () => {
    const bearsState = createSimulationState(BEARS_SIMULATION_SCENARIO)
    expect(bearsState.activeStepIndex).toBe(0)
    expect(bearsState.selectedOptionId).toBeNull()
    expect(bearsState.history).toEqual([])

    const heroState = createSimulationState(HERO_PREVIEW_SCENARIO)
    expect(heroState.scenario.steps).toHaveLength(1)
  })

  it('records cause-and-effect state transitions across multi-beat scenarios and resets cleanly', () => {
    let state = createSimulationState(BEARS_SIMULATION_SCENARIO)
    state = selectSimulationOption(state, 'follow-sugar-trail')

    expect(state.selectedOptionId).toBe('follow-sugar-trail')
    expect(state.history).toHaveLength(1)
    expect(state.history[0].stateChangeLabel).toContain('Sweet Grove')
    expect(state.history[0].entityReference).toBe('px://bears/location/forest')

    // Changing selection on the same beat replaces that beat's history entry rather than duplicating
    state = selectSimulationOption(state, 'hold-ridge-camp')
    expect(state.history).toHaveLength(1)
    expect(state.history[0].optionId).toBe('hold-ridge-camp')

    // Advance to beat 02
    state = advanceSimulationStep(state)
    expect(state.activeStepIndex).toBe(1)
    expect(state.selectedOptionId).toBeNull()

    state = selectSimulationOption(state, 'share-the-find')
    expect(state.history).toHaveLength(2)

    // Advancing past final step stays safely on final step
    const clamped = advanceSimulationStep(state)
    expect(clamped.activeStepIndex).toBe(1)

    // Reset restores initial state
    const reset = resetSimulation(state)
    expect(reset.activeStepIndex).toBe(0)
    expect(reset.selectedOptionId).toBeNull()
    expect(reset.history).toEqual([])
  })

  it('computes deterministic vote shares summing to 100 and handles zero-vote edge cases', () => {
    const step = BEARS_SIMULATION_SCENARIO.steps[0]
    const shares = computeSimulatedVoteShares(step.options, 'follow-sugar-trail')
    const total = Object.values(shares).reduce((sum, value) => sum + value, 0)
    expect(total).toBe(100)
    expect(shares['follow-sugar-trail']).toBeGreaterThan(shares['hold-ridge-camp'])

    const zeroVoteOptions = step.options.map((opt) => ({ ...opt, baseVotes: 0 }))
    const singleVoteShares = computeSimulatedVoteShares(zeroVoteOptions, zeroVoteOptions[0].id)
    expect(singleVoteShares[zeroVoteOptions[0].id]).toBe(100)
    expect(singleVoteShares[zeroVoteOptions[1].id]).toBe(0)

    const allZeroOptions = [
      { ...step.options[0], baseVotes: -1 },
      { ...step.options[1], baseVotes: 0 },
    ]
    const equalFallback = computeSimulatedVoteShares(allZeroOptions, allZeroOptions[0].id)
    expect(equalFallback[allZeroOptions[0].id]).toBe(50)
  })

  it('throws loudly at trust boundaries for unknown options and malformed scenarios', () => {
    const state = createSimulationState(BEARS_SIMULATION_SCENARIO)
    expect(() => selectSimulationOption(state, 'non-existent')).toThrow(/does not belong/)
    expect(() =>
      computeSimulatedVoteShares(BEARS_SIMULATION_SCENARIO.steps[0].options, 'missing'),
    ).toThrow(/Unknown decision option/)

    const emptySteps: DecisionScenario = {
      ...HERO_PREVIEW_SCENARIO,
      steps: [],
    }
    expect(() => validateDecisionScenario(emptySteps)).toThrow(/at least one decision step/)

    const singleOption: DecisionScenario = {
      ...HERO_PREVIEW_SCENARIO,
      steps: [
        {
          ...HERO_PREVIEW_SCENARIO.steps[0],
          options: [HERO_PREVIEW_SCENARIO.steps[0].options[0]],
        },
      ],
    }
    expect(() => validateDecisionScenario(singleOption)).toThrow(/at least two options/)

    const duplicateOptionIds: DecisionScenario = {
      ...HERO_PREVIEW_SCENARIO,
      steps: [
        {
          ...HERO_PREVIEW_SCENARIO.steps[0],
          options: [
            HERO_PREVIEW_SCENARIO.steps[0].options[0],
            HERO_PREVIEW_SCENARIO.steps[0].options[0],
          ],
        },
      ],
    }
    expect(() => validateDecisionScenario(duplicateOptionIds)).toThrow(/Duplicate option id/)

    const negativeVotes: DecisionScenario = {
      ...HERO_PREVIEW_SCENARIO,
      steps: [
        {
          ...HERO_PREVIEW_SCENARIO.steps[0],
          options: [
            { ...HERO_PREVIEW_SCENARIO.steps[0].options[0], baseVotes: -5 },
            HERO_PREVIEW_SCENARIO.steps[0].options[1],
          ],
        },
      ],
    }
    expect(() => validateDecisionScenario(negativeVotes)).toThrow(/non-negative finite/)

    const blankTitle: DecisionScenario = {
      ...HERO_PREVIEW_SCENARIO,
      title: '   ',
    }
    expect(() => validateDecisionScenario(blankTitle)).toThrow(/non-empty title/)
  })
})
