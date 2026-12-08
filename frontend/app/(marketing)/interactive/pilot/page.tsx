import type { Metadata } from 'next'
import Faq from '@/components/FAQ'
import { InteractivePilotForm } from '@/components/interactive'
import { INTERACTIVE_FAQS } from '@/lib/interactive/content'
import {
  INTERACTIVE_PILOT_FORMAT_IDS,
  INTERACTIVE_PILOT_OFFER,
  type InteractivePilotFormatId,
} from '@/lib/interactive/pilot'
import { breadcrumbJsonLd, canonical, faqJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Interactive Pilot ($1,500) — Launch Your First Interactive Experience | portals',
  description:
    'One fixed-price $1,500 Interactive Pilot to turn one creative concept into a real audience-participation experience. No annual contract required.',
  path: '/interactive/pilot',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'interactive entertainment pilot',
    'interactive episode pilot',
    'live audience participation pricing',
    'Portals Interactive Pilot',
  ],
})

const ONBOARDING_SEQUENCE = [
  '01 Select a supported interactive format',
  '02 Share your project name, desired window, and 1–2 audience decisions',
  '03 Confirm fixed scope, rehearsal timing, and service agreement',
  '04 Complete hosted $1,500 upfront checkout',
  '05 Guided creative briefing, asset check, rehearsal, and live session',
] as const

function resolveInitialFormat(rawFormat?: string): InteractivePilotFormatId {
  if (
    rawFormat &&
    (INTERACTIVE_PILOT_FORMAT_IDS as readonly string[]).includes(rawFormat)
  ) {
    return rawFormat as InteractivePilotFormatId
  }
  return 'interactive-stories'
}

export default async function InteractivePilotPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string }>
}) {
  const { format } = await searchParams
  const initialFormat = resolveInitialFormat(format)

  const offerJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: 'Portals Interactive Pilot',
    description: INTERACTIVE_PILOT_OFFER.tagline,
    price: String(INTERACTIVE_PILOT_OFFER.priceAmountUsd),
    priceCurrency: 'USD',
    url: canonical('/interactive/pilot'),
    availability: 'https://schema.org/InStock',
  }

  const structuredData = [
    offerJsonLd,
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive', path: '/interactive' },
      { name: 'Interactive Pilot', path: '/interactive/pilot' },
    ]),
    faqJsonLd(INTERACTIVE_FAQS),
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
          <div className="col-span-full space-y-24 lg:col-span-14">
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
              <span>{INTERACTIVE_PILOT_OFFER.eyebrow}</span>
            </p>
            <h1 className="t-d2-sans max-w-[14em] text-balance">
              Turn one creative concept into a{' '}
              <strong className="t-d2-serif font-normal">real audience experience.</strong>
            </h1>
            <p className="t-p-lg-serif max-w-[34em] text-balance text-white leading-[1.3]">
              Publish a live channel. Test audience participation quickly with in-network distribution.
            </p>
            <div className="flex flex-wrap items-baseline gap-x-14 pt-8">
              <span className="t-d2-sans tabular-nums text-white">
                {INTERACTIVE_PILOT_OFFER.priceDisplay}
              </span>
              <span className="t-p-sans text-white">
                {INTERACTIVE_PILOT_OFFER.billingCadence}
              </span>
            </div>
          </div>

          <div className="col-span-full interactive-panel p-24 lg:col-span-10">
            <h2 className="t-h3-sans text-white">How onboarding works</h2>
            <ol className="mt-20 space-y-12">
              {ONBOARDING_SEQUENCE.map((step) => (
                <li key={step} className="border-t border-white/15 pt-12 t-p-sm-sans text-white">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Scope + Exclusions */}
        <section className="ui-grid gap-y-24 py-fluid-[32,56]">
          <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-2">
            <article className="interactive-panel space-y-16 p-24">
              <h2 className="t-h3-sans text-white">What the $1,500 pilot includes</h2>
              <ul className="space-y-10">
                {INTERACTIVE_PILOT_OFFER.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-x-10 t-p-sans text-white">
                    <span aria-hidden="true" className="text-[var(--interactive-coral)]">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="interactive-panel space-y-16 p-24">
              <h2 className="t-h3-sans text-white">What is excluded</h2>
              <ul className="space-y-10">
                {INTERACTIVE_PILOT_OFFER.exclusions.map((item) => (
                  <li key={item} className="flex items-start gap-x-10 t-p-sans text-white">
                    <span aria-hidden="true">—</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-white/15 pt-16 t-p-sm-sans text-white">
                {INTERACTIVE_PILOT_OFFER.commercialTermsNote}
              </p>
            </article>
          </div>
        </section>

        {/* Self-serve pilot intake */}
        <section id="pilot-intake" className="ui-grid gap-y-32 py-fluid-[48,76]">
          <div className="col-span-full lg:col-span-16">
            <InteractivePilotForm initialFormat={initialFormat} />
          </div>

          <aside className="col-span-full space-y-20 lg:col-span-8">
            <div className="interactive-panel space-y-16 p-24">
              <h2 className="t-h3-sans text-white">After your first pilot</h2>
              <p className="t-p-sm-sans text-white">
                One clear purchase option today; recurring arrangements are scoped only after your first live episode validates audience participation.
              </p>
              <div className="space-y-14">
                {INTERACTIVE_PILOT_OFFER.expansionPath.map((tier) => (
                  <div key={tier.name} className="border-t border-white/15 pt-14">
                    <div className="flex items-baseline justify-between gap-8">
                      <span className="t-p-sans font-medium text-white">{tier.name}</span>
                      <span className="t-m2 text-white">{tier.price}</span>
                    </div>
                    <p className="mt-6 t-p-sm-sans text-white">{tier.motion}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>

        {/* FAQ */}
        <section className="ui-grid gap-y-32 py-fluid-[64,96]">
          <div className="col-span-full mx-auto max-w-3xl lg:text-center">
            <h2 className="t-d2-sans text-balance">Pilot questions</h2>
          </div>
          <Faq faqs={[...INTERACTIVE_FAQS]} />
        </section>
      </main>
    </>
  )
}
