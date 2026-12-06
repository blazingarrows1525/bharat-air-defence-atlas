import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { buildCoverageHeatmaps } from "../../domain/coverage-universe";
import {
  computeSystemCoverageSnapshot,
  RUBRIC_DEFINITION_SUMMARY,
} from "../../domain/coverage-rubric";
import {
  assertNoTransitiveLineageInference,
  isVerifiedLineageEdge,
} from "../../domain/invariants";
import { evaluateMuseumTrailIntegrity } from "../../domain/glossary-and-museum";
import type {
  ArchiveContributionRecord,
  ArchiveContributionStatus,
  ArchiveContributionType,
  AtlasScope,
  AtomicClaimRecord,
  AuditLogEntry,
  CorrectionSubmissionRecord,
  CountryProfileRecord,
  CoverageHeatmapCell,
  CoverageUniverseRecord,
  DatasetReleaseRecord,
  EvidenceCoverageSnapshot,
  EvidenceRecord,
  GlossaryTermRecord,
  GlossaryTranslationRecord,
  GlossaryTranslationStatus,
  LineageRelationshipRecord,
  MediaAssetRecord,
  MediaAssetWithLinks,
  MediaClaimLinkRecord,
  MuseumTrailRecord,
  MuseumTrailStepRecord,
  OrganisationRecord,
  OrganisationRelationshipRecord,
  QuarantinedUploadRecord,
  QuarantineScanStatus,
  ResearchGapRecord,
  RubricDefinitionSummary,
  SamSystemRecord,
  ServiceRecord,
  SourceConflictRecord,
  SubsystemRecord,
  SystemSchematicProfile,
  TimelineEventRecord,
  VariantRecord,
} from "../../domain/types";

export type StorageBackendMode = "sqlite" | "postgres";

export interface StorageBackendStatus {
  mode: StorageBackendMode;
  configuredDatabaseUrl: boolean;
  postgresSchemaPath: string;
  postgresSchemaReady: boolean;
  note: string;
}

export interface PgQueryable {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<{ rows: T[]; rowCount: number | null }>;
}

/**
 * Inspects staging / managed PostgreSQL configuration.
 */
export function getStorageBackendStatus(
  env: Record<string, string | undefined> = process.env
): StorageBackendStatus {
  const requested = (env.ATLAS_STORAGE_BACKEND ?? "sqlite").trim().toLowerCase();
  const hasDbUrl = Boolean(env.DATABASE_URL?.trim());
  const candidatePaths = [
    path.resolve(process.cwd(), "src", "infrastructure", "postgres", "001_initial_pgvector_schema.sql"),
    path.resolve(process.cwd(), "apps", "web", "src", "infrastructure", "postgres", "001_initial_pgvector_schema.sql"),
  ];
  const schemaPath = candidatePaths.find((p) => fs.existsSync(/*turbopackIgnore: true*/ p)) ?? candidatePaths[0]!;
  const schemaExists = fs.existsSync(/*turbopackIgnore: true*/ schemaPath);

  if (requested === "postgres" && hasDbUrl) {
    return {
      mode: "postgres",
      configuredDatabaseUrl: true,
      postgresSchemaPath: schemaPath,
      postgresSchemaReady: schemaExists,
      note: "PostgreSQL backend active with DATABASE_URL and live async pg Pool repository.",
    };
  }

  return {
    mode: "sqlite",
    configuredDatabaseUrl: hasDbUrl,
    postgresSchemaPath: schemaPath,
    postgresSchemaReady: schemaExists,
    note: hasDbUrl
      ? "DATABASE_URL detected while ATLAS_STORAGE_BACKEND remains sqlite (safe default)."
      : "Using embedded SQLite + FTS5 store; PostgreSQL + pgvector migration SQL and async repository ready when DATABASE_URL is configured.",
  };
}

/**
 * Parameterized PostgreSQL + pgvector queries mirrored 1:1 with AtlasRepository contracts.
 */
