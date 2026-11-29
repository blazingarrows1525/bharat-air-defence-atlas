import { describe, expect, it } from "vitest";
import { ArchiveContributionCreateSchema } from "../../src/contracts/schemas";
import { computeSystemCoverageSnapshot } from "../../src/domain/coverage-rubric";
import { sanitizePublicContributionSummary } from "../../src/domain/research-lab";
import type { ArchiveContributionRecord, SamSystemRecord, VariantRecord } from "../../src/domain/types";

describe("Release 3 Slice 8 golden fixtures (comparator isolation & consent quarantine)", () => {
  it("excludes global_comparator systems from Indian service operator rubric expectations", () => {
    const comparatorSystem: SamSystemRecord = {
      system_id: "sys_syn_cmp",
      slug: "syn-cmp",
      family_id: "fam_syn_cmp",
      name: "Synthetic Global Comparator SAM",
      aliases: ["SynCmp"],
      taxonomy_category: "lr_area_sam",
      secondary_taxonomy: null,
      programme_status: "global_comparator",
      verification_status: "verified_published",
      atlas_scope: "global_comparator",
      country_of_origin: "Synthetic Partner",
      lead_services: [],
      summary: "Synthetic comparator fixture isolated from India's verification denominator.",
      known_highlights: ["Fixture highlight"],
      evidence_gaps: ["Fixture gap"],
      last_reviewed_at: "2026-11-29",
      reviewer: "fixture_auditor",
    };

    const variant: VariantRecord = {
      variant_id: "var_syn_cmp",
      system_id: "sys_syn_cmp",
      name: "SynCmp Block 1",
      guidance_type: "Active RF",
      launcher_type: "Vertical Canister",
      status: "global_comparator",
      services: [],
      specs: {
        range_km_min: { value: null, unit: "km", status_note: "Undisclosed" },
        range_km_max: { value: 150, unit: "km", status_note: "CSIS fixture" },
        altitude_m_min: { value: null, unit: "m" },
        altitude_km_max: { value: null, unit: "km" },
        length_mm: { value: null, unit: "mm" },
        weight_kg: { value: null, unit: "kg" },
        warhead_kg: { value: null, unit: "kg" },
        speed_mach: { value: null, unit: "Mach" },
      },
    };

    const snap = computeSystemCoverageSnapshot({
      system: comparatorSystem,
      variants: [variant],
      claims: [
        {
          claim_id: "clm_syn_cmp_1",
          subject_id: "sys_syn_cmp",
          variant_id: "var_syn_cmp",
          service_id: null,
          category: "development",
          predicate: "origin",
          object_value: "Fixture comparator development claim.",
          value_type: "narrative",
          event_date: "2010-01-01",
          date_precision: "year",
          evidence_status: "reported",
          confidence_rationale: "Fixture dual reference.",
          review_status: "approved",
          reviewer: "fixture_auditor",
          contradiction_ids: [],
          evidence: [
            {
              evidence_id: "ev_syn_1",
              claim_id: "clm_syn_cmp_1",
              source_id: "src_syn_1",
              locator: "Para 1",
              excerpt: "Fixture comparator baseline note.",
            },
          ],
        },
      ],
      events: [],
      sources: [
        {
          source_id: "src_syn_1",
          title: "CSIS Fixture",
          publisher: "CSIS",
          author: null,
          source_type: "reference_database",
          tier: 5,
          canonical_url: "https://missilethreat.csis.org/example",
          publication_date: "2024-01-01",
          accessed_date: "2026-11-29",
          rights_status: "Reference",
          syndication_group: "grp_syn_1",
          notes: "Fixture",
        },
      ],
      organisations: [],
      orgRelationships: [],
      lineage: [],
      conflicts: [],
      media: [],
      datasetVersion: "1.0.0-slice8",
    });

    const opDim = snap.dimension_results.find((d) => d.dimension === "operators");
    expect(opDim?.expected).toBe("not_applicable");
    expect(opDim?.status).toBe("not_applicable");
  });

  it("enforces mandatory consentConfirmed=true and strips donor PII in public summaries", () => {
    const missingConsent = ArchiveContributionCreateSchema.safeParse({
      contributorName: "Wing Cdr Sample",
      contributionType: "oral_history",
      narrativeSummary: "Oral recollection of 1978 radar training cohort without operational specifics.",
      rightsDeclaration: "Donor grants CC BY 4.0 oral transcription right.",
      attributionPreference: "named_credit",
      consentConfirmed: false,
    });
    expect(missingConsent.success).toBe(false);

    const validSubmission = ArchiveContributionCreateSchema.safeParse({
      contributorName: "Wing Cdr Sample",
      contributionType: "oral_history",
      narrativeSummary: "Oral recollection of 1978 radar training cohort without operational specifics.",
      rightsDeclaration: "Donor grants CC BY 4.0 oral transcription right.",
      attributionPreference: "named_credit",
      consentConfirmed: true,
    });
    expect(validSubmission.success).toBe(true);

    const rows: ArchiveContributionRecord[] = [
      {
        contribution_id: "ctr_fixture_1",
        contributor_name: "Private Donor Name PII",
        affiliation_note: "Squadron Note PII",
        contribution_type: "oral_history",
        system_id: "sys_akash",
        narrative_summary: "Unverified private oral history note PII",
        source_reference_url: "https://private.example.org/scan.pdf",
        rights_declaration: "CC BY 4.0",
        attribution_preference: "anonymous_archival",
        consent_confirmed: true,
        consent_version: "consent_v1_2026_11",
        status: "quarantined_pending",
        reviewer_note: null,
        reviewed_by: null,
        reviewed_at: null,
        created_at: "2026-11-29T12:00:00Z",
      },
    ];

    const summary = sanitizePublicContributionSummary(rows);
    expect(summary.total).toBe(1);
    expect(summary.quarantined_pending).toBe(1);
    expect(summary.by_type.oral_history).toBe(1);
    expect(JSON.stringify(summary)).not.toContain("Private Donor Name PII");
    expect(JSON.stringify(summary)).not.toContain("private.example.org");
  });
});
