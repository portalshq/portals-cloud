import type { Metadata } from 'next'
import { CTAButton } from '@/components/CTAButton'
import {
  ConversionCTA,
  CrossAwarenessStrip,
  ExperienceShowcase,
} from '@/components/interactive'
import {
  BEARS_EXPERIENCE,
  CROSS_AWARENESS_PLACEMENTS,
} from '@/lib/interactive/content'
import { BEARS_SIMULATION_SCENARIO } from '@/lib/interactive/simulation'
import { breadcrumbJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Bears — Interactive Channels Reference Prototype | portals',
  description:
    'Explore Bears, an original Portals Interactive prototype combining persistent PX character continuity with timed collective audience choices.',
  path: '/interactive/channels/bears',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'Bears interactive channel',
    'persistent story worlds',
    'AI interactive storytelling',
    'interactive story prototype',
    'audience participation demo',
    'Portals Interactive Channels',
  ],
})

export default function BearsExperiencePage() {
  const structuredData = [
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive', path: '/interactive' },
      { name: 'Bears', path: '/interactive/channels/bears' },
    ]),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="relative z-(--z-main) pt-[calc(var(--Header-h)+32px)] text-white">
        <div className="pointer-events-none h-px w-full" aria-hidden="true" data-webgl-marker="scrollFrom" data-webgl-position="0" data-webgl-easing="easeInOut" />
        <div className="pointer-events-none h-px w-full" aria-hidden="true" data-webgl-marker="scrollTo" data-webgl-position="0.96" />
        {/* Hero */}
        <section className="ui-grid items-center gap-y-fluid-[30,52] py-fluid-[48,76]">
          <div className="col-span-full space-y-24 lg:col-span-12">
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
              <span>{BEARS_EXPERIENCE.statusBadge}</span>
            </p>
            <h1 className="t-d2-sans text-balance">
              {BEARS_EXPERIENCE.title} —{' '}
              <strong className="t-d2-serif font-normal">
                {BEARS_EXPERIENCE.subtitle}
              </strong>
            </h1>
            <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">
              {BEARS_EXPERIENCE.summary}
            </p>
            <div className="flex flex-wrap items-center gap-20 pt-8">
              <CTAButton
                href="#participate"
                appearance="interactive"
                analyticsLabel="Try Bears decision simulation"
                analyticsIntent="bears_simulation"
              >
                Try the decision simulation
              </CTAButton>
              <CTAButton
                href="/interactive/pilot?format=interactive-stories"
                appearance="plain"
                analyticsLabel="Create something like Bears"
                analyticsIntent="interactive_pilot"
              >
                Create something like this
              </CTAButton>
            </div>
          </div>

          <div className="col-span-full lg:col-span-12">
            <div className="interactive-stage overflow-hidden">
              <img
                src="/images/interactive/bears/forest-1216.webp"
                alt="Sunlit clearing in the Bears interactive forest world"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-12 border-t border-white/15 px-20 py-14 t-p-sm-sans">
                <span className="text-white">World location · Bears Forest</span>
                <span className="t-m2 text-white">px://bears/location/forest</span>
              </div>
            </div>
          </div>
        </section>

        {/* Watch & Participate — Interactive 2-step labeled simulation */}
        <ExperienceShowcase
          id="participate"
          contextLabel="Watch & participate"
          headline="Step through a two-beat audience choice."
          description="Bears pairs persistent character models with timed collective decisions. Test both decision beats below to observe how audience input changes the shared scene and persists across the episode."
          scenario={BEARS_SIMULATION_SCENARIO}
        />

        {/* Mechanics */}
        <section className="ui-grid gap-y-fluid-[30,52] py-fluid-[64,96]">
          <div className="col-span-full space-y-16 lg:col-span-14">
            <p className="t-m2 text-white">Interaction mechanics</p>
            <h2 className="t-d2-sans max-w-[14em] text-balance">
              What audiences can influence inside Bears.
            </h2>
          </div>

          <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-3">
            {BEARS_EXPERIENCE.mechanics.map((mechanic) => (
              <article
                key={mechanic.index}
                className="interactive-panel space-y-14 p-24"
              >
                <div className="flex items-center gap-x-8">
                  <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
                  <span className="t-m2 text-white">{mechanic.index}</span>
                </div>
                <h3 className="t-h3-sans text-white">{mechanic.name}</h3>
                <p className="t-m2 text-white">{mechanic.spec}</p>
                <p className="t-p-sans text-white">{mechanic.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Production & PX Continuity */}
        <section className="ui-grid items-start gap-y-fluid-[30,52] py-fluid-[64,96]">
          <div className="col-span-full space-y-24 lg:col-span-11">
            <p className="t-m2 text-white">How Bears is produced and controlled</p>
            <h2 className="t-d2-sans max-w-[14em] text-balance">
              Persistent characters meet deterministic live state.
            </h2>
            <p className="t-p-lg-serif text-white leading-[1.3]">
              Production memory tracks the approved characters and locations; the interactive runtime governs what happens when audiences vote.
            </p>
            <ol className="space-y-14">
              {BEARS_EXPERIENCE.productionFlow.map((step, index) => (
                <li
                  key={step.stage}
                  className="border-t border-white/20 pt-14"
                >
                  <p className="t-m2 text-white">0{index + 1} · {step.stage}</p>
                  <p className="mt-6 t-p-sans text-white">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="col-span-full space-y-20 lg:col-span-12 lg:col-start-13">
            <div className="interactive-stage overflow-hidden">
              <img
                src="/images/interactive/bears/papa-character-sheet.png"
                alt="Papa character reference sheet showing front, side, back turnarounds and expressions"
                className="w-full object-cover"
              />
              <div className="space-y-12 border-t border-white/15 p-20">
                <div className="flex flex-wrap items-center justify-between gap-8">
                  <span className="t-p-sans font-medium text-white">Canonical entity registry</span>
                  <span className="t-m2 text-white">9 tracked PX entities</span>
                </div>
                <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                  {BEARS_EXPERIENCE.pxEntities.map((entity) => (
                    <li
                      key={entity.uri}
                      className="rounded border border-white/15 bg-[var(--interactive-navy)] px-12 py-8"
                    >
                      <p className="t-m2 wrap-anywhere text-white">{entity.uri}</p>
                      <p className="mt-4 t-p-sm-sans text-white">{entity.role}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="ui-grid py-fluid-[32,56]">
          <div className="col-span-full interactive-panel space-y-14 p-24 md:p-32">
            <p className="flex items-center gap-x-8 t-m2 text-white">
              <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
              <span>Evidence transparency · {BEARS_EXPERIENCE.honestProof.stage}</span>
            </p>
            <p className="t-p-lg-serif max-w-[42em] text-white leading-[1.3]">
              {BEARS_EXPERIENCE.honestProof.summary}
            </p>
            <p className="t-p-sm-sans text-white">{BEARS_EXPERIENCE.honestProof.note}</p>
          </div>
        </section>

        <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.interactiveDemo} />

        <ConversionCTA
          contextLabel="Build your own channel"
          headline="Create an experience like this with Portals."
          description="Pilot an original interactive story episode for your audience on a fixed $1,500 scope."
          primaryCta={{
            href: '/interactive/pilot?format=interactive-stories',
            analyticsLabel: 'Start an Interactive Pilot — $1,500',
            analyticsIntent: 'interactive_pilot',
          }}
          secondaryCta={{
            href: '/interactive/formats',
            analyticsLabel: 'Explore Interactive Formats',
            analyticsIntent: 'interactive_formats',
          }}
        />
      </main>
    </>
  )
}
