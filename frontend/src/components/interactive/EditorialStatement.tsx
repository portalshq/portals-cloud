import { ReactNode } from 'react'

type ComparisonColumn = {
  readonly label: string
  readonly headline: string
  readonly description: string
}

type EditorialStatementProps = {
  contextLabel?: string
  headline: ReactNode
  lead: string
  traditional?: ComparisonColumn
  interactive?: ComparisonColumn
  closing?: string
}

export function EditorialStatement({
  contextLabel,
  headline,
  lead,
  traditional,
  interactive,
  closing,
}: EditorialStatementProps) {
  return (
    <section
      data-header-theme="light"
      className="relative z-10 h-[72vh] w-full flex items-center text-white"
    >
      <div className="ui-grid w-full gap-y-fluid-[36,52]">
        <div className="col-span-full mx-auto space-y-24 lg:col-span-22">
          {contextLabel && <p className="flex items-center gap-x-10 t-m2 text-white">
            <span aria-hidden="true" className="inline-block size-8 bg-white" />
            <span>{contextLabel}</span>
          </p>}
          <h2 className="t-d2-sans max-w-[15em] text-right ml-0 mr-auto lg:mx-auto">{headline}</h2>
          <p className="t-h3-sans max-w-[38em] text-white leading-[1.35] lg:mx-auto">{lead}</p>
        </div>

        {traditional && interactive && (
        <div className="col-span-full grid grid-cols-1 gap-24 lg:col-span-20 lg:grid-cols-2">
          <article className="border-t border-white/30 pt-24 space-y-16">
            <p className="flex items-center gap-x-8 t-m2 text-white">
              <span aria-hidden="true" className="inline-block size-8 bg-white/50" />
              <span>{traditional.label}</span>
            </p>
            <h3 className="t-h3-sans text-white">{traditional.headline}</h3>
            <p className="t-p-sans max-w-[30em] text-white">{traditional.description}</p>
          </article>

          <article className="border-t-2 border-[var(--interactive-coral)] pt-24 space-y-16">
            <p className="flex items-center gap-x-8 t-m2 text-white">
              <span
                aria-hidden="true"
                className="inline-block size-8 bg-[var(--interactive-coral)]"
              />
              <span>{interactive.label}</span>
            </p>
            <h3 className="t-h3-sans text-white">{interactive.headline}</h3>
            <p className="t-p-sans max-w-[30em] text-white">{interactive.description}</p>
          </article>
        </div>
        )}

        {closing && (
          <div className="col-span-full lg:col-span-18">
            <p className="t-h3-sans text-white">{closing}</p>
          </div>
        )}
      </div>
    </section>
  )
}
