import { describe, expect, it } from "vitest";
import { PHOTO_GROUND } from "@/domain/photo-environment";

describe("P2-18: the stand-in ground has the scan's colour", () => {
  it("records an average colour for every scanned biome", () => {
    for (const g of Object.values(PHOTO_GROUND)) {
      expect(g.mean).toMatch(/^#[0-9a-f]{6}$/);
      // Natural ground: well short of white, and not a flat grey.
      const [r, gg, b] = [1, 3, 5].map((i) => parseInt(g.mean.slice(i, i + 2), 16));
      expect(Math.max(r!, gg!, b!)).toBeLessThan(0xc0);
      expect(Math.max(r!, gg!, b!) - Math.min(r!, gg!, b!)).toBeGreaterThan(8);
    }
  });
});
