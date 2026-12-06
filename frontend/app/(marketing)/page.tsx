import type { Metadata } from 'next'
import {
  ConversionCTA,
  EditorialStatement,
  ExperienceShowcase,
  FormatCard,
  InteractiveHero,
  ProcessSteps,
  ProductEcosystem,
  ProductFeature,
} from '@/components/interactive'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import {
  ECOSYSTEM_OFFERINGS,
  HOMEPAGE_CONTENT,
  HOMEPAGE_PROCESS_STEPS,
  INTERACTIVE_FORMATS,
} from '@/lib/interactive/content'

import { marketingMetadata, softwareApplicationJsonLd } from '@/lib/seo'
import { getBlogPosts } from '@/sanity/lib/blog'

export const metadata: Metadata = marketingMetadata({
  title: 'Portals — Interactive Entertainment & Creative Production',
  description:
    'Create entertainment audiences can influence. Portals develops interactive experiences and production technology for creators, studios, and brands.',
  path: '/',
  keywords: [
    'interactive entertainment',
    'live audience participation',
    'interactive channels',
    'participatory storytelling',
    'creative production technology',
    'AI creative production',
    'production memory',
  ],
})

export default async function HomePage() {
  const posts = await getBlogPosts().catch(() => [])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareApplicationJsonLd()),
        }}
      />
      <HeroPathRoot className="relative z-(--z-main) text-white">
        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="scrollFrom"
          data-webgl-position="0"
          data-webgl-easing="easeInOut"
        />

        <InteractiveHero
          scene="idle"
          headline={HOMEPAGE_CONTENT.hero.headlineSansBefore}
          supportingCopy={HOMEPAGE_CONTENT.hero.subheadline}
          primaryCta={HOMEPAGE_CONTENT.hero.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.hero.secondaryCta}
        />

        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="scrollTo"
          data-webgl-position="0.96"
        />

        <EditorialStatement
          {...HOMEPAGE_CONTENT.shift}
        />

        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="darkVoidStart"
        />

        <ExperienceShowcase
          id="experience-showcase"
          interactiveHero
          {...HOMEPAGE_CONTENT.showcase}
        />

        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="darkVoidEnd"
        />

        <section
          data-header-theme="light"
          className="relative z-10 min-h-[100svh] py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[30,52]">
            <div className="col-span-full space-y-20 lg:col-span-16">

              <h2 className="t-d2-sans max-w-[14em] text-balance">
                {HOMEPAGE_CONTENT.formats.headline}
              </h2>

            </div>

            <div className="col-span-full grid grid-cols-1 gap-16 md:grid-cols-2 lg:grid-cols-3">
              {INTERACTIVE_FORMATS.map((format) => (
                <FormatCard key={format.id} format={format} />
              ))}
            </div>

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

        <ProductEcosystem
          {...HOMEPAGE_CONTENT.ecosystem}
          offerings={ECOSYSTEM_OFFERINGS}
        />

        <ProcessSteps
          id="how-it-works"
          {...HOMEPAGE_CONTENT.howItWorks}
          steps={HOMEPAGE_PROCESS_STEPS}
        />

        <ConversionCTA {...HOMEPAGE_CONTENT.finalCta} />
      </HeroPathRoot>
    </>
  )
}
