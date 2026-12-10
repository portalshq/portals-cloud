import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TEASER_X_PLAYER_POSTER, TEASER_X_PLAYER_POSTER_ALT } from '@/lib/seo'
import TeaserEmbedPage, { metadata } from './page'

describe('teaser embed player', () => {
  it('is not indexable', () => {
    expect(metadata.robots).toEqual({index: false, follow: false})
  })

  it('renders a lightweight muted inline video player', () => {
    const html = renderToStaticMarkup(<TeaserEmbedPage />)

    expect(html).toContain('src="https://cdn.portals.works/teaser.mp4"')
    expect(html).toContain(`poster="${TEASER_X_PLAYER_POSTER}"`)
    expect(html).toContain(`aria-label="${TEASER_X_PLAYER_POSTER_ALT}"`)
    expect(html).toContain('controls=""')
    expect(html).not.toContain('autoPlay=""')
    expect(html).toContain('muted=""')
    expect(html).toContain('loop=""')
    expect(html).toContain('playsInline=""')
  })
})
