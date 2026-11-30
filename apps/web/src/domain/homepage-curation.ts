import { selectHeroStill } from "./media-presentation";
import type { EvidenceStatus, MediaAssetRecord, SamSystemRecord, TimelineEventRecord } from "./types";

/**
 * Deterministic, data-driven curation for the public homepage. Nothing here hardcodes record IDs:
 * every selection is derived from canonical systems, media and timeline events, so the homepage
 * updates when the corpus changes.
 */

const EVIDENCE_RANK: Record<EvidenceStatus, number> = {
  officially_documented: 0,
  corroborated: 1,
  reported: 2,
  claimed_disputed: 3,
  inferred: 4,
  unknown: 5,
  superseded: 6,
};

function eventYear(e: Pick<TimelineEventRecord, "event_date">): number {
  return Number.parseInt(e.event_date.slice(0, 4), 10);
}

export interface DecadeHighlight {
  decade: number;
  eventCount: number;
  highlight: TimelineEventRecord;
}

/**
 * One representative event per decade: strongest evidence status first, then earliest date,
 * then event_id. Superseded events are never chosen as highlights.
 */
export function selectDecadeHighlights(events: readonly TimelineEventRecord[]): DecadeHighlight[] {
  const byDecade = new Map<number, TimelineEventRecord[]>();
  for (const e of events) {
    const year = eventYear(e);
    if (!Number.isFinite(year)) continue;
    const decade = Math.floor(year / 10) * 10;
    const list = byDecade.get(decade) ?? [];
    list.push(e);
    byDecade.set(decade, list);
  }
  return [...byDecade.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([decade, list]) => {
      const candidates = list
        .filter((e) => e.evidence_status !== "superseded")
        .sort(
          (a, b) =>
            EVIDENCE_RANK[a.evidence_status] - EVIDENCE_RANK[b.evidence_status] ||
            a.event_date.localeCompare(b.event_date) ||
            a.event_id.localeCompare(b.event_id)
        );
      const highlight = candidates[0];
      return highlight ? [{ decade, eventCount: list.length, highlight }] : [];
    });
}

export interface EraExhibit<M extends MediaAssetRecord = MediaAssetRecord> {
  system: SamSystemRecord;
  still: M;
  firstYear: number;
}

/**
 * Picks a historically spread set of systems that each have a hero-eligible still: systems are
 * placed by the year of their earliest timeline event, the timeline span is cut into `limit`
 * equal eras, and each era contributes its earliest-documented system. Systems in
 * `excludeSystemIds` (e.g. the system already shown in the page hero) are skipped so the same
 * photograph is never shown twice on one page.
 */
export function selectEraExhibits<M extends MediaAssetRecord>(
  systems: readonly SamSystemRecord[],
  media: readonly M[],
  events: readonly TimelineEventRecord[],
  { limit = 4, excludeSystemIds = [] as readonly string[] } = {}
): EraExhibit<M>[] {
  const firstYearBySystem = new Map<string, number>();
  for (const e of events) {
    const y = eventYear(e);
    if (!Number.isFinite(y)) continue;
    const prev = firstYearBySystem.get(e.system_id);
    if (prev === undefined || y < prev) firstYearBySystem.set(e.system_id, y);
  }

  const pool: EraExhibit<M>[] = [];
  for (const system of systems) {
    if (excludeSystemIds.includes(system.system_id)) continue;
    const firstYear = firstYearBySystem.get(system.system_id);
    if (firstYear === undefined) continue;
    const still = selectHeroStill(media.filter((m) => m.system_id === system.system_id));
    if (still) pool.push({ system, still, firstYear });
  }
  if (pool.length === 0 || limit <= 0) return [];

  pool.sort((a, b) => a.firstYear - b.firstYear || a.system.system_id.localeCompare(b.system.system_id));
  const minYear = pool[0]!.firstYear;
  const maxYear = pool[pool.length - 1]!.firstYear;
  const span = Math.max(1, maxYear - minYear + 1);

  const chosen: EraExhibit<M>[] = [];
  for (let i = 0; i < limit; i++) {
    const lo = minYear + (span * i) / limit;
    const hi = minYear + (span * (i + 1)) / limit;
    const pick = pool.find((p) => p.firstYear >= lo && p.firstYear < hi && !chosen.includes(p));
    if (pick) chosen.push(pick);
  }
  // Fill any empty eras with the next earliest unused systems so the section stays complete.
  for (const p of pool) {
    if (chosen.length >= limit) break;
    if (!chosen.includes(p)) chosen.push(p);
  }
  return chosen.sort((a, b) => a.firstYear - b.firstYear);
}
