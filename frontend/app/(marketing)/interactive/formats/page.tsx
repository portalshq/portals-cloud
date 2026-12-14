import type { Metadata } from 'next'
import {
  ConversionCTA,
  CrossAwarenessStrip,
  FormatCard,
  ProductEcosystem,
} from '@/components/interactive'
import {
  CROSS_AWARENESS_PLACEMENTS,
  ECOSYSTEM_OFFERINGS,
  HOMEPAGE_CONTENT,
  INTERACTIVE_FORMATS,
} from '@/lib/interactive/content'
import { breadcrumbJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'
import { Capabilities } from '@/components/interactive/Capabilities'

export const metadata: Metadata = marketingMetadata({
  title: 'Interactive Formats — Stories, Live Shows & Brand Experiences | portals',
  description:
    'Explore repeatable interactive entertainment formats on Portals: interactive story episodes, live participatory shows, and interactive brand experiences.',
  path: '/interactive/formats',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'create live interactive shows',
    'live shows with audience voting',
    'interactive story episodes',
    'persistent story worlds',
    'AI interactive storytelling',
    'live participatory shows',
    'interactive brand experiences',
    'interactive entertainment formats',
  ],
})

export default function InteractiveFormatsPage() {
  const structuredData = [
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive', path: '/interactive' },
      { name: 'Formats', path: '/interactive/formats' },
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
        <section className="ui-grid gap-y-fluid-[30,52] py-fluid-[48,76]">
          <div className="col-span-full space-y-24 lg:col-span-16">
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
              <span>Portals Interactive · Format portfolio</span>
            </p>
            <h1 className="t-d2-sans max-w-[14em] text-balance">
              Repeatable formats for{' '}
              <strong className="t-d2-serif font-normal">collective participation.</strong>
            </h1>
            <p className="t-p-lg-serif max-w-[36em] text-white leading-[1.3]">
              Creative teams rarely want to engineer an interactive media runtime from scratch. They want to launch a compelling participatory experience on a clear budget. We lead initial pilots with our working Interactive Story Episode template and scope additional formats alongside real demand.
            </p>
          </div>
        </section>

        <section className="ui-grid gap-y-32 py-fluid-[32,64]">
          <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-3">
            {INTERACTIVE_FORMATS.map((format) => (
              <FormatCard key={format.id} format={format} showMechanics />
            ))}
          </div>
          <p className="col-span-full t-p-sm-sans text-white">
            Interactive Story Episodes is currently offered as the fixed-price $1,500 Interactive Pilot template. Live Participatory Shows and Interactive Brand Experiences are exploratory concepts scoped per project.
          </p>
        </section>

        <Capabilities />

        <ProductEcosystem
                  {...HOMEPAGE_CONTENT.ecosystem}
                  offerings={ECOSYSTEM_OFFERINGS}
                />

        

        <CrossAwarenessStrip placement={CROSS_AWARENESS_PLACEMENTS.interactiveLanding} />

        <ConversionCTA
          contextLabel="Test a format"
          headline="Pilot an interactive story episode with your audience."
          description="Bring your characters, story, or brand concept and run a guided pilot session for $1,500."
          primaryCta={{
            href: '/interactive/pilot',
            analyticsLabel: 'Start an Interactive Pilot — $1,500',
            analyticsIntent: 'interactive_pilot',
          }}
          secondaryCta={{
            href: '/interactive/channels/bears',
            analyticsLabel: 'Explore Bears prototype',
            analyticsIntent: 'bears_showcase',
          }}
        />
      </main>
    </>
  )
}
