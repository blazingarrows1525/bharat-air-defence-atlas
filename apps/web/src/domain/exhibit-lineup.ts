/**
 * P3: every catalogued round of the atlas side by side at true relative scale, and the rounds the
 * home page's exhibit hero shows.
 *
 * Only rounds whose length is cited (a missile fact, or its variant's verified specification)
 * stand in the line-up: a drawing at a guessed size would turn "not publicly verified" into a
 * number. Rounds without a cited length are returned separately so the page can name them.
 */
import type { AirframeSpec, SpecConfidence } from "./airframe-spec";
import { roundDims } from "./exhibit-airframe";
import type { MissileTypeView, SamSystemRecord, SilhouetteType, VariantRecord } from "./types";

export type LineupGroup = "service" | "trials" | "heritage" | "unconfirmed" | "comparator";

export const LINEUP_GROUP_LABEL: Record<LineupGroup, string> = {
  service: "In or entering service",
  trials: "Trials and planned",
  heritage: "Retired or cancelled",
  unconfirmed: "Round not confirmed",
  comparator: "Global comparators",
};

const STATUS_GROUP: Record<string, LineupGroup> = {
  in_indian_service: "service",
  reported_indian_service: "service",
  contracted: "service",
  indian_trials: "trials",
  planned: "trials",
  retired_from_indian_service: "heritage",
  cancelled: "heritage",
  family_round_unconfirmed: "unconfirmed",
  global_comparator: "comparator",
};

export interface LineupRef {
  claimId: string | null;
  sourceId: string | null;
}

export interface LineupRound {
  missileId: string;
  name: string;
  systemSlug: string;
  systemName: string;
  silhouette: SilhouetteType;
  status: string;
  group: LineupGroup;
  lengthM: number;
  diameterM: number;
  diameterDocumented: boolean;
  /** The record the length rests on; null when it comes from the variant's verified specification. */
  lengthRef: LineupRef | null;
  /** The researched exterior (airframes.json); null draws the class-typical shape. */
  airframe: AirframeSpec | null;
  /** How the drawn exterior is known. */
  confidence: SpecConfidence;
}

export interface LineupEntry {
  system: Pick<SamSystemRecord, "system_id" | "slug" | "name" | "atlas_scope" | "schematic_profile">;
  missiles: readonly MissileTypeView[];
  variants: readonly VariantRecord[];
}

export interface Lineup {
  /** Rounds with a cited length, longest first. */
  rounds: LineupRound[];
  /** Rounds whose length is not publicly verified: named, never drawn. */
  unmeasured: Array<{ missileId: string; name: string; systemSlug: string; systemName: string }>;
}

function lengthRefOf(m: MissileTypeView): LineupRef | null {
  const fact = m.facts.find((f) => f.key === "length_mm" && typeof f.value === "number" && f.value > 0);
  if (!fact) return null;
  return { claimId: fact.claim_id ?? null, sourceId: fact.source_id ?? null };
}

/**
 * Rounds longest first. India-focus rounds only by default; /compare also stands the global
 * comparators it is comparing beside them, in their own group.
 */
export function buildLineup(entries: readonly LineupEntry[], opts: { includeComparators?: boolean } = {}): Lineup {
  const rounds: LineupRound[] = [];
  const unmeasured: Lineup["unmeasured"] = [];
  for (const { system, missiles, variants } of entries) {
    if ((system.atlas_scope ?? "india_focus") !== "india_focus" && !opts.includeComparators) continue;
    const silhouette: SilhouetteType = system.schematic_profile?.silhouette_type ?? "two_stage_command";
    for (const m of missiles) {
      const dims = roundDims(m, silhouette, variants);
      if (!dims.lengthDocumented) {
        unmeasured.push({ missileId: m.missile_id, name: m.name, systemSlug: system.slug, systemName: system.name });
        continue;
      }
      rounds.push({
        missileId: m.missile_id,
        name: m.name,
        systemSlug: system.slug,
        systemName: system.name,
        silhouette,
        status: m.status,
        group: STATUS_GROUP[m.status] ?? "unconfirmed",
        lengthM: dims.lengthM,
        diameterM: dims.diameterM,
        diameterDocumented: dims.diameterDocumented,
        lengthRef: lengthRefOf(m),
        airframe: m.airframe ?? null,
        confidence: m.airframe?.confidence ?? "class_typical",
      });
    }
  }
  rounds.sort((a, b) => b.lengthM - a.lengthM || a.name.localeCompare(b.name));
  unmeasured.sort((a, b) => a.name.localeCompare(b.name));
  return { rounds, unmeasured };
}

/** The hero opens on these rounds, in this order, when they qualify. */
export const HERO_PREFERENCE = [
  "msl_akash_mk1",
  "msl_qrsam",
  "msl_vlsrsam",
  "msl_barak8",
  "msl_v750",
  "msl_akash_ng",
  "msl_vshorads",
] as const;

/**
 * Rounds fit to stand as the hero exhibit: a researched exterior (documented or read from
 * photographs, not class-typical) and a cited length. Preferred rounds first, then the rest by
 * length, at most `limit`.
 */
export function selectHeroRounds(rounds: readonly LineupRound[], limit = 6): LineupRound[] {
  const fit = rounds.filter((r) => r.airframe !== null && r.confidence !== "class_typical");
  const rank = (r: LineupRound) => {
    const i = (HERO_PREFERENCE as readonly string[]).indexOf(r.missileId);
    return i < 0 ? HERO_PREFERENCE.length : i;
  };
  return [...fit].sort((a, b) => rank(a) - rank(b) || b.lengthM - a.lengthM).slice(0, limit);
}

/** "5.87 m" (two decimals under 10 m, one above). */
export function formatMetres(m: number): string {
  return `${m < 10 ? m.toFixed(2) : m.toFixed(1)} m`;
}

export const CONFIDENCE_LABEL: Record<SpecConfidence, string> = {
  documented: "Exterior documented",
  photo_read: "Exterior read from photographs",
  class_typical: "Class-typical exterior",
};
