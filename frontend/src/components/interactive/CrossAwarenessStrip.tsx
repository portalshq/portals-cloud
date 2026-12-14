import { CTAButton } from '@/components/CTAButton'
import type { CrossAwarenessPlacement } from '@/lib/interactive/content'

type CrossAwarenessStripProps = {
  placement: CrossAwarenessPlacement
  accent?: 'coral' | 'neutral'
  appearance?: 'default' | 'plain' | 'interactive'
}

export function CrossAwarenessStrip({
  placement,
  appearance = 'default',
}: CrossAwarenessStripProps) {
  return (
    <aside
      aria-label={placement.label}
      className="relative items-stretch flex-1 flex flex-col z-10 py-fluid-[32,48] text-white"
    >
      <div className="ui-grid flex-1 flex flex-col items-stretch px-0 mx-auto max-w-[64em] gap-20">
        <p className="col-span-full flex items-center gap-x-10 px-24 t-p-sm-sans text-white">
          <span
            aria-hidden="true"
            className={`size-8 ${
              appearance === 'interactive' ? 'bg-[var(--interactive-coral)]' : 'bg-white'
            }`}
          />
          <span>{placement.label}</span>
        </p>
        <div
          className={`col-span-full flex flex-1 flex-col justify-between gap-10 rounded border p-24 lg:items-end ${
            appearance === 'interactive'
              ? 'border-[var(--interactive-coral-border)] bg-[var(--interactive-navy-surface)]/85'
              : 'border-white/20 bg-white/10 backdrop-blur-[12px]'
          }`}
        >
          <div className="space-y-8">
            <p className="t-p-sans text-white">{placement.message}</p>
          </div>
          <CTAButton
            href={placement.href}
            appearance={appearance}
            analyticsLabel={placement.analyticsLabel}
          >
            <span>{placement.analyticsLabel}<span aria-hidden="true">{' →'}</span></span>
          </CTAButton>
        </div>
      </div>
    </aside>
  )
}