export const POSTGRES_ATLAS_SQL = {
  listVerifiedSystems:
    "SELECT * FROM systems WHERE verification_status = 'verified_published' ORDER BY name ASC",
  getSystemBySlug:
    "SELECT * FROM systems WHERE slug = $1 AND verification_status = 'verified_published' LIMIT 1",
  listApprovedClaimsBySystem:
    "SELECT * FROM claims WHERE subject_id = $1 AND review_status = 'approved' ORDER BY COALESCE(event_date, '9999') ASC, claim_id ASC",
  listEvidenceByClaimIds:
    "SELECT e.*, s.title AS source_title, s.publisher AS source_publisher, s.canonical_url, s.publication_date, s.accessed_date, s.tier FROM evidence e JOIN sources s ON s.source_id = e.source_id WHERE e.claim_id = ANY($1::text[])",
  hybridSearchApprovedClaims: `
    SELECT c.*, ts_rank_cd(c.search_tsv, plainto_tsquery('english', $1)) AS rank_score
    FROM claims c
    WHERE c.review_status = 'approved'
      AND ($2::text IS NULL OR c.subject_id = $2)
      AND c.search_tsv @@ plainto_tsquery('english', $1)
    ORDER BY rank_score DESC
    LIMIT 16
  `,
  hybridSearchWithPgvector: `
    SELECT c.*,
      (ts_rank_cd(c.search_tsv, plainto_tsquery('english', $1)) +
       CASE WHEN $3::vector IS NOT NULL AND c.embedding IS NOT NULL
         THEN (1 - (c.embedding <=> $3::vector))
         ELSE 0 END) AS rank_score
    FROM claims c
    WHERE c.review_status = 'approved'
      AND ($2::text IS NULL OR c.subject_id = $2)
      AND (c.search_tsv @@ plainto_tsquery('english', $1) OR ($3::vector IS NOT NULL AND c.embedding IS NOT NULL))
    ORDER BY rank_score DESC
    LIMIT 16
  `,
  insertCorrectionPending: `
    INSERT INTO correction_submissions (
      correction_id, target_type, target_id, description,
      suggested_source_url, contact_note, status
    ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
    RETURNING correction_id, status, created_at
  `,
  listCorrections:
    "SELECT * FROM correction_submissions ORDER BY created_at DESC, correction_id DESC",
  updateCorrectionDecision: `
    UPDATE correction_submissions
    SET status = $2, reviewer_note = $3, reviewed_by = $4, reviewed_at = NOW()
    WHERE correction_id = $1
    RETURNING *
  `,
  promoteQuarantinedUpload: `
    UPDATE quarantined_uploads
    SET scan_status = 'approved_promoted', reviewed_by = $2, reviewed_at = NOW()
    WHERE upload_id = $1 AND scan_status = 'quarantined_extracted'
    RETURNING *
  `,
  listAuditLogs:
    "SELECT * FROM audit_logs ORDER BY created_at DESC, audit_id DESC LIMIT $1",
  listApprovedMediaBySystem:
    "SELECT * FROM media_assets WHERE system_id = $1 AND review_status = 'approved' ORDER BY COALESCE(event_date, publication_date, '9999') DESC, media_id ASC",
  listApprovedMediaClaimLinks:
    "SELECT l.* FROM media_claim_links l JOIN media_assets m ON m.media_id = l.media_id WHERE l.review_status = 'approved' AND m.review_status = 'approved'",
  listLineageRelationships:
    "SELECT * FROM lineage_relationships WHERE ($1::boolean OR (review_status = 'approved' AND evidence_status NOT IN ('claimed_disputed', 'inferred', 'unknown'))) ORDER BY COALESCE(valid_from, '9999') ASC, relationship_id ASC",
  listOrganisationRelationships:
    "SELECT * FROM organisation_relationships WHERE review_status = 'approved' ORDER BY COALESCE(start_date, '9999') ASC, relationship_id ASC",
  getOrganisationBySlug:
    "SELECT * FROM organisations WHERE slug = $1 LIMIT 1",
  listProcurementMilestones:
    "SELECT t.*, s.slug AS system_slug, s.name AS system_name FROM timeline_events t JOIN systems s ON s.system_id = t.system_id WHERE s.verification_status = 'verified_published' ORDER BY t.event_date ASC, t.event_id ASC",
  listSourceConflicts:
    "SELECT c.* FROM source_conflicts c JOIN systems s ON s.system_id = c.subject_id ORDER BY c.conflict_id ASC",
  getSourceConflictById:
    "SELECT c.* FROM source_conflicts c JOIN systems s ON s.system_id = c.subject_id WHERE c.conflict_id = $1 LIMIT 1",
  listCountries:
    "SELECT * FROM country_profiles ORDER BY in_coverage_universe DESC, name ASC",
  listResearchGaps:
    "SELECT * FROM research_gaps ORDER BY CASE priority_tier WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, gap_id ASC",
  listDatasetReleases:
    "SELECT * FROM dataset_releases ORDER BY release_id DESC",
  listGlossary:
    "SELECT * FROM glossary ORDER BY COALESCE(canonical_term, term) ASC",
  getGlossaryTerm:
    "SELECT * FROM glossary WHERE term_id = $1 LIMIT 1",
  updateGlossaryTranslations:
    "UPDATE glossary SET translations_json = $2::jsonb WHERE term_id = $1 RETURNING *",
  listMuseumTrails:
    "SELECT * FROM museum_trails WHERE approval_status = 'approved' ORDER BY trail_id ASC",
  insertQuarantinedUpload: `
    INSERT INTO quarantined_uploads (
      upload_id, original_filename, declared_mime, detected_kind, sha256,
      byte_size, page_count, extracted_text_preview, full_extracted_text,
      scan_status, safety_notes, uploaded_by
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING *
  `,
  listQuarantinedUploads:
    "SELECT * FROM quarantined_uploads ORDER BY uploaded_at DESC, upload_id DESC",
  insertArchiveContribution: `
    INSERT INTO archive_contributions (
      contribution_id, contributor_name, affiliation_note, contribution_type,
      system_id, narrative_summary, source_reference_url, rights_declaration,
      attribution_preference, consent_confirmed, consent_version, status,
      reviewer_note, reviewed_by, reviewed_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'quarantined_pending',NULL,NULL,NULL)
    RETURNING created_at
  `,
  listArchiveContributions:
    "SELECT * FROM archive_contributions ORDER BY created_at DESC, contribution_id DESC",
  updateArchiveContributionDecision: `
    UPDATE archive_contributions
    SET status = $2, reviewer_note = $3, reviewed_by = $4, reviewed_at = NOW()
    WHERE contribution_id = $1
    RETURNING *
  `,
  insertAuditLog: `
    INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at)
    VALUES ($1, $2, $3, $4, $5, NOW())
  `,
};

