import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Metadata } from 'next'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  INTERACTIVE_PLATFORM_JSON_LD_DESCRIPTION,
  PRODUCTION_OG_IMAGE,
  PRODUCTION_OG_IMAGE_ALT,
  ROOT_METADATA_KEYWORDS,
  ROOT_METADATA_TITLE,
  SITE_DESCRIPTION,
  SITE_TAGLINE,
  TEASER_OG_POSTER,
  TEASER_OG_POSTER_ALT,
  TEASER_OG_SHARE_MEDIA,
  TEASER_OG_VIDEO,
  TEASER_X_PLAYER_CARD,
  TEASER_X_PLAYER_POSTER,
  TEASER_X_PLAYER_POSTER_ALT,
  baseSiteMetadata,
  breadcrumbJsonLd,
  canonical,
  faqJsonLd,
  marketingMetadata,
  orgWebSiteJsonLd,
  productionApplicationJsonLd,
  siteUrl,
  softwareApplicationJsonLd,
} from './seo'

type OpenGraphResult = {
  type?: string
  url?: string
  siteName?: string
  locale?: string
  title?: string
  description?: string
  images?: Array<{
    url: string
    width: number
    height: number
    alt: string
  }>
  videos?: Array<typeof TEASER_OG_VIDEO>
  publishedTime?: string
  modifiedTime?: string
}

type TwitterResult = {
  card?: string
  site?: string
  title?: string
  description?: string
  images?: Array<string | {url: string; width: number; height: number; alt: string}>
  players?: Array<{playerUrl: string; width: number; height: number}>
}

function openGraph(metadata: Metadata): OpenGraphResult {
  return metadata.openGraph as OpenGraphResult
}

function twitter(metadata: Metadata): TwitterResult {
  return metadata.twitter as TwitterResult
}

async function publicJpegDimensions(publicPath: string) {
  const bytes = await readFile(path.join(process.cwd(), 'public', publicPath.slice(1)))
  if (bytes.readUInt16BE(0) !== 0xffd8) throw new Error(`${publicPath} is not a JPEG`)

  let offset = 2
  while (offset < bytes.length) {
    while (bytes[offset] === 0xff) offset += 1
    const marker = bytes[offset]
    offset += 1
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue

    const segmentLength = bytes.readUInt16BE(offset)
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isStartOfFrame) {
      return {
        width: bytes.readUInt16BE(offset + 5),
        height: bytes.readUInt16BE(offset + 3),
      }
    }
    offset += segmentLength
  }

  throw new Error(`${publicPath} has no JPEG start-of-frame dimensions`)
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('site URL and canonical metadata', () => {
  it('uses the production origin by default', () => {
    expect(siteUrl()).toBe('https://portals.works')
  })

  it('normalizes the www host to the apex origin', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://www.portals.works')
    vi.resetModules()

    const seoModule = await import('./seo')

    expect(seoModule.siteUrl()).toBe('https://portals.works')
    vi.resetModules()
  })

  it('normalizes non-root canonical paths to trailing slashes', () => {
    expect(canonical('/production')).toBe('https://portals.works/production/')
    expect(canonical('/production/')).toBe('https://portals.works/production/')
    expect(canonical('/')).toBe('https://portals.works/')
    expect(canonical('/#organization')).toBe('https://portals.works/#organization')
  })
})

describe('share media constants', () => {
  it('defines the CDN teaser as a complete Open Graph video object', () => {
    expect(TEASER_OG_VIDEO).toEqual({
      url: 'https://cdn.portals.works/teaser.mp4',
      secureUrl: 'https://cdn.portals.works/teaser.mp4',
      type: 'video/mp4',
      width: 1920,
      height: 1080,
    })
  })

  it('keeps the static production image assigned to production platform surfaces', () => {
    expect(PRODUCTION_OG_IMAGE).toBe('/og-image.jpg')
    expect(PRODUCTION_OG_IMAGE_ALT).toBe(
      'Portals Production context management and production history for AI creative workflows',
    )
  })

  it('pairs the CDN teaser video with its hosted static poster', () => {
    expect(TEASER_OG_POSTER).toBe('/teaser-poster.jpg')
    expect(TEASER_OG_POSTER_ALT).toBe(
      'Portals teaser poster showing a toy knight, teddy bears, and action heroes around the tagline "The end of watching alone."',
    )
    expect(TEASER_OG_SHARE_MEDIA).toEqual({
      image: TEASER_OG_POSTER,
      imageAlt: TEASER_OG_POSTER_ALT,
      video: TEASER_OG_VIDEO,
    })
  })

  it('defines a complete X player card for the teaser embed', () => {
    expect(TEASER_X_PLAYER_CARD).toEqual({
      site: '@_portals_',
      playerUrl: 'https://portals.works/embed/teaser/',
      width: 640,
      height: 360,
      image: TEASER_X_PLAYER_POSTER,
      imageAlt: TEASER_X_PLAYER_POSTER_ALT,
    })
  })

  it('publishes both static share images at the required Open Graph dimensions', async () => {
    for (const image of [PRODUCTION_OG_IMAGE, TEASER_OG_POSTER]) {
      await expect(publicJpegDimensions(image)).resolves.toEqual({width: 1200, height: 630})
    }
  })

  it('publishes the X player poster at the player card dimensions', async () => {
    await expect(publicJpegDimensions(TEASER_X_PLAYER_POSTER)).resolves.toEqual({width: 640, height: 360})
  })
})

