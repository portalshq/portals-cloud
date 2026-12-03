import {randomUUID} from 'node:crypto'
import {createUIMessageStream, createUIMessageStreamResponse, type UIMessage} from 'ai'
import type {NextRequest} from 'next/server'
import {z} from 'zod'
import {actor, builderDryRun, failure, json, limit, mutation} from '@/lib/builder/access'
import {createBuilderAgent, prototype} from '@/lib/builder/agent'
import {buildSchema, type BuildData, type Program} from '@/lib/builder/spec'
import {BuilderError, failBuild, reserveBuild, saveProgram} from '@/lib/builder/store'

export const runtime = 'nodejs'
export const maxDuration = 300

export async function POST(request: NextRequest) {
  try {
    mutation(request)
    const input = buildSchema.parse(await json(request))
    const {owner} = await actor(request, input.accountId, 'write')
    if (owner.anonymous && input.config.depth !== 'prototype') {
      throw new BuilderError(401, 'auth_required', 'Sign in before running a production build.')
    }
    await limit(request, 'build', 8)
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(input.config.depth === 'production' ? 260_000 : 85_000)])
    const builder = builderDryRun() ? undefined : createBuilderAgent(owner, input.config, input.assets, signal)
    const run = randomUUID()
    const dailyLimit = z.coerce.number().int().min(1).max(10000).safeParse(process.env.BUILDER_DAILY_BUILD_LIMIT ?? 100)
    if (!dailyLimit.success) throw new Error('Invalid builder daily capacity configuration')
    const {credits, previous} = await reserveBuild(owner, run, dailyLimit.data, input.programId, input.assets)
    const stream = createUIMessageStream<UIMessage<unknown, BuildData>>({
      async execute({writer}) {
        try {
          writer.write({type: 'data-credits', data: credits})
          let spec: Program['spec'] | undefined
          if (!builder) {
            spec = prototype(input.prompt, input.config, input.assets)
          } else {
            const {agent, spec: completedSpec} = builder
            const result = await agent.stream({
              prompt: JSON.stringify({request: input.prompt, previousDraft: previous?.spec}),
              abortSignal: signal,
            })
            // Consume the tool loop ourselves; only validated artifacts enter the stage.
            for await (const part of result.fullStream) {
              if (part.type === 'tool-call') {
                writer.write({type: 'data-step', id: part.toolCallId, data: {tool: part.toolName, state: 'running'}})
              }
              if (part.type === 'tool-result') {
                const status = typeof part.output === 'object' && part.output && 'status' in part.output ? part.output.status : undefined
                const state = status === 'media_failed' || status === 'invalid' ? 'failed' :
                  status === 'insufficient_credits' || status === 'unavailable' || status === 'component_limit' ? 'skipped' : 'complete'
                writer.write({type: 'data-step', id: part.toolCallId, data: {tool: part.toolName, state}})
              }
              if (part.type === 'tool-error') {
                writer.write({type: 'data-step', id: part.toolCallId, data: {tool: part.toolName, state: 'failed'}})
              }
              if (part.type === 'error') throw part.error
            }
            spec = completedSpec()
          }
          signal.throwIfAborted()
          if (!spec) throw new Error('Agent did not validate an artifact')
          const program = {id: previous?.id || randomUUID(), config: input.config, prompt: input.prompt, spec}
          await saveProgram(owner, program, previous?.version ?? 0, run)
          writer.write({type: 'data-program', data: {...program, version: (previous?.version ?? 0) + 1,
            publishedVersion: previous?.publishedVersion ?? null}})
        } catch (error) {
          console.error('[channel-builder] build failed', {run, type: error instanceof Error ? error.name : typeof error})
          await failBuild(owner, run)
          writer.write({type: 'error', errorText: 'The build did not finish. Please try again.'})
        }
      },
      onError: () => 'The studio could not complete this build.',
    })
    return createUIMessageStreamResponse({stream})
  } catch (error) {
    return failure(error)
  }
}
