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
    licence_label: "Public domain",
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
    expect(isHeroEligibleStill(still({ licence_label: " " }))).toBe(false);
    expect(isHeroEligibleStill(still({ rights_status: "youtube_embed" }))).toBe(false);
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

  it("leads with the system itself: command posts and radars rank below launchers and untagged stills", () => {
    const commandPost = still({ media_id: "med_cp", evidence_role: "historical", depicts: "command_post" });
    const radar = still({ media_id: "med_rd", evidence_role: "launch_test", depicts: "fire_control_radar" });
    const launcher = still({ media_id: "med_ln", evidence_role: "illustration", depicts: "launcher" });
    const untagged = still({ media_id: "med_un", evidence_role: "static_display" });

    expect(selectHeroStill([commandPost, radar, launcher])?.media_id).toBe("med_ln");
    expect(selectHeroStill([commandPost, untagged])?.media_id).toBe("med_un");
    // Still falls back to a command post or radar when nothing else qualifies.
    expect(selectHeroStill([commandPost, radar])?.media_id).toBe("med_rd");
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

  it("gives at least 20 of 25 verified systems a hero-eligible still (others render an honest empty state)", () => {
    const systemsWithHero = new Set(rows.filter(isHeroEligibleStill).map((r) => r.system_id));
    expect(systemsWithHero.size).toBeGreaterThanOrEqual(20);
  });

  it("uses only canonical depicts values, and only on stills with full provenance", () => {
    const allowed = new Set(["launcher", "command_post", "fire_control_radar", "launch_event", "missile"]);
    const tagged = rows.filter((r) => r.depicts !== undefined && r.depicts !== null);
    expect(tagged.filter((r) => !allowed.has(String(r.depicts))).map((r) => r.media_id)).toEqual([]);
    // Tagged stills must carry full provenance; tagged videos must be playable from an allowlisted source.
    expect(tagged.filter((r) => r.media_type !== "video" && !isHeroEligibleStill(r)).map((r) => r.media_id)).toEqual([]);
    expect(
      tagged
        .filter((r) => r.media_type === "video")
        .filter((r) => !(r.embed_url?.startsWith("https://www.youtube-nocookie.com/embed/") || r.video_file_url?.startsWith("https://upload.wikimedia.org/")))
        .map((r) => r.media_id)
    ).toEqual([]);
  });

  it("documents a publicly displayed command post or fire-control vehicle for several systems", () => {
    const systems = new Set(
      rows
        .filter((r) => r.depicts === "command_post" || r.depicts === "fire_control_radar")
        .map((r) => r.system_id)
    );
    expect(systems.size).toBeGreaterThanOrEqual(6);
  });
});

describe("Slice F9: canonical media rights (B-07)", () => {
  const seed = fs
    .readFileSync(path.join(__dirname, "..", "..", "..", "..", "data", "seed", "media.jsonl"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as MediaAssetRecord);
  const allowed = new Set(["godl_india", "goi_press_release", "public_domain", "cc0", "cc_by", "cc_by_sa", "youtube_embed"]);

  it("uses one canonical rights value per record, with the exact licence in licence_label", () => {
    for (const m of seed) {
      expect(allowed.has(m.rights_status), `${m.media_id}: ${m.rights_status}`).toBe(true);
      expect(m.licence_label.trim().length, m.media_id).toBeGreaterThan(3);
    }
  });

  it("never offers a YouTube-only clip as a rehostable file, and names CC versions exactly", () => {
    for (const m of seed) {
      if (m.rights_status === "youtube_embed") {
        expect(m.video_file_url ?? null, m.media_id).toBeNull();
        expect(m.embed_url, m.media_id).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\//);
      }
      if (m.rights_status === "cc_by" || m.rights_status === "cc_by_sa") {
        expect(m.licence_label, m.media_id).toMatch(/^CC BY(-SA)? \d/);
      }
    }
  });
});
