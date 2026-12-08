import type { Metadata } from 'next'
import { CrossAwarenessStrip } from '@/components/interactive'
import { CROSS_AWARENESS_PLACEMENTS } from '@/lib/interactive/content'
import { getPackageSpecifications } from '@/lib/package-specifications'
import {
  PRODUCTION_OG_IMAGE,
  breadcrumbJsonLd,
  marketingMetadata,
  productionApplicationJsonLd,
} from '@/lib/seo'
import { VCS } from '@/views/vcs/a'

export const metadata: Metadata = marketingMetadata({
  title: 'Portals Production — AI Creative Production Repository & Memory | portals',
  description:
    'Portals Production is the AI creative production repository preserving approved assets, versions, prompts, and provenance so teams reuse proven work and deliver faster.',
  path: '/production',
  image: PRODUCTION_OG_IMAGE,
  imageAlt:
    'Portals Production context management and production history for AI creative workflows',
  video: null,
  keywords: [
    'AI creative asset management',
    'AI-generated asset management',
    'AI creative production',
    'production memory',
    'AI production workflow',
    'generative AI asset management',
    'AI asset version control',
    'AI asset provenance',
    'AI prompt management',
    'AI production repository',
  ],
})

export default async function ProductionPlatformPage() {
  const packageSpecifications = await getPackageSpecifications()
  const structuredData = [
    productionApplicationJsonLd(),
    breadcrumbJsonLd([
      { name: 'portals', path: '/' },
      { name: 'Production', path: '/production' },
    ]),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <VCS packageSpecifications={packageSpecifications}>
        <CrossAwarenessStrip
          placement={CROSS_AWARENESS_PLACEMENTS.productionPlatform}
        />
      </VCS>
    </>
  )
}
