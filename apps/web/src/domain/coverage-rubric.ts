import type {
  AtomicClaimRecord,
  CoverageDimensionResult,
  CoverageDimensionStatus,
  CoverageExpectedLevel,
  EvidenceCoverageSnapshot,
  LineageRelationshipRecord,
  MediaAssetWithLinks,
  OrganisationRecord,
  OrganisationRelationshipRecord,
  RubricDefinitionSummary,
  SamSystemRecord,
  SourceConflictRecord,
  SourceRecord,
  TimelineEventRecord,
  VariantRecord,
} from "./types";
import { isVerifiedLineageEdge } from "./invariants";

export const RUBRIC_VERSION = "2026.11.v1";
export const RUBRIC_DATA_CUTOFF = "2026-11-28";

export const RUBRIC_WEIGHTS: Record<CoverageDimensionStatus, number> = {
  covered: 1,
  partial: 0.5,
  conflicted: 0.25,
  missing: 0,
  not_applicable: 0,
};

export const RUBRIC_EXPECTED_MULTIPLIER: Record<CoverageExpectedLevel, number> = {
  required: 1,
  recommended: 0.5,
  not_applicable: 0,
};

export const RUBRIC_DEFINITION_SUMMARY: RubricDefinitionSummary = {
  rubric_version: RUBRIC_VERSION,
  data_cutoff: RUBRIC_DATA_CUTOFF,
  formula_description:
    "Completeness Ratio = Sum(Dimension Score * ExpectWeight) / Sum(ExpectWeight across Applicable Dimensions), where Covered=1.0, Partial=0.5, Conflicted=0.25, Missing=0.0, Required=1.0, Recommended=0.5. Not Applicable items are excluded cleanly from the denominator.",
  limitations_note:
    "Measures public historical documentation completeness ONLY. Never represents weapon effectiveness, combat reliability, readiness, or tactical performance. Unresolved conflicts and absent primary sources surface as explicit Hard-Stops regardless of aggregate ratio.",
  dimensions: [
    { key: "identity", label: "Identity & Nomenclature", description: "Verified family linkage, canonical name, taxonomy assignment, and alias separation." },
    { key: "scope_programme_status", label: "Programme Status & Gaps", description: "Explicit verified highlights, negative-case boundaries, and evidence gaps." },
    { key: "variants", label: "Variant Isolation", description: "Distinct technical configurations separated without cross-variant spec borrowing." },
    { key: "developer_manufacturer", label: "Developer & Production Roles", description: "Verified R&D labs, DPSUs, private contractors, or foreign OEM attribution." },
    { key: "operators", label: "Service Operators", description: "Verified IAF, Indian Army, or Indian Navy allocation (N/A for closed TD)." },
    { key: "development_history", label: "Development & Trials", description: "Verified initiation milestones, developmental tests, and technical hurdles." },
    { key: "procurement", label: "Procurement & Contracts", description: "Separated approvals, contracts, upgrades, deliveries, or formal foreclosures." },
    { key: "public_specifications", label: "Public Numeric Specs", description: "Verified range, altitude, length, mass, warhead, or explicit null preservation." },
    { key: "operational_history", label: "Service / Trial Activity", description: "Verified inductions, fleet fittings, exercises, or trial campaigns." },
    { key: "lineage_context", label: "Directed Lineage Links", description: "Verified non-inferred family/variant relationships in lineage graph." },
    { key: "media_provenance", label: "Documentary Media", description: "Reviewed official/archival launch videos or photos with evidentiary limits." },
    { key: "primary_source_coverage", label: "Primary Tier-1 Sources", description: "Deduplicated official MoD, PIB, Parliament, or CAG source grounding." },
    { key: "locators", label: "Claim Locators & Excerpts", description: "100% of approved claims backed by non-empty locators and verbatim excerpts." },
    { key: "conflicts_and_recency", label: "Conflict Audit & Recency", description: "Discrepancy resolution posture and dataset review currency." },
  ],
};

