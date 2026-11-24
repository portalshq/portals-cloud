'use client'

import { useState } from 'react'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import {
  computeSimulatedVoteShares,
  createSimulationState,
  resetSimulation,
  selectSimulationOption,
  type DecisionScenario,
} from '@/lib/interactive/simulation'

type CinematicHeroProps = {
  contextLabel?: string
  headlineSansBefore: string
  headlineSerif: string
  subheadline: string
  primaryCta: LinkAction
  secondaryCta: LinkAction
  supportingLine?: string
  previewScenario?: DecisionScenario
  headingLevel?: 'd1' | 'd2'
}

export function CinematicHero({
  contextLabel,
  headlineSansBefore,
  headlineSerif,
  subheadline,
  primaryCta,
  secondaryCta,
  supportingLine,
  previewScenario,
  headingLevel = 'd1',
}: CinematicHeroProps) {
  const [simulation, setSimulation] = useState(() =>
    previewScenario ? createSimulationState(previewScenario) : null,
  )

  const currentStep = simulation ? simulation.scenario.steps[simulation.activeStepIndex] : null
  const selectedOption =
    simulation && currentStep && simulation.selectedOptionId
      ? currentStep.options.find((opt) => opt.id === simulation.selectedOptionId) ?? null
      : null
  const voteShares =
    currentStep && simulation?.selectedOptionId
      ? computeSimulatedVoteShares(currentStep.options, simulation.selectedOptionId)
      : null

  const activeImageSrc = selectedOption
    ? selectedOption.outcomeImageSrc
    : currentStep?.initialImageSrc
  const activeImageAlt = selectedOption
    ? selectedOption.outcomeImageAlt
    : currentStep?.initialImageAlt

  const headlineClass = headingLevel === 'd1' ? 't-d1-sans' : 't-d2-sans'
  const serifClass = headingLevel === 'd1' ? 't-d1-serif' : 't-d2-serif'

  return (
    <section
      data-header-theme="light"
      className="relative isolate flex min-h-[92svh] items-center overflow-x-clip pt-[calc(var(--Header-h)+32px)] pb-fluid-[64,96] text-white"
    >
      <div className="ui-grid w-full items-center gap-y-fluid-[36,52]">
        <div
          className={
            previewScenario
              ? 'col-span-full space-y-28 lg:col-span-13'
              : 'col-span-full space-y-28 lg:col-span-18'
          }
        >
          {contextLabel ? (
            <p className="flex items-center gap-x-10 t-m2 text-white/80">
              <span
                aria-hidden="true"
                className="inline-block size-8 bg-[var(--interactive-coral)]"
              />
              <span>{contextLabel}</span>
            </p>
          ) : null}

          <h1 className={`${headlineClass} max-w-[13.5em] text-balance`}>
            {headlineSansBefore}
            <strong className={`${serifClass} font-normal`}>{headlineSerif}</strong>
          </h1>

          <p className="t-p-lg-serif max-w-[34em] text-balance text-white leading-[1.3]">
            {subheadline}
          </p>

          <div className="flex flex-wrap items-center gap-16 pt-8">
            <CTAButton
              href={primaryCta.href}
              appearance="interactive"
              analyticsLabel={primaryCta.label}
              analyticsIntent={primaryCta.analyticsIntent}
            >
              {primaryCta.label}
            </CTAButton>
            <CTAButton
              href={secondaryCta.href}
              appearance="plain"
              analyticsLabel={secondaryCta.label}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.label}
            </CTAButton>
          </div>

          {supportingLine ? (
            <p className="t-p-sm-sans pt-8 text-white/80">{supportingLine}</p>
          ) : null}
        </div>

        {simulation && currentStep && activeImageSrc && activeImageAlt ? (
          <div className="col-span-full lg:col-span-11">
            <div className="interactive-stage overflow-hidden">
              <div className="flex items-center justify-between gap-12 border-b border-white/15 px-20 py-14">
                <span className="t-p-sm-sans text-white/80">{simulation.scenario.statusLabel}</span>
                {selectedOption ? (
                  <button
                    type="button"
                    onClick={() => setSimulation(resetSimulation(simulation))}
                    className="t-p-sm-sans text-white/80 underline decoration-1 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus cursor-pointer"
                  >
                    Reset scene
                  </button>
                ) : (
                  <span className="t-m2 text-white/80">Try a choice</span>
                )}
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--interactive-navy)]">
                <img
                  src={activeImageSrc}
                  alt={activeImageAlt}
                  className="size-full object-cover transition-opacity duration-300 motion-reduce:transition-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#010528]/90 via-[#010528]/35 to-transparent"
                />
                <div className="absolute inset-x-16 bottom-14 flex flex-wrap items-center justify-between gap-8">
                  <span className="rounded bg-[#010528]/85 px-12 py-6 t-p-sm-sans text-white">
                    {selectedOption ? selectedOption.stateChangeLabel : 'Opening state · awaiting audience input'}
                  </span>
                  {selectedOption ? (
                    <span className="rounded bg-[#010528]/85 px-10 py-6 t-m2 text-white/80">
                      {selectedOption.entityReference}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="space-y-16 p-20">
                <p className="t-p-sans text-white">{currentStep.prompt}</p>
                <div className="grid gap-10" role="group" aria-label={currentStep.prompt}>
                  {currentStep.options.map((option) => {
                    const isSelected = simulation.selectedOptionId === option.id
                    const share = voteShares ? voteShares[option.id] : null
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSimulation(selectSimulationOption(simulation, option.id))}
                        className={`relative overflow-hidden rounded border px-16 py-14 text-left transition-colors duration-200 interactive-focus cursor-pointer ${
                          isSelected
                            ? 'border-[var(--interactive-coral)] bg-[var(--interactive-coral-soft)] text-white'
                            : 'border-white/20 bg-white/5 text-white hover:border-[var(--interactive-coral-border)] hover:bg-white/10'
                        }`}
                      >
                        {share !== null ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--interactive-coral)]/20 transition-transform duration-300 origin-left motion-reduce:transition-none"
                            style={{ width: `${share}%` }}
                          />
                        ) : null}
                        <span className="relative z-10 flex items-center justify-between gap-12">
                          <span className="t-p-sm-sans font-medium text-white">{option.label}</span>
                          {share !== null ? (
                            <span className="t-m2 tabular-nums text-white">{share}%</span>
                          ) : (
                            <span className="t-p-sm-sans text-[var(--interactive-coral-hover)]">
                              Choose
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="t-p-sm-sans text-white/80">
                  {selectedOption ? selectedOption.outcomeDescription : simulation.scenario.disclaimer}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
