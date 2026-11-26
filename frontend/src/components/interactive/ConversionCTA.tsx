import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'

type ConversionCTAProps = {
  contextLabel: string
  headline: string
  description: string
  primaryCta: LinkAction
  secondaryCta: LinkAction
  supportingLine?: string
}

export function ConversionCTA({
  contextLabel,
  headline,
  description,
  primaryCta,
  secondaryCta,
  supportingLine,
}: ConversionCTAProps) {
  return (
    <section
      data-header-theme="light"
      className="relative z-10 flex min-h-[78vh] items-center py-fluid-[76,106] text-white"
    >
      <div className="ui-grid w-full gap-y-fluid-[28,40]">
        <div className="col-span-full mx-auto flex max-w-5xl flex-col items-start gap-y-28 lg:items-center lg:text-center">
          {contextLabel && <p className="flex items-center gap-x-10 t-m2 text-white">
            <span
              aria-hidden="true"
              className="inline-block size-8 bg-[var(--interactive-coral)]"
            />
            <span>{contextLabel}</span>
          </p>}
          <h2 className="t-global-cta_heading max-w-[14em] text-balance text-white">
            {headline}
          </h2>
          <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">
            {description}
          </p>
          <div className="flex flex-wrap items-center gap-20 pt-8">
            <CTAButton
              href={secondaryCta.href}
              appearance={secondaryCta.appearance || "plain"}
              analyticsLabel={secondaryCta.label}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.label}
            </CTAButton>
            <CTAButton
              href={primaryCta.href}
              appearance="interactive"
              analyticsLabel={primaryCta.label}
              analyticsIntent={primaryCta.analyticsIntent}
            >
              {primaryCta.label}
            </CTAButton>
          </div>
          {supportingLine ? (
            <p className="t-p-sm-sans text-white">{supportingLine}</p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
