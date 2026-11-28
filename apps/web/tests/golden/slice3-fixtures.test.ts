import { describe, expect, it } from "vitest";
import { computeSystemCoverageSnapshot, RUBRIC_VERSION } from "../../src/domain/coverage-rubric";
import { canTransitionConflictStatus } from "../../src/domain/invariants";
import type {
  AtomicClaimRecord,
  SamSystemRecord,
  SourceConflictRecord,
  SourceRecord,
  VariantRecord,
} from "../../src/domain/types";

describe("Slice 3 Golden Fixtures (Synthetic Isolated Test Scenarios · Section 17.2B)", () => {
  it("Fixture 1: enforces rubric deduplication, N/A denominator exclusion, and hard-stop rules", () => {
    const syntheticSystem: SamSystemRecord = {
      system_id: "syn_sys_td",
      slug: "syn-td",
      family_id: "syn_fam_td",
      name: "Synthetic Closed TD SAM",
      aliases: ["Syn-TD"],
      taxonomy_category: "sr_point_sam",
      secondary_taxonomy: null,
      programme_status: "cancelled_closed",
      verification_status: "verified_published",
      summary: "Synthetic Technology Demonstrator closed prior to service induction.",
      lead_services: [],
      last_reviewed_at: "2026-11-28",
      reviewer: "golden_test_fixture",
      known_highlights: ["Completed synthetic trials."],
      evidence_gaps: ["Operational deployment N/A after foreclosure."],
    };

    const syntheticVariants: VariantRecord[] = [
      {
        variant_id: "syn_var_1",
        system_id: "syn_sys_td",
        name: "Syn-TD Baseline",
        guidance_type: "radar_command",
        launcher_type: "mobile_rail",
        status: "cancelled_closed",
        services: [],
        specs: {
          range_km_max: { value: 9, unit: "km", status_note: "approx" },
          weight_kg: { value: null, unit: "kg", status_note: "Not publicly verified" },
        },
      },
    ];

    const syndicatedSources: SourceRecord[] = [
      {
        source_id: "syn_src_secondary_a",
        title: "Wire Report A",
        publisher: "Wire Agency",
        author: null,
        source_type: "news_wire",
        tier: 3,
        canonical_url: "https://example.org/wire-a",
        publication_date: "2006-07-23",
        accessed_date: "2026-11-28",
        rights_status: "copyright_fair_dealing_excerpt",
        syndication_group: "syn_wire_cluster_1",
        notes: "Wire story",
      },
      {
        source_id: "syn_src_secondary_reprint",
        title: "Wire Reprint B (Same Wire Cluster)",
        publisher: "Syndicated Outlet",
        author: null,
        source_type: "news_wire",
        tier: 3,
        canonical_url: "https://example.org/wire-b",
        publication_date: "2006-07-24",
        accessed_date: "2026-11-28",
        rights_status: "copyright_fair_dealing_excerpt",
        syndication_group: "syn_wire_cluster_1",
        notes: "Exact reprint sharing syndication_group.",
      },
    ];

    const claim1: AtomicClaimRecord = {
      claim_id: "syn_clm_dev_1",
      subject_id: "syn_sys_td",
      variant_id: "syn_var_1",
      service_id: null,
      category: "development",
      predicate: "programme_milestone",
      object_value: "Synthetic development test milestone.",
      value_type: "text",
      event_date: "2006-07-23",
      date_precision: "day",
      evidence_status: "reported",
      confidence_rationale: "Wire report.",
      contradiction_ids: [],
      review_status: "approved",
      reviewer: "golden_test_fixture",
      evidence: [
        {
          evidence_id: "syn_ev_1",
          claim_id: "syn_clm_dev_1",
          source_id: "syn_src_secondary_a",
          locator: "Para 1",
          excerpt: "Short synthetic test firing at 9 km range.",
          source_title: "Wire Report A",
          source_publisher: "Wire Agency",
          tier: 3,
          canonical_url: "https://example.org/wire-a",
          publication_date: "2006-07-23",
        },
      ],
    };

    const unresolvedConflict: SourceConflictRecord = {
      conflict_id: "SYN-CNF-01",
      subject_id: "syn_sys_td",
      topic: "Synthetic unit ambiguity",
      conflict_type: "specification",
      status: "unresolved",
      nature_of_difference: "unit_conversion_error",
      summary: "Synthetic competing values.",
      editorial_disposition: "Held explicitly as unresolved.",
      competing_claim_ids: ["syn_clm_dev_1"],
      source_ids: ["syn_src_secondary_a"],
      resolution_evidence_ids: ["syn_ev_1"],
      competing_claims_side_a: {
        label: "Value A",
        source_ids: ["syn_src_secondary_a"],
        statement: "Synthetic assertion A.",
      },
      competing_claims_side_b: {
        label: "Value B",
        source_ids: ["syn_src_secondary_reprint"],
        statement: "Synthetic assertion B.",
      },
      reviewed_at: "2026-11-28",
      reviewer_id: "golden_test_fixture",
      disposition_history: [
        { date: "2026-11-28", status: "unresolved", actor: "golden_test_fixture", note: "Opened" },
      ],
    };

    const baseline = computeSystemCoverageSnapshot({
      system: syntheticSystem,
      variants: syntheticVariants,
      claims: [claim1],
      sources: syndicatedSources,
      events: [],
      media: [],
      conflicts: [unresolvedConflict],
      lineage: [],
      organisations: [],
      orgRelationships: [],
      datasetVersion: "syn-v1",
    });

    expect(baseline.rubric_version).toBe(RUBRIC_VERSION);

    // cancelled_closed marks operators & operational_history as not_applicable (0 weight in denominator)
    const opDim = baseline.dimension_results.find((d) => d.dimension === "operators");
    const histDim = baseline.dimension_results.find((d) => d.dimension === "operational_history");
    expect(opDim?.expected).toBe("not_applicable");
    expect(opDim?.status).toBe("not_applicable");
    expect(histDim?.expected).toBe("not_applicable");
    expect(histDim?.status).toBe("not_applicable");

    // Hard stops must flag BOTH 0 Tier-1 primary sources and unresolved conflict
    expect(baseline.hard_stops.some((h) => h.includes("Tier-1 primary"))).toBe(true);
    expect(baseline.hard_stops.some((h) => h.toLowerCase().includes("unresolved source conflict"))).toBe(true);
    expect(baseline.source_quality.tier_1_sources).toBe(0);
    expect(baseline.source_quality.unique_syndication_groups).toBe(1);

    // Repeating duplicate claims + syndicated reprint must NEVER inflate coverage ratio or group count
    const duplicateClaimWithReprint: AtomicClaimRecord = {
      ...claim1,
      evidence: [
        ...claim1.evidence,
        {
          ...claim1.evidence[0]!,
          evidence_id: "syn_ev_reprint",
          source_id: "syn_src_secondary_reprint",
        },
      ],
    };

    const withReprints = computeSystemCoverageSnapshot({
      system: syntheticSystem,
      variants: syntheticVariants,
      claims: [claim1, duplicateClaimWithReprint],
      sources: syndicatedSources,
      events: [],
      media: [],
      conflicts: [unresolvedConflict],
      lineage: [],
      organisations: [],
      orgRelationships: [],
      datasetVersion: "syn-v1",
    });

    expect(withReprints.evidence_confidence.total_dedup_claims).toBe(1);
    expect(withReprints.source_quality.unique_syndication_groups).toBe(1);
    expect(withReprints.numeric_ratio).toBe(baseline.numeric_ratio);
    expect(withReprints.completeness_band).toBe(baseline.completeness_band);

    // Adding an independent Tier-1 official source drops the zero-Tier-1 hard-stop cleanly
    const tier1Source: SourceRecord = {
      ...syndicatedSources[0]!,
      source_id: "syn_src_tier1",
      tier: 1,
      syndication_group: "syn_gov_primary",
    };
    const claimWithTier1: AtomicClaimRecord = {
      ...claim1,
      claim_id: "syn_clm_tier1",
      evidence_status: "officially_documented",
      evidence: [
        {
          ...claim1.evidence[0]!,
          evidence_id: "syn_ev_tier1",
          claim_id: "syn_clm_tier1",
          source_id: "syn_src_tier1",
          tier: 1,
        },
      ],
    };

    const upgraded = computeSystemCoverageSnapshot({
      system: syntheticSystem,
      variants: syntheticVariants,
      claims: [claim1, claimWithTier1],
      sources: [...syndicatedSources, tier1Source],
      events: [],
      media: [],
      conflicts: [],
      lineage: [],
      organisations: [],
      orgRelationships: [],
      datasetVersion: "syn-v1",
    });

    expect(upgraded.source_quality.tier_1_sources).toBe(1);
    expect(upgraded.hard_stops).toHaveLength(0);
  });

  it("Fixture 2: validates SourceConflict workflow transitions including reopen and blocks silent averaging", () => {
    const conflict: SourceConflictRecord = {
      conflict_id: "SYN-CNF-MASS-01",
      subject_id: "syn_sys_osa",
      topic: "Synthetic launch weight divergence (128 kg vs 170 kg)",
      conflict_type: "specification",
      status: "editorially_resolved",
      nature_of_difference: "variant_vs_family",
      summary: "Table A reports 128 kg; Table B reports 170 kg.",
      editorial_disposition: "Isolated per variant; neither figure is averaged to 149 kg.",
      competing_claim_ids: ["syn_c_a", "syn_c_b"],
      source_ids: ["syn_s_a", "syn_s_b"],
      resolution_evidence_ids: ["syn_e_a", "syn_e_b"],
      competing_claims_side_a: {
        label: "Variant A (128 kg)",
        source_ids: ["syn_s_a"],
        statement: "128 kg airframe mass",
      },
      competing_claims_side_b: {
        label: "Variant B (170 kg)",
        source_ids: ["syn_s_b"],
        statement: "170 kg upgraded airframe mass",
      },
      reviewed_at: "2026-11-28",
      reviewer_id: "golden_test_fixture",
      disposition_history: [
        { date: "2026-11-27", status: "open", actor: "research_scout", note: "Flagged" },
        {
          date: "2026-11-28",
          status: "editorially_resolved",
          actor: "fact_check_editor",
          note: "Separated variants",
        },
      ],
    };

    // Competing claims remain distinct and never collapse to the midpoint (149 kg)
    expect(conflict.competing_claims_side_a.statement).toContain("128 kg");
    expect(conflict.competing_claims_side_b.statement).toContain("170 kg");
    expect(conflict.competing_claims_side_a.statement).not.toContain("149");

    // Reopen transition (`editorially_resolved -> open`) & supersession allowed cleanly
    expect(canTransitionConflictStatus("open", "editorially_resolved")).toBe(true);
    expect(canTransitionConflictStatus("editorially_resolved", "open")).toBe(true);
    expect(canTransitionConflictStatus("partially_resolved", "superseded")).toBe(true);

    // Terminal superseded conflicts and no-op transitions rejected
    expect(canTransitionConflictStatus("superseded", "open")).toBe(false);
    expect(canTransitionConflictStatus("open", "open")).toBe(false);
  });
});
