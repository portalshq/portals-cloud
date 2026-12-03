import {z} from 'zod'

export const formats = {
  'interactive-stories': 'Interactive story',
  'live-shows': 'Live show',
  'brand-experiences': 'Brand experience',
  custom: 'Custom channel',
} as const
export const mechanics = ['Audience voting', 'Branching scenes', 'Character continuity', 'Live chat', 'Timed windows'] as const
export const configSchema = z.object({
  format: z.enum(['interactive-stories', 'live-shows', 'brand-experiences', 'custom']).default('interactive-stories'),
  theme: z.enum(['portals', 'prism', 'cinematic']).default('portals'),
  ratio: z.enum(['16:9', '9:16', '1:1']).default('16:9'),
  beats: z.number().int().min(1).max(6).default(3),
  seconds: z.number().int().min(10).max(60).default(25),
  mechanics: z.array(z.enum(mechanics)).max(5).default(['Audience voting', 'Branching scenes']),
  depth: z.enum(['prototype', 'production']).default('prototype'),
})
export const idSchema = z.uuid()
const text = (max: number) => z.string().trim().min(1).max(max)
export const componentSchema = z.object({
  kind: z.enum(['VotingOverlay', 'CharacterCard', 'ChoiceBranchPanel', 'LivePollTicker', 'AudioStageController', 'CountdownBanner', 'SceneStage']),
  label: text(100),
})
export const programFields = z.object({
  title: text(100),
  tagline: text(220),
  beats: z.array(z.object({
    title: text(100),
    body: text(1200),
    assetId: idSchema.optional(),
    choices: z.array(z.object({label: text(100), next: z.number().int().min(0).max(5).nullable()})).max(4),
  })).min(1).max(6),
  components: z.array(componentSchema).max(8),
})
export const programSpec = programFields.superRefine(({beats}, ctx) => {
  beats.forEach(({choices}, i) => choices.forEach(({next}, j) => {
    if (next !== null && next >= beats.length) ctx.addIssue({
      code: 'custom', path: ['beats', i, 'choices', j, 'next'], message: 'Choice points outside the program',
    })
  }))
})
export const programSchema = z.object({id: idSchema, prompt: text(2000), config: configSchema, spec: programSpec})
export const buildSchema = z.object({
  accountId: text(160).optional(), programId: idSchema.optional(), prompt: text(2000),
  config: configSchema, assets: z.array(idSchema).max(4).default([]),
})
export type Config = z.infer<typeof configSchema>
export type Program = z.infer<typeof programSchema>
export type Draft = Program & {version: number; publishedVersion: number | null}
export type BuildData = {
  program: Draft
  credits: number
  step: {tool: string; state: 'running' | 'complete' | 'skipped' | 'failed'}
}
export type BuilderQuery = Record<string, string | string[] | undefined>
export const costs = {build: 5, image: 20, video: 80, live: 100, starter: 500, sandbox: 5} as const
export function queryConfig(query: BuilderQuery) {
  const first = (key: string) => [query[key]].flat()[0]
  const defaults = configSchema.parse({})
  return {
    config: {...defaults,
      format: configSchema.shape.format.safeParse(first('format')).data ?? defaults.format,
      theme: configSchema.shape.theme.safeParse(first('theme')).data ?? defaults.theme,
      ratio: configSchema.shape.ratio.safeParse(first('ratio')).data ?? defaults.ratio,
      beats: configSchema.shape.beats.safeParse(Number(first('beats'))).data ?? defaults.beats,
    },
    prompt: first('prompt')?.slice(0, 2000) ?? '',
    programId: idSchema.safeParse(first('program')).data,
    isNew: first('new') === '1' || first('mode') === 'new' || !!first('format'),
  }
}
export function queryString(query: BuilderQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : value === undefined ? [] : [value]
    for (const entry of values) params.append(key, entry)
  }
  return params.size ? `?${params}` : ''
}
