import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {CTAButton} from '@/components/CTAButton'
import {ResourceBody} from '@/components/resources/ResourceBody'
import {TEASER_OG_SHARE_MEDIA, breadcrumbJsonLd, canonical, marketingMetadata} from '@/lib/seo'
import {getBlogPost, getBlogPosts} from '@/sanity/lib/blog'

export const dynamicParams = false

export async function generateStaticParams() {
  const posts = await getBlogPosts()
  return posts.map(({slug}) => ({slug}))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{slug: string}>
}): Promise<Metadata> {
  const {slug} = await params
  const post = await getBlogPost(slug)
  if (!post) return {}
  return marketingMetadata({
    title: post.seo?.metaTitle || `${post.title} | portals`,
    description: post.seo?.metaDescription || post.excerpt,
    path: `/blog/${slug}`,
    keywords: post.seo?.keywords?.length ? post.seo.keywords : post.tags,
    type: 'article',
    ...TEASER_OG_SHARE_MEDIA,
    image: post.seo?.shareImageUrl || post.coverImageUrl || TEASER_OG_SHARE_MEDIA.image,
    imageAlt: post.coverImageUrl
      ? post.title
      : TEASER_OG_SHARE_MEDIA.imageAlt,
    noIndex: post.seo?.noIndex,
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt || post.publishedAt,
  })
}

function formatDate(value?: string) {
  if (!value) return null
  try {
    return new Intl.DateTimeFormat('en-US', {month: 'long', day: 'numeric', year: 'numeric'}).format(new Date(value))
  } catch {
    return null
  }
}

export default async function Page({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const [post, posts] = await Promise.all([getBlogPost(slug), getBlogPosts()])
  if (!post) notFound()
  const authorNames = post.authors?.map((a) => a.name).filter(Boolean)
  const related =
    post.relatedPosts?.length
      ? post.relatedPosts
      : posts.filter((item) => item.slug !== slug && item.cluster === post.cluster).slice(0, 3)
  const relatedFallback =
    related.length > 0 ? related : posts.filter((item) => item.slug !== slug).slice(0, 3)
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      url: canonical(`/blog/${slug}`),
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      ...(authorNames?.length ? {author: authorNames.map((name) => ({'@type': 'Person', name}))} : {}),
      ...(post.coverImageUrl ? {image: [post.coverImageUrl]} : {}),
      isPartOf: {'@type': 'Blog', name: 'Portals blog', url: canonical('/blog')},
      publisher: {'@id': canonical('/#organization')},
      mainEntityOfPage: canonical(`/blog/${slug}`),
    },
    breadcrumbJsonLd([
      {name: 'portals', path: '/'},
      {name: 'Blog', path: '/blog'},
      {name: post.title, path: `/blog/${slug}`},
    ]),
    ...(post.faqs?.length
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: post.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {'@type': 'Answer', text: faq.answer},
            })),
          },
        ]
      : []),
  ]
  const published = formatDate(post.publishedAt)
  const updated = post.updatedAt && post.updatedAt !== post.publishedAt ? formatDate(post.updatedAt) : null
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structuredData)}} />
      <main className="ui-grid text-white">
        <section className="col-span-full min-h-[96vh] max-w-4xl py-80">
          <h1 className="t-d1-sans mt-24">{post.title}</h1>
          <p className="t-p-lg-serif mt-32 text-white">{post.definition}</p>
          <p className="t-p-sm-sans mt-24 text-white">
            {[
              `Published ${published}`,
              // updated ? `Updated ${updated}` : null,
              // authorNames?.join(', '),
            ].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-40 flex flex-wrap gap-16">
            <CTAButton href="/production-memory" appearance="plain">
              What is production memory?
            </CTAButton>
            <CTAButton href="/assessment">Assess my production workflow</CTAButton>
          </div>
        </section>

        <article className="col-span-full rounded-[2rem] bg-white">
          <div className="text-background max-w-4xl p-40 mx-auto">
          <ResourceBody value={post.body} />
          {post.keyTakeaways?.length ? (
            <section className="col-span-full max-w-4xl border-t border-white/15 py-40" aria-label="Key takeaways">
            <h2 className="text-2xl font-medium">Key takeaways</h2>
            <ul className="mt-12 list-disc space-y-12 pl-24">
              {post.keyTakeaways.map((takeaway) => (
                <li key={takeaway} className="leading-[1.55]">
                  {takeaway}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        </div>
        </article>
        {post.faqs?.length ? (
          <section className="col-span-full max-w-4xl border-t border-white/15 py-40" aria-label="Frequently asked questions">
            <h2 className="t-h3-sans">Frequently asked questions</h2>
            <div className="mt-24 space-y-24">
              {post.faqs.map((faq) => (
                <div key={faq.question}>
                  <h3 className="t-p-sans font-medium text-white">{faq.question}</h3>
                  <p className="t-p-sans mt-12 leading-[1.6] text-white">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        <section className="col-span-full border-t border-white/15 py-fluid-[76,106]">
          <h2 className=" px-20 t-d2-sans text-balance">More on {post.cluster?.replace("-", " ")}</h2>
          <div className="mt-32 grid gap-2 md:grid-cols-3">
            {relatedFallback.map((item) => (
              <a
                href={`/blog/${item.slug}`}
                key={item.slug}
                className="bg-white/10 p-24 hover:bg-white/15"
              >
                <h3 className="t-h3-sans">{item.title}</h3>
                <p className="t-p-sans mt-16 text-white">{item.excerpt}</p>
              </a>
            ))}
          </div>
          <div className="mt-40 flex flex-wrap gap-16">
            <CTAButton href="/blog">All articles</CTAButton>
            <CTAButton href="/assessment" appearance="plain">
              Assess your workflow
            </CTAButton>
            <CTAButton href="/pilot" appearance="plain">
              Scope a production pilot
            </CTAButton>
          </div>
        </section>
      </main>
    </>
  )
}
