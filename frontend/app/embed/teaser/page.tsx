import type { Metadata } from 'next'
import { TEASER_OG_VIDEO, TEASER_X_PLAYER_POSTER, TEASER_X_PLAYER_POSTER_ALT } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Portals teaser player',
  robots: { index: false, follow: false },
}

export default function TeaserEmbedPage() {
  return (
    <main className="fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center overflow-hidden bg-black">
      <video
        aria-label={TEASER_X_PLAYER_POSTER_ALT}
        className="h-full w-full object-contain"
        controls
        muted
        loop
        playsInline
        preload="metadata"
        poster={TEASER_X_PLAYER_POSTER}
        src={TEASER_OG_VIDEO.secureUrl}
      />
    </main>
  )
}
