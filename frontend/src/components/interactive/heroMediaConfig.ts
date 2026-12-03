import type { AvalSources as AvalRuntimeSources } from '@pixel-point/aval-react'

export type AvalSources = {
  readonly av1?: string
  readonly vp9?: string
  readonly h265?: string
  readonly h264?: string
}

export const HERO_AVAL_SOURCES: AvalSources = {
  av1: "/media/interactive/hero/av1-2893ce2690daf18466f45553e1be95fe273cf604e7115ab09b68ada7cd5b2799.avl",
  vp9: "/media/interactive/hero/vp9-96aeb237ae4d2ce49e93b13ce28fbbbb625d098febbf58387e1758d6077b2fc1.avl",
  h265: "/media/interactive/hero/h265-1f5ce8716fca5249234512bac8b4c15b74ecfabb71498b9dc4227546745d11b7.avl",
  h264: "/media/interactive/hero/h264-5ab916e8b2c1511e61a243ed8b786bd1f97b62d4fa1fc5d2e6a1c39ac3f3f009.avl",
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
