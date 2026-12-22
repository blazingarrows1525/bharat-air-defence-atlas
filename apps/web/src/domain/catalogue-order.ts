import type { SamSystemRecord } from "./types";

/** India's systems first, then the comparators; each keeps the archive's own order. */
export function catalogueOrder<S extends Pick<SamSystemRecord, "atlas_scope">>(systems: readonly S[]): S[] {
  const comparator = (s: S) => s.atlas_scope === "global_comparator";
  return [...systems.filter((s) => !comparator(s)), ...systems.filter(comparator)];
}
