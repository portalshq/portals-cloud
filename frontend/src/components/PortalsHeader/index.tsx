'use client'

import { useEffect, useState } from 'react'
import { useHeaderVisibility } from '@/components/HeaderVisibilityContext'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { CTAButton } from '@/components/CTAButton'
import type { PrimaryNavLink } from '@/lib/interactive/navigation'

export type PortalsHeaderProps = {
  breadcrumb?: Array<{ href: string; label: string }>
  navLinks?: readonly PrimaryNavLink[]
  activeNavHref?: string | null
  actions?: Array<{
    href: string
    label: string
    appearance?: 'default' | 'plain' | 'interactive'
    analyticsIntent?: string
    className?: string
  }>
  className?: string
}

/**
 * The single shared marketing SiteHeader: wordmark + breadcrumbs on the left,
 * launch navigation (Interactive · Production · PX · Journal) and one contextual
 * CTA on desktop, collapsing into a clean accessible menu on mobile.
 */
export function PortalsHeader({
  breadcrumb,
  navLinks,
  activeNavHref = null,
  actions,
  className = '',
}: PortalsHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const { setHeaderVisible } = useHeaderVisibility()

  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

  useEffect(() => {
    setHeaderVisible(!hidden || mobileMenuOpen)
  }, [hidden, mobileMenuOpen, setHeaderVisible])

  useEffect(() => {
    const THRESHOLD = 64
    let lastY = window.scrollY
    let acc = 0
    let dir: 'up' | 'down' | null = null
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastY
      lastY = y
      if (y <= 0) {
        setHidden(false)
        setHeaderVisible(true)
        acc = 0
        dir = null
        return
      }
      const newDir: 'up' | 'down' = delta > 0 ? 'down' : 'up'
      if (newDir !== dir) {
        acc = 0
        dir = newDir
      }
      acc += Math.abs(delta)
      if (acc >= THRESHOLD) {
        setHidden(dir === 'down')
        acc = 0
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`fixed inset-x-0 top-0 z-(--z-header) bg-transparent text-white transition-transform duration-300 ease-out ${hidden && !mobileMenuOpen ? 'lg:-translate-y-full' : 'translate-y-0'} ${className}`}>
      <div className="flex min-h-Header-h items-center justify-between gap-x-16 px-sms">
        <div className="flex min-w-0 items-baseline-last gap-x-12">
          <Link href="/" className="hidden lg:block t-h3-sans !font-medium text-white interactive-focus">
            portals
          </Link>
          {breadcrumb?.map(({ href, label }, index) => (
            <span key={href} className="hidden items-center gap-x-12 truncate t-p-sm-sans text-white xl:flex">
              <span aria-hidden="true">/</span>
              <Link
                href={href}
                className="truncate transition-colors hover:text-white interactive-focus"
                aria-current={index === breadcrumb.length - 1 ? 'page' : undefined}
              >
                {label}
              </Link>
            </span>
          ))}
        </div>

        {navLinks?.length ? (
          <nav aria-label="Primary" className="hidden items-center gap-x-28 lg:flex">
            {navLinks.map((item) => {
              const isActive = activeNavHref === item.href
              const isInteractiveLink = item.lane === 'interactive' || item.lane === 'journal'
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`t-p-sm-sans transition-colors duration-200 interactive-focus ${
                    isActive
                      ? `text-white underline decoration-2 underline-offset-8 ${
                          isInteractiveLink
                            ? 'decoration-[var(--interactive-coral)]'
                            : 'decoration-white'
                        }`
                      : 'text-white hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        ) : null}

        <div className="flex shrink-0 items-center gap-x-12">
          {actions?.length ? (
            <div className="hidden items-center gap-x-8 sm:flex">
              {actions.map(({ href, label, appearance, analyticsIntent, className: actionClass }) => (
                <CTAButton
                  key={`${href}-${label}`}
                  href={href}
                  appearance={appearance}
                  analyticsLabel={label}
                  analyticsIntent={analyticsIntent}
                  className={actionClass}
                >
                  {label}
                </CTAButton>
              ))}
            </div>
          ) : null}

          {navLinks?.length ? (
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="portals-mobile-menu"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="z-10 inline-flex size-44 items-center justify-center rounded border border-white/30 bg-[#010528]/70 text-white backdrop-blur-[16px] lg:hidden interactive-focus cursor-pointer"
            >
              {mobileMenuOpen ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
            </button>
          ) : null}
        </div>
      </div>

      {navLinks?.length ? (
        <div
          id="portals-mobile-menu"
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-x-0 top-0 max-h-svh overflow-y-auto bg-[#010528]/95 px-sms pb-24 backdrop-blur-[24px] transition-all duration-300 ease-out motion-reduce:transition-none lg:hidden ${
            mobileMenuOpen
              ? 'pointer-events-auto visible translate-x-0 translate-y-0 opacity-100'
              : 'pointer-events-none invisible translate-x-8 -translate-y-8 opacity-0'
          }`}
        >
          <div className="flex min-h-Header-h items-center">
            <Link
              href="/"
              aria-current={activeNavHref === '/' ? 'page' : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className="t-h3-sans !font-medium text-white interactive-focus"
            >
              portals
            </Link>
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-y-16">
            {navLinks.map((item) => {
              const isActive = activeNavHref === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-6 t-h3-sans ${
                    isActive ? 'text-[var(--interactive-coral-hover)]' : 'text-white'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
            {actions?.length ? (
              <div className="pt-12">
                {actions.map(({ href, label, appearance, analyticsIntent }) => (
                  <CTAButton
                    key={`mobile-${href}-${label}`}
                    href={href}
                    appearance={appearance}
                    analyticsLabel={label}
                    analyticsIntent={analyticsIntent}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full"
                  >
                    {label}
                  </CTAButton>
                ))}
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
