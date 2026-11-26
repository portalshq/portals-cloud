import type { Metadata } from 'next'
import { CTAButton } from '@/components/CTAButton'
import {
  CinematicHero,
  ConversionCTA,
  EditorialStatement,
  ExperienceShowcase,
  FormatCard,
  ProcessSteps,
  ProductEcosystem,
  ProductFeature,
} from '@/components/interactive'
import {
  ECOSYSTEM_OFFERINGS,
  HOMEPAGE_CONTENT,
  HOMEPAGE_PROCESS_STEPS,
  INTERACTIVE_FORMATS,
} from '@/lib/interactive/content'
import {
  BEARS_SIMULATION_SCENARIO,
  HERO_PREVIEW_SCENARIO,
} from '@/lib/interactive/simulation'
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
      <main className="relative z-(--z-main) text-white">
        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="scrollFrom"
          data-webgl-position="0"
          data-webgl-easing="easeInOut"
        />

        <CinematicHero
          {...HOMEPAGE_CONTENT.hero}
          previewScenario={HERO_PREVIEW_SCENARIO}
          headingLevel="d1"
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

        <ExperienceShowcase
          id="experience-showcase"
          contextLabel={HOMEPAGE_CONTENT.showcase.contextLabel}
          headline={HOMEPAGE_CONTENT.showcase.headline}
          description={HOMEPAGE_CONTENT.showcase.description}
          scenario={BEARS_SIMULATION_SCENARIO}
          primaryCta={HOMEPAGE_CONTENT.showcase.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.showcase.secondaryCta}
          footnote={HOMEPAGE_CONTENT.showcase.footnote}
        />

        <section
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-[32px]">
            <div className="col-span-full space-y-20 lg:col-span-16">
              {HOMEPAGE_CONTENT.formats.contextLabel && (
                <p className="flex items-center gap-x-10 t-m2 text-white">
                  <span>{HOMEPAGE_CONTENT.formats.contextLabel}</span>
                </p>
              )}
              <h2 className="t-d2-sans max-w-[14em] text-balance">
                {HOMEPAGE_CONTENT.formats.headline}
              </h2>
              {HOMEPAGE_CONTENT.formats.description && (
                <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">
                  {HOMEPAGE_CONTENT.formats.description}
                </p>
              )}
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
          contextLabel={HOMEPAGE_CONTENT.howItWorks.contextLabel}
          headline={HOMEPAGE_CONTENT.howItWorks.headline}
          description={HOMEPAGE_CONTENT.howItWorks.description}
          steps={HOMEPAGE_PROCESS_STEPS}
          cta={HOMEPAGE_CONTENT.howItWorks.cta}
        />

        <ConversionCTA {...HOMEPAGE_CONTENT.finalCta} />
      </main>
    </>
  )
}
