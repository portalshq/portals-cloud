import type { Metadata } from 'next'
import { CTAButton } from '@/components/CTAButton'
import {
  CinematicHero,
  ConversionCTA,
  EditorialFeed,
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
          className="pointer-events-none h-px w-full"
          aria-hidden="true"
          data-webgl-marker="scrollFrom"
          data-webgl-position="0"
          data-webgl-easing="easeInOut"
        />

        {/* 02 — Hero */}
        <CinematicHero
          contextLabel={HOMEPAGE_CONTENT.hero.contextLabel}
          headlineSansBefore={HOMEPAGE_CONTENT.hero.headlineSansBefore}
          headlineSerif={HOMEPAGE_CONTENT.hero.headlineSerif}
          subheadline={HOMEPAGE_CONTENT.hero.subheadline}
          primaryCta={HOMEPAGE_CONTENT.hero.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.hero.secondaryCta}
          supportingLine={HOMEPAGE_CONTENT.hero.supportingLine}
          previewScenario={HERO_PREVIEW_SCENARIO}
          headingLevel="d1"
        />

        <div
          className="pointer-events-none h-px w-full"
          aria-hidden="true"
          data-webgl-marker="scrollTo"
          data-webgl-position="0.96"
        />

        {/* 03 — The Shift */}
        <EditorialStatement
          contextLabel={HOMEPAGE_CONTENT.shift.contextLabel}
          headline={HOMEPAGE_CONTENT.shift.headline}
          lead={HOMEPAGE_CONTENT.shift.lead}
          traditional={HOMEPAGE_CONTENT.shift.traditional}
          interactive={HOMEPAGE_CONTENT.shift.interactive}
          closing={HOMEPAGE_CONTENT.shift.closing}
        />

        {/* 04 — Interactive Experience Showcase (Bears) */}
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

        {/* 05 — What You Can Create (Formats) */}
        <section
          data-header-theme="light"
          className="relative z-10 py-fluid-[76,106] text-white"
        >
          <div className="ui-grid gap-y-fluid-[32,48]">
            <div className="col-span-full space-y-20 lg:col-span-14">
              <p className="flex items-center gap-x-10 t-m2 text-white/80">
                <span
                  aria-hidden="true"
                  className="inline-block size-8 bg-[var(--interactive-coral)]"
                />
                <span>{HOMEPAGE_CONTENT.formats.contextLabel}</span>
              </p>
              <h2 className="t-d2-sans max-w-[14em] text-balance">
                {HOMEPAGE_CONTENT.formats.headline}
              </h2>
              <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">
                {HOMEPAGE_CONTENT.formats.description}
              </p>
            </div>

            <div className="col-span-full grid grid-cols-1 gap-16 md:grid-cols-2 lg:grid-cols-3">
              {INTERACTIVE_FORMATS.map((format) => (
                <FormatCard key={format.id} format={format} />
              ))}
            </div>

            <div className="col-span-full flex flex-col gap-16 lg:flex-row lg:items-center lg:justify-between">
              <CTAButton
                href={HOMEPAGE_CONTENT.formats.cta.href}
                appearance="default"
                analyticsLabel={HOMEPAGE_CONTENT.formats.cta.label}
                analyticsIntent={HOMEPAGE_CONTENT.formats.cta.analyticsIntent}
              >
                {HOMEPAGE_CONTENT.formats.cta.label}
              </CTAButton>
              <p className="t-p-sm-sans text-white/80">
                {HOMEPAGE_CONTENT.formats.footnote}
              </p>
            </div>
          </div>
        </section>

        {/* 06 — The Portals Ecosystem */}
        <ProductEcosystem
          contextLabel={HOMEPAGE_CONTENT.ecosystem.contextLabel}
          headline={HOMEPAGE_CONTENT.ecosystem.headline}
          description={HOMEPAGE_CONTENT.ecosystem.description}
          offerings={ECOSYSTEM_OFFERINGS}
          closing={HOMEPAGE_CONTENT.ecosystem.closing}
          conceptualNote={HOMEPAGE_CONTENT.ecosystem.conceptualNote}
        />

        {/* 07 — How It Works */}
        <ProcessSteps
          id="how-it-works"
          contextLabel={HOMEPAGE_CONTENT.howItWorks.contextLabel}
          headline={HOMEPAGE_CONTENT.howItWorks.headline}
          description={HOMEPAGE_CONTENT.howItWorks.description}
          steps={HOMEPAGE_PROCESS_STEPS}
          cta={HOMEPAGE_CONTENT.howItWorks.cta}
        />

        {/* 08 — Production Infrastructure */}
        <ProductFeature
          contextLabel={HOMEPAGE_CONTENT.productionFeature.contextLabel}
          headline={HOMEPAGE_CONTENT.productionFeature.headline}
          lead={HOMEPAGE_CONTENT.productionFeature.lead}
          body={HOMEPAGE_CONTENT.productionFeature.body}
          primaryCta={HOMEPAGE_CONTENT.productionFeature.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.productionFeature.secondaryCta}
          footnote={HOMEPAGE_CONTENT.productionFeature.footnote}
        />

        {/* 09 — Journal / Newsletter */}
        <EditorialFeed
          contextLabel={HOMEPAGE_CONTENT.journal.contextLabel}
          headline={HOMEPAGE_CONTENT.journal.headline}
          description={HOMEPAGE_CONTENT.journal.description}
          posts={posts}
          primaryCta={HOMEPAGE_CONTENT.journal.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.journal.secondaryCta}
          footnote={HOMEPAGE_CONTENT.journal.footnote}
        />

        {/* 10 — Final Conversion Section */}
        <ConversionCTA
          contextLabel={HOMEPAGE_CONTENT.finalCta.contextLabel}
          headline={HOMEPAGE_CONTENT.finalCta.headline}
          description={HOMEPAGE_CONTENT.finalCta.description}
          primaryCta={HOMEPAGE_CONTENT.finalCta.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.finalCta.secondaryCta}
          supportingLine={HOMEPAGE_CONTENT.finalCta.supportingLine}
        />
      </main>
    </>
  )
}