describe('marketingMetadata', () => {
  it('uses the interactive entertainment defaults without implicit static imagery', () => {
    const metadata = marketingMetadata({
      title: 'Interactive',
      path: '/interactive',
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(metadata.title).toBe('Interactive')
    expect(metadata.description).toBe(SITE_DESCRIPTION)
    expect(metadata.alternates?.canonical).toBe('https://portals.works/interactive/')
    expect(graph).toMatchObject({
      type: 'website',
      url: 'https://portals.works/interactive/',
      siteName: 'portals',
      locale: 'en_US',
      title: 'Interactive | portals',
      description: SITE_DESCRIPTION,
    })
    expect(graph.images).toBeUndefined()
    expect(graph.videos).toBeUndefined()
    expect(twitterCard).toMatchObject({
      card: 'summary',
      title: 'Interactive | portals',
      description: SITE_DESCRIPTION,
    })
    expect(twitterCard.images).toBeUndefined()
  })

  it('emits the production image with explicit dimensions and accessible alt text', () => {
    const metadata = marketingMetadata({
      title: 'Portals Production | portals',
      path: '/production',
      image: PRODUCTION_OG_IMAGE,
      imageAlt: PRODUCTION_OG_IMAGE_ALT,
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(graph.title).toBe('Portals Production | portals')
    expect(graph.images).toEqual([
      {
        url: PRODUCTION_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: PRODUCTION_OG_IMAGE_ALT,
      },
    ])
    expect(twitterCard.card).toBe('summary_large_image')
    expect(twitterCard.images).toEqual([PRODUCTION_OG_IMAGE])
  })

  it('does not invent static imagery for video-only metadata', () => {
    const metadata = marketingMetadata({
      title: 'Interactive',
      path: '/interactive',
      video: TEASER_OG_VIDEO,
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toBeUndefined()
    expect(twitterCard.card).toBe('summary')
    expect(twitterCard.images).toBeUndefined()
  })

  it('emits the teaser poster as the static fallback alongside the Open Graph video', () => {
    const metadata = marketingMetadata({
      title: 'Interactive',
      path: '/interactive',
      ...TEASER_OG_SHARE_MEDIA,
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {
        url: TEASER_OG_POSTER,
        width: 1200,
        height: 630,
        alt: TEASER_OG_POSTER_ALT,
      },
    ])
    expect(twitterCard.card).toBe('summary_large_image')
    expect(twitterCard.images).toEqual([TEASER_OG_POSTER])
  })

  it('emits X player metadata while preserving the Open Graph poster and video', () => {
    const metadata = marketingMetadata({
      title: 'Newsletter',
      path: '/newsletter',
      ...TEASER_OG_SHARE_MEDIA,
      twitterPlayer: TEASER_X_PLAYER_CARD,
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(graph.videos).toEqual([TEASER_OG_VIDEO])
    expect(graph.images).toEqual([
      {
        url: TEASER_OG_POSTER,
        width: 1200,
        height: 630,
        alt: TEASER_OG_POSTER_ALT,
      },
    ])
    expect(twitterCard).toMatchObject({
      card: 'player',
      site: '@_portals_',
      title: 'Newsletter | portals',
      description: SITE_DESCRIPTION,
    })
    expect(twitterCard.images).toEqual([
      {
        url: TEASER_X_PLAYER_POSTER,
        width: 640,
        height: 360,
        alt: TEASER_X_PLAYER_POSTER_ALT,
      },
    ])
    expect(twitterCard.players).toEqual([])
    expect(metadata.other).toEqual({
      'twitter:player': 'https://portals.works/embed/teaser/',
      'twitter:player:width': 640,
      'twitter:player:height': 360,
    })
  })

  it('supports explicit share copy, article timestamps, and noindex controls', () => {
    const metadata = marketingMetadata({
      title: 'Article title',
      description: 'Internal description',
      path: '/blog/example',
      type: 'article',
      shareTitle: 'Share title',
      shareDescription: 'Share description',
      noIndex: true,
      publishedTime: '2026-01-02T00:00:00.000Z',
      modifiedTime: '2026-01-03T00:00:00.000Z',
    })
    const graph = openGraph(metadata)
    const twitterCard = twitter(metadata)

    expect(metadata.robots).toEqual({index: false, follow: false})
    expect(graph).toMatchObject({
      type: 'article',
      title: 'Share title',
      description: 'Share description',
      publishedTime: '2026-01-02T00:00:00.000Z',
      modifiedTime: '2026-01-03T00:00:00.000Z',
    })
    expect(twitterCard).toMatchObject({
      card: 'summary',
      title: 'Share title',
      description: 'Share description',
    })
  })

  it('uses indexable robots directives with large previews by default', () => {
    const metadata = marketingMetadata({
      title: 'Indexable',
      path: '/indexable',
    })

    expect(metadata.robots).toEqual({
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    })
  })
})

describe('site metadata defaults', () => {
  it('uses the approved root interactive entertainment positioning', () => {
    const metadata = baseSiteMetadata()
    const graph = openGraph(metadata)

    expect(ROOT_METADATA_TITLE).toBe('Interactive Entertainment & Creator Platform')
    expect(metadata.title).toBe(ROOT_METADATA_TITLE)
    expect(metadata.description).toBe(SITE_DESCRIPTION)
    expect(metadata.keywords).toEqual(ROOT_METADATA_KEYWORDS)
    expect(metadata.icons).toEqual({icon: '/favicon.svg'})
    expect(graph.url).toBe('https://portals.works/')
    expect(graph.title).toBe(ROOT_METADATA_TITLE)
    expect(graph.videos).toBeUndefined()
  })
})

describe('structured data', () => {
  it('describes the organization as a creator-driven audience-participation network', () => {
    const structuredData = orgWebSiteJsonLd()

    expect(structuredData['@context']).toBe('https://schema.org')
    expect(structuredData['@graph']).toEqual([
      {
        '@type': 'Organization',
        '@id': 'https://portals.works/#organization',
        name: 'portals',
        url: 'https://portals.works/',
        description: SITE_TAGLINE,
      },
      {
        '@type': 'WebSite',
        '@id': 'https://portals.works/#website',
        name: 'portals',
        url: 'https://portals.works/',
        publisher: {'@id': 'https://portals.works/#organization'},
      },
    ])
  })

  it('describes the homepage application as interactive entertainment infrastructure', () => {
    expect(softwareApplicationJsonLd()).toEqual({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': 'https://portals.works/#software',
      name: 'portals',
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Web',
      url: 'https://portals.works/',
      description: INTERACTIVE_PLATFORM_JSON_LD_DESCRIPTION,
      publisher: {'@id': 'https://portals.works/#organization'},
    })
  })

  it('keeps production-memory structured data scoped to the production platform', () => {
    expect(productionApplicationJsonLd()).toEqual({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': 'https://portals.works/production/#software',
      name: 'Portals Production',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: 'https://portals.works/production/',
      description:
        'Production memory for AI-native creative teams — preserve every approved version and reuse it.',
      publisher: {'@id': 'https://portals.works/#organization'},
    })
  })

  it('serializes breadcrumb items with canonical URLs and positions', () => {
    expect(
      breadcrumbJsonLd([
        {name: 'portals', path: '/'},
        {name: 'Interactive', path: '/interactive'},
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'portals',
          item: 'https://portals.works/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Interactive',
          item: 'https://portals.works/interactive/',
        },
      ],
    })
  })

  it('serializes FAQ entries as schema.org questions and answers', () => {
    expect(
      faqJsonLd([
        {question: 'Can audiences participate?', answer: 'Yes, audiences shape the experience.'},
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Can audiences participate?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, audiences shape the experience.',
          },
        },
      ],
    })
  })
})
