'use client'

import { usePathname } from 'next/navigation'
import { PortalsHeader, type PortalsHeaderProps } from '@/components/PortalsHeader'
import { resolveHeaderNavigation } from '@/lib/interactive/navigation'

// Static routes whose breadcrumb is a pure function of the pathname.
// Detail routes inherit their parent's entry (e.g. /blog/<slug> -> /blog).
const staticHeaders: Record<string, PortalsHeaderProps> = {
  '/interactive': { breadcrumb: [{ href: '/interactive', label: 'interactive' }] },
  '/interactive/pilot': {
    breadcrumb: [
      { href: '/interactive', label: 'interactive' },
      { href: '/interactive/pilot', label: 'pilot' },
    ],
  },
  '/interactive/infrastructure': {
    breadcrumb: [
      { href: '/interactive', label: 'interactive' },
      { href: '/interactive/infrastructure', label: 'infrastructure' },
    ],
  },
  '/interactive/formats': {
    breadcrumb: [
      { href: '/interactive', label: 'interactive' },
      { href: '/interactive/formats', label: 'formats' },
    ],
  },
  '/interactive/channels/bears': {
    breadcrumb: [
      { href: '/interactive', label: 'interactive' },
      { href: '/interactive/channels/bears', label: 'bears' },
    ],
  },
  '/journal/interactive': {
    breadcrumb: [{ href: '/journal/interactive', label: 'journal' }],
  },
  '/production': { breadcrumb: [{ href: '/production', label: 'production' }] },
  '/contact': { breadcrumb: [{ href: '/contact', label: 'contact' }] },
  '/assessment': { breadcrumb: [{ href: '/assessment', label: 'assessment' }] },
  '/production-memory': { breadcrumb: [{ href: '/production-memory', label: 'production memory' }] },
  '/use-cases': { breadcrumb: [{ href: '/use-cases', label: 'use cases' }] },
  '/blog': { breadcrumb: [{ href: '/blog', label: 'blog' }] },
  '/pilot': { breadcrumb: [{ href: '/pilot', label: 'studio pilot' }] },
  '/paid-pilot': { breadcrumb: [{ href: '/pilot', label: 'studio pilot' }] },
  '/security-and-architecture': { breadcrumb: [{ href: '/security-and-architecture', label: 'security' }] },
  '/privacy-policy': { breadcrumb: [{ href: '/privacy-policy', label: 'privacy policy' }] },
  '/terms-of-service': { breadcrumb: [{ href: '/terms-of-service', label: 'terms of service' }] },
  '/workflow': { breadcrumb: [{ href: '/workflow/ai-production-workflow-risks', label: 'workflow risks' }] },
}

function findHeader(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  for (let depth = segments.length; depth > 0; depth--) {
    const match = staticHeaders[`/${segments.slice(0, depth).join('/')}`]
    if (match) return { header: match, leafSlug: segments[depth] }
  }
  return undefined
}

type Props = {
  detailLabels?: Record<string, string>
}

export function MarketingHeader({ detailLabels = {} }: Props) {
  const pathname = usePathname()
  const navConfig = resolveHeaderNavigation(pathname)
  if (navConfig.hidden) {
    return null
  }

  const match = findHeader(pathname)
  const resolved: { header: PortalsHeaderProps; leafSlug?: string } = match || {
    header: {},
    leafSlug: undefined,
  }

  const leafLabel = resolved.leafSlug ? detailLabels[resolved.leafSlug] : undefined
  const breadcrumb = leafLabel
    ? [...(resolved.header.breadcrumb ?? []), { href: pathname, label: leafLabel }]
    : resolved.header.breadcrumb

  return (
    <PortalsHeader
      breadcrumb={breadcrumb}
      navLinks={navConfig.primaryLinks}
      activeNavHref={navConfig.activeNavHref}
      actions={[
        {
          href: navConfig.action.href,
          label: navConfig.action.label,
          appearance: navConfig.action.appearance,
          analyticsIntent: navConfig.action.analyticsIntent,
        },
      ]}
    />
  )
}
