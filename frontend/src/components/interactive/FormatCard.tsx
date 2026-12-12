import Link from 'next/link'
import type { InteractiveFormat } from '@/lib/interactive/content'
import { cn } from '@/lib/utils'

type FormatCardProps = {
  format: InteractiveFormat
  showMechanics?: boolean
  className?: string
  fillHeight?: boolean
}

export function FormatCard({ format, showMechanics = false, className, fillHeight = false }: FormatCardProps) {
  const isPilotReady = format.availability === 'pilot-ready'

  return (
    <article
      id={format.id}
      className={cn(
        "group relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded bg-[var(--interactive-navy-surface)]/85 transition-colors duration-240",
        className
      )}
    >
      <div className={cn(
        "relative w-full overflow-hidden bg-[var(--interactive-navy)]",
        fillHeight && "md:min-h-0 md:flex-1"
      )}>
        <img
          src={format.imageSrc}
          alt={format.imageAlt}
          className={cn(
            format.placement ? `object-${format.placement}` : 'object-[50%_40%]',
            fillHeight ? "aspect-[16/9] w-full object-contain" : "w-full aspect-[16/9] object-cover",
            "transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none",
            fillHeight && "md:aspect-auto md:h-full"
          )}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070C3B] via-transparent to-transparent"
        />
        <div className="cursor-default absolute top-14 left-14 flex items-center gap-x-8 rounded bg-[#010528]/85 px-10 py-6">
          <span
            aria-hidden="true"
            className={`size-8 ${isPilotReady ? 'bg-[var(--interactive-coral)]' : 'bg-white'}`}
          />
          <span className="t-m3 text-white">{format.index}</span>
          {format.statusLabel && <div className="flex items-center justify-between gap-8 cursor-default">
          <span
            className={`inline-block rounded px-10 py-4 t-m3 ${
              isPilotReady
                ? 'bg-[var(--interactive-coral-soft)] text-white'
                : 'bg-white/5 text-white'
            }`}
          >
            {format.statusLabel}
          </span>
        </div>}
        </div>
      </div>

      <div className={cn(
        "z-[10] max-md:absolute bottom-0 flex flex-1 flex-col md:gap-8 p-24",
        fillHeight && "md:flex-none"
      )}>
        <h3 className="t-h3-sans mt-12 text-white">{format.title}</h3>
        {format.tagline && <p className="t-p-serif text-white">{format.tagline}</p>}
        {format.description && <p className="t-p-sans text-white">{format.description}</p>}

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

        { format.buyers && <p className="t-p-sm-sans text-white">For: {format.buyers}</p>}

        <div className="mt-auto pt-12">
          <Link
            href={format.ctaHref}
            className="inline-flex items-center t-p-sm-sans text-white underline decoration-2 underline-offset-4 transition-colors interactive-focus"
          >
            <span>
              {format.ctaLabel}
              <span aria-hidden="true">{' →'}</span>
            </span>
          </Link>
        </div>
      </div>
    </article>
  )
}
