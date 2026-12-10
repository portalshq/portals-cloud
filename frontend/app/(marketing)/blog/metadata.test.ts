import {describe, expect, it, vi} from 'vitest'
import {
  TEASER_OG_POSTER,
  TEASER_OG_POSTER_ALT,
  TEASER_OG_VIDEO,
  TEASER_X_PLAYER_POSTER,
  TEASER_X_PLAYER_POSTER_ALT,
} from '@/lib/seo'

const examplePost = {
  title: 'Example article',
  excerpt: 'Example description',
  publishedAt: '2026-01-01',
  tags: [],
}

vi.mock('@/sanity/lib/blog', () => ({
  getBlogPost: vi.fn(async () => examplePost),
  getBlogPosts: vi.fn(),
}))

import {metadata as blogMetadata} from './page'
import {generateMetadata} from './[slug]/page'
import {metadata as newsletterMetadata} from '../newsletter/page'

type OpenGraphWithShareMedia = {
  images?: Array<{url: string; width: number; height: number; alt: string}>
  videos?: Array<typeof TEASER_OG_VIDEO>
}

type TwitterWithShareMedia = {
  card?: string
  site?: string
  images?: Array<string | {url: string; width: number; height: number; alt: string}>
  players?: Array<{playerUrl: string; width: number; height: number}>
}

function getOpenGraph(metadata: typeof blogMetadata): OpenGraphWithShareMedia {
  return metadata.openGraph as OpenGraphWithShareMedia
}

function getTwitter(metadata: typeof blogMetadata): TwitterWithShareMedia {
  return metadata.twitter as TwitterWithShareMedia
}

describe('marketing blog and newsletter share metadata', () => {
  it('uses teaser video and poster for the blog hub', () => {
    const graph = getOpenGraph(blogMetadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {url: TEASER_OG_POSTER, width: 1200, height: 630, alt: TEASER_OG_POSTER_ALT},
    ])
    expect(getTwitter(blogMetadata).images).toEqual([TEASER_OG_POSTER])
  })

  it('uses teaser video and poster for an article without a custom image', async () => {
    const metadata = await generateMetadata({params: Promise.resolve({slug: 'example-article'})})
    const graph = getOpenGraph(metadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {url: TEASER_OG_POSTER, width: 1200, height: 630, alt: TEASER_OG_POSTER_ALT},
    ])
  })

  it('keeps an article-specific share image while including the teaser video', async () => {
    const {getBlogPost} = await import('@/sanity/lib/blog')
    vi.mocked(getBlogPost).mockResolvedValueOnce({
      ...examplePost,
      coverImageUrl: 'https://cdn.portals.works/custom-cover.jpg',
    } as Awaited<ReturnType<typeof getBlogPost>>)

    const metadata = await generateMetadata({params: Promise.resolve({slug: 'example-article'})})
    const graph = getOpenGraph(metadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {url: 'https://cdn.portals.works/custom-cover.jpg', width: 1200, height: 630, alt: 'Example article'},
    ])
  })

  it('uses teaser video, poster, and X player metadata for newsletter sign-up', () => {
    const graph = getOpenGraph(newsletterMetadata)
    const twitterCard = getTwitter(newsletterMetadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {url: TEASER_OG_POSTER, width: 1200, height: 630, alt: TEASER_OG_POSTER_ALT},
    ])
    expect(twitterCard).toMatchObject({
      card: 'player',
      site: '@_portals_',
      images: [
        {
          url: TEASER_X_PLAYER_POSTER,
          width: 640,
          height: 360,
          alt: TEASER_X_PLAYER_POSTER_ALT,
        },
      ],
      players: [],
    })
    expect(newsletterMetadata.other).toEqual({
      'twitter:player': 'https://portals.works/embed/teaser/',
      'twitter:player:width': 640,
      'twitter:player:height': 360,
    })
  })
})
