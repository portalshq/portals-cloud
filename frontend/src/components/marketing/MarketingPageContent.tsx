'use client'

import { usePathname } from 'next/navigation'
import { useHeaderVisibility } from '@/components/HeaderVisibilityContext'

export function MarketingPageContent({ children }: { children: React.ReactNode }) {
  const { headerVisible } = useHeaderVisibility()
  const pathname = usePathname()
  const paintHeader = pathname === '/interactive' || pathname?.startsWith('/interactive/')
  return (
    <div
      data-marketing-page-content
      className="flex min-w-0 flex-1 flex-col z-(--z-main)"
      style={{ clipPath: headerVisible && !paintHeader ? 'inset(5rem 0 0 0)' : 'none' }}
    >
      {children}
    </div>
  )
}
