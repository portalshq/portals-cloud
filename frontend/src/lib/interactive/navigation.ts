export type NavigationLane = 'company' | 'interactive' | 'production' | 'journal'

export type PrimaryNavLink = {
  readonly href: string
  readonly label: string
  readonly lane: Exclude<NavigationLane, 'company'>
}

export type HeaderActionConfig = {
  readonly href: string
  readonly label: string
  readonly appearance: 'default' | 'interactive'
  readonly analyticsIntent: string
}

export type ResolvedHeaderConfig = {
  readonly lane: NavigationLane
  readonly primaryLinks: readonly PrimaryNavLink[]
  readonly activeNavHref: string | null
  readonly action: HeaderActionConfig
  readonly hidden: boolean
}

export const LAUNCH_NAV_LINKS: readonly PrimaryNavLink[] = [
  { href: '/interactive', label: 'Interactive', lane: 'interactive' },
  { href: '/production', label: 'Production', lane: 'production' },
  { href: '/px', label: 'PX', lane: 'production' },
  { href: '/journal/interactive', label: 'Journal', lane: 'journal' },
] as const

function normalizePathname(rawPathname: string): string {
  const trimmed = rawPathname.trim()
  if (trimmed === '' || trimmed === '/') return '/'
  const withoutTrailingSlash = trimmed.replace(/\/+$/, '')
  return withoutTrailingSlash.startsWith('/') ? withoutTrailingSlash : `/${withoutTrailingSlash}`
}

export function resolveHeaderNavigation(rawPathname: string): ResolvedHeaderConfig {
  const pathname = normalizePathname(rawPathname)

  if (pathname === '/newsletter' || pathname.startsWith('/newsletter/')) {
    return {
      lane: 'journal',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: '/journal/interactive',
      action: {
        href: '/interactive',
        label: 'Explore Interactive',
        appearance: 'interactive',
        analyticsIntent: 'interactive_discovery',
      },
      hidden: true,
    }
  }

  if (pathname === '/') {
    return {
      lane: 'company',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: null,
      action: {
        href: '/interactive',
        label: 'Explore Interactive',
        appearance: 'interactive',
        analyticsIntent: 'interactive_discovery',
      },
      hidden: false,
    }
  }

  if (pathname === '/interactive' || pathname.startsWith('/interactive/')) {
    const isPilotPage = pathname === '/interactive/pilot'
    return {
      lane: 'interactive',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: '/interactive',
      action: isPilotPage
        ? {
            href: '#pilot-intake',
            label: 'Request pilot',
            appearance: 'interactive',
            analyticsIntent: 'interactive_pilot_intake',
          }
        : {
            href: '/interactive/pilot',
            label: 'Start a pilot',
            appearance: 'interactive',
            analyticsIntent: 'interactive_pilot',
          },
      hidden: false,
    }
  }

  if (pathname === '/journal' || pathname.startsWith('/journal/')) {
    return {
      lane: 'journal',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: '/journal/interactive',
      action: {
        href: '/interactive/pilot',
        label: 'Start a pilot',
        appearance: 'interactive',
        analyticsIntent: 'interactive_pilot',
      },
      hidden: false,
    }
  }

  if (pathname === '/production' || pathname.startsWith('/production/')) {
    return {
      lane: 'production',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: '/production',
      action: {
        href: '#pricing',
        label: 'Get started',
        appearance: 'default',
        analyticsIntent: 'production_pricing',
      },
      hidden: false,
    }
  }

  if (pathname === '/px' || pathname.startsWith('/px/')) {
    return {
      lane: 'production',
      primaryLinks: LAUNCH_NAV_LINKS,
      activeNavHref: '/px',
      action: {
        href: '/production#pricing',
        label: 'Get started',
        appearance: 'default',
        analyticsIntent: 'production_pricing',
      },
      hidden: false,
    }
  }

  return {
    lane: 'production',
    primaryLinks: LAUNCH_NAV_LINKS,
    activeNavHref:
      pathname === '/production-memory' ||
      pathname.startsWith('/use-cases') ||
      pathname === '/assessment' ||
      pathname === '/pilot'
        ? '/production'
        : null,
    action: {
      href: '/production#pricing',
      label: 'Get started',
      appearance: 'default',
      analyticsIntent: 'production_pricing',
    },
    hidden: false,
  }
}
