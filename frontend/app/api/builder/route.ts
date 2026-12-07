import {type NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {actor, failure, json, limit, mutation, sandboxCookie, sandboxOwner, setSandbox} from '@/lib/builder/access'
import {idSchema} from '@/lib/builder/spec'
import {BuilderError, changeProgram, channelsReleaseStatus, claimWorkspace, publicationHistory, requestChannelsRelease, workspace} from '@/lib/builder/store'

export const runtime = 'nodejs'
const noStore = {'Cache-Control': 'private, no-store'}

export async function GET(request: NextRequest) {
  try {
    const accountId = request.nextUrl.searchParams.get('accountId') || undefined
    try {
      const {owner} = await actor(request, accountId)
      const releaseFor = request.nextUrl.searchParams.get('releaseFor')
      if (releaseFor !== null) {
        return NextResponse.json({release: await channelsReleaseStatus(owner, idSchema.parse(releaseFor))}, {headers: noStore})
      }
      const historyFor = request.nextUrl.searchParams.get('historyFor')
      if (historyFor !== null) {
        return NextResponse.json({history: await publicationHistory(owner, idSchema.parse(historyFor))}, {headers: noStore})
      }
      return NextResponse.json(await workspace(owner), {headers: noStore})
    } catch (error) {
      if (error instanceof BuilderError && error.code === 'sandbox_required') {
        await limit(request, 'sandbox', 12)
        return setSandbox(NextResponse.json({initialized: true}, {headers: noStore}))
      }
      throw error
    }
  } catch (error) { return failure(error) }
}

export async function POST(request: NextRequest) {
  try {
    mutation(request)
    const input = z.object({accountId: z.string().min(1).max(160), programId: idSchema.optional()}).parse(await json(request))
    const {account, owner} = await actor(request, input.accountId)
    if (account?.role !== 'owner') throw new BuilderError(403, 'forbidden', 'Open your own account to claim this sandbox.')
    const sandbox = sandboxOwner(request.cookies.get(sandboxCookie)?.value)
    if (!sandbox) throw new BuilderError(404, 'sandbox_missing', 'This browser has no sandbox to claim.')
    const programId = await claimWorkspace(sandbox, owner, input.programId)
    const response = NextResponse.json({programId})
    response.cookies.delete(sandboxCookie)
    return response
  } catch (error) { return failure(error) }
}

const target = z.object({id: idSchema, accountId: z.string().min(1).max(160).optional()})
const change = z.discriminatedUnion('action', [
  target.extend({action: z.literal('publish'), version: z.number().int().positive()}),
  target.extend({action: z.enum(['archive', 'restore'])}),
])
export async function PATCH(request: NextRequest) {
  try {
    mutation(request)
    const input = change.parse(await json(request))
    const {owner} = await actor(request, input.accountId, input.action === 'publish' ? 'billing' : 'write')
    if (owner.anonymous) throw new BuilderError(401, 'auth_required', 'Sign in to save your program.')
    if (input.action === 'publish') {
      const release = await requestChannelsRelease(owner, input.id, input.version)
      return NextResponse.json({release}, {status: release?.state === 'published' ? 200 : 202, headers: noStore})
    }
    await changeProgram(owner, input.id, input.action)
    return NextResponse.json({ok: true})
  } catch (error) { return failure(error) }
}
