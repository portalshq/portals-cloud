import {beforeEach, describe, expect, it, vi} from 'vitest'
import sitemap from './sitemap'
import {BLOG_POSTS_QUERY} from '@/sanity/lib/queries'

const {getBlogPosts, getUseCases} = vi.hoisted(() => ({
  getBlogPosts: vi.fn(),
  getUseCases: vi.fn(),
}))

vi.mock('@/sanity/lib/blog', () => ({getBlogPosts}))
vi.mock('@/sanity/lib/use-cases', () => ({getUseCases}))

beforeEach(() => {
  vi.clearAllMocks()
  getUseCases.mockResolvedValue([])
  getBlogPosts.mockResolvedValue([])
})

describe('marketing sitemap', () => {
  it('fetches the same noindex flag used by article metadata', () => {
    expect(BLOG_POSTS_QUERY).toContain('"noIndex": seo.noIndex')
  })

  it('excludes only explicitly noindexed posts while retaining published pages', async () => {
    getBlogPosts.mockResolvedValue([
      {slug: 'indexed', publishedAt: '2026-01-01', updatedAt: '2026-01-03', noIndex: false},
      {slug: 'legacy', publishedAt: '2026-01-02'},
      {slug: 'hidden', publishedAt: '2026-01-04', noIndex: true},
    ])
    getUseCases.mockResolvedValue([{slug: 'example', _updatedAt: '2026-01-05'}])

    const entries = await sitemap()

    expect(entries).toContainEqual({
      url: 'https://portals.works/blog/indexed/',
      lastModified: '2026-01-03',
    })
    expect(entries).toContainEqual({
      url: 'https://portals.works/blog/legacy/',
      lastModified: '2026-01-02',
    })
    expect(entries).not.toContainEqual(
      expect.objectContaining({url: 'https://portals.works/blog/hidden/'}),
    )
    expect(entries).toContainEqual({
      url: 'https://portals.works/use-cases/example/',
      lastModified: '2026-01-05',
    })
    expect(entries).toContainEqual({url: 'https://portals.works/px'})
    expect(entries).toContainEqual({url: 'https://portals.works/blog/'})
    expect(entries).toContainEqual({url: 'https://portals.works/newsletter/'})
    expect(entries.map(({url}) => url)).toEqual(entries.map(({url}) => url).sort())
  })
})
