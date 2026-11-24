export type DecisionOption = {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly baseVotes: number
  readonly outcomeHeadline: string
  readonly outcomeDescription: string
  readonly outcomeImageSrc: string
  readonly outcomeImageAlt: string
  readonly stateChangeLabel: string
  readonly entityReference: string
}

export type DecisionStep = {
  readonly id: string
  readonly stepNumber: string
  readonly prompt: string
  readonly sceneContext: string
  readonly initialImageSrc: string
  readonly initialImageAlt: string
  readonly options: readonly DecisionOption[]
}

export type DecisionScenario = {
  readonly id: string
  readonly title: string
  readonly statusLabel: string
  readonly disclaimer: string
  readonly steps: readonly DecisionStep[]
}

export type RecordedDecision = {
  readonly stepId: string
  readonly stepNumber: string
  readonly optionId: string
  readonly optionLabel: string
  readonly stateChangeLabel: string
  readonly entityReference: string
  readonly voteSharePercent: number
}

export type SimulationState = {
  readonly scenario: DecisionScenario
  readonly activeStepIndex: number
  readonly selectedOptionId: string | null
  readonly history: readonly RecordedDecision[]
}

function assertNonEmptyText(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`Simulation scenario requires non-empty ${fieldName}.`)
  }
}

export function validateDecisionScenario(scenario: DecisionScenario): DecisionScenario {
  assertNonEmptyText(scenario.id, 'id')
  assertNonEmptyText(scenario.title, 'title')
  assertNonEmptyText(scenario.statusLabel, 'statusLabel')
  assertNonEmptyText(scenario.disclaimer, 'disclaimer')

  if (scenario.steps.length === 0) {
    throw new Error(`Simulation scenario "${scenario.id}" must contain at least one decision step.`)
  }

  for (const step of scenario.steps) {
    assertNonEmptyText(step.id, 'step.id')
    assertNonEmptyText(step.prompt, 'step.prompt')
    if (step.options.length < 2) {
      throw new Error(`Decision step "${step.id}" must provide at least two options.`)
    }
    const seenOptionIds = new Set<string>()
    for (const option of step.options) {
      assertNonEmptyText(option.id, 'option.id')
      assertNonEmptyText(option.label, 'option.label')
      if (option.baseVotes < 0 || !Number.isFinite(option.baseVotes)) {
        throw new Error(`Option "${option.id}" must have a non-negative finite baseVotes value.`)
      }
      if (seenOptionIds.has(option.id)) {
        throw new Error(`Duplicate option id "${option.id}" in step "${step.id}".`)
      }
      seenOptionIds.add(option.id)
    }
  }

  return scenario
}

export function createSimulationState(scenario: DecisionScenario): SimulationState {
  const validatedScenario = validateDecisionScenario(scenario)
  return {
    scenario: validatedScenario,
    activeStepIndex: 0,
    selectedOptionId: null,
    history: [],
  }
}

export function computeSimulatedVoteShares(
  options: readonly DecisionOption[],
  selectedOptionId: string,
): Record<string, number> {
  const hasMatch = options.some((option) => option.id === selectedOptionId)
  if (!hasMatch) {
    throw new Error(`Unknown decision option "${selectedOptionId}".`)
  }

  const adjustedCounts = options.map((option) => ({
    id: option.id,
    votes: option.baseVotes + (option.id === selectedOptionId ? 1 : 0),
  }))

  const totalVotes = adjustedCounts.reduce((sum, entry) => sum + entry.votes, 0)
  if (totalVotes === 0) {
    const equalShare = Math.round(100 / options.length)
    return Object.fromEntries(options.map((option) => [option.id, equalShare]))
  }

  const shares: Record<string, number> = {}
  let runningTotal = 0
  adjustedCounts.forEach((entry, index) => {
    if (index === adjustedCounts.length - 1) {
      shares[entry.id] = Math.max(0, 100 - runningTotal)
      return
    }
    const pct = Math.round((entry.votes / totalVotes) * 100)
    shares[entry.id] = pct
    runningTotal += pct
  })

  return shares
}

