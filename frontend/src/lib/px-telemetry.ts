import {leadPool} from '@/lib/leads/store'
import {createSegmentHttpTransport} from '@portalshq/analytics/adapters/segment'

export type PxTelemetryEvent = 'download' | 'install'

export type PxTelemetryProperties = {
  anonymousId: string
  downloadId?: string
  version?: string
  platform?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmContent?: string
}

const ANONYMOUS_ID_PATTERN = /^[0-9a-f]{32}$/

export function isAnonymousId(value: unknown): value is string {
  return typeof value === 'string' && ANONYMOUS_ID_PATTERN.test(value)
}

export async function recordUniquePxEvent(
  eventType: PxTelemetryEvent,
  properties: PxTelemetryProperties,
): Promise<boolean> {
  const result = await leadPool().query(
    `INSERT INTO px_telemetry_events (
       event_type, anonymous_id, download_id, version, platform,
       utm_source, utm_medium, utm_campaign, utm_content
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (event_type, anonymous_id) DO NOTHING
     RETURNING anonymous_id`,
    [
      eventType,
      properties.anonymousId,
      properties.downloadId || null,
      properties.version || null,
      properties.platform || null,
      properties.utmSource || null,
      properties.utmMedium || null,
      properties.utmCampaign || null,
      properties.utmContent || null,
    ],
  )
  return result.rowCount === 1
}

export async function sendPxTelemetry(
  eventType: PxTelemetryEvent,
  properties: PxTelemetryProperties,
): Promise<void> {
  const writeKey = process.env.SEGMENT_SERVER_WRITE_KEY?.trim()
  if (!writeKey) return

  const event = eventType === 'download' ? 'px_unique_download' : 'px_unique_install'
  try {
    await createSegmentHttpTransport({writeKey, timeoutMs: 2_000}).track({
      event, anonymousId: properties.anonymousId, timestamp: new Date().toISOString(),
      messageId: `portals:px:${eventType}:${properties.anonymousId}`,
      properties: {
        download_id: properties.downloadId, version: properties.version, platform: properties.platform,
        utm_source: properties.utmSource, utm_medium: properties.utmMedium,
        utm_campaign: properties.utmCampaign, utm_content: properties.utmContent,
      },
    })
  } catch (error) {
    console.warn('[analytics] PX delivery failed', {eventType, type: error instanceof Error ? error.name : typeof error})
  }
}
