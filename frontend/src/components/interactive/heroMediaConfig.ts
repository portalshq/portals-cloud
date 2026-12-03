import type { AvalSources as AvalRuntimeSources } from '@pixel-point/aval-react'

export type AvalSources = {
  readonly av1?: string
  readonly vp9?: string
  readonly h265?: string
  readonly h264?: string
}

export const HERO_AVAL_SOURCES: AvalSources = {
  av1: "/media/interactive/hero/av1-6ed32e01936e42db5941f1c191cb45ae9288da9a5888358e8016ebc5554383cf.avl",
  vp9: "/media/interactive/hero/vp9-03f5be6a2f4f455d7d39a8446367126122a8157b7aeb0608156645324de15d33.avl",
  h265: "/media/interactive/hero/h265-5695aeeba63438fd74e1779a5a0514e74fb10bb2871c59080706754b875aa42a.avl",
  h264: "/media/interactive/hero/h264-f08c567ed3589b6c4b986412fcdd4f1e5f8cdfe44249f536609bf51bd0f96473.avl",
}

export const HERO_IDLE_AVAL_SOURCES: AvalSources = {
  h264: "/media/interactive/hero/h264-1747c7a6bef3ba503ff0fc74196f14fd707e67525aef0ad1af5c68b9c26b4429.avl",
}

export type HeroVideoSource = {
  readonly src: string
  readonly type?: string
}

export const HERO_IDLE_VIDEO_SOURCES: readonly HeroVideoSource[] = [
  {
    src: '/media/interactive/hero/idle/idle-1080p-hevc.mov',
    type: 'video/quicktime',
  },
  {
    src: '/media/interactive/hero/idle/idle-1080p.webm',
    type: 'video/webm; codecs="vp9"',
  },
]

export const HERO_DEMO_AUDIENCE = {
  present: 217,
  baseVotes: {
    sword: 121,
    shield: 95,
  },
  participants: [
    { id: 'mara', label: 'Mara', initials: 'MA' },
    { id: 'sol', label: 'Sol', initials: 'SO' },
    { id: 'ike', label: 'Ike', initials: 'IK' },
    { id: 'ren', label: 'Ren', initials: 'RE' },
    { id: 'ana', label: 'Ana', initials: 'AN' },
  ],
} as const

export function configuredHeroAvalSources(
  sources: AvalSources = HERO_AVAL_SOURCES,
): AvalRuntimeSources | null {
  const configuredEntries = Object.entries(sources).filter(
    (entry): entry is [keyof AvalSources, string] => entry[1] !== undefined,
  )

  if (configuredEntries.length === 0) {
    return null
  }

  for (const [codec, source] of configuredEntries) {
    if (source.trim().length === 0) {
      throw new TypeError(`Hero Aval ${codec} source must be a non-empty URL.`)
    }
  }

  return Object.fromEntries(configuredEntries) as AvalRuntimeSources
}
