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
        <div className="col-span-full m-0 p-0 h-full gap-y-32 lg:gap-y-10 ui-grid grid-rows-[auto_1fr] grid-cols-1 lg:grid-cols-5">
          <div className="col-span-full row-span-1 lg:col-span-2 lg:max-h-[var(--tw-fluid-clamp-min_43_8-clamp-max_114_12)] m-0">

            {/* <div className="col-span-full mb-24 lg:col-span-2 lg:mb-0">
-            <Link href="/" className="t-d1-sans !font-medium interactive-focus">
-              portals
-            </Link>
-            <p className="mt-24 t-p-sm-sans text-white">
-              Entertainment that audiences can change.
-            </p> */}
            <Link href="/" className="t-d1-sans interactive-focus">
              portals
            </Link>
            <p className="mt-24 t-p-sm-sans">
              the production platform for AI-native creative teams
            </p>
          </div>
          <div className="hidden lg:grid ui-grid p-0 lg:row-1 gap-y-32 m-0 sm:grid-cols-3 lg:col-[-4/-1] items-end">
            <h2 className="t-p-sm-sans text-white/60">explore</h2>
            <h2 className="t-p-sm-sans text-white/60">get started</h2>
            <h2 className="t-p-sm-sans text-white/60">information</h2>
          </div>
          <div className="col-span-full row-2 ui-grid p-0 gap-y-32 grid-cols-1 sm:grid-cols-3 lg:col-[-4/-1]">
            <nav aria-label="explore" className="space-y-12 text-white/80">
            <h2 className="t-p-sm-sans text-white/60 lg:hidden">explore</h2>
              <ul className="space-y-8 t-p-sm-sans">
                <li>
                  <Link href="/interactive" className="transition-colors hover:text-white interactive-focus">
                    programs
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/channels/bears" className="transition-colors hover:text-white interactive-focus">
                    program demo
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/formats" className="transition-colors hover:text-white interactive-focus">
                    formats
                  </Link>
                </li>
                <li>
                  <Link href="/production" className="transition hover:text-white interactive-focus">
                    production platform
                  </Link>
                </li>
                <li>
                  <Link href="/use-cases" className="transition-colors hover:text-white interactive-focus">
                    use cases
                  </Link>
                </li>
                <li>
                  <Link href="/px" className="transition hover:text-white interactive-focus">
                    px
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label="get-started" className="space-y-12  text-white/80">
            <h2 className="t-p-sm-sans text-white/60 lg:hidden">get started</h2>
              <ul className="space-y-8 t-p-sm-sans">
                <li>
                  <Link href="/pilot" className="transition-colors hover:text-white interactive-focus">
                    production pilot
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/pilot" className="transition-colors hover:text-white interactive-focus">
                    launch a channel
                  </Link>
                </li>
                <li>
                  <Link href="/assessment" className="transition-colors hover:text-white interactive-focus">
                    assess your workflow
                  </Link>
                </li>
                <li>
                  <Link href="/production-memory" className="transition hover:text-white interactive-focus">
                    what is production memory?
                  </Link>
                </li>
                <li>
                  <Link href="/journal/interactive" className="transition-colors hover:text-white interactive-focus">
                    journal
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="transition-colors hover:text-white interactive-focus">
                    blog
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label="information" className="space-y-12 text-white/80">
            <h2 className="t-p-sm-sans text-white/60 lg:hidden">information</h2>
              <ul className="space-y-8 t-p-sm-sans">
                <li>
                  <Link href="/security-and-architecture" className="transition-colors hover:text-white interactive-focus">
                    security
                  </Link>
                </li>
                <li>
                  <Link href="/interactive/infrastructure" className="transition-colors hover:text-white interactive-focus">
                    infrastructure
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="transition-colors hover:text-white interactive-focus">
                    privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-service" className="transition-colors hover:text-white interactive-focus">
                    terms
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white interactive-focus">
                    contact us
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div className="relative z-10 col-span-full row-start-last flex flex-col items-center pt-12 t-p-sm-sans text-white/80 lg:col-span-3 lg:col-start-3 lg:items-start">
          <span>© 2026 portals.works All rights reserved.</span>
        </div>
      </div>
    </footer>
  )
}
