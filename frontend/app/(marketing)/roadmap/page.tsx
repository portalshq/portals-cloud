import type {Metadata} from 'next'
import {marketingMetadata} from '@/lib/seo'
import Roadmap from '@/views/roadmap'
import ComparisonMatrix from '@/components/ComparisonMatrix'

export const metadata: Metadata = marketingMetadata({
  title: 'Interactive Entertainment Use Cases & Workflows | portals',
  description:
    'Interactive entertainment workflows where preserved lineage and approvals pay off: asset retrieval, variant control, reproducibility, continuity, and handoffs.',
  path: '/interactive-entertainment',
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

export default async function RoadmapPage() {
  return (
    <>
    <Roadmap />
    <ComparisonMatrix />
    </>
  )
}
