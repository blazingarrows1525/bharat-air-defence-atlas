/**
 * Realism slice S4: near-field launch-site relief (generic and illustrative; no real site). The
 * ground is flat at the pad, rolls gently beyond it, and returns to zero at the patch edge so it
 * meets the far ground plane without a step. Deterministic: the same ground on every visit.
 */
export type SceneryBiome = "proving_ground" | "coastal_range" | "scrubland" | "highland" | "exhibition_apron";

export const PATCH_HALF = 600;
export const PAD_FLAT_R = 60;

/** Relief amplitude (metres) and feature size per biome; the tarmac apron stays flat. */
export const RELIEF: Record<SceneryBiome, { amp: number; scale: number }> = {
  proving_ground: { amp: 2.4, scale: 85 },
  coastal_range: { amp: 2.0, scale: 70 },
  scrubland: { amp: 4.0, scale: 80 },
  highland: { amp: 9.0, scale: 120 },
  exhibition_apron: { amp: 0, scale: 1 },
};

function hash(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function smoothstep(x: number, edge0: number, edge1: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Smooth value noise in [0, 1] on a unit grid. */
export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const h = (a: number, b: number) => hash(a * 157.31 + b * 311.7);
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * sx;
  const b = h(ix, iz + 1) + (h(ix + 1, iz + 1) - h(ix, iz + 1)) * sx;
  return a + (b - a) * sz;
}

/** Ground height of the near-field patch at (x, z) metres from the launcher. */
export function terrainHeight(env: SceneryBiome, x: number, z: number): number {
  const { amp, scale } = RELIEF[env];
  if (amp === 0) return 0;
  const r = Math.hypot(x, z);
  const flat = smoothstep(r, PAD_FLAT_R, PAD_FLAT_R * 3);
  const edge = 1 - smoothstep(Math.max(Math.abs(x), Math.abs(z)), PATCH_HALF * 0.75, PATCH_HALF);
  const n =
    0.55 * valueNoise(x / scale, z / scale) +
    0.3 * valueNoise(x / (scale * 0.45), z / (scale * 0.45)) +
    0.15 * valueNoise(x / (scale * 0.2), z / (scale * 0.2));
  return amp * n * flat * edge;
}

/**
 * Slice S5: whether a launch throws a ground-hugging exhaust cloud. Only land launches whose motor
 * lights within 30 m of the ground do: a cold-launched round that ignites higher up, a ship, and a
 * shoulder-fired tube do not.
 */
export const GROUND_CLOUD_MAX_IGNITION_M = 30;
export function groundCloudApplies(platform: string, ignitionHeightM: number): boolean {
  const naval = platform === "vertical_naval" || platform === "inclined_naval";
  return !naval && platform !== "shoulder" && ignitionHeightM < GROUND_CLOUD_MAX_IGNITION_M;
}
