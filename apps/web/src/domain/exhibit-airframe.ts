/**
 * Slices F10–F11: the documented length and diameter of each round, for the procedural 3D exhibit
 * and the launch simulator. Shapes come from the round's airframe spec (airframe-spec.ts); this
 * module only decides how long and how thick it is, and whether those figures are cited.
 * Nothing here is a scan or CAD model.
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

/** Class-typical size by missile class, used when a round's own length is not documented. */
export const CLASS_HINT_DEFAULTS: Record<"manpads" | "short" | "medium" | "long", { lengthM: number; diameterM: number }> = {
  manpads: { lengthM: 1.6, diameterM: 0.072 },
  short: { lengthM: 3.0, diameterM: 0.17 },
  medium: { lengthM: 5.0, diameterM: 0.3 },
  long: { lengthM: 7.0, diameterM: 0.5 },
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
 * One round's proportions: length from its cited fact, else its variant's verified spec; diameter
 * from its cited fact, else the class-typical slenderness applied to the length. With no length at
 * all, the class-typical size is used and flagged.
 */
export function roundDims(
  m: MissileTypeView | null,
  silhouette: SilhouetteType,
  variants: readonly VariantRecord[] = [],
): AirframeDims {
  const sil = SILHOUETTE_DEFAULTS[silhouette];
  const def = m?.class_hint && m.class_hint in CLASS_HINT_DEFAULTS ? { ...CLASS_HINT_DEFAULTS[m.class_hint as keyof typeof CLASS_HINT_DEFAULTS], stages: sil.stages } : sil;
  const fineness = def.lengthM / def.diameterM;
  const len = m ? (missileFact(m, "length_mm") ?? variantLength(variants, m)) : null;
  const dia = m ? missileFact(m, "diameter_mm") : null;
  const stages = m?.stages ?? (m?.airframe?.booster ? 2 : def.stages);
  if (!len) {
    return {
      lengthM: def.lengthM,
      diameterM: dia ? dia / 1000 : def.diameterM,
      stages,
      lengthDocumented: false,
      diameterDocumented: Boolean(dia),
      missileName: m?.name ?? null,
    };
  }
  const lengthM = len / 1000;
  return {
    lengthM,
    diameterM: dia ? dia / 1000 : lengthM / fineness,
    stages,
    lengthDocumented: true,
    diameterDocumented: Boolean(dia),
    missileName: m?.name ?? null,
  };
}

/** The first round with a cited length (the F10 exhibit rule), else the class-typical size. */
export function airframeDims(
  missiles: readonly MissileTypeView[],
  silhouette: SilhouetteType,
  variants: readonly VariantRecord[] = [],
): AirframeDims {
  for (const m of missiles) {
    const d = roundDims(m, silhouette, variants);
    if (d.lengthDocumented) return d;
  }
  const def = SILHOUETTE_DEFAULTS[silhouette];
  return { ...def, lengthDocumented: false, diameterDocumented: false, missileName: null };
}
