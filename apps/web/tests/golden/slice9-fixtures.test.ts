import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createAssistantRetrievalPort } from "../../src/application/assistant-service";
import { mergeResearchLabGovernance } from "../../src/application/atlas-service";
import type { ResearchLabPayload } from "../../src/domain/types";
import {
  ExtractiveCitationAdapter,
  runFailClosedAssistantQuery,
} from "../../src/infrastructure/rag/extractive-provider";
import {
  getSharedPostgresRepositoryIfConfigured,
  POSTGRES_ATLAS_SQL,
  PostgresAtlasRepository,
  type PgQueryable,
} from "../../src/infrastructure/postgres/postgres-repository";
import { SqliteAtlasRepository } from "../../src/infrastructure/sqlite/atlas-repository";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

function extractPgSchemaColumns(sqlText: string): Map<string, Set<string>> {
  const tableCols = new Map<string, Set<string>>();
  const createRe = /CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\n\);/g;
  for (const m of sqlText.matchAll(createRe)) {
    const table = m[1]!;
    const cols = new Set<string>();
    for (const line of m[2]!.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || /^(PRIMARY KEY|FOREIGN KEY|UNIQUE|CONSTRAINT|CHECK)\b/i.test(trimmed)) continue;
      const colMatch = /^([a-z_][a-z0-9_]*)\s+/i.exec(trimmed);
      if (colMatch) cols.add(colMatch[1]!);
    }
    tableCols.set(table, cols);
  }
  const alterRe = /ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS ([a-z_][a-z0-9_]*)/gi;
  for (const m of sqlText.matchAll(alterRe)) {
    const set = tableCols.get(m[1]!) ?? new Set<string>();
    set.add(m[2]!);
    tableCols.set(m[1]!, set);
  }
  return tableCols;
}

