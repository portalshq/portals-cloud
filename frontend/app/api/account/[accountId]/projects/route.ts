import {accountService} from '@/lib/account/index.server'
import {readJson, requireActor, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string}>}

export function GET(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    return {projects: await accountService().listProjects(actor)}
  })
}

export function POST(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    const body = await readJson(request)
    return {project: await accountService().linkProject(actor, {repositoryId: body.repositoryId, name: body.name})}
  }, 201)
}
