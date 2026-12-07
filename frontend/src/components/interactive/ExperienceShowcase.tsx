'use client'
import { useEffect, useRef, useState } from 'react'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import type { DecisionScenario } from '@/lib/interactive/simulation'
import { InteractiveSimulation } from './InteractiveSimulation'
import { HeroMotionSlot } from './HeroMotion'
import { InteractiveHero } from './CinematicHero'
import styles from './InteractiveHero.module.css'
import { cn } from '@/lib/utils'

type ExperienceShowcaseProps = {
  id?: string
  contextLabel?: string
  headline: string
  description: string
  scenario?: DecisionScenario
  sequenceSteps?: readonly string[]
  primaryCta?: LinkAction
  secondaryCta?: LinkAction
  footnote?: string
  interactiveHero?: boolean
}

export function ExperienceShowcase({
  id,
  contextLabel,
  headline,
  description,
  scenario,
  sequenceSteps,
  primaryCta,
  secondaryCta,
  footnote,
  interactiveHero = false,
}: ExperienceShowcaseProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    if (interactiveHero) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return }
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); o.disconnect() } }, { threshold: 0.1 })
    o.observe(el)
    return () => o.disconnect()
  }, [interactiveHero])

  return (
    <section
      id={id}
      data-header-theme="light"
      className={cn(
        'relative z-10 py-fluid-[76,106] pb-0 text-white',
        interactiveHero ? styles.showcaseSection : 'h-[100svh]',
      )}
    >
      <div className={cn('ui-grid', interactiveHero ? styles.showcaseGrid : 'h-auto min-h-full')}>
        <div className={interactiveHero ? styles.showcaseFullBleed : "relative ui-grid grid-rows-[auto_1fr] p-0 col-span-full h-auto"}>
          <div className={cn(
            "xl:flex z-[100] max-h-min top-0 col-span-full max-w-[42em] flex flex-col gap-y-fluid-[20,32] md:col-span-10",
            interactiveHero ? styles.showcaseCopy : undefined
          )}>
            <p className="flex col-span-full items-center gap-x-10 t-m2">
              <span className="leading-[1.3rem]">{contextLabel}</span>
            </p>
            <h2 className="t-d2-sans text-balance">{headline}</h2>
            <p className="t-p-lg-sans text-white text-balance leading-[1.3] m-0">{description}</p>
            {(primaryCta || secondaryCta || footnote) ? (
              <div className="col-span-full flex flex-col gap-20 lg:col-span-10 lg:justify-between xl:-col-end-13">
                {footnote ? <p className="t-p-sm-sans text-white">{footnote}</p> : null}
                <div className={cn('flex flex-wrap items-center gap-20', interactiveHero ? 'absolute' : 'absolute')}>
                  {secondaryCta ? (
                    <CTAButton
                      href={secondaryCta.href}
                      appearance="plain"
                      analyticsLabel={secondaryCta.label}
                      analyticsIntent={secondaryCta.analyticsIntent}
                    >
                      {secondaryCta.label}
                    </CTAButton>
                  ) : null}
                  {primaryCta ? (
                    <CTAButton
                      href={primaryCta.href}
                      appearance="interactive"
                      analyticsLabel={primaryCta.label}
                      analyticsIntent={primaryCta.analyticsIntent}
                    >
                      {primaryCta.label}
                    </CTAButton>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div ref={ref} className={interactiveHero ? styles.showcaseMedia : 'col-span-full h-auto min-h-0 lg:col-start-13'}>
            {interactiveHero ? <InteractiveHero embedded /> : inView
              ? scenario
                ? <InteractiveSimulation scenario={scenario} sequenceSteps={sequenceSteps} />
                : <HeroMotionSlot phase={'idle'} path={null} scene="idle" />
              : null}
          </div>

        </div>
      </div>
    </section>
  )
}
