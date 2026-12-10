/**
 * P2-17 (audit R-06): back-to-front order for the launch-cloud puffs.
 *
 * The puffs are blended over each other (normal alpha blending, no depth writes), so the result
 * depends on drawing order: drawn in buffer order, a far puff could paint over a near one and the
 * billows showed hard, wrongly layered edges. Their positions are computed in the vertex shader from
 * time; `cloudPuffPosition` repeats that formula on the CPU so the puffs can be sorted by distance
 * from the camera each frame and only the live ones drawn.
 */

/** Height scaling of the wind, as `windScaleAt` in the smoke vertex shader. */
export function windScaleAt(h: number): number {
  return Math.min(3.2, Math.max(1, Math.pow(Math.max(h, 10) / 10, 1 / 7)));
}

export interface CloudPuffs {
  /** Spawn positions, xyz per puff. */
  position: ArrayLike<number>;
  /** Initial velocities, xyz per puff. */
  vel: ArrayLike<number>;
  birth: ArrayLike<number>;
  life: ArrayLike<number>;
  buoy: ArrayLike<number>;
}

/**
 * World position of puff `i` at time `t`, written to `out`; false when the puff is not alive (the
 * shader draws it at size zero). Matches the cloud vertex shader: velocity decaying with drag,
 * buoyant lift, and wind scaled by the spawn height.
 */
export function cloudPuffPosition(out: [number, number, number], p: CloudPuffs, i: number, t: number, wx: number, wy: number, wz: number): boolean {
  const age = t - p.birth[i]!;
  if (age < 0 || age > p.life[i]!) return false;
  const k = (1 - Math.exp(-age * 0.9)) / 0.9;
  const y0 = p.position[i * 3 + 1]!;
  const w = windScaleAt(y0) * age;
  out[0] = p.position[i * 3]! + p.vel[i * 3]! * k + wx * w;
  out[1] = y0 + p.vel[i * 3 + 1]! * k + p.buoy[i]! * age + wy * w;
  out[2] = p.position[i * 3 + 2]! + p.vel[i * 3 + 2]! * k + wz * w;
  return true;
}

/** Puff indices fit in 16 bits; the distance takes the bits above them (exact up to 2^53). */
const ID_SPAN = 65536;
const DIST_STEPS_PER_M = 64;

/** Scratch space reused from frame to frame. */
export interface SortScratch {
  /** Distance (in 1/64 m) and puff index packed into one number, so the native sort needs no callback. */
  packed: Float64Array;
}

export function makeSortScratch(n: number): SortScratch {
  if (n > ID_SPAN) throw new RangeError(`at most ${ID_SPAN} puffs can be sorted, got ${n}`);
  return { packed: new Float64Array(n) };
}

/**
 * Writes the live puffs into `index`, farthest from the camera first, and returns how many there
 * are (the draw count).
 */
export function sortPuffsBackToFront(index: Uint16Array | Uint32Array, p: CloudPuffs, n: number, t: number, wind: readonly [number, number, number], cam: readonly [number, number, number], s: SortScratch): number {
  const pos: [number, number, number] = [0, 0, 0];
  let live = 0;
  for (let i = 0; i < n; i++) {
    if (!cloudPuffPosition(pos, p, i, t, wind[0], wind[1], wind[2])) continue;
    const dx = pos[0] - cam[0];
    const dy = pos[1] - cam[1];
    const dz = pos[2] - cam[2];
    const dist = Math.min(1e9, Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * DIST_STEPS_PER_M));
    s.packed[live++] = dist * ID_SPAN + i;
  }
  const sorted = s.packed.subarray(0, live).sort();
  // Ascending distance: write it out from the far end.
  for (let k = 0; k < live; k++) index[k] = sorted[live - 1 - k]! % ID_SPAN;
  return live;
}
