import type {NextRequest} from 'next/server'
import {actor, failure} from '@/lib/builder/access'
import {idSchema} from '@/lib/builder/spec'
import {BuilderError, readAsset, type Owner} from '@/lib/builder/store'

export const runtime = 'nodejs'

function byteRange(header: string, size: number): [number, number] | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2])) return
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (start > end || start >= size) return
  return [start, end]
}

export async function GET(request: NextRequest, {params}: {params: Promise<{assetId: string}>}) {
  try {
    const id = idSchema.parse((await params).assetId)
    let owner: Owner | undefined
    try { owner = (await actor(request, request.nextUrl.searchParams.get('accountId') || undefined)).owner }
    catch (error) { if (!(error instanceof BuilderError)) throw error }
    const asset = await readAsset(id, owner)
    if (!asset) throw new BuilderError(404, 'not_found', 'Asset not found.')
    const headers = new Headers({
      'Content-Type': asset.mime, 'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
      'Accept-Ranges': 'bytes',
    })
    const range = request.headers.get('range')
    if (!range) {
      headers.set('Content-Length', String(asset.bytes.length))
      return new Response(new Uint8Array(asset.bytes), {headers})
    }
    const bounds = byteRange(range, asset.bytes.length)
    if (!bounds) {
      headers.set('Content-Range', `bytes */${asset.bytes.length}`)
      return new Response(null, {status: 416, headers})
    }
    const [start, end] = bounds
    headers.set('Content-Range', `bytes ${start}-${end}/${asset.bytes.length}`)
    headers.set('Content-Length', String(end - start + 1))
    return new Response(new Uint8Array(asset.bytes.subarray(start, end + 1)), {status: 206, headers})
  } catch (error) { return failure(error) }
}
