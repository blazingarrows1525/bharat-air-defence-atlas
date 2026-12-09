/**
 * P2-8: pure helpers behind the home page's effects, kept here so they are unit-tested.
 */

export type SkyTime = "dawn" | "day" | "dusk" | "night";
export const SKY_ORDER: readonly SkyTime[] = ["dawn", "day", "dusk", "night"];

/**
 * Sky weights for scroll progress p in [0, 1]: dawn at 0, day at 1/3, dusk at 2/3, night at 1,
 * cross-fading linearly between neighbours. Weights sum to 1.
 */
export function skyMixAt(p: number): { weights: Record<SkyTime, number>; dominant: SkyTime } {
  const x = Math.min(1, Math.max(0, p)) * (SKY_ORDER.length - 1);
  const i = Math.min(SKY_ORDER.length - 2, Math.floor(x));
  const f = x - i;
  const weights: Record<SkyTime, number> = { dawn: 0, day: 0, dusk: 0, night: 0 };
  weights[SKY_ORDER[i]!] = 1 - f;
  weights[SKY_ORDER[i + 1]!] = f;
  return { weights, dominant: f < 0.5 ? SKY_ORDER[i]! : SKY_ORDER[i + 1]! };
}

/**
 * Photo trail: emit a new photograph only after the pointer has travelled this far (px) since
 * the last one, so a fast flick and a slow crawl leave the same spacing.
 */
export const TRAIL_SPACING_PX = 120;
export const TRAIL_MAX = 6;

export interface TrailState {
  lastX: number | null;
  lastY: number | null;
  next: number;
}

/** Returns the index of the photograph to place at (x, y), or null when it is too soon. */
export function trailStep(state: TrailState, x: number, y: number, count: number): number | null {
  if (count === 0) return null;
  if (state.lastX !== null && state.lastY !== null && Math.hypot(x - state.lastX, y - state.lastY) < TRAIL_SPACING_PX) return null;
  state.lastX = x;
  state.lastY = y;
  const i = state.next % count;
  state.next = i + 1;
  return i;
}

/**
 * Follow text: how far (px) a word leans toward the pointer. At most `max` px, fading to zero
 * at `radius` px from the word's centre.
 */
export function followOffset(dx: number, dy: number, max = 3, radius = 240): [number, number] {
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= radius) return [0, 0];
  const k = (max * (1 - d / radius)) / d;
  return [dx * k, dy * k];
}

/** Ledger: the URL hash for a decade's page, such as "#decade-1990". */
export function ledgerHash(decade: number): string {
  return `#decade-${decade}`;
}

/** Ledger: the decade page for a URL hash such as "#decade-1990", or the first page. */
export function ledgerIndexFromHash(hash: string, decades: readonly number[]): number {
  const m = /^#decade-(\d{4})$/.exec(hash);
  if (!m) return 0;
  const i = decades.indexOf(Number(m[1]));
  return i >= 0 ? i : 0;
}
