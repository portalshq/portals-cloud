import {randomUUID} from 'node:crypto'
import {MockLanguageModelV4} from 'ai/test'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {createBuilderAgent} from './agent'
import {configSchema} from './spec'
import {BuilderError} from './store'

const mocks = vi.hoisted(() => ({
  google: vi.fn(),
  image: vi.fn(),
  video: vi.fn(),
  meter: vi.fn(),
  saveAsset: vi.fn(),
}))
vi.mock('@ai-sdk/google', () => ({
  google: Object.assign(mocks.google, {image: () => 'fixture-image', video: () => 'fixture-video'}),
}))
vi.mock('ai', async importOriginal => ({
  ...await importOriginal<typeof import('ai')>(),
  generateImage: mocks.image,
  experimental_generateVideo: mocks.video,
}))
vi.mock('./store', async importOriginal => ({
  ...await importOriginal<typeof import('./store')>(),
  meter: mocks.meter,
  saveAsset: mocks.saveAsset,
}))

const usage = {
  inputTokens: {total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined},
  outputTokens: {total: 10, text: 10, reasoning: undefined},
}
function toolResult(toolName: string, input: unknown) {
  return {
    content: [{type: 'tool-call' as const, toolCallId: randomUUID(), toolName, input: JSON.stringify(input)}],
    finishReason: {unified: 'tool-calls' as const, raw: undefined},
    usage,
    warnings: [],
  }
}
const plan = {title: 'Orbital mystery', tagline: 'Follow the signal'}
const spec = {...plan, beats: [{title: 'Check the beacon', body: 'The reactor is silent.', choices: [{label: 'Finish', next: null}]}]}
const component = {kind: 'ChoiceBranchPanel', label: 'Pick a route'}
const account = {key: 'account:fixture', anonymous: false}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('BUILDER_TEXT_PROVIDER', 'google')
  vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', 'fake-test-key')
})
afterEach(() => vi.unstubAllEnvs())

describe('program generation loop', () => {
  it('corrects an invalid scene graph and stops after the validated artifact', async () => {
    const model = new MockLanguageModelV4({doGenerate: [
      toolResult('planInteractiveProgram', plan),
      toolResult('createUIComponent', component),
      toolResult('composeProgramApp', {...spec, beats: [{...spec.beats[0], choices: [{label: 'Broken', next: 4}]}]}),
      toolResult('composeProgramApp', spec),
      toolResult('validateProgramApp', {}),
    ]})
    mocks.google.mockReturnValue(model)
    const builder = createBuilderAgent({...account, anonymous: true}, configSchema.parse({beats: 1}), [], new AbortController().signal)
    expect(builder.spec()).toBeUndefined()
    await builder.agent.generate({prompt: 'Build an orbital mystery'})
    expect(builder.spec()).toEqual({...spec, components: [component]})
    expect(model.doGenerateCalls).toHaveLength(5)
    expect(model.doGenerateCalls.every(call => call.tools?.every(tool => !tool.name.includes('generateScene')))).toBe(true)
    expect(mocks.meter).not.toHaveBeenCalled()
  })

  it('meters each production tool once and keeps building after a media failure', async () => {
    const assetId = randomUUID()
    mocks.image.mockResolvedValue({image: {mediaType: 'image/png', uint8Array: Uint8Array.of(1)}})
    mocks.video.mockRejectedValue(new Error('test provider timeout'))
    mocks.saveAsset.mockResolvedValue({id: assetId, mime: 'image/png'})
    const scene = {...spec.beats[0], assetId}
    const model = new MockLanguageModelV4({doGenerate: [
      toolResult('planInteractiveProgram', plan),
      toolResult('generateSceneImage', {prompt: 'Station in orbit'}),
      toolResult('generateSceneVideo', {prompt: 'Station orbiting'}),
      toolResult('composeProgramApp', {...spec, beats: [scene]}),
      toolResult('validateProgramApp', {}),
    ]})
    mocks.google.mockReturnValue(model)
    const builder = createBuilderAgent(account, configSchema.parse({beats: 1, depth: 'production'}), [], new AbortController().signal)
    await builder.agent.generate({prompt: 'Build with media'})
    expect(builder.spec()?.beats).toEqual([scene])
    expect(mocks.meter.mock.calls.map(([, delta, reason]) => [delta, reason]))
      .toEqual([[-20, 'image_generation'], [-80, 'video_generation'], [80, 'refund']])
    expect(mocks.saveAsset).toHaveBeenCalledOnce()
  })

  it('never calls a media provider without credits or a text provider without configuration', async () => {
    mocks.meter.mockRejectedValue(new BuilderError(402, 'insufficient_credits', 'Not enough'))
    mocks.google.mockReturnValue(new MockLanguageModelV4({doGenerate: [
      toolResult('planInteractiveProgram', plan),
      toolResult('generateSceneImage', {prompt: 'Station in orbit'}),
      toolResult('composeProgramApp', spec),
      toolResult('validateProgramApp', {}),
    ]}))
    const config = configSchema.parse({beats: 1, depth: 'production'})
    const signal = new AbortController().signal
    const builder = createBuilderAgent(account, config, [], signal)
    await builder.agent.generate({prompt: 'Build with media'})
    expect(mocks.image).not.toHaveBeenCalled()
    expect(builder.spec()?.title).toBe(plan.title)
    vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', '')
    expect(() => createBuilderAgent(account, config, [], signal)).toThrow(BuilderError)
  })
})
