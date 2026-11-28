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
    expect(catalog.systems).toHaveLength(1);
    expect(catalog.systems[0]?.slug).toBe("akash");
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
    expect(dossier!.sources).toHaveLength(16);
    expect(dossier!.events).toHaveLength(16);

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
    expect(csv.body).not.toContain("pending");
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
