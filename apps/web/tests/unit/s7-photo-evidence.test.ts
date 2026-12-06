import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(__dirname, "../../../..");
const seed = path.join(repoRoot, "data", "seed");

type Media = {
  media_id: string;
  system_id: string;
  media_type: string;
  review_status: string;
  rights_status: string;
  licence_label: string;
  attribution: string;
  source_id: string;
  canonical_url: string | null;
  thumbnail_url: string | null;
  what_it_does_not_prove: string;
};

const media: Media[] = fs
  .readFileSync(path.join(seed, "media.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));
const sourceIds = new Set(
  fs
    .readFileSync(path.join(seed, "sources.jsonl"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l).source_id as string),
);
const systems = (JSON.parse(fs.readFileSync(path.join(seed, "systems.json"), "utf8")) as {
  systems: { system_id: string }[];
}).systems;

/** Register rows: system_id,system,approved_photos,status,... (no quoted commas before the status column). */
const register = new Map(
  fs
    .readFileSync(path.join(repoRoot, "docs", "research", "PHOTO_EVIDENCE_REGISTER.csv"), "utf8")
    .split(/\r?\n/)
    .slice(1)
    .filter((l) => l.trim())
    .map((l) => {
      const [id, , count, status] = l.split(",");
      return [id, { count: Number(count), status }] as const;
    }),
);

const photos = media.filter((m) => m.media_type === "image" && m.review_status === "approved");

/** Slice S7: every system has three rights-cleared photographs or an explicit "none located" entry. */
describe("Slice S7: photographic evidence", () => {
  it.each(systems.map((s) => s.system_id))("%s has three photos or a recorded shortfall", (id) => {
    const n = photos.filter((m) => m.system_id === id).length;
    const row = register.get(id);
    expect(row, `${id} missing from PHOTO_EVIDENCE_REGISTER.csv`).toBeDefined();
    expect(row!.count).toBe(n);
    if (n < 3) expect(row!.status).toMatch(/none (further )?located/);
    else expect(row!.status).toBe("meets three");
  });

  it.each([
    "med_vshorads_maiden_2022_photo",
    "med_vshorads_exhibit_2025",
    "med_m1volna_sevastopol_side",
    "med_m1volna_strogiy_usn_1986",
    "med_s400_51p6_army2022",
    "med_strela10_spb_museum",
    "med_strela10_serbia_2011",
  ])("%s is cited, licensed and linked to Commons", (id) => {
    const m = photos.find((p) => p.media_id === id);
    expect(m, id).toBeDefined();
    expect(sourceIds.has(m!.source_id)).toBe(true);
    expect(m!.licence_label.length).toBeGreaterThan(0);
    expect(m!.attribution).toMatch(/Wikimedia Commons/);
    expect(m!.canonical_url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(m!.thumbnail_url).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
    expect(m!.what_it_does_not_prove.length).toBeGreaterThan(20);
  });

  it("adds no duplicate photograph URL", () => {
    const urls = photos.map((m) => m.canonical_url).filter(Boolean);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
