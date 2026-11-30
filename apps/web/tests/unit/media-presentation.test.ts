import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatMediaDateLine,
  isHeroEligibleStill,
  selectHeroStill,
} from "../../src/domain/media-presentation";
import type { MediaAssetRecord } from "../../src/domain/types";

function still(overrides: Partial<MediaAssetRecord>): MediaAssetRecord {
  return {
    media_id: "med_test",
    system_id: "sys_test",
    variant_id: null,
    media_type: "image",
    evidence_role: "flight_test",
    title: "Test still",
    publisher: "Test Publisher",
    canonical_url: "https://example.org/record",
    embed_url: null,
    thumbnail_url: "https://upload.wikimedia.org/test.jpg",
    publication_date: "2024-01-01",
    event_date: "2024-01-01",
    video_duration_seconds: null,
    start_seconds: null,
    end_seconds: null,
    caption: "Caption",
    what_it_shows: "Shows a launch",
    what_it_does_not_prove: "Does not prove performance",
    rights_status: "public_domain",
    attribution: "Test attribution",
    source_id: "src_test",
    availability_status: "available",
    review_status: "approved",
    last_checked_at: "2026-11-30",
    ...overrides,
  };
}

describe("selectHeroStill (non-fabricating hero image selection)", () => {
  it("returns null when no canonical still qualifies", () => {
    expect(selectHeroStill([])).toBeNull();
    expect(selectHeroStill([still({ media_type: "video" })])).toBeNull();
    expect(selectHeroStill([still({ availability_status: "link_only" })])).toBeNull();
    expect(selectHeroStill([still({ availability_status: "unavailable" })])).toBeNull();
    expect(selectHeroStill([still({ review_status: "pending" })])).toBeNull();
    expect(selectHeroStill([still({ thumbnail_url: null })])).toBeNull();
    expect(selectHeroStill([still({ thumbnail_url: "javascript:alert(1)" })])).toBeNull();
  });

  it("never promotes contract-ceremony ('other') or combat-claim media to a hero", () => {
    expect(isHeroEligibleStill(still({ evidence_role: "other" }))).toBe(false);
    expect(isHeroEligibleStill(still({ evidence_role: "combat_claim" }))).toBe(false);
  });

  it("requires rights, attribution and evidentiary boundaries", () => {
    expect(isHeroEligibleStill(still({ rights_status: "" }))).toBe(false);
    expect(isHeroEligibleStill(still({ attribution: " " }))).toBe(false);
    expect(isHeroEligibleStill(still({ what_it_does_not_prove: "" }))).toBe(false);
  });

  it("prefers launch/test evidence over reference illustrations, then recency, deterministically", () => {
    const illustration = still({ media_id: "med_a", evidence_role: "illustration", event_date: "2026-01-01" });
    const olderFlight = still({ media_id: "med_b", evidence_role: "flight_test", event_date: "2017-12-05" });
    const newerFlight = still({ media_id: "med_c", evidence_role: "flight_test", event_date: "2025-07-16" });
    const launch = still({ media_id: "med_d", evidence_role: "launch_test", event_date: "2010-01-01" });

    expect(selectHeroStill([illustration, olderFlight, newerFlight])?.media_id).toBe("med_c");
    expect(selectHeroStill([illustration, olderFlight, newerFlight, launch])?.media_id).toBe("med_d");
    expect(selectHeroStill([illustration])?.media_id).toBe("med_a");
  });

  it("keeps depicted-event date and publication date distinct", () => {
    expect(formatMediaDateLine({ event_date: "2025-07-16", publication_date: "2025-07-17" })).toBe(
      "Event 2025-07-16 · Published 2025-07-17"
    );
    expect(formatMediaDateLine({ event_date: null, publication_date: null })).toBe(
      "Date not publicly verified"
    );
  });
});

describe("Canonical media seed enum guard (regression for 'active' availability defect)", () => {
  const seedPath = path.resolve(__dirname, "../../../../data/seed/media.jsonl");
  const rows = fs
    .readFileSync(seedPath, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as MediaAssetRecord);

  it("uses only canonical availability_status values", () => {
    const allowed = new Set(["available", "unavailable", "link_only"]);
    const offenders = rows.filter((r) => !allowed.has(r.availability_status)).map((r) => r.media_id);
    expect(offenders).toEqual([]);
  });

  it("gives at least 18 of 25 verified systems a hero-eligible still (others render an honest empty state)", () => {
    const systemsWithHero = new Set(rows.filter(isHeroEligibleStill).map((r) => r.system_id));
    expect(systemsWithHero.size).toBeGreaterThanOrEqual(18);
  });
});
