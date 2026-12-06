'use client'

import { cn } from "@/lib/utils"

const CARDS = [
  {
    title: 'Start from a preset, or build your own',
  },
  {
    title: 'Add images or clips',
  },
  {
    title: 'Preview your content before airing',
  }
]
export function ProgramsEmpty() {
  return <div className="my-auto px-sms h-full flex flex-1 flex-col justify-center items-center self-center gap-10 lg:gap-20">
    <h2 className="t-p-lg-sans font-bold">No programs yet. Launch a new one</h2>
    <div className="flex gap-10 w-full h-[40vh]">
      {CARDS.map((card, index) => (
        <div key={index} className={cn(index > 0 && "hidden lg:flex", "bg-black/50 flex flex-col p-10 rounded-[18px] h-full bg-white/10 items-stretch self-stretch flex-1")}>
          <h2 className="t-p-sm-sans text-balance text-center my-auto">{card.title}</h2>
          {/* {card.description && <p>{card.description}</p>} */}
        </div>
      ))}
    </div>
  </div>
}
