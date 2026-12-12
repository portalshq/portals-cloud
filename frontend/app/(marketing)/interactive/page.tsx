import type { Metadata } from 'next'
import { CTAButton } from '@/components/CTAButton'
import Faq from '@/components/FAQ'
import {
  CinematicHero,
  ConversionCTA,
  CrossAwarenessStrip,
  ExperienceShowcase,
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
  PLATFORM_PILLARS,
} from '@/lib/interactive/content'
import { INTERACTIVE_PILOT_OFFER } from '@/lib/interactive/pilot'
import { BEARS_SIMULATION_SCENARIO } from '@/lib/interactive/simulation'
import { breadcrumbJsonLd, faqJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'
import { cdnImageUrl } from '@/lib/cdn'
import { SocialDynamicsGrid } from '@/components/interactive/SocialDynamicsGrid'
import { cn } from '@/lib/utils'
import { Capabilities } from '@/components/interactive/Capabilities'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import { FormatCards } from '@/components/interactive/FormatCards'

export const metadata: Metadata = marketingMetadata({
  title: 'Portals Interactive — Create Live Entertainment Your Audience Can Change | portals',
  description:
    'Turn stories, shows, and branded experiences into live interactive media. Explore working proof, formats, and the fixed-price $1,500 Interactive Pilot.',
  path: '/interactive',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'interactive entertainment',
    'interactive channels',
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
      <style>{`
        .social-bubble {
          backdrop-filter: blur(8px);
          background: rgba(20, 20, 20, 0.6);
          border: 1px solid rgba(255, 177, 196, 0.2);
        }
      `}</style>
      <main className="relative z-(--z-main) text-white">
        <HeroPathRoot className="relative z-(--z-main) text-white">
        <div className="pointer-events-none h-0 w-full" aria-hidden="true" data-webgl-marker="scrollFrom" data-webgl-position="0" data-webgl-easing="easeInOut" />
        <div className="pointer-events-none h-0 w-full" aria-hidden="true" data-webgl-marker="scrollTo" data-webgl-position="0.96" />
        
        <div className="relative h-full group">
          <div className="z-[22] absolute top-1/3 left-1/5 hidden lg:block social-bubble p-4 rounded-2xl max-w-[200px] animate-bounce duration-[5000ms] font-normal">
          <p className="text-xs text-secondary mb-1 font-normal">live chat</p>
          <p className="text-sm text-on-surface font-normal">"no way they chose that path!"</p>
          <div className="mt-4 pt-4 border-t border-primary/20 font-normal"><p className="text-xs text-secondary mb-1 font-normal">live chat</p><p className="text-sm text-on-surface font-normal">"can't believe that just happened!"</p></div>
          </div>
          <div className="z-[22] absolute bottom-1/2 right-1/3 hidden lg:block social-bubble p-4 rounded-2xl max-w-[200px] font-normal">
            <p className="text-xs text-secondary mb-1 font-normal">audience polls</p>
            <p className="text-[13px] text-on-surface font-normal">64% voted to enter the vault</p>
          </div>

          <div className="absolute z-[21] inset-0 bg-gradient-to-t from-black/70 from-10% to-transparent to-100% pointer-events-none" />
          <video
            poster={cdnImageUrl('group_hands.png')}
            autoPlay
            muted
            playsInline
            preload="none"
            aria-hidden="true"
            className="pointer-events-none absolute z-20 h-full w-full object-[45%_0] object-cover"
          >
            <source
              src={cdnImageUrl('group_hands.mp4')}
              type="video/mp4"
              media="(prefers-reduced-motion: no-preference)"
            />
          </video>
          <CinematicHero
            {...INTERACTIVE_LANDING_CONTENT.hero}
            className="md:self-end"
            headingLevel="d2"
            />
        </div>

        <section
          id="features"
          data-header-theme="light"
          className="relative z-10 text-white"
        >
          <div className="grid grid-cols-1 md:grid-cols-2">
            {INTERACTIVE_LANDING_CONTENT.features.map(feature => (
              <div key={feature.heading} className="relative group cursor-default">
                <img src={feature.image} alt={feature.heading} className="object-cover w-full h-full brightness-70 group-hover:brightness-100 transition-all duration-240" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
                <div className="absolute p-sms bottom-0 left-0 flex flex-col gap-10">
                <h3 className="t-h3-sans">{feature.heading}</h3>
                <p className="t-p-sans">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <SocialDynamicsGrid />

        {/* <ExperienceShowcase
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
        /> */}

          {/* <ExperienceShowcase
            id="experience-showcase"
            interactiveHero
            {...HOMEPAGE_CONTENT.showcase}
          /> */}

          <ProcessSteps
            id="how-it-works"
            contextLabel={INTERACTIVE_LANDING_CONTENT.howItWorks.contextLabel}
            headline={INTERACTIVE_LANDING_CONTENT.howItWorks.headline}
            description={INTERACTIVE_LANDING_CONTENT.howItWorks.description}
            steps={HOMEPAGE_PROCESS_STEPS}
            cta={{
              href: '/account',
              label: 'Launch your channel',
              analyticsIntent: 'launch_channel',
            }}
          />

          <Capabilities className="pb-fluid-[76,106]" />

        <section
          data-header-theme="light"
          className="relative z-10 h-[100svh] py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52] md:h-full md:min-h-0 md:grid-rows-[auto_minmax(0,1fr)]">
            <div className="col-span-full space-y-20 lg:col-span-16">

              <h2 className="t-d2-sans max-w-[14em] text-balance">
                {HOMEPAGE_CONTENT.formats.headline}
              </h2>

            </div>

            <FormatCards formats={INTERACTIVE_FORMATS} />

            {/* <div className="col-span-full flex flex-col gap-16 lg:flex-row lg:items-center lg:justify-between">
              <CTAButton
                href={HOMEPAGE_CONTENT.formats.cta.href}
                appearance="default"
                analyticsLabel={HOMEPAGE_CONTENT.formats.cta.label}
                analyticsIntent={HOMEPAGE_CONTENT.formats.cta.analyticsIntent}
              >
                {HOMEPAGE_CONTENT.formats.cta.label}
              </CTAButton>
             { HOMEPAGE_CONTENT.formats.footnote && <p className="t-p-sm-sans text-white">
                {HOMEPAGE_CONTENT.formats.footnote}
              </p>}
            </div> */}
          </div>
        </section>

          {/* <section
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

              <FormatCards formats={INTERACTIVE_FORMATS} showMechanics />
            </div>
          </section> */}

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

          <section
            data-header-theme="light"
            className="relative z-10 mx-sms mt-fluid-[76,106] bg-white/12 rounded-[2em] text-white"
          >
            <div className="ui-grid pt-sms pb-fluid-[32,64] gap-y-30">
              <div className="col-span-full space-y-20">

                <h2 className="t-d2-sans max-w-[15em] text-balance">
                  {INTERACTIVE_LANDING_CONTENT.useCases.headline}
                </h2>
                <p className="t-p-lg-sans max-w-[36em] text-balance">
                  {INTERACTIVE_LANDING_CONTENT.useCases.description}
                </p>
              </div>
              <div className="col-span-full w-full flex flex-wrap mx-auto gap-28">
                {INTERACTIVE_LANDING_CONTENT.finalCta?.secondaryCta ? (<CTAButton
                  href={INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta.href}
                  appearance="plain"
                  analyticsLabel={INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta.label}
                  analyticsIntent={INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta.analyticsIntent}
                >
                  {INTERACTIVE_LANDING_CONTENT.finalCta.secondaryCta.label}
                </CTAButton>) : null}
                <CTAButton
                  href={INTERACTIVE_LANDING_CONTENT.finalCta?.primaryCta.href}
                  appearance="interactive"
                  analyticsLabel={INTERACTIVE_LANDING_CONTENT.finalCta?.primaryCta.label}
                  analyticsIntent={INTERACTIVE_LANDING_CONTENT.finalCta?.primaryCta.analyticsIntent}
                  className="tracking-normal"
                >
                  {INTERACTIVE_LANDING_CONTENT.finalCta?.primaryCta.label}
                </CTAButton>
              </div>
              <div className="col-span-full grid grid-cols-1 gap-[4rem] lg:grid-cols-2">
                {INTERACTIVE_USE_CASES.map((item) => (
                  <article
                    key={item.index}
                    className="space-y-14 border-t border-white/25 pt-24"
                  >
                    <div className="flex items-center gap-x-8">
                      <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
                      <span className="t-m3">{item.segment}</span>
                    </div>
                    <h3 className="t-h3-sans">{item.headline}</h3>
                    {/* <p className="t-p-sans">{item.proposition}</p> */}
                    <p className="t-p-sm-sans">( {item.exampleApplication} )</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          

          {/* <ProductFeature {...HOMEPAGE_CONTENT.productionFeature} /> */}

          {/* <section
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
          </section> */}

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


        <div className="flex max-lg:flex-col items-stretch gap-sms max-w-[80%] mx-auto pb-fluid-[76,106]">
          <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.interactiveLanding} />
          <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.productionPlatform} />
        </div>

        {/* <ConversionCTA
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
          <h2 className="t-global-cta_heading text-center">Ready to build the future of entertainment?</h2>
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
      </HeroPathRoot>
      </main>
    </>
  )
}
