/**
 * Realism v2: launch playback pacing. With the default speed, the first seconds after ignition
 * play in real time (the moment that defines a launch is never skipped), then playback eases up
 * to the speed the flight's length calls for. A speed the reader picks is always honoured.
 */

/** Seconds after ignition that play in real time before the default speed eases in. */
export const LAUNCH_REAL_TIME_S = 5;
/** Seconds over which playback eases from real time up to the default speed. */
export const LAUNCH_RAMP_S = 3;

function smoothstep(x: number, a: number, b: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Playback rate at simulation time t (s); `ramp` is false when the reader picked the speed. */
export function playbackRate(speed: number, t: number, ignitionT: number, ramp: boolean): number {
  if (!ramp || speed <= 1) return speed;
  const k = smoothstep(t, ignitionT + LAUNCH_REAL_TIME_S, ignitionT + LAUNCH_REAL_TIME_S + LAUNCH_RAMP_S);
  return 1 + (speed - 1) * k;
}
