'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import {
  computeSimulatedVoteShares,
  createSimulationState,
  resetSimulation,
  selectSimulationOption,
  type DecisionScenario,
} from '@/lib/interactive/simulation'
import { cn } from '@/lib/utils'
import { cdnImageUrl } from '@/lib/cdn'
import { InteractiveSimulation } from './InteractiveSimulation'

type CinematicHeroProps = {
  contextLabel?: string
  headlineSansBefore?: string
  headlineSerif?: string
  subheadline?: ReactNode
  primaryCta: LinkAction
  secondaryCta?: LinkAction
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
  className,
}: CinematicHeroProps & { className?: string }) {

  const headlineClass = headingLevel === 'd1' ? 't-d1-sans' : 't-d2-sans'
  const serifClass = headingLevel === 'd1' ? 't-d1-serif' : 't-d2-serif'

  return (
    //   <div className={cn("relative z-40 ui-grid w-full items-center gap-y-fluid-[30,52]",
    //     previewScenario ? '' : 'px-0'
    //   )}>
    //     <div
    //       className={
    //         cn([
    //           'h-[calc(100vh)] w-full max-w-full sm:max-w-[65%] p-sms sm:h-auto md:h-[calc(100svh-(var(--Header-h)))] flex flex-col justify-end',
    //           previewScenario
    //             ? 'col-span-full space-y-28 mx-auto md:max-w-[32em] lg:max-w-[56em] xl:col-end-14 sm:justify-center'
    //             : 'col-span-full space-y-28',
    //         ])
    //       }
    //     ></div>
    <section
      data-header-theme="light"
      className="relative flex min-h-screen items-center overflow-x-clip text-white"
    >
      <div className={cn("relative z-40 w-full flex-1 h-full min-h-[100vh] items-center gap-y-fluid-[30,52] flex max-lg:flex-col",
        previewScenario ? 'px-sms' : 'px-0',
      )}>
        <div
          className={
            cn([
//  'w-full md:max-w-[68em] p-sms h-full flex flex-col',
//               previewScenario
//                 ? 'max-lg:min-h-[100svh] lg:w-[90%] lg:pt-[var(--Header-h)] sm:h-auto space-y-28 mx-auto md:max-w-[32em] lg:max-w-[56em] 
              'w-full p-sms h-full flex flex-col',
              previewScenario
                ? 'max-lg:min-h-[100svh] lg:pt-[var(--Header-h)] sm:h-auto space-y-28 mx-auto md:max-w-[48em] lg:w-[90%] lg:max-w-[68em] justify-end lg:justify-center'
                : 'space-y-28 h-[100svh] lg:pt-[var(--Header-h)] py-fluid-[76,106] justify-center md:justify-end md:max-w-[68em] lg:max-w-[68em]',
              className
            ])
          }
        >
          {contextLabel ? (
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span
                aria-hidden="true"
                className="inline-block size-8 bg-[var(--interactive-coral)]"
              />
              <span>{contextLabel}</span>
            </p>
          ) : null}

          <h1 className={`${headlineClass} mx-auto text-balance`}>
            {headlineSansBefore}
            <strong className={`${serifClass} font-normal`}>{headlineSerif}</strong>
          </h1>

          { subheadline && <p className={cn("text-white text-balance",
            previewScenario ? "t-h3-sans mx-auto" : "t-p-lg-sans"
          )}>
            {subheadline}
          </p>}

          {supportingLine ? (
            <p className="t-p-sm-sans text-sm w-[75%] text-white">{supportingLine}</p>
          ) : null}

          <div className={cn("w-full flex flex-wrap mx-auto gap-28",
            previewScenario ? "justify-center lg:justify-start" : ""
          )}>
            {secondaryCta ? (<CTAButton
              href={secondaryCta.href}
              appearance="plain"
              analyticsLabel={secondaryCta.label}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.label}
            </CTAButton>) : null}
            <CTAButton
              href={primaryCta.href}
              appearance="interactive"
              analyticsLabel={primaryCta.label}
              analyticsIntent={primaryCta.analyticsIntent}
              className="tracking-normal"
            >
              {primaryCta.label}
            </CTAButton>
          </div>
        </div>

        {previewScenario && (
          <div className="lg:pt-[var(--Header-h)]">
            <InteractiveSimulation
              scenario={previewScenario}
            />
            {/* <div className="interactive-stage overflow-hidden">
              <div className="flex items-center justify-between gap-12 border-b border-white/15 px-20 py-14">
                <span className="t-p-sm-sans text-white">{simulation.scenario.statusLabel}</span>
                {selectedOption ? (
                  <button
                    type="button"
                    onClick={() => setSimulation(resetSimulation(simulation))}
                    className="t-p-sm-sans text-white underline decoration-1 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus cursor-pointer"
                  >
                    Reset scene
                  </button>
                ) : (
                  <span className="t-m2 text-white">Try a choice</span>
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
                    <span className="rounded bg-[#010528]/85 px-10 py-6 t-m2 text-white">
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
                <p className="t-p-sm-sans text-white">
                  {selectedOption ? selectedOption.outcomeDescription : simulation.scenario.disclaimer}
                </p>
              </div>
            </div> */}
          </div>
        )}
      </div>
    </section>
  )
}
