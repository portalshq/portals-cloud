import type { InteractiveFormat } from '@/lib/interactive/content'
import { FormatCard } from './FormatCard'

type FormatCardsProps = {
  formats: readonly InteractiveFormat[]
  showMechanics?: boolean
}

export function FormatCards({ formats, showMechanics = false }: FormatCardsProps) {
  return (
    <div className="col-span-full grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))] gap-16">
      {formats.map((format) => (
        <FormatCard
          key={format.id}
          format={format}
          showMechanics={showMechanics}
        />
      ))}
    </div>
  )
}
