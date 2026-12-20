import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AtlasService } from "../../src/application/atlas-service";
import {
  resolveWritableDbPath,
  SqliteAtlasRepository,
} from "../../src/infrastructure/sqlite/atlas-repository";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

describe("SqliteAtlasRepository & AtlasService Integration", () => {
  it("loads only verified published systems, keeps variants separate, and resolves citations", () => {
    const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const service = new AtlasService(repo);

    const catalog = service.listSystemsCatalog({ page: 1, pageSize: 50 });
    expect(catalog.systems).toHaveLength(41);
    expect(catalog.systems.map((s) => s.slug)).toEqual(
      expect.arrayContaining([
        "9k33-osa",
        "osa-m",
        "2k12-kub-kvadrat",
        "9k35-strela-10",
        "akash",
        "barak-1",
        "barak-8",
        "hq-9",
        "m1-volna",
        "mim-104-patriot",
        "project-kusha",
        "qrsam",
        "s125-pechora",
        "s400-triumf",
        "s75-dvina",
        "samar",
        "sampt-aster-30",
        "sea-cat",
        "spyder",
        "strela-igla-manpads",
        "trishul",
        "2k22-tunguska",
        "vl-shtil",
        "vlsrsam",
        "vshorads",
      ])
    );
    for (const sys of catalog.systems) {
      expect(sys.schematic_profile?.zones.length).toBeGreaterThanOrEqual(4);
    }
    expect(catalog.candidates.length).toBeGreaterThanOrEqual(22);

    const dossier = service.getSystemDossier("akash");
    expect(dossier).not.toBeNull();
    expect(dossier!.variants.map((v) => v.variant_id)).toEqual([
      "var_akash_mk1",
      "var_akash_1s",
      "var_akash_prime",
      "var_akash_ng",
    ]);
    expect(dossier!.claims).toHaveLength(20);
    expect(dossier!.sources.length).toBeGreaterThanOrEqual(16);
    expect(dossier!.events).toHaveLength(16);
    expect(dossier!.media.length).toBeGreaterThanOrEqual(4);
    expect(
      dossier!.claims.find((c) => c.claim_id === "clm_akash_018")?.linked_media?.length
    ).toBeGreaterThanOrEqual(2);

    // Every single approved claim has >=1 resolved evidence item with canonical URL and plain Object.prototype (RSC safe)
    for (const c of dossier!.claims) {
      expect(c.evidence.length).toBeGreaterThanOrEqual(1);
      expect(c.evidence[0]?.canonical_url).toMatch(/^https?:\/\//);
      expect(Object.getPrototypeOf(c.evidence[0])).toBe(Object.prototype);
    }
    expect(Object.getPrototypeOf(dossier!.services[0])).toBe(Object.prototype);
    expect(Object.getPrototypeOf(dossier!.glossary[0])).toBe(Object.prototype);

    // Variant specs preserve null rather than coercing unknown Akash-NG fields to zero
    const akashNg = dossier!.variants.find((v) => v.variant_id === "var_akash_ng");
    expect(akashNg?.specs.warhead_kg?.value).toBeNull();
    expect(akashNg?.specs.range_km_max?.value).toBeNull();
  });

  it("filters timeline, resolves source reverse-citations, and exports clean CSV/JSON", () => {
    const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const service = new AtlasService(repo);

    const armyEvents = service.listTimeline({ serviceId: "svc_army" }).events;
    expect(armyEvents.some((e) => e.event_id === "evt_akash_2015_05_army")).toBe(true);
    expect(armyEvents.some((e) => e.event_id === "evt_akash_2015_07_iaf")).toBe(false);

    const cagDetail = service.getSourceDetail("src_cag_24_2017");
    expect(cagDetail?.citingClaims.some((c) => c.claim_id === "clm_akash_015")).toBe(true);

    const csv = service.exportDataset("claims", "csv");
    expect(csv.contentType).toContain("text/csv");
    expect(csv.body).toContain("clm_akash_001");
    expect(csv.body).toContain("clm_s75_001");
    expect(csv.body).toContain("clm_pechora_005");
    expect(csv.body).toContain("clm_seacat_003");
    expect(csv.body).toContain("clm_volna_001");
    expect(csv.body).not.toContain("pending");
  });

  it("loads Release 2 Batch 2 dossiers with variant isolation and reverse source citations", () => {
    const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const service = new AtlasService(repo);

    const pechora = service.getSystemDossier("s125-pechora");
    expect(pechora).not.toBeNull();
    expect(pechora!.variants).toHaveLength(2);
    const adtlVar = pechora!.variants.find((v) => v.variant_id === "var_s125_digitised");
    expect(adtlVar?.specs.range_km_max?.value).toBeNull();

    const seaCat = service.getSystemDossier("sea-cat");
    expect(seaCat).not.toBeNull();
    expect(seaCat!.variants[0]?.specs.length_mm?.value).toBe(1490);
    expect(seaCat!.variants[0]?.specs.weight_kg?.value).toBe(68);
    expect(service.getSystemDossier("s75-dvina")?.claims).toHaveLength(8);
    expect(service.getSystemDossier("m1-volna")?.claims).toHaveLength(6);

    // Slice 1: VL-SRSAM independent dossier + documentary media + null spec fidelity
    const vlsrsam = service.getSystemDossier("vlsrsam");
    expect(vlsrsam).not.toBeNull();
    expect(vlsrsam!.claims).toHaveLength(5);
    expect(vlsrsam!.variants[0]?.specs.range_km_max?.value).toBeNull();
    expect(vlsrsam!.media).toHaveLength(5);
    expect(vlsrsam!.media.some((m) => m.media_id === "med_vlsrsam_mod_2025_video")).toBe(true);
    // Slice F6: Commons GODL-India still of the first shipborne test, tagged by subject.
    expect(vlsrsam!.media.find((m) => m.media_id === "med_vlsrsam_shipborne_2022")?.depicts).toBe("launch_event");
    expect(
      vlsrsam!.media.find((m) => m.media_id === "med_vlsrsam_pib_2021_photo")?.availability_status
    ).toBe("link_only");
    expect(
      vlsrsam!.claims.find((c) => c.claim_id === "clm_vlsrsam_005")?.linked_media?.[0]?.media_id
    ).toBe("med_vlsrsam_mod_2025_video");

    const mediaCsv = service.exportDataset("media", "csv");
    expect(mediaCsv.body).toContain("med_vlsrsam_mod_2025_video");
    expect(mediaCsv.body).toContain("med_akash_ng_uet_video");

    // Slice 2 Batch 03: Trishul (foreclosed TD) & 9K33 Osa + Lineage + Industry + Procurement projections
    const trishul = service.getSystemDossier("trishul");
    expect(trishul).not.toBeNull();
    expect(trishul!.system.programme_status).toBe("cancelled_closed");
    expect(trishul!.variants[0]?.specs.length_mm?.value).toBe(3000);
    expect(trishul!.variants[0]?.specs.weight_kg?.value).toBeNull();
    expect(trishul!.claims).toHaveLength(5);

    const osa = service.getSystemDossier("9k33-osa");
    expect(osa).not.toBeNull();
    expect(osa!.variants).toHaveLength(2);
    expect(osa!.variants.find((v) => v.variant_id === "var_osa_ak")?.specs.weight_kg?.value).toBe(128);
    expect(osa!.variants.find((v) => v.variant_id === "var_osa_akm")?.specs.length_mm?.value).toBe(3158);
    expect(osa!.claims).toHaveLength(5);

    const verifiedLineage = service.listLineage({ includeDisputed: false }).edges;
    const allLineage = service.listLineage({ includeDisputed: true }).edges;
    expect(verifiedLineage.length).toBe(22);
    expect(allLineage.length).toBe(23);
    expect(verifiedLineage.some((e) => e.relationship_id === "lin_kub_akash_disputed_layout")).toBe(false);
    expect(allLineage.some((e) => e.relationship_id === "lin_kub_akash_disputed_layout")).toBe(true);

    const industry = service.listIndustry({});
    expect(industry.organisations.length).toBe(18);
    expect(industry.relationships.find((r) => r.relationship_id === "orgrel_tetraedr_bdl_osa_talks")?.status).toBe("mou_proposed_only");
    expect(service.getOrganisationDetail("bdl")?.relatedSystems.some((s) => s.system_id === "sys_9k33_osa")).toBe(true);
    expect(service.getOrganisationDetail("nonexistent-org")).toBeNull();

    const proc = service.listProcurement({ systemId: "sys_trishul" }).milestones;
    expect(proc).toHaveLength(5);
    expect(proc.some((m) => m.milestone_status === "cancelled")).toBe(true);

    expect(service.exportDataset("lineage", "csv").body).toContain("lin_pechora_to_volna");
    expect(service.exportDataset("industry", "csv").body).toContain("orgrel_mod_adtl_pechora");

    // Slice 3: Canonical SourceConflicts, Versioned Evidence Coverage Rubric & Multi-System 3D Register
    const conflicts = service.listConflicts({}).conflicts;
    expect(conflicts).toHaveLength(15);
    expect(conflicts.find((c) => c.conflict_id === "CNF-AKASH-01")?.status).toBe("editorially_resolved");
    expect(conflicts.find((c) => c.conflict_id === "CNF-AKASH-03")?.status).toBe("unresolved");

    const pechoraConflict = service.getConflictDetail("CNF-PECHORA-01");
    expect(pechoraConflict).not.toBeNull();
    expect(pechoraConflict!.competingClaims.some((c) => c.claim_id === "clm_pechora_005")).toBe(true);
    expect(pechoraConflict!.sources.length).toBeGreaterThanOrEqual(3);
    expect(service.getConflictDetail("CNF-NONEXISTENT")).toBeNull();

    const coverage = service.listEvidenceCoverage({});
    expect(coverage.rubric.rubric_version).toBe("2026.11.v1");
    expect(coverage.snapshots).toHaveLength(41);
    const trishulSnap = coverage.snapshots.find((s) => s.subject_id === "sys_trishul");
    expect(trishulSnap?.dimension_results.find((d) => d.dimension === "operators")?.status).toBe("not_applicable");
    expect(coverage.snapshots.find((s) => s.subject_id === "sys_s75_dvina")?.hard_stops.length).toBeGreaterThan(0);

    expect(service.listThreeDAssets()).toHaveLength(26);
    expect(vlsrsam!.threeDAssets.some((a) => a.asset_id === "ast_vlsrsam_3d_01")).toBe(true);
    expect(osa!.threeDAssets.some((a) => a.asset_id === "ast_osa_3d_01")).toBe(true);
    expect(service.exportDataset("conflicts", "csv").body).toContain("CNF-TRISHUL-01");
    expect(service.exportDataset("coverage", "json").body).toContain("2026.11.v1");

    // Slice 4: Batch 04-05 Systems + Countries + CoverageUniverse/ResearchGaps + Datasets Checksums & JSONL
    const barak8 = service.getSystemDossier("barak-8");
    expect(barak8).not.toBeNull();
    expect(barak8!.variants.find((v) => v.variant_id === "var_barak8_mrsam")?.specs.range_km_max?.value).toBe(70);
    expect(barak8!.variants.find((v) => v.variant_id === "var_barak8_lrsam")?.specs.range_km_max?.value).toBeNull();

    const kusha = service.getSystemDossier("project-kusha");
    expect(kusha).not.toBeNull();
    expect(kusha!.variants[0]?.specs.range_km_max?.value).toBeNull();

    const countriesRes = service.listCountries({});
    expect(countriesRes.countries).toHaveLength(8);
    const usaDetail = service.getCountryDetail("united-states");
    expect(usaDetail).not.toBeNull();
    expect(usaDetail!.verifiedSystems.map((s) => s.slug)).toEqual(["mim-104-patriot"]);
    expect(usaDetail!.researchGaps.length).toBeGreaterThanOrEqual(1);

    const gapsRes = service.listResearchGaps({});
    expect(gapsRes.coverageUniverse.coverage_universe_id).toBe("universe_global_2026_11");
    expect(gapsRes.gaps).toHaveLength(16);
    expect(gapsRes.countryByDecade.some((c) => c.row_key === "country_chn" && c.cell_state === "verified")).toBe(true);

    const releases = service.listDatasetReleases();
    expect(releases).toHaveLength(18);
    // Slice F9 (B-08): the newest release shows the digests frozen at publication.
    const latestRelease = service.getDatasetReleaseDetail("rel_2026_12_v18_p6");
    expect(latestRelease).not.toBeNull();
    expect(latestRelease!.version).toBe("1.10.0");
    expect(latestRelease!.freeze_status).toBe("frozen");
    expect(latestRelease!.frozen_at).toBe("2026-12-20");
    expect(latestRelease!.files).toHaveLength(36);
    // v1.9.0 was frozen from the current data, so every download still matches its published digest.
    expect(latestRelease!.files!.every((f) => f.matches_release)).toBe(true);
    // P6 added systems, claims, events, sources and photographs: v1.9.0 keeps its published digests and reports exactly what changed.
    const p5 = service.getDatasetReleaseDetail("rel_2026_12_v17_p5")!;
    expect(p5.version).toBe("1.9.0");
    expect([...new Set(p5.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // P5 added photographs and their sources: v1.8.0 keeps its published digests and reports exactly what changed.
    const p4 = service.getDatasetReleaseDetail("rel_2026_12_v16_p4")!;
    expect(p4.version).toBe("1.8.0");
    expect([...new Set(p4.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // P4 added eight systems with their sources, claims, events and rounds: v1.7.0 keeps its published
    // digests and reports exactly which downloads changed since.
    const p29 = service.getDatasetReleaseDetail("rel_2026_12_v15_p29")!;
    expect(p29.version).toBe("1.7.0");
    expect(p29.frozen_at).toBe("2026-12-09");
    expect([...new Set(p29.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // P2-9 added three photographs and their sources: v1.6.0 keeps its published digests and reports
    // exactly which downloads changed since.
    const s7 = service.getDatasetReleaseDetail("rel_2026_12_v14_s7")!;
    expect(s7.version).toBe("1.6.0");
    expect(s7.frozen_at).toBe("2026-12-07");
    expect([...new Set(s7.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // Realism slices S6 and S7 added Commons recordings and photographs (sources and media; coverage counts
    // media): v1.5.0 keeps its published digests and reports exactly which downloads changed since.
    const f12 = service.getDatasetReleaseDetail("rel_2026_12_v13_f12")!;
    expect(f12.version).toBe("1.5.0");
    expect(f12.frozen_at).toBe("2026-12-03");
    expect([...new Set(f12.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // Slice F12 added sources (and S6 media): v1.4.0 keeps its published digests and reports exactly what changed.
    const f11 = service.getDatasetReleaseDetail("rel_2026_12_v12_f11")!;
    expect(f11.freeze_status).toBe("frozen");
    expect([...new Set(f11.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // Slice F11 added sources and missile dimensions (and S6 media): v1.3.0 keeps its published digests and reports exactly what changed.
    const f10 = service.getDatasetReleaseDetail("rel_2026_12_v11_f10")!;
    expect(f10.freeze_status).toBe("frozen");
    expect([...new Set(f10.files!.filter((f) => !f.matches_release).map((f) => f.dataset))].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    // v1.2.0 still reports the F10 photographs as well (sources were already listed as changed).
    const f9 = service.getDatasetReleaseDetail("rel_2026_12_v10_f9")!;
    expect(f9.freeze_status).toBe("frozen");
    const changed = f9.files!.filter((f) => !f.matches_release).map((f) => f.dataset);
    // The coverage export counts media per system, so it changes with them.
    expect([...new Set(changed)].sort()).toEqual(["claims", "coverage", "media", "sources", "systems", "timeline"]);
    expect(f9.files!.filter((f) => f.matches_release).length).toBe(18);
    // Releases published before F9 have no stored digests and say so.
    const previous = service.getDatasetReleaseDetail("rel_2026_11_v9_slice9");
    expect(previous!.freeze_status).toBe("not_recorded");
    expect(previous!.files).toBeUndefined();

    const gapsJsonl = service.exportDataset("research_gaps", "jsonl");
    expect(gapsJsonl.contentType).toContain("application/x-ndjson");
    const expectedDigest = createHash("sha256").update(gapsJsonl.body, "utf8").digest("hex");
    expect(latestRelease!.checksums?.["research_gaps.jsonl"]).toBe(expectedDigest);

    // Slice 5: Multilingual EN/HI Glossary, Museum Trails, Correction Flagging & Editorial Quarantine Separation
    const terms = service.listGlossary({});
    expect(terms).toHaveLength(16);
    expect(service.listGlossary({ q: "satah se hawa" }).map((t) => t.term_id)).toContain("gls_sam");
    expect(service.listGlossary({ q: "सतह से हवा" }).map((t) => t.term_id)).toContain("gls_sam");

    const glsExport = service.exportDataset("glossary", "json");
    expect(glsExport.body).not.toContain("machine_draft");

    const cleanTrails = service.listMuseumTrails({});
    expect(cleanTrails).toHaveLength(3);
    expect(cleanTrails.every((t) => t.review_health === "verified_clean")).toBe(true);

    // Queued correction targeting a trail claim flips that trail's health to needs_review_pending_correction without hiding it
    const pendingForTrail = service.submitCorrection({
      targetType: "claim",
      targetId: "clm_akash_001",
      description: "Flagging claim during Slice 5 repository test to confirm trail review flag.",
    });
    const flaggedAkashTrail = service.getMuseumTrail("trl_akash_evolution");
    expect(flaggedAkashTrail?.review_health).toBe("needs_review_pending_correction");
    expect(flaggedAkashTrail?.flagged_correction_ids).toContain(pendingForTrail.correction_id);

    const decided = service.decideCorrection({
      correctionId: pendingForTrail.correction_id,
      status: "approved_noted",
      actor: "test_reviewer",
      reviewerNote: "Verified against baseline dossier.",
    });
    expect(decided?.status).toBe("approved_noted");
    expect(service.getMuseumTrail("trl_akash_evolution")?.review_health).toBe("verified_clean");
    expect(service.listAuditLogs(10).some((a) => a.entity_id === pendingForTrail.correction_id)).toBe(
      true
    );

    // Slice 6: Batch 06 Systems (VL-Shtil, Barak-1, 2K22 Tunguska) + ML Research Lab Payload
    const vlShtil = service.getSystemDossier("vl-shtil");
    expect(vlShtil).not.toBeNull();
    expect(vlShtil!.variants.some((v) => v.variant_id === "var_vl_shtil")).toBe(true);
    expect(vlShtil!.variants[0]?.specs.range_km_max?.value).toBeNull();

    const barak1 = service.getSystemDossier("barak-1");
    expect(barak1).not.toBeNull();
    expect(barak1!.claims.some((c) => c.claim_id === "clm_barak1_002")).toBe(true);

    const tunguska = service.getSystemDossier("2k22-tunguska");
    expect(tunguska).not.toBeNull();
    expect(tunguska!.claims.some((c) => c.claim_id === "clm_tunguska_001")).toBe(true);

    const labPayload = service.getResearchLabPayload(repoRoot);
    expect(labPayload.mlLabReport?.model_card.model_id).toBe("atlas-procedural-silhouette-mlp-v1");
    expect(labPayload.timelineAnomalies.length).toBeGreaterThan(5);
    expect(labPayload.releaseDiffs).toHaveLength(17);
    expect(labPayload.linkHealth?.counts.total_checked).toBeGreaterThanOrEqual(15);
    expect(JSON.stringify(labPayload.publicCorrectionLog)).not.toContain("contact_note");

    // Slice 7: Batch 07 Strela/Igla MANPADS, Expanded Documentary Media Archive & Side-by-Side Compare
    const igla = service.getSystemDossier("strela-igla-manpads");
    expect(igla).not.toBeNull();
    expect(igla!.variants.map((v) => v.variant_id)).toEqual([
      "var_igla_legacy",
      "var_igla_s_india",
    ]);
    expect(igla!.variants[0]?.specs.range_km_max?.value).toBeNull();
    expect(igla!.claims.some((c) => c.claim_id === "clm_igla_003")).toBe(true);

    const allMedia = service.listMedia({}).media;
    expect(allMedia.length).toBeGreaterThanOrEqual(29);
    expect(allMedia.some((m) => m.media_id === "med_kusha_mod_2026_video")).toBe(true);
    expect(allMedia.some((m) => m.media_id === "med_vshorads_mod_2026_video")).toBe(true);
    expect(allMedia.some((m) => m.media_id === "med_pechora_sindoor_2025")).toBe(true);
    expect(allMedia.some((m) => m.media_id === "med_osam_nanuchka_pd")).toBe(true);

    const compare = service.getCompareWorkspace(["akash", "barak-8", "strela-igla-manpads"]);
    expect(compare.entries).toHaveLength(3);
    expect(compare.editorialNotice).toContain("Not publicly verified");

    // Slice 8-9: Batch 08-09 (Kvadrat, Strela-10, 4K33 Osa-M -> 22/22 India), Global Comparator Scope Isolation & Consent Quarantine
    const indiaScoped = service.listSystemsCatalog({ page: 1, pageSize: 50, scope: "india_focus" });
    const cmpScoped = service.listSystemsCatalog({ page: 1, pageSize: 20, scope: "global_comparator" });
    expect(indiaScoped.systems).toHaveLength(23);
    expect(cmpScoped.systems).toHaveLength(18);

    const contrib = service.submitArchiveContribution({
      contributorName: "Private Veteran Oral Witness",
      contributionType: "oral_history",
      systemId: "sys_s125_pechora",
      narrativeSummary: "Confidential oral history note recalling 1984 Pechora maintenance logistics without operational positions.",
      rightsDeclaration: "Contributor retains privacy pending triage; no auto-publish.",
      attributionPreference: "anonymous_archival",
      consentConfirmed: true,
      consentVersion: "consent_v1_2026_11",
    });
    expect(contrib.status).toBe("quarantined_pending");
    expect(repo.searchApprovedClaims("Private Veteran Oral Witness Pechora maintenance logistics")).toHaveLength(0);
    const updatedLab = service.getResearchLabPayload(repoRoot);
    expect(updatedLab.contributionSummary?.total).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(updatedLab.contributionSummary)).not.toContain("Private Veteran Oral Witness");
  });

  it("queues public corrections separately without altering approved claims or search corpus", () => {
    const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const service = new AtlasService(repo);

    const queued = service.submitCorrection({
      targetType: "claim",
      targetId: "clm_akash_009",
      description: "Test correction submission referencing a synthetic fictional specification of 999 km.",
      suggestedSourceUrl: "https://www.pib.gov.in/",
    });

    expect(queued.status).toBe("pending");
    expect(queued.correction_id).toMatch(/^cor_/);

    // Ensure unapproved correction text never leaks into approved search corpus
    const searchHits = repo.searchApprovedClaims("999 km synthetic fictional");
    expect(searchHits).toHaveLength(0);
  });

  it("falls back to OS temp directory when serverless bundle is read-only", () => {
    const prevVercel = process.env.VERCEL;
    process.env.VERCEL = "1";
    try {
      const dbPath = resolveWritableDbPath(repoRoot);
      expect(dbPath).toContain("bharat-air-defence-atlas");
      expect(dbPath.endsWith("atlas.sqlite")).toBe(true);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
    }
  });
});
