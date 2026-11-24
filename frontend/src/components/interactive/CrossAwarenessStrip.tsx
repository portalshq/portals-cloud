import Link from 'next/link'
import type { CrossAwarenessPlacement } from '@/lib/interactive/content'

type CrossAwarenessStripProps = {
  placement: CrossAwarenessPlacement
  accent?: 'coral' | 'neutral'
}

export function CrossAwarenessStrip({
  placement,
  accent = 'neutral',
}: CrossAwarenessStripProps) {
  return (
    <aside
      aria-label={placement.label}
      className="relative z-10 py-fluid-[32,48] text-white"
    >
      <div className="ui-grid">
        <div
          className={`col-span-full flex flex-col justify-between gap-20 rounded border p-24 lg:flex-row lg:items-center ${
            accent === 'coral'
              ? 'border-[var(--interactive-coral-border)] bg-[var(--interactive-navy-surface)]/85'
              : 'border-white/20 bg-white/10 backdrop-blur-[12px]'
          }`}
        >
          <div className="space-y-8 max-w-3xl">
            <p className="flex items-center gap-x-8 t-m2 text-white/80">
              <span
                aria-hidden="true"
                className={`size-8 ${
                  accent === 'coral' ? 'bg-[var(--interactive-coral)]' : 'bg-white'
                }`}
              />
              <span>{placement.label}</span>
            </p>
            <p className="t-p-sans text-white">{placement.message}</p>
          </div>
          <Link
            href={placement.href}
            className="inline-flex shrink-0 items-center gap-x-8 t-p-sm-sans text-white underline decoration-2 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus"
          >
            <span>{placement.ctaLabel}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </aside>
  )
}
