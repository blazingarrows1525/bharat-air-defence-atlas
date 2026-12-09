/**
 * P2-10: an illustrative intercept for the 3D launch stage.
 *
 * Nothing here is an engagement model. There is no seeker, guidance law, fuze, warhead, kill
 * probability or engagement envelope. The missile flies exactly the fly-out the simulator already
 * draws; a generic target drone is scripted to fly a straight, level line that arrives at a point on
 * that fly-out at a chosen moment, and the burst and debris are visual effects. The meeting point is
 * a presentation choice, not a performance claim, and the copy on the page says so.
 */
import { sampleFlight, type FlightSolution } from "./flight-dynamics";

/** Representative cruise speed of a jet target drone, m/s (a presentation value, not a documented figure). */
export const TARGET_SPEED_MS = 220;
/** How long the stage holds on the burst and the falling debris after the meeting point, s. */
export const INTERCEPT_HOLD_S = 12;
/** Angle between the target's track and the missile's vertical plane, so both read in one view. */
const CROSSING_DEG = 28;

export interface InterceptPlan {
  /** Flight time at which the missile reaches the meeting point, s. */
  tHit: number;
  /** When the stage ends: the meeting point plus the hold. */
  endT: number;
  /** Meeting point in the scene frame (x downrange, y up including the launch height, z across). */
  hit: [number, number, number];
  /** Missile velocity at the meeting point, m/s (scene frame). */
  missileVel: [number, number, number];
  /** Unit vector of the target's travel and its speed. */
  targetDir: [number, number, number];
  targetSpeed: number;
}

/**
 * Picks the meeting point on the modelled fly-out: at about 70% of the climb to apogee, and never
 * earlier than 2.5 s after ignition or later than the end of the modelled segment.
 */
export function interceptPlan(flight: FlightSolution, launchHeightM: number): InterceptPlan | null {
  const samples = flight.samples;
  if (samples.length < 2 || flight.durationS < 3) return null;
  const ignitionT = flight.events.find((e) => e.key === "ignition")?.t ?? 0;
  const apogee = samples.reduce((m, s) => (s.h > m.h ? s : m), samples[0]!);
  const tApogee = apogee.t > 0 ? apogee.t : flight.durationS;
  const tHit = Math.min(Math.max(tApogee * 0.7, ignitionT + 2.5), flight.durationS - 0.5);
  if (!(tHit > ignitionT)) return null;
  const s = sampleFlight(flight, tHit);
  const g = (s.gammaDeg * Math.PI) / 180;
  const c = (CROSSING_DEG * Math.PI) / 180;
  // Inbound towards the launch site, crossing the missile's plane, with a very shallow descent.
  const dir: [number, number, number] = [-Math.cos(c), -0.03, Math.sin(c)];
  const n = Math.hypot(...dir);
  return {
    tHit,
    endT: tHit + INTERCEPT_HOLD_S,
    hit: [s.s, s.h + launchHeightM, 0],
    missileVel: [s.v * Math.cos(g), s.v * Math.sin(g), 0],
    targetDir: [dir[0] / n, dir[1] / n, dir[2] / n],
    targetSpeed: TARGET_SPEED_MS,
  };
}

/** Target position at flight time t (negative before launch); it reaches the meeting point at tHit. */
export function targetPosition(plan: InterceptPlan, t: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const k = plan.targetSpeed * (t - plan.tHit);
  out[0] = plan.hit[0] + plan.targetDir[0] * k;
  out[1] = Math.max(2, plan.hit[1] + plan.targetDir[1] * k);
  out[2] = plan.hit[2] + plan.targetDir[2] * k;
  return out;
}

/** A falling piece: initial velocity and a drag constant; positions follow a drag-damped arc. */
export interface DebrisPiece {
  v0: [number, number, number];
  /** Linear drag constant, 1/s (larger for light fragments). */
  k: number;
  /** Tumble rates about three axes, rad/s. */
  spin: [number, number, number];
}

function hash(n: number) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** A unit vector from two seeds (uniform on the sphere). */
function sphereDir(a: number, b: number): [number, number, number] {
  const z = 2 * a - 1;
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  const phi = 2 * Math.PI * b;
  return [r * Math.cos(phi), z, r * Math.sin(phi)];
}

/**
 * Deterministic debris: `big` pieces of the target airframe (slow, low drag, they burn and trail
 * smoke) and `small` fragments (fast, high drag). Pieces keep part of the target's momentum.
 */
export function debrisPieces(plan: InterceptPlan, big: number, small: number): { big: DebrisPiece[]; small: DebrisPiece[] } {
  const tv = plan.targetDir.map((d) => d * plan.targetSpeed) as [number, number, number];
  const make = (i: number, speedLo: number, speedHi: number, keep: number, k: number): DebrisPiece => {
    const d = sphereDir(hash(i * 3 + 1), hash(i * 3 + 2));
    const sp = speedLo + (speedHi - speedLo) * hash(i * 3 + 3);
    return {
      v0: [tv[0] * keep + plan.missileVel[0] * 0.08 + d[0] * sp, tv[1] * keep + plan.missileVel[1] * 0.08 + d[1] * sp + 4, tv[2] * keep + d[2] * sp],
      k,
      spin: [(hash(i + 71) - 0.5) * 9, (hash(i + 73) - 0.5) * 7, (hash(i + 79) - 0.5) * 11],
    };
  };
  return {
    big: Array.from({ length: big }, (_, i) => make(i + 1, 12, 38, 0.55, 0.12 + 0.05 * hash(i + 5))),
    // Fragments fall at a few tens of m/s once drag has taken their burst speed (terminal g/k ~ 27-45 m/s).
    small: Array.from({ length: small }, (_, i) => make(i + 101, 40, 160, 0.35, 0.22 + 0.15 * hash(i + 9))),
  };
}

/** Position of a debris piece tau seconds after the meeting point (stops at the ground or sea). */
export function debrisPosition(plan: InterceptPlan, p: DebrisPiece, tau: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const t = Math.max(0, tau);
  const g = 9.81;
  const e = (1 - Math.exp(-p.k * t)) / p.k;
  out[0] = plan.hit[0] + p.v0[0] * e;
  out[1] = Math.max(0.3, plan.hit[1] + (p.v0[1] + g / p.k) * e - (g / p.k) * t);
  out[2] = plan.hit[2] + p.v0[2] * e;
  return out;
}

/** Brightness of the burst flash at tau seconds after the meeting point (0 before it). */
export function flashIntensity(tau: number): number {
  if (tau < 0) return 0;
  return 3.2 * Math.exp(-tau / 0.09) + 0.9 * Math.exp(-tau / 0.55);
}

export interface TestClaim {
  claim_id: string;
  text: string;
}

/**
 * Claims of the system that record a test against an aerial target (for the label: the archive
 * records such tests; the scene does not reconstruct them).
 */
export function aerialTargetTests(claims: Array<{ claim_id: string; object_value: unknown; review_status?: string }>): TestClaim[] {
  return claims
    .filter((c) => c.review_status === undefined || c.review_status === "approved")
    .map((c) => ({ claim_id: c.claim_id, text: String(c.object_value ?? "") }))
    .filter((c) => /\btargets?\b/i.test(c.text) && /\b(test|tested|trials?|destroyed|intercepted|interception)\b/i.test(c.text));
}
