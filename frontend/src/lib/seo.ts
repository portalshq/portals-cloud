import type {Metadata} from 'next'
import {cdnImageUrl} from '@/lib/cdn'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://portals.works'

// Single positioning sentence. Use everywhere.
export const SITE_NAME = 'portals'
export const SITE_TAGLINE =
  'Portals is the creator-driven interactive entertainment network for audience participation.'
export const SITE_DESCRIPTION =
  'Portals is the creator-driven interactive entertainment network for audience participation. Build live channels and persistent worlds fans shape together.'
export const ROOT_METADATA_TITLE = 'Portals — Live Interactive Entertainment Platform'
export const ROOT_METADATA_KEYWORDS = [
  'live interactive entertainment platform',
  'interactive entertainment platform',
  'creator-driven entertainment network',
  'audience participation',
  'interactive channels',
  'persistent worlds',
  'persistent story worlds',
  'AI interactive storytelling',
  'participatory storytelling',
  'live interactive shows',
]
export const INTERACTIVE_PLATFORM_JSON_LD_DESCRIPTION =
  'Portals is a creator-driven interactive entertainment network where creators launch live channels and persistent worlds shaped by audience participation.'

// Static share image owned by production platform surfaces. File lives in public/.
export const PRODUCTION_OG_IMAGE = '/og-image.jpg'
export const PRODUCTION_OG_IMAGE_ALT =
  'Portals Production context management and production history for AI creative workflows'

export const TEASER_OG_POSTER = '/teaser-poster.jpg'
export const TEASER_OG_POSTER_ALT =
  'Portals teaser poster showing a toy knight, teddy bears, and action heroes around the tagline "The end of watching alone."'
export const TEASER_X_PLAYER_POSTER = '/teaser-player-poster.jpg'
export const TEASER_X_PLAYER_POSTER_ALT =
  'Portals teaser frame showing toy knights, teddy bears, and action heroes preparing for battle'

const teaserOgVideoUrl = cdnImageUrl('teaser.mp4')
export const TEASER_OG_VIDEO = {
  url: teaserOgVideoUrl,
  secureUrl: teaserOgVideoUrl,
  type: 'video/mp4',
  width: 1920,
  height: 1080,
} as const

export const TEASER_OG_SHARE_MEDIA = {
  image: TEASER_OG_POSTER,
  imageAlt: TEASER_OG_POSTER_ALT,
  video: TEASER_OG_VIDEO,
} as const

export function siteUrl() {
  const configuredUrl = new URL(SITE_URL)
  if (configuredUrl.hostname === 'www.portals.works') configuredUrl.hostname = 'portals.works'
  return configuredUrl.origin
}

export function canonical(path: string) {
  const url = new URL(path, siteUrl())
  // Marketing URLs use trailing slashes in Next.js. Normalize them here so
  // canonical, sitemap, Open Graph, and JSON-LD URLs all agree.
  if (url.pathname !== '/' && !url.pathname.endsWith('/')) url.pathname += '/'
  return url.toString()
}

export const TEASER_X_PLAYER_CARD = {
  site: '@_portals_',
  playerUrl: canonical('/embed/teaser'),
  width: 640,
  height: 360,
  image: TEASER_X_PLAYER_POSTER,
  imageAlt: TEASER_X_PLAYER_POSTER_ALT,
} as const

type SeoVideo = {
  url: string
  secureUrl?: string
  type?: string
  width?: number
  height?: number
}

type SeoTwitterPlayer = {
  site: string
  playerUrl: string
  width: number
  height: number
  image: string
  imageAlt: string
}

type SeoInput = {
  title: string
  description?: string
  path: string
  keywords?: string[]
  type?: 'website' | 'article'
  image?: string | null
  imageAlt?: string
  video?: SeoVideo | null
  twitterPlayer?: SeoTwitterPlayer | null
  shareTitle?: string
  shareDescription?: string
  noIndex?: boolean
  publishedTime?: string
  modifiedTime?: string
}

/** Single helper for all marketing pages. Enforces absolute canonical, OG/Twitter, siteName. */
export function marketingMetadata({
  title,
  description = SITE_DESCRIPTION,
  path,
  keywords,
  type = 'website',
  image = null,
  imageAlt = 'Portals share image',
  video = null,
  twitterPlayer = null,
  shareTitle,
  shareDescription,
  noIndex,
  publishedTime,
  modifiedTime,
}: SeoInput): Metadata {
  const url = canonical(path)
  const ogTitle = title.includes('|') ? title : `${title} | portals`
  return {
    title,
    description,
    keywords,
    metadataBase: new URL(siteUrl()),
    alternates: {canonical: url},
    robots: noIndex
      ? {index: false, follow: false}
      : {index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1},
    openGraph: {
      type,
      url,
      siteName: SITE_NAME,
      locale: 'en_US',
      title: shareTitle || ogTitle,
      description: shareDescription || description,
      ...(image
        ? {
            images: [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: imageAlt,
              },
            ],
          }
        : undefined),
      ...(video ? {videos: [video]} : undefined),
      ...(publishedTime ? {publishedTime} : {}),
      ...(modifiedTime ? {modifiedTime} : {}),
    },
    twitter: twitterPlayer
      ? {
          card: 'player',
          site: twitterPlayer.site,
          title: shareTitle || ogTitle,
          description: shareDescription || description,
          images: [
            {
              url: twitterPlayer.image,
              width: twitterPlayer.width,
              height: twitterPlayer.height,
              alt: twitterPlayer.imageAlt,
            },
          ],
          players: [],
        }
      : {
          card: image ? 'summary_large_image' : 'summary',
          title: shareTitle || ogTitle,
          description: shareDescription || description,
          ...(image ? {images: [image]} : undefined),
        },
    ...(twitterPlayer
      ? {
          other: {
            'twitter:player': twitterPlayer.playerUrl,
            'twitter:player:width': twitterPlayer.width,
            'twitter:player:height': twitterPlayer.height,
          },
        }
      : {}),
  }
}

/** Single source for root + marketing layout defaults. Keeps them unified. */
export function baseSiteMetadata(): Metadata {
  return {
    ...marketingMetadata({
      title: ROOT_METADATA_TITLE,
      description: SITE_DESCRIPTION,
      path: '/',
      keywords: ROOT_METADATA_KEYWORDS,
      shareTitle: ROOT_METADATA_TITLE,
    }),
    icons: {icon: '/favicon.svg'},
  }
}

export function orgWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': canonical('/#organization'),
        name: SITE_NAME,
        url: canonical('/'),
        description: SITE_TAGLINE,
      },
      {
        '@type': 'WebSite',
        '@id': canonical('/#website'),
        name: SITE_NAME,
        url: canonical('/'),
        publisher: {'@id': canonical('/#organization')},
      },
    ],
  }
}

export function softwareApplicationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': canonical('/#software'),
    name: 'portals',
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Web',
    url: canonical('/'),
    description: INTERACTIVE_PLATFORM_JSON_LD_DESCRIPTION,
    publisher: {'@id': canonical('/#organization')},
  }
}

export function productionApplicationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': canonical('/production#software'),
    name: 'Portals Production',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: canonical('/production'),
    description:
      'Production memory for AI-native creative teams — preserve every approved version and reuse it.',
    publisher: {'@id': canonical('/#organization')},
  }
}

export function breadcrumbJsonLd(items: Array<{name: string; path: string}>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  }
}

export function faqJsonLd(
  items: ReadonlyArray<{readonly question: string; readonly answer: string}>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}
