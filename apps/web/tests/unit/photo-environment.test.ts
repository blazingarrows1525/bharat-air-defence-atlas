import { describe, expect, it } from "vitest";
import { brightestDirection, groundUrls, photoResolutionFor, PHOTO_GROUND, PHOTO_SKY, skyLuminance, skyUrl } from "../../src/domain/photo-environment";

/** A synthetic equirectangular sky: dim blue everywhere, a hot sun at a known direction. */
function sky(width: number, height: number, sunElDeg: number, sunAzDeg: number) {
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = (y * width + x) * 4;
      data[k] = 0.3;
      data[k + 1] = 0.45;
      data[k + 2] = 0.8;
      data[k + 3] = 1;
    }
  }
  const sx = Math.round(((sunAzDeg + 180) / 360) * width - 0.5);
  const sy = Math.round(((90 - sunElDeg) / 180) * height - 0.5);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const k = ((sy + dy) * width + (sx + dx)) * 4;
      data[k] = data[k + 1] = data[k + 2] = 5000;
    }
  return data;
}

/** Realism pass 3: photographed skies and scanned ground. */
describe("Photographic environment", () => {
  it("finds the sun in an equirectangular image", () => {
    const w = 512;
    const h = 256;
    const sun = brightestDirection(sky(w, h, 30, 60), w, h, 4);
    expect(sun.elevationDeg).toBeCloseTo(30, 0);
    expect(sun.azimuthDeg).toBeCloseTo(60, 0);
  });

  it("averages the upper sky without letting the sun disc dominate", () => {
    const w = 256;
    const h = 128;
    const lum = skyLuminance(sky(w, h, 40, -20), w, h, 4);
    // The blue sky's luminance is about 0.44; the capped sun adds only a little.
    expect(lum.upper).toBeGreaterThan(0.4);
    expect(lum.upper).toBeLessThan(0.6);
    expect(lum.horizon[2]).toBeGreaterThan(lum.horizon[0]);
  });

  it("serves every sky and ground scan from the site at 2K and 4K", () => {
    for (const t of Object.keys(PHOTO_SKY) as Array<keyof typeof PHOTO_SKY>) {
      expect(skyUrl(t, "2k")).toMatch(/^\/simulator\/hdri\/2k\/[a-z0-9_]+_2k\.hdr$/);
      expect(skyUrl(t, "4k")).toMatch(/^\/simulator\/hdri\/4k\/[a-z0-9_]+_4k\.hdr$/);
    }
    for (const b of Object.keys(PHOTO_GROUND) as Array<keyof typeof PHOTO_GROUND>) {
      const u = groundUrls(b, "2k");
      expect(u.diff).toMatch(/_diff_2k\.jpg$/);
      expect(u.nor).toMatch(/_nor_gl_2k\.jpg$/);
      expect(u.rough).toMatch(/_rough_2k\.jpg$/);
    }
  });

  it("loads 4K only for Cinematic on a large canvas (P2-0)", () => {
    expect(photoResolutionFor("cinematic", 1440)).toBe("4k");
    expect(photoResolutionFor("cinematic", 393)).toBe("2k");
    expect(photoResolutionFor("standard", 1920)).toBe("2k");
  });
});
