import { describe, expect, it } from "vitest";
import {
  circleOfConfusionPx,
  clampToLensRange,
  focalLengthMm,
  fovForFocalLength,
  LABEL_PLACEMENTS,
  labelRect,
  LENS_MAX_MM,
  LENS_MIN_MM,
  placeLabel,
  rectsOverlap,
  shakeAmplitudeRad,
  shakeAngles,
  soundArrivalTime,
  type ShakeSource,
} from "@/domain/cinematography";
import { eventArrivalTime, pathSoundSpeed, type ListenerState } from "@/domain/launch-acoustics";

/** P2-6: lens, shake, depth of field and label placement, without a renderer. */
describe("P2-6: lenses", () => {
  it("converts between focal length and field of view on a 24 mm-high frame", () => {
    expect(fovForFocalLength(50)).toBeCloseTo(26.99, 1);
    expect(focalLengthMm(fovForFocalLength(400))).toBeCloseTo(400, 6);
  });
  it("keeps the director inside 35-600 mm", () => {
    expect(focalLengthMm(clampToLensRange(62))).toBeCloseTo(LENS_MIN_MM, 6);
    expect(focalLengthMm(clampToLensRange(0.35))).toBeCloseTo(LENS_MAX_MM, 6);
    expect(clampToLensRange(20)).toBe(20);
  });
});

describe("P2-6: shake arrives with the sound", () => {
  const src: ShakeSource = { t: 0.4, x: 0, y: 3.4, z: 0, strength: 0.35 };
  for (const [name, cam] of [
    ["launcher camera, 46 m", { x: -28, y: 9.4, z: 26 }],
    ["ship beam camera, 166 m", { x: -70, y: 18, z: 150 }],
    ["tracking camera, 3 km", { x: -1500, y: 4, z: 2600 }],
  ] as const) {
    it(`${name}: distance over the speed of sound, the same rule the sound model uses`, () => {
      const d = Math.hypot(cam.x, cam.y - src.y, cam.z);
      const arrival = soundArrivalTime(src, cam);
      expect(arrival).toBeCloseTo(src.t + d / pathSoundSpeed(src.y, cam.y), 9);
      // The sound model's own event timing for the same emission and listener.
      const listener: ListenerState = { x: cam.x, y: cam.y, z: cam.z, rx: 1, ry: 0, rz: 0, attached: false, onboard: false };
      expect(arrival).toBeCloseTo(eventArrivalTime({ kind: "ignition", t: src.t, x: src.x, y: src.y, powerLevelDb: 150, label: "" }, listener), 9);
      // Silent before, felt within 50 ms after.
      expect(shakeAmplitudeRad(arrival - 0.001, src, cam)).toBe(0);
      expect(shakeAmplitudeRad(arrival + 0.05, src, cam)).toBeGreaterThan(0);
      // Gone after the decay.
      expect(shakeAmplitudeRad(arrival + 3, src, cam)).toBe(0);
    });
  }
  it("a camera riding along feels it at once", () => {
    expect(soundArrivalTime(src, { x: 500, y: 300, z: 0, attached: true })).toBe(src.t);
  });
  it("is weaker further away and repeats exactly for the same sim time", () => {
    const near = { x: -28, y: 9.4, z: 26 };
    const far = { x: -1500, y: 4, z: 2600 };
    const peak = (c: typeof near) => Math.max(...Array.from({ length: 60 }, (_, i) => shakeAmplitudeRad(soundArrivalTime(src, c) + i * 0.01, src, c)));
    expect(peak(near)).toBeGreaterThan(peak(far));
    expect(shakeAngles(1.234, 0.002)).toEqual(shakeAngles(1.234, 0.002));
    expect(shakeAngles(1.234, 0)).toEqual([0, 0]);
  });
});

describe("P2-6: depth of field", () => {
  it("is sharp at the focus distance and blurs the near foreground on a close shot", () => {
    expect(circleOfConfusionPx(46, 46, 35, 2.8, 900)).toBe(0);
    // Ground 4 m from a 35 mm lens focused at 46 m: several pixels of blur on a 900 px frame.
    expect(circleOfConfusionPx(4, 46, 35, 2.8, 900)).toBeGreaterThan(3);
    // Far background barely softens at this distance (physical, not a look).
    expect(circleOfConfusionPx(5000, 46, 35, 2.8, 900)).toBeLessThan(1.5);
    // Longer lens, shallower depth of field.
    expect(circleOfConfusionPx(4, 46, 85, 2.8, 900)).toBeGreaterThan(circleOfConfusionPx(4, 46, 35, 2.8, 900));
  });
});

describe("P2-6: labels keep out of the action", () => {
  const w = 0.3;
  const h = 0.12;
  it("keeps the default placement when nothing is in the way", () => {
    expect(placeLabel(0, 0, w, h, [])).toEqual(LABEL_PLACEMENTS[0]);
  });
  it("moves a label off the missile and plume", () => {
    const missile = { x0: -0.05, y0: 0.05, x1: 0.35, y1: 0.25 };
    const place = placeLabel(0, 0, w, h, [missile])!;
    expect(place).not.toEqual(LABEL_PLACEMENTS[0]);
    expect(rectsOverlap(labelRect(0, 0, w, h, place), missile)).toBe(false);
  });
  it("hides a label that cannot keep clear, and never leaves the frame", () => {
    expect(placeLabel(0, 0, w, h, [{ x0: -1, y0: -1, x1: 1, y1: 1 }])).toBeNull();
    const edge = placeLabel(0.95, 0.95, w, h, [])!;
    const r = labelRect(0.95, 0.95, w, h, edge);
    expect(r.x1).toBeLessThanOrEqual(1);
    expect(r.y1).toBeLessThanOrEqual(1);
  });
});
