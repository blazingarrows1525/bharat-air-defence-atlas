/**
 * P2-6: the camera's lens, shutter, shake and label placement, as plain functions so they can be
 * tested without a renderer.
 *
 * - Lenses are given as the 35 mm full-frame equivalent (24 mm image height), the way film crews
 *   and the public talk about them. The director keeps to 35-600 mm.
 * - The shutter is the film convention: 180 degrees at 24 frames per second, 1/48 s.
 * - Shake reaches the camera when the sound does: emission time plus distance over the speed of
 *   sound along the path, the same rule the sound model uses.
 * - Depth of field is the thin-lens circle of confusion at a stated aperture, not a look.
 */
import { pathSoundSpeed } from "./launch-acoustics";

/** Image height of a 35 mm full-frame camera, mm. */
export const SENSOR_HEIGHT_MM = 24;
/** The director's lens range, mm (35 mm equivalent). */
export const LENS_MIN_MM = 35;
export const LENS_MAX_MM = 600;
/** 180-degree shutter at 24 frames per second. */
export const SHUTTER_S = 1 / 48;
/** Aperture for the close shots: a cine lens near wide open. */
export const CLOSE_F_NUMBER = 2.8;
/** Largest blur the depth-of-field pass draws, as a fraction of the image height. */
export const MAX_COC_FRACTION = 0.012;

/** Focal length (mm, 35 mm equivalent) for a vertical field of view in degrees. */
export function focalLengthMm(vfovDeg: number): number {
  return SENSOR_HEIGHT_MM / 2 / Math.tan((vfovDeg * Math.PI) / 360);
}

/** Vertical field of view in degrees for a focal length (mm, 35 mm equivalent). */
export function fovForFocalLength(mm: number): number {
  return (2 * Math.atan(SENSOR_HEIGHT_MM / 2 / mm) * 180) / Math.PI;
}

/** Keeps a field of view inside the director's lens range. */
export function clampToLensRange(vfovDeg: number, minMm = LENS_MIN_MM, maxMm = LENS_MAX_MM): number {
  return Math.min(fovForFocalLength(minMm), Math.max(fovForFocalLength(maxMm), vfovDeg));
}

/**
 * Thin-lens circle of confusion, in pixels of an image `imageHeightPx` tall, for a point at
 * `depthM` with the lens focused at `focusM`.
 */
export function circleOfConfusionPx(depthM: number, focusM: number, focalMm: number, fNumber: number, imageHeightPx: number): number {
  const f = focalMm / 1000;
  if (depthM <= 0 || focusM <= f) return 0;
  const cMetres = ((f * f) / (fNumber * (focusM - f))) * (Math.abs(depthM - focusM) / depthM);
  const px = (cMetres / (SENSOR_HEIGHT_MM / 1000)) * imageHeightPx;
  return Math.min(px, MAX_COC_FRACTION * imageHeightPx);
}

/* -------------------------------------------------------------------------------------------- */
/* Shake                                                                                         */
/* -------------------------------------------------------------------------------------------- */

export interface ShakeSource {
  /** Emission time, s. */
  t: number;
  x: number;
  y: number;
  z: number;
  /** Peak angular shake at 1 m, rad·m (the shake falls off as 1 / distance). */
  strength: number;
}

export interface CameraPoint {
  x: number;
  y: number;
  z: number;
  /** True for a camera riding with the missile: it feels the motor at once. */
  attached?: boolean;
}

/** When a source's sound, and so its shake, reaches the camera (s). */
export function soundArrivalTime(src: ShakeSource, cam: CameraPoint): number {
  if (cam.attached) return src.t;
  const d = Math.hypot(src.x - cam.x, src.y - cam.y, src.z - cam.z);
  return src.t + d / pathSoundSpeed(src.y, cam.y);
}

/** Attack and decay of a shake, s. */
const SHAKE_ATTACK_S = 0.04;
const SHAKE_DECAY_S = 0.45;
const SHAKE_LENGTH_S = 2.2;
const SHAKE_MAX_RAD = 0.004;
const SHAKE_MIN_RAD = 0.00015;

/** Peak angular amplitude of the shake at the camera, rad (0 once it has died away). */
export function shakeAmplitudeRad(t: number, src: ShakeSource, cam: CameraPoint): number {
  const arrive = soundArrivalTime(src, cam);
  const age = t - arrive;
  if (age < 0 || age > SHAKE_LENGTH_S) return 0;
  const d = Math.max(1, Math.hypot(src.x - cam.x, src.y - cam.y, src.z - cam.z));
  const peak = Math.min(SHAKE_MAX_RAD, Math.max(SHAKE_MIN_RAD, src.strength / d));
  const attack = Math.min(1, age / SHAKE_ATTACK_S);
  return peak * attack * Math.exp(-age / SHAKE_DECAY_S);
}

/** Smooth deterministic noise in sim time (two octaves of value noise), -1 to 1. */
function noise1(t: number, seed: number): number {
  const h = (n: number) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const oct = (f: number) => {
    const x = t * f;
    const i = Math.floor(x);
    const u = x - i;
    const w = u * u * (3 - 2 * u);
    return h(i) * (1 - w) + h(i + 1) * w;
  };
  return 0.7 * oct(23) + 0.3 * oct(57);
}

/** Pitch and yaw offsets of the shake, rad, deterministic in sim time so scrubbing repeats it. */
export function shakeAngles(t: number, amplitudeRad: number): [number, number] {
  if (amplitudeRad <= 0) return [0, 0];
  return [amplitudeRad * noise1(t, 1), amplitudeRad * noise1(t, 2)];
}

/* -------------------------------------------------------------------------------------------- */
/* Labels that keep out of the action                                                            */
/* -------------------------------------------------------------------------------------------- */

/** An axis-aligned rectangle in normalised device coordinates (-1 to 1, y up). */
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

/**
 * Where a label sits relative to its anchor: the sprite `center` (0..1 across the label, so
 * (0, -0.6) puts the label's left edge on the anchor and its bottom 0.6 label-heights above it).
 * Tried in order; the first that keeps clear of the action and inside the frame wins.
 */
export const LABEL_PLACEMENTS: ReadonlyArray<readonly [number, number]> = [
  [0, -0.6],
  [0, 1.6],
  [1, -0.6],
  [1, 1.6],
  [0, -2.4],
  [0, 3.4],
  [0.5, -0.6],
  [0.5, 1.6],
];

/** The label's rectangle for an anchor (NDC), size (NDC) and placement centre. */
export function labelRect(ax: number, ay: number, w: number, h: number, center: readonly [number, number]): Rect {
  const x0 = ax - center[0] * w;
  const y0 = ay - center[1] * h;
  return { x0, y0, x1: x0 + w, y1: y0 + h };
}

/**
 * Picks a placement for a label that keeps clear of every blocker and inside the frame, or null
 * when none does (the label is then hidden rather than drawn over the action).
 */
export function placeLabel(ax: number, ay: number, w: number, h: number, blockers: readonly Rect[]): readonly [number, number] | null {
  for (const c of LABEL_PLACEMENTS) {
    const r = labelRect(ax, ay, w, h, c);
    if (r.x0 < -1 || r.x1 > 1 || r.y0 < -1 || r.y1 > 1) continue;
    if (blockers.every((b) => !rectsOverlap(r, b))) return c;
  }
  return null;
}
