import {createHash, randomUUID} from 'node:crypto'
import {createSegmentHttpTransport, SegmentDeliveryError} from '@portalshq/analytics/adapters/segment'
import {leadPool} from '@/lib/leads/store'

export async function deliverBuilderAnalytics() {
  const writeKey = process.env.SEGMENT_SERVER_WRITE_KEY?.trim()
  if (!writeKey) return
  const transport = createSegmentHttpTransport({writeKey, timeoutMs: 2_000})
  const db = leadPool()
  const claim = randomUUID()
  const {rows} = await db.query<{id: string; event: string; created_at: Date; actor_user_id: string; attempts: number}>(
    `WITH due AS (
       SELECT event_id FROM builder_analytics_outbox
       WHERE finished_at IS NULL AND available_at<=now()
       ORDER BY available_at,event_id FOR UPDATE SKIP LOCKED LIMIT 10
     )
     UPDATE builder_analytics_outbox o SET claim_id=$1,available_at=now()+interval '1 minute',attempts=attempts+1
     FROM due,builder_events e WHERE o.event_id=due.event_id AND e.id=o.event_id
     RETURNING e.id,e.event,e.created_at,o.actor_user_id,o.attempts`, [claim],
  )
  for (const row of rows) {
    const {rowCount} = await db.query(
      'SELECT 1 FROM user_preferences WHERE analytics_consent AND user_id=$1', [row.actor_user_id],
    )
    let outcome: 'delivered' | 'suppressed' | 'dead' | null = rowCount ? 'delivered' : 'suppressed'
    if (rowCount) {
      try {
        await transport.track({
          messageId: `portals:builder:${row.id}`, event: row.event, timestamp: row.created_at.toISOString(),
          userId: createHash('sha256').update(`portals:account-user:${row.actor_user_id}`).digest('hex'),
          properties: {surface: 'account_dashboard'},
        })
      } catch (error) {
        outcome = row.attempts >= 8 || (error instanceof SegmentDeliveryError && !error.options.retryable) ? 'dead' : null
        console.warn('[analytics] builder delivery failed', {eventId: row.id, attempts: row.attempts, outcome})
      }
    }
    await db.query(
      `UPDATE builder_analytics_outbox SET outcome=$3,finished_at=CASE WHEN $3::text IS NULL THEN NULL ELSE now() END,
       claim_id=NULL,available_at=now()+make_interval(mins=>$4)
       WHERE event_id=$1 AND claim_id=$2`, [row.id, claim, outcome, Math.min(60, 2 ** row.attempts)],
    )
  }
}
