import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const seed = path.resolve(__dirname, "../../../../data/seed");
const media = new Map(
  fs
    .readFileSync(path.join(seed, "media.jsonl"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const m = JSON.parse(l);
      return [m.media_id as string, m];
    }),
);

/** Data release v1.7.0 (P2-9): three GODL-India photographs, each with its stated limits. */
describe("Data release v1.7.0", () => {
  it.each([
    ["med_mrsam_army_apr2025_launch", "sys_barak_8"],
    ["med_mrsam_army_apr2025_climb", "sys_barak_8"],
    ["med_qrsam_iadws_aug2025_photo", "sys_qrsam"],
  ])("%s is an approved GODL-India Commons photograph of %s", (id, system) => {
    const m = media.get(id)!;
    expect(m.system_id).toBe(system);
    expect(m.rights_status).toBe("godl_india");
    expect(m.review_status).toBe("approved");
    expect(m.canonical_url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(m.thumbnail_url).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
    expect(m.what_it_does_not_prove).toMatch(/does not establish/);
  });

  it("v1.7.0 has a frozen manifest dated with its cut-off", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(seed, "release_manifests", "rel_2026_12_v15_p29.json"), "utf8"));
    expect(manifest.version).toBe("1.7.0");
    expect(manifest.frozen_at).toBe("2026-12-09");
    expect(manifest.files).toHaveLength(36);
  });
});
