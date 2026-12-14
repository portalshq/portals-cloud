import type { Metadata } from 'next'
import Link from 'next/link'
import { CTAButton } from '@/components/CTAButton'
import {
  ConversionCTA,
  InteractiveNewsletterInline,
} from '@/components/interactive'
import { INTERACTIVE_JOURNAL_THEMES } from '@/lib/interactive/content'
import { breadcrumbJsonLd, marketingMetadata, TEASER_OG_SHARE_MEDIA } from '@/lib/seo'
import { getBlogPosts } from '@/sanity/lib/blog'

export const metadata: Metadata = marketingMetadata({
  title: 'Interactive Entertainment Journal & Massive Reality Newsletter | portals',
  description:
    'The next era of entertainment: live, participatory, and audience-driven. Essays, format breakdowns, and production notes from Portals.',
  path: '/journal/interactive',
  ...TEASER_OG_SHARE_MEDIA,
  keywords: [
    'interactive entertainment newsletter',
    'participatory storytelling',
    'interactive livestream production',
    'audience-driven shows',
    'Massive Reality',
  ],
})

function formatDate(value?: string): string | null {
  if (!value) return null
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(value))
  } catch {
    return null
  }
}

export default async function InteractiveJournalPage() {
  const posts = await getBlogPosts().catch(() => [])
  const structuredData = [
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Interactive Journal', path: '/journal/interactive' },
    ]),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="relative z-(--z-main) pt-[calc(var(--Header-h)+32px)] text-white">
        <section className="ui-grid items-start gap-y-fluid-[30,52] py-fluid-[48,76]">
          <div className="col-span-full space-y-24 lg:col-span-13">
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span aria-hidden="true" className="inline-block size-8 bg-[var(--interactive-coral)]" />
              <span>Notes from the next medium</span>
            </p>
            <h1 className="t-d2-sans max-w-[14em] text-balance">
              The next era of entertainment:{' '}
              <strong className="t-d2-serif font-normal">
                live, participatory, and audience-driven.
              </strong>
            </h1>
            <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">
              An independent editorial surface covering interactive formats, live audience decision design, and the production workflows behind participatory shows.
            </p>
          </div>

          <div className="col-span-full lg:col-span-11">
            <InteractiveNewsletterInline placement="journal-interactive" />
          </div>
        </section>

        {/* Three recurring editorial themes */}
        <section className="ui-grid gap-y-fluid-[30,52] py-fluid-[48,76]">
          <div className="col-span-full space-y-12">
            <p className="t-m2 text-white">Editorial coverage</p>
            <h2 className="t-d2-sans max-w-[15em] text-balance">
              Three recurring areas of inquiry.
            </h2>
          </div>

          <div className="col-span-full grid grid-cols-1 gap-20 lg:grid-cols-3">
            {INTERACTIVE_JOURNAL_THEMES.map((item) => (
              <article
                key={item.index}
                className="interactive-panel space-y-14 p-24"
              >
                <p className="flex items-center gap-x-8 t-m2 text-white">
                  <span aria-hidden="true" className="size-8 bg-[var(--interactive-coral)]" />
                  <span>{item.index} · {item.theme}</span>
                </p>
                <h3 className="t-h3-sans text-white">{item.exampleHeadline}</h3>
                <p className="t-p-sans text-white">{item.summary}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Published Portals articles */}
        <section className="ui-grid gap-y-fluid-[24,36] py-fluid-[48,76]">
          <div className="col-span-full flex flex-wrap items-end justify-between gap-16">
            <div className="space-y-10">
              <p className="t-m2 text-white">From the Portals archive</p>
              <h2 className="t-d2-sans">Published essays & production notes</h2>
            </div>
            <CTAButton href="/blog" appearance="plain" analyticsLabel="View all production blog posts">
              View all production articles
            </CTAButton>
          </div>

          {posts.length > 0 ? (
            <div className="col-span-full grid grid-cols-1 gap-16 md:grid-cols-2">
              {posts.slice(0, 4).map((post) => {
                const dateLabel = formatDate(post.publishedAt)
                return (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col justify-between gap-16 rounded border border-white/20 bg-white/10 p-24 backdrop-blur-[12px] transition-colors hover:border-white/45 hover:bg-white/15 interactive-focus"
                  >
                    <div className="space-y-10">
                      {dateLabel ? <p className="t-m2 text-white">{dateLabel}</p> : null}
                      <h3 className="t-h3-sans text-white">{post.title}</h3>
                      {post.excerpt ? <p className="t-p-sm-sans text-white">{post.excerpt}</p> : null}
                    </div>
                    <span className="inline-flex items-center gap-x-8 t-p-sm-sans text-white underline decoration-2 underline-offset-4 group-hover:text-[var(--interactive-coral-hover)]">
                      <span>Read article</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="col-span-full interactive-panel p-24">
              <p className="t-p-sans text-white">
                The first Massive Reality dispatch is open for enrollment above. Subscribe to receive upcoming interactive format breakdowns directly.
              </p>
            </div>
          )}
        </section>

        <ConversionCTA
          contextLabel="Ready to build?"
          headline="Turn one interactive concept into a real audience pilot."
          description="Move from exploring the medium to running a live participatory episode for $1,500."
          primaryCta={{
            href: '/interactive/pilot',
            analyticsLabel: 'Start an Interactive Pilot — $1,500',
            analyticsIntent: 'interactive_pilot',
          }}
          secondaryCta={{
            href: '/interactive',
            analyticsLabel: 'Explore Portals Interactive',
            analyticsIntent: 'interactive_discovery',
          }}
        />
      </main>
    </>
  )
}
