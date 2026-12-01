import { sanitizeExternalUrl } from "./invariants";
import type { MediaAssetRecord, MediaEvidenceRole } from "./types";

/**
 * Presentation rules for choosing a documentary still to lead a page (dossier or homepage hero).
 *
 * Non-fabrication contract:
 * - Only canonical media records are eligible; this function never synthesises imagery.
 * - Only approved, `available` stills with a thumbnail, rights status, attribution and
 *   evidentiary boundaries qualify.
 * - `other` (e.g. contract-signing ceremony photos that do not depict the system) and
 *   `combat_claim` are never promoted to a hero position.
 * - When nothing qualifies the caller receives `null` and must render an honest empty state.
 */
export const HERO_ROLE_PRIORITY: readonly MediaEvidenceRole[] = [
  "launch_test",
  "flight_test",
  "exercise",
  "induction",
  "historical",
  "static_display",
  "illustration",
] as const;

const HERO_STILL_TYPES = new Set<MediaAssetRecord["media_type"]>(["image", "diagram"]);

export function isHeroEligibleStill(item: MediaAssetRecord): boolean {
  return (
    HERO_STILL_TYPES.has(item.media_type) &&
    item.availability_status === "available" &&
    item.review_status === "approved" &&
    HERO_ROLE_PRIORITY.includes(item.evidence_role) &&
    Boolean(item.thumbnail_url && sanitizeExternalUrl(item.thumbnail_url)) &&
    Boolean(item.rights_status?.trim()) &&
    Boolean(item.attribution?.trim()) &&
    Boolean(item.what_it_shows?.trim()) &&
    Boolean(item.what_it_does_not_prove?.trim())
  );
}

function mediaSortDate(item: MediaAssetRecord): string {
  return item.event_date ?? item.publication_date ?? "";
}

/**
 * A hero should show the missile system itself. Stills tagged as a command post or
 * fire-control radar rank below launchers, launches and untagged stills, so they lead a
 * page only when nothing else qualifies.
 */
function heroSubjectRank(item: MediaAssetRecord): number {
  return item.depicts === "command_post" || item.depicts === "fire_control_radar" ? 1 : 0;
}

/**
 * Deterministic ordering: subject rank, then evidence-role priority, then most recent
 * event/publication date, then media_id as a stable tiebreaker.
 */
export function selectHeroStill<T extends MediaAssetRecord>(media: readonly T[]): T | null {
  const eligible = media.filter(isHeroEligibleStill);
  if (eligible.length === 0) return null;

  const sorted = [...eligible].sort((a, b) => {
    const subjectDelta = heroSubjectRank(a) - heroSubjectRank(b);
    if (subjectDelta !== 0) return subjectDelta;
    const roleDelta =
      HERO_ROLE_PRIORITY.indexOf(a.evidence_role) - HERO_ROLE_PRIORITY.indexOf(b.evidence_role);
    if (roleDelta !== 0) return roleDelta;
    const dateDelta = mediaSortDate(b).localeCompare(mediaSortDate(a));
    if (dateDelta !== 0) return dateDelta;
    return a.media_id.localeCompare(b.media_id);
  });

  return sorted[0] ?? null;
}

const RIGHTS_TOKEN_LABELS: Record<string, string> = {
  godl_india_or_goi_open: "GODL-India / GoI open data",
  official_gov_youtube_embed: "Official GoI channel embed",
  youtube_standard_embed_allowed: "Publisher-permitted embed",
  public_domain: "Public domain",
};

/** Formats canonical snake_case rights tokens; free-text licence labels are shown verbatim. */
export function formatRightsStatusLabel(rights: string): string {
  return RIGHTS_TOKEN_LABELS[rights] ?? rights;
}

/** Human-readable date line that keeps depicted-event date and publication date distinct. */
export function formatMediaDateLine(item: Pick<MediaAssetRecord, "event_date" | "publication_date">): string {
  if (item.event_date && item.publication_date && item.event_date !== item.publication_date) {
    return `Event ${item.event_date} · Published ${item.publication_date}`;
  }
  if (item.event_date) return `Event ${item.event_date}`;
  if (item.publication_date) return `Published ${item.publication_date}`;
  return "Date not publicly verified";
}
