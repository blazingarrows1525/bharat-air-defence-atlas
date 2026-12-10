import { describe, expect, it } from "vitest";
import { cloudPuffPosition, makeSortScratch, sortPuffsBackToFront, windScaleAt } from "@/domain/smoke-sort";

const puffs = {
  // Three puffs spawned on a line away from the camera, plus one not yet born and one expired.
  position: [0, 2, 0, 0, 2, 10, 0, 2, 20, 0, 2, 5, 0, 2, 15],
  vel: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  birth: [0, 0, 0, 5, 0],
  life: [4, 4, 4, 4, 0.5],
  buoy: [0, 0, 0, 0, 0],
};

describe("P2-17: launch-cloud puffs drawn back to front", () => {
  it("wind scales with height as in the shader", () => {
    expect(windScaleAt(0)).toBe(1);
    expect(windScaleAt(10)).toBe(1);
    expect(windScaleAt(1280)).toBeCloseTo(2, 5);
    expect(windScaleAt(1e9)).toBe(3.2);
  });

  it("moves a puff by drag-decayed velocity, buoyancy and wind", () => {
    const p = { position: [1, 20, 3], vel: [9, 0, 0], birth: [0], life: [10], buoy: [2] };
    const out: [number, number, number] = [0, 0, 0];
    expect(cloudPuffPosition(out, p, 0, 2, 1, 0, 0)).toBe(true);
    const k = (1 - Math.exp(-1.8)) / 0.9;
    expect(out[0]).toBeCloseTo(1 + 9 * k + windScaleAt(20) * 2, 6);
    expect(out[1]).toBeCloseTo(24, 6);
    expect(out[2]).toBeCloseTo(3, 6);
    expect(cloudPuffPosition(out, p, 0, -0.1, 0, 0, 0)).toBe(false);
    expect(cloudPuffPosition(out, p, 0, 10.1, 0, 0, 0)).toBe(false);
  });

  it("lists only live puffs, farthest first", () => {
    const index = new Uint16Array(5);
    const n = sortPuffsBackToFront(index, puffs, 5, 1, [0, 0, 0], [0, 2, -10], makeSortScratch(5));
    expect(n).toBe(3);
    expect(Array.from(index.subarray(0, n))).toEqual([2, 1, 0]);
    // Seen from the other side the order reverses.
    const m = sortPuffsBackToFront(index, puffs, 5, 1, [0, 0, 0], [0, 2, 40], makeSortScratch(5));
    expect(Array.from(index.subarray(0, m))).toEqual([0, 1, 2]);
  });
});
