import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildCoverageHeatmaps } from "../../src/domain/coverage-universe";
import type {
  CandidateRegisterEntry,
  CountryProfileRecord,
  CoverageUniverseRecord,
  ResearchGapRecord,
  SamSystemRecord,
} from "../../src/domain/types";
import { runLinkAudit } from "../../../../scripts/check_source_links.mjs";

describe("Slice 4 Golden Fixtures (Synthetic Isolated Test Scenarios · Section 17.2B)", () => {
  it("Fixture 1: distinguishes verified, candidate_only, gap_documented, and no_known_candidate without equating unknown to zero", () => {
    const universe: CoverageUniverseRecord = {
      coverage_universe_id: "syn_universe_1",
      version: "syn.v1",
      defined_at: "2026-11-28",
      data_cutoff: "2026-11-28",
      scope_note: "Synthetic universe",
      country_ids: ["syn_country_a", "syn_country_b"],
      decades: [1980, 2020],
      categories: ["sr_point_sam", "lr_area_sam"],
      candidate_register_version: "syn-1",
      inclusion_rules: [],
      exclusions: [],
    };

    const countries: CountryProfileRecord[] = [
      {
        country_id: "syn_country_a",
        iso_alpha3: "SYA",
        name: "Synthetic Country A",
        slug: "syn-a",
        region_band: "Asia",
        atlas_role: "primary_focus",
        in_coverage_universe: true,
        map_point: { x_pct: 50, y_pct: 50 },
        relationship_summary: "Has verified system in 2020s only",
        notes: "",
        origin_or_joint_system_ids: ["syn_sys_1"],
        safe_public_sites: [],
        last_reviewed_at: "2026-11-28",
      },
      {
        country_id: "syn_country_b",
        iso_alpha3: "SYB",
        name: "Synthetic Country B (Unresearched)",
        slug: "syn-b",
        region_band: "Europe",
        atlas_role: "universe_queued",
        in_coverage_universe: true,
        map_point: { x_pct: 20, y_pct: 30 },
        relationship_summary: "Zero researched systems",
        notes: "",
        origin_or_joint_system_ids: [],
        safe_public_sites: [],
        last_reviewed_at: "2026-11-28",
      },
    ];

    const systems: SamSystemRecord[] = [
      {
        system_id: "syn_sys_1",
        slug: "syn-sys-1",
        family_id: "syn_fam_1",
        name: "Synthetic SAM-1",
        aliases: [],
        taxonomy_category: "sr_point_sam",
        secondary_taxonomy: null,
        programme_status: "indigenous_inducted",
        verification_status: "verified_published",
        lead_services: ["svc_army"],
        summary: "Verified",
        last_reviewed_at: "2026-11-28",
        reviewer: "fixture",
      },
    ];

    const candidates: CandidateRegisterEntry[] = [
      {
        candidateId: "syn_cand_lr",
        name: "Synthetic LR-SAM",
        taxonomy: "lr_area_sam",
        services: "IAF",
        hypothesis: "Queued candidate",
        initialLead: "PIB",
        status: "unverified_candidate",
      },
    ];

    const gaps: ResearchGapRecord[] = [
      {
        gap_id: "SYN-GAP-1",
        coverage_universe_id: "syn_universe_1",
        subject_type: "country",
        subject_id: "syn_country_b",
        country_id: "syn_country_b",
        category: "lr_area_sam",
        decade_start: 1980,
        decade_end: 2020,
        domain: "Queued Comparator",
        gap_type: "not_yet_researched",
        batch_status: "queued",
        priority_tier: "low",
        description: "Queued comparator country gap.",
        search_log_ids: [],
        last_reviewed_at: "2026-11-28",
        review_status: "approved",
      },
    ];

    const { countryByDecade, categoryByDecade } = buildCoverageHeatmaps({
      universe,
      countries,
      systems,
      events: [],
      candidates,
      gaps,
    });

    const ind2020 = countryByDecade.find(
      (c) => c.row_key === "syn_country_a" && c.decade === 2020
    );
    expect(ind2020?.cell_state).toBe("verified");
    expect(ind2020?.verified_count).toBe(1);

    // Country B has 0 verified systems AND documented gaps -> explicitly gap_documented (not verified: 0 capability claim)
    const countryB2020 = countryByDecade.find(
      (c) => c.row_key === "syn_country_b" && c.decade === 2020
    );
    expect(countryB2020?.cell_state).toBe("gap_documented");
    expect(countryB2020?.verified_count).toBe(0);
    expect(countryB2020?.gap_count).toBe(1);

    // 1980s for Country A with no verified/candidate/gap falls into explicit no_known_candidate
    const countryA1980 = countryByDecade.find(
      (c) => c.row_key === "syn_country_a" && c.decade === 1980
    );
    expect(countryA1980?.cell_state).toBe("no_known_candidate");

    // lr_area_sam 2020 has an unverified candidate -> candidate_only
    const catLr2020 = categoryByDecade.find(
      (c) => c.row_key === "lr_area_sam" && c.decade === 2020
    );
    expect(catLr2020?.cell_state).toBe("candidate_only");
    expect(catLr2020?.candidate_count).toBe(1);
  });

  it("Fixture 2: conservative link-health monitor flags 404/410 tombstones without deleting on 403/timeout", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-link-test-"));
    const fixturesPath = path.join(tmpDir, "links.json");
    fs.writeFileSync(
      fixturesPath,
      JSON.stringify([
        { record_id: "src_ok", kind: "source", url: "https://example.org/ok", http_status: 200 },
        { record_id: "src_redir", kind: "source", url: "https://example.org/r", http_status: 301 },
        { record_id: "src_gone", kind: "media", url: "https://example.org/410", http_status: 410 },
        { record_id: "src_waf", kind: "source", url: "https://example.org/403", http_status: 403 },
        { record_id: "src_to", kind: "source", url: "https://example.org/to", error: "AbortError" },
      ]),
      "utf8"
    );

    const summary = await runLinkAudit({ fixturesPath });
    expect(summary.counts.total_checked).toBe(5);
    expect(summary.counts.ok).toBe(1);
    expect(summary.counts.redirected).toBe(1);
    expect(summary.counts.broken_404_410).toBe(1);
    expect(summary.counts.rate_limited_or_blocked).toBe(1);
    expect(summary.counts.timeout_or_network_error).toBe(1);

    // Only explicit 404/410 triggers advisory review queue; temporary blocks & timeouts do NOT
    expect(summary.review_queue).toHaveLength(1);
    expect(summary.review_queue[0]?.record_id).toBe("src_gone");
    expect(summary.review_queue[0]?.recommended_action).toContain("tombstone");
  });

  it("Fixture 3: SHA-256 JSONL checksum determinism matches Node crypto digests", () => {
    const sampleJsonl = '{"id":"a"}\n{"id":"b"}\n';
    const d1 = createHash("sha256").update(sampleJsonl, "utf8").digest("hex");
    const d2 = createHash("sha256").update(sampleJsonl, "utf8").digest("hex");
    expect(d1).toBe(d2);
    expect(d1).toHaveLength(64);
  });
});
