import {randomUUID} from 'node:crypto'
import type {PoolClient} from 'pg'
import {leadPool} from '@/lib/leads/store'
import {costs, programSchema, type Draft, type Program} from './spec'

export class BuilderError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}

export type Owner = {key: string; anonymous: boolean; actorUserId?: string}
export type Asset = {id: string; mime: string}

async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await leadPool().connect()
  try {
    await client.query('BEGIN')
    const result = await run(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

async function lock(client: PoolClient, owner: Owner) {
  const amount = owner.anonymous ? costs.sandbox : costs.starter
  const inserted = await client.query(
    'INSERT INTO builder_workspaces(owner_key,credits) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING owner_key',
    [owner.key, amount],
  )
  if (inserted.rowCount) await client.query(
    `INSERT INTO builder_credit_ledger(id,owner_key,delta,reason) VALUES ($1,$2,$3,'starter_grant')`,
    [`starter:${owner.key}`, owner.key, amount],
  )
  const {rows: [workspace]} = await client.query<{credits: number; claimed_at: Date | null}>(
    'SELECT credits,claimed_at FROM builder_workspaces WHERE owner_key=$1 FOR UPDATE', [owner.key],
  )
  if (workspace.claimed_at) throw new BuilderError(401, 'auth_required', 'This sandbox was already claimed. Please sign in.')
  return workspace.credits
}

async function adjust(client: PoolClient, owner: Owner, delta: number, reason: string, id: string) {
  const credits = await lock(client, owner)
  const inserted = await client.query(
    'INSERT INTO builder_credit_ledger(id,owner_key,delta,reason) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id',
    [id, owner.key, delta, reason],
  )
  if (!inserted.rowCount) return {credits, applied: false}
  if (credits + delta < 0) throw new BuilderError(
    owner.anonymous ? 401 : 402, owner.anonymous ? 'auth_required' : 'insufficient_credits',
    owner.anonymous ? 'Sign in to continue building.' : 'You need more credits for this action.',
  )
  await client.query('UPDATE builder_workspaces SET credits=credits+$2 WHERE owner_key=$1', [owner.key, delta])
  return {credits: credits + delta, applied: true}
}

export function meter(owner: Owner, delta: number, reason: string, id: string) {
  return transaction(async client => (await adjust(client, owner, delta, reason, id)).credits)
}

export function reserveBuild(owner: Owner, id: string, dailyLimit: number, programId?: string, assetIds: string[] = []) {
  return transaction(async client => {
    await lock(client, owner)
    const lease = await client.query(
      `UPDATE builder_workspaces SET active_run=$2,run_expires_at=now()+interval '5 minutes'
       WHERE owner_key=$1 AND (active_run IS NULL OR run_expires_at<=now())`, [owner.key, id],
    )
    if (!lease.rowCount) throw new BuilderError(409, 'build_in_progress', 'A build is already running in this workspace.')
    const previous = await buildContext(client, owner, programId, assetIds)
    const {credits, applied} = await adjust(client, owner, owner.anonymous ? -1 : -costs.build, 'agent_turn', id)
    if (!applied) throw new BuilderError(409, 'duplicate_build', 'This build has already been submitted.')
    const result = await client.query(
      `INSERT INTO builder_usage_days(day,builds) VALUES ((now() AT TIME ZONE 'UTC')::date,1)
       ON CONFLICT(day) DO UPDATE SET builds=builder_usage_days.builds+1
       WHERE builder_usage_days.builds<$1 RETURNING builds`, [dailyLimit],
    )
    if (!result.rowCount) throw new BuilderError(503, 'daily_capacity', 'The studio has reached its daily capacity. Please try again tomorrow.')
    await record(client, owner, 'channel_program_build_started')
    return {credits, previous}
  })
}

async function finishRun(client: PoolClient, owner: Owner, id: string) {
  const result = await client.query(
    `UPDATE builder_workspaces SET active_run=NULL,run_expires_at=NULL
     WHERE owner_key=$1 AND active_run=$2`, [owner.key, id],
  )
  return !!result.rowCount
}

export function failBuild(owner: Owner, id: string) {
  return transaction(async client => {
    if (!await finishRun(client, owner, id)) return
    if (!owner.anonymous) await adjust(client, owner, costs.build, 'refund', `refund:${id}`)
    await record(client, owner, 'channel_program_build_failed')
  })
}

async function record(client: PoolClient, owner: Owner, event: string) {
  const id = randomUUID()
  await client.query('INSERT INTO builder_events(id,event,owner_key) VALUES ($1,$2,$3)', [id, event, owner.key])
  if (owner.actorUserId) {
    await client.query(
      `INSERT INTO builder_analytics_outbox(event_id,actor_user_id)
       SELECT $1,user_id FROM user_preferences WHERE user_id=$2 AND analytics_consent`,
      [id, owner.actorUserId],
    )
  }
}
export function builderEvent(owner: Owner, event: string) {
  return transaction(client => record(client, owner, event))
}

export function creditPurchase(owner: Owner, amount: number, sessionId: string) {
  return transaction(async client => {
    const {applied} = await adjust(client, owner, amount, 'purchase', `checkout:${sessionId}`)
    if (applied) await record(client, owner, 'channel_credits_purchased')
  })
}

function draft(row: {document: unknown; version: number; published_version: number | null}): Draft {
  return {...programSchema.parse(row.document), version: row.version, publishedVersion: row.published_version}
}

export async function workspace(owner: Owner) {
  return transaction(async client => {
    const credits = await lock(client, owner)
    const {rows} = await client.query(
      `SELECT document,version,published_version FROM builder_programs
       WHERE owner_key=$1 AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 100`, [owner.key],
    )
    const assets = await client.query<Asset>(
      'SELECT id,mime FROM builder_assets WHERE owner_key=$1 ORDER BY created_at DESC LIMIT 100', [owner.key],
    )
    return {credits, programs: rows.map(draft), assets: assets.rows}
  })
}

async function buildContext(client: PoolClient, owner: Owner, programId: string | undefined, assetIds: string[]) {
  const existing = programId && await client.query(
      'SELECT document,version,published_version FROM builder_programs WHERE owner_key=$1 AND id=$2 AND archived_at IS NULL',
      [owner.key, programId],
    )
  const selected = assetIds.length > 0 && await client.query<{id: string}>(
      'SELECT id FROM builder_assets WHERE owner_key=$1 AND id=ANY($2::uuid[])', [owner.key, assetIds],
    )
  const row = existing ? existing.rows[0] : undefined
  if (programId && !row) throw new BuilderError(404, 'not_found', 'Program not found.')
  if (selected && selected.rowCount !== new Set(assetIds).size) {
    throw new BuilderError(422, 'invalid_asset', 'One of your assets is unavailable.')
  }
  return row && draft(row)
}

export async function saveProgram(owner: Owner, program: Program, expectedVersion: number, runId?: string) {
  return transaction(async client => {
    await lock(client, owner)
    if (runId && !await finishRun(client, owner, runId)) {
      throw new BuilderError(409, 'expired_build', 'This build is no longer active.')
    }
    const assetIds = [...new Set(program.spec.beats.flatMap(beat => beat.assetId ? [beat.assetId] : []))]
    if (assetIds.length !== 0) {
      const result = await client.query('SELECT id FROM builder_assets WHERE owner_key=$1 AND id=ANY($2::uuid[])', [owner.key, assetIds])
      if (result.rowCount !== assetIds.length) throw new BuilderError(422, 'invalid_asset', 'The program references an unavailable asset.')
    }
    const version = expectedVersion + 1
    const saved = expectedVersion === 0
      ? await client.query(
        'INSERT INTO builder_programs(id,owner_key,version,document) VALUES ($1,$2,$3,$4) RETURNING id',
        [program.id, owner.key, version, program],
      )
      : await client.query(
        `UPDATE builder_programs SET version=$3,document=$4,updated_at=now()
         WHERE id=$1 AND owner_key=$2 AND version=$5 AND archived_at IS NULL RETURNING id`,
        [program.id, owner.key, version, program, expectedVersion],
      )
    if (!saved.rowCount) throw new BuilderError(409, 'version_conflict', 'This draft changed. Reopen it before iterating.')
    await client.query('INSERT INTO builder_program_versions(program_id,version,document) VALUES ($1,$2,$3)', [program.id, version, program])
    await record(client, owner, 'channel_program_build_completed')
  })
}

export async function saveAsset(owner: Owner, mime: string, bytes: Uint8Array): Promise<Asset> {
  const id = randomUUID()
  return transaction(async client => {
    await lock(client, owner)
    const {rows: [usage]} = await client.query<{count: number}>(
      'SELECT count(*)::int AS count FROM builder_assets WHERE owner_key=$1', [owner.key],
    )
    if (usage.count >= (owner.anonymous ? 4 : 100)) throw new BuilderError(413, 'asset_limit', 'Your asset library is full.')
    await client.query('INSERT INTO builder_assets(id,owner_key,mime,bytes) VALUES ($1,$2,$3,$4)', [id, owner.key, mime, Buffer.from(bytes)])
    return {id, mime}
  })
}

export async function readAsset(id: string, owner?: Owner) {
  const {rows: [asset]} = await leadPool().query<{mime: string; bytes: Buffer}>(
    `SELECT a.mime,a.bytes FROM builder_assets a WHERE a.id=$1 AND (a.owner_key=$2 OR EXISTS (
      SELECT 1 FROM builder_programs p CROSS JOIN LATERAL jsonb_array_elements(p.published_document->'spec'->'beats') AS beat
      WHERE p.owner_key=a.owner_key AND p.archived_at IS NULL AND beat->>'assetId'=a.id::text))`,
    [id, owner?.key ?? null],
  )
  return asset
}

export async function claimWorkspace(anonymous: Owner, account: Owner, preferredId?: string) {
  return transaction(async client => {
    const {rows: [workspace]} = await client.query<{building: boolean}>(
      `SELECT COALESCE(run_expires_at>now(),false) AS building FROM builder_workspaces
       WHERE owner_key=$1 AND claimed_at IS NULL FOR UPDATE`, [anonymous.key],
    )
    if (workspace?.building) throw new BuilderError(409, 'build_in_progress', 'Wait for the sandbox build to finish, then claim it again.')
    const result = await client.query(
      'UPDATE builder_workspaces SET claimed_at=now() WHERE owner_key=$1 AND claimed_at IS NULL RETURNING owner_key', [anonymous.key],
    )
    if (!result.rowCount) return
    await lock(client, account)
    await client.query('UPDATE builder_assets SET owner_key=$2 WHERE owner_key=$1', [anonymous.key, account.key])
    const {rows} = await client.query<{id: string; updated_at: Date}>(
      'UPDATE builder_programs SET owner_key=$2 WHERE owner_key=$1 AND archived_at IS NULL RETURNING id,updated_at',
      [anonymous.key, account.key],
    )
    const latest = rows.find(row => row.id === preferredId) ?? rows.sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())[0]
    if (latest) await record(client, account, 'channel_anonymous_build_claimed')
    return latest?.id
  })
}

export async function publicationHistory(owner: Owner, programId: string) {
  if (owner.anonymous) throw new BuilderError(401, 'auth_required', 'Sign in to view publication history.')
  const {rows} = await leadPool().query<{version: number; publishedAt: Date}>(
    `SELECT h.version,h.published_at AS "publishedAt"
     FROM builder_publication_history h JOIN builder_programs p ON p.id=h.program_id
     WHERE h.program_id=$1 AND p.owner_key=$2 AND h.owner_key=$2
     ORDER BY h.version DESC LIMIT 100`, [programId, owner.key],
  )
  return rows
}

export async function requestChannelsRelease(owner: Owner, id: string, version: number) {
  const {actorUserId} = owner
  if (owner.anonymous || !actorUserId) throw new BuilderError(401, 'auth_required', 'Sign in to publish this program.')
  if (process.env.BUILDER_CHANNELS_RELEASES_ENABLED !== 'true' || !channelsOrigin()) {
    throw new BuilderError(503, 'releases_unavailable', 'Channels publishing is not available in this environment.')
  }
  return transaction(async client => {
    const {rows: [program]} = await client.query<{version: number}>(
      `SELECT version FROM builder_programs WHERE id=$1 AND owner_key=$2 AND archived_at IS NULL FOR UPDATE`,
      [id, owner.key],
    )
    if (!program) throw new BuilderError(404, 'not_found', 'Program not found.')
    if (program.version !== version) throw new BuilderError(409, 'version_conflict', 'Review the latest draft before requesting a release.')
    await client.query(
      `INSERT INTO builder_release_requests(program_id,version,owner_key,actor_user_id)
       VALUES ($1,$2,$3,$4) ON CONFLICT (program_id,version) DO NOTHING`,
      [id, version, owner.key, actorUserId],
    )
    return channelsReleaseStatus(owner, id, client)
  })
}

function channelsOrigin() {
  const configured = process.env.BUILDER_CHANNELS_ORIGIN
  if (!configured) return
  const base = new URL(configured)
  if (base.protocol !== 'https:' || base.href !== `${base.origin}/`) throw new Error('Invalid Channels origin')
  return base
}

export async function channelsReleaseStatus(owner: Owner, id: string, db = leadPool() as Pick<PoolClient, 'query'>) {
  if (owner.anonymous) throw new BuilderError(401, 'auth_required', 'Sign in to view this release.')
  const {rows} = await db.query<{version: number; state: string; published_slug: string | null}>(
    `SELECT r.version,r.state,(SELECT published.channels_slug FROM builder_release_requests published
       WHERE published.program_id=r.program_id AND published.owner_key=r.owner_key AND published.state='published'
       ORDER BY published.version DESC LIMIT 1) AS published_slug
     FROM builder_release_requests r JOIN builder_programs p ON p.id=r.program_id AND p.owner_key=r.owner_key
     WHERE r.program_id=$1 AND r.owner_key=$2 AND p.archived_at IS NULL
     ORDER BY r.version DESC LIMIT 1`, [id, owner.key],
  )
  const release = rows[0]
  if (!release) return null
  const origin = channelsOrigin()
  const slug = release.published_slug
  const url = origin && slug ? new URL(slug, origin).href : undefined
  return {version: release.version, state: release.state, url}
}

export async function changeProgram(owner: Owner, id: string, action: 'publish' | 'archive' | 'restore', expectedVersion?: number, actorUserId?: string) {
  if (owner.anonymous) throw new BuilderError(401, 'auth_required', 'Sign in to claim your program.')
  return transaction(async client => {
    await lock(client, owner)
    const {rows: [program]} = await client.query<{version: number; published_version: number | null; archived: boolean}>(
      `SELECT version,published_version,archived_at IS NOT NULL AS archived
       FROM builder_programs WHERE id=$1 AND owner_key=$2 FOR UPDATE`, [id, owner.key],
    )
    if (!program || (program.archived && action === 'publish')) throw new BuilderError(404, 'not_found', 'Program not found.')
    if (action === 'publish') {
      if (expectedVersion !== program.version) throw new BuilderError(409, 'version_conflict', 'Review the latest draft before publishing.')
      if (program.published_version === program.version) return
      if (!actorUserId) throw new BuilderError(401, 'auth_required', 'Sign in to publish this program.')
      await client.query(
        `INSERT INTO builder_publication_history(program_id,version,owner_key,actor_user_id)
         VALUES ($1,$2,$3,$4)`, [id, program.version, owner.key, actorUserId],
      )
      await client.query('UPDATE builder_programs SET published_document=document,published_version=version WHERE id=$1', [id])
      await record(client, owner, 'channel_program_published')
    } else {
      await client.query(
        'UPDATE builder_programs SET archived_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1',
        [id, action === 'archive'],
      )
    }
  })
}

export async function publicProgram(id: string) {
  const {rows: [row]} = await leadPool().query(
    `SELECT p.published_document, COALESCE((
       SELECT jsonb_object_agg(a.id, a.mime) FROM builder_assets a
       JOIN LATERAL jsonb_array_elements(p.published_document->'spec'->'beats') AS beat
         ON beat->>'assetId'=a.id::text WHERE a.owner_key=p.owner_key
     ), '{}'::jsonb) AS asset_mime
     FROM builder_programs p WHERE p.id=$1 AND p.archived_at IS NULL AND p.published_document IS NOT NULL`, [id],
  )
  return row && {program: programSchema.parse(row.published_document), assetMime: row.asset_mime as Record<string, string>}
}
