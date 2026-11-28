import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  auditTimelineAnomalies,
  buildReleaseChangelogDiffs,
  sanitizePublicCorrectionLog,
} from "../../src/domain/research-lab";
import type {
  CorrectionSubmissionRecord,
  DatasetReleaseRecord,
  MlLabReportRecord,
  SamSystemRecord,
  SourceConflictRecord,
  TimelineEventRecord,
} from "../../src/domain/types";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

describe("Slice 6 Golden Fixtures, ML Lab Artifact & Public Beta Privacy Gates", () => {
  it("Fixture 1: Deterministic timeline anomaly audit flags foreclosed programmes, AoNs, conflicts & imprecise dates", () => {
    const systems: SamSystemRecord[] = [
      {
        system_id: "sys_synth_closed",
        slug: "synth-closed",
        family_id: "fam_s",
        name: "Synthetic TD Programme",
        aliases: [],
        taxonomy_category: "sr_point_sam",
        secondary_taxonomy: null,
        programme_status: "cancelled_closed",
        verification_status: "verified_published",
        lead_services: ["svc_iaf"],
        summary: "Synthetic fixture only.",
        last_reviewed_at: "2026-11-29",
        reviewer: "test_editor",
      },
    ];

    const events: TimelineEventRecord[] = [
      {
        event_id: "evt_s1",
        system_id: "sys_synth_closed",
        variant_id: null,
        service_id: "svc_iaf",
        event_type: "cancellation",
        event_date: "2008",
        date_precision: "year",
        title: "Synthetic TD Foreclosed",
        summary: "Closed without squadron induction.",
        evidence_status: "officially_documented",
        claim_ids: ["clm_s1"],
        swimlane: "procurement",
        milestone_type: "cancellation",
        milestone_status: "cancelled",
        conflict_ids: ["CNF-SYNTH-1"],
      },
      {
        event_id: "evt_s2",
        system_id: "sys_synth_closed",
        variant_id: null,
        service_id: "svc_iaf",
        event_type: "approval",
        event_date: "2025-08-05",
        date_precision: "day",
        title: "Synthetic AoN Granted",
        summary: "Approval precedes contract signing.",
        evidence_status: "officially_documented",
        claim_ids: ["clm_s2"],
        swimlane: "procurement",
        milestone_type: "approval",
        milestone_status: "approved",
        conflict_ids: [],
      },
    ];

    const conflicts: SourceConflictRecord[] = [
      {
        conflict_id: "CNF-SYNTH-1",
        subject_id: "sys_synth_closed",
        topic: "Unit typo fixture",
        conflict_type: "specification",
        status: "unresolved",
        nature_of_difference: "Typo vs baseline",
        summary: "Test conflict",
        editorial_disposition: "Excluded",
        competing_claim_ids: ["clm_s1"],
        source_ids: ["src_s1"],
        resolution_evidence_ids: [],
        competing_claims_side_a: { label: "A", source_ids: ["src_s1"], statement: "Side A" },
        competing_claims_side_b: { label: "B", source_ids: ["src_s2"], statement: "Side B" },
        reviewed_at: "2026-11-29",
        reviewer_id: "ed_test",
        disposition_history: [],
      },
    ];

    const findings = auditTimelineAnomalies(events, systems, conflicts);
    expect(findings.some((f) => f.category === "programme_foreclosure")).toBe(true);
    expect(findings.some((f) => f.category === "conflict_linked")).toBe(true);
    expect(findings.some((f) => f.category === "precision_caveat")).toBe(true);
    expect(findings.some((f) => f.category === "procurement_distinction")).toBe(true);
  });

  it("Fixture 2: sanitizePublicCorrectionLog strictly strips PII contact notes and external URLs while buildReleaseChangelogDiffs tracks deltas", () => {
    const rawCorrections: CorrectionSubmissionRecord[] = [
      {
        correction_id: "cor_test_1",
        target_type: "claim",
        target_id: "clm_akash_001",
        description: "Private researcher message containing internal draft text.",
        suggested_source_url: "https://private.example/internal.pdf",
        contact_note: "secret.user@example.org / +91-9999999999",
        status: "pending",
        created_at: "2026-11-29T00:00:00Z",
      },
      {
        correction_id: "cor_test_2",
        target_type: "system",
        target_id: "sys_trishul",
        description: "Verified closure locator update.",
        suggested_source_url: null,
        contact_note: "pii@hidden.local",
        status: "approved_noted",
        created_at: "2026-11-29T01:00:00Z",
      },
    ];

    const sanitized = sanitizePublicCorrectionLog(rawCorrections);
    const serialized = JSON.stringify(sanitized);
    expect(sanitized.counts.total).toBe(2);
    expect(sanitized.counts.pending).toBe(1);
    expect(sanitized.counts.approved_noted).toBe(1);
    expect(serialized).not.toContain("secret.user@example.org");
    expect(serialized).not.toContain("+91-9999999999");
    expect(serialized).not.toContain("private.example");
    expect(serialized).not.toContain("Private researcher message");

    const baseRel = {
      data_cutoff: "2026-11-29",
      summary: "Rel",
      excluded_record_counts: {},
      included_record_ids_sample: [],
      licence_statement: "CC BY 4.0",
      third_party_rights_caveat: "Original rights apply.",
      citation_text: "Citation",
      changelog_url: "/datasets",
      approval_status: "approved" as const,
    };
    const rels: DatasetReleaseRecord[] = [
      {
        ...baseRel,
        release_id: "rel_b",
        version: "0.8.0",
        schema_version: "1.6.0",
        created_at: "2026-11-29",
        record_counts: { systems: 18, claims: 84 },
      },
      {
        ...baseRel,
        release_id: "rel_a",
        version: "0.7.0",
        schema_version: "1.5.0",
        created_at: "2026-11-28",
        record_counts: { systems: 15, claims: 78 },
      },
    ];
    const diffs = buildReleaseChangelogDiffs(rels);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]!.deltas).toEqual([
      { metric: "systems", before: 15, after: 18, delta: 3 },
      { metric: "claims", before: 78, after: 84, delta: 6 },
    ]);
  });

  it("Fixture 3: Offline reproducible ML Research Lab artifact passes Model Card, 5x5 confusion matrix & dHash separation invariants", () => {
    const mlPath = path.join(repoRoot, "data", "seed", "ml_lab_report.json");
    expect(fs.existsSync(mlPath)).toBe(true);
    const report = JSON.parse(fs.readFileSync(mlPath, "utf8")) as MlLabReportRecord;

    expect(report.model_card.model_id).toBe("atlas-procedural-silhouette-mlp-v1");
    expect(report.model_card.training_data_policy).toContain("zero copyrighted");
    expect(report.model_card.prohibited_uses.length).toBeGreaterThanOrEqual(3);
    expect(report.classifier_experiment.random_seed).toBe(42);
    expect(report.classifier_experiment.confusion_matrix).toHaveLength(5);
    expect(report.classifier_experiment.eval_accuracy).toBeGreaterThanOrEqual(0.9);
    expect(report.dedupe_experiment.precision).toBeGreaterThanOrEqual(0.9);
    expect(report.dedupe_experiment.recall).toBeGreaterThanOrEqual(0.9);

    for (const pair of report.dedupe_experiment.sample_results) {
      expect(pair.near_duplicate_dhash_distance).toBeLessThan(pair.distinct_class_dhash_distance);
    }
  });
});
