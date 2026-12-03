import { describe, expect, it, vi } from "vitest";
import { readChannelBindings, readChannelCatalog } from "./channel-bindings.js";

const bindingRow = {
  channel_id: "bears",
  station_id: "wild",
  program_id: "bears-live",
  program_slug: "bears",
  program_name: "Bears Live",
  description: "A show",
  tagline: "Come along",
  tenant_id: "tenant-1",
  app_origin: "https://bears.test",
  app_config: { poster: "bears/poster.webp" },
};

describe("readChannelBindings", () => {
  it("unions rules and slots and maps binding + program fields", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [bindingRow] });
    await expect(readChannelBindings(query)).resolves.toEqual([{
      channelId: "bears",
      stationId: "wild",
      programId: "bears-live",
      programSlug: "bears",
      programName: "Bears Live",
      description: "A show",
      tagline: "Come along",
      tenantId: "tenant-1",
      appOrigin: "https://bears.test",
      appConfig: { poster: "bears/poster.webp" },
    }]);
    const [sql, values] = query.mock.calls[0];
    expect(sql).toContain("station_schedule_rules");
    expect(sql).toContain("station_program_slots");
    expect(sql).toContain("UNION");
    expect(sql).not.toContain("ends_at > now()");
    expect(values).toEqual([]);
  });

  it("filters expired slots only when active bindings are requested", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    await readChannelBindings(query, { active: true });
    expect(query.mock.calls[0][0]).toContain("status IN ('scheduled', 'live') AND ends_at > now()");
  });

  it("keeps nulls as null and empty app_config as null", async () => {
    const query = vi.fn().mockResolvedValue({
      rows: [{ ...bindingRow, station_id: null, program_slug: null, description: null, tagline: null, tenant_id: null, app_origin: null, app_config: null }],
    });
    await expect(readChannelBindings(query)).resolves.toEqual([{
      channelId: "bears",
      stationId: null,
      programId: "bears-live",
      programSlug: null,
      programName: "Bears Live",
      description: null,
      tagline: null,
      tenantId: null,
      appOrigin: null,
      appConfig: null,
    }]);
  });
});

describe("readChannelCatalog", () => {
  it("passes station and slug filters and maps the slug-facing view", async () => {
    const next = new Date("2027-01-03T20:00:00Z");
    const query = vi.fn().mockResolvedValue({
      rows: [{
        slug: "bears",
        program_id: "bears-live",
        tenant_id: "tenant-1",
        creator_name: "Wildlife",
        program_name: "Bears Live",
        program_description: "A show",
        program_tagline: "Come along",
        station_name: "Wild",
        scheduled_live: true,
        next_start: next,
      }],
    });
    await expect(readChannelCatalog(query, { stationId: "wild", slug: "bears" })).resolves.toEqual([{
      slug: "bears",
      tenantId: "tenant-1",
      creatorName: "Wildlife",
      programId: "bears-live",
      programName: "Bears Live",
      programDescription: "A show",
      programTagline: "Come along",
      stationName: "Wild",
      scheduledLive: true,
      nextStart: next,
    }]);
    const [sql, values] = query.mock.calls[0];
    expect(sql).toContain("DISTINCT ON");
    expect(values).toEqual(["wild", "bears"]);
  });

  it("defaults filters to null so every channel is returned", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    await readChannelCatalog(query);
    expect(query.mock.calls[0][1]).toEqual([null, null]);
  });
});
