/**
 * P2-1: smoke behaviour shared by the simulator's shaders (which mirror these formulas in GLSL)
 * and tests. Wind over open ground grows with height by the neutral-atmosphere power law
 * v(h) = v(10 m) * (h / 10 m)^(1/7); it is capped at 3.2 times the surface wind, reached near
 * 30 km, so very high trails do not drift implausibly fast.
 */
export const WIND_SHEAR_EXPONENT = 1 / 7;
export const WIND_SHEAR_CAP = 3.2;

export function windScaleAt(heightM: number): number {
  const s = Math.pow(Math.max(heightM, 10) / 10, WIND_SHEAR_EXPONENT);
  return Math.min(WIND_SHEAR_CAP, Math.max(1, s));
}

/** Shade of a trail puff: 1 on the sun side of the column, 0.62 on the far side (smoothstep in between). */
export function columnShade(outDotSun: number): number {
  const t = Math.min(1, Math.max(0, (outDotSun + 0.8) / 1.6));
  const k = t * t * (3 - 2 * t);
  return 0.62 + (1 - 0.62) * k;
}
