import Link from 'next/link'
import type { InteractiveFormat } from '@/lib/interactive/content'

type FormatCardProps = {
  format: InteractiveFormat
  showMechanics?: boolean
}

export function FormatCard({ format, showMechanics = false }: FormatCardProps) {
  const isPilotReady = format.availability === 'pilot-ready'

  return (
    <article
      id={format.id}
      className="group flex h-full flex-col overflow-hidden rounded border border-white/18 bg-[var(--interactive-navy-surface)]/85 transition-colors duration-240 hover:border-white/40"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--interactive-navy)]">
        <img
          src={format.imageSrc}
          alt={format.imageAlt}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070C3B] via-transparent to-transparent"
        />
        <div className="absolute top-14 left-14 flex items-center gap-x-8 rounded bg-[#010528]/85 px-10 py-6">
          <span
            aria-hidden="true"
            className={`size-8 ${isPilotReady ? 'bg-[var(--interactive-coral)]' : 'bg-white/70'}`}
          />
          <span className="t-m2 text-white">{format.index}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-16 p-24">
        <div className="flex items-center justify-between gap-8">
          <span
            className={`inline-block rounded px-10 py-4 t-p-sm-sans ${
              isPilotReady
                ? 'border border-[var(--interactive-coral-border)] bg-[var(--interactive-coral-soft)] text-white'
                : 'border border-white/20 bg-white/5 text-white/80'
            }`}
          >
            {format.statusLabel}
          </span>
        </div>

        <h3 className="t-h3-sans text-white">{format.title}</h3>
        <p className="t-p-lg-serif text-white">{format.tagline}</p>
        <p className="t-p-sans text-white">{format.description}</p>

        {showMechanics ? (
          <ul className="space-y-8 border-t border-white/15 pt-16">
            {format.mechanics.map((mechanic) => (
              <li key={mechanic} className="flex items-start gap-x-10 t-p-sm-sans text-white">
                <span aria-hidden="true" className="mt-6 inline-block size-6 shrink-0 bg-[var(--interactive-coral)]" />
                <span>{mechanic}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <p className="t-p-sm-sans text-white/80">For: {format.buyers}</p>

        <div className="mt-auto pt-12">
          <Link
            href={format.ctaHref}
            className="inline-flex items-center gap-x-8 t-p-sm-sans text-white underline decoration-2 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus"
          >
            <span>{format.ctaLabel}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
