/**
 * P2-4: the launch stage's default scenery, chosen from the archive's own record of where a
 * system was fired or serves, never from its name. The scene stays a generic biome: no place
 * named in a claim is drawn or shown, and the page cites the claims behind the choice.
 */
export type SiteBiome = "proving_ground" | "coastal_range" | "scrubland" | "highland" | "naval_deck";

/**
 * Evidence patterns per biome; order breaks ties. Words that describe a target or threat (for
 * example a "high-altitude threat" or "sea-skimming missiles") are deliberately not evidence of
 * where a system was fired.
 */
const PATTERNS: Array<{ biome: Exclude<SiteBiome, "naval_deck">; re: RegExp; why: string }> = [
  { biome: "highland", re: /\b(ladakh|himalaya\w*|mountain\w*)\b|>\s*4,?500\s*m|\bhigh[- ]altitude (trials|terrain|area|deployment|firings?)\b/i, why: "high-altitude firing or service" },
  { biome: "coastal_range", re: /\b(ITR|chandipur|integrated test range|abdul kalam island|wheeler island|suryalanka|off the coast|coastal range)\b/i, why: "firings at a coastal test range" },
  { biome: "proving_ground", re: /\b(pokhran|desert|thar|rajasthan|field firing range)\b/i, why: "firings or service in desert country" },
];

export interface BiomeChoice {
  biome: SiteBiome;
  /** Claims that support the choice (empty when nothing in the archive says where it was fired). */
  claimIds: string[];
  /** Plain reason, without naming the place. */
  why: string;
}

export function biomeFromEvidence(claims: Array<{ claim_id: string; object_value: unknown; predicate?: string; review_status?: string }>, naval: boolean): BiomeChoice {
  if (naval) return { biome: "naval_deck", claimIds: [], why: "a ship launch" };
  const approved = claims.filter((c) => c.review_status === undefined || c.review_status === "approved");
  let best: { biome: Exclude<SiteBiome, "naval_deck">; ids: string[]; why: string } | null = null;
  for (const p of PATTERNS) {
    const ids = approved.filter((c) => p.re.test(`${c.predicate ?? ""} ${String(c.object_value ?? "")}`)).map((c) => c.claim_id);
    if (ids.length > 0 && (!best || ids.length > best.ids.length)) best = { biome: p.biome, ids, why: p.why };
  }
  if (best) return { biome: best.biome, claimIds: best.ids, why: best.why };
  return { biome: "proving_ground", claimIds: [], why: "no record in the archive of where it was fired, so a generic proving ground" };
}
