import type { InteractiveFormat } from '@/lib/interactive/content'
import { FormatCard } from './FormatCard'

type FormatCardsProps = {
  formats: readonly InteractiveFormat[]
  showMechanics?: boolean
}

export function FormatCards({ formats, showMechanics = false }: FormatCardsProps) {
  return (
    <div className="col-span-full grid w-full min-w-0 max-w-full grid-cols-1 gap-16 md:h-full md:min-h-0 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] lg:justify-items-center">
      {formats.map((format) => (
        <FormatCard
          key={format.id}
          format={format}
          showMechanics={showMechanics}
          fillHeight
          className="max-w-[36rem]"
        />
      ))}
    </div>
  )
}
