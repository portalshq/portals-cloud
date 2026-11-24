import Link from 'next/link'
import type { EcosystemOffering } from '@/lib/interactive/content'

type ProductEcosystemProps = {
  contextLabel: string
  headline: string
  description: string
  offerings: readonly EcosystemOffering[]
  closing: string
  conceptualNote: string
}

export function ProductEcosystem({
  contextLabel,
  headline,
  description,
  offerings,
  closing,
  conceptualNote,
}: ProductEcosystemProps) {
  return (
    <section
      data-header-theme="light"
      className="relative z-10 py-fluid-[76,106] text-white"
    >
      <div className="ui-grid gap-y-fluid-[32,48]">
        <div className="col-span-full space-y-20 lg:col-span-14">
          <p className="flex items-center gap-x-10 t-m2 text-white/80">
            <span aria-hidden="true" className="inline-block size-8 bg-white" />
            <span>{contextLabel}</span>
          </p>
          <h2 className="t-d2-sans max-w-[14em] text-balance">{headline}</h2>
          <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">{description}</p>
        </div>

        {/* Conceptual system relationship bar */}
        <div className="col-span-full interactive-panel p-20">
          <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <div className="rounded border border-white/20 bg-[var(--interactive-navy)]/70 p-16">
              <p className="t-m2 text-white/80">Foundation</p>
              <p className="mt-6 t-p-sans font-medium text-white">PX · Persistent entities</p>
              <p className="mt-4 t-p-sm-sans text-white/80">Characters, locations, versions</p>
            </div>
            <div aria-hidden="true" className="hidden t-m2 text-white/80 lg:block">
              →
            </div>
            <div className="rounded border border-white/25 bg-[var(--interactive-navy)]/70 p-16">
              <p className="t-m2 text-white/80">Infrastructure</p>
              <p className="mt-6 t-p-sans font-medium text-white">Portals Production</p>
              <p className="mt-4 t-p-sm-sans text-white/80">Approved releases · production memory</p>
            </div>
            <div aria-hidden="true" className="hidden t-m2 text-[var(--interactive-coral)] lg:block">
              ⇄
            </div>
            <div className="rounded border border-[var(--interactive-coral-border)] bg-[var(--interactive-coral-soft)] p-16">
              <p className="t-m2 text-white">Audience experience</p>
              <p className="mt-6 t-p-sans font-medium text-white">Interactive Channels</p>
              <p className="mt-4 t-p-sm-sans text-white">Live participation & session outcomes</p>
            </div>
          </div>
          <p className="mt-14 t-p-sm-sans text-white/80">{conceptualNote}</p>
        </div>

        <div className="col-span-full grid grid-cols-1 gap-16 lg:grid-cols-3">
          {offerings.map((offering) => {
            const isCoral = offering.accent === 'coral'
            return (
              <Link
                key={offering.id}
                href={offering.href}
                className={`group flex flex-col justify-between gap-20 rounded border p-24 transition-colors duration-240 interactive-focus ${
                  isCoral
                    ? 'border-[var(--interactive-coral-border)] bg-[var(--interactive-navy-surface)]/95 hover:border-[var(--interactive-coral)]'
                    : 'border-white/20 bg-white/10 backdrop-blur-[12px] hover:border-white/50 hover:bg-white/15'
                }`}
              >
                <div className="space-y-14">
                  <div className="flex items-center justify-between gap-8">
                    <span className="flex items-center gap-x-8 t-m2 text-white">
                      <span
                        aria-hidden="true"
                        className={`size-8 ${isCoral ? 'bg-[var(--interactive-coral)]' : 'bg-white'}`}
                      />
                      <span>{offering.index}</span>
                    </span>
                    <span className="t-p-sm-sans text-white/80">{offering.role}</span>
                  </div>
                  <h3 className="t-h3-sans text-white">{offering.name}</h3>
                  <p className="t-p-lg-serif text-white">{offering.headline}</p>
                  <p className="t-p-sans text-white">{offering.description}</p>
                </div>

                <span
                  className={`inline-flex items-center gap-x-8 t-p-sm-sans underline decoration-2 underline-offset-4 ${
                    isCoral
                      ? 'text-[var(--interactive-coral-hover)]'
                      : 'text-white group-hover:text-[var(--interactive-coral-hover)]'
                  }`}
                >
                  <span>{offering.ctaLabel}</span>
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            )
          })}
        </div>

        <div className="col-span-full">
          <p className="t-h3-sans text-white">{closing}</p>
        </div>
      </div>
    </section>
  )
}
