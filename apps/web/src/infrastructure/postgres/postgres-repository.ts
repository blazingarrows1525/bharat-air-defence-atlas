import fs from "node:fs";
import path from "node:path";

export type StorageBackendMode = "sqlite" | "postgres";

export interface StorageBackendStatus {
  mode: StorageBackendMode;
  configuredDatabaseUrl: boolean;
  postgresSchemaPath: string;
  postgresSchemaReady: boolean;
  note: string;
}

/**
 * Inspects staging storage configuration.
 * Active serverless runtime defaults cleanly to embedded SQLite + FTS5 until
 * a managed PostgreSQL + pgvector instance (e.g. Neon) is connected via DATABASE_URL
 * and migrated with 001_initial_pgvector_schema.sql.
 */
export function getStorageBackendStatus(
  env: Record<string, string | undefined> = process.env
): StorageBackendStatus {
  const requested = (env.ATLAS_STORAGE_BACKEND ?? "sqlite").trim().toLowerCase();
  const hasDbUrl = Boolean(env.DATABASE_URL?.trim());
  const schemaPath = path.resolve(
    process.cwd(),
    "src",
    "infrastructure",
    "postgres",
    "001_initial_pgvector_schema.sql"
  );
  const schemaExists = fs.existsSync(schemaPath);

  if (requested === "postgres" && hasDbUrl) {
    return {
      mode: "postgres",
      configuredDatabaseUrl: true,
      postgresSchemaPath: schemaPath,
      postgresSchemaReady: schemaExists,
      note: "PostgreSQL backend flagged with DATABASE_URL; ensure 001_initial_pgvector_schema.sql and seed loader have been executed.",
    };
  }

  return {
    mode: "sqlite",
    configuredDatabaseUrl: hasDbUrl,
    postgresSchemaPath: schemaPath,
    postgresSchemaReady: schemaExists,
    note: hasDbUrl
      ? "DATABASE_URL detected while ATLAS_STORAGE_BACKEND remains sqlite (safe default)."
      : "Using embedded SQLite + FTS5 store; PostgreSQL + pgvector migration SQL is staged in infrastructure/postgres/.",
  };
}

/**
 * Parameterized PostgreSQL queries mirrored to AtlasRepository contracts for
 * Release 3 managed database provisioning (Neon / Supabase / RDS).
 */
export const POSTGRES_ATLAS_SQL = {
  listVerifiedSystems:
    "SELECT * FROM systems WHERE verification_status = 'verified_published' ORDER BY name ASC",
  getSystemBySlug:
    "SELECT * FROM systems WHERE slug = $1 AND verification_status = 'verified_published' LIMIT 1",
  listApprovedClaimsBySystem:
    "SELECT * FROM claims WHERE subject_id = $1 AND review_status = 'approved' ORDER BY COALESCE(event_date, '9999') ASC, claim_id ASC",
  hybridSearchApprovedClaims: `
    SELECT c.*, ts_rank_cd(c.search_tsv, plainto_tsquery('english', $1)) AS rank_score
    FROM claims c
    WHERE c.review_status = 'approved'
      AND ($2::text IS NULL OR c.subject_id = $2)
      AND c.search_tsv @@ plainto_tsquery('english', $1)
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
    "SELECT c.*, s.slug AS subject_slug, s.name AS subject_name FROM source_conflicts c JOIN systems s ON s.system_id = c.subject_id ORDER BY c.conflict_id ASC",
  getSourceConflictById:
    "SELECT c.*, s.slug AS subject_slug, s.name AS subject_name FROM source_conflicts c JOIN systems s ON s.system_id = c.subject_id WHERE c.conflict_id = $1 LIMIT 1",
  listCountries:
    "SELECT * FROM country_profiles ORDER BY in_coverage_universe DESC, name ASC",
  getCountryBySlug:
    "SELECT * FROM country_profiles WHERE slug = $1 LIMIT 1",
  listResearchGaps:
    "SELECT * FROM research_gaps ORDER BY CASE priority_tier WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, gap_id ASC",
  listDatasetReleases:
    "SELECT * FROM dataset_releases ORDER BY release_id DESC",
} as const;
