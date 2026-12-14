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
  ProductEcosystem,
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
  INFRASTRUCTURE_LANDING_CONTENT,
  ECOSYSTEM_OFFERINGS,
  PLATFORM_PILLARS,
} from '@/lib/interactive/content'
import { INTERACTIVE_PILOT_OFFER } from '@/lib/interactive/pilot'
import { BEARS_SIMULATION_SCENARIO } from '@/lib/interactive/simulation'
import { breadcrumbJsonLd, faqJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Portals Interactive — Create Live Entertainment Your Audience Can Change | portals',
  description:
    'Turn stories, shows, and branded experiences into live interactive media.',
  path: '/interactive/infrastructure',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'interactive entertainment',
    'interactive channels',
    'platform for next-generation broadcast media',
    'next-generation broadcast media platform',
    'interactive entertainment infrastructure',
    'launch interactive entertainment',
    'live audience participation',
    'create live interactive shows',
    'live shows with audience voting',
    'persistent story worlds',
    'AI interactive storytelling',
    'interactive show production',
    'audience-driven storytelling',
    'interactive pilot',
  ],
})

export default function InfrastructureLandingPage() {
  const structuredData = [
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive', path: '/interactive' },
      { name: 'Infrastructure', path: '/interactive/infrastructure' },
    ]),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="relative z-(--z-main) text-white">
        <div className="pointer-events-none h-0 w-full" aria-hidden="true" data-webgl-marker="scrollFrom" data-webgl-position="0" data-webgl-easing="easeInOut" />
        <div className="pointer-events-none h-0 w-full" aria-hidden="true" data-webgl-marker="scrollTo" data-webgl-position="0.96" />
        <CinematicHero
          {...INFRASTRUCTURE_LANDING_CONTENT.hero}
        />

        <section
          data-header-theme="light"
          className="relative z-10 ui-grid gap-y-32 py-fluid-[48,76] text-white"
        >
          <h2 className="t-d2-sans col-span-full">The platform for mass participation.</h2>
          <div className="col-span-full space-y-16 border-t border-white/25 pt-20 lg:col-span-7 lg:row-span-2">
            <h3 className="t-h3-sans">Key Metrics</h3>
            <dl className="grid gap-20 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <dt className="t-p-lg-sans">$0 / month</dt>
                <dd>Cost per dormant channel. Compute scales strictly with active traffic.</dd>
              </div>
              <div>
                <dt className="t-p-lg-sans">1s</dt>
                <dd>Lazy-start latency. Environments are live instantly upon arrival.</dd>
              </div>
              <div>
                <dt className="t-p-lg-sans">∞</dt>
                <dd>Parallel channels. Every channel runs independently; scale is additive, not multiplicative.</dd>
              </div>
              <div>
                <dt className="t-p-lg-sans">One SDK</dt>
                <dd>Composed entirely from unified NAP-SDK primitives.</dd>
              </div>
            </dl>
          </div>
          <div className="col-span-full space-y-16 border-t border-white/25 pt-20 lg:col-span-16 lg:col-start-9">
            <h3 className="t-h3-sans">Performance & Architecture</h3>
            <div className="grid gap-24 sm:grid-cols-2">
              <div className="space-y-16">
                <div>
                  <h4 className="t-p-lg-sans">Instant Redirect</h4>
                  <p>The platform routes live traffic immediately upon arrival. Zero loading screens.</p>
                </div>
                <div>
                  <h4 className="t-p-lg-sans">Presence-Triggered Lifecycle</h4>
                  <p>Lazy-start services ensure you never pay for empty environments.</p>
                  <p>Compute scales dynamically with actual presence—the cost of a channel with zero active connections is zero.</p>
                </div>
              </div>
              <div className="space-y-12">
                <p>At 100 concurrent channels, compute is billed only for the exact active subset, never the full allocation.</p>
                <ul className="list-disc space-y-4 pl-18">
                  <li>Compute: Pay-as-you-run.</li>
                  <li>Global Content Delivery: Native and optimized.</li>
                  <li>Unlimited channels.</li>
                  <li>AI Generation: Included natively via SDK. BYOK is not supported at this time.</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="col-span-full space-y-16 border-t border-white/25 pt-20 lg:col-span-16 lg:col-start-9">
            <h3 className="t-h3-sans">For Developers</h3>
            <div className="grid gap-24 sm:grid-cols-2">
              <div>
                <h4 className="t-p-lg-sans">Rapid Deployment</h4>
                <p>Build, scale, and deploy a working application infrastructure instantly using the NAP-SDK.</p>
              </div>
              <div>
                <h4 className="t-p-lg-sans">Exact Dev/Prod Parity</h4>
                <p>The identical stack runs on your local machine and in production. No mock services, no configuration drift, no deployment surprises.</p>
              </div>
            </div>
          </div>
        </section>

        <ProductEcosystem
          {...HOMEPAGE_CONTENT.ecosystem}
          offerings={ECOSYSTEM_OFFERINGS}
        />
        
        <section className="ui-grid gap-y-fluid-[30,52] py-fluid-[64,96]">
            <div className="col-span-full space-y-16 lg:col-span-14">
              <p className="t-m2 text-white">Why formats scale</p>
              <h2 className="t-d2-sans max-w-[14em] text-balance">
                Three systems combined behind every repeatable format.
              </h2>
            </div>
            <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-3">
              {PLATFORM_PILLARS.map((pillar: any) => (
                <article key={pillar.index} className="border-t border-white/25 pt-20 space-y-12">
                  <p className="flex items-center gap-x-8 t-m2 text-white">
                    <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
                    <span>{pillar.index}</span>
                  </p>
                  <h3 className="t-h3-sans text-white">{pillar.title}</h3>
                  <p className="t-p-sans text-white">{pillar.description}</p>
                </article>
              ))}
            </div>
          </section>

          <ProductFeature {...HOMEPAGE_CONTENT.productionFeature} />

          <div className="flex max-lg:flex-col items-stretch gap-sms max-w-[80%] mx-auto pb-fluid-[76,106]">
            <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.interactiveLanding} />
            <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.productionPlatform} />
          </div>

        <section
          id="faq"
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full mx-auto max-w-3xl space-y-16 lg:text-center">
              <h2 className="t-d2-sans text-balance">Frequently asked questions</h2>
            </div>
            <Faq faqs={[...INTERACTIVE_FAQS]} />
          </div>
        </section>

{/*
        <ConversionCTA
          contextLabel={INTERACTIVE_LANDING_CONTENT.finalCta.contextLabel}
          headline={INTERACTIVE_LANDING_CONTENT.finalCta.headline}
          description={INTERACTIVE_LANDING_CONTENT.finalCta.description}
          primaryCta={INTERACTIVE_LANDING_CONTENT.finalCta.primaryCta}
          secondaryCta={INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta}
        /> */}

         <section
            id="interactive-final-cta"
            data-header-theme="light"
            className="relative flex flex-col items-center gap-20 z-10 max-w-[85%] py-fluid-[76,106] text-white mx-auto">
          <h2 className="t-global-cta_heading text-center">Join us in building the future of entertainment</h2>
          <p className="t-p-lg-sans">Launch interactive channels for global audiences.</p>
          <CTAButton
            href="/interactive/pilot"
            appearance="interactive"
            analyticsLabel="interactive-final-cta"
            analyticsIntent="interactive_pilot"
          >
              Launch your channel
          </CTAButton>
        </section>
      </main>
    </>
  )
}
