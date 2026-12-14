import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'

type ProductFeatureProps = {
  contextLabel: string
  headline: string
  lead: string
  body: string
  primaryCta: LinkAction
  secondaryCta: LinkAction
  footnote: string
}

const PRODUCTION_PREVIEW_FRAMES = [
  {
    src: '/images/vcs/components/campaign-contact-sheet-woman-6.png',
    alt: 'Approved campaign character frame tracked in Portals Production',
  },
  {
    src: '/images/vcs/components/campaign-contact-sheet-woman-5.png',
    alt: 'Versioned studio look frame with preserved continuity',
  },
  {
    src: '/images/vcs/components/campaign-contact-sheet-woman-2.png',
    alt: 'Alternate pose generated from the canonical character identity',
  },
  {
    src: '/images/vcs/components/campaign-contact-sheet-woman.png',
    alt: 'Canonical character reference sheet inside Portals Production',
  },
] as const

export function ProductFeature({
  contextLabel,
  headline,
  lead,
  body,
  primaryCta,
  secondaryCta,
  footnote,
}: ProductFeatureProps) {
  return (
    <section
      data-header-theme="light"
      className="relative z-10 py-fluid-[76,106] text-white"
    >
      <div className="ui-grid items-center gap-y-fluid-[30,52]">
        <div className="col-span-full space-y-24 lg:col-span-12">
          <p className="flex items-center gap-x-10 t-m2 text-white">
            <span aria-hidden="true" className="inline-block size-8 bg-white" />
            <span>{contextLabel}</span>
          </p>
          <h2 className="t-d2-sans max-w-[13em] text-balance">{headline}</h2>
          <p className="t-p-lg-serif max-w-[32em] text-white leading-[1.3]">{lead}</p>
          <p className="t-p-sans max-w-[34em] text-white">{body}</p>
          <div className="flex flex-wrap items-center gap-20 pt-8">
            <CTAButton
              href={secondaryCta.href}
              appearance="plain"
              analyticsLabel={secondaryCta.analyticsLabel}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.analyticsLabel}
            </CTAButton>
            <CTAButton
              href={primaryCta.href}
              appearance="default"
              analyticsLabel={primaryCta.analyticsLabel}
              analyticsIntent={primaryCta.analyticsIntent}
            >
              {primaryCta.analyticsLabel}
            </CTAButton>
          </div>
          <p className="t-p-sm-sans text-white">{footnote}</p>
        </div>

        <div className="col-span-full lg:col-span-11 lg:col-start-14">
          <div className="rounded border border-white/20 bg-white/10 p-16 backdrop-blur-[12px]">
            <div className="mb-12 flex flex-wrap items-center justify-between gap-8 border-b border-white/15 pb-12">
              <span className="t-m2 text-white">px://campaign/character/eliza</span>
              <span className="t-m2 text-white">revision 8 · approved</span>
            </div>
            <div className="grid grid-cols-2 gap-8">
              {PRODUCTION_PREVIEW_FRAMES.map((frame) => (
                <div
                  key={frame.src}
                  className="overflow-hidden rounded-[2px] border border-white/15 bg-[var(--interactive-navy)]"
                >
                  <img
                    src={frame.src}
                    alt={frame.alt}
                    className="aspect-[7/8] w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>
            <div className="mt-12 grid grid-cols-3 gap-8 border-t border-white/15 pt-12 t-p-sm-sans text-white">
              <span>Identity locked</span>
              <span>Prompts preserved</span>
              <span>Lineage verifiable</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
