import type { Metadata } from 'next'
import { CTAButton } from '@/components/CTAButton'
import Faq from '@/components/FAQ'
import {
  CinematicHero,
  ConversionCTA,
  CrossAwarenessStrip,
  ExperienceShowcase,
  FormatCard,
  ProcessSteps,
  ProductFeature,
} from '@/components/interactive'
import {
  CROSS_AWARENESS_PLACEMENTS,
  HOMEPAGE_CONTENT,
  INTERACTIVE_FAQS,
  INTERACTIVE_FORMATS,
  INTERACTIVE_LANDING_CONTENT,
  HOMEPAGE_PROCESS_STEPS,
  INTERACTIVE_USE_CASES,
} from '@/lib/interactive/content'
import { INTERACTIVE_PILOT_OFFER } from '@/lib/interactive/pilot'
import { BEARS_SIMULATION_SCENARIO } from '@/lib/interactive/simulation'
import { breadcrumbJsonLd, faqJsonLd, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Portals Interactive — Create Live Entertainment Your Audience Can Change | portals',
  description:
    'Turn stories, shows, and branded experiences into live interactive media. Explore working proof, formats, and the fixed-price $1,500 Interactive Pilot.',
  path: '/interactive',
  keywords: [
    'interactive entertainment',
    'interactive channels',
    'live audience participation',
    'interactive show production',
    'audience-driven storytelling',
    'interactive pilot',
  ],
})

