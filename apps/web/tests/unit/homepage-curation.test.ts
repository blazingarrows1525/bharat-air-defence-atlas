import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  selectDecadeHighlights,
  selectEraExhibits,
  selectFeaturedDocumentaryClips,
  selectIndiaDevelopmentPathways,
} from "../../src/domain/homepage-curation";
import type {
  AtomicClaimRecord,
  MediaAssetRecord,
  OrganisationRelationshipRecord,
  SamSystemRecord,
  TimelineEventRecord,
} from "../../src/domain/types";

const seed = (f: string) => path.resolve(__dirname, "../../../../data/seed", f);
const jsonl = <T>(f: string): T[] =>
  fs.readFileSync(seed(f), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as T);

const events = jsonl<TimelineEventRecord>("timeline_events.jsonl");
const media = jsonl<MediaAssetRecord>("media.jsonl");
const claims = jsonl<AtomicClaimRecord>("claims.jsonl");
const orgRels = jsonl<OrganisationRelationshipRecord>("organisation_relationships.jsonl");
const systems = (JSON.parse(fs.readFileSync(seed("systems.json"), "utf8")) as { systems: SamSystemRecord[] }).systems;

function ev(partial: Partial<TimelineEventRecord>): TimelineEventRecord {
  return {
    event_id: "evt_x",
    system_id: "sys_x",
    variant_id: null,
    service_id: null,
    event_type: "test",
    event_date: "2000-01-01",
    date_precision: "day",
    title: "t",
    summary: "s",
    evidence_status: "reported",
    claim_ids: [],
    ...partial,
  };
}

describe("selectDecadeHighlights", () => {
  it("returns one highlight per decade, in chronological order, preferring stronger evidence", () => {
    const out = selectDecadeHighlights([
      ev({ event_id: "a", event_date: "1965-01-01", evidence_status: "reported" }),
      ev({ event_id: "b", event_date: "1968-01-01", evidence_status: "officially_documented" }),
      ev({ event_id: "c", event_date: "1971", evidence_status: "corroborated" }),
    ]);
    expect(out.map((d) => [d.decade, d.highlight.event_id, d.eventCount])).toEqual([
      [1960, "b", 2],
      [1970, "c", 1],
    ]);
  });

  it("never highlights a superseded event", () => {
    const out = selectDecadeHighlights([ev({ event_id: "old", event_date: "1980", evidence_status: "superseded" })]);
    expect(out).toEqual([]);
  });

  it("covers every decade present in the canonical timeline", () => {
    const decades = new Set(events.map((e) => Math.floor(+e.event_date.slice(0, 4) / 10) * 10));
    expect(selectDecadeHighlights(events).map((d) => d.decade)).toEqual([...decades].sort((a, b) => a - b));
  });
});

describe("selectEraExhibits", () => {
  it("returns historically ordered systems that each have a hero-eligible still, excluding the hero system", () => {
    const india = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus");
    const out = selectEraExhibits(india, media, events, { limit: 4, excludeSystemIds: ["sys_kusha"] });
    expect(out.length).toBe(4);
    expect(out.map((x) => x.system.system_id)).not.toContain("sys_kusha");
    const years = out.map((x) => x.firstYear);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    for (const x of out) expect(x.still.system_id).toBe(x.system.system_id);
    expect(new Set(out.map((x) => x.still.media_id)).size).toBe(out.length);
  });

  it("returns an empty list rather than inventing exhibits when no system has a still", () => {
    expect(selectEraExhibits(systems, [], events)).toEqual([]);
  });
});

describe("selectIndiaDevelopmentPathways & selectFeaturedDocumentaryClips", () => {
  it("partitions every India-focus system into 4 canonical pathways with zero comparators", () => {
    const pathways = selectIndiaDevelopmentPathways(systems, orgRels, claims);
    expect(pathways.map((p) => p.key)).toEqual([
      "imported",
      "licensed_upgraded",
      "co_developed",
      "indigenous",
    ]);
    const indiaCount = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus").length;
    const assigned = pathways.flatMap((p) => p.systems);
    expect(assigned).toHaveLength(indiaCount);
    expect(new Set(assigned.map((s) => s.system_id)).size).toBe(indiaCount);
    for (const p of pathways) {
      expect(p.systems.length).toBeGreaterThan(0);
    }
  });

  it("picks diverse video records prioritising natural audio recordings", () => {
    const clips = selectFeaturedDocumentaryClips(media, systems, [], 4);
    expect(clips.length).toBe(4);
    expect(new Set(clips.map((c) => c.system.system_id)).size).toBe(4);
  });
});
