import type {
  ArchiveContributionRecord,
  ArchiveContributionType,
  CorrectionSubmissionRecord,
  DatasetReleaseDiffMetric,
  DatasetReleaseDiffRecord,
  DatasetReleaseRecord,
  PublicContributionSummary,
  PublicCorrectionSummaryEntry,
  SamSystemRecord,
  SourceConflictRecord,
  TimelineAnomalyFinding,
  TimelineEventRecord,
} from "./types";

/**
 * Deterministic timeline and milestone consistency scanner (Section 12.1 #5).
 * Flags non-obvious historical boundaries (foreclosed TDs, conflicted dates,
 * AoN vs signed-contract stages, and imprecise year-level datings) strictly for
 * scholarly inspection without emitting inferred operational statuses.
 */
export function auditTimelineAnomalies(
  events: TimelineEventRecord[],
  systems: SamSystemRecord[],
  conflicts: SourceConflictRecord[]
): TimelineAnomalyFinding[] {
  const findings: TimelineAnomalyFinding[] = [];
  const systemMap = new Map(systems.map((s) => [s.system_id, s]));
  const conflictSet = new Set(conflicts.map((c) => c.conflict_id));

  for (const evt of events) {
    const sys = systemMap.get(evt.system_id);

    const evtConflicts = evt.conflict_ids ?? [];
    if (evtConflicts.length > 0) {
      const firstConflict = evtConflicts.find((id) => conflictSet.has(id)) ?? evtConflicts[0] ?? null;
      findings.push({
        anomaly_id: `anm_cnf_${evt.event_id}`,
        severity: "warning",
        category: "conflict_linked",
        system_id: evt.system_id,
        event_id: evt.event_id,
        title: evt.title,
        explanation: `Milestone intersects source conflict (${evtConflicts.join(", ")}); differing figures/dates must be inspected side-by-side.`,
        source_conflict_id: firstConflict,
      });
    }

    if (sys?.programme_status === "cancelled_closed" && evt.milestone_type === "cancellation") {
      findings.push({
        anomaly_id: `anm_closed_${evt.event_id}`,
        severity: "warning",
        category: "programme_foreclosure",
        system_id: evt.system_id,
        event_id: evt.event_id,
        title: evt.title,
        explanation: `${sys.name} concluded strictly as a foreclosed Technology Demonstrator (${evt.event_date}); must never be equated with operational induction.`,
        source_conflict_id: null,
      });
    }

    if (evt.milestone_type === "approval" && evt.milestone_status === "approved") {
      findings.push({
        anomaly_id: `anm_aon_${evt.event_id}`,
        severity: "info",
        category: "procurement_distinction",
        system_id: evt.system_id,
        event_id: evt.event_id,
        title: evt.title,
        explanation: `Approval/AoN milestone (${evt.event_date}) is tracked distinctly from signed procurement contracts and unit deliveries.`,
        source_conflict_id: null,
      });
    }

    if (evt.date_precision !== "day" && evt.date_precision !== "month") {
      findings.push({
        anomaly_id: `anm_prec_${evt.event_id}`,
        severity: "info",
        category: "precision_caveat",
        system_id: evt.system_id,
        event_id: evt.event_id,
        title: evt.title,
        explanation: `Recorded with '${evt.date_precision}' precision (${evt.event_date}); exact day-level archival primary date unavailable in cited record.`,
        source_conflict_id: null,
      });
    }
  }

  return findings;
}

const TRACKED_RELEASE_METRICS = [
  "systems",
  "variants",
  "sources",
  "claims",
  "timeline_events",
  "media_assets",
  "lineage_edges",
  "industry_links",
  "source_conflicts",
  "countries",
  "research_gaps",
  "glossary_terms",
  "museum_trails",
] as const;

/**
 * Computes transparent "What changed?" count deltas between consecutive
 * immutable DatasetRelease snapshots (Section 23.12 #2).
 */
export function buildReleaseChangelogDiffs(
  releases: DatasetReleaseRecord[]
): DatasetReleaseDiffRecord[] {
  const diffs: DatasetReleaseDiffRecord[] = [];
  for (let i = 0; i < releases.length - 1; i++) {
    const newer = releases[i]!;
    const older = releases[i + 1]!;
    const deltas: DatasetReleaseDiffMetric[] = [];

    for (const metric of TRACKED_RELEASE_METRICS) {
      const before = older.record_counts[metric] ?? 0;
      const after = newer.record_counts[metric] ?? 0;
      if (before !== after) {
        deltas.push({
          metric,
          before,
          after,
          delta: after - before,
        });
      }
    }

    diffs.push({
      from_release_id: older.release_id,
      to_release_id: newer.release_id,
      from_version: older.version,
      to_version: newer.version,
      deltas,
    });
  }
  return diffs;
}

/**
 * Builds PII-free public correction log preserving requester privacy by stripping
 * free-text notes, URLs, and contact metadata (Section 23.12 #6 & Privacy Policy).
 */
export function sanitizePublicCorrectionLog(
  corrections: CorrectionSubmissionRecord[]
): {
  entries: PublicCorrectionSummaryEntry[];
  counts: { total: number; pending: number; approved_noted: number; rejected: number };
} {
  let pending = 0;
  let approved_noted = 0;
  let rejected = 0;

  const entries: PublicCorrectionSummaryEntry[] = corrections.slice(0, 25).map((c) => {
    if (c.status === "approved_noted") approved_noted += 1;
    else if (c.status === "rejected") rejected += 1;
    else pending += 1;

    return {
      correction_id: c.correction_id,
      target_type: c.target_type,
      target_id: c.target_id,
      status: c.status,
      created_at: c.created_at,
    };
  });

  // Compute exact totals across all entries even if > 25 rows exist
  if (corrections.length > 25) {
    pending = 0;
    approved_noted = 0;
    rejected = 0;
    for (const c of corrections) {
      if (c.status === "approved_noted") approved_noted += 1;
      else if (c.status === "rejected") rejected += 1;
      else pending += 1;
    }
  }

  return {
    entries,
    counts: {
      total: corrections.length,
      pending,
      approved_noted,
      rejected,
    },
  };
}

/**
 * Produces strictly PII-free aggregate queue counts for quarantined consent-gated
 * community/archival contributions (never exposing contributor names, emails, URLs, or text).
 */
export function sanitizePublicContributionSummary(
  contributions: ArchiveContributionRecord[]
): PublicContributionSummary {
  let quarantined_pending = 0;
  let approved_for_research = 0;
  let declined = 0;
  const by_type: Record<ArchiveContributionType, number> = {
    oral_history: 0,
    archival_document_lead: 0,
    museum_photograph_offer: 0,
    veteran_memoir_citation: 0,
  };

  for (const item of contributions) {
    if (item.status === "approved_for_research") approved_for_research += 1;
    else if (item.status === "declined") declined += 1;
    else quarantined_pending += 1;

    by_type[item.contribution_type] = (by_type[item.contribution_type] ?? 0) + 1;
  }

  return {
    total: contributions.length,
    quarantined_pending,
    approved_for_research,
    declined,
    by_type,
  };
}
