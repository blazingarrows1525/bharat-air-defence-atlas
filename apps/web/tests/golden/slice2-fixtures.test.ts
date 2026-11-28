import { describe, expect, it } from "vitest";
import {
  assertNoTransitiveLineageInference,
  formatProcurementCostLabel,
  formatProcurementQuantityLabel,
  isEarlyStagePartnershipStatus,
  isVerifiedLineageEdge,
  NOT_PUBLICLY_VERIFIED,
} from "../../src/domain/invariants";
import type {
  LineageRelationshipRecord,
  OrganisationRelationshipRecord,
  ProcurementMilestoneView,
} from "../../src/domain/types";

describe("Slice 2 Golden Fixtures (Synthetic Isolated Test Scenarios · Section 17.2B)", () => {
  it("Fixture 1: separates verified lineage from disputed edges and prohibits transitive inference", () => {
    // Synthetic golden dataset (never mixed into public data/seed/)
    const syntheticLineage: LineageRelationshipRecord[] = [
      {
        relationship_id: "syn_lin_ab",
        from_entity_id: "syn_sys_a",
        to_entity_id: "syn_sys_b",
        from_label: "Synthetic Gen-1 SAM",
        to_label: "Synthetic Gen-2 SAM",
        relation_type: "derived_from",
        valid_from: "2005",
        valid_to: null,
        date_precision: "year",
        relationship_note: "Golden fixture verified edge A -> B.",
        evidence_status: "officially_documented",
        confidence_label: "high",
        claim_ids: ["syn_clm_1"],
        source_ids: ["syn_src_1"],
        conflict_ids: [],
        review_status: "approved",
        reviewer: "golden_test_fixture",
      },
      {
        relationship_id: "syn_lin_bc",
        from_entity_id: "syn_sys_b",
        to_entity_id: "syn_sys_c",
        from_label: "Synthetic Gen-2 SAM",
        to_label: "Synthetic Naval Variant C",
        relation_type: "naval_adaptation_of",
        valid_from: "2012",
        valid_to: null,
        date_precision: "year",
        relationship_note: "Golden fixture verified edge B -> C.",
        evidence_status: "corroborated",
        confidence_label: "high",
        claim_ids: ["syn_clm_2"],
        source_ids: ["syn_src_2"],
        conflict_ids: [],
        review_status: "approved",
        reviewer: "golden_test_fixture",
      },
      {
        relationship_id: "syn_lin_disputed_ax",
        from_entity_id: "syn_sys_x",
        to_entity_id: "syn_sys_a",
        from_label: "Synthetic External Rumour X",
        to_label: "Synthetic Gen-1 SAM",
        relation_type: "related_but_distinct",
        valid_from: "2001",
        valid_to: null,
        date_precision: "year",
        relationship_note: "Golden fixture disputed comparison.",
        evidence_status: "claimed_disputed",
        confidence_label: "low",
        claim_ids: ["syn_clm_3"],
        source_ids: ["syn_src_3"],
        conflict_ids: ["SYN-CNF-01"],
        review_status: "fact_checked",
        reviewer: "golden_test_fixture",
      },
    ];

    expect(() => assertNoTransitiveLineageInference(syntheticLineage)).not.toThrow();

    const verifiedOnly = syntheticLineage.filter((e) => isVerifiedLineageEdge(e));
    expect(verifiedOnly.map((e) => e.relationship_id)).toEqual(["syn_lin_ab", "syn_lin_bc"]);
    // Must never contain an auto-synthesised transitive A -> C edge
    expect(
      verifiedOnly.some(
        (e) => e.from_entity_id === "syn_sys_a" && e.to_entity_id === "syn_sys_c"
      )
    ).toBe(false);

    // Reject an ungrounded transitive/inferred edge marked as approved
    const invalidInferred: LineageRelationshipRecord = {
      ...syntheticLineage[0]!,
      relationship_id: "syn_lin_bad_inferred",
      to_entity_id: "syn_sys_c",
      evidence_status: "inferred",
      review_status: "approved",
    };
    expect(() => assertNoTransitiveLineageInference([invalidInferred])).toThrow(
      /inferred lineage edge/i
    );
  });

  it("Fixture 2: distinguishes component suppliers from prime integrators and MoUs from signed contracts", () => {
    const syntheticIndustry: OrganisationRelationshipRecord[] = [
      {
        relationship_id: "syn_org_supplier",
        from_organisation_id: "syn_sub_firm",
        to_organisation_id: "syn_prime_dpsu",
        relationship_type: "supplier_to_integrator",
        from_role: "subsystem_supplier",
        to_role: "lead_integrator",
        programme_id: "syn_prog",
        system_id: "syn_sys",
        variant_id: null,
        agreement_type: "subcontract_ecosystem",
        start_date: "2019",
        end_date: null,
        date_precision: "year",
        status: "active",
        summary: "Component supplier feeds actuator hardware to prime integrator.",
        claim_ids: ["syn_clm_4"],
        source_ids: ["syn_src_4"],
        conflict_ids: [],
        review_status: "approved",
      },
      {
        relationship_id: "syn_org_mou",
        from_organisation_id: "syn_foreign_oem",
        to_organisation_id: "syn_prime_dpsu",
        relationship_type: "exploratory_bilateral_talks",
        from_role: "foreign_oem",
        to_role: "refurbishment_partner",
        programme_id: "syn_prog",
        system_id: "syn_sys",
        variant_id: null,
        agreement_type: "bilateral_talks_mou",
        start_date: "2018-04",
        end_date: null,
        date_precision: "month",
        status: "mou_proposed_only",
        summary: "Exploratory MoU discussions only; not a completed ToT or production line.",
        claim_ids: ["syn_clm_5"],
        source_ids: ["syn_src_5"],
        conflict_ids: [],
        review_status: "approved",
      },
    ];

    const mou = syntheticIndustry.find((r) => r.relationship_id === "syn_org_mou")!;
    const supplier = syntheticIndustry.find((r) => r.relationship_id === "syn_org_supplier")!;
    expect(isEarlyStagePartnershipStatus(mou.status)).toBe(true);
    expect(isEarlyStagePartnershipStatus(supplier.status)).toBe(false);
    expect(supplier.from_role).toBe("subsystem_supplier");
    expect(supplier.to_role).toBe("lead_integrator");
  });

  it("Fixture 3: preserves stage separation, nominal caveats, and non-summation across planned vs completed procurement", () => {
    const syntheticProcurement: ProcurementMilestoneView[] = [
      {
        event_id: "syn_proc_1_approved",
        system_id: "syn_sys",
        variant_id: null,
        service_id: "svc_iaf",
        event_type: "approval",
        event_date: "2019-06",
        date_precision: "month",
        title: "Synthetic DAC Acceptance of Necessity",
        summary: "Policy approval stage before contract signing.",
        evidence_status: "officially_documented",
        claim_ids: ["syn_clm_p1"],
        swimlane: "procurement",
        milestone_type: "approval",
        milestone_status: "approved",
        publication_date: "2019-06-15",
        quantity: { value: null, unit: "regiments", qualifier: "sanctioned quantity not published", source_claim_id: "syn_clm_p1" },
        cost: { value: null, currency: "INR_CRORE", price_year: null, nominal_or_real: "unspecified", scope_note: "Undisclosed at AoN stage", source_claim_id: "syn_clm_p1" },
        authority_org_id: "org_mod",
        supplier_org_ids: [],
        conflict_ids: [],
        system_slug: "syn-sys",
        system_name: "Synthetic SAM",
        authority_org_name: "Ministry of Defence",
        supplier_orgs: [],
      },
      {
        event_id: "syn_proc_2_contract",
        system_id: "syn_sys",
        variant_id: null,
        service_id: "svc_iaf",
        event_type: "contract",
        event_date: "2020-11",
        date_precision: "month",
        title: "Synthetic Signed Supply Contract",
        summary: "Contracted for 2 squadrons.",
        evidence_status: "officially_documented",
        claim_ids: ["syn_clm_p2"],
        swimlane: "procurement",
        milestone_type: "contract",
        milestone_status: "contracted",
        publication_date: "2020-11-20",
        quantity: { value: 2, unit: "squadrons", qualifier: "ordered under Nov 2020 contract", source_claim_id: "syn_clm_p2" },
        cost: { value: 1250, currency: "INR_CRORE", price_year: "2020 nominal", nominal_or_real: "nominal", scope_note: "Base equipment value", source_claim_id: "syn_clm_p2" },
        authority_org_id: "org_mod",
        supplier_org_ids: ["org_bel"],
        conflict_ids: [],
        system_slug: "syn-sys",
        system_name: "Synthetic SAM",
        authority_org_name: "Ministry of Defence",
        supplier_orgs: [{ org_id: "org_bel", slug: "bel", name: "BEL" }],
      },
    ];

    expect(formatProcurementCostLabel(syntheticProcurement[0]!.cost)).toBe("Undisclosed at AoN stage");
    expect(formatProcurementQuantityLabel(syntheticProcurement[0]!.quantity)).toBe("sanctioned quantity not published");
    expect(formatProcurementQuantityLabel(syntheticProcurement[1]!.quantity)).toContain("2 squadrons (ordered");
    expect(formatProcurementCostLabel(syntheticProcurement[1]!.cost)).toBe("INR Crore 1,250 · 2020 nominal");
    expect(formatProcurementCostLabel(null)).toBe(NOT_PUBLICLY_VERIFIED);
  });
});
