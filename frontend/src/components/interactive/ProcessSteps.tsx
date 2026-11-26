"use client";
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction, ProcessStepItem } from '@/lib/interactive/content'

type ProcessStepsProps = {
  id?: string
  contextLabel: string
  headline: string
  description: string
  steps: readonly ProcessStepItem[]
  cta?: LinkAction
}

const syncCardOffsets = (list: HTMLOListElement) => {
  for (const child of Array.from(list.children) as HTMLElement[]) {
    child.style.setProperty('--card-x', `${child.offsetLeft}px`);
    child.style.setProperty('--card-y', `${child.offsetTop}px`);
  }
};

const handleGridMouseMove = (e: React.MouseEvent<HTMLOListElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--grid-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--grid-y', `${e.clientY - rect.top}px`);
};

export function ProcessSteps({
  id,
  contextLabel,
  headline,
  description,
  steps,
  cta,
}: ProcessStepsProps) {
  return (
    <section
      id={id}
      data-header-theme="light"
      className="relative z-10 py-fluid-[76,106] text-white"
    >
      <div className="ui-grid gap-y-fluid-[30,52] space-y-20">
        <div className="col-span-full space-y-20 lg:col-span-14">
          {contextLabel && (
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span>{contextLabel}</span>
            </p>
          )}
          <h2 className="t-d2-sans max-w-[14em] text-balance">{headline}</h2>
          <div className="flex max-md:flex-col w-full gap-20 md:items-end">
            <p className="t-p-serif flex-1 w-full text-white">{description}</p>
              {cta ? (
              <div className="pt-8">
                <CTAButton
                  href={cta.href}
                  appearance="interactive"
                  analyticsLabel={cta.label}
                  analyticsIntent={cta.analyticsIntent}
                >
                  {cta.label}
                </CTAButton>
              </div>
            ) : null}
          </div>
        </div>

        <ol 
          onMouseEnter={(e) => syncCardOffsets(e.currentTarget)}
          onMouseMove={handleGridMouseMove}
          className="relative col-span-full grid grid-cols-1 gap-[2px] sm:grid-cols-2 lg:grid-cols-4"
        >
          {steps.map((step) => (
            <li 
              key={step.index} 
              className={[
            'group relative overflow-hidden space-y-16 rounded-sm bg-white/10 p-sms shadow-lg cursor-default',
            // Shared ::before spotlight layer centered on the real cursor in grid space
            'before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition-opacity before:duration-300',
            'before:bg-[radial-gradient(320px_circle_at_calc(var(--grid-x,-999px)-var(--card-x,0px))_calc(var(--grid-y,-999px)-var(--card-y,0px)),rgba(255,255,255,var(--spot-opacity,0)),transparent_75%)]',
            // 1. Hovered card: prominent spotlight
            'hover:[--spot-opacity:0.16] hover:before:opacity-100',
            // 2. Immediately next/previous adjacent sibling cards: subtle extension near the shared border
            '[li:hover+&]:[--spot-opacity:0.06] [li:hover+&]:before:opacity-100',
            '[&:has(+li:hover)]:[--spot-opacity:0.06] [&:has(+li:hover)]:before:opacity-100',
          ].join(' ')}
>
              <div className="relative z-10 flex items-center gap-x-8">
                <span
                  aria-hidden="true"
                  className="size-8 bg-white"
                />
                <span className="t-m2 text-white">{step.index}</span>
              </div>
              <h3 className="relative z-10 t-h3-sans text-white">{step.title}</h3>
              <p className="relative z-10 t-p-sm-sans text-white">{step.description}</p>
            </li>
          ))}
        </ol>

        
      </div>
    </section>
  )
}
