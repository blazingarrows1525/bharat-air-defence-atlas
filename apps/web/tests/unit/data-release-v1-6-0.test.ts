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

/** Data release v1.6.0: R-14, photographs say what they show. */
describe("Data release v1.6.0", () => {
  it.each(["med_hq9_missiles_2017", "med_hq9b_2025"])("%s is described as a launcher with canisters", (id) => {
    const m = media.get(id)!;
    expect(m.depicts).toBe("launcher");
    expect(m.title).toMatch(/Launcher Vehicle with Raised Canisters/);
    expect(m.what_it_shows).toMatch(/missiles themselves are not visible/);
  });

  it("v1.6.0 has a frozen manifest dated with its cut-off", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(seed, "release_manifests", "rel_2026_12_v14_s7.json"), "utf8"));
    expect(manifest.version).toBe("1.6.0");
    expect(manifest.frozen_at).toBe("2026-12-07");
    expect(manifest.files).toHaveLength(36);
  });
});
