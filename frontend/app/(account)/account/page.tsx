import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {AccountSidebar} from '@/components/account/AccountSidebar'
import {ChannelStudio} from '@/components/builder/ChannelStudio'
import {ACCOUNT_SECTIONS} from '@/lib/account/sections'
import {
  APP_SESSION_COOKIE,
  currentApplicationUser,
  getCustomerAccountsForUser,
} from '@/lib/leads/application-auth'
import {accountPath} from '@/lib/leads/account-paths'
import {queryString, type BuilderQuery} from '@/lib/builder/spec'

export const dynamic = 'force-dynamic'
export const metadata = {robots: {index: false, follow: false}}

const SIGN_IN_NEXT = `/auth/sign-in?next=${encodeURIComponent('/account')}`

/**
 * Ungated account landing. Anonymous visitors get the full account
 * dashboard — sidebar, sections, and self-serve functionality (launching a
 * channel, assessment, pilot application) work without a session, while
 * account panels and pilot rooms still enforce their own session and
 * membership checks.
 */
export default async function AccountPage({searchParams}: {searchParams: Promise<BuilderQuery>}) {
  const query = await searchParams
  const session = (await cookies()).get(APP_SESSION_COOKIE)?.value
  const user = await currentApplicationUser(session)
  if (user) {
    const accounts = await getCustomerAccountsForUser(user.id)
    const account = accounts[0] // First account is highest-privilege due to ORDER BY
    if (account) redirect(accountPath(account.id) + queryString(query))
  }

  // Panels and pilot rooms require a session: anonymous section links route
  // through sign-in, which returns to /account once authenticated.
  return (
    <div className="min-h-full lg:min-h-[100dvh]">
      <div className="min-h-full lg:min-h-[100dvh] lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <AccountSidebar
          accountName={user?.displayName || 'Portals'}
          accountHref="/account"
          sections={ACCOUNT_SECTIONS.map((section) => ({
            href: SIGN_IN_NEXT,
            label: section.label,
          }))}
          pilots={[]}
        />
        <div className="min-w-0 lg:col-start-2">
          <ChannelStudio query={query} />
          {/* <h1 className="mt-8 t-h3-sans">
            {user ? <>You’re signed in <span className="t-p-sm-sans">{user.displayName}</span></> : 'Your account'}
          </h1>
          <p className="mt-12 t-p-sm-sans">
            Launch a channel or start an assessment now — sign in when you
            need a saved workspace, team, or pilot room.
          </p> */}
          {/* <ul className="mt-24 space-y-8">
            {SELF_SERVE_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="t-p-sm-sans underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul> */}
          {/* <ul className="mt-24 space-y-8">
            {ACCOUNT_SECTIONS.map((section) => (
              <li key={section.slug}>
                <Link href={gatedSectionHref ?? `/account/${section.slug}`} className="t-p-sm-sans underline">
                  {section.label}
                </Link>
              </li>
            ))}
          </ul> */}
          {/* {!user ? (
            <div className="mt-32 max-w-xl">
              <MagicLinkForm next="/account" heading="sign in to portals" />
            </div>
          ) : null} */}
        </div>
      </div>
    </div>
  )
}
