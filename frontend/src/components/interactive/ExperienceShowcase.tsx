'use client'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import type { DecisionScenario } from '@/lib/interactive/simulation'
import { InteractiveSimulation } from './InteractiveSimulation'

type ExperienceShowcaseProps = {
  id?: string
  contextLabel: string
  headline: string
  description: string
  scenario: DecisionScenario
  sequenceSteps?: readonly string[]
  primaryCta?: LinkAction
  secondaryCta?: LinkAction
  footnote?: string
}

export function ExperienceShowcase({
  id,
  contextLabel,
  headline,
  description,
  scenario,
  sequenceSteps,
  primaryCta,
  secondaryCta,
  footnote,
}: ExperienceShowcaseProps) {

  return (
    <section
      id={id}
      data-header-theme="light"
      className="relative z-10 py-fluid-[76,106] text-white"
    >
      <div className="ui-grid">
      <div className="ui-grid p-0 col-span-full gap-y-fluid-[30,52]">
        <div className="col-span-full max-w-[42em] space-y-20 md:col-span-10 xl:-col-end-13">
          <p className="flex col-span-full items-center mb-20 gap-x-10 t-m2">
            <span>{contextLabel}</span>
          </p>
          <h2 className="t-d2-sans max-w-[14em] text-balance">{headline}</h2>
          <p className="t-p-lg-sans max-w-[36em] text-white text-balance leading-[1.3]">{description}</p>
          {(primaryCta || secondaryCta || footnote) ? (
          <div className="col-span-full flex flex-col gap-20 lg:justify-between">
            {footnote ? <p className="t-p-sm-sans text-white">{footnote}</p> : null}
            <div className="flex flex-wrap items-center gap-20">
              {secondaryCta ? (
                <CTAButton
                href={secondaryCta.href}
                appearance="plain"
                analyticsLabel={secondaryCta.label}
                analyticsIntent={secondaryCta.analyticsIntent}
                >
                  {secondaryCta.label}
                </CTAButton>
              ) : null}
              {primaryCta ? (
                <CTAButton
                  href={primaryCta.href}
                  appearance="interactive"
                  analyticsLabel={primaryCta.label}
                  analyticsIntent={primaryCta.analyticsIntent}
                >
                  {primaryCta.label}
                </CTAButton>
              ) : null}
            </div>
          </div>
        ) : null}
        </div>

        <div className="col-span-full lg:col-start-13">
          <InteractiveSimulation scenario={scenario} sequenceSteps={sequenceSteps} />
        </div>
      </div>
      </div>
    </section>
  )
}
