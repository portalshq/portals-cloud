import {accountService} from '@/lib/account/index.server'
import {readJson, requireActor, respond} from '@/lib/account/route.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = {params: Promise<{accountId: string}>}

export function GET(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    return {keys: await accountService().listApiKeys(actor)}
  })
}

/** The plaintext key is returned exactly once and is never stored. */
export function POST(request: Request, {params}: Context) {
  return respond(async () => {
    const {actor} = await requireActor(request, (await params).accountId)
    const body = await readJson(request)
    const {plaintext, record} = await accountService().issueApiKey(actor, {label: body.label, lifetimeDays: body.lifetimeDays})
    return {apiKey: plaintext, key: record}
  }, 201)
}