export function selectSimulationOption(
  state: SimulationState,
  optionId: string,
): SimulationState {
  const currentStep = state.scenario.steps[state.activeStepIndex]
  const chosenOption = currentStep.options.find((option) => option.id === optionId)
  if (!chosenOption) {
    throw new Error(`Option "${optionId}" does not belong to step "${currentStep.id}".`)
  }

  const voteShares = computeSimulatedVoteShares(currentStep.options, optionId)
  const record: RecordedDecision = {
    stepId: currentStep.id,
    stepNumber: currentStep.stepNumber,
    optionId: chosenOption.id,
    optionLabel: chosenOption.label,
    stateChangeLabel: chosenOption.stateChangeLabel,
    entityReference: chosenOption.entityReference,
    voteSharePercent: voteShares[chosenOption.id],
  }

  const updatedHistory = [
    ...state.history.filter((entry) => entry.stepId !== currentStep.id),
    record,
  ]

  return {
    ...state,
    selectedOptionId: optionId,
    history: updatedHistory,
  }
}

export function advanceSimulationStep(state: SimulationState): SimulationState {
  const nextIndex = state.activeStepIndex + 1
  if (nextIndex >= state.scenario.steps.length) {
    return state
  }
  return {
    ...state,
    activeStepIndex: nextIndex,
    selectedOptionId: null,
  }
}

export function resetSimulation(state: SimulationState): SimulationState {
  return {
    scenario: state.scenario,
    activeStepIndex: 0,
    selectedOptionId: null,
    history: [],
  }
}

export const BEARS_SIMULATION_SCENARIO: DecisionScenario = validateDecisionScenario({
  id: 'bears-choice-loop',
  title: 'Bears — Interactive Choice Preview',
  statusLabel: 'Simulated decision loop · prototype demonstration',
  disclaimer:
    'This is an interactive local simulation illustrating how audience decisions update scene state in Bears. Vote splits are illustrative.',
  steps: [
    {
      id: 'bears-beat-01',
      stepNumber: '01',
      prompt: 'Where should Papa lead the bears after spotting the trail marker?',
      sceneContext:
        'Episode beat 01 · 20-second collective voting window · persistent world continuity active',
      initialImageSrc: '/images/interactive/bears/forest-1216.webp',
      initialImageAlt: 'Sunlit clearing in the Bears forest world with a dirt trail ahead',
      options: [
        {
          id: 'follow-sugar-trail',
          label: 'Follow the glowing trail into the Sweet Grove',
          summary: 'Shifts the episode location to an uncharted candy-covered clearing.',
          baseVotes: 64,
          outcomeHeadline: 'Scene state updated: The trail opens into the Sweet Grove.',
          outcomeDescription:
            'The audience choice transitions the shared location state while preserving Papa and the ensemble character models from PX.',
          outcomeImageSrc: '/images/interactive/bears/location-setting1.png',
          outcomeImageAlt: 'Alternate candy forest world reached after the audience choice',
          stateChangeLabel: 'Location branch → Sweet Grove',
          entityReference: 'px://bears/location/forest',
        },
        {
          id: 'hold-ridge-camp',
          label: 'Hold camp and inspect Papa’s map with the group',
          summary: 'Keeps the group in the pine clearing and triggers a character-led beat.',
          baseVotes: 35,
          outcomeHeadline: 'Scene state updated: Papa rallies the bears at Ridge Camp.',
          outcomeDescription:
            'Choosing to stay triggers a character continuity beat driven by Papa’s approved expression references before the next decision window opens.',
          outcomeImageSrc: '/images/interactive/bears/papa-character-sheet.png',
          outcomeImageAlt: 'Papa character turnaround and expression reference sheet',
          stateChangeLabel: 'Character focus → Papa briefing',
          entityReference: 'px://bears/character/papa',
        },
      ],
    },
    {
      id: 'bears-beat-02',
      stepNumber: '02',
      prompt: 'A sudden weather shift hits the canopy. How should the group respond?',
      sceneContext:
        'Episode beat 02 · Shared outcome from Beat 01 carries forward into the next decision',
      initialImageSrc: '/images/interactive/bears/location-setting1.png',
      initialImageAlt: 'Bears exploring the vibrant forest trail during the second decision beat',
      options: [
        {
          id: 'share-the-find',
          label: 'Signal the rest of the forest to gather',
          summary: 'Triggers an ensemble gathering and logs a community milestone for Episode 02.',
          baseVotes: 58,
          outcomeHeadline: 'Outcome locked: Ensemble gathering recorded in episode history.',
          outcomeDescription:
            'Both choices from this session are archived in Portals Production History so the next episode starts from the exact world state viewers created.',
          outcomeImageSrc: '/images/interactive/bears/forest-1216.webp',
          outcomeImageAlt: 'Golden-hour clearing ready for the gathered ensemble in the Bears forest',
          stateChangeLabel: 'Session state archived → Ensemble route',
          entityReference: 'px://bears/character/papa',
        },
        {
          id: 'keep-path-secret',
          label: 'Mark the route quietly and return at dusk',
          summary: 'Locks a nocturnal mystery arc for the following episode.',
          baseVotes: 41,
          outcomeHeadline: 'Outcome locked: Dusk return route saved for next episode.',
          outcomeDescription:
            'The runtime commits the winning decision to session history and exports participation telemetry alongside the updated narrative state.',
          outcomeImageSrc: '/images/interactive/bears/papa-character-sheet.png',
          outcomeImageAlt: 'Papa character expressions prepared for the next episode arc',
          stateChangeLabel: 'Session state archived → Dusk route',
          entityReference: 'px://bears/location/forest',
        },
      ],
    },
  ],
})

