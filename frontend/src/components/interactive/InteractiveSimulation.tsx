import { useState } from "react"
import {
  advanceSimulationStep,
  computeSimulatedVoteShares,
  createSimulationState,
  resetSimulation,
  selectSimulationOption,
  type DecisionScenario,
} from '@/lib/interactive/simulation'

export function InteractiveSimulation({ scenario, sequenceSteps }: { scenario: DecisionScenario; sequenceSteps?: readonly string[] }) {

      const [simulation, setSimulation] = useState(() => createSimulationState(scenario))
  const currentStep = simulation.scenario.steps[simulation.activeStepIndex]
  const selectedOption = simulation.selectedOptionId
    ? currentStep.options.find((option) => option.id === simulation.selectedOptionId) ?? null
    : null
  const voteShares = simulation.selectedOptionId
    ? computeSimulatedVoteShares(currentStep.options, simulation.selectedOptionId)
    : null
  const hasNextStep = simulation.activeStepIndex < simulation.scenario.steps.length - 1

  const activeImageSrc = selectedOption
    ? selectedOption.outcomeImageSrc
    : currentStep.initialImageSrc
  const activeImageAlt = selectedOption
    ? selectedOption.outcomeImageAlt
    : currentStep.initialImageAlt
    
  return (
    <>
    <div className="col-span-full interactive-stage overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-12 border-b border-white/15 px-24 py-16">
        <div className="flex flex-wrap items-center gap-12">
            <span className="t-h3-sans text-white">{simulation.scenario.title}</span>
            {simulation.scenario.statusLabel ? (
            <span className="rounded border border-white/25 bg-white/10 px-12 py-4 t-p-sm-sans text-white">
                {simulation.scenario.statusLabel}
            </span>
            ) : null}
        </div>
        <div className="flex items-center gap-16">
            {/* <span className="t-m2 tabular-nums text-white">
            Beat {currentStep.stepNumber} / 0{simulation.scenario.steps.length}
            </span> */}
            {simulation.history.length > 0 && !hasNextStep ? (
            <button
                type="button"
                onClick={() => setSimulation(resetSimulation(simulation))}
                className="t-p-sm-sans text-white underline decoration-1 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus cursor-pointer"
            >
                Replay
            </button>
            ) : null}
        </div>
        </div>

        <div className="grid grid-cols-1">
        <div className="relative lg:col-span-7">
            <div className="relative w-full aspect-[16/10] w-full overflow-hidden">
            <img
                src={activeImageSrc}
                alt={activeImageAlt}
                className="size-full object-cover transition-opacity duration-300 motion-reduce:transition-none"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#010528]/90 via-[#010528]/35 to-transparent"
            />

        <div className="flex flex-col justify-between gap-24 border-t border-white/15 p-24 lg:col-span-5 lg:border-t-0 lg:border-l">
        <div className="absolute top-0 left-0 p-24 py-12 flex flex-wrap items-center justify-between gap-8">
                <span className="rounded bg-[#010528]/85 px-12 py-6 t-p-sm-sans text-white">
                {simulation.scenario.disclaimer}
                </span>
                {/* {selectedOption ? (
                <span className="rounded bg-[#010528]/85 px-10 py-6 t-m2 text-white">
                    {selectedOption.entityReference}
                </span>
                ) : null} */}
            </div>
            <div className="absolute left-0 bottom-0 p-24 space-y-20">
            {!selectedOption && (
                <>
            {/* <p className="t-m2 text-white">Decision {currentStep.stepNumber}</p> */}
            <h3 className="t-p-lg-sans text-white">{currentStep.prompt}</h3>
            <div className="grid grid-cols-2 gap-12" role="group" aria-label={currentStep.prompt}>
                {currentStep.options.map((option) => {
                const isSelected = simulation.selectedOptionId === option.id
                const share = voteShares ? voteShares[option.id] : null
                return (
                    <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSimulation(selectSimulationOption(simulation, option.id))}
                    className={`relative overflow-hidden rounded border p-16 text-left transition-colors duration-200 interactive-focus cursor-pointer ${
                        isSelected
                        ? 'border-[var(--interactive-coral)] bg-[var(--interactive-coral-soft)] text-white'
                        : 'border-white/25 bg-white/5 text-white hover:border-[var(--interactive-coral-border)] hover:bg-white/10'
                    }`}
                    >
                    {share !== null ? (
                        <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--interactive-coral)]/25 transition-[width] duration-300 motion-reduce:transition-none"
                        style={{ width: `${share}%` }}
                        />
                    ) : null}
                    <div className="relative z-10 flex items-baseline justify-between gap-12">
                        <span className="t-p-sans font-medium text-white">{option.label}</span>
                        {share !== null ? (
                        <span className="t-m2 shrink-0 tabular-nums text-white">{share}%</span>
                        ) : null}
                    </div>
                    <p className="relative z-10 mt-6 t-p-sm-sans text-white">
                        {option.summary}
                    </p>
                    </button>
                )
                })}
            </div>
            </>
            )}

            {selectedOption ? (
                <div
                role="status"
                className="space-y-8 rounded border border-[var(--interactive-coral-border)] bg-[var(--interactive-navy)]/80 p-16"
                >
                <p className="t-p-sans font-medium text-white">
                    {selectedOption.outcomeHeadline}
                </p>
                <p className="t-p-sm-sans text-white">
                    {selectedOption.outcomeDescription}
                </p>
                {/* {hasNextStep ? (
                    <div className="pt-8">
                    <CTAButton
                        type="button"
                        appearance="interactive"
                        analyticsLabel="Continue to next decision beat"
                        onClick={() => setSimulation(advanceSimulationStep(simulation))}
                    >
                        Continue to beat 0{simulation.activeStepIndex + 2}
                    </CTAButton>
                    </div>
                ) : null} */}
                </div>
            ) : null}
        </div>
        </div>
            </div>
        </div>
        </div>
    </div>
    {sequenceSteps && sequenceSteps.length > 0 ? (
        <ol className="col-span-full grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-5">
        {sequenceSteps.map((label, idx) => {
            const isHighlighted =
            (idx <= 1 && !selectedOption) ||
            (idx >= 2 && Boolean(selectedOption))
            return (
            <li
                key={label}
                className={`rounded border px-16 py-14 t-p-sm-sans transition-colors ${
                isHighlighted
                    ? 'border-[var(--interactive-coral-border)] bg-[var(--interactive-coral-soft)] text-white'
                    : 'border-white/15 bg-white/5'
                }`}
            >
                {label}
            </li>
            )
        })}
        </ol>
    ) : null}
        
        <div className="space-y-12 pt-12 px-24">
        {/* {simulation.history.length > 0 ? (
            <div className="space-y-6">
            <p className="t-m2 text-white">Recorded state transitions</p>
            <ul className="space-y-4">
                {simulation.history.map((entry) => (
                <li
                    key={entry.stepId}
                    className="flex flex-wrap items-center justify-between gap-8 t-p-sm-sans text-white"
                >
                    <span>
                    {entry.stepNumber} · {entry.stateChangeLabel}
                    </span>
                    <span className="t-m2 text-white">{entry.entityReference}</span>
                </li>
                ))}
            </ul>
            </div>
        ) : null} */}
        <p className="t-p-sm-sans text-white">{selectedOption
                ? selectedOption.stateChangeLabel
                : currentStep.sceneContext}</p>
        </div>
    </>
  )
}