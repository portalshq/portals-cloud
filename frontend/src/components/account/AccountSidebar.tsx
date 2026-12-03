'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {Menu} from 'lucide-react'
import {Sheet, SheetContent, SheetTrigger} from '@/components/ui/sheet'
import {useState} from 'react'
import styles from './AccountSidebar.module.css'

type AccountPilotLink = {
  id: string
  href: string
  label?: string
}

type AccountSectionLink = {
  href: string
  label: string
}

type AccountLink = {
  id: string
  href: string
  name: string
  active: boolean
}

const getSidebarLinkClassName = (sizeClassName: string, isActive: boolean) =>
  `${styles.link} ${sizeClassName} ${isActive ? styles.activeLink : styles.inactiveLink} t-p-sm-sans`

export function AccountSidebar({
  accountName,
  accountHref,
  pilots,
  accounts,
  sections = [],
}: {
  accountName: string
  accountHref: string
  sections?: AccountSectionLink[]
  pilots: AccountPilotLink[]
  accounts?: AccountLink[]
}) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  const sidebarContent = (isMobileView: boolean) => (
    <>
      <p className={`${styles.accountName} t-p-sm-sans`}>{accountName}</p>
      {accounts && accounts.length > 1 ? (
        <nav className={styles.accountSwitcher} aria-label="Accounts">
          {accounts.map((account) => (
            <Link
              key={account.id}
              href={account.href}
              onClick={isMobileView ? () => setIsOpen(false) : undefined}
              aria-current={account.active ? 'page' : undefined}
              className={getSidebarLinkClassName(styles.accountSwitcherLink, account.active)}
            >
              {account.name}
            </Link>
          ))}
        </nav>
      ) : null}
      <nav className={styles.primaryNavigation} aria-label="Account">
        <Link
          href={accountHref}
          onClick={isMobileView ? () => setIsOpen(false) : undefined}
          aria-current={pathname === accountHref ? 'page' : undefined}
          className={getSidebarLinkClassName(styles.navigationLink, pathname === accountHref)}
        >
          Channel
        </Link>
        {sections.map((section) => {
          const active = pathname === section.href || pathname.startsWith(`${section.href}/`)
          return (
            <Link
              key={section.label}
              href={section.href}
              onClick={isMobileView ? () => setIsOpen(false) : undefined}
              aria-current={active ? 'page' : undefined}
              className={getSidebarLinkClassName(styles.navigationLink, active)}
            >
              {section.label}
            </Link>
          )
        })}
        {pilots.map((pilot) => {
          const active = pathname === pilot.href || pathname.startsWith(`${pilot.href}/`)
          return (
            <Link
              key={pilot.id}
              href={pilot.href}
              onClick={isMobileView ? () => setIsOpen(false) : undefined}
              aria-current={active ? 'page' : undefined}
              className={getSidebarLinkClassName(styles.navigationLink, active)}
            >
              {pilot.label || 'Pilot'}
            </Link>
          )
        })}
      </nav>
    </>
  )

  return (
    <>
      <div className={styles.mobileMenu}>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <button
              className={styles.menuButton}
              aria-label="Open menu"
            >
              <Menu className={styles.menuIcon} />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className={styles.sheetContent}>
            {sidebarContent(true)}
          </SheetContent>
        </Sheet>
      </div>
      <aside className={styles.desktopSidebar}>
        {sidebarContent(false)}
      </aside>
    </>
  )
}
