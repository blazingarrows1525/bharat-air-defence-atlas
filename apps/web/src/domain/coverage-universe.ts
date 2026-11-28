import type {
  CandidateRegisterEntry,
  CountryProfileRecord,
  CoverageHeatmapCell,
  CoverageUniverseRecord,
  HeatmapCellState,
  ResearchGapRecord,
  SamSystemRecord,
  TimelineEventRecord,
} from "./types";

function inferSystemPrimaryDecade(
  system: SamSystemRecord,
  events: TimelineEventRecord[]
): number {
  const sysEvents = events
    .filter((e) => e.system_id === system.system_id && /^\d{4}/.test(e.event_date))
    .map((e) => Number(e.event_date.slice(0, 4)));
  const earliestYear = sysEvents.length > 0 ? Math.min(...sysEvents) : 2020;
  return Math.floor(earliestYear / 10) * 10;
}

function classifyCellState(input: {
  verifiedCount: number;
  candidateCount: number;
  gapCount: number;
}): HeatmapCellState {
  if (input.verifiedCount > 0) return "verified";
  if (input.candidateCount > 0) return "candidate_only";
  if (input.gapCount > 0) return "gap_documented";
  return "no_known_candidate";
}

/**
 * Projects versioned CoverageUniverse matrices across approved verified systems,
 * unverified candidate backlog, and explicit ResearchGap records without ever
 * coercing unknown/unresearched slots to zero capability or absence of real systems.
 */
export function buildCoverageHeatmaps(input: {
  universe: CoverageUniverseRecord;
  countries: CountryProfileRecord[];
  systems: SamSystemRecord[];
  events: TimelineEventRecord[];
  candidates: CandidateRegisterEntry[];
  gaps: ResearchGapRecord[];
}): {
  countryByDecade: CoverageHeatmapCell[];
  categoryByDecade: CoverageHeatmapCell[];
} {
  const sysMap = new Map(input.systems.map((s) => [s.system_id, s]));
  const sysDecades = new Map(
    input.systems.map((s) => [s.system_id, inferSystemPrimaryDecade(s, input.events)])
  );

  const countryByDecade: CoverageHeatmapCell[] = [];
  for (const country of input.countries.filter((c) => c.in_coverage_universe)) {
    const linkedSystems = country.origin_or_joint_system_ids
      .map((id) => sysMap.get(id))
      .filter((s): s is SamSystemRecord => Boolean(s));

    for (const decade of input.universe.decades) {
      const decSystems = linkedSystems.filter((s) => sysDecades.get(s.system_id) === decade);
      const decGaps = input.gaps.filter(
        (g) =>
          g.country_id === country.country_id &&
          (g.decade_start === null || (decade >= g.decade_start && decade <= (g.decade_end ?? decade)))
      );
      const candidateMatches =
        country.country_id === "country_ind" && decade >= 1980
          ? input.candidates.filter(
              (c) => !c.status.startsWith("verified_published") && c.candidateId !== "ctx_iadws"
            ).length
          : 0;

      const state = classifyCellState({
        verifiedCount: decSystems.length,
        candidateCount: decade >= 2020 ? candidateMatches : 0,
        gapCount: decGaps.length,
      });

      countryByDecade.push({
        row_key: country.country_id,
        row_label: country.name,
        decade,
        cell_state: state,
        verified_count: decSystems.length,
        candidate_count: decade >= 2020 ? candidateMatches : 0,
        gap_count: decGaps.length,
        verified_system_slugs: decSystems.map((s) => s.slug),
        gap_ids: decGaps.map((g) => g.gap_id),
        denominator_note: `${input.universe.version} · cut-off ${input.universe.data_cutoff}`,
      });
    }
  }

  const categoryByDecade: CoverageHeatmapCell[] = [];
  for (const cat of input.universe.categories) {
    const catLabel = cat.replace(/_/g, " ");
    const catSystems = input.systems.filter(
      (s) => s.taxonomy_category === cat || s.secondary_taxonomy === cat
    );
    const catCandidates = input.candidates.filter(
      (c) =>
        !c.status.startsWith("verified_published") &&
        c.candidateId !== "ctx_iadws" &&
        c.taxonomy.includes(cat)
    );

    for (const decade of input.universe.decades) {
      const decSystems = catSystems.filter((s) => sysDecades.get(s.system_id) === decade);
      const decGaps = input.gaps.filter(
        (g) =>
          g.category === cat &&
          (g.decade_start === null || (decade >= g.decade_start && decade <= (g.decade_end ?? decade)))
      );
      const candCount = decade >= 2020 ? catCandidates.length : 0;

      categoryByDecade.push({
        row_key: cat,
        row_label: catLabel,
        decade,
        cell_state: classifyCellState({
          verifiedCount: decSystems.length,
          candidateCount: candCount,
          gapCount: decGaps.length,
        }),
        verified_count: decSystems.length,
        candidate_count: candCount,
        gap_count: decGaps.length,
        verified_system_slugs: decSystems.map((s) => s.slug),
        gap_ids: decGaps.map((g) => g.gap_id),
        denominator_note: `${input.universe.version} · ${catLabel}`,
      });
    }
  }

  return { countryByDecade, categoryByDecade };
}
