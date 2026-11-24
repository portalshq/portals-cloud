import Link from 'next/link'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import type { BlogPostCard } from '@/types/blog'

type EditorialFeedProps = {
  contextLabel: string
  headline: string
  description: string
  posts: readonly BlogPostCard[]
  primaryCta: LinkAction
  secondaryCta: LinkAction
  footnote: string
}

function formatPublishedDate(value?: string): string | null {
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

export function EditorialFeed({
  contextLabel,
  headline,
  description,
  posts,
  primaryCta,
  secondaryCta,
  footnote,
}: EditorialFeedProps) {
  const featuredPosts = posts.slice(0, 2)

  return (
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
            <span>{contextLabel}</span>
          </p>
          <h2 className="t-d2-sans max-w-[14em] text-balance">{headline}</h2>
          <p className="t-p-lg-serif max-w-[34em] text-white leading-[1.3]">{description}</p>
        </div>

        <div className="col-span-full grid grid-cols-1 gap-16 lg:grid-cols-3">
          <article className="flex flex-col justify-between gap-20 rounded border border-[var(--interactive-coral-border)] bg-[var(--interactive-navy-surface)]/90 p-24">
            <div className="space-y-12">
              <p className="t-m2 text-white/80">Monthly dispatch · Massive Reality</p>
              <h3 className="t-h3-sans text-white">
                The next era of entertainment: live, participatory, and audience-driven.
              </h3>
              <p className="t-p-sans text-white">
                Original research, format breakdowns, and practical notes from building live interactive experiences.
              </p>
            </div>
            <Link
              href="/newsletter"
              className="inline-flex items-center gap-x-8 t-p-sm-sans text-[var(--interactive-coral-hover)] underline decoration-2 underline-offset-4 interactive-focus"
            >
              <span>Subscribe to the dispatch</span>
              <span aria-hidden="true">→</span>
            </Link>
          </article>

          {featuredPosts.map((post) => {
            const dateLabel = formatPublishedDate(post.publishedAt)
            return (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col justify-between gap-20 rounded border border-white/20 bg-white/10 p-24 backdrop-blur-[12px] transition-colors duration-200 hover:border-white/45 hover:bg-white/15 interactive-focus"
              >
                <div className="space-y-12">
                  {dateLabel ? <p className="t-m2 text-white/80">{dateLabel}</p> : null}
                  <h3 className="t-h3-sans text-white">{post.title}</h3>
                  {post.excerpt ? (
                    <p className="t-p-sm-sans text-white">{post.excerpt}</p>
                  ) : null}
                </div>
                <span className="inline-flex items-center gap-x-8 t-p-sm-sans text-white underline decoration-2 underline-offset-4 group-hover:text-[var(--interactive-coral-hover)]">
                  <span>Read article</span>
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            )
          })}
        </div>

        <div className="col-span-full flex flex-col gap-20 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-20">
            <CTAButton
              href={primaryCta.href}
              appearance="default"
              analyticsLabel={primaryCta.label}
              analyticsIntent={primaryCta.analyticsIntent}
            >
              {primaryCta.label}
            </CTAButton>
            <CTAButton
              href={secondaryCta.href}
              appearance="plain"
              analyticsLabel={secondaryCta.label}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.label}
            </CTAButton>
          </div>
          <p className="t-p-sm-sans text-white/80">{footnote}</p>
        </div>
      </div>
    </section>
  )
}
