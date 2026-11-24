import { CTAButton } from '@/components/CTAButton'
import type { LinkAction, ProcessStepItem } from '@/lib/interactive/content'

type ProcessStepsProps = {
  id?: string
  contextLabel: string
  headline: string
  description: string
  steps: readonly ProcessStepItem[]
  cta?: LinkAction
}

export function ProcessSteps({
  id,
  contextLabel,
  headline,
  description,
  steps,
  cta,
}: ProcessStepsProps) {
  return (
    <section
      id={id}
      data-header-theme="light"
      className="relative z-10 py-fluid-[76,106] text-white"
    >
      <div className="ui-grid gap-y-fluid-[32,48]">
        <div className="col-span-full space-y-20 lg:col-span-14">
          <p className="flex items-center gap-x-10 t-m2 text-white/80">
            <span
              aria-hidden="true"
              className="inline-block size-8 bg-[var(--interactive-coral)]"
            />
            <span>{contextLabel}</span>
          </p>
          <h2 className="t-d2-sans max-w-[14em] text-balance">{headline}</h2>
          <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">{description}</p>
        </div>

        <ol className="col-span-full grid grid-cols-1 gap-24 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.index} className="space-y-16 border-t border-white/30 pt-20">
              <div className="flex items-center gap-x-8">
                <span
                  aria-hidden="true"
                  className="size-8 bg-[var(--interactive-coral)]"
                />
                <span className="t-m2 text-white">{step.index}</span>
              </div>
              <h3 className="t-h3-sans text-white">{step.title}</h3>
              <p className="t-p-sans text-white">{step.description}</p>
            </li>
          ))}
        </ol>

        {cta ? (
          <div className="col-span-full pt-8">
            <CTAButton
              href={cta.href}
              appearance="interactive"
              analyticsLabel={cta.label}
              analyticsIntent={cta.analyticsIntent}
            >
              {cta.label}
            </CTAButton>
          </div>
        ) : null}
      </div>
    </section>
  )
}