export const HERO_PREVIEW_SCENARIO: DecisionScenario = validateDecisionScenario({
  id: 'hero-station-preview',
  title: 'Interactive Scene State Preview',
  statusLabel: 'Interactive preview · simulated choice',
  disclaimer:
    'Select an audience choice to see one persistent scene shift in real time. Preview uses pre-rendered Portals assets.',
  steps: [
    {
      id: 'station-beat-01',
      stepNumber: '01',
      prompt: 'Audience decision: How does the transit station respond to the incoming signal?',
      sceneContext: 'Pre-rendered interactive preview · 1 scene · 2 audience branches',
      initialImageSrc: '/eye-candy/optimized/station-day.webp',
      initialImageAlt: 'Bright daylight concrete transit station platform before the audience decision',
      options: [
        {
          id: 'trigger-lockdown',
          label: 'Trigger emergency lockdown',
          summary: 'Cuts overhead daylight and floods the platform with red warning lighting.',
          baseVotes: 61,
          outcomeHeadline: 'Shared scene shifted: Emergency lockdown active.',
          outcomeDescription:
            'One audience decision transforms lighting, mood, and story trajectory while preserving the exact station geometry.',
          outcomeImageSrc: '/eye-candy/optimized/station-emergency.webp',
          outcomeImageAlt: 'Transit station plunged into crimson emergency alert lighting',
          stateChangeLabel: 'Scene state → Emergency alert',
          entityReference: 'px://orbit/location/station',
        },
        {
          id: 'cut-to-night-run',
          label: 'Power down to silent night approach',
          summary: 'Dims the hall to wet-concrete night lighting as the express train enters.',
          baseVotes: 38,
          outcomeHeadline: 'Shared scene shifted: Silent night approach active.',
          outcomeDescription:
            'The platform shifts to nocturnal lighting as the train approaches—same approved location identity, new narrative direction.',
          outcomeImageSrc: '/eye-candy/optimized/station-night.webp',
          outcomeImageAlt: 'Transit station in quiet night lighting with an approaching train',
          stateChangeLabel: 'Scene state → Night approach',
          entityReference: 'px://orbit/location/station',
        },
      ],
    },
  ],
})
