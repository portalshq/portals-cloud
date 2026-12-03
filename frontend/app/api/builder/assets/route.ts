import {type NextRequest, NextResponse} from 'next/server'
import {actor, bodyBytes, failure, limit, mutation} from '@/lib/builder/access'
import {BuilderError, saveAsset} from '@/lib/builder/store'

export const runtime = 'nodejs'
export async function POST(request: NextRequest) {
  try {
    mutation(request)
    const {owner} = await actor(request, request.nextUrl.searchParams.get('accountId') || undefined, 'write')
    await limit(request, 'upload', 8)
    const bytes = await bodyBytes(request, 4 * 1024 * 1024)
    const mime = request.headers.get('content-type')
    const signature = Buffer.from(bytes.subarray(0, 16)).toString('hex')
    const valid = (mime === 'image/png' && signature.startsWith('89504e470d0a1a0a'))
      || (mime === 'image/jpeg' && signature.startsWith('ffd8ff'))
      || (mime === 'image/webp' && signature.startsWith('52494646') && signature.slice(16, 24) === '57454250')
      || (mime === 'video/mp4' && signature.slice(8, 16) === '66747970')
    if (!valid || !mime) throw new BuilderError(415, 'unsupported_media', 'Upload a PNG, JPEG, WebP, or MP4 file.')
    return NextResponse.json(await saveAsset(owner, mime, bytes), {status: 201})
  } catch (error) { return failure(error) }
}
