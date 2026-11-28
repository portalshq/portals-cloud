import {AccountError, type Project} from './types'

/** Viewer routes that read repository data. `repos` is answered locally. */
const PROXIED_ROUTES = new Set(['branches', 'head', 'tree', 'history', 'diff', 'file'])
const FORWARDED_QUERY = ['repo', 'branch', 'path', 'depth', 'from', 'to', 'address', 'name', 'download']
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'content-length',
  'content-disposition',
  'cache-control',
  'x-content-type-options',
  'content-security-policy',
  'referrer-policy',
  'cross-origin-resource-policy',
]
const VIEWER_TIMEOUT_MS = 30_000

export type ViewerConfig = {baseUrl: string; internalToken: string; fetchImpl?: typeof fetch}

export function viewerConfigFromEnv(env: NodeJS.ProcessEnv = process.env): ViewerConfig {
  const baseUrl = env.PX_VIEW_SERVER_URL?.trim()
  const internalToken = env.PX_VIEW_INTERNAL_TOKEN?.trim()
  if (!baseUrl || !internalToken) {
    throw new AccountError('unavailable', 'The repository viewer is not configured.')
  }
  return {baseUrl: baseUrl.replace(/\/$/, ''), internalToken}
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'},
  })
}

/**
 * Serve one viewer API request for an account. `repos` lists the account's
 * linked repositories (id as the key, project name as the label); every other
 * route is forwarded to px-view only when `repo` is one of those repositories.
 */
export async function proxyToViewer(input: {
  route: string
  search: URLSearchParams
  projects: Project[]
  config: ViewerConfig
}): Promise<Response> {
  const {route, search, projects, config} = input
  if (route === 'info') return json({mode: 'cloud'})
  if (route === 'repos') {
    return json({repos: projects.map((project) => ({name: project.loreRepositoryId, label: project.name}))})
  }
  if (!PROXIED_ROUTES.has(route)) return json({error: 'Not found.', code: 'NOT_FOUND'}, 404)

  const repo = search.get('repo')
  if (!repo || !projects.some((project) => project.loreRepositoryId === repo)) {
    return json({error: 'That repository is not linked to this account.', code: 'NOT_FOUND'}, 404)
  }

  const forwarded = new URLSearchParams()
  for (const key of FORWARDED_QUERY) {
    const value = search.get(key)
    if (value !== null) forwarded.set(key, value)
  }
  let upstream: Response
  try {
    upstream = await (config.fetchImpl ?? fetch)(`${config.baseUrl}/api/v1/${route}?${forwarded}`, {
      headers: {Authorization: `Bearer ${config.internalToken}`},
      cache: 'no-store',
      signal: AbortSignal.timeout(VIEWER_TIMEOUT_MS),
    })
  } catch (error) {
    console.warn('[account:viewer] upstream request failed', {route, error: error instanceof Error ? error.name : 'unknown'})
    return json({error: 'The repository viewer is temporarily unavailable.', code: 'UNAVAILABLE'}, 503)
  }

  const headers = new Headers()
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) headers.set(name, value)
  }
  if (!headers.has('cache-control')) headers.set('Cache-Control', 'no-store')
  // A viewer-internal failure must not leak internals; map to a stable shape.
  if (upstream.status >= 500) {
    console.warn('[account:viewer] upstream error', {route, status: upstream.status})
    return json({error: 'The repository viewer could not complete that request.', code: 'UPSTREAM_ERROR'}, 502)
  }
  return new Response(upstream.body, {status: upstream.status, headers})
}
