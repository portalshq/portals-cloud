'use client'

import { MagicLinkForm } from '@/components/account/MagicLinkForm'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function SignInPage() {
  const search = useSearchParams()
  const hint = search.get('email') || ''

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-24 py-40">
      <header className="absolute inset-x-0 top-0 z-(--z-header)">
        <div className="flex h-Header-h items-center justify-between px-sms">
          <Link href="/" className="t-h3-sans !font-medium text-white">
            portals
          </Link>
        </div>
      </header>
      <MagicLinkForm
        next={search.get('next') || '/account'}
        initialEmail={hint.includes('@') ? hint : ''}
        linkError={Boolean(search.get('error'))}
        heading="sign in to portals"
      />
    </main>
  )
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInPage />
    </Suspense>
  )
}
