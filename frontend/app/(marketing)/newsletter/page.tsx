import type { Metadata } from 'next'
import { TEASER_OG_SHARE_MEDIA, TEASER_X_PLAYER_CARD, marketingMetadata } from '@/lib/seo'
import { NewsletterForm } from '@/components/leads/NewsletterForm'

export const metadata: Metadata = marketingMetadata({
    title: 'Experiments in interactive entertainment | Newsletter',
    description: 'New formats, community dynamics, and the economics of fanship, tested first-hand.',
    path: '/newsletter',
    ...TEASER_OG_SHARE_MEDIA,
    twitterPlayer: TEASER_X_PLAYER_CARD,
    keywords: [
      'interactive entertainment formats',
      'audience participation',
      'community dynamics',
      'fanship economics',
      'audience engagement',
      'interactive entertainment',
      'interactive television',
      'AI tv',
      'interactive streaming',
      'AI television',
      'new AI formats',
      'new AI films',
      'interactive entertainment newsletter',
    ],
})

export default function NewsletterEnrollmentPage() {
    return (
        <main data-header-theme="light" className="flex-1 bg-[#161616] overflow-y-auto">
            <div className="min-h-full w-full flex flex-col justify-center items-center p-sms py-24">
                <NewsletterForm />
            </div>
        </main>
    )
}
