import { cache } from 'react'
import { readChannelCatalog, type ChannelCatalogRow } from '@portalshq/channel-registry'
import { channels as mocks, type Channel } from '../components/channels/data'
import { centralDb } from './admin/db'
import { adminEnv } from './admin/env'
import { CHANNEL_SLUG, getChannelApps, getChannelPreview } from './channel-apps'

type CatalogRow = ChannelCatalogRow

let centralCache: { until: number; result: Promise<CatalogRow[]> } | undefined
const centralSlugCache = new Map<string, { until: number; result: Promise<CatalogRow[]> }>()
let lastProgramRows = new Map<string, CatalogRow>()

function readCentral(slug?: string): Promise<CatalogRow[]> {
  if (!adminEnv().centralDatabaseUrl) return Promise.resolve([])
  if (!slug && centralCache && centralCache.until > Date.now()) return centralCache.result
  const cachedSlug = slug ? centralSlugCache.get(slug) : undefined
  if (cachedSlug && cachedSlug.until > Date.now()) return cachedSlug.result
  const result = (async () => {
    try {
      const rows = await readChannelCatalog(
        (sql, values) => centralDb().query(sql, values) as Promise<{ rows: Record<string, unknown>[] }>,
        { stationId: slug ? null : process.env.CHANNELS_CATALOG_STATION_ID?.trim() || null, slug: slug ?? null },
      )
      for (const row of rows) lastProgramRows.set(row.slug, row)
      return rows
    } catch (error) {
      console.error('[channels] Central catalog unavailable', error)
      return []
    }
  })()
  if (!slug) centralCache = { until: Date.now() + 15_000, result }
  else {
    if (centralSlugCache.size >= 250) {
      const now = Date.now()
      for (const [key, value] of centralSlugCache) if (value.until <= now) centralSlugCache.delete(key)
      while (centralSlugCache.size >= 250) centralSlugCache.delete(centralSlugCache.keys().next().value!)
    }
    centralSlugCache.set(slug, { until: Date.now() + 15_000, result })
  }
  void result.catch(() => {
    if (slug && centralSlugCache.get(slug)?.result === result) centralSlugCache.delete(slug)
    else if (!slug && centralCache?.result === result) centralCache = undefined
  })
  return result
}

async function catalog(slug?: string): Promise<Channel[]> {
  const registry = await getChannelApps()
  const apps = slug ? [...registry.values()].filter(app => app.slug === slug) : [...registry.values()]
  const [rows, previews] = await Promise.all([
    readCentral(slug),
    Promise.all(apps.map(getChannelPreview)),
  ])
  const merged = new Map(mocks.map((channel) => [channel.slug, channel]))
  const centralRows = new Map(rows.map((row) => [row.slug, row]))
  for (const row of rows) {
    if (!CHANNEL_SLUG.test(row.slug)) continue
    const mock = merged.get(row.slug)
    merged.set(row.slug, {
      slug: row.slug,
      programId: row.programId,
      creatorId: row.tenantId ?? undefined,
      title: row.programName,
      heading: mock?.heading,
      by: row.creatorName ?? mock?.by ?? row.programName,
      description: row.programDescription ?? '',
      tagline: row.programTagline ?? undefined,
      metadataDescription: '',
      category: mock?.category ?? 'Live worlds',
      live: row.scheduledLive,
      viewers: '',
      source: row.nextStart ? 'Scheduled' : 'Channel',
      nextSession: row.nextStart?.toISOString(),
    })
  }
  const appChannels = apps.map((app, index): Channel => {
    const existing = merged.get(app.slug)
    const playback = previews[index]
    const central = centralRows.get(app.slug)
    const last = !central ? lastProgramRows.get(app.slug) : undefined
    const previous = last && (!playback?.program || playback.program.id === last.programId) ? last : undefined
    const appProgram = playback?.program && (!central || playback.program.id === central.programId) ? playback.program : undefined
    const assets = `/channel-apps/${app.slug}`
    merged.delete(app.slug)
    return {
      slug: app.slug,
      programId: app.programId ?? existing?.programId ?? appProgram?.id ?? previous?.programId,
      creatorId: existing?.creatorId ?? previous?.tenantId ?? undefined,
      title: existing?.title ?? app.name,
      heading: app.heading ?? existing?.heading,
      headingFontFallbackUrl: app.headingFontFallbackUrl,
      headingFontUrl: app.headingFont ? `${assets}/public/${app.headingFont}` : undefined,
      by: central?.creatorName ?? app.by ?? existing?.by ?? app.name,
      description: central?.programDescription ?? appProgram?.description ?? previous?.programDescription ?? existing?.description ?? '',
      tagline: central?.programTagline ?? appProgram?.tagline ?? previous?.programTagline ?? existing?.tagline,
      metadataDescription: existing?.metadataDescription ?? existing?.description ?? '',
      category: existing?.category ?? 'Live worlds',
      viewers: '',
      source: 'Live video',
      nextSession: playback?.nextSession ?? existing?.nextSession ?? previous?.nextStart?.toISOString(),
      live: playback?.live ?? false,
      stream: playback?.stream,
      previewVideo: playback?.previewVideo,
      app: {
        entry: `${assets}/watch.js`,
        theme: app.theme,
      },
      preview: {
        name: app.name,
        chatMessages: app.chatMessages,
        endpoint: `/api/channels/${app.slug}/preview`,
        backdropModule: app.backdrop ? `${assets}/backdrop.js` : undefined,
        poster: app.poster ? `${assets}/public/${app.poster}` : undefined,
      },
      previewStatus: playback ? (playback.live ? 'live' : 'off-air') : 'unavailable',
    }
  })
  return [...appChannels, ...merged.values()]
}

export const getChannelCatalog = cache(() => catalog())
export const getProgramRoom = cache(async (slug: string) =>
  (await catalog(slug)).find(channel => channel.slug === slug))

export function invalidateCatalog() {
  centralCache = undefined
  centralSlugCache.clear()
  lastProgramRows.clear()
}
