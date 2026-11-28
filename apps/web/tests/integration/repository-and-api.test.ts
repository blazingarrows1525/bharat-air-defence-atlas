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

    const catalog = service.listSystemsCatalog({ page: 1, pageSize: 20 });
    expect(catalog.systems).toHaveLength(8);
    expect(catalog.systems.map((s) => s.slug)).toEqual([
      "9k33-osa",
      "akash",
      "m1-volna",
      "s125-pechora",
      "s75-dvina",
      "sea-cat",
      "trishul",
      "vlsrsam",
    ]);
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
    expect(vlsrsam!.media).toHaveLength(3);
    expect(vlsrsam!.media.some((m) => m.media_id === "med_vlsrsam_mod_2025_video")).toBe(true);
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
    expect(verifiedLineage.length).toBe(12);
    expect(allLineage.length).toBe(13);
    expect(verifiedLineage.some((e) => e.relationship_id === "lin_kub_akash_disputed_layout")).toBe(false);
    expect(allLineage.some((e) => e.relationship_id === "lin_kub_akash_disputed_layout")).toBe(true);

    const industry = service.listIndustry({});
    expect(industry.organisations.length).toBe(13);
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
    expect(conflicts).toHaveLength(11);
    expect(conflicts.find((c) => c.conflict_id === "CNF-AKASH-01")?.status).toBe("editorially_resolved");
    expect(conflicts.find((c) => c.conflict_id === "CNF-AKASH-03")?.status).toBe("unresolved");

    const pechoraConflict = service.getConflictDetail("CNF-PECHORA-01");
    expect(pechoraConflict).not.toBeNull();
    expect(pechoraConflict!.competingClaims.some((c) => c.claim_id === "clm_pechora_005")).toBe(true);
    expect(pechoraConflict!.sources.length).toBeGreaterThanOrEqual(3);
    expect(service.getConflictDetail("CNF-NONEXISTENT")).toBeNull();

    const coverage = service.listEvidenceCoverage({});
    expect(coverage.rubric.rubric_version).toBe("2026.11.v1");
    expect(coverage.snapshots).toHaveLength(8);
    const trishulSnap = coverage.snapshots.find((s) => s.subject_id === "sys_trishul");
    expect(trishulSnap?.dimension_results.find((d) => d.dimension === "operators")?.status).toBe("not_applicable");
    expect(coverage.snapshots.find((s) => s.subject_id === "sys_s75_dvina")?.hard_stops.length).toBeGreaterThan(0);

    expect(service.listThreeDAssets()).toHaveLength(9);
    expect(vlsrsam!.threeDAssets.some((a) => a.asset_id === "ast_vlsrsam_3d_01")).toBe(true);
    expect(osa!.threeDAssets.some((a) => a.asset_id === "ast_osa_3d_01")).toBe(true);
    expect(service.exportDataset("conflicts", "csv").body).toContain("CNF-TRISHUL-01");
    expect(service.exportDataset("coverage", "json").body).toContain("2026.11.v1");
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
