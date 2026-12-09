import { describe, expect, it } from "vitest";
import { followOffset, ledgerIndexFromHash, skyMixAt, TRAIL_SPACING_PX, trailStep, type TrailState } from "@/domain/landing-effects";

/** P2-8: the pure rules behind the home page's effects. */
describe("P2-8: landing effects", () => {
  it("runs the sky dawn, day, dusk, night with weights that sum to one", () => {
    expect(skyMixAt(0).dominant).toBe("dawn");
    expect(skyMixAt(1 / 3).dominant).toBe("day");
    expect(skyMixAt(2 / 3).dominant).toBe("dusk");
    expect(skyMixAt(1).dominant).toBe("night");
    for (const p of [0, 0.1, 0.45, 0.8, 1, -1, 2]) {
      const w = skyMixAt(p).weights;
      expect(w.dawn + w.day + w.dusk + w.night).toBeCloseTo(1, 9);
    }
  });
  it("spaces trail photographs by distance travelled, not by time", () => {
    const s: TrailState = { lastX: null, lastY: null, next: 0 };
    expect(trailStep(s, 0, 0, 5)).toBe(0);
    expect(trailStep(s, TRAIL_SPACING_PX - 1, 0, 5)).toBeNull();
    expect(trailStep(s, TRAIL_SPACING_PX, 0, 5)).toBe(1);
    expect(trailStep({ lastX: null, lastY: null, next: 0 }, 0, 0, 0)).toBeNull();
  });
  it("leans words at most 3 px toward the pointer and not at all from afar", () => {
    const [dx, dy] = followOffset(30, 40);
    expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(3);
    expect(dx).toBeGreaterThan(0);
    expect(followOffset(500, 0)).toEqual([0, 0]);
    expect(followOffset(0, 0)).toEqual([0, 0]);
  });
  it("reads the ledger page from the URL so back and forward work", () => {
    const decades = [1960, 1970, 1980];
    expect(ledgerIndexFromHash("#decade-1980", decades)).toBe(2);
    expect(ledgerIndexFromHash("#decade-1990", decades)).toBe(0);
    expect(ledgerIndexFromHash("", decades)).toBe(0);
  });
});
