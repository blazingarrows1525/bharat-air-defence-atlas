import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { columnShade, WIND_SHEAR_CAP, WIND_SHEAR_EXPONENT, windScaleAt } from "../../src/domain/smoke-physics";

const scene = fs.readFileSync(path.resolve(__dirname, "../../src/components/LaunchSimulatorScene.tsx"), "utf8");

/** P2-1: smoke v3. */
describe("P2-1 smoke", () => {
  it("wind grows with height by the 1/7 power law and is capped", () => {
    expect(windScaleAt(0)).toBe(1);
    expect(windScaleAt(10)).toBe(1);
    expect(windScaleAt(1000)).toBeCloseTo(Math.pow(100, 1 / 7), 6);
    expect(windScaleAt(1e6)).toBe(WIND_SHEAR_CAP);
  });

  it("the shaded side of the trail column is at least 15% darker than the sun side", () => {
    expect(columnShade(1)).toBeCloseTo(1, 6);
    expect(columnShade(-1)).toBeCloseTo(0.62, 6);
    expect(1 - columnShade(-1) / columnShade(1)).toBeGreaterThanOrEqual(0.15);
  });

  it("the GLSL mirrors the TypeScript constants", () => {
    expect(scene).toContain(`pow(max(h, 10.0) / 10.0, ${WIND_SHEAR_EXPONENT.toFixed(6)})`);
    expect(scene).toContain(`clamp(pow(max(h, 10.0) / 10.0, 0.142857), 1.0, ${WIND_SHEAR_CAP.toFixed(1)})`);
    expect(scene).toContain("mix(0.62, 1.0, smoothstep(-0.8, 0.8, side))");
  });

  it("no smoke shader draws the 5-lobe star edge again (audit P2-01)", () => {
    expect(scene).not.toMatch(/sin\(atan\(c\.y,\s*c\.x\)\s*\*\s*5\.0/);
  });
});
