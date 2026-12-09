import { describe, expect, it } from "vitest";
import { lowerQuality, QUALITY_ORDER, TIERS, ultraAvailable } from "@/domain/quality-tier";
import { photoResolutionFor } from "@/domain/photo-environment";

/** P2-7: an Ultra desktop tier above Cinematic, stepping down one tier at a time. */
describe("P2-7: quality tiers", () => {
  it("orders Ultra above Cinematic above Standard and steps down one at a time", () => {
    expect(QUALITY_ORDER).toEqual(["ultra", "cinematic", "standard"]);
    expect(lowerQuality("ultra")).toBe("cinematic");
    expect(lowerQuality("cinematic")).toBe("standard");
    expect(lowerQuality("standard")).toBeNull();
  });
  it("gives Ultra more of everything than Cinematic, and Cinematic more than Standard", () => {
    const [u, c, s] = [TIERS.ultra, TIERS.cinematic, TIERS.standard];
    expect(u.shadowMapPx).toBeGreaterThan(c.shadowMapPx);
    expect(c.shadowMapPx).toBeGreaterThan(s.shadowMapPx);
    expect(u.shadowRadius).toBeGreaterThan(c.shadowRadius);
    expect(u.trail.perS).toBeGreaterThan(c.trail.perS);
    expect(u.trail.max).toBeGreaterThan(c.trail.max);
    expect(u.floraFactor).toBeGreaterThan(c.floraFactor);
    expect(u.dpr[0]).toBeGreaterThan(c.dpr[0]);
    expect(u.msaa).toBeGreaterThan(c.msaa);
    expect(u.effects && c.effects && !s.effects).toBe(true);
  });
  it("loads 4K skies and ground on any canvas in Ultra, as before for the other tiers", () => {
    expect(photoResolutionFor("ultra", 800)).toBe("4k");
    expect(photoResolutionFor("cinematic", 800)).toBe("2k");
    expect(photoResolutionFor("cinematic", 1440)).toBe("4k");
    expect(photoResolutionFor("standard", 1440)).toBe("2k");
  });
  it("offers Ultra only on desktop-class devices", () => {
    expect(ultraAvailable({ coarsePointer: false, cores: 8, viewportCssWidth: 1440 })).toBe(true);
    expect(ultraAvailable({ coarsePointer: true, cores: 8, viewportCssWidth: 1440 })).toBe(false);
    expect(ultraAvailable({ coarsePointer: false, cores: 4, viewportCssWidth: 1440 })).toBe(false);
    expect(ultraAvailable({ coarsePointer: false, cores: 8, viewportCssWidth: 800 })).toBe(false);
  });
});
