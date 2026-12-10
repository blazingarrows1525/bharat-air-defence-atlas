import { describe, expect, it } from "vitest";
import { makeSortScratch, sortPuffsBackToFront } from "@/domain/smoke-sort";

describe("P2-19: smoke sort packs distance and index", () => {
  it("refuses more puffs than the packing can index", () => {
    expect(() => makeSortScratch(65536)).not.toThrow();
    expect(() => makeSortScratch(65537)).toThrow(RangeError);
  });

  it("keeps puffs a few centimetres apart in order", () => {
    const n = 3;
    const p = { position: [0, 0, 10.05, 0, 0, 10.0, 0, 0, 10.1], vel: new Array(9).fill(0), birth: [0, 0, 0], life: [9, 9, 9], buoy: [0, 0, 0] };
    const idx = new Uint16Array(n);
    expect(sortPuffsBackToFront(idx, p, n, 1, [0, 0, 0], [0, 0, 0], makeSortScratch(n))).toBe(3);
    expect(Array.from(idx)).toEqual([2, 0, 1]);
  });
});
