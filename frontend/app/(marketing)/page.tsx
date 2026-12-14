import type { Metadata } from 'next'
import {
  InteractiveHero,
} from '@/components/interactive'
import { HeroPathRoot } from '@/components/interactive/HeroPathState'
import {
  HOMEPAGE_CONTENT,
} from '@/lib/interactive/content'

import {
  ROOT_METADATA_KEYWORDS,
  ROOT_METADATA_TITLE,
  SITE_DESCRIPTION,
  TEASER_OG_SHARE_MEDIA,
  marketingMetadata,
  softwareApplicationJsonLd,
} from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: ROOT_METADATA_TITLE,
  description: SITE_DESCRIPTION,
  path: '/',
  keywords: ROOT_METADATA_KEYWORDS,
  shareTitle: ROOT_METADATA_TITLE,
  ...TEASER_OG_SHARE_MEDIA,
})

export default async function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareApplicationJsonLd()),
        }}
      />
      <HeroPathRoot className="relative z-(--z-main) text-white">
        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="scrollFrom"
          data-webgl-position="0"
          data-webgl-easing="easeInOut"
        />

        <InteractiveHero
          scene="story"
          headline={HOMEPAGE_CONTENT.hero.headlineSansBefore}
          supportingCopy={HOMEPAGE_CONTENT.hero.subheadline}
          primaryCta={HOMEPAGE_CONTENT.hero.primaryCta}
          secondaryCta={HOMEPAGE_CONTENT.hero.secondaryCta}
        />

        <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="scrollTo"
          data-webgl-position="0.96"
        />

        {/* <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="darkVoidStart"
        /> */}

        {/* <ExperienceShowcase
          id="experience-showcase"
          interactiveHero
          {...HOMEPAGE_CONTENT.showcase}
        /> */}

        {/* <div
          className="pointer-events-none h-0 w-full"
          aria-hidden="true"
          data-webgl-marker="darkVoidEnd"
        /> */}

      </HeroPathRoot>
    </>
  )
}
