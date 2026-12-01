import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WIKIMEDIA_THUMB_STEPS, wikimediaResponsive } from "../../src/domain/wikimedia-images";
import type { MediaAssetRecord } from "../../src/domain/types";

const THUMB =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/VSHORADS_Test_firing.jpg/1280px-VSHORADS_Test_firing.jpg";

describe("Slice F9: Commons responsive images (B-06)", () => {
  it("offers only the standard Commons widths, up to the original's size", () => {
    const r = wikimediaResponsive(THUMB, 3297);
    expect(r.src).toBe(THUMB);
    expect(r.widths).toEqual([330, 500, 960, 1280, 1920]);
    expect(r.srcSet).toContain(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/VSHORADS_Test_firing.jpg/500px-VSHORADS_Test_firing.jpg 500w",
    );
    for (const w of r.widths) expect(WIKIMEDIA_THUMB_STEPS).toContain(w as (typeof WIKIMEDIA_THUMB_STEPS)[number]);
  });

  it("never asks for a thumbnail wider than the original file", () => {
    const r = wikimediaResponsive(THUMB, 1100);
    expect(r.widths).toEqual([330, 500, 960, 1280]);
    const original = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Small_photo.jpg";
    const small = wikimediaResponsive(original, 800);
    expect(small.widths).toEqual([330, 500, 800]);
    expect(small.srcSet?.endsWith(`${original} 800w`)).toBe(true);
  });

  it("keeps video poster frames on their own suffix", () => {
    const poster = "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/VSHORADS.webm/1280px-VSHORADS.webm.jpg";
    const r = wikimediaResponsive(poster, 1920);
    expect(r.srcSet).toContain("/thumb/2/20/VSHORADS.webm/330px-VSHORADS.webm.jpg 330w");
  });

  it("leaves other hosts, vector originals and unknown sizes as a single file", () => {
    expect(wikimediaResponsive("https://static.pib.gov.in/WriteReadData/userfiles/image/x.jpg", 2000).srcSet).toBeNull();
    expect(wikimediaResponsive("https://upload.wikimedia.org/wikipedia/commons/a/ab/Diagram.svg", 900).srcSet).toBeNull();
    expect(wikimediaResponsive("https://upload.wikimedia.org/wikipedia/commons/a/ab/Photo.jpg", null).srcSet).toBeNull();
  });

  it("stays within every seed file's own width", () => {
    const seed = fs
      .readFileSync(path.join(__dirname, "..", "..", "..", "..", "data", "seed", "media.jsonl"), "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => JSON.parse(l) as MediaAssetRecord);
    const commons = seed.filter((m) => m.thumbnail_url?.startsWith("https://upload.wikimedia.org/"));
    expect(commons.length).toBeGreaterThan(50);
    for (const m of commons) {
      const r = wikimediaResponsive(m.thumbnail_url!, m.image_width);
      const existing = Number(/\/(\d+)px-/.exec(m.thumbnail_url!)?.[1] ?? 0);
      for (const w of r.widths) {
        expect(w <= Math.max(existing, m.image_width ?? 0), `${m.media_id} asks for ${w}px`).toBe(true);
      }
    }
  });
});
