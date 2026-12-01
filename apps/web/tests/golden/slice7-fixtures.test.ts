import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AtlasService } from "../../src/application/atlas-service";
import { getPinsForSilhouette } from "../../src/components/System2DSchematic";
import type { MediaAssetRecord } from "../../src/domain/types";
import { SqliteAtlasRepository } from "../../src/infrastructure/sqlite/atlas-repository";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

describe("Slice 7 Golden Fixtures — Media Archive, MANPADS Schematic & Compare Workspace", () => {
  it("Fixture 1: MANPADS 2D schematic pins lie cleanly inside shoulder-tube viewBox geometry", () => {
    const pins = getPinsForSilhouette("manpads_tube");
    expect(pins).toHaveLength(4);
    for (const pin of pins) {
      expect(pin.cx).toBeGreaterThanOrEqual(110);
      expect(pin.cx).toBeLessThanOrEqual(695);
      expect(pin.cy).toBeGreaterThanOrEqual(80);
      expect(pin.cy).toBeLessThanOrEqual(190);
    }
  });

  it("Fixture 2: Curated documentary media archive enforces rights metadata, CSP host allowlist & non-inflation", () => {
    const mediaPath = path.join(repoRoot, "data", "seed", "media.jsonl");
    const rows = fs
      .readFileSync(mediaPath, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as MediaAssetRecord);

    expect(rows.length).toBeGreaterThanOrEqual(19);
    const allowedThumbHosts = ["i.ytimg.com", "static.pib.gov.in", "upload.wikimedia.org"];

    for (const row of rows) {
      expect(row.what_it_shows.length).toBeGreaterThan(10);
      expect(row.what_it_does_not_prove.length).toBeGreaterThan(10);
      // Slice F9: a canonical rights class plus the exact licence text.
      expect(["godl_india", "goi_press_release", "public_domain", "cc0", "cc_by", "cc_by_sa", "youtube_embed"]).toContain(
        row.rights_status,
      );
      expect(row.licence_label.length).toBeGreaterThan(3);
      expect(row.attribution.length).toBeGreaterThan(5);
      if (row.embed_url) {
        expect(row.embed_url.startsWith("https://www.youtube-nocookie.com/embed/")).toBe(true);
      }
      if (row.thumbnail_url) {
        const host = new URL(row.thumbnail_url).hostname;
        expect(allowedThumbHosts).toContain(host);
      }
    }

    const linkOnly = rows.filter((r) => r.availability_status === "link_only");
    expect(linkOnly.some((r) => r.media_id === "med_akash_ng_pib_2024_photo")).toBe(true);
    expect(linkOnly.some((r) => r.media_id === "med_vlsrsam_pib_2021_photo")).toBe(true);
  });

  it("Fixture 3: Side-by-side compare workspace deduplicates slugs, caps at 4, and preserves variant isolation", () => {
    const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const service = new AtlasService(repo);

    const cmp = service.getCompareWorkspace([
      "akash",
      "akash",
      "barak-8",
      "strela-igla-manpads",
      "project-kusha",
      "qrsam",
    ]);
    expect(cmp.selectedSlugs).toEqual(["akash", "barak-8", "strela-igla-manpads", "project-kusha"]);
    expect(cmp.entries).toHaveLength(4);
    expect(cmp.editorialNotice).toContain("Not publicly verified");

    const barakEntry = cmp.entries.find((e) => e.system.slug === "barak-8");
    expect(barakEntry?.variants.find((v) => v.variant_id === "var_barak8_mrsam")?.specs.range_km_max?.value).toBe(70);
    expect(barakEntry?.variants.find((v) => v.variant_id === "var_barak8_lrsam")?.specs.range_km_max?.value).toBeNull();
  });
});
