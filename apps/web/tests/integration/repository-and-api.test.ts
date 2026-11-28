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
    expect(catalog.systems).toHaveLength(6);
    expect(catalog.systems.map((s) => s.slug)).toEqual([
      "m1-volna",
      "akash",
      "s125-pechora",
      "s75-dvina",
      "sea-cat",
      "vlsrsam",
    ].sort((a, b) => a.localeCompare(b)));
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
