/** Canonical readers for the central station→channel bindings shared by the
 *  Channels host. Keep `station_schedule_rules ∪ station_program_slots` joins
 *  here so callers never hand-roll the same CTEs. */

export type ChannelBindingsQuery = (
  sql: string,
  values: unknown[],
) => Promise<{ rows: Record<string, unknown>[] }>;

/** One row per station→channel→program binding, joined with program fields. */
export interface ChannelBindingRow {
  channelId: string;
  stationId: string | null;
  programId: string;
  programSlug: string | null;
  programName: string;
  description: string | null;
  tagline: string | null;
  tenantId: string | null;
  appOrigin: string | null;
  appConfig: Record<string, unknown> | null;
}

/**
 * Every binding between a channel and a program, with the program's public
 * fields. `active: true` restricts the slots leg to rows still scheduled or
 * live — rules are long-lived so they always count.
 */
export async function readChannelBindings(
  query: ChannelBindingsQuery,
  options: { active?: boolean } = {},
): Promise<ChannelBindingRow[]> {
  const slotFilter = options.active ? "WHERE status IN ('scheduled', 'live') AND ends_at > now()" : "";
  const { rows } = await query(
    `SELECT DISTINCT b.channel_id, b.station_id, b.program_id, p.slug AS program_slug,
            p.name AS program_name, p.description, p.tagline, p.tenant_id,
            p.app_origin, p.app_config
     FROM (
       SELECT channel_id, station_id, program_id FROM station_schedule_rules
       UNION
       SELECT channel_id, station_id, program_id FROM station_program_slots
       ${slotFilter}
     ) b
     JOIN programs p ON p.id = b.program_id
     ORDER BY b.channel_id, b.program_id, b.station_id NULLS LAST`,
    [],
  );
  return rows.map((row) => ({
    channelId: String(row.channel_id),
    stationId: row.station_id === null ? null : String(row.station_id),
    programId: String(row.program_id),
    programSlug: row.program_slug === null ? null : String(row.program_slug),
    programName: String(row.program_name),
    description: row.description === null ? null : String(row.description),
    tagline: row.tagline === null ? null : String(row.tagline),
    tenantId: row.tenant_id === null ? null : String(row.tenant_id),
    appOrigin: row.app_origin === null ? null : String(row.app_origin),
    appConfig:
      row.app_config && typeof row.app_config === "object"
        ? (row.app_config as Record<string, unknown>)
        : null,
  }));
}

/** Per-channel catalog row: the slug-facing view of programs plus live slot
 *  state. `slug` falls back to the bound channel id for slug-less programs. */
export interface ChannelCatalogRow {
  slug: string;
  tenantId: string | null;
  creatorName: string | null;
  programId: string;
  programName: string;
  programDescription: string | null;
  programTagline: string | null;
  stationName: string | null;
  scheduledLive: boolean;
  nextStart: Date | null;
}

/**
 * One row per public channel slug — programs bound to any station/channel
 * (active slots only), deduplicated by slug preferring live schedules.
 * `stationId` narrows to one station's channels; `slug` narrows to a single
 * channel read.
 */
export async function readChannelCatalog(
  query: ChannelBindingsQuery,
  options: { stationId?: string | null; slug?: string | null } = {},
): Promise<ChannelCatalogRow[]> {
  const { rows } = await query(
    `WITH bindings AS (
       SELECT channel_id, program_id, station_id FROM station_schedule_rules
       UNION
       SELECT channel_id, program_id, station_id FROM station_program_slots
       WHERE status IN ('scheduled', 'live') AND ends_at > now()
     ), slot_state AS (
       SELECT channel_id, program_id, station_id,
              bool_or(starts_at <= now()) AS scheduled_live,
              min(starts_at) FILTER (WHERE starts_at > now()) AS next_start
       FROM station_program_slots
       WHERE status IN ('scheduled', 'live') AND ends_at > now()
       GROUP BY channel_id, program_id, station_id
     )
     SELECT DISTINCT ON (coalesce(p.slug, b.channel_id))
       coalesce(p.slug, b.channel_id) AS slug, p.id AS program_id,
       p.tenant_id, t.name AS creator_name, p.name AS program_name,
       p.description AS program_description, p.tagline AS program_tagline, s.name AS station_name,
       coalesce(ss.scheduled_live, false) AS scheduled_live, ss.next_start
     FROM programs p
     LEFT JOIN tenants t ON t.id = p.tenant_id
     LEFT JOIN bindings b ON p.id = b.program_id
     LEFT JOIN stations s ON s.id = b.station_id
     LEFT JOIN slot_state ss ON ss.channel_id = b.channel_id AND ss.program_id = b.program_id
       AND ss.station_id IS NOT DISTINCT FROM b.station_id
     WHERE coalesce(p.slug, b.channel_id) IS NOT NULL
       AND ($2::text IS NULL OR coalesce(p.slug, b.channel_id) = $2)
       AND ($1::text IS NULL OR b.station_id = $1)
     ORDER BY coalesce(p.slug, b.channel_id),
              (p.slug IS NOT NULL) DESC, scheduled_live DESC, ss.next_start NULLS LAST,
              b.program_id, b.station_id NULLS LAST`,
    [options.stationId ?? null, options.slug ?? null],
  );
  return rows.map((row) => ({
    slug: String(row.slug),
    tenantId: row.tenant_id === null ? null : String(row.tenant_id),
    creatorName: row.creator_name === null ? null : String(row.creator_name),
    programId: String(row.program_id),
    programName: String(row.program_name),
    programDescription: row.program_description === null ? null : String(row.program_description),
    programTagline: row.program_tagline === null ? null : String(row.program_tagline),
    stationName: row.station_name === null ? null : String(row.station_name),
    scheduledLive: row.scheduled_live === true,
    nextStart: row.next_start instanceof Date ? row.next_start : null,
  }));
}
