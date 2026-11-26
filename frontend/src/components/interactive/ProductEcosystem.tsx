import Link from 'next/link'
import type { EcosystemOffering } from '@/lib/interactive/content'
import { cn } from '@/lib/utils'
import { CTAButton } from '../CTAButton'

type ProductEcosystemProps = {
  contextLabel?: string
  headline: string
  description: string
  offerings: readonly EcosystemOffering[]
  closing?: string
  conceptualNote?: string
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
      <div className="ui-grid gap-y-fluid-[32,40] mx-auto w-full grid-cols-1 max-w-[64em]">
        <div className="space-y-20 h-fit col-span-full">
          {contextLabel && <p className="flex items-center gap-x-10 t-m2 text-white">
            <span>{contextLabel}</span>
          </p>}
          <h2 className="t-d2-sans text-balance">{headline}</h2>
          <p className="t-p-lg-serif text-white leading-[1.3]">{description}</p>
        {conceptualNote && <p className="mt-14 t-p-sm-sans text-white">{conceptualNote}</p>}
        {closing && <div className="col-span-full">
          <p className="t-h3-sans text-white">{closing}</p>
        </div>}
        </div>

          {/* <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <div className="rounded border border-white/20 bg-[var(--color-px-primary)] text-black p-16">
              <p className="mt-6 t-p-sans font-medium">PX · Persistent entities</p>
              <p className="mt-4 t-p-sm-sans">Characters, locations, versions</p>
            </div>
            <div aria-hidden="true" className="hidden t-m2 text-white lg:block">
              →
            </div>
            <div className="rounded border border-white/25 bg-[var(--interactive-navy)]/70 p-16">
              <p className="t-m2 text-white">Infrastructure</p>
              <p className="mt-6 t-p-sans font-medium text-white">Portals Production</p>
              <p className="mt-4 t-p-sm-sans text-white">Approved releases · production memory</p>
            </div>
            <div aria-hidden="true" className="hidden t-m2 text-[var(--interactive-coral)] lg:block">
              ⇄
            </div>
            <div className="rounded border border-[var(--interactive-coral-border)] bg-[var(--interactive-coral-soft)] p-16">
              <p className="t-m2 text-white">Audience experience</p>
              <p className="mt-6 t-p-sans font-medium text-white">Interactive Channels</p>
              <p className="mt-4 t-p-sm-sans text-white">Live participation & session outcomes</p>
            </div>
          </div> */}

        <div className="col-span-full grid gap-16 md:grid-cols-[1fr_1fr] grid-rows-3 md:grid-rows-[auto_auto]">
          {offerings.map((offering) => {
            const isInteractive = offering.id === 'interactive'
            const isPx = offering.id === 'px'
            return (
              <div
                key={offering.id}
                className={cn(
                  'group relative flex flex-col justify-between gap-20 rounded p-24 transition-colors duration-240 interactive-focus',
                  offering.formatting,
                  offering.accent
                )}
              >
               {offering.image && (
                  <>
                    <div
                      aria-hidden="true"
                      style={{ backgroundImage: `url(${offering.image})` }}
                      className="pointer-events-none absolute inset-0 bg-cover bg-center"
                    />
                  </>
                )}
                <div className="space-y-14 z-10">
                  <div className="flex items-center justify-between gap-8">
                    {offering.index && <span className="flex items-center gap-x-8 t-m2">
                      <span
                        aria-hidden="true"
                        className={`size-8 ${isInteractive ? 'bg-[var(--interactive-coral)]' : 'bg-white'}`}
                      />
                      <span>{offering.index}</span>
                    </span>}
                    {offering.role && <span className="t-p-sm-sans">{offering.role}</span>}
                  </div>
                  <h3 className={cn("t-h3-sans", isPx && "font-[600]")}>{offering.name}</h3>
                  {offering.headline && <p className="t-p-lg-serif">{offering.headline}</p>}
                  {offering.description && <p className="t-p-sans">{offering.description}</p>}
                </div>

                <CTAButton
                href={offering.href}
                appearance="plain"
                  className={`px-0! z-10 text-inherit inline-flex w-fit items-center gap-x-8 t-p-sm-sans underline decoration-2 underline-offset-4 ${
                    isInteractive
                      && 'text-[var(--interactive-coral)] hover:text-[var(--interactive-coral-hover)]'
                  }`}
                >
                  <span>{offering.ctaLabel} <span aria-hidden="true">{' →'}</span></span>
                </CTAButton>
              </div>
            )
          })}
        </div>

        
      </div>
    </section>
  )
}
