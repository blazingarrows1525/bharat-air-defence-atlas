/**
 * Slice F10: proportions for the procedural 3D exterior exhibit.
 *
 * The exhibit is built from the documented length and diameter of the system's first catalogued
 * round that has both, so its slenderness is the real missile's. Shapes (nose ogive, fin
 * planforms, nozzle) are generic and the viewer says so. Nothing here is a scan or CAD model.
 */
import type { MissileTypeView, SilhouetteType, VariantRecord } from "./types";

export interface AirframeDims {
  lengthM: number;
  diameterM: number;
  stages: 1 | 2;
  /** Length from a cited missile fact or verified variant spec (as the launch simulator uses). */
  lengthDocumented: boolean;
  /** Diameter from a cited missile fact; otherwise derived from the class-typical slenderness. */
  diameterDocumented: boolean;
  /** The round the figures come from, when any is documented. */
  missileName: string | null;
}

/** Class-typical proportions when a figure is not documented. */
export const SILHOUETTE_DEFAULTS: Record<SilhouetteType, { lengthM: number; diameterM: number; stages: 1 | 2 }> = {
  two_stage_command: { lengthM: 6.0, diameterM: 0.4, stages: 2 },
  naval_twinstage: { lengthM: 6.0, diameterM: 0.38, stages: 2 },
  naval_short: { lengthM: 1.5, diameterM: 0.19, stages: 1 },
  vertical_launch_naval: { lengthM: 4.0, diameterM: 0.2, stages: 1 },
  manpads_tube: { lengthM: 1.6, diameterM: 0.072, stages: 1 },
};

function missileFact(m: MissileTypeView, key: "length_mm" | "diameter_mm"): number | null {
  const f = m.facts.find((x) => x.key === key);
  return f && typeof f.value === "number" && f.value > 0 ? f.value : null;
}

function variantLength(variants: readonly VariantRecord[], m: MissileTypeView): number | null {
  for (const v of variants) {
    if (m.variant_ids.length > 0 && !m.variant_ids.includes(v.variant_id)) continue;
    const spec = v.specs?.length_mm as { value?: unknown } | undefined;
    if (spec && typeof spec.value === "number" && spec.value > 0) return spec.value;
  }
  return null;
}

/**
 * Exhibit proportions, by the launch simulator's rule: length from the first round with a cited
 * length (missile fact, else its variant's verified spec); diameter from that round's fact, else the
 * class-typical slenderness applied to the documented length.
 */
export function airframeDims(
  missiles: readonly MissileTypeView[],
  silhouette: SilhouetteType,
  variants: readonly VariantRecord[] = [],
): AirframeDims {
  const def = SILHOUETTE_DEFAULTS[silhouette];
  const fineness = def.lengthM / def.diameterM;
  for (const m of missiles) {
    const len = missileFact(m, "length_mm") ?? variantLength(variants, m);
    if (!len) continue;
    const dia = missileFact(m, "diameter_mm");
    const lengthM = len / 1000;
    return {
      lengthM,
      diameterM: dia ? dia / 1000 : lengthM / fineness,
      stages: m.stages ?? def.stages,
      lengthDocumented: true,
      diameterDocumented: Boolean(dia),
      missileName: m.name,
    };
  }
  return { ...def, lengthDocumented: false, diameterDocumented: false, missileName: null };
}

export interface FinSpec {
  /** Radial span beyond the body surface. */
  span: number;
  /** Chord at the body (along the axis). */
  root: number;
  /** Chord at the tip. */
  tip: number;
  /** Leading-edge setback from root to tip. */
  sweep: number;
  /** Axial position of the root trailing edge. */
  y: number;
  /** Body radius at the fin root. */
  r: number;
}

export interface AirframeLayout {
  /** Display units per metre. */
  scale: number;
  r: number;
  rBooster: number;
  boosterLen: number;
  bodyLen: number;
  noseLen: number;
  /** Tail end of the airframe (negative y); the nose tip is at -tail. */
  tail: number;
  /** Sustainer body: from bodyStart to bodyStart + bodyLen (the nose sits above). */
  bodyStart: number;
  wings: FinSpec;
  tailFins: FinSpec;
  boosterFins: FinSpec | null;
}

/**
 * Lays the airframe out along +y, centred, at `displayLength` units long. Fineness ratio is
 * preserved; the nose is a tangent ogive no longer than 3.2 calibres or 28% of the sustainer.
 */
export function layoutAirframe(dims: AirframeDims, displayLength = 5.6): AirframeLayout {
  const scale = displayLength / dims.lengthM;
  const L = displayLength;
  const d = dims.diameterM * scale;
  const r = d / 2;
  const two = dims.stages === 2;
  const boosterLen = two ? L * 0.36 : 0;
  const sustainer = L - boosterLen;
  const noseLen = Math.min(sustainer * 0.28, d * 3.2);
  const bodyLen = sustainer - noseLen;
  const tail = -L / 2;
  const bodyStart = tail + boosterLen;
  const rBooster = two ? r * 1.45 : r;
  // Fin sizes scale with calibre but stay legible on very slender rounds (MANPADS).
  const vis = Math.max(d, L * 0.045);
  const wings: FinSpec = { span: vis * 0.75, root: bodyLen * 0.16, tip: bodyLen * 0.06, sweep: bodyLen * 0.07, y: bodyStart + bodyLen * 0.5, r };
  const tailFins: FinSpec = { span: vis * 0.95, root: bodyLen * 0.14, tip: bodyLen * 0.06, sweep: bodyLen * 0.06, y: bodyStart + bodyLen * 0.02, r };
  const boosterFins: FinSpec | null = two
    ? { span: vis * 1.45, root: boosterLen * 0.34, tip: boosterLen * 0.16, sweep: boosterLen * 0.12, y: tail + boosterLen * 0.04, r: rBooster }
    : null;
  return { scale, r, rBooster, boosterLen, bodyLen, noseLen, tail, bodyStart, wings, tailFins, boosterFins };
}