export default function InteractiveLandingPage() {
  const structuredData = [
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive', path: '/interactive' },
    ]),
    faqJsonLd(INTERACTIVE_FAQS),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="relative z-(--z-main) text-white">
        {/* 01 · Hero */}
        <CinematicHero
          contextLabel={INTERACTIVE_LANDING_CONTENT.hero.contextLabel}
          headlineSansBefore="Create entertainment "
          headlineSerif="your audience can change."
          subheadline={INTERACTIVE_LANDING_CONTENT.hero.subheadline}
          primaryCta={INTERACTIVE_LANDING_CONTENT.hero.primaryCta}
          secondaryCta={INTERACTIVE_LANDING_CONTENT.hero.secondaryCta}
          headingLevel="d2"
        />

        {/* 02 · Proof — interactive cause-and-effect demonstration */}
        <ExperienceShowcase
          id="experience-proof"
          contextLabel={INTERACTIVE_LANDING_CONTENT.proof.contextLabel}
          headline={INTERACTIVE_LANDING_CONTENT.proof.headline}
          description={INTERACTIVE_LANDING_CONTENT.proof.description}
          scenario={BEARS_SIMULATION_SCENARIO}
          sequenceSteps={INTERACTIVE_LANDING_CONTENT.proof.sequenceSteps}
          primaryCta={{
            href: '/interactive/channels/bears',
            label: 'Explore the Bears prototype',
            analyticsIntent: 'bears_showcase',
          }}
          secondaryCta={{
            href: '/interactive/pilot',
            label: 'Launch an interactive pilot — $1,500',
            analyticsIntent: 'interactive_pilot',
          }}
        />

        {/* 03 · Formats */}
        <section
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full space-y-20 lg:col-span-14">
              <p className="flex items-center gap-x-10 t-m2 text-white">
                <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
                <span>{INTERACTIVE_LANDING_CONTENT.formats.contextLabel}</span>
              </p>
              <h2 className="t-d2-sans max-w-[14em] text-balance">
                {INTERACTIVE_LANDING_CONTENT.formats.headline}
              </h2>
              <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">
                {INTERACTIVE_LANDING_CONTENT.formats.description}
              </p>
            </div>

            <div className="col-span-full grid grid-cols-1 gap-16 md:grid-cols-2 lg:grid-cols-3">
              {INTERACTIVE_FORMATS.map((format) => (
                <FormatCard key={format.id} format={format} showMechanics />
              ))}
            </div>
          </div>
        </section>

        {/* 04 · How It Works */}
        <ProcessSteps
          id="how-it-works"
          contextLabel={INTERACTIVE_LANDING_CONTENT.howItWorks.contextLabel}
          headline={INTERACTIVE_LANDING_CONTENT.howItWorks.headline}
          description={INTERACTIVE_LANDING_CONTENT.howItWorks.description}
          steps={HOMEPAGE_PROCESS_STEPS}
          cta={{
            href: '/interactive/pilot',
            label: 'Review the $1,500 pilot scope',
            analyticsIntent: 'interactive_pilot',
          }}
        />

        {/* 05 · Audience / Use Cases */}
        <section
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full space-y-20 lg:col-span-14">
              <p className="flex items-center gap-x-10 t-m2 text-white">
                <span aria-hidden="true" className="inline-block size-8 bg-white" />
                <span>{INTERACTIVE_LANDING_CONTENT.useCases.contextLabel}</span>
              </p>
              <h2 className="t-d2-sans max-w-[15em] text-balance">
                {INTERACTIVE_LANDING_CONTENT.useCases.headline}
              </h2>
              <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">
                {INTERACTIVE_LANDING_CONTENT.useCases.description}
              </p>
            </div>

            <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-2">
              {INTERACTIVE_USE_CASES.map((item) => (
                <article
                  key={item.index}
                  className="space-y-14 border-t border-white/25 pt-24"
                >
                  <div className="flex items-center gap-x-8">
                    <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
                    <span className="t-m2 text-white">{item.index} · {item.segment}</span>
                  </div>
                  <h3 className="t-h3-sans text-white">{item.headline}</h3>
                  <p className="t-p-sans text-white">{item.proposition}</p>
                  <p className="t-p-sm-sans text-white">Example: {item.exampleApplication}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <ProductFeature
          contextLabel={HOMEPAGE_CONTENT.productionFeature.contextLabel}
          headline={HOMEPAGE_CONTENT.productionFeature.headline}
          lead={HOMEPAGE_CONTENT.productionFeature.lead}
          body={HOMEPAGE_CONTENT.productionFeature.body}
          primaryCta={HOMEPAGE_CONTENT.productionFeature.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.productionFeature.secondaryCta}
          footnote={HOMEPAGE_CONTENT.productionFeature.footnote}
        />

        {/* 06 · Commercial Offer — Single fixed-price $1,500 Interactive Pilot */}
        <section
          id="offer"
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full space-y-20 lg:col-span-14">
              <p className="flex items-center gap-x-10 t-m2 text-white">
                <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
                <span>{INTERACTIVE_PILOT_OFFER.eyebrow}</span>
              </p>
              <h2 className="t-d2-sans max-w-[14em] text-balance">
                One interactive pilot. One fixed price.
              </h2>
              <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">
                {INTERACTIVE_PILOT_OFFER.tagline}
              </p>
            </div>

            <div className="col-span-full interactive-stage p-24 md:p-36">
              <div className="grid grid-cols-1 gap-32 lg:grid-cols-12">
                <div className="space-y-20 lg:col-span-5">
                  <div className="space-y-8">
                    <h3 className="t-h3-sans text-white">{INTERACTIVE_PILOT_OFFER.name}</h3>
                    <div className="flex flex-wrap items-baseline gap-x-12">
                      <span className="t-d2-sans tabular-nums text-white">
                        {INTERACTIVE_PILOT_OFFER.priceDisplay}
                      </span>
                      <span className="t-m2 text-white">
                        {INTERACTIVE_PILOT_OFFER.billingCadence}
                      </span>
                    </div>
                  </div>
                  <p className="t-p-sans text-white">
                    {INTERACTIVE_PILOT_OFFER.commercialTermsNote}
                  </p>
                  <div className="pt-8">
                    <CTAButton
                      href="/interactive/pilot"
                      appearance="interactive"
                      analyticsLabel="Start Interactive Pilot ($1,500)"
                      analyticsIntent="interactive_pilot"
                    >
                      Launch an interactive pilot — $1,500
                    </CTAButton>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-24 border-t border-white/15 pt-24 md:grid-cols-2 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-32">
                  <div className="space-y-14">
                    <h4 className="t-m2 text-white">Included in the pilot</h4>
                    <ul className="space-y-10">
                      {INTERACTIVE_PILOT_OFFER.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-x-10 t-p-sm-sans text-white">
                          <span aria-hidden="true" className="text-[var(--interactive-coral)]">+</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-14">
                    <h4 className="t-m2 text-white">Explicitly excluded</h4>
                    <ul className="space-y-10">
                      {INTERACTIVE_PILOT_OFFER.exclusions.map((item) => (
                        <li key={item} className="flex items-start gap-x-10 t-p-sm-sans text-white">
                          <span aria-hidden="true">—</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 07 · Confidence / FAQ */}
        <section
          id="faq"
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full mx-auto max-w-3xl space-y-16 lg:text-center">
              <p className="t-m2 text-white">Confidence before purchase</p>
              <h2 className="t-d2-sans text-balance">Frequently asked questions</h2>
            </div>
            <Faq faqs={[...INTERACTIVE_FAQS]} />
          </div>
        </section>

        <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.interactiveLanding} />

        {/* 08 · Final CTA */}
        <ConversionCTA
          contextLabel={INTERACTIVE_LANDING_CONTENT.finalCta.contextLabel}
          headline={INTERACTIVE_LANDING_CONTENT.finalCta.headline}
          description={INTERACTIVE_LANDING_CONTENT.finalCta.description}
          primaryCta={INTERACTIVE_LANDING_CONTENT.finalCta.primaryCta}
          secondaryCta={INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta}
        />
      </main>
    </>
  )
}
