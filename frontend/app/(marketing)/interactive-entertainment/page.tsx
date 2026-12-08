import type {Metadata} from 'next'
import {TEASER_OG_VIDEO, marketingMetadata} from '@/lib/seo'
import InteractiveEntertainment from '@/views/interactive-entertainment'

export const metadata: Metadata = marketingMetadata({
  title: 'Interactive Entertainment Use Cases & Workflows | portals',
  description:
    'Interactive entertainment workflows where preserved lineage and approvals pay off: asset retrieval, variant control, reproducibility, continuity, and handoffs.',
  path: '/interactive-entertainment',
  video: TEASER_OG_VIDEO,
  keywords: [
    'Interactive entertainment use cases',
    'Interactive entertainment workflow',
    'Interactive entertainment workflow software',
    'Interactive entertainment version control',
    'Interactive entertainment provenance',
    'Interactive entertainment handoff',
    'Interactive entertainment consistency workflow',
  ],
})

export default async function InteractiveEntertainmentPage() {
  return <InteractiveEntertainment />
}