function parseJsonCol<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

/**
 * Full async PostgreSQL + pgvector repository implementation using `pg` Pool or an injected PgQueryable.
 */
export class PostgresAtlasRepository {
  private readonly db: PgQueryable;

  constructor(pool: PgQueryable) {
    this.db = pool;
  }

  static async fromEnv(connectionString?: string): Promise<PostgresAtlasRepository> {
    const cs = (connectionString ?? process.env.DATABASE_URL ?? "").trim();
    if (!cs) {
      throw new Error("DATABASE_URL must be configured to instantiate PostgresAtlasRepository.");
    }
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: cs });
    return new PostgresAtlasRepository(pool);
  }

  async listVerifiedSystems(filters?: {
    q?: string;
    service?: string;
    status?: string;
    category?: string;
    scope?: "all" | AtlasScope;
  }): Promise<SamSystemRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listVerifiedSystems);
    const systems = res.rows.map(
      (row): SamSystemRecord => ({
        system_id: String(row.system_id),
        slug: String(row.slug),
        family_id: String(row.family_id),
        name: String(row.name),
        aliases: parseJsonCol<string[]>(row.aliases_json, []),
        taxonomy_category: String(row.taxonomy_category),
        secondary_taxonomy: row.secondary_taxonomy ? String(row.secondary_taxonomy) : null,
        programme_status: String(row.programme_status),
        verification_status: String(row.verification_status),
        atlas_scope:
          row.atlas_scope === "global_comparator" ? "global_comparator" : "india_focus",
        country_of_origin: row.country_of_origin ? String(row.country_of_origin) : undefined,
        lead_services: parseJsonCol<string[]>(row.lead_services_json, []),
        summary: String(row.summary),
        known_highlights: parseJsonCol<string[]>(row.known_highlights_json, []),
        evidence_gaps: parseJsonCol<string[]>(row.evidence_gaps_json, []),
        schematic_profile: parseJsonCol<SystemSchematicProfile | undefined>(
          row.schematic_profile_json,
          undefined
        ),
        last_reviewed_at: String(row.last_reviewed_at),
        reviewer: String(row.reviewer),
      })
    );

    const qLower = (filters?.q ?? "").trim().toLowerCase();
    return systems.filter((s) => {
      if (
        filters?.scope &&
        filters.scope !== "all" &&
        (s.atlas_scope ?? "india_focus") !== filters.scope
      ) {
        return false;
      }
      if (filters?.service && !s.lead_services.includes(filters.service)) return false;
      if (filters?.status && s.programme_status !== filters.status) return false;
      if (filters?.category && s.taxonomy_category !== filters.category) return false;
      if (qLower) {
        const hay = `${s.name} ${s.slug} ${s.secondary_taxonomy ?? ""} ${s.country_of_origin ?? ""} ${s.aliases.join(" ")} ${s.summary}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }

  async searchApprovedClaimsHybrid(
    question: string,
    systemId?: string,
    embeddingVector?: number[] | null
  ): Promise<Array<{ claim: AtomicClaimRecord; score: number }>> {
    const vecLiteral =
      embeddingVector && embeddingVector.length > 0
        ? `[${embeddingVector.join(",")}]`
        : null;

    const res = vecLiteral
      ? await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.hybridSearchWithPgvector, [
          question,
          systemId ?? null,
          vecLiteral,
        ])
      : await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.hybridSearchApprovedClaims, [
          question,
          systemId ?? null,
        ]);

    const claimIds = res.rows.map((r) => String(r.claim_id));
    if (claimIds.length === 0) return [];

    const evRes = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.listEvidenceByClaimIds,
      [claimIds]
    );
    const evByClaim = new Map<string, EvidenceRecord[]>();
    for (const r of evRes.rows) {
      const list = evByClaim.get(String(r.claim_id)) ?? [];
      list.push({
        evidence_id: String(r.evidence_id),
        claim_id: String(r.claim_id),
        source_id: String(r.source_id),
        locator: String(r.locator),
        excerpt: String(r.excerpt),
        source_title: r.source_title ? String(r.source_title) : undefined,
        source_publisher: r.source_publisher ? String(r.source_publisher) : undefined,
        canonical_url: r.canonical_url ? String(r.canonical_url) : undefined,
        publication_date: r.publication_date ? String(r.publication_date) : null,
        accessed_date: r.accessed_date ? String(r.accessed_date) : undefined,
        tier: r.tier !== undefined ? Number(r.tier) : undefined,
      });
      evByClaim.set(String(r.claim_id), list);
    }

    return res.rows.map((r) => ({
      score: Number(r.rank_score ?? 1),
      claim: {
        claim_id: String(r.claim_id),
        subject_id: String(r.subject_id),
        variant_id: r.variant_id ? String(r.variant_id) : null,
        service_id: r.service_id ? String(r.service_id) : null,
        category: String(r.category),
        predicate: String(r.predicate),
        object_value: String(r.object_value),
        value_type: String(r.value_type),
        event_date: r.event_date ? String(r.event_date) : null,
        date_precision: String(r.date_precision) as AtomicClaimRecord["date_precision"],
        evidence_status: String(r.evidence_status) as AtomicClaimRecord["evidence_status"],
        confidence_rationale: String(r.confidence_rationale),
        review_status: String(r.review_status) as AtomicClaimRecord["review_status"],
        reviewer: String(r.reviewer),
        contradiction_ids: parseJsonCol<string[]>(r.contradiction_ids_json, []),
        evidence: evByClaim.get(String(r.claim_id)) ?? [],
      },
    }));
  }

  private mapGlossaryRow(r: Record<string, unknown>): GlossaryTermRecord {
    return {
      term_id: String(r.term_id),
      term: String(r.term),
      canonical_term: String(r.canonical_term ?? r.term),
      language_tag: String(r.language_tag ?? "en"),
      source_language_term: r.source_language_term ? String(r.source_language_term) : null,
      acronym: r.acronym ? String(r.acronym) : null,
      aliases: parseJsonCol<string[]>(r.aliases_json, []),
      transliterations: parseJsonCol<string[]>(r.transliterations_json, []),
      definition: String(r.definition),
      context_note: r.context_note ? String(r.context_note) : null,
      related_term_ids: parseJsonCol<string[]>(r.related_term_ids_json, []),
      related_system_ids: parseJsonCol<string[]>(r.related_system_ids_json, []),
      source_evidence_ids: parseJsonCol<string[]>(r.source_evidence_ids_json, []),
      translations: parseJsonCol<GlossaryTranslationRecord[]>(r.translations_json, []),
    };
  }

  async listGlossary(): Promise<GlossaryTermRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listGlossary);
    return res.rows.map((r) => this.mapGlossaryRow(r));
  }

  async getGlossaryTerm(termId: string): Promise<GlossaryTermRecord | null> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.getGlossaryTerm,
      [termId]
    );
    const row = res.rows[0];
    return row ? this.mapGlossaryRow(row) : null;
  }

  async reviewGlossaryTranslation(input: {
    termId: string;
    languageTag: string;
    status: GlossaryTranslationStatus;
    reviewedTerm?: string;
    reviewedDefinition?: string;
    actor: string;
  }): Promise<GlossaryTermRecord | null> {
    const term = await this.getGlossaryTerm(input.termId);
    if (!term) return null;

    const now = new Date().toISOString().slice(0, 10);
    const updatedTranslations = [...term.translations];
    const idx = updatedTranslations.findIndex(
      (t) => t.language_tag.toLowerCase() === input.languageTag.toLowerCase()
    );
    if (idx >= 0) {
      const prev = updatedTranslations[idx]!;
      updatedTranslations[idx] = {
        ...prev,
        term: input.reviewedTerm ?? prev.term,
        definition: input.reviewedDefinition ?? prev.definition,
        status: input.status,
        translator_or_reviewer: input.actor,
        reviewed_at: now,
      };
    } else if (input.reviewedTerm && input.reviewedDefinition) {
      updatedTranslations.push({
        language_tag: input.languageTag,
        term: input.reviewedTerm,
        transliteration: input.reviewedTerm,
        definition: input.reviewedDefinition,
        translator_or_reviewer: input.actor,
        reviewed_at: now,
        status: input.status,
        evidence_ids: term.source_evidence_ids,
      });
    } else {
      return null;
    }

    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.updateGlossaryTranslations,
      [input.termId, JSON.stringify(updatedTranslations)]
    );
    const row = res.rows[0];
    if (!row) return null;

    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      `glossary_translation_${input.status}_${input.languageTag}`,
      "glossary",
      input.termId,
      input.actor,
    ]);

    return this.mapGlossaryRow(row);
  }

  async listMuseumTrails(): Promise<MuseumTrailRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listMuseumTrails);
    return res.rows.map((r) => ({
      trail_id: String(r.trail_id),
      slug: String(r.slug),
      title: String(r.title),
      subtitle: String(r.subtitle),
      theme: String(r.theme),
      estimated_minutes: Number(r.estimated_minutes),
      learning_outcomes: parseJsonCol<string[]>(r.learning_outcomes_json, []),
      approval_status: String(r.approval_status) as MuseumTrailRecord["approval_status"],
      curator: String(r.curator),
      last_reviewed_at: String(r.last_reviewed_at),
      steps: parseJsonCol<MuseumTrailStepRecord[]>(r.steps_json, []),
    }));
  }

  async listLineageRelationships(includeDisputed = false): Promise<LineageRelationshipRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.listLineageRelationships,
      [includeDisputed]
    );
    const mapped = res.rows.map(
      (r): LineageRelationshipRecord => ({
        relationship_id: String(r.relationship_id),
        from_entity_id: String(r.from_entity_id),
        to_entity_id: String(r.to_entity_id),
        from_label: String(r.from_label),
        to_label: String(r.to_label),
        relation_type: String(r.relation_type) as LineageRelationshipRecord["relation_type"],
        valid_from: r.valid_from ? String(r.valid_from) : null,
        valid_to: r.valid_to ? String(r.valid_to) : null,
        date_precision: String(r.date_precision) as LineageRelationshipRecord["date_precision"],
        relationship_note: String(r.relationship_note),
        evidence_status: String(r.evidence_status) as LineageRelationshipRecord["evidence_status"],
        confidence_label: String(r.confidence_label) as LineageRelationshipRecord["confidence_label"],
        claim_ids: parseJsonCol<string[]>(r.claim_ids_json, []),
        source_ids: parseJsonCol<string[]>(r.source_ids_json, []),
        conflict_ids: parseJsonCol<string[]>(r.conflict_ids_json, []),
        review_status: String(r.review_status) as LineageRelationshipRecord["review_status"],
        reviewer: String(r.reviewer),
      })
    );
    assertNoTransitiveLineageInference(mapped);
    return includeDisputed ? mapped : mapped.filter(isVerifiedLineageEdge);
  }

  async listSourceConflicts(): Promise<SourceConflictRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listSourceConflicts);
    return res.rows.map((r) => ({
      conflict_id: String(r.conflict_id),
      subject_id: String(r.subject_id),
      topic: String(r.topic),
      conflict_type: String(r.conflict_type) as SourceConflictRecord["conflict_type"],
      status: String(r.status) as SourceConflictRecord["status"],
      nature_of_difference: String(r.nature_of_difference),
      summary: String(r.summary),
      editorial_disposition: String(r.editorial_disposition),
      competing_claim_ids: parseJsonCol<string[]>(r.competing_claim_ids_json, []),
      source_ids: parseJsonCol<string[]>(r.source_ids_json, []),
      resolution_evidence_ids: parseJsonCol<string[]>(r.resolution_evidence_ids_json, []),
      competing_claims_side_a: parseJsonCol<{ label: string; source_ids: string[]; statement: string } | null>(
        r.competing_claims_side_a_json,
        null
      ) ?? {
        label: "Side A",
        source_ids: parseJsonCol<string[]>(r.source_ids_json, []),
        statement: String(r.summary ?? ""),
      },
      competing_claims_side_b: parseJsonCol<{ label: string; source_ids: string[]; statement: string } | null>(
        r.competing_claims_side_b_json,
        null
      ) ?? {
        label: "Side B",
        source_ids: parseJsonCol<string[]>(r.resolution_evidence_ids_json, []),
        statement: String(r.editorial_disposition ?? ""),
      },
      reviewed_at: String(r.reviewed_at ?? ""),
      reviewer_id: String(r.reviewer_id ?? ""),
      disposition_history: parseJsonCol(r.disposition_history_json, []),
    }));
  }

  async createCorrection(input: {
    targetType: "system" | "claim" | "source" | "timeline_event";
    targetId: string;
    description: string;
    suggestedSourceUrl?: string;
    contactNote?: string;
  }): Promise<CorrectionSubmissionRecord> {
    const id = `cor_${randomUUID().slice(0, 12)}`;
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.insertCorrectionPending,
      [
        id,
        input.targetType,
        input.targetId,
        input.description,
        input.suggestedSourceUrl ?? null,
        input.contactNote ?? null,
      ]
    );
    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      "correction_queued",
      input.targetType,
      input.targetId,
      "public_submission",
    ]);
    const row = res.rows[0] ?? {};
    return {
      correction_id: id,
      target_type: input.targetType,
      target_id: input.targetId,
      description: input.description,
      suggested_source_url: input.suggestedSourceUrl ?? null,
      contact_note: input.contactNote ?? null,
      status: "pending",
      created_at: String(row.created_at ?? new Date().toISOString()),
    };
  }

  async recordQuarantinedUpload(input: {
    uploadId: string;
    originalFilename: string;
    declaredMime: string;
    detectedKind: string;
    sha256: string;
    byteSize: number;
    pageCount: number | null;
    extractedTextPreview: string;
    fullExtractedText: string;
    scanStatus: QuarantineScanStatus;
    safetyNotes: string;
    uploadedBy: string;
  }): Promise<QuarantinedUploadRecord> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.insertQuarantinedUpload,
      [
        input.uploadId,
        input.originalFilename,
        input.declaredMime,
        input.detectedKind,
        input.sha256,
        input.byteSize,
        input.pageCount,
        input.extractedTextPreview,
        input.fullExtractedText,
        input.scanStatus,
        input.safetyNotes,
        input.uploadedBy,
      ]
    );
    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      `upload_${input.scanStatus}`,
      "quarantined_upload",
      input.uploadId,
      input.uploadedBy,
    ]);
    const r = res.rows[0] ?? {};
    return {
      upload_id: input.uploadId,
      original_filename: input.originalFilename,
      declared_mime: input.declaredMime,
      detected_kind: input.detectedKind,
      sha256: input.sha256,
      byte_size: input.byteSize,
      page_count: input.pageCount,
      extracted_text_preview: input.extractedTextPreview,
      scan_status: input.scanStatus,
      safety_notes: input.safetyNotes,
      uploaded_by: input.uploadedBy,
      uploaded_at: String(r.uploaded_at ?? new Date().toISOString()),
      reviewed_by: null,
      reviewed_at: null,
    };
  }

  async listQuarantinedUploads(): Promise<QuarantinedUploadRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.listQuarantinedUploads
    );
    return res.rows.map((r) => ({
      upload_id: String(r.upload_id),
      original_filename: String(r.original_filename),
      declared_mime: String(r.declared_mime),
      detected_kind: String(r.detected_kind),
      sha256: String(r.sha256),
      byte_size: Number(r.byte_size),
      page_count: r.page_count !== null && r.page_count !== undefined ? Number(r.page_count) : null,
      extracted_text_preview: String(r.extracted_text_preview),
      scan_status: String(r.scan_status) as QuarantineScanStatus,
      safety_notes: String(r.safety_notes),
      uploaded_by: String(r.uploaded_by),
      uploaded_at: String(r.uploaded_at),
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
    }));
  }

  async listDatasetReleases(): Promise<DatasetReleaseRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listDatasetReleases);
    return res.rows.map((r) => ({
      release_id: String(r.release_id),
      version: String(r.version),
      schema_version: String(r.schema_version),
      created_at: String(r.created_at),
      data_cutoff: String(r.data_cutoff),
      summary: String(r.summary),
      record_counts: parseJsonCol<Record<string, number>>(r.record_counts_json, {}),
      excluded_record_counts: parseJsonCol<Record<string, number>>(
        r.excluded_record_counts_json,
        {}
      ),
      included_record_ids_sample: parseJsonCol<string[]>(
        r.included_record_ids_sample_json,
        []
      ),
      licence_statement: String(r.licence_statement),
      third_party_rights_caveat: String(r.third_party_rights_caveat),
      citation_text: String(r.citation_text),
      changelog_url: String(r.changelog_url),
      approval_status: String(r.approval_status) as DatasetReleaseRecord["approval_status"],
    }));
  }

  async createArchiveContribution(input: {
    contributorName: string;
    affiliationNote?: string;
    contributionType: ArchiveContributionType;
    systemId?: string;
    narrativeSummary: string;
    sourceReferenceUrl?: string;
    rightsDeclaration: string;
    attributionPreference: "named_credit" | "anonymous_archival";
    consentConfirmed: boolean;
    consentVersion: string;
  }): Promise<ArchiveContributionRecord> {
    if (!input.consentConfirmed) {
      throw new Error("Informed archival consent confirmation is required.");
    }
    const id = `ctr_${randomUUID().slice(0, 12)}`;
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.insertArchiveContribution,
      [
        id,
        input.contributorName,
        input.affiliationNote || null,
        input.contributionType,
        input.systemId || null,
        input.narrativeSummary,
        input.sourceReferenceUrl || null,
        input.rightsDeclaration,
        input.attributionPreference,
        true,
        input.consentVersion,
      ]
    );
    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      "archive_contribution_quarantined",
      "archive_contribution",
      id,
      "public_submission",
    ]);
    const r = res.rows[0] ?? {};
    return {
      contribution_id: id,
      contributor_name: input.contributorName,
      affiliation_note: input.affiliationNote || null,
      contribution_type: input.contributionType,
      system_id: input.systemId || null,
      narrative_summary: input.narrativeSummary,
      source_reference_url: input.sourceReferenceUrl || null,
      rights_declaration: input.rightsDeclaration,
      attribution_preference: input.attributionPreference,
      consent_confirmed: true,
      consent_version: input.consentVersion,
      status: "quarantined_pending",
      reviewer_note: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: String(r.created_at ?? new Date().toISOString()),
    };
  }

  async listArchiveContributions(): Promise<ArchiveContributionRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.listArchiveContributions
    );
    return res.rows.map((r) => ({
      contribution_id: String(r.contribution_id),
      contributor_name: String(r.contributor_name),
      affiliation_note: r.affiliation_note ? String(r.affiliation_note) : null,
      contribution_type: String(r.contribution_type) as ArchiveContributionType,
      system_id: r.system_id ? String(r.system_id) : null,
      narrative_summary: String(r.narrative_summary),
      source_reference_url: r.source_reference_url ? String(r.source_reference_url) : null,
      rights_declaration: String(r.rights_declaration),
      attribution_preference:
        r.attribution_preference === "anonymous_archival" ? "anonymous_archival" : "named_credit",
      consent_confirmed: Boolean(r.consent_confirmed),
      consent_version: String(r.consent_version),
      status: String(r.status) as ArchiveContributionStatus,
      reviewer_note: r.reviewer_note ? String(r.reviewer_note) : null,
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
      created_at: String(r.created_at),
    }));
  }

  async decideArchiveContribution(input: {
    contributionId: string;
    status: ArchiveContributionStatus;
    actor: string;
    reviewerNote: string;
  }): Promise<ArchiveContributionRecord | null> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.updateArchiveContributionDecision,
      [input.contributionId, input.status, input.reviewerNote, input.actor]
    );
    const r = res.rows[0];
    if (!r) return null;

    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      `contribution_${input.status}:${input.reviewerNote.slice(0, 80)}`,
      "archive_contribution",
      input.contributionId,
      input.actor,
    ]);

    return {
      contribution_id: String(r.contribution_id),
      contributor_name: String(r.contributor_name),
      affiliation_note: r.affiliation_note ? String(r.affiliation_note) : null,
      contribution_type: String(r.contribution_type) as ArchiveContributionType,
      system_id: r.system_id ? String(r.system_id) : null,
      narrative_summary: String(r.narrative_summary),
      source_reference_url: r.source_reference_url ? String(r.source_reference_url) : null,
      rights_declaration: String(r.rights_declaration),
      attribution_preference:
        r.attribution_preference === "anonymous_archival" ? "anonymous_archival" : "named_credit",
      consent_confirmed: Boolean(r.consent_confirmed),
      consent_version: String(r.consent_version),
      status: String(r.status) as ArchiveContributionStatus,
      reviewer_note: r.reviewer_note ? String(r.reviewer_note) : null,
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
      created_at: String(r.created_at),
    };
  }

  async listCorrections(): Promise<CorrectionSubmissionRecord[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listCorrections);
    return res.rows.map((r) => ({
      correction_id: String(r.correction_id),
      target_type: String(r.target_type) as CorrectionSubmissionRecord["target_type"],
      target_id: String(r.target_id),
      description: String(r.description),
      suggested_source_url: r.suggested_source_url ? String(r.suggested_source_url) : null,
      contact_note: r.contact_note ? String(r.contact_note) : null,
      status: String(r.status) as CorrectionSubmissionRecord["status"],
      created_at: String(r.created_at),
    }));
  }

  async decideCorrection(input: {
    correctionId: string;
    status: "approved_noted" | "rejected" | "pending";
    actor: string;
    reviewerNote: string;
  }): Promise<CorrectionSubmissionRecord | null> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.updateCorrectionDecision,
      [input.correctionId, input.status, input.reviewerNote, input.actor]
    );
    const r = res.rows[0];
    if (!r) return null;

    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      `correction_${input.status}:${input.reviewerNote.slice(0, 80)}`,
      "correction_submission",
      input.correctionId,
      input.actor,
    ]);

    return {
      correction_id: String(r.correction_id),
      target_type: String(r.target_type) as CorrectionSubmissionRecord["target_type"],
      target_id: String(r.target_id),
      description: String(r.description),
      suggested_source_url: r.suggested_source_url ? String(r.suggested_source_url) : null,
      contact_note: r.contact_note ? String(r.contact_note) : null,
      status: String(r.status) as CorrectionSubmissionRecord["status"],
      created_at: String(r.created_at),
    };
  }

  async promoteQuarantinedUpload(
    uploadId: string,
    actor: string
  ): Promise<QuarantinedUploadRecord | null> {
    const res = await this.db.query<Record<string, unknown>>(
      POSTGRES_ATLAS_SQL.promoteQuarantinedUpload,
      [uploadId, actor]
    );
    const r = res.rows[0];
    if (!r) return null;

    await this.db.query(POSTGRES_ATLAS_SQL.insertAuditLog, [
      `aud_${randomUUID().slice(0, 12)}`,
      "upload_approved_promoted",
      "quarantined_upload",
      uploadId,
      actor,
    ]);

    return {
      upload_id: String(r.upload_id),
      original_filename: String(r.original_filename),
      declared_mime: String(r.declared_mime),
      detected_kind: String(r.detected_kind),
      sha256: String(r.sha256),
      byte_size: Number(r.byte_size),
      page_count: r.page_count !== null && r.page_count !== undefined ? Number(r.page_count) : null,
      extracted_text_preview: String(r.extracted_text_preview),
      scan_status: String(r.scan_status) as QuarantineScanStatus,
      safety_notes: String(r.safety_notes),
      uploaded_by: String(r.uploaded_by),
      uploaded_at: String(r.uploaded_at),
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
    };
  }

  async listAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
    const res = await this.db.query<Record<string, unknown>>(POSTGRES_ATLAS_SQL.listAuditLogs, [
      limit,
    ]);
    return res.rows.map((r) => ({
      audit_id: String(r.audit_id),
      action: String(r.action),
      entity_type: String(r.entity_type),
      entity_id: String(r.entity_id),
      actor: String(r.actor),
      created_at: String(r.created_at),
    }));
  }
}

let cachedPgRepo: { dbUrl: string; instance: PostgresAtlasRepository } | null = null;

/**
 * Returns a shared PostgresAtlasRepository when ATLAS_STORAGE_BACKEND=postgres
 * and DATABASE_URL are both configured; returns null in safe SQLite mode.
 */
export async function getSharedPostgresRepositoryIfConfigured(
  env: Record<string, string | undefined> = process.env
): Promise<PostgresAtlasRepository | null> {
  const status = getStorageBackendStatus(env);
  if (status.mode !== "postgres") return null;

  const dbUrl = (env.DATABASE_URL ?? "").trim();
  if (!dbUrl) return null;

  if (!cachedPgRepo || cachedPgRepo.dbUrl !== dbUrl) {
    cachedPgRepo = {
      dbUrl,
      instance: await PostgresAtlasRepository.fromEnv(dbUrl),
    };
  }
  return cachedPgRepo.instance;
}

export {
  buildCoverageHeatmaps,
  computeSystemCoverageSnapshot,
  evaluateMuseumTrailIntegrity,
  RUBRIC_DEFINITION_SUMMARY,
};
export type {
  AuditLogEntry,
  CountryProfileRecord,
  CoverageHeatmapCell,
  CoverageUniverseRecord,
  EvidenceCoverageSnapshot,
  MediaAssetRecord,
  MediaAssetWithLinks,
  MediaClaimLinkRecord,
  OrganisationRecord,
  OrganisationRelationshipRecord,
  ResearchGapRecord,
  RubricDefinitionSummary,
  ServiceRecord,
  SubsystemRecord,
  TimelineEventRecord,
  VariantRecord,
};