describe("Release 3 Slice 9 & Postgres/OpenAPI Parity Gates", () => {
  it("enforces scope filtering, archive contributions, corrections, upload promotion, and fail-closed PG activation", async () => {
    expect(await getSharedPostgresRepositoryIfConfigured({ ATLAS_STORAGE_BACKEND: "sqlite", DATABASE_URL: "" })).toBeNull();
    expect(await getSharedPostgresRepositoryIfConfigured({ ATLAS_STORAGE_BACKEND: "postgres", DATABASE_URL: "" })).toBeNull();

    const queries: Array<{ sql: string; params: unknown[] | undefined }> = [];
    const mockDb: PgQueryable = {
      async query<T>(sql: string, params?: unknown[]) {
        queries.push({ sql, params });
        if (sql === POSTGRES_ATLAS_SQL.listVerifiedSystems) {
          return {
            rowCount: 2,
            rows: [
              {
                system_id: "sys_osa_m",
                slug: "osa-m",
                family_id: "fam_osa_m",
                name: "4K33 Osa-M / SA-N-4 Gecko",
                aliases_json: ["SA-N-4 Gecko"],
                taxonomy_category: "naval_point_sam",
                secondary_taxonomy: "sr_point_sam",
                programme_status: "legacy_retired",
                verification_status: "verified_published",
                atlas_scope: "india_focus",
                country_of_origin: "Soviet Union (USSR)",
                lead_services_json: ["svc_navy"],
                summary: "Naval SAM",
                last_reviewed_at: "2026-11-29",
                reviewer: "editor",
              },
              {
                system_id: "sys_patriot_cmp",
                slug: "mim-104-patriot",
                family_id: "fam_patriot_cmp",
                name: "MIM-104 Patriot",
                aliases_json: ["Patriot"],
                taxonomy_category: "lr_area_sam",
                secondary_taxonomy: null,
                programme_status: "global_comparator",
                verification_status: "verified_published",
                atlas_scope: "global_comparator",
                country_of_origin: "United States",
                lead_services_json: [],
                summary: "US comparator",
                last_reviewed_at: "2026-11-29",
                reviewer: "editor",
              },
            ] as unknown as T[],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.insertArchiveContribution) {
          return { rowCount: 1, rows: [{ created_at: "2026-11-29T09:00:00Z" } as unknown as T] };
        }
        if (sql === POSTGRES_ATLAS_SQL.updateArchiveContributionDecision) {
          return {
            rowCount: 1,
            rows: [
              {
                contribution_id: String(params?.[0] ?? "ctr_1"),
                contributor_name: "Cdr. X (Retd.)",
                affiliation_note: "INS Godavari veteran",
                contribution_type: "oral_history",
                system_id: "sys_osa_m",
                narrative_summary: "Refit recollection stored cleanly.",
                source_reference_url: null,
                rights_declaration: "Archival oral history consent",
                attribution_preference: "anonymous_archival",
                consent_confirmed: true,
                consent_version: "consent_v1_2026_11",
                status: String(params?.[1] ?? "approved_for_research"),
                reviewer_note: String(params?.[2] ?? "Verified note"),
                reviewed_by: String(params?.[3] ?? "editor"),
                reviewed_at: "2026-11-29T09:05:00Z",
                created_at: "2026-11-29T09:00:00Z",
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.updateCorrectionDecision) {
          return {
            rowCount: 1,
            rows: [
              {
                correction_id: String(params?.[0] ?? "cor_1"),
                target_type: "system",
                target_id: "sys_osa_m",
                description: "Clarify Durg class pennant K71 commission date",
                suggested_source_url: null,
                contact_note: "private@example.com",
                status: String(params?.[1] ?? "approved_noted"),
                created_at: "2026-11-29T09:10:00Z",
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.promoteQuarantinedUpload) {
          return {
            rowCount: 1,
            rows: [
              {
                upload_id: String(params?.[0] ?? "upl_1"),
                original_filename: "archive.pdf",
                declared_mime: "application/pdf",
                detected_kind: "application/pdf",
                sha256: "abc",
                byte_size: 1200,
                page_count: 2,
                extracted_text_preview: "Preview text",
                scan_status: "approved_promoted",
                safety_notes: "Clean PDF",
                uploaded_by: "researcher1",
                uploaded_at: "2026-11-29T09:15:00Z",
                reviewed_by: String(params?.[1] ?? "editor"),
                reviewed_at: "2026-11-29T09:20:00Z",
              } as unknown as T,
            ],
          };
        }
        return { rowCount: 0, rows: [] as T[] };
      },
    };

    const pgRepo = new PostgresAtlasRepository(mockDb);
    const indiaSystems = await pgRepo.listVerifiedSystems({ scope: "india_focus" });
    expect(indiaSystems.map((s) => s.system_id)).toEqual(["sys_osa_m"]);
    expect(indiaSystems[0]?.country_of_origin).toBe("Soviet Union (USSR)");

    const cmpSystems = await pgRepo.listVerifiedSystems({ scope: "global_comparator" });
    expect(cmpSystems.map((s) => s.system_id)).toEqual(["sys_patriot_cmp"]);

    await expect(
      pgRepo.createArchiveContribution({
        contributorName: "Cdr. X (Retd.)",
        contributionType: "oral_history",
        narrativeSummary: "Refit recollection stored cleanly.",
        rightsDeclaration: "Archival oral history consent",
        attributionPreference: "anonymous_archival",
        consentConfirmed: false,
        consentVersion: "consent_v1_2026_11",
      })
    ).rejects.toThrow(/consent/i);

    const created = await pgRepo.createArchiveContribution({
      contributorName: "Cdr. X (Retd.)",
      affiliationNote: "INS Godavari veteran",
      contributionType: "oral_history",
      systemId: "sys_osa_m",
      narrativeSummary: "Refit recollection stored cleanly.",
      rightsDeclaration: "Archival oral history consent",
      attributionPreference: "anonymous_archival",
      consentConfirmed: true,
      consentVersion: "consent_v1_2026_11",
    });
    expect(created.status).toBe("quarantined_pending");
    expect(created.consent_confirmed).toBe(true);

    const decided = await pgRepo.decideArchiveContribution({
      contributionId: created.contribution_id,
      status: "approved_for_research",
      actor: "senior_editor",
      reviewerNote: "Corroborates declassified hull chronology.",
    });
    expect(decided?.status).toBe("approved_for_research");

    const corrDecided = await pgRepo.decideCorrection({
      correctionId: "cor_1",
      status: "approved_noted",
      actor: "senior_editor",
      reviewerNote: "Verified against Naval List.",
    });
    expect(corrDecided?.status).toBe("approved_noted");

    const promoted = await pgRepo.promoteQuarantinedUpload("upl_1", "senior_editor");
    expect(promoted?.scan_status).toBe("approved_promoted");
    expect(queries.filter((q) => q.sql === POSTGRES_ATLAS_SQL.insertAuditLog)).toHaveLength(4);

    const baseLab: ResearchLabPayload = {
      datasetVersion: "1.1.0-slice9",
      mlLabReport: null,
      timelineAnomalies: [],
      releaseDiffs: [],
      linkHealth: null,
      publicCorrectionLog: [],
      correctionCounts: { total: 0, pending: 0, approved_noted: 0, rejected: 0 },
    };
    const mergedLab = mergeResearchLabGovernance(baseLab, [corrDecided!], [decided!]);
    expect(mergedLab.correctionCounts.approved_noted).toBe(1);
    expect(mergedLab.contributionSummary?.approved_for_research).toBe(1);
    const serialized = JSON.stringify(mergedLab);
    expect(serialized).not.toContain("private@example.com");
    expect(serialized).not.toContain("Cdr. X (Retd.)");
    expect(serialized).not.toContain("Refit recollection stored cleanly");
  });

  it("verifies scripts/postgres_migrate_and_seed.mjs INSERT columns match 001_initial_pgvector_schema.sql 1:1", () => {
    const schemaSql = fs.readFileSync(
      path.join(repoRoot, "apps", "web", "src", "infrastructure", "postgres", "001_initial_pgvector_schema.sql"),
      "utf8"
    );
    const migrateJs = fs.readFileSync(
      path.join(repoRoot, "scripts", "postgres_migrate_and_seed.mjs"),
      "utf8"
    );
    const schemaCols = extractPgSchemaColumns(schemaSql);

    const insertRe = /INSERT INTO (\w+)\s*\(([^)]+)\)/g;
    const matchedTables: string[] = [];
    for (const m of migrateJs.matchAll(insertRe)) {
      const table = m[1]!;
      const cols = m[2]!.split(",").map((c) => c.trim()).filter(Boolean);
      matchedTables.push(table);
      const validCols = schemaCols.get(table);
      expect(validCols, `Unknown table ${table} in postgres_migrate_and_seed.mjs`).toBeDefined();
      for (const col of cols) {
        expect(validCols!.has(col), `Column ${table}.${col} missing in 001_initial_pgvector_schema.sql`).toBe(true);
      }
    }
    expect(matchedTables).toEqual(
      expect.arrayContaining(["systems", "subsystems", "source_conflicts", "country_profiles", "dataset_releases"])
    );
  });

  it("verifies OpenAPI 3.1 contract declares /contributions and /editorial/contributions* under paths: before components:", () => {
    const openapiText = fs.readFileSync(
      path.join(repoRoot, "docs", "API_CONTRACTS", "openapi.yaml"),
      "utf8"
    );
    const pathsIdx = openapiText.indexOf("\npaths:");
    const compIdx = openapiText.indexOf("\ncomponents:");
    expect(pathsIdx).toBeGreaterThan(-1);
    expect(compIdx).toBeGreaterThan(pathsIdx);

    for (const routeKey of [
      "\n  /contributions:",
      "\n  /editorial/contributions:",
      "\n  /editorial/contributions/{id}:",
      "\n  /health:",
    ]) {
      const idx = openapiText.indexOf(routeKey);
      expect(idx, `${routeKey.trim()} missing from openapi.yaml`).toBeGreaterThan(pathsIdx);
      expect(idx, `${routeKey.trim()} misplaced inside components:`).toBeLessThan(compIdx);
    }
    expect(openapiText).toContain("contributionSummary: { type: object }");
    expect(openapiText).toContain("HealthResponse:");
  });

  it("bridges PostgreSQL hybrid claim retrieval & glossary translation review with audit logging", async () => {
    const sqliteRepo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
    const auditLogs: Array<{ sql: string; params: unknown[] | undefined }> = [];
    const mockDb: PgQueryable = {
      async query<T>(sql: string, params?: unknown[]) {
        if (sql === POSTGRES_ATLAS_SQL.insertAuditLog) {
          auditLogs.push({ sql, params });
        }
        if (sql === POSTGRES_ATLAS_SQL.hybridSearchApprovedClaims) {
          return {
            rowCount: 1,
            rows: [
              {
                claim_id: "clm_osam_durg_commissioned",
                subject_id: "sys_osa_m",
                variant_id: "var_osam_durg",
                service_id: "svc_navy",
                category: "deployment",
                predicate: "platform_commissioning_window",
                object_value: "1976-1978 Project 1234E Durg-class corvettes carried SA-N-4 Gecko",
                value_type: "text",
                event_date: "1976-01-01",
                date_precision: "year",
                evidence_status: "verified_primary",
                confidence_rationale: "Mock PG test hit",
                review_status: "approved",
                reviewer: "editor",
                contradiction_ids_json: [],
                rank_score: 0.95,
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.listEvidenceByClaimIds) {
          return {
            rowCount: 1,
            rows: [
              {
                evidence_id: "ev_osam_pg_1",
                claim_id: "clm_osam_durg_commissioned",
                source_id: "src_br_durg_class",
                locator: "Durg Class Register",
                excerpt: "INS Vijaydurg and sister corvettes entered Indian Navy service with SA-N-4 Gecko.",
                source_title: "Bharat Rakshak Durg Class",
                source_publisher: "Bharat Rakshak",
                canonical_url: "https://www.bharat-rakshak.com/indiannavy/database/ships/durg-class/",
                publication_date: "2020-01-01",
                accessed_date: "2026-11-29",
                tier: 3,
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.getGlossaryTerm) {
          return {
            rowCount: 1,
            rows: [
              {
                term_id: "gls_sam",
                term: "Surface-to-Air Missile",
                canonical_term: "Surface-to-Air Missile",
                language_tag: "en",
                definition: "Ground or ship-launched anti-aircraft missile.",
                aliases_json: ["SAM"],
                transliterations_json: ["Satah se Hawa mein Maar karne wali Missile"],
                related_term_ids_json: [],
                related_system_ids_json: ["sys_akash"],
                source_evidence_ids_json: ["src_ddp_akash"],
                translations_json: [
                  {
                    language_tag: "hi",
                    term: "सतह से हवा में मार करने वाली मिसाइल",
                    transliteration: "Satah se Hawa mein Maar karne wali Missile",
                    definition: "ज़मीन या जहाज़ से दागी जाने वाली विमान-रोधी मिसाइल।",
                    translator_or_reviewer: "draft",
                    reviewed_at: "2026-11-28",
                    status: "machine_draft",
                    evidence_ids: ["src_ddp_akash"],
                  },
                ],
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.updateGlossaryTranslations) {
          const translationsJson = JSON.parse(String(params?.[1] ?? "[]"));
          return {
            rowCount: 1,
            rows: [
              {
                term_id: String(params?.[0] ?? "gls_sam"),
                term: "Surface-to-Air Missile",
                canonical_term: "Surface-to-Air Missile",
                language_tag: "en",
                definition: "Ground or ship-launched anti-aircraft missile.",
                aliases_json: ["SAM"],
                transliterations_json: ["Satah se Hawa mein Maar karne wali Missile"],
                related_term_ids_json: [],
                related_system_ids_json: ["sys_akash"],
                source_evidence_ids_json: ["src_ddp_akash"],
                translations_json: translationsJson,
              } as unknown as T,
            ],
          };
        }
        return { rowCount: 0, rows: [] as T[] };
      },
    };

    const pgRepo = new PostgresAtlasRepository(mockDb);
    const port = createAssistantRetrievalPort(sqliteRepo, pgRepo);
    const ans = await runFailClosedAssistantQuery(port, new ExtractiveCitationAdapter(), {
      question: "Which Project 1234E Durg-class corvettes carried SA-N-4 Gecko?",
      systemId: "sys_osa_m",
    });
    expect(ans.status).toBe("answered");
    expect(ans.answer).toContain("Durg-class");
    expect(ans.citations[0]?.claimId).toBe("clm_osam_durg_commissioned");

    const updatedTerm = await pgRepo.reviewGlossaryTranslation({
      termId: "gls_sam",
      languageTag: "hi",
      status: "approved",
      actor: "senior_editor",
    });
    expect(updatedTerm?.translations[0]?.status).toBe("approved");
    expect(updatedTerm?.translations[0]?.translator_or_reviewer).toBe("senior_editor");
    expect(auditLogs).toHaveLength(1);
  });
});
