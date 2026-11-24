'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'

export function MarketingFooter() {
  const pathname = usePathname()
  const isPx = pathname === '/px' || pathname === '/px/'
  const isNewsletter = pathname === '/newsletter' || pathname === '/newsletter/'

  return (
    <footer
      data-marketing-footer
      className="ui-grid relative z-(--z-footer) min-h-[52vh] pb-(--spacing-sms) text-white lg:pt-50"
      style={
        isPx
          ? { backgroundColor: '#000', isolation: 'isolate' }
          : isNewsletter
            ? { display: 'none' }
            : undefined
      }
    >
      {!isPx && (
        <div
          className="pointer-events-none absolute inset-x-0 -top-128 bottom-0 z-0"
          aria-hidden="true"
          style={{
            WebkitBackdropFilter: 'blur(18px)',
            backdropFilter: 'blur(18px)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0px, rgb(0 0 0 / 0.18) 48px, rgb(0 0 0 / 0.72) 104px, black 176px)',
            maskImage:
              'linear-gradient(to bottom, transparent 0px, rgb(0 0 0 / 0.18) 48px, rgb(0 0 0 / 0.72) 104px, black 176px)',
            background:
              'linear-gradient(to bottom, transparent 0px, rgb(255 255 255 / 0.015) 48px, rgb(255 255 255 / 0.055) 112px, rgb(255 255 255 / 0.1) 176px)',
          }}
        />
      )}
      <div className="col-span-full relative z-10 flex flex-col gap-y-fluid-[32,40]">
        <div className="col-span-full m-0 grid h-full grid-cols-1 space-y-fluid-[32,40] p-0 ui-grid lg:grid-cols-5">
          <div className="col-span-full mb-24 lg:col-span-2 lg:mb-0">
            <Link href="/" className="t-d1-sans !font-medium interactive-focus">
              portals
            </Link>
            <p className="mt-24 t-p-sm-sans text-white">
              Entertainment that audiences can change.
            </p>
            <p className="mt-8 t-p-sm-sans text-white/80">
              Interactive experiences and creative production infrastructure.
            </p>
          </div>
          <div className="col-span-full grid gap-y-32 sm:grid-cols-3 lg:col-span-3">
            <nav aria-label="Explore" className="space-y-12">
              <h2 className="t-p-sm-sans text-white/80">Explore</h2>
              <ul className="space-y-8 t-p-sm-sans text-white">
                <li>
                  <Link href="/interactive" className="transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus">
                    Interactive Channels
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/channels/bears" className="transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus">
                    Experience Showcase
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/formats" className="transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus">
                    Interactive Formats
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/pilot" className="transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus">
                    Interactive Pilot
                  </Link>
                </li>
                <li>
                  <Link href="/production" className="transition-colors hover:text-white/80 interactive-focus">
                    Production Platform
                  </Link>
                </li>
                <li>
                  <Link href="/production-memory" className="transition-colors hover:text-white/80 interactive-focus">
                    Production Memory
                  </Link>
                </li>
                <li>
                  <Link href="/px" className="transition-colors hover:text-white/80 interactive-focus">
                    PX
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label="Company" className="space-y-12">
              <h2 className="t-p-sm-sans text-white/80">Company</h2>
              <ul className="space-y-8 t-p-sm-sans text-white">
                <li>
                  <Link href="/journal/interactive" className="transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus">
                    Journal
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="transition-colors hover:text-white/80 interactive-focus">
                    Production Blog
                  </Link>
                </li>
                <li>
                  <Link href="/use-cases" className="transition-colors hover:text-white/80 interactive-focus">
                    Production Use Cases
                  </Link>
                </li>
                <li>
                  <Link href="/assessment" className="transition-colors hover:text-white/80 interactive-focus">
                    Workflow Assessment
                  </Link>
                </li>
                <li>
                  <Link href="/pilot" className="transition-colors hover:text-white/80 interactive-focus">
                    Studio Pilot
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white/80 interactive-focus">
                    Contact
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label="Information" className="space-y-12">
              <h2 className="t-p-sm-sans text-white/80">Information</h2>
              <ul className="space-y-8 t-p-sm-sans text-white">
                <li>
                  <Link href="/security-and-architecture" className="transition-colors hover:text-white/80 interactive-focus">
                    Security
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="transition-colors hover:text-white/80 interactive-focus">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-service" className="transition-colors hover:text-white/80 interactive-focus">
                    Terms
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div className="relative z-10 col-span-full row-start-last flex flex-col items-center pt-12 t-p-sm-sans text-white/80 lg:col-span-3 lg:col-start-3 lg:items-start">
          <span>© 2026 portals.works. All rights reserved.</span>
        </div>
      </div>
    </footer>
  )
}
