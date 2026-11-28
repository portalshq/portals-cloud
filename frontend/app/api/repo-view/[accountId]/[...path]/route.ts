import {NextResponse} from 'next/server'
import {accountService} from '@/lib/account/index.server'
import {requireActor} from '@/lib/account/route.server'
import {AccountError} from '@/lib/account/types'
import {proxyToViewer, viewerConfigFromEnv} from '@/lib/account/viewer-proxy'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string; path: string[]}>}

/**
 * Same-origin API for the embedded repository viewer. Only members of the
 * account can read, and only repositories linked to one of its live projects.
 */
export async function GET(request: Request, {params}: Context): Promise<Response> {
  const {accountId, path} = await params
  try {
    const {actor} = await requireActor(request, accountId)
    const projects = await accountService().listProjects(actor)
    const search = new URL(request.url).searchParams
    return await proxyToViewer({route: path.join('/'), search, projects, config: viewerConfigFromEnv()})
  } catch (error) {
    if (error instanceof AccountError) {
      return NextResponse.json({error: error.message, code: error.code.toUpperCase()}, {status: error.status, headers: {'Cache-Control': 'no-store'}})
    }
    console.error('[account:viewer] unexpected failure', {error: error instanceof Error ? error.name : 'unknown'})
    return NextResponse.json({error: 'Something went wrong. Please try again.', code: 'INTERNAL'}, {status: 500})
  }
}