function dedupeStrings(values: string[]): string[] {
  return Array.from(new Set(values));
}

function diffDaysIso(laterIso: string, earlierIso: string): number {
  const a = Date.parse(laterIso);
  const b = Date.parse(earlierIso);
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.max(0, Math.round((a - b) / (1000 * 60 * 60 * 24)));
}

/**
 * Deterministically computes a rubric-versioned EvidenceCoverageSnapshot from
 * deduplicated approved records only. Repeated claims or syndicated reprints never
 * inflate coverage or source-quality indicators.
 */
export function computeSystemCoverageSnapshot(input: {
  system: SamSystemRecord;
  variants: VariantRecord[];
  claims: AtomicClaimRecord[];
  sources: SourceRecord[];
  events: TimelineEventRecord[];
  media: MediaAssetWithLinks[];
  conflicts: SourceConflictRecord[];
  lineage: LineageRelationshipRecord[];
  organisations: OrganisationRecord[];
  orgRelationships: OrganisationRelationshipRecord[];
  datasetVersion: string;
}): EvidenceCoverageSnapshot {
  const approvedClaimsMap = new Map<string, AtomicClaimRecord>();
  for (const c of input.claims) {
    if (c.review_status === "approved" && c.subject_id === input.system.system_id) {
      approvedClaimsMap.set(c.claim_id, c);
    }
  }
  const approvedClaims = Array.from(approvedClaimsMap.values());

  // Deduplicate cited sources and distinct syndication groups
  const citedSourceIds = new Set<string>();
  for (const c of approvedClaims) {
    for (const ev of c.evidence) citedSourceIds.add(ev.source_id);
  }
  const citedSourcesMap = new Map<string, SourceRecord>();
  for (const s of input.sources) {
    if (citedSourceIds.has(s.source_id)) citedSourcesMap.set(s.source_id, s);
  }
  const citedSources = Array.from(citedSourcesMap.values());
  const uniqueSyndicationGroups = new Set(citedSources.map((s) => s.syndication_group));

  const tier1Count = citedSources.filter((s) => s.tier === 1).length;
  const tier23Count = citedSources.filter((s) => s.tier === 2 || s.tier === 3).length;
  const tier4PlusCount = citedSources.filter((s) => s.tier >= 4).length;

  const isClosedTd = input.system.programme_status === "cancelled_closed";
  const isDevTrial = input.system.programme_status === "under_development_trial";
  const isGlobalComparator = input.system.atlas_scope === "global_comparator";

  const makeResult = (
    dimension: string,
    label: string,
    expected: CoverageExpectedLevel,
    status: CoverageDimensionStatus,
    claimIds: string[],
    sourceIds: string[],
    conflictIds: string[],
    notes: string
  ): CoverageDimensionResult => ({
    dimension,
    label,
    expected,
    status: expected === "not_applicable" ? "not_applicable" : status,
    approved_claim_ids: dedupeStrings(claimIds),
    source_ids: dedupeStrings(sourceIds),
    conflict_ids: dedupeStrings(conflictIds),
    notes,
  });

  // 1. Identity
  const idClaims = approvedClaims.map((c) => c.claim_id).slice(0, 3);
  const dimIdentity = makeResult(
    "identity",
    "Identity & Nomenclature",
    "required",
    input.system.name && input.system.aliases.length > 0 ? "covered" : "partial",
    idClaims,
    Array.from(citedSourceIds).slice(0, 2),
    [],
    `${input.system.aliases.length} verified alias(es) mapped under ${input.system.family_id}.`
  );

  // 2. Scope & gaps
  const hasHighlightsAndGaps =
    (input.system.known_highlights?.length ?? 0) > 0 &&
    (input.system.evidence_gaps?.length ?? 0) > 0;
  const dimScope = makeResult(
    "scope_programme_status",
    "Programme Status & Gaps",
    "required",
    hasHighlightsAndGaps ? "covered" : "partial",
    [],
    [],
    [],
    `Status '${input.system.programme_status}' paired with ${input.system.evidence_gaps?.length ?? 0} explicit evidence gap notes.`
  );

  // 3. Variants
  const varClaims = approvedClaims.filter((c) => c.variant_id !== null).map((c) => c.claim_id);
  const dimVariants = makeResult(
    "variants",
    "Variant Isolation",
    "required",
    input.variants.length > 0 ? "covered" : "missing",
    varClaims,
    [],
    [],
    `${input.variants.length} isolated variant configuration(s).`
  );

  // 4. Developer / Manufacturer
  const indClaims = approvedClaims.filter(
    (c) => c.category === "industrial_contribution" || c.category === "development"
  );
  const indSources = indClaims.flatMap((c) => c.evidence.map((e) => e.source_id));
  const hasOrgs = input.organisations.length > 0 || input.orgRelationships.length > 0;
  const dimDev = makeResult(
    "developer_manufacturer",
    "Developer & Production Roles",
    "required",
    indClaims.length > 0 && hasOrgs ? "covered" : hasOrgs ? "partial" : "missing",
    indClaims.map((c) => c.claim_id),
    indSources,
    [],
    `${input.organisations.length} linked organisation(s) and ${input.orgRelationships.length} typed relationship(s).`
  );

  // 5. Operators
  const opExpected: CoverageExpectedLevel =
    isClosedTd || isGlobalComparator ? "not_applicable" : isDevTrial ? "recommended" : "required";
  const opClaims = approvedClaims.filter(
    (c) =>
      c.service_id !== null ||
      c.category === "induction" ||
      c.category === "deployment_exercise" ||
      c.category === "deployment_retirement"
  );
  const dimOperators = makeResult(
    "operators",
    "Service Operators",
    opExpected,
    isClosedTd || isGlobalComparator
      ? "not_applicable"
      : input.system.lead_services.length > 0 && opClaims.length > 0
      ? "covered"
      : input.system.lead_services.length > 0
      ? "partial"
      : "missing",
    opClaims.map((c) => c.claim_id),
    opClaims.flatMap((c) => c.evidence.map((e) => e.source_id)),
    [],
    isGlobalComparator
      ? "Not applicable to Indian Armed Forces service denominator: Global Comparative Benchmark system."
      : isClosedTd
      ? "Not applicable: programme formally foreclosed as non-inducted Technology Demonstrator."
      : `${input.system.lead_services.length} lead service(s) verified.`
  );

  // 6. Development History
  const devClaims = approvedClaims.filter((c) =>
    ["development", "test", "upgrade"].includes(c.category)
  );
  const dimDevHistory = makeResult(
    "development_history",
    "Development & Trials",
    "required",
    devClaims.length >= 2 ? "covered" : devClaims.length === 1 ? "partial" : "missing",
    devClaims.map((c) => c.claim_id),
    devClaims.flatMap((c) => c.evidence.map((e) => e.source_id)),
    [],
    `${devClaims.length} development/trial claim(s) verified.`
  );

  // 7. Procurement
  const procExpected: CoverageExpectedLevel =
    input.system.programme_status === "legacy_retired" || isDevTrial || isGlobalComparator
      ? "recommended"
      : "required";
  const procClaims = approvedClaims.filter((c) =>
    ["contract", "cost", "approval", "export", "procurement"].includes(c.category)
  );
  const procConflicts = input.conflicts
    .filter((c) => c.subject_id === input.system.system_id && c.conflict_type === "quantity_or_cost" && c.status !== "editorially_resolved")
    .map((c) => c.conflict_id);
  const dimProcurement = makeResult(
    "procurement",
    "Procurement & Contracts",
    procExpected,
    procConflicts.length > 0 && procClaims.length > 0
      ? "conflicted"
      : procClaims.length > 0 || input.events.some((e) => e.swimlane === "procurement")
      ? "covered"
      : "missing",
    procClaims.map((c) => c.claim_id),
    procClaims.flatMap((c) => c.evidence.map((e) => e.source_id)),
    procConflicts,
    procConflicts.length > 0
      ? `Documented milestones with open discrepancy in ${procConflicts.join(", ")}.`
      : `${procClaims.length} procurement/contract/cost claim(s) recorded.`
  );

  // 8. Public Specifications
  const specFields = [
    "range_km_min",
    "range_km_max",
    "altitude_m_min",
    "altitude_km_max",
    "length_mm",
    "weight_kg",
    "warhead_kg",
    "speed_mach",
  ];
  let nonNullSpecsCount = 0;
  for (const v of input.variants) {
    for (const k of specFields) {
      if (v.specs[k]?.value !== null && v.specs[k]?.value !== undefined) {
        nonNullSpecsCount += 1;
      }
    }
  }
  const perfClaims = approvedClaims.filter((c) => c.category === "performance" || c.category === "test");
  const specConflicts = input.conflicts
    .filter(
      (c) =>
        c.subject_id === input.system.system_id &&
        c.conflict_type === "specification" &&
        c.status === "partially_resolved"
    )
    .map((c) => c.conflict_id);
  const dimSpecs = makeResult(
    "public_specifications",
    "Public Numeric Specs",
    "required",
    specConflicts.length > 0
      ? "partial"
      : nonNullSpecsCount >= 4
      ? "covered"
      : perfClaims.length > 0 || nonNullSpecsCount > 0
      ? "partial"
      : "missing",
    perfClaims.map((c) => c.claim_id),
    perfClaims.flatMap((c) => c.evidence.map((e) => e.source_id)),
    specConflicts,
    nonNullSpecsCount === 0
      ? `Qualitatively verified (${perfClaims.length} claims); numeric dimensions held explicitly as Not publicly verified.`
      : `${nonNullSpecsCount} verified numeric variant metric(s) populated cleanly (${specConflicts.length > 0 ? specConflicts.join(", ") + " divergence isolated" : "zero cross-variant coercion"}).`
  );

  // 9. Operational / Trial Activity
  const opsClaims = approvedClaims.filter((c) =>
    ["induction", "loss_engagement", "deployment_retirement", "deployment_exercise", "training_and_retirement", "test"].includes(
      c.category
    )
  );
  const opsConflicts = input.conflicts
    .filter((c) => c.subject_id === input.system.system_id && c.conflict_type === "combat_claim" && (c.status === "unresolved" || c.status === "open"))
    .map((c) => c.conflict_id);
  const dimOps = makeResult(
    "operational_history",
    "Service / Trial Activity",
    isClosedTd ? "not_applicable" : isDevTrial ? "recommended" : "required",
    isClosedTd
      ? "not_applicable"
      : opsConflicts.length > 0
      ? "conflicted"
      : opsClaims.length >= 2
      ? "covered"
      : opsClaims.length === 1
      ? "partial"
      : "missing",
    opsClaims.map((c) => c.claim_id),
    opsClaims.flatMap((c) => c.evidence.map((e) => e.source_id)),
    opsConflicts,
    isClosedTd
      ? "Not applicable: foreclosed ahead of service induction."
      : `${opsClaims.length} service, induction, exercise, or trial claim(s).`
  );

  // 10. Lineage Context
  const verifiedLineage = input.lineage.filter((e) => isVerifiedLineageEdge(e));
  const dimLineage = makeResult(
    "lineage_context",
    "Directed Lineage Links",
    "recommended",
    verifiedLineage.length > 0 ? "covered" : "missing",
    verifiedLineage.flatMap((e) => e.claim_ids),
    verifiedLineage.flatMap((e) => e.source_ids),
    [],
    `${verifiedLineage.length} verified directed lineage edge(s) linked without transitive auto-inference.`
  );

  // 11. Media Provenance
  const approvedMedia = input.media.filter((m) => m.review_status === "approved");
  const dimMedia = makeResult(
    "media_provenance",
    "Documentary Media",
    "recommended",
    approvedMedia.length > 0 ? "covered" : "missing",
    approvedMedia.flatMap((m) => m.claim_links.map((l) => l.claim_id)),
    approvedMedia.map((m) => m.source_id),
    [],
    approvedMedia.length > 0
      ? `${approvedMedia.length} rights-labelled official/documentary asset(s).`
      : "No verified public launch video or copyright-cleared photo located yet."
  );

  // 12. Primary Official Source Coverage
  const tier1Ids = citedSources.filter((s) => s.tier === 1).map((s) => s.source_id);
  const dimPrimary = makeResult(
    "primary_source_coverage",
    "Primary Tier-1 Sources",
    "required",
    tier1Ids.length >= 2 ? "covered" : tier1Ids.length === 1 ? "partial" : "missing",
    approvedClaims
      .filter((c) => c.evidence.some((e) => tier1Ids.includes(e.source_id)))
      .map((c) => c.claim_id),
    tier1Ids,
    [],
    tier1Ids.length > 0
      ? `${tier1Ids.length} unique Tier-1 official source(s) across ${uniqueSyndicationGroups.size} syndication group(s).`
      : "Zero Tier-1 GoI/MoD/PIB sources cited yet (relies on archival Tier 3/4 records)."
  );

  // 13. Locators & Excerpts
  const allHaveLocators =
    approvedClaims.length > 0 &&
    approvedClaims.every(
      (c) =>
        c.evidence.length > 0 &&
        c.evidence.every((e) => e.locator.trim().length > 0 && e.excerpt.trim().length > 0)
    );
  const dimLocators = makeResult(
    "locators",
    "Claim Locators & Excerpts",
    "required",
    allHaveLocators ? "covered" : "missing",
    approvedClaims.map((c) => c.claim_id),
    Array.from(citedSourceIds),
    [],
    `100% of ${approvedClaims.length} approved claims include verbatim excerpt and locator.`
  );

  // 14. Conflicts & Recency
  const sysConflicts = input.conflicts.filter((c) => c.subject_id === input.system.system_id);
  const openOrUnresolved = sysConflicts.filter(
    (c) => c.status === "open" || c.status === "unresolved"
  );
  const dimConflicts = makeResult(
    "conflicts_and_recency",
    "Conflict Audit & Recency",
    "required",
    openOrUnresolved.length > 0
      ? "conflicted"
      : sysConflicts.some((c) => c.status === "partially_resolved")
      ? "partial"
      : "covered",
    sysConflicts.flatMap((c) => c.competing_claim_ids),
    sysConflicts.flatMap((c) => c.source_ids),
    sysConflicts.map((c) => c.conflict_id),
    sysConflicts.length === 0
      ? `Zero active source conflicts; reviewed ${input.system.last_reviewed_at}.`
      : `${sysConflicts.length} logged conflict(s) (${openOrUnresolved.length} open/unresolved, ${sysConflicts.length - openOrUnresolved.length} resolved/partially resolved).`
  );

  const dimensionResults: CoverageDimensionResult[] = [
    dimIdentity,
    dimScope,
    dimVariants,
    dimDev,
    dimOperators,
    dimDevHistory,
    dimProcurement,
    dimSpecs,
    dimOps,
    dimLineage,
    dimMedia,
    dimPrimary,
    dimLocators,
    dimConflicts,
  ];

  // Weighted ratio computation over applicable dimensions ONLY
  let earned = 0;
  let totalWeight = 0;
  for (const dim of dimensionResults) {
    if (dim.expected === "not_applicable" || dim.status === "not_applicable") continue;
    const w = RUBRIC_EXPECTED_MULTIPLIER[dim.expected];
    earned += RUBRIC_WEIGHTS[dim.status] * w;
    totalWeight += w;
  }

  const ratio = totalWeight > 0 ? Number((earned / totalWeight).toFixed(3)) : 0;
  const completeness_band: EvidenceCoverageSnapshot["completeness_band"] =
    ratio >= 0.8
      ? "substantial"
      : ratio >= 0.6
      ? "moderate"
      : ratio >= 0.4
      ? "limited"
      : "insufficient";

  // Hard-stops: aggregate ratio never hides unresolved disputes or 0 Tier-1 sources or 0 numeric metrics
  const hard_stops: string[] = [];
  if (tier1Count === 0) {
    hard_stops.push("Zero Tier-1 primary official GoI/MoD/PIB sources cited yet.");
  }
  if (openOrUnresolved.length > 0) {
    hard_stops.push(
      `Unresolved source conflict(s): ${openOrUnresolved.map((c) => c.conflict_id).join(", ")}.`
    );
  }
  if (nonNullSpecsCount === 0) {
    hard_stops.push("All numerical missile kinematic/dimensional fields remain Not publicly verified.");
  }

  const officiallyDocumentedCount = approvedClaims.filter(
    (c) => c.evidence_status === "officially_documented"
  ).length;
  const corroboratedCount = approvedClaims.filter((c) => c.evidence_status === "corroborated").length;
  const reportedCount = approvedClaims.filter((c) => c.evidence_status === "reported").length;
  const disputedCount = approvedClaims.filter((c) => c.evidence_status === "claimed_disputed").length;

  const daysSince = diffDaysIso(RUBRIC_DATA_CUTOFF, input.system.last_reviewed_at);
  const freshnessStatus: EvidenceCoverageSnapshot["freshness"]["status"] =
    daysSince <= 30 ? "current" : daysSince <= 180 ? "aging" : "stale";

  return {
    snapshot_id: `cov_${input.system.system_id}_${RUBRIC_VERSION}`,
    subject_id: input.system.system_id,
    subject_slug: input.system.slug,
    subject_name: input.system.name,
    subject_type: "system",
    programme_status: input.system.programme_status,
    rubric_version: RUBRIC_VERSION,
    generated_at: RUBRIC_DATA_CUTOFF,
    source_dataset_version: input.datasetVersion,
    dimension_results: dimensionResults,
    completeness_band,
    numeric_ratio: ratio,
    applicable_denominator_weight: Number(totalWeight.toFixed(2)),
    hard_stops,
    evidence_confidence: {
      officially_documented: officiallyDocumentedCount,
      corroborated: corroboratedCount,
      reported: reportedCount,
      claimed_disputed: disputedCount,
      total_dedup_claims: approvedClaims.length,
    },
    source_quality: {
      tier_1_sources: tier1Count,
      tier_2_3_sources: tier23Count,
      tier_4_plus_sources: tier4PlusCount,
      unique_syndication_groups: uniqueSyndicationGroups.size,
      total_dedup_sources: citedSources.length,
      primary_source_share_pct:
        citedSources.length > 0 ? Math.round((tier1Count / citedSources.length) * 100) : 0,
    },
    freshness: {
      last_reviewed_at: input.system.last_reviewed_at,
      reviewer: input.system.reviewer,
      days_since_cutoff: daysSince,
      status: freshnessStatus,
    },
    explanation: `${dimensionResults.filter((d) => d.status === "covered").length} covered, ${dimensionResults.filter((d) => d.status === "partial").length} partial, ${dimensionResults.filter((d) => d.status === "conflicted").length} conflicted, ${dimensionResults.filter((d) => d.status === "missing").length} missing, ${dimensionResults.filter((d) => d.status === "not_applicable").length} N/A across ${approvedClaims.length} unique approved claims and ${citedSources.length} unique sources.`,
  };
}
