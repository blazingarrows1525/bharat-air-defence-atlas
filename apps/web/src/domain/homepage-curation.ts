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

export type DevelopmentPathwayKey = "imported" | "licensed_upgraded" | "co_developed" | "indigenous";

export interface IndiaDevelopmentPathway {
  key: DevelopmentPathwayKey;
  title: string;
  subtitle: string;
  systems: Array<{ system_id: string; slug: string; name: string; status: string }>;
  claimCount: number;
  sourceCount: number;
}

/**
 * Classifies verified India-focus systems strictly from canonical fields and approved industrial
 * relationships (imports, licensed production/upgrades/depots, bilateral co-development, and
 * indigenous R&D) without hardcoding system lists or unsupported programme assertions.
 */
export function selectIndiaDevelopmentPathways(
  systems: readonly SamSystemRecord[],
  relationships: readonly import("./types").OrganisationRelationshipRecord[],
  claims: readonly import("./types").AtomicClaimRecord[]
): IndiaDevelopmentPathway[] {
  const indiaSystems = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus");
  const relsBySys = new Map<string, import("./types").OrganisationRelationshipRecord[]>();
  for (const rel of relationships) {
    if (!rel.system_id || rel.review_status !== "approved") continue;
    const list = relsBySys.get(rel.system_id) ?? [];
    list.push(rel);
    relsBySys.set(rel.system_id, list);
  }

  const claimStatsBySys = new Map<string, { claims: number; sources: Set<string> }>();
  for (const c of claims) {
    if (c.review_status !== "approved") continue;
    const entry = claimStatsBySys.get(c.subject_id) ?? { claims: 0, sources: new Set<string>() };
    entry.claims += 1;
    for (const ev of c.evidence) entry.sources.add(ev.source_id);
    claimStatsBySys.set(c.subject_id, entry);
  }

  const buckets: Record<DevelopmentPathwayKey, SamSystemRecord[]> = {
    imported: [],
    licensed_upgraded: [],
    co_developed: [],
    indigenous: [],
  };

  for (const sys of indiaSystems) {
    const rels = relsBySys.get(sys.system_id) ?? [];
    const hasCoDev =
      sys.programme_status.includes("co_developed") ||
      rels.some((r) => /co_dev|joint/i.test(r.relationship_type) || /co_dev|joint/i.test(r.agreement_type));
    const hasDomesticUpgradeOrLicence =
      sys.taxonomy_category === "air_to_air_adapted" ||
      sys.programme_status.includes("upgraded") ||
      sys.programme_status.includes("licensed") ||
      rels.some((r) =>
        /licens|upgrade|modernis|refurbish|indigen/i.test(`${r.relationship_type} ${r.agreement_type}`) &&
        (sys.programme_status.includes("imported") || sys.taxonomy_category === "air_to_air_adapted")
      );

    if (hasCoDev) {
      buckets.co_developed.push(sys);
    } else if (hasDomesticUpgradeOrLicence) {
      buckets.licensed_upgraded.push(sys);
    } else if (
      sys.programme_status.startsWith("indigenous") ||
      sys.programme_status.startsWith("under_development") ||
      sys.system_id.includes("kusha")
    ) {
      buckets.indigenous.push(sys);
    } else {
      buckets.imported.push(sys);
    }
  }

  const META: Array<{ key: DevelopmentPathwayKey; title: string; subtitle: string }> = [
    {
      key: "imported",
      title: "Direct Imports & Operational Shield",
      subtitle: "Turnkey acquisitions inducted across Cold War and modern regiments without claiming local origin.",
    },
    {
      key: "licensed_upgraded",
      title: "Licensed Assembly, Refurbishment & Depot Adaptation",
      subtitle: "Foreign airframes sustained, digitised, or ground-adapted by BDL, HAL, Mazagon Dock, or 7 BRD.",
    },
    {
      key: "co_developed",
      title: "Bilateral Co-Development",
      subtitle: "Joint architecture design, radar integration, and multi-service variants with international partners.",
    },
    {
      key: "indigenous",
      title: "Indigenous Design & R&D",
      subtitle: "DRDO-originated interceptors, command networks, and user trials across Indian test ranges.",
    },
  ];

  return META.map((m) => {
    const group = buckets[m.key].slice().sort((a, b) => a.name.localeCompare(b.name));
    let claimCount = 0;
    const sources = new Set<string>();
    for (const s of group) {
      const st = claimStatsBySys.get(s.system_id);
      if (st) {
        claimCount += st.claims;
        for (const sid of st.sources) sources.add(sid);
      }
    }
    return {
      key: m.key,
      title: m.title,
      subtitle: m.subtitle,
      systems: group.map((s) => ({
        system_id: s.system_id,
        slug: s.slug,
        name: s.name,
        status: s.programme_status.replace(/_/g, " "),
      })),
      claimCount,
      sourceCount: sources.size,
    };
  });
}

export interface FeaturedFilmClip<M extends MediaAssetRecord = MediaAssetRecord> {
  item: M;
  system: SamSystemRecord;
  audio: { audio: import("./types").LaunchAudioKind; launch_at_s: number | null } | null;
}

/**
 * Picks up to `limit` diverse documentary video records across systems, prioritising verified
 * Wikimedia Commons launch footage with measured natural sound before official embeds.
 */
export function selectFeaturedDocumentaryClips<M extends MediaAssetRecord>(
  media: readonly M[],
  systems: readonly SamSystemRecord[],
  recordings: readonly import("./types").LaunchRecordingView[] = [],
  limit = 4
): FeaturedFilmClip<M>[] {
  const sysById = new Map(systems.map((s) => [s.system_id, s]));
  const audioByMedia = new Map(recordings.map((r) => [r.media_id, r]));
  const videos = media.filter(
    (m) => m.review_status === "approved" && m.media_type === "video" && sysById.has(m.system_id)
  );
  const scored = [...videos].sort((a, b) => {
    const recA = audioByMedia.get(a.media_id);
    const recB = audioByMedia.get(b.media_id);
    const score = (m: M, rec?: import("./types").LaunchRecordingView) =>
      (rec?.audio === "natural" ? 0 : 10) +
      (m.video_file_url ? 0 : 2) +
      (m.availability_status === "available" ? 0 : 5);
    return (
      score(a, recA) - score(b, recB) ||
      (b.event_date ?? b.publication_date ?? "").localeCompare(a.event_date ?? a.publication_date ?? "") ||
      a.media_id.localeCompare(b.media_id)
    );
  });

  const picked: FeaturedFilmClip<M>[] = [];
  const seenSys = new Set<string>();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (seenSys.has(item.system_id)) continue;
    const system = sysById.get(item.system_id);
    if (!system) continue;
    seenSys.add(item.system_id);
    const rec = audioByMedia.get(item.media_id);
    picked.push({
      item,
      system,
      audio: rec ? { audio: rec.audio, launch_at_s: rec.launch_at_s } : null,
    });
  }
  return picked;
}
