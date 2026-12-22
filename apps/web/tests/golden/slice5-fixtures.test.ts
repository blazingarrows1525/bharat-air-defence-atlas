import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateMuseumTrailIntegrity,
  getAuthoritativeTranslation,
  searchGlossaryTerms,
} from "../../src/domain/glossary-and-museum";
import type { GlossaryTermRecord, MuseumTrailRecord } from "../../src/domain/types";
import {
  POSTGRES_ATLAS_SQL,
  PostgresAtlasRepository,
  type PgQueryable,
} from "../../src/infrastructure/postgres/postgres-repository";
import { runIsolatedQuarantineScan } from "../../src/infrastructure/security/quarantine-worker";
import {
  authenticateEditorialCredentials,
  roleHasPermission,
  signEditorialSessionToken,
  verifyEditorialSessionToken,
} from "../../src/infrastructure/security/rbac";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

function buildMinimalValidPdf(textContent: string): Buffer {
  // Valid single-page uncompressed PDF stream parseable by pypdf.PdfReader
  const escaped = textContent.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const streamBody = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET\n`;
  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(streamBody, "utf8")} >> stream\n${streamBody}endstream\nendobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

describe("Slice 5 Golden Fixtures & Security Gates (Sections 13.3, 17.2B, 23.7, 23.9)", () => {
  it("Fixture 1: Glossary enforces machine_draft exclusion and multi-script transliteration search", () => {
    const terms: GlossaryTermRecord[] = [
      {
        term_id: "syn_gls_sam",
        term: "Surface-to-Air Missile (SAM)",
        canonical_term: "Surface-to-Air Missile (SAM)",
        language_tag: "en",
        source_language_term: null,
        acronym: "SAM",
        aliases: ["air defence missile"],
        transliterations: ["satah se hawa mein maar karne wali missile"],
        definition: "Guided surface-launched aerial interceptor.",
        context_note: null,
        related_term_ids: [],
        related_system_ids: ["sys_akash"],
        source_evidence_ids: ["src_ddp_akash"],
        translations: [
          {
            language_tag: "hi",
            term: "सतह से हवा में मार करने वाली मिसाइल",
            transliteration: "satah se hawa mein maar karne wali missile",
            definition: "सत्यापित हिंदी परिभाषा।",
            translator_or_reviewer: "hindi_reviewer",
            reviewed_at: "2026-11-28",
            status: "approved",
            evidence_ids: ["src_ddp_akash"],
          },
        ],
      },
      {
        term_id: "syn_gls_draft_only",
        term: "Hypergolic Propellant",
        canonical_term: "Hypergolic Propellant",
        language_tag: "en",
        source_language_term: null,
        acronym: null,
        aliases: [],
        transliterations: [],
        definition: "Spontaneously igniting liquid fuel-oxidiser.",
        context_note: null,
        related_term_ids: [],
        related_system_ids: [],
        source_evidence_ids: [],
        translations: [
          {
            language_tag: "hi",
            term: "असत्यापित मशीन ड्राफ्ट",
            transliteration: "draft",
            definition: "Unverified MT draft that must never appear authoritative.",
            translator_or_reviewer: null,
            reviewed_at: null,
            status: "machine_draft",
            evidence_ids: [],
          },
        ],
      },
    ];

    const approvedHi = getAuthoritativeTranslation(terms[0]!, "hi");
    expect(approvedHi.translation?.status).toBe("approved");
    expect(approvedHi.usedCanonicalFallback).toBe(false);

    // Draft-only Hindi MUST NOT return authoritative translation; falls back cleanly to EN
    const draftHi = getAuthoritativeTranslation(terms[1]!, "hi");
    expect(draftHi.translation).toBeNull();
    expect(draftHi.usedCanonicalFallback).toBe(true);
    expect(draftHi.hasUnreviewedDraftForLang).toBe(true);

    // Transliteration & Devanagari search both resolve to the single canonical record
    expect(searchGlossaryTerms(terms, { query: "satah se hawa" }).map((t) => t.term_id)).toEqual([
      "syn_gls_sam",
    ]);
    expect(searchGlossaryTerms(terms, { query: "सतह से हवा" }).map((t) => t.term_id)).toEqual([
      "syn_gls_sam",
    ]);
    // Unreviewed machine_draft strings are excluded from default authoritative search
    expect(searchGlossaryTerms(terms, { query: "असत्यापित मशीन" })).toHaveLength(0);
  });

  it("Fixture 2: MuseumTrail detects pending corrections and retracted/missing references without silent substitution", () => {
    const trail: MuseumTrailRecord = {
      trail_id: "syn_trl_1",
      slug: "syn-trail",
      title: "Synthetic Trail",
      subtitle: "Sub",
      theme: "test",
      estimated_minutes: 3,
      learning_outcomes: [],
      approval_status: "approved",
      curator: "curator",
      last_reviewed_at: "2026-11-28",
      steps: [
        {
          step_id: "stp_1",
          step_order: 1,
          title: "Step 1",
          learning_takeaway: "Takeaway",
          narrative: "Narrative",
          evidence_caveat: "Caveat",
          caption_text: "Caption",
          system_id: "sys_akash",
          variant_id: "var_akash_mk1",
          claim_ids: ["clm_akash_001"],
          event_id: "evt_1",
          media_id: null,
          conflict_id: null,
          glossary_term_ids: ["gls_sam"],
        },
      ],
    };

    const approvedIds = {
      systems: new Set(["sys_akash"]),
      claims: new Set(["clm_akash_001"]),
      events: new Set(["evt_1"]),
      media: new Set<string>(),
      conflicts: new Set<string>(),
      terms: new Set(["gls_sam"]),
    };

    const clean = evaluateMuseumTrailIntegrity(trail, approvedIds, []);
    expect(clean.review_health).toBe("verified_clean");
    expect(clean.flagged_correction_ids).toEqual([]);

    const flagged = evaluateMuseumTrailIntegrity(trail, approvedIds, [
      {
        correction_id: "cor_123",
        target_type: "claim",
        target_id: "clm_akash_001",
        description: "Pending editorial check on Akash claim",
        suggested_source_url: null,
        contact_note: null,
        status: "pending",
        created_at: "2026-11-29T00:00:00Z",
      },
    ]);
    expect(flagged.review_health).toBe("needs_review_pending_correction");
    expect(flagged.flagged_correction_ids).toEqual(["cor_123"]);

    const retracted = evaluateMuseumTrailIntegrity(
      trail,
      { ...approvedIds, claims: new Set<string>() },
      []
    );
    expect(retracted.review_health).toBe("needs_review_missing_reference");
    expect(retracted.missing_reference_ids).toContain("clm_akash_001");
  });

  // Three Python starts in a row, each limited to 15 s by the worker itself. On a busy machine they
  // can pass vitest's default 5 s together, so this test's limit covers the worker's own.
  it("Fixture 3: Isolated Python pypdf quarantine worker extracts valid PDF and rejects spoofed MZ / XSS files", async () => {
    const validPdf = buildMinimalValidPdf("DRDO Akash primary PIB verification excerpt");
    const validScan = await runIsolatedQuarantineScan({
      repoRoot,
      filename: "pib_release_test.pdf",
      declaredMime: "application/pdf",
      bytes: validPdf,
    });
    try {
      expect(validScan.result.ok).toBe(true);
      expect(validScan.result.scan_status).toBe("quarantined_extracted");
      expect(validScan.result.detected_kind).toBe("application/pdf");
      expect(validScan.result.page_count).toBe(1);
      expect(validScan.result.extracted_text_preview).toContain("DRDO Akash");
      expect(validScan.result.sha256).toBe(createHash("sha256").update(validPdf).digest("hex"));
    } finally {
      if (fs.existsSync(validScan.stagedPath)) fs.unlinkSync(validScan.stagedPath);
    }

    const mzSpoof = await runIsolatedQuarantineScan({
      repoRoot,
      filename: "malware.pdf",
      declaredMime: "application/pdf",
      bytes: Buffer.from("MZ\x90\x00\x03fake-executable-payload", "binary"),
    });
    expect(mzSpoof.result.ok).toBe(false);
    expect(mzSpoof.result.scan_status).toBe("rejected_unsafe");
    expect(mzSpoof.result.safety_notes.toLowerCase()).toContain("executable");

    const xssSpoof = await runIsolatedQuarantineScan({
      repoRoot,
      filename: "xss.pdf",
      declaredMime: "application/pdf",
      bytes: Buffer.from("<script>alert('xss')</script>", "utf8"),
    });
    expect(xssSpoof.result.ok).toBe(false);
    expect(xssSpoof.result.scan_status).toBe("rejected_unsafe");
  }, 60_000);

  it("Fixture 4: RBAC fail-closed env check, HMAC token verification, and role permission boundaries", () => {
    const unconfigured = authenticateEditorialCredentials("admin", "secret", {});
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.user).toBeNull();

    const env = {
      ATLAS_SESSION_SECRET: "unit-test-super-secret-key-at-least-32-chars",
      ATLAS_ADMIN_CREDENTIALS: "aria:researcher:pass1,ravi:reviewer:pass2,meera:editor:pass3",
    };

    const badPass = authenticateEditorialCredentials("aria", "wrong", env);
    expect(badPass.configured).toBe(true);
    expect(badPass.user).toBeNull();

    const researcher = authenticateEditorialCredentials("aria", "pass1", env).user!;
    expect(researcher.role).toBe("researcher");
    expect(roleHasPermission(researcher.role, "quarantine:upload")).toBe(true);
    expect(roleHasPermission(researcher.role, "corrections:decide")).toBe(false);
    expect(roleHasPermission(researcher.role, "quarantine:approve_promote")).toBe(false);

    const token = signEditorialSessionToken(researcher, {
      secret: env.ATLAS_SESSION_SECRET,
    })!;
    expect(
      verifyEditorialSessionToken(token, { secret: env.ATLAS_SESSION_SECRET })?.username
    ).toBe("aria");
    expect(
      verifyEditorialSessionToken(`${token}tampered`, { secret: env.ATLAS_SESSION_SECRET })
    ).toBeNull();
  });

  it("Fixture 5: PostgresAtlasRepository async driver executes parameterized SQL + pgvector hybrid queries cleanly", async () => {
    const queries: Array<{ sql: string; params: unknown[] | undefined }> = [];
    const mockDb: PgQueryable = {
      async query<T>(sql: string, params?: unknown[]) {
        queries.push({ sql, params });
        if (sql === POSTGRES_ATLAS_SQL.listVerifiedSystems) {
          return {
            rowCount: 1,
            rows: [
              {
                system_id: "sys_akash",
                slug: "akash",
                family_id: "fam_akash",
                name: "Akash",
                aliases_json: ["Akash SAM"],
                taxonomy_category: "sr_point_sam",
                secondary_taxonomy: null,
                programme_status: "indigenous_inducted",
                verification_status: "verified_published",
                lead_services_json: ["svc_iaf"],
                summary: "Summary",
                last_reviewed_at: "2026-11-28",
                reviewer: "editor",
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.hybridSearchWithPgvector) {
          return {
            rowCount: 1,
            rows: [
              {
                claim_id: "clm_akash_001",
                subject_id: "sys_akash",
                variant_id: "var_akash_mk1",
                service_id: "svc_iaf",
                category: "envelope",
                predicate: "range",
                object_value: "4.5 km to 25 km",
                value_type: "text",
                event_date: "2015-07-10",
                date_precision: "day",
                evidence_status: "officially_documented",
                confidence_rationale: "PIB/DDP",
                review_status: "approved",
                reviewer: "editor",
                contradiction_ids_json: [],
                rank_score: 0.94,
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.listEvidenceByClaimIds) {
          return {
            rowCount: 1,
            rows: [
              {
                evidence_id: "ev_1",
                claim_id: "clm_akash_001",
                source_id: "src_ddp_akash",
                locator: "System Card",
                excerpt: "4.5 km to 25 km",
                canonical_url: "https://www.ddpmod.gov.in/",
              } as unknown as T,
            ],
          };
        }
        if (sql === POSTGRES_ATLAS_SQL.insertQuarantinedUpload) {
          return { rowCount: 1, rows: [{ uploaded_at: "2026-11-29T00:00:00Z" } as unknown as T] };
        }
        return { rowCount: 0, rows: [] as T[] };
      },
    };

    const pgRepo = new PostgresAtlasRepository(mockDb);
    const systems = await pgRepo.listVerifiedSystems({});
    expect(systems).toHaveLength(1);
    expect(systems[0]?.system_id).toBe("sys_akash");

    const hits = await pgRepo.searchApprovedClaimsHybrid("Akash range", "sys_akash", [0.1, 0.2, 0.3]);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.score).toBeCloseTo(0.94, 2);
    expect(hits[0]?.claim.evidence[0]?.source_id).toBe("src_ddp_akash");
    expect(queries.some((q) => q.sql.includes("c.embedding <=> $3::vector"))).toBe(true);

    const qRes = await pgRepo.recordQuarantinedUpload({
      uploadId: "upl_test_1",
      originalFilename: "doc.pdf",
      declaredMime: "application/pdf",
      detectedKind: "application/pdf",
      sha256: "abc",
      byteSize: 1024,
      pageCount: 1,
      extractedTextPreview: "Preview",
      fullExtractedText: "Full",
      scanStatus: "quarantined_extracted",
      safetyNotes: "Safe",
      uploadedBy: "aria",
    });
    expect(qRes.upload_id).toBe("upl_test_1");
    expect(queries.some((q) => q.sql === POSTGRES_ATLAS_SQL.insertAuditLog)).toBe(true);
  });
});
