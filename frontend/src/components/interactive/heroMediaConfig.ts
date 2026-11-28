import type { AvalSources as AvalRuntimeSources } from '@pixel-point/aval-react'

export type AvalSources = {
  readonly av1?: string
  readonly vp9?: string
  readonly h265?: string
  readonly h264?: string
}

export const HERO_AVAL_SOURCES: AvalSources = {
  // TODO: Add the user-supplied compiled Aval bundle URLs here.
}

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
