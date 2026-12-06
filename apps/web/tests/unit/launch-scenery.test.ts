import { describe, expect, it } from "vitest";
import { PAD_FLAT_R, PATCH_HALF, RELIEF, terrainHeight, type SceneryBiome } from "../../src/domain/launch-scenery";

/** Realism slice S4: near-field relief is flat at the pad, gentle, bounded, and meets the far plane. */
describe("Realism slice S4: launch-site relief", () => {
  const biomes = Object.keys(RELIEF) as SceneryBiome[];

  it("keeps the pad flat so the launcher stands level", () => {
    for (const b of biomes) {
      for (const [x, z] of [[0, 0], [20, -15], [-PAD_FLAT_R, 0], [0, PAD_FLAT_R]]) {
        expect(terrainHeight(b, x!, z!), b).toBe(0);
      }
    }
  });

  it("returns to zero at the patch edge, so there is no step to the far ground", () => {
    for (const b of biomes) {
      expect(terrainHeight(b, PATCH_HALF, 123), b).toBeCloseTo(0, 6);
      expect(terrainHeight(b, -321, -PATCH_HALF), b).toBeCloseTo(0, 6);
    }
  });

  it("stays within each biome's amplitude and is deterministic", () => {
    for (const b of biomes) {
      for (let i = 0; i < 200; i++) {
        const x = ((i * 37) % 1100) - 550;
        const z = ((i * 91) % 1100) - 550;
        const h = terrainHeight(b, x, z);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThanOrEqual(RELIEF[b].amp);
        expect(terrainHeight(b, x, z)).toBe(h);
      }
    }
  });

  it("leaves the exhibition apron flat and gives the highland real relief", () => {
    expect(terrainHeight("exhibition_apron", 300, 200)).toBe(0);
    const peak = Math.max(...Array.from({ length: 400 }, (_, i) => terrainHeight("highland", ((i * 53) % 900) - 450, ((i * 29) % 900) - 450)));
    expect(peak).toBeGreaterThan(2);
  });
});
