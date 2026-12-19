/**
 * P3: the home page's scroll-driven launch story. One persistent 3D world (a dusk launch range)
 * whose camera and simulation clock are both driven by native page scroll, chapter by chapter.
 *
 * The flight is the atlas's own model (domain/flight-dynamics.ts), calibrated to the round's
 * documented figures; the forces shown are computed from it (thrust, drag = q * Cd * A, weight =
 * m * g0). Everything here is a pure function of scroll progress, so the same position always
 * recreates the same state, forwards or backwards, after a jump or a reload.
 */
import { dragCoefficient, G0, type FlightSample, type FlightSolution } from "./flight-dynamics";

export type Vec3 = [number, number, number];

/** How a chapter's camera is placed: fixed in the world, or offset from the missile in flight. */
export interface StoryCamera {
  /** "world": position and target are world coordinates; "follow": both are offsets from the missile. */
  frame: "world" | "follow";
  position: Vec3;
  target: Vec3;
  fov: number;
  /** Tall (portrait) screens pull back and widen. */
  portrait?: { position?: Vec3; fov?: number };
}

export interface StoryChapter {
  id: string;
  /** Simulation time (s) at this chapter's anchor; between anchors it runs linearly with scroll. */
  simT: number;
  camera: StoryCamera;
  /** Show the live forces (thrust, drag, weight) and the Mach cone around this anchor. */
  forces: boolean;
}

/** The chapter ledger. Copy lives with the page; this is the spatial and temporal contract. */
export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: "range",
    simT: 0,
    camera: { frame: "world", position: [-46, 11, 42], target: [0, 3, 0], fov: 38, portrait: { position: [-60, 16, 58], fov: 50 } },
    forces: false,
  },
  {
    id: "record",
    simT: 0,
    camera: { frame: "world", position: [13, 3.4, 11.5], target: [0, 3.2, 0], fov: 32, portrait: { position: [17, 4.4, 15], fov: 44 } },
    forces: false,
  },
  {
    id: "ignition",
    simT: 0.35,
    camera: { frame: "world", position: [22, 1.8, -13], target: [3, 5, 0], fov: 34, portrait: { position: [28, 2.4, -17], fov: 46 } },
    forces: true,
  },
  {
    id: "boost",
    simT: 3.2,
    camera: { frame: "follow", position: [-34, -9, 46], target: [0, 0, 0], fov: 30, portrait: { position: [-44, -12, 60], fov: 42 } },
    forces: true,
  },
  {
    id: "sustain",
    simT: 9,
    camera: { frame: "follow", position: [-70, 14, 92], target: [0, 0, 0], fov: 30, portrait: { position: [-90, 18, 120], fov: 42 } },
    forces: true,
  },
  {
    id: "altitude",
    simT: 26,
    camera: { frame: "follow", position: [-2600, -700, 5200], target: [-1300, -350, 0], fov: 36, portrait: { position: [-3200, -900, 6600], fov: 48 } },
    forces: false,
  },
];

export function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

export function smootherstep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Fractional chapter value for a scroll position inside the story: 0 at the first anchor, N - 1 at
 * the last. `scrollable` is the section's height minus the viewport (the distance scroll travels).
 */
export function chapterValue(scrolledPx: number, scrollablePx: number, chapters = STORY_CHAPTERS.length): number {
  if (scrollablePx <= 0) return 0;
  return clamp01(scrolledPx / scrollablePx) * (chapters - 1);
}

/** Adjacent anchors and the position between them. */
export function segmentOf(c: number, chapters: readonly StoryChapter[] = STORY_CHAPTERS): { a: StoryChapter; b: StoryChapter; t: number; index: number } {
  const max = chapters.length - 1;
  const x = Math.min(max, Math.max(0, c));
  const i = Math.min(max - 1, Math.floor(x));
  return { a: chapters[i]!, b: chapters[i + 1]!, t: x - i, index: i };
}

/** Simulation time for a chapter value: linear between anchors, so scrubbing feels like time. */
export function storyTime(c: number, chapters: readonly StoryChapter[] = STORY_CHAPTERS): number {
  const { a, b, t } = segmentOf(c, chapters);
  return a.simT + (b.simT - a.simT) * t;
}

/** Nearest composed chapter (reduced motion snaps to it). */
export function nearestChapter(c: number, chapters = STORY_CHAPTERS.length): number {
  return Math.min(chapters - 1, Math.max(0, Math.round(c)));
}

/** How visible a chapter's copy is at chapter value c: full within 0.18 of its anchor, gone by 0.5. */
export function copyOpacity(index: number, c: number): number {
  const d = Math.abs(c - index);
  return d <= 0.18 ? 1 : d >= 0.5 ? 0 : 1 - (d - 0.18) / 0.32;
}

export interface StoryForces {
  thrustN: number;
  dragN: number;
  weightN: number;
  mach: number;
  /** Mach angle (radians) of the shock cone when supersonic, else null: sin(mu) = 1 / M. */
  machAngle: number | null;
}

/** The forces on the round at one sample, from the flight model's own state. */
export function forcesAt(sample: FlightSample, diameterM: number): StoryForces {
  const area = Math.PI * (diameterM / 2) ** 2;
  const burning = sample.thrust > 0;
  const dragN = sample.q * dragCoefficient(sample.mach, burning) * area;
  return {
    thrustN: sample.thrust,
    dragN,
    weightN: sample.mass * G0,
    mach: sample.mach,
    machAngle: sample.mach > 1 ? Math.asin(1 / sample.mach) : null,
  };
}

/** Arrow length for a force, relative to the weight arrow (square root, so all three stay legible). */
export function arrowScale(forceN: number, weightN: number): number {
  if (weightN <= 0 || forceN <= 0) return 0;
  return Math.min(6, Math.sqrt(forceN / weightN));
}

/** "12.4 km", "860 m". */
export function formatAltitude(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(m))} m`;
}

/** "41 kN", "820 N". */
export function formatForce(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)} kN` : `${Math.round(n)} N`;
}

/** The story's simulated span never runs past the end of the modelled flight. */
export function clampStoryTime(t: number, flight: Pick<FlightSolution, "durationS">): number {
  return Math.min(Math.max(0, t), flight.durationS);
}
