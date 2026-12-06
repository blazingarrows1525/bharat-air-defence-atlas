import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  assertApprovedClaimHasEvidence,
  assertNoTransitiveLineageInference,
  isVerifiedLineageEdge,
  validateMediaClaimAntiInflation,
} from "../../domain/invariants";
import {
  computeSystemCoverageSnapshot,
  RUBRIC_DEFINITION_SUMMARY,
} from "../../domain/coverage-rubric";
import { buildCoverageHeatmaps } from "../../domain/coverage-universe";
import { evaluateMuseumTrailIntegrity } from "../../domain/glossary-and-museum";
import type {
  ArchiveContributionRecord,
  ArchiveContributionStatus,
  ArchiveContributionType,
  AtlasScope,
  AtomicClaimRecord,
  AuditLogEntry,
  CandidateRegisterEntry,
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
  MediaClaimBacklink,
  MediaClaimLinkRecord,
  MuseumTrailRecord,
  MuseumTrailStepRecord,
  OrganisationRecord,
  OrganisationRelationshipRecord,
  ProcurementMilestoneStatus,
  ProcurementMilestoneView,
  ProcurementSwimlane,
  QuarantinedUploadRecord,
  QuarantineScanStatus,
  ResearchGapRecord,
  RubricDefinitionSummary,
  SamSystemRecord,
  ServiceRecord,
  SourceConflictRecord,
  SourceRecord,
  SubsystemRecord,
  SystemSchematicProfile,
  ThreeDAssetMetadata,
  TimelineEventRecord,
  VariantRecord,
} from "../../domain/types";
import { loadThreeDAssetRegister } from "../seed/asset-register-parser";
import { loadCandidateRegisterEntries } from "../seed/candidate-parser";

export interface SystemDetailPayload {
  system: SamSystemRecord;
  variants: VariantRecord[];
  claims: AtomicClaimRecord[];
  events: TimelineEventRecord[];
  sources: SourceRecord[];
  organisations: OrganisationRecord[];
  subsystems: SubsystemRecord[];
  services: ServiceRecord[];
  glossary: GlossaryTermRecord[];
  media: MediaAssetWithLinks[];
  lineage: LineageRelationshipRecord[];
  conflicts: SourceConflictRecord[];
  coverageSnapshot: EvidenceCoverageSnapshot;
  threeDAssets: ThreeDAssetMetadata[];
}

export interface SearchHit {
  claim: AtomicClaimRecord;
  score: number;
}

export interface AtlasRepository {
  listVerifiedSystems(filters: {
    q?: string;
    service?: string;
    status?: string;
    category?: string;
    scope?: "all" | AtlasScope;
  }): SamSystemRecord[];
  listAllVariants(): VariantRecord[];
  listServices(): ServiceRecord[];
  listGlossary(): GlossaryTermRecord[];
  listCandidates(): CandidateRegisterEntry[];
  getSystemDetailBySlug(slug: string): SystemDetailPayload | null;
  listTimeline(filters: {
    systemId?: string;
    serviceId?: string;
    eventType?: string;
  }): TimelineEventRecord[];
  listSources(filters: { tier?: number | ""; q?: string }): SourceRecord[];
  getSourceDetail(sourceId: string): {
    source: SourceRecord;
    citingClaims: AtomicClaimRecord[];
  } | null;
  searchApprovedClaims(query: string, systemId?: string): SearchHit[];
  listAllApprovedClaims(): AtomicClaimRecord[];
  listSubsystems(systemId?: string): SubsystemRecord[];
  listMedia(filters?: {
    systemId?: string;
    mediaType?: string;
    evidenceRole?: string;
  }): MediaAssetWithLinks[];
  listLineage(filters?: {
    entityId?: string;
    relationType?: string;
    includeDisputed?: boolean;
  }): LineageRelationshipRecord[];
  listIndustryGraph(filters?: {
    orgType?: string;
    status?: string;
    systemId?: string;
    q?: string;
  }): {
    organisations: OrganisationRecord[];
    relationships: OrganisationRelationshipRecord[];
  };
  getOrganisationBySlug(slug: string): {
    organisation: OrganisationRecord;
    relationships: OrganisationRelationshipRecord[];
    relatedClaims: AtomicClaimRecord[];
    relatedSystems: SamSystemRecord[];
  } | null;
  listProcurementMilestones(filters?: {
    systemId?: string;
    swimlane?: string;
    milestoneStatus?: string;
    q?: string;
  }): ProcurementMilestoneView[];
  listConflicts(filters?: {
    subjectId?: string;
    conflictType?: string;
    status?: string;
    q?: string;
  }): SourceConflictRecord[];
  getConflictDetail(conflictId: string): {
    conflict: SourceConflictRecord;
    competingClaims: AtomicClaimRecord[];
    sources: SourceRecord[];
    relatedEvents: TimelineEventRecord[];
  } | null;
  listEvidenceCoverage(filters?: {
    systemId?: string;
    band?: string;
  }): {
    rubric: RubricDefinitionSummary;
    snapshots: EvidenceCoverageSnapshot[];
    datasetVersion: string;
  };
  listThreeDAssets(systemId?: string): ThreeDAssetMetadata[];
  listCountries(filters?: { role?: string; q?: string }): {
    coverageUniverse: CoverageUniverseRecord;
    countries: CountryProfileRecord[];
  };
  getCountryBySlug(slug: string): {
    country: CountryProfileRecord;
    coverageUniverse: CoverageUniverseRecord;
    verifiedSystems: SamSystemRecord[];
    researchGaps: ResearchGapRecord[];
    relatedOrganisations: OrganisationRecord[];
  } | null;
  listResearchGaps(filters?: {
    countryId?: string;
    gapType?: string;
    category?: string;
    priority?: string;
  }): {
    coverageUniverse: CoverageUniverseRecord;
    gaps: ResearchGapRecord[];
    countryByDecade: CoverageHeatmapCell[];
    categoryByDecade: CoverageHeatmapCell[];
    datasetVersion: string;
  };
  listDatasetReleases(): DatasetReleaseRecord[];
  getDatasetReleaseById(releaseId: string): DatasetReleaseRecord | null;
  getGlossaryTerm(termId: string): GlossaryTermRecord | null;
  listMuseumTrails(filters?: { theme?: string }): MuseumTrailRecord[];
  getMuseumTrailBySlugOrId(slugOrId: string): MuseumTrailRecord | null;
  listCorrections(): CorrectionSubmissionRecord[];
  decideCorrection(input: {
    correctionId: string;
    status: "approved_noted" | "rejected" | "pending";
    actor: string;
    reviewerNote: string;
  }): CorrectionSubmissionRecord | null;
  reviewGlossaryTranslation(input: {
    termId: string;
    languageTag: string;
    status: GlossaryTranslationStatus;
    reviewedTerm?: string;
    reviewedDefinition?: string;
    actor: string;
  }): GlossaryTermRecord | null;
  recordQuarantinedUpload(input: {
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
  }): QuarantinedUploadRecord;
  listQuarantinedUploads(): QuarantinedUploadRecord[];
  promoteQuarantinedUpload(uploadId: string, actor: string): QuarantinedUploadRecord | null;
  listAuditLogs(limit?: number): AuditLogEntry[];
  createCorrection(input: {
    targetType: "system" | "claim" | "source" | "timeline_event";
    targetId: string;
    description: string;
    suggestedSourceUrl?: string;
    contactNote?: string;
  }): CorrectionSubmissionRecord;
  createArchiveContribution(input: {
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
  }): ArchiveContributionRecord;
  listArchiveContributions(): ArchiveContributionRecord[];
  decideArchiveContribution(input: {
    contributionId: string;
    status: ArchiveContributionStatus;
    actor: string;
    reviewerNote: string;
  }): ArchiveContributionRecord | null;
  getDatasetVersion(): string;
}

function findSeedRootFrom(startDir: string): string | null {
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 7; depth += 1) {
    if (fs.existsSync(path.join(current, "data", "seed", "systems.json"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

export function resolveRepoRoot(): string {
  const candidates = [process.cwd(), __dirname];
  for (const startDir of candidates) {
    const found = findSeedRootFrom(startDir);
    if (found) return found;
  }
  throw new Error(`Unable to locate data/seed directory from cwd=${process.cwd()}`);
}

export function resolveWritableDbPath(repoRoot: string, explicitPath?: string): string {
  const overridePath = explicitPath ?? process.env.ATLAS_DB_PATH;
  if (overridePath) {
    if (overridePath !== ":memory:") {
      fs.mkdirSync(path.dirname(overridePath), { recursive: true });
    }
    return overridePath;
  }

  const isReadOnlyServerless =
    process.env.VERCEL === "1" ||
    process.env.NETLIFY === "true" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (!isReadOnlyServerless) {
    const localDbPath = path.join(repoRoot, "apps", "web", ".data", "atlas.sqlite");
    try {
      fs.mkdirSync(path.dirname(localDbPath), { recursive: true });
      fs.accessSync(path.dirname(localDbPath), fs.constants.W_OK);
      return localDbPath;
    } catch {
      // Fall through cleanly to OS temp directory when deployment bundle is read-only.
    }
  }

  const tmpDbPath = path.join(os.tmpdir(), "bharat-air-defence-atlas", "atlas.sqlite");
  fs.mkdirSync(path.dirname(tmpDbPath), { recursive: true });
  return tmpDbPath;
}

function parseJsonl<T>(filePath: string): T[] {
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map((line) => JSON.parse(line) as T);
}

/**
 * Node SQLite (DatabaseSync) + FTS5 implementation of AtlasRepository.
 * Seeded deterministically from data/seed/ so local dev, tests, and CI stay reproducible.
 */
export class SqliteAtlasRepository implements AtlasRepository {
  private readonly db: DatabaseSync;
  private readonly repoRoot: string;
  private readonly datasetVersion: string;
  private readonly candidates: CandidateRegisterEntry[];
  private readonly threeDAssets: ThreeDAssetMetadata[];
  private coverageUniverse!: CoverageUniverseRecord;

  constructor(options?: { dbPath?: string; repoRoot?: string }) {
    this.repoRoot = options?.repoRoot ?? resolveRepoRoot();
    const dbPath = resolveWritableDbPath(this.repoRoot, options?.dbPath);

    this.db = new DatabaseSync(dbPath);
    this.db.exec("PRAGMA busy_timeout = 15000;");
    try {
      this.db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      // Fall back to default journal mode on ephemeral or memory handles.
    }
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.candidates = loadCandidateRegisterEntries(this.repoRoot);
    this.threeDAssets = loadThreeDAssetRegister(this.repoRoot);
    this.datasetVersion = this.initializeAndSeed();
  }

  private initializeAndSeed(): string {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_versions (
        version TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS services (
        service_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sources (
        source_id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        publisher TEXT NOT NULL,
        author TEXT,
        source_type TEXT NOT NULL,
        tier INTEGER NOT NULL,
        canonical_url TEXT NOT NULL,
        publication_date TEXT,
        accessed_date TEXT NOT NULL,
        rights_status TEXT NOT NULL,
        syndication_group TEXT NOT NULL,
        notes TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS systems (
        system_id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        family_id TEXT NOT NULL,
        name TEXT NOT NULL,
        aliases_json TEXT NOT NULL,
        taxonomy_category TEXT NOT NULL,
        secondary_taxonomy TEXT,
        programme_status TEXT NOT NULL,
        verification_status TEXT NOT NULL,
        atlas_scope TEXT NOT NULL DEFAULT 'india_focus',
        country_of_origin TEXT,
        lead_services_json TEXT NOT NULL,
        summary TEXT NOT NULL,
        known_highlights_json TEXT NOT NULL DEFAULT '[]',
        evidence_gaps_json TEXT NOT NULL DEFAULT '[]',
        schematic_profile_json TEXT,
        last_reviewed_at TEXT NOT NULL,
        reviewer TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS variants (
        variant_id TEXT PRIMARY KEY,
        system_id TEXT NOT NULL REFERENCES systems(system_id),
        name TEXT NOT NULL,
        guidance_type TEXT NOT NULL,
        launcher_type TEXT NOT NULL,
        status TEXT NOT NULL,
        services_json TEXT NOT NULL,
        specs_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS claims (
        claim_id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL REFERENCES systems(system_id),
        variant_id TEXT REFERENCES variants(variant_id),
        service_id TEXT REFERENCES services(service_id),
        category TEXT NOT NULL,
        predicate TEXT NOT NULL,
        object_value TEXT NOT NULL,
        value_type TEXT NOT NULL,
        event_date TEXT,
        date_precision TEXT NOT NULL,
        evidence_status TEXT NOT NULL,
        confidence_rationale TEXT NOT NULL,
        review_status TEXT NOT NULL,
        reviewer TEXT NOT NULL,
        contradiction_ids_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS evidence (
        evidence_id TEXT PRIMARY KEY,
        claim_id TEXT NOT NULL REFERENCES claims(claim_id),
        source_id TEXT NOT NULL REFERENCES sources(source_id),
        locator TEXT NOT NULL,
        excerpt TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS timeline_events (
        event_id TEXT PRIMARY KEY,
        system_id TEXT NOT NULL REFERENCES systems(system_id),
        variant_id TEXT,
        service_id TEXT,
        event_type TEXT NOT NULL,
        event_date TEXT NOT NULL,
        date_precision TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        evidence_status TEXT NOT NULL,
        claim_ids_json TEXT NOT NULL,
        swimlane TEXT,
        milestone_type TEXT,
        milestone_status TEXT,
        publication_date TEXT,
        quantity_json TEXT,
        cost_json TEXT,
        authority_org_id TEXT,
        supplier_org_ids_json TEXT NOT NULL DEFAULT '[]',
        conflict_ids_json TEXT NOT NULL DEFAULT '[]'
      );
      CREATE TABLE IF NOT EXISTS organisations (
        org_id TEXT PRIMARY KEY,
        slug TEXT NOT NULL,
        name TEXT NOT NULL,
        org_type TEXT NOT NULL,
        country TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        roles_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lineage_relationships (
        relationship_id TEXT PRIMARY KEY,
        from_entity_id TEXT NOT NULL,
        to_entity_id TEXT NOT NULL,
        from_label TEXT NOT NULL,
        to_label TEXT NOT NULL,
        relation_type TEXT NOT NULL,
        valid_from TEXT,
        valid_to TEXT,
        date_precision TEXT NOT NULL,
        relationship_note TEXT NOT NULL,
        evidence_status TEXT NOT NULL,
        confidence_label TEXT NOT NULL,
        claim_ids_json TEXT NOT NULL,
        source_ids_json TEXT NOT NULL,
        conflict_ids_json TEXT NOT NULL,
        review_status TEXT NOT NULL,
        reviewer TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS organisation_relationships (
        relationship_id TEXT PRIMARY KEY,
        from_organisation_id TEXT NOT NULL REFERENCES organisations(org_id),
        to_organisation_id TEXT NOT NULL REFERENCES organisations(org_id),
        relationship_type TEXT NOT NULL,
        from_role TEXT NOT NULL,
        to_role TEXT NOT NULL,
        programme_id TEXT,
        system_id TEXT,
        variant_id TEXT,
        agreement_type TEXT NOT NULL,
        start_date TEXT,
        end_date TEXT,
        date_precision TEXT NOT NULL,
        status TEXT NOT NULL,
        summary TEXT NOT NULL,
        claim_ids_json TEXT NOT NULL,
        source_ids_json TEXT NOT NULL,
        conflict_ids_json TEXT NOT NULL,
        review_status TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS subsystems (
        subsystem_id TEXT PRIMARY KEY,
        system_id TEXT NOT NULL REFERENCES systems(system_id),
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        notes TEXT NOT NULL,
        claim_ids_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS glossary (
        term_id TEXT PRIMARY KEY,
        term TEXT NOT NULL,
        canonical_term TEXT,
        language_tag TEXT NOT NULL DEFAULT 'en',
        source_language_term TEXT,
        acronym TEXT,
        aliases_json TEXT NOT NULL DEFAULT '[]',
        transliterations_json TEXT NOT NULL DEFAULT '[]',
        definition TEXT NOT NULL,
        context_note TEXT,
        related_term_ids_json TEXT NOT NULL DEFAULT '[]',
        related_system_ids_json TEXT NOT NULL DEFAULT '[]',
        source_evidence_ids_json TEXT NOT NULL DEFAULT '[]',
        translations_json TEXT NOT NULL DEFAULT '[]'
      );
      CREATE TABLE IF NOT EXISTS museum_trails (
        trail_id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL,
        theme TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL,
        learning_outcomes_json TEXT NOT NULL DEFAULT '[]',
        approval_status TEXT NOT NULL,
        curator TEXT NOT NULL,
        last_reviewed_at TEXT NOT NULL,
        steps_json TEXT NOT NULL DEFAULT '[]'
      );
      CREATE TABLE IF NOT EXISTS quarantined_uploads (
        upload_id TEXT PRIMARY KEY,
        original_filename TEXT NOT NULL,
        declared_mime TEXT NOT NULL,
        detected_kind TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        page_count INTEGER,
        extracted_text_preview TEXT NOT NULL,
        full_extracted_text TEXT NOT NULL DEFAULT '',
        scan_status TEXT NOT NULL,
        safety_notes TEXT NOT NULL,
        uploaded_by TEXT NOT NULL,
        uploaded_at TEXT NOT NULL,
        reviewed_by TEXT,
        reviewed_at TEXT
      );
      CREATE TABLE IF NOT EXISTS media_assets (
        media_id TEXT PRIMARY KEY,
        system_id TEXT NOT NULL REFERENCES systems(system_id),
        variant_id TEXT REFERENCES variants(variant_id),
        media_type TEXT NOT NULL,
        evidence_role TEXT NOT NULL,
        depicts TEXT,
        video_file_url TEXT,
        title TEXT NOT NULL,
        publisher TEXT NOT NULL,
        canonical_url TEXT NOT NULL,
        embed_url TEXT,
        thumbnail_url TEXT,
        publication_date TEXT,
        event_date TEXT,
        video_duration_seconds INTEGER,
        start_seconds INTEGER,
        end_seconds INTEGER,
        caption TEXT NOT NULL,
        what_it_shows TEXT NOT NULL,
        what_it_does_not_prove TEXT NOT NULL,
        rights_status TEXT NOT NULL,
        licence_label TEXT NOT NULL DEFAULT '',
        image_width INTEGER,
        image_height INTEGER,
        attribution TEXT NOT NULL,
        source_id TEXT NOT NULL REFERENCES sources(source_id),
        availability_status TEXT NOT NULL,
        review_status TEXT NOT NULL,
        last_checked_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS media_claim_links (
        link_id TEXT PRIMARY KEY,
        media_id TEXT NOT NULL REFERENCES media_assets(media_id),
        claim_id TEXT NOT NULL REFERENCES claims(claim_id),
        relation_type TEXT NOT NULL,
        start_seconds INTEGER,
        end_seconds INTEGER,
        rationale TEXT NOT NULL,
        review_status TEXT NOT NULL,
        reviewer TEXT NOT NULL,
        reviewed_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS correction_submissions (
        correction_id TEXT PRIMARY KEY,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        description TEXT NOT NULL,
        suggested_source_url TEXT,
        contact_note TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS archive_contributions (
        contribution_id TEXT PRIMARY KEY,
        contributor_name TEXT NOT NULL,
        affiliation_note TEXT,
        contribution_type TEXT NOT NULL,
        system_id TEXT,
        narrative_summary TEXT NOT NULL,
        source_reference_url TEXT,
        rights_declaration TEXT NOT NULL,
        attribution_preference TEXT NOT NULL,
        consent_confirmed INTEGER NOT NULL,
        consent_version TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'quarantined_pending',
        reviewer_note TEXT,
        reviewed_by TEXT,
        reviewed_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS audit_logs (
        audit_id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS source_conflicts (
        conflict_id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL REFERENCES systems(system_id),
        topic TEXT NOT NULL,
        conflict_type TEXT NOT NULL,
        status TEXT NOT NULL,
        nature_of_difference TEXT NOT NULL,
        summary TEXT NOT NULL,
        editorial_disposition TEXT NOT NULL,
        competing_claim_ids_json TEXT NOT NULL,
        source_ids_json TEXT NOT NULL,
        resolution_evidence_ids_json TEXT NOT NULL,
        competing_claims_side_a_json TEXT NOT NULL,
        competing_claims_side_b_json TEXT NOT NULL,
        reviewed_at TEXT NOT NULL,
        reviewer_id TEXT NOT NULL,
        disposition_history_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS country_profiles (
        country_id TEXT PRIMARY KEY,
        iso_alpha3 TEXT NOT NULL,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        region_band TEXT NOT NULL,
        atlas_role TEXT NOT NULL,
        in_coverage_universe INTEGER NOT NULL DEFAULT 1,
        map_point_json TEXT NOT NULL,
        relationship_summary TEXT NOT NULL,
        notes TEXT NOT NULL,
        origin_or_joint_system_ids_json TEXT NOT NULL,
        safe_public_sites_json TEXT NOT NULL,
        last_reviewed_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS research_gaps (
        gap_id TEXT PRIMARY KEY,
        coverage_universe_id TEXT NOT NULL,
        subject_type TEXT NOT NULL,
        subject_id TEXT NOT NULL,
        country_id TEXT,
        category TEXT,
        decade_start INTEGER,
        decade_end INTEGER,
        domain TEXT NOT NULL,
        gap_type TEXT NOT NULL,
        batch_status TEXT NOT NULL,
        priority_tier TEXT NOT NULL,
        description TEXT NOT NULL,
        search_log_ids_json TEXT NOT NULL,
        last_reviewed_at TEXT NOT NULL,
        review_status TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dataset_releases (
        release_id TEXT PRIMARY KEY,
        version TEXT NOT NULL,
        schema_version TEXT NOT NULL,
        created_at TEXT NOT NULL,
        data_cutoff TEXT NOT NULL,
        summary TEXT NOT NULL,
        record_counts_json TEXT NOT NULL,
        excluded_record_counts_json TEXT NOT NULL,
        included_record_ids_sample_json TEXT NOT NULL,
        licence_statement TEXT NOT NULL,
        third_party_rights_caveat TEXT NOT NULL,
        citation_text TEXT NOT NULL,
        changelog_url TEXT NOT NULL,
        approval_status TEXT NOT NULL
      );
      CREATE VIRTUAL TABLE IF NOT EXISTS claims_fts USING fts5(
        claim_id UNINDEXED,
        subject_id UNINDEXED,
        searchable_text
      );
    `);

    const seedDir = path.join(this.repoRoot, "data", "seed");
    const systemsData = JSON.parse(
      fs.readFileSync(path.join(seedDir, "systems.json"), "utf8")
    ) as {
      dataset_version: string;
      systems: SamSystemRecord[];
      variants: VariantRecord[];
      services: ServiceRecord[];
      subsystems: SubsystemRecord[];
    };
    const sourcesData = parseJsonl<SourceRecord>(path.join(seedDir, "sources.jsonl"));
    const claimsData = parseJsonl<AtomicClaimRecord>(path.join(seedDir, "claims.jsonl"));
    const eventsData = parseJsonl<TimelineEventRecord>(path.join(seedDir, "timeline_events.jsonl"));
    const orgsData = JSON.parse(
      fs.readFileSync(path.join(seedDir, "organisations.json"), "utf8")
    ) as { organisations: OrganisationRecord[] };
    const glossaryData = JSON.parse(
      fs.readFileSync(path.join(seedDir, "glossary.json"), "utf8")
    ) as { terms: GlossaryTermRecord[] };
    const mediaPath = path.join(seedDir, "media.jsonl");
    const mediaData = fs.existsSync(mediaPath)
      ? parseJsonl<MediaAssetRecord>(mediaPath)
      : [];
    const mediaLinksPath = path.join(seedDir, "media_claim_links.jsonl");
    const mediaLinksData = fs.existsSync(mediaLinksPath)
      ? parseJsonl<MediaClaimLinkRecord>(mediaLinksPath)
      : [];
    const lineagePath = path.join(seedDir, "lineage.jsonl");
    const lineageData = fs.existsSync(lineagePath)
      ? parseJsonl<LineageRelationshipRecord>(lineagePath)
      : [];
    const orgRelPath = path.join(seedDir, "organisation_relationships.jsonl");
    const orgRelData = fs.existsSync(orgRelPath)
      ? parseJsonl<OrganisationRelationshipRecord>(orgRelPath)
      : [];
    const conflictsPath = path.join(seedDir, "conflicts.jsonl");
    const conflictsData = fs.existsSync(conflictsPath)
      ? parseJsonl<SourceConflictRecord>(conflictsPath)
      : [];
    const countriesPath = path.join(seedDir, "countries.json");
    const countriesFile = fs.existsSync(countriesPath)
      ? (JSON.parse(fs.readFileSync(countriesPath, "utf8")) as {
          coverage_universe: CoverageUniverseRecord;
          countries: CountryProfileRecord[];
        })
      : {
          coverage_universe: {
            coverage_universe_id: "universe_default",
            version: "2026.11.v1",
            defined_at: "2026-11-28",
            data_cutoff: "2026-11-28",
            scope_note: "",
            country_ids: [],
            decades: [1960, 1970, 1980, 1990, 2000, 2010, 2020],
            categories: [],
            candidate_register_version: "1.2.0",
            inclusion_rules: [],
            exclusions: [],
          },
          countries: [],
        };
    this.coverageUniverse = countriesFile.coverage_universe;
    const researchGapsPath = path.join(seedDir, "research_gaps.jsonl");
    const researchGapsData = fs.existsSync(researchGapsPath)
      ? parseJsonl<ResearchGapRecord>(researchGapsPath)
      : [];
    const releasesPath = path.join(seedDir, "releases.jsonl");
    const releasesData = fs.existsSync(releasesPath)
      ? parseJsonl<DatasetReleaseRecord>(releasesPath)
      : [];
    const museumPath = path.join(seedDir, "museum_trails.json");
    const museumTrailsFile = fs.existsSync(museumPath)
      ? (JSON.parse(fs.readFileSync(museumPath, "utf8")) as { trails: MuseumTrailRecord[] })
      : { trails: [] };

    assertNoTransitiveLineageInference(lineageData);

    // Idempotent column upgrades for pre-existing local SQLite caches
    const glsCols = (
      this.db.prepare("PRAGMA table_info(glossary)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    if (!glsCols.includes("canonical_term")) {
      for (const ddl of [
        "ALTER TABLE glossary ADD COLUMN canonical_term TEXT;",
        "ALTER TABLE glossary ADD COLUMN language_tag TEXT NOT NULL DEFAULT 'en';",
        "ALTER TABLE glossary ADD COLUMN source_language_term TEXT;",
        "ALTER TABLE glossary ADD COLUMN acronym TEXT;",
        "ALTER TABLE glossary ADD COLUMN aliases_json TEXT NOT NULL DEFAULT '[]';",
        "ALTER TABLE glossary ADD COLUMN transliterations_json TEXT NOT NULL DEFAULT '[]';",
        "ALTER TABLE glossary ADD COLUMN context_note TEXT;",
        "ALTER TABLE glossary ADD COLUMN related_term_ids_json TEXT NOT NULL DEFAULT '[]';",
        "ALTER TABLE glossary ADD COLUMN related_system_ids_json TEXT NOT NULL DEFAULT '[]';",
        "ALTER TABLE glossary ADD COLUMN source_evidence_ids_json TEXT NOT NULL DEFAULT '[]';",
        "ALTER TABLE glossary ADD COLUMN translations_json TEXT NOT NULL DEFAULT '[]';",
      ]) {
        this.db.exec(ddl);
      }
    }
    const sysCols = (
      this.db.prepare("PRAGMA table_info(systems)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    if (!sysCols.includes("known_highlights_json")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN known_highlights_json TEXT NOT NULL DEFAULT '[]';");
    }
    if (!sysCols.includes("evidence_gaps_json")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN evidence_gaps_json TEXT NOT NULL DEFAULT '[]';");
    }
    if (!sysCols.includes("schematic_profile_json")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN schematic_profile_json TEXT;");
    }
    if (!sysCols.includes("atlas_scope")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN atlas_scope TEXT NOT NULL DEFAULT 'india_focus';");
    }
    if (!sysCols.includes("country_of_origin")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN country_of_origin TEXT;");
    }

    const orgCols = (
      this.db.prepare("PRAGMA table_info(organisations)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    if (!orgCols.includes("slug")) {
      this.db.exec("ALTER TABLE organisations ADD COLUMN slug TEXT NOT NULL DEFAULT '';");
    }
    if (!orgCols.includes("summary")) {
      this.db.exec("ALTER TABLE organisations ADD COLUMN summary TEXT NOT NULL DEFAULT '';");
    }

    const mediaCols = (
      this.db.prepare("PRAGMA table_info(media_assets)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    if (!mediaCols.includes("depicts")) {
      this.db.exec("ALTER TABLE media_assets ADD COLUMN depicts TEXT;");
    }
    if (!mediaCols.includes("video_file_url")) {
      this.db.exec("ALTER TABLE media_assets ADD COLUMN video_file_url TEXT;");
    }
    if (!mediaCols.includes("licence_label")) {
      this.db.exec("ALTER TABLE media_assets ADD COLUMN licence_label TEXT NOT NULL DEFAULT '';");
    }
    if (!mediaCols.includes("image_width")) {
      this.db.exec("ALTER TABLE media_assets ADD COLUMN image_width INTEGER;");
      this.db.exec("ALTER TABLE media_assets ADD COLUMN image_height INTEGER;");
    }

    const evtCols = (
      this.db.prepare("PRAGMA table_info(timeline_events)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    for (const [col, ddl] of [
      ["swimlane", "ALTER TABLE timeline_events ADD COLUMN swimlane TEXT;"],
      ["milestone_type", "ALTER TABLE timeline_events ADD COLUMN milestone_type TEXT;"],
      ["milestone_status", "ALTER TABLE timeline_events ADD COLUMN milestone_status TEXT;"],
      ["publication_date", "ALTER TABLE timeline_events ADD COLUMN publication_date TEXT;"],
      ["quantity_json", "ALTER TABLE timeline_events ADD COLUMN quantity_json TEXT;"],
      ["cost_json", "ALTER TABLE timeline_events ADD COLUMN cost_json TEXT;"],
      ["authority_org_id", "ALTER TABLE timeline_events ADD COLUMN authority_org_id TEXT;"],
      ["supplier_org_ids_json", "ALTER TABLE timeline_events ADD COLUMN supplier_org_ids_json TEXT NOT NULL DEFAULT '[]';"],
      ["conflict_ids_json", "ALTER TABLE timeline_events ADD COLUMN conflict_ids_json TEXT NOT NULL DEFAULT '[]';"],
    ] as const) {
      if (!evtCols.includes(col)) {
        this.db.exec(ddl);
      }
    }

    // Refresh approved seed tables cleanly in an immediate write transaction so concurrent workers serialize without SQLITE_BUSY.
    this.db.exec("BEGIN IMMEDIATE;");
    try {
      this.db.exec(`
        DELETE FROM claims_fts;
        DELETE FROM media_claim_links;
        DELETE FROM media_assets;
        DELETE FROM organisation_relationships;
        DELETE FROM lineage_relationships;
        DELETE FROM source_conflicts;
        DELETE FROM research_gaps;
        DELETE FROM dataset_releases;
        DELETE FROM country_profiles;
        DELETE FROM evidence;
        DELETE FROM claims;
        DELETE FROM timeline_events;
        DELETE FROM subsystems;
        DELETE FROM variants;
        DELETE FROM systems;
        DELETE FROM sources;
        DELETE FROM services;
        DELETE FROM organisations;
        DELETE FROM museum_trails;
        DELETE FROM glossary;
      `);

      const insSvc = this.db.prepare(
        "INSERT INTO services (service_id, name, short_name) VALUES (?, ?, ?)"
      );
      for (const svc of systemsData.services) {
        insSvc.run(svc.service_id, svc.name, svc.short_name);
      }

      const insSrc = this.db.prepare(`
        INSERT INTO sources (
          source_id, title, publisher, author, source_type, tier, canonical_url,
          publication_date, accessed_date, rights_status, syndication_group, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const s of sourcesData) {
        insSrc.run(
          s.source_id,
          s.title,
          s.publisher,
          s.author,
          s.source_type,
          s.tier,
          s.canonical_url,
          s.publication_date,
          s.accessed_date,
          s.rights_status,
          s.syndication_group,
          s.notes
        );
      }

      const insSys = this.db.prepare(`
        INSERT INTO systems (
          system_id, slug, family_id, name, aliases_json, taxonomy_category,
          secondary_taxonomy, programme_status, verification_status, atlas_scope, country_of_origin,
          lead_services_json, summary, known_highlights_json, evidence_gaps_json,
          schematic_profile_json, last_reviewed_at, reviewer
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const sys of systemsData.systems) {
        insSys.run(
          sys.system_id,
          sys.slug,
          sys.family_id,
          sys.name,
          JSON.stringify(sys.aliases),
          sys.taxonomy_category,
          sys.secondary_taxonomy,
          sys.programme_status,
          sys.verification_status,
          sys.atlas_scope ?? "india_focus",
          sys.country_of_origin ?? null,
          JSON.stringify(sys.lead_services),
          sys.summary,
          JSON.stringify(sys.known_highlights ?? []),
          JSON.stringify(sys.evidence_gaps ?? []),
          sys.schematic_profile ? JSON.stringify(sys.schematic_profile) : null,
          sys.last_reviewed_at,
          sys.reviewer
        );
      }

      const insVar = this.db.prepare(`
        INSERT INTO variants (
          variant_id, system_id, name, guidance_type, launcher_type, status, services_json, specs_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const v of systemsData.variants) {
        insVar.run(
          v.variant_id,
          v.system_id,
          v.name,
          v.guidance_type,
          v.launcher_type,
          v.status,
          JSON.stringify(v.services),
          JSON.stringify(v.specs)
        );
      }

      const insClm = this.db.prepare(`
        INSERT INTO claims (
          claim_id, subject_id, variant_id, service_id, category, predicate, object_value,
          value_type, event_date, date_precision, evidence_status, confidence_rationale,
          review_status, reviewer, contradiction_ids_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insEv = this.db.prepare(`
        INSERT INTO evidence (evidence_id, claim_id, source_id, locator, excerpt)
        VALUES (?, ?, ?, ?, ?)
      `);
      const insFts = this.db.prepare(
        "INSERT INTO claims_fts (claim_id, subject_id, searchable_text) VALUES (?, ?, ?)"
      );

      for (const c of claimsData) {
        assertApprovedClaimHasEvidence(c);
        insClm.run(
          c.claim_id,
          c.subject_id,
          c.variant_id,
          c.service_id,
          c.category,
          c.predicate,
          c.object_value,
          c.value_type,
          c.event_date,
          c.date_precision,
          c.evidence_status,
          c.confidence_rationale,
          c.review_status,
          c.reviewer,
          JSON.stringify(c.contradiction_ids ?? [])
        );
        const excerpts: string[] = [];
        for (const ev of c.evidence) {
          insEv.run(ev.evidence_id, c.claim_id, ev.source_id, ev.locator, ev.excerpt);
          excerpts.push(`${ev.locator} ${ev.excerpt}`);
        }
        if (c.review_status === "approved") {
          const parentSys = systemsData.systems.find((s) => s.system_id === c.subject_id);
          const parentVars = systemsData.variants.filter((v) => v.system_id === c.subject_id);
          const searchable = [
            parentSys?.name ?? "",
            ...(parentSys?.aliases ?? []),
            ...parentVars.map((v) => v.name),
            c.predicate.replace(/_/g, " "),
            c.category,
            c.object_value,
            c.variant_id ?? "",
            c.service_id ?? "",
            c.event_date ?? "",
            excerpts.join(" "),
          ].join(" ");
          insFts.run(c.claim_id, c.subject_id, searchable);
        }
      }

      const insEvt = this.db.prepare(`
        INSERT INTO timeline_events (
          event_id, system_id, variant_id, service_id, event_type,
          event_date, date_precision, title, summary, evidence_status, claim_ids_json,
          swimlane, milestone_type, milestone_status, publication_date, quantity_json,
          cost_json, authority_org_id, supplier_org_ids_json, conflict_ids_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const e of eventsData) {
        insEvt.run(
          e.event_id,
          e.system_id,
          e.variant_id,
          e.service_id,
          e.event_type,
          e.event_date,
          e.date_precision,
          e.title,
          e.summary,
          e.evidence_status,
          JSON.stringify(e.claim_ids),
          e.swimlane ?? null,
          e.milestone_type ?? null,
          e.milestone_status ?? null,
          e.publication_date ?? null,
          e.quantity ? JSON.stringify(e.quantity) : null,
          e.cost ? JSON.stringify(e.cost) : null,
          e.authority_org_id ?? null,
          JSON.stringify(e.supplier_org_ids ?? []),
          JSON.stringify(e.conflict_ids ?? [])
        );
      }

      const insOrg = this.db.prepare(
        "INSERT INTO organisations (org_id, slug, name, org_type, country, summary, roles_json) VALUES (?, ?, ?, ?, ?, ?, ?)"
      );
      for (const o of orgsData.organisations) {
        insOrg.run(
          o.org_id,
          o.slug || o.org_id.replace(/^org_/, "").replace(/_/g, "-"),
          o.name,
          o.org_type,
          o.country,
          o.summary ?? "",
          JSON.stringify(o.roles)
        );
      }

      const insSub = this.db.prepare(
        "INSERT INTO subsystems (subsystem_id, system_id, kind, name, notes, claim_ids_json) VALUES (?, ?, ?, ?, ?, ?)"
      );
      for (const sub of systemsData.subsystems) {
        insSub.run(
          sub.subsystem_id,
          sub.system_id,
          sub.kind,
          sub.name,
          sub.notes,
          JSON.stringify(sub.claim_ids)
        );
      }

      const insGlossary = this.db.prepare(`
        INSERT INTO glossary (
          term_id, term, canonical_term, language_tag, source_language_term, acronym,
          aliases_json, transliterations_json, definition, context_note,
          related_term_ids_json, related_system_ids_json, source_evidence_ids_json, translations_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const g of glossaryData.terms) {
        insGlossary.run(
          g.term_id,
          g.term ?? g.canonical_term,
          g.canonical_term ?? g.term,
          g.language_tag ?? "en",
          g.source_language_term ?? null,
          g.acronym ?? null,
          JSON.stringify(g.aliases ?? []),
          JSON.stringify(g.transliterations ?? []),
          g.definition,
          g.context_note ?? null,
          JSON.stringify(g.related_term_ids ?? []),
          JSON.stringify(g.related_system_ids ?? []),
          JSON.stringify(g.source_evidence_ids ?? []),
          JSON.stringify(g.translations ?? [])
        );
      }

      const insTrail = this.db.prepare(`
        INSERT INTO museum_trails (
          trail_id, slug, title, subtitle, theme, estimated_minutes,
          learning_outcomes_json, approval_status, curator, last_reviewed_at, steps_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const trl of museumTrailsFile.trails) {
        insTrail.run(
          trl.trail_id,
          trl.slug,
          trl.title,
          trl.subtitle,
          trl.theme,
          trl.estimated_minutes,
          JSON.stringify(trl.learning_outcomes ?? []),
          trl.approval_status,
          trl.curator,
          trl.last_reviewed_at,
          JSON.stringify(trl.steps ?? [])
        );
      }

      const insMedia = this.db.prepare(`
        INSERT INTO media_assets (
          media_id, system_id, variant_id, media_type, evidence_role, title, publisher,
          canonical_url, embed_url, thumbnail_url, publication_date, event_date,
          video_duration_seconds, start_seconds, end_seconds, caption, what_it_shows,
          what_it_does_not_prove, rights_status, attribution, source_id,
          availability_status, review_status, last_checked_at, depicts, video_file_url, licence_label,
          image_width, image_height
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const mediaLookup = new Map<string, MediaAssetRecord>();
      for (const m of mediaData) {
        insMedia.run(
          m.media_id,
          m.system_id,
          m.variant_id,
          m.media_type,
          m.evidence_role,
          m.title,
          m.publisher,
          m.canonical_url,
          m.embed_url,
          m.thumbnail_url,
          m.publication_date,
          m.event_date,
          m.video_duration_seconds,
          m.start_seconds,
          m.end_seconds,
          m.caption,
          m.what_it_shows,
          m.what_it_does_not_prove,
          m.rights_status,
          m.attribution,
          m.source_id,
          m.availability_status,
          m.review_status,
          m.last_checked_at,
          m.depicts ?? null,
          m.video_file_url ?? null,
          m.licence_label,
          m.image_width ?? null,
          m.image_height ?? null
        );
        mediaLookup.set(m.media_id, m);
      }

      const claimLookup = new Map(claimsData.map((c) => [c.claim_id, c]));
      const insMediaLink = this.db.prepare(`
        INSERT INTO media_claim_links (
          link_id, media_id, claim_id, relation_type, start_seconds, end_seconds,
          rationale, review_status, reviewer, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const link of mediaLinksData) {
        const med = mediaLookup.get(link.media_id);
        const clm = claimLookup.get(link.claim_id);
        if (med && clm) {
          validateMediaClaimAntiInflation(
            med.evidence_role,
            link.relation_type,
            clm.category,
            clm.value_type
          );
        }
        insMediaLink.run(
          link.link_id,
          link.media_id,
          link.claim_id,
          link.relation_type,
          link.start_seconds,
          link.end_seconds,
          link.rationale,
          link.review_status,
          link.reviewer,
          link.reviewed_at
        );
      }

      const insLineage = this.db.prepare(`
        INSERT INTO lineage_relationships (
          relationship_id, from_entity_id, to_entity_id, from_label, to_label,
          relation_type, valid_from, valid_to, date_precision, relationship_note,
          evidence_status, confidence_label, claim_ids_json, source_ids_json,
          conflict_ids_json, review_status, reviewer
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const edge of lineageData) {
        insLineage.run(
          edge.relationship_id,
          edge.from_entity_id,
          edge.to_entity_id,
          edge.from_label,
          edge.to_label,
          edge.relation_type,
          edge.valid_from,
          edge.valid_to,
          edge.date_precision,
          edge.relationship_note,
          edge.evidence_status,
          edge.confidence_label,
          JSON.stringify(edge.claim_ids ?? []),
          JSON.stringify(edge.source_ids ?? []),
          JSON.stringify(edge.conflict_ids ?? []),
          edge.review_status,
          edge.reviewer
        );
      }

      const insOrgRel = this.db.prepare(`
        INSERT INTO organisation_relationships (
          relationship_id, from_organisation_id, to_organisation_id, relationship_type,
          from_role, to_role, programme_id, system_id, variant_id, agreement_type,
          start_date, end_date, date_precision, status, summary, claim_ids_json,
          source_ids_json, conflict_ids_json, review_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const rel of orgRelData) {
        insOrgRel.run(
          rel.relationship_id,
          rel.from_organisation_id,
          rel.to_organisation_id,
          rel.relationship_type,
          rel.from_role,
          rel.to_role,
          rel.programme_id,
          rel.system_id,
          rel.variant_id,
          rel.agreement_type,
          rel.start_date,
          rel.end_date,
          rel.date_precision,
          rel.status,
          rel.summary,
          JSON.stringify(rel.claim_ids ?? []),
          JSON.stringify(rel.source_ids ?? []),
          JSON.stringify(rel.conflict_ids ?? []),
          rel.review_status
        );
      }

      const insConflict = this.db.prepare(`
        INSERT INTO source_conflicts (
          conflict_id, subject_id, topic, conflict_type, status, nature_of_difference,
          summary, editorial_disposition, competing_claim_ids_json, source_ids_json,
          resolution_evidence_ids_json, competing_claims_side_a_json, competing_claims_side_b_json,
          reviewed_at, reviewer_id, disposition_history_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const cnf of conflictsData) {
        insConflict.run(
          cnf.conflict_id,
          cnf.subject_id,
          cnf.topic,
          cnf.conflict_type,
          cnf.status,
          cnf.nature_of_difference,
          cnf.summary,
          cnf.editorial_disposition,
          JSON.stringify(cnf.competing_claim_ids ?? []),
          JSON.stringify(cnf.source_ids ?? []),
          JSON.stringify(cnf.resolution_evidence_ids ?? []),
          JSON.stringify(cnf.competing_claims_side_a ?? {}),
          JSON.stringify(cnf.competing_claims_side_b ?? {}),
          cnf.reviewed_at,
          cnf.reviewer_id,
          JSON.stringify(cnf.disposition_history ?? [])
        );
      }

      const insCountry = this.db.prepare(`
        INSERT INTO country_profiles (
          country_id, iso_alpha3, name, slug, region_band, atlas_role,
          in_coverage_universe, map_point_json, relationship_summary, notes,
          origin_or_joint_system_ids_json, safe_public_sites_json, last_reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of countriesFile.countries) {
        insCountry.run(
          c.country_id,
          c.iso_alpha3,
          c.name,
          c.slug,
          c.region_band,
          c.atlas_role,
          c.in_coverage_universe ? 1 : 0,
          JSON.stringify(c.map_point ?? { x_pct: 50, y_pct: 50 }),
          c.relationship_summary,
          c.notes,
          JSON.stringify(c.origin_or_joint_system_ids ?? []),
          JSON.stringify(c.safe_public_sites ?? []),
          c.last_reviewed_at
        );
      }

      const insGap = this.db.prepare(`
        INSERT INTO research_gaps (
          gap_id, coverage_universe_id, subject_type, subject_id, country_id,
          category, decade_start, decade_end, domain, gap_type, batch_status,
          priority_tier, description, search_log_ids_json, last_reviewed_at, review_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const g of researchGapsData) {
        insGap.run(
          g.gap_id,
          g.coverage_universe_id,
          g.subject_type,
          g.subject_id,
          g.country_id,
          g.category,
          g.decade_start,
          g.decade_end,
          g.domain,
          g.gap_type,
          g.batch_status,
          g.priority_tier,
          g.description,
          JSON.stringify(g.search_log_ids ?? []),
          g.last_reviewed_at,
          g.review_status
        );
      }

      const insRel = this.db.prepare(`
        INSERT INTO dataset_releases (
          release_id, version, schema_version, created_at, data_cutoff, summary,
          record_counts_json, excluded_record_counts_json, included_record_ids_sample_json,
          licence_statement, third_party_rights_caveat, citation_text, changelog_url, approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const rel of releasesData) {
        insRel.run(
          rel.release_id,
          rel.version,
          rel.schema_version,
          rel.created_at,
          rel.data_cutoff,
          rel.summary,
          JSON.stringify(rel.record_counts ?? {}),
          JSON.stringify(rel.excluded_record_counts ?? {}),
          JSON.stringify(rel.included_record_ids_sample ?? []),
          rel.licence_statement,
          rel.third_party_rights_caveat,
          rel.citation_text,
          rel.changelog_url,
          rel.approval_status
        );
      }

      this.db
        .prepare("INSERT OR REPLACE INTO schema_versions (version, applied_at) VALUES (?, ?)")
        .run("1.5.0", new Date().toISOString());

      this.db.exec("COMMIT;");
    } catch (err) {
      try {
        this.db.exec("ROLLBACK;");
      } catch {
        // Ignore rollback failure when BEGIN IMMEDIATE could not acquire a transaction.
      }
      throw err;
    }

    return systemsData.dataset_version;
  }

  getDatasetVersion(): string {
    return this.datasetVersion;
  }

  listCandidates(): CandidateRegisterEntry[] {
    return this.candidates;
  }

  listServices(): ServiceRecord[] {
    const rows = this.db
      .prepare("SELECT service_id, name, short_name FROM services")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      service_id: String(r.service_id),
      name: String(r.name),
      short_name: String(r.short_name),
    }));
  }

  listGlossary(): GlossaryTermRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM glossary ORDER BY COALESCE(canonical_term, term) ASC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      term_id: String(r.term_id),
      term: String(r.term),
      canonical_term: String(r.canonical_term ?? r.term),
      language_tag: String(r.language_tag ?? "en"),
      source_language_term: r.source_language_term ? String(r.source_language_term) : null,
      acronym: r.acronym ? String(r.acronym) : null,
      aliases: JSON.parse(String(r.aliases_json ?? "[]")) as string[],
      transliterations: JSON.parse(String(r.transliterations_json ?? "[]")) as string[],
      definition: String(r.definition),
      context_note: r.context_note ? String(r.context_note) : null,
      related_term_ids: JSON.parse(String(r.related_term_ids_json ?? "[]")) as string[],
      related_system_ids: JSON.parse(String(r.related_system_ids_json ?? "[]")) as string[],
      source_evidence_ids: JSON.parse(String(r.source_evidence_ids_json ?? "[]")) as string[],
      translations: JSON.parse(
        String(r.translations_json ?? "[]")
      ) as GlossaryTranslationRecord[],
    }));
  }

  getGlossaryTerm(termId: string): GlossaryTermRecord | null {
    return this.listGlossary().find((t) => t.term_id === termId) ?? null;
  }

  listMuseumTrails(filters?: { theme?: string }): MuseumTrailRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM museum_trails WHERE approval_status = 'approved' ORDER BY trail_id ASC")
      .all() as Array<Record<string, unknown>>;

    const sysSet = new Set(
      (
        this.db
          .prepare("SELECT system_id FROM systems WHERE verification_status = 'verified_published'")
          .all() as Array<Record<string, unknown>>
      ).map((r) => String(r.system_id))
    );
    const clmSet = new Set(
      (
        this.db
          .prepare("SELECT claim_id FROM claims WHERE review_status = 'approved'")
          .all() as Array<Record<string, unknown>>
      ).map((r) => String(r.claim_id))
    );
    const evtSet = new Set(
      (
        this.db.prepare("SELECT event_id FROM timeline_events").all() as Array<
          Record<string, unknown>
        >
      ).map((r) => String(r.event_id))
    );
    const medSet = new Set(
      (
        this.db
          .prepare("SELECT media_id FROM media_assets WHERE review_status = 'approved'")
          .all() as Array<Record<string, unknown>>
      ).map((r) => String(r.media_id))
    );
    const cnfSet = new Set(
      (
        this.db.prepare("SELECT conflict_id FROM source_conflicts").all() as Array<
          Record<string, unknown>
        >
      ).map((r) => String(r.conflict_id))
    );
    const termSet = new Set(this.listGlossary().map((g) => g.term_id));
    const pendingCorrections = this.listCorrections().filter((c) => c.status === "pending");

    const approvedIds = {
      systems: sysSet,
      claims: clmSet,
      events: evtSet,
      media: medSet,
      conflicts: cnfSet,
      terms: termSet,
    };

    return rows
      .map((r): MuseumTrailRecord => {
        const trail: MuseumTrailRecord = {
          trail_id: String(r.trail_id),
          slug: String(r.slug),
          title: String(r.title),
          subtitle: String(r.subtitle),
          theme: String(r.theme),
          estimated_minutes: Number(r.estimated_minutes),
          learning_outcomes: JSON.parse(String(r.learning_outcomes_json ?? "[]")) as string[],
          approval_status: String(r.approval_status) as MuseumTrailRecord["approval_status"],
          curator: String(r.curator),
          last_reviewed_at: String(r.last_reviewed_at),
          steps: JSON.parse(String(r.steps_json ?? "[]")) as MuseumTrailStepRecord[],
        };
        const integrity = evaluateMuseumTrailIntegrity(trail, approvedIds, pendingCorrections);
        return {
          ...trail,
          review_health: integrity.review_health,
          flagged_correction_ids: integrity.flagged_correction_ids,
          missing_reference_ids: integrity.missing_reference_ids,
        };
      })
      .filter((t) => (!filters?.theme ? true : t.theme === filters.theme));
  }

  getMuseumTrailBySlugOrId(slugOrId: string): MuseumTrailRecord | null {
    return (
      this.listMuseumTrails({}).find((t) => t.trail_id === slugOrId || t.slug === slugOrId) ?? null
    );
  }

  private mapSystemRow(row: Record<string, unknown>): SamSystemRecord {
    return {
      system_id: String(row.system_id),
      slug: String(row.slug),
      family_id: String(row.family_id),
      name: String(row.name),
      aliases: JSON.parse(String(row.aliases_json)) as string[],
      taxonomy_category: String(row.taxonomy_category),
      secondary_taxonomy: row.secondary_taxonomy ? String(row.secondary_taxonomy) : null,
      programme_status: String(row.programme_status),
      verification_status: String(row.verification_status),
      atlas_scope:
        row.atlas_scope === "global_comparator" ? "global_comparator" : "india_focus",
      country_of_origin: row.country_of_origin ? String(row.country_of_origin) : null,
      lead_services: JSON.parse(String(row.lead_services_json)) as string[],
      summary: String(row.summary),
      known_highlights: row.known_highlights_json
        ? (JSON.parse(String(row.known_highlights_json)) as string[])
        : [],
      evidence_gaps: row.evidence_gaps_json
        ? (JSON.parse(String(row.evidence_gaps_json)) as string[])
        : [],
      schematic_profile: row.schematic_profile_json
        ? (JSON.parse(String(row.schematic_profile_json)) as SystemSchematicProfile)
        : undefined,
      last_reviewed_at: String(row.last_reviewed_at),
      reviewer: String(row.reviewer),
    };
  }

  private hydrateClaims(rows: Array<Record<string, unknown>>): AtomicClaimRecord[] {
    const evStmt = this.db.prepare(`
      SELECT e.evidence_id, e.claim_id, e.source_id, e.locator, e.excerpt,
             s.title AS source_title, s.publisher AS source_publisher,
             s.canonical_url, s.publication_date, s.accessed_date, s.tier
      FROM evidence e
      JOIN sources s ON s.source_id = e.source_id
      WHERE e.claim_id = ?
      ORDER BY s.tier ASC, e.evidence_id ASC
    `);
    const mediaLinkStmt = this.db.prepare(`
      SELECT l.link_id, l.media_id, l.relation_type, l.start_seconds, l.end_seconds, l.rationale,
             m.media_type, m.evidence_role, m.title, m.publisher, m.canonical_url, m.attribution
      FROM media_claim_links l
      JOIN media_assets m ON m.media_id = l.media_id
      WHERE l.claim_id = ?
        AND l.review_status = 'approved'
        AND m.review_status = 'approved'
      ORDER BY l.link_id ASC
    `);

    return rows.map((row) => {
      const claimId = String(row.claim_id);
      const rawEv = evStmt.all(claimId) as Array<Record<string, unknown>>;
      const evidence: EvidenceRecord[] = rawEv.map((ev) => ({
        evidence_id: String(ev.evidence_id),
        claim_id: String(ev.claim_id),
        source_id: String(ev.source_id),
        locator: String(ev.locator),
        excerpt: String(ev.excerpt),
        source_title: ev.source_title ? String(ev.source_title) : undefined,
        source_publisher: ev.source_publisher ? String(ev.source_publisher) : undefined,
        canonical_url: ev.canonical_url ? String(ev.canonical_url) : undefined,
        publication_date: ev.publication_date ? String(ev.publication_date) : null,
        accessed_date: ev.accessed_date ? String(ev.accessed_date) : undefined,
        tier: ev.tier !== undefined && ev.tier !== null ? Number(ev.tier) : undefined,
      }));
      const rawMedia = mediaLinkStmt.all(claimId) as Array<Record<string, unknown>>;
      const linked_media: MediaClaimBacklink[] = rawMedia.map((ml) => ({
        link_id: String(ml.link_id),
        media_id: String(ml.media_id),
        media_type: String(ml.media_type) as MediaClaimBacklink["media_type"],
        evidence_role: String(ml.evidence_role) as MediaClaimBacklink["evidence_role"],
        title: String(ml.title),
        publisher: String(ml.publisher),
        canonical_url: String(ml.canonical_url),
        relation_type: String(ml.relation_type) as MediaClaimBacklink["relation_type"],
        start_seconds: ml.start_seconds !== null && ml.start_seconds !== undefined ? Number(ml.start_seconds) : null,
        end_seconds: ml.end_seconds !== null && ml.end_seconds !== undefined ? Number(ml.end_seconds) : null,
        rationale: String(ml.rationale),
        attribution: String(ml.attribution),
      }));
      return {
        claim_id: claimId,
        subject_id: String(row.subject_id),
        variant_id: row.variant_id ? String(row.variant_id) : null,
        service_id: row.service_id ? String(row.service_id) : null,
        category: String(row.category),
        predicate: String(row.predicate),
        object_value: String(row.object_value),
        value_type: String(row.value_type),
        event_date: row.event_date ? String(row.event_date) : null,
        date_precision: row.date_precision as AtomicClaimRecord["date_precision"],
        evidence_status: row.evidence_status as AtomicClaimRecord["evidence_status"],
        confidence_rationale: String(row.confidence_rationale),
        review_status: row.review_status as AtomicClaimRecord["review_status"],
        reviewer: String(row.reviewer),
        contradiction_ids: JSON.parse(String(row.contradiction_ids_json)) as string[],
        evidence,
        linked_media,
      };
    });
  }

  listVerifiedSystems(filters: {
    q?: string;
    service?: string;
    status?: string;
    category?: string;
    scope?: "all" | AtlasScope;
  }): SamSystemRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM systems WHERE verification_status = 'verified_published' ORDER BY name ASC")
      .all() as Array<Record<string, unknown>>;

    const variants = this.listAllVariants();
    const qLower = (filters.q ?? "").trim().toLowerCase();

    return rows
      .map((r) => this.mapSystemRow(r))
      .filter((sys) => {
        if (filters.scope && filters.scope !== "all" && (sys.atlas_scope ?? "india_focus") !== filters.scope) {
          return false;
        }
        if (filters.service && !sys.lead_services.includes(filters.service)) return false;
        if (filters.status && sys.programme_status !== filters.status) return false;
        if (
          filters.category &&
          sys.taxonomy_category !== filters.category &&
          sys.secondary_taxonomy !== filters.category
        ) {
          return false;
        }
        if (qLower) {
          const variantNames = variants
            .filter((v) => v.system_id === sys.system_id)
            .map((v) => v.name.toLowerCase())
            .join(" ");
          const haystack = [sys.name, ...sys.aliases, sys.summary, variantNames]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(qLower)) return false;
        }
        return true;
      });
  }

  listAllVariants(): VariantRecord[] {
    const rows = this.db.prepare("SELECT * FROM variants").all() as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      variant_id: String(row.variant_id),
      system_id: String(row.system_id),
      name: String(row.name),
      guidance_type: String(row.guidance_type),
      launcher_type: String(row.launcher_type),
      status: String(row.status),
      services: JSON.parse(String(row.services_json)) as string[],
      specs: JSON.parse(String(row.specs_json)) as VariantRecord["specs"],
    }));
  }

  listAllApprovedClaims(): AtomicClaimRecord[] {
    const claimRows = this.db
      .prepare(
        "SELECT * FROM claims WHERE review_status = 'approved' ORDER BY COALESCE(event_date, '9999') ASC, claim_id ASC"
      )
      .all() as Array<Record<string, unknown>>;
    return this.hydrateClaims(claimRows);
  }

  getSystemDetailBySlug(slug: string): SystemDetailPayload | null {
    const sysRow = this.db
      .prepare("SELECT * FROM systems WHERE slug = ? AND verification_status = 'verified_published'")
      .get(slug) as Record<string, unknown> | undefined;
    if (!sysRow) return null;

    const system = this.mapSystemRow(sysRow);
    const variants = this.listAllVariants().filter((v) => v.system_id === system.system_id);

    const claimRows = this.db
      .prepare(
        "SELECT * FROM claims WHERE subject_id = ? AND review_status = 'approved' ORDER BY COALESCE(event_date, '9999') ASC, claim_id ASC"
      )
      .all(system.system_id) as Array<Record<string, unknown>>;
    const claims = this.hydrateClaims(claimRows);

    const events = this.listTimeline({ systemId: system.system_id });
    const sourceIds = new Set<string>();
    for (const c of claims) {
      for (const e of c.evidence) sourceIds.add(e.source_id);
    }
    const sources = this.listSources({}).filter((s) => sourceIds.has(s.source_id));

    const orgRows = this.db.prepare("SELECT * FROM organisations").all() as Array<Record<string, unknown>>;
    const organisations: OrganisationRecord[] = orgRows
      .map((o) => ({
        org_id: String(o.org_id),
        slug: String(o.slug || String(o.org_id).replace(/^org_/, "").replace(/_/g, "-")),
        name: String(o.name),
        org_type: String(o.org_type),
        country: String(o.country),
        summary: o.summary ? String(o.summary) : undefined,
        roles: (JSON.parse(String(o.roles_json)) as OrganisationRecord["roles"]).filter(
          (role) => role.system_id === system.system_id
        ),
      }))
      .filter((o) => o.roles.length > 0);

    const subsystems = this.listSubsystems(system.system_id);
    const services = this.listServices();
    const glossary = this.listGlossary();
    const media = this.listMedia({ systemId: system.system_id });
    const lineage = this.listLineage({ includeDisputed: false }).filter(
      (edge) =>
        edge.from_entity_id === system.system_id ||
        edge.to_entity_id === system.system_id ||
        variants.some((v) => v.variant_id === edge.from_entity_id || v.variant_id === edge.to_entity_id)
    );
    const conflicts = this.listConflicts({ subjectId: system.system_id });
    const threeDAssets = this.listThreeDAssets(system.system_id);
    const orgRelationships = this.listIndustryGraph({ systemId: system.system_id }).relationships;
    const coverageSnapshot = computeSystemCoverageSnapshot({
      system,
      variants,
      claims,
      sources,
      events,
      media,
      conflicts,
      lineage,
      organisations,
      orgRelationships,
      datasetVersion: this.datasetVersion,
    });

    return {
      system,
      variants,
      claims,
      events,
      sources,
      organisations,
      subsystems,
      services,
      glossary,
      media,
      lineage,
      conflicts,
      coverageSnapshot,
      threeDAssets,
    };
  }

  listMedia(filters?: {
    systemId?: string;
    mediaType?: string;
    evidenceRole?: string;
  }): MediaAssetWithLinks[] {
    const clauses = ["m.review_status = 'approved'", "s.verification_status = 'verified_published'"];
    const params: string[] = [];

    if (filters?.systemId) {
      clauses.push("m.system_id = ?");
      params.push(filters.systemId);
    }
    if (filters?.mediaType) {
      clauses.push("m.media_type = ?");
      params.push(filters.mediaType);
    }
    if (filters?.evidenceRole) {
      clauses.push("m.evidence_role = ?");
      params.push(filters.evidenceRole);
    }

    const sql = `
      SELECT m.* FROM media_assets m
      JOIN systems s ON s.system_id = m.system_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY CASE m.media_type WHEN 'video' THEN 0 ELSE 1 END,
               COALESCE(m.event_date, m.publication_date, '0000') DESC,
               m.media_id ASC
    `;
    const rows = this.db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    const linkStmt = this.db.prepare(`
      SELECT * FROM media_claim_links
      WHERE media_id = ? AND review_status = 'approved'
      ORDER BY link_id ASC
    `);

    return rows.map((r) => {
      const mediaId = String(r.media_id);
      const rawLinks = linkStmt.all(mediaId) as Array<Record<string, unknown>>;
      const claim_links: MediaClaimLinkRecord[] = rawLinks.map((l) => ({
        link_id: String(l.link_id),
        media_id: String(l.media_id),
        claim_id: String(l.claim_id),
        relation_type: String(l.relation_type) as MediaClaimLinkRecord["relation_type"],
        start_seconds: l.start_seconds !== null && l.start_seconds !== undefined ? Number(l.start_seconds) : null,
        end_seconds: l.end_seconds !== null && l.end_seconds !== undefined ? Number(l.end_seconds) : null,
        rationale: String(l.rationale),
        review_status: String(l.review_status) as MediaClaimLinkRecord["review_status"],
        reviewer: String(l.reviewer),
        reviewed_at: String(l.reviewed_at),
      }));
      return {
        media_id: mediaId,
        system_id: String(r.system_id),
        variant_id: r.variant_id ? String(r.variant_id) : null,
        media_type: String(r.media_type) as MediaAssetWithLinks["media_type"],
        evidence_role: String(r.evidence_role) as MediaAssetWithLinks["evidence_role"],
        depicts: r.depicts ? (String(r.depicts) as NonNullable<MediaAssetWithLinks["depicts"]>) : null,
        title: String(r.title),
        publisher: String(r.publisher),
        canonical_url: String(r.canonical_url),
        embed_url: r.embed_url ? String(r.embed_url) : null,
        thumbnail_url: r.thumbnail_url ? String(r.thumbnail_url) : null,
        image_width: r.image_width !== null && r.image_width !== undefined ? Number(r.image_width) : null,
        image_height: r.image_height !== null && r.image_height !== undefined ? Number(r.image_height) : null,
        video_file_url: r.video_file_url ? String(r.video_file_url) : null,
        publication_date: r.publication_date ? String(r.publication_date) : null,
        event_date: r.event_date ? String(r.event_date) : null,
        video_duration_seconds:
          r.video_duration_seconds !== null && r.video_duration_seconds !== undefined
            ? Number(r.video_duration_seconds)
            : null,
        start_seconds: r.start_seconds !== null && r.start_seconds !== undefined ? Number(r.start_seconds) : null,
        end_seconds: r.end_seconds !== null && r.end_seconds !== undefined ? Number(r.end_seconds) : null,
        caption: String(r.caption),
        what_it_shows: String(r.what_it_shows),
        what_it_does_not_prove: String(r.what_it_does_not_prove),
        rights_status: String(r.rights_status) as MediaAssetWithLinks["rights_status"],
        licence_label: String(r.licence_label ?? ""),
        attribution: String(r.attribution),
        source_id: String(r.source_id),
        availability_status: String(r.availability_status) as MediaAssetWithLinks["availability_status"],
        review_status: String(r.review_status) as MediaAssetWithLinks["review_status"],
        last_checked_at: String(r.last_checked_at),
        claim_links,
      };
    });
  }

  listSubsystems(systemId?: string): SubsystemRecord[] {
    const rows = systemId
      ? (this.db.prepare("SELECT * FROM subsystems WHERE system_id = ?").all(systemId) as Array<Record<string, unknown>>)
      : (this.db.prepare("SELECT * FROM subsystems").all() as Array<Record<string, unknown>>);
    return rows.map((r) => ({
      subsystem_id: String(r.subsystem_id),
      system_id: String(r.system_id),
      kind: String(r.kind),
      name: String(r.name),
      notes: String(r.notes),
      claim_ids: JSON.parse(String(r.claim_ids_json)) as string[],
    }));
  }

  listTimeline(filters: {
    systemId?: string;
    serviceId?: string;
    eventType?: string;
  }): TimelineEventRecord[] {
    const clauses = ["s.verification_status = 'verified_published'"];
    const params: string[] = [];

    if (filters.systemId) {
      clauses.push("t.system_id = ?");
      params.push(filters.systemId);
    }
    if (filters.serviceId) {
      clauses.push("t.service_id = ?");
      params.push(filters.serviceId);
    }
    if (filters.eventType) {
      clauses.push("t.event_type = ?");
      params.push(filters.eventType);
    }

    const sql = `
      SELECT t.* FROM timeline_events t
      JOIN systems s ON s.system_id = t.system_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY t.event_date ASC, t.event_id ASC
    `;
    const rows = this.db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapTimelineRow(r));
  }

  private mapTimelineRow(r: Record<string, unknown>): TimelineEventRecord {
    return {
      event_id: String(r.event_id),
      system_id: String(r.system_id),
      variant_id: r.variant_id ? String(r.variant_id) : null,
      service_id: r.service_id ? String(r.service_id) : null,
      event_type: String(r.event_type),
      event_date: String(r.event_date),
      date_precision: r.date_precision as TimelineEventRecord["date_precision"],
      title: String(r.title),
      summary: String(r.summary),
      evidence_status: r.evidence_status as TimelineEventRecord["evidence_status"],
      claim_ids: JSON.parse(String(r.claim_ids_json)) as string[],
      swimlane: (r.swimlane ? String(r.swimlane) : "service_lifecycle") as ProcurementSwimlane,
      milestone_type: r.milestone_type ? String(r.milestone_type) : String(r.event_type),
      milestone_status: (r.milestone_status
        ? String(r.milestone_status)
        : "occurred") as ProcurementMilestoneStatus,
      publication_date: r.publication_date ? String(r.publication_date) : null,
      quantity: r.quantity_json ? (JSON.parse(String(r.quantity_json)) as TimelineEventRecord["quantity"]) : null,
      cost: r.cost_json ? (JSON.parse(String(r.cost_json)) as TimelineEventRecord["cost"]) : null,
      authority_org_id: r.authority_org_id ? String(r.authority_org_id) : null,
      supplier_org_ids: r.supplier_org_ids_json
        ? (JSON.parse(String(r.supplier_org_ids_json)) as string[])
        : [],
      conflict_ids: r.conflict_ids_json
        ? (JSON.parse(String(r.conflict_ids_json)) as string[])
        : [],
    };
  }

  listLineage(filters?: {
    entityId?: string;
    relationType?: string;
    includeDisputed?: boolean;
  }): LineageRelationshipRecord[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM lineage_relationships ORDER BY COALESCE(valid_from, '9999') ASC, relationship_id ASC"
      )
      .all() as Array<Record<string, unknown>>;

    const includeDisputed = Boolean(filters?.includeDisputed);
    const all = rows.map(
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
        claim_ids: JSON.parse(String(r.claim_ids_json)) as string[],
        source_ids: JSON.parse(String(r.source_ids_json)) as string[],
        conflict_ids: JSON.parse(String(r.conflict_ids_json)) as string[],
        review_status: String(r.review_status) as LineageRelationshipRecord["review_status"],
        reviewer: String(r.reviewer),
      })
    );

    return all.filter((edge) => {
      if (!includeDisputed && !isVerifiedLineageEdge(edge)) return false;
      if (filters?.entityId && edge.from_entity_id !== filters.entityId && edge.to_entity_id !== filters.entityId) {
        return false;
      }
      if (filters?.relationType && edge.relation_type !== filters.relationType) {
        return false;
      }
      return true;
    });
  }

  private mapOrganisationRow(o: Record<string, unknown>): OrganisationRecord {
    return {
      org_id: String(o.org_id),
      slug: String(o.slug || String(o.org_id).replace(/^org_/, "").replace(/_/g, "-")),
      name: String(o.name),
      org_type: String(o.org_type),
      country: String(o.country),
      summary: o.summary ? String(o.summary) : undefined,
      roles: JSON.parse(String(o.roles_json)) as OrganisationRecord["roles"],
    };
  }

  listIndustryGraph(filters?: {
    orgType?: string;
    status?: string;
    systemId?: string;
    q?: string;
  }): {
    organisations: OrganisationRecord[];
    relationships: OrganisationRelationshipRecord[];
  } {
    const orgRows = this.db
      .prepare("SELECT * FROM organisations ORDER BY name ASC")
      .all() as Array<Record<string, unknown>>;
    const allOrgs = orgRows.map((o) => this.mapOrganisationRow(o));
    const orgLookup = new Map(allOrgs.map((o) => [o.org_id, o]));

    const sysRows = this.db
      .prepare("SELECT system_id, slug, name FROM systems WHERE verification_status = 'verified_published'")
      .all() as Array<Record<string, unknown>>;
    const sysLookup = new Map(
      sysRows.map((s) => [String(s.system_id), { slug: String(s.slug), name: String(s.name) }])
    );

    const relRows = this.db
      .prepare(
        "SELECT * FROM organisation_relationships WHERE review_status = 'approved' ORDER BY COALESCE(start_date, '9999') ASC, relationship_id ASC"
      )
      .all() as Array<Record<string, unknown>>;

    const qLower = (filters?.q ?? "").trim().toLowerCase();

    const relationships = relRows
      .map((r): OrganisationRelationshipRecord => {
        const fromId = String(r.from_organisation_id);
        const toId = String(r.to_organisation_id);
        const sysId = r.system_id ? String(r.system_id) : null;
        const fromOrg = orgLookup.get(fromId);
        const toOrg = orgLookup.get(toId);
        const sysInfo = sysId ? sysLookup.get(sysId) : undefined;
        return {
          relationship_id: String(r.relationship_id),
          from_organisation_id: fromId,
          to_organisation_id: toId,
          from_organisation_name: fromOrg?.name ?? fromId,
          from_organisation_slug: fromOrg?.slug ?? fromId,
          to_organisation_name: toOrg?.name ?? toId,
          to_organisation_slug: toOrg?.slug ?? toId,
          relationship_type: String(r.relationship_type) as OrganisationRelationshipRecord["relationship_type"],
          from_role: String(r.from_role) as OrganisationRelationshipRecord["from_role"],
          to_role: String(r.to_role) as OrganisationRelationshipRecord["to_role"],
          programme_id: r.programme_id ? String(r.programme_id) : null,
          system_id: sysId,
          system_slug: sysInfo?.slug ?? null,
          system_name: sysInfo?.name ?? null,
          variant_id: r.variant_id ? String(r.variant_id) : null,
          agreement_type: String(r.agreement_type),
          start_date: r.start_date ? String(r.start_date) : null,
          end_date: r.end_date ? String(r.end_date) : null,
          date_precision: String(r.date_precision) as OrganisationRelationshipRecord["date_precision"],
          status: String(r.status) as OrganisationRelationshipRecord["status"],
          summary: String(r.summary),
          claim_ids: JSON.parse(String(r.claim_ids_json)) as string[],
          source_ids: JSON.parse(String(r.source_ids_json)) as string[],
          conflict_ids: JSON.parse(String(r.conflict_ids_json)) as string[],
          review_status: String(r.review_status) as OrganisationRelationshipRecord["review_status"],
        };
      })
      .filter((rel) => {
        if (filters?.status && rel.status !== filters.status) return false;
        if (filters?.systemId && rel.system_id !== filters.systemId) return false;
        if (filters?.orgType) {
          const fromType = orgLookup.get(rel.from_organisation_id)?.org_type;
          const toType = orgLookup.get(rel.to_organisation_id)?.org_type;
          if (fromType !== filters.orgType && toType !== filters.orgType) return false;
        }
        if (qLower) {
          const hay = [
            rel.from_organisation_name ?? "",
            rel.to_organisation_name ?? "",
            rel.system_name ?? "",
            rel.agreement_type,
            rel.summary,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });

    const filteredOrgs = allOrgs.filter((org) => {
      if (filters?.orgType && org.org_type !== filters.orgType) return false;
      if (filters?.systemId) {
        const hasRel = relationships.some(
          (r) => r.from_organisation_id === org.org_id || r.to_organisation_id === org.org_id
        );
        const hasRole = org.roles.some((role) => role.system_id === filters.systemId);
        if (!hasRel && !hasRole) return false;
      }
      if (qLower) {
        const hay = `${org.name} ${org.country} ${org.summary ?? ""}`.toLowerCase();
        const matchesRel = relationships.some(
          (r) => r.from_organisation_id === org.org_id || r.to_organisation_id === org.org_id
        );
        if (!hay.includes(qLower) && !matchesRel) return false;
      }
      return true;
    });

    return { organisations: filteredOrgs, relationships };
  }

  getOrganisationBySlug(slug: string): {
    organisation: OrganisationRecord;
    relationships: OrganisationRelationshipRecord[];
    relatedClaims: AtomicClaimRecord[];
    relatedSystems: SamSystemRecord[];
  } | null {
    const orgRow = this.db
      .prepare("SELECT * FROM organisations WHERE slug = ? OR org_id = ? LIMIT 1")
      .get(slug, slug) as Record<string, unknown> | undefined;
    if (!orgRow) return null;

    const organisation = this.mapOrganisationRow(orgRow);
    const allIndustry = this.listIndustryGraph({});
    const relationships = allIndustry.relationships.filter(
      (r) =>
        r.from_organisation_id === organisation.org_id ||
        r.to_organisation_id === organisation.org_id
    );

    const claimIdSet = new Set<string>([
      ...organisation.roles.map((r) => r.claim_id),
      ...relationships.flatMap((r) => r.claim_ids),
    ]);
    const relatedClaims = this.listAllApprovedClaims().filter((c) => claimIdSet.has(c.claim_id));

    const sysIdSet = new Set<string>([
      ...organisation.roles.map((r) => r.system_id),
      ...relationships.map((r) => r.system_id).filter((id): id is string => Boolean(id)),
    ]);
    const relatedSystems = this.listVerifiedSystems({}).filter((s) => sysIdSet.has(s.system_id));

    return { organisation, relationships, relatedClaims, relatedSystems };
  }

  listProcurementMilestones(filters?: {
    systemId?: string;
    swimlane?: string;
    milestoneStatus?: string;
    q?: string;
  }): ProcurementMilestoneView[] {
    const events = this.listTimeline({ systemId: filters?.systemId || undefined });
    const systems = this.listVerifiedSystems({});
    const sysLookup = new Map(systems.map((s) => [s.system_id, s]));
    const orgRows = this.db.prepare("SELECT org_id, slug, name FROM organisations").all() as Array<
      Record<string, unknown>
    >;
    const orgLookup = new Map(
      orgRows.map((o) => [
        String(o.org_id),
        {
          org_id: String(o.org_id),
          slug: String(o.slug || String(o.org_id).replace(/^org_/, "").replace(/_/g, "-")),
          name: String(o.name),
        },
      ])
    );

    const qLower = (filters?.q ?? "").trim().toLowerCase();

    return events
      .map((ev): ProcurementMilestoneView => {
        const sys = sysLookup.get(ev.system_id);
        const authOrg = ev.authority_org_id ? orgLookup.get(ev.authority_org_id) : undefined;
        const supplierOrgs = (ev.supplier_org_ids ?? [])
          .map((id) => orgLookup.get(id))
          .filter((o): o is { org_id: string; slug: string; name: string } => Boolean(o));

        return {
          ...ev,
          swimlane: ev.swimlane ?? "service_lifecycle",
          milestone_type: ev.milestone_type ?? ev.event_type,
          milestone_status: ev.milestone_status ?? "occurred",
          system_slug: sys?.slug ?? ev.system_id,
          system_name: sys?.name ?? ev.system_id,
          authority_org_name: authOrg?.name ?? null,
          supplier_orgs: supplierOrgs,
        };
      })
      .filter((m) => {
        if (filters?.swimlane && m.swimlane !== filters.swimlane) return false;
        if (filters?.milestoneStatus && m.milestone_status !== filters.milestoneStatus) return false;
        if (qLower) {
          const hay = [
            m.title,
            m.summary,
            m.system_name,
            m.authority_org_name ?? "",
            ...m.supplier_orgs.map((o) => o.name),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  listThreeDAssets(systemId?: string): ThreeDAssetMetadata[] {
    if (!systemId) return this.threeDAssets;
    return this.threeDAssets.filter((a) => a.system_id === systemId);
  }

  private mapConflictRow(
    r: Record<string, unknown>,
    sysLookup: Map<string, { slug: string; name: string }>
  ): SourceConflictRecord {
    const subjectId = String(r.subject_id);
    const sysInfo = sysLookup.get(subjectId);
    return {
      conflict_id: String(r.conflict_id),
      subject_id: subjectId,
      subject_slug: sysInfo?.slug,
      subject_name: sysInfo?.name,
      topic: String(r.topic),
      conflict_type: String(r.conflict_type) as SourceConflictRecord["conflict_type"],
      status: String(r.status) as SourceConflictRecord["status"],
      nature_of_difference: String(r.nature_of_difference),
      summary: String(r.summary),
      editorial_disposition: String(r.editorial_disposition),
      competing_claim_ids: JSON.parse(String(r.competing_claim_ids_json)) as string[],
      source_ids: JSON.parse(String(r.source_ids_json)) as string[],
      resolution_evidence_ids: JSON.parse(String(r.resolution_evidence_ids_json)) as string[],
      competing_claims_side_a: JSON.parse(
        String(r.competing_claims_side_a_json)
      ) as SourceConflictRecord["competing_claims_side_a"],
      competing_claims_side_b: JSON.parse(
        String(r.competing_claims_side_b_json)
      ) as SourceConflictRecord["competing_claims_side_b"],
      reviewed_at: String(r.reviewed_at),
      reviewer_id: String(r.reviewer_id),
      disposition_history: JSON.parse(
        String(r.disposition_history_json)
      ) as SourceConflictRecord["disposition_history"],
    };
  }

  listConflicts(filters?: {
    subjectId?: string;
    conflictType?: string;
    status?: string;
    q?: string;
  }): SourceConflictRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM source_conflicts ORDER BY conflict_id ASC")
      .all() as Array<Record<string, unknown>>;
    const systems = this.listVerifiedSystems({});
    const sysLookup = new Map(
      systems.map((s) => [s.system_id, { slug: s.slug, name: s.name }])
    );

    const qLower = (filters?.q ?? "").trim().toLowerCase();
    return rows
      .map((r) => this.mapConflictRow(r, sysLookup))
      .filter((cnf) => {
        if (filters?.subjectId && cnf.subject_id !== filters.subjectId) return false;
        if (filters?.conflictType && cnf.conflict_type !== filters.conflictType) return false;
        if (filters?.status && cnf.status !== filters.status) return false;
        if (qLower) {
          const hay = [
            cnf.conflict_id,
            cnf.topic,
            cnf.summary,
            cnf.editorial_disposition,
            cnf.subject_name ?? "",
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  getConflictDetail(conflictId: string): {
    conflict: SourceConflictRecord;
    competingClaims: AtomicClaimRecord[];
    sources: SourceRecord[];
    relatedEvents: TimelineEventRecord[];
  } | null {
    const row = this.db
      .prepare("SELECT * FROM source_conflicts WHERE conflict_id = ? LIMIT 1")
      .get(conflictId) as Record<string, unknown> | undefined;
    if (!row) return null;

    const systems = this.listVerifiedSystems({});
    const sysLookup = new Map(
      systems.map((s) => [s.system_id, { slug: s.slug, name: s.name }])
    );
    const conflict = this.mapConflictRow(row, sysLookup);

    const claimSet = new Set(conflict.competing_claim_ids);
    const competingClaims = this.listAllApprovedClaims().filter((c) => claimSet.has(c.claim_id));
    const sourceSet = new Set(conflict.source_ids);
    const sources = this.listSources({}).filter((s) => sourceSet.has(s.source_id));
    const relatedEvents = this.listTimeline({}).filter(
      (ev) =>
        (ev.conflict_ids ?? []).includes(conflict.conflict_id) ||
        ev.claim_ids.some((cid) => claimSet.has(cid))
    );

    return { conflict, competingClaims, sources, relatedEvents };
  }

  listEvidenceCoverage(filters?: {
    systemId?: string;
    band?: string;
  }): {
    rubric: RubricDefinitionSummary;
    snapshots: EvidenceCoverageSnapshot[];
    datasetVersion: string;
  } {
    const systems = this.listVerifiedSystems({});
    const allVariants = this.listAllVariants();
    const allClaims = this.listAllApprovedClaims();
    const allSources = this.listSources({});
    const allEvents = this.listTimeline({});
    const allMedia = this.listMedia({});
    const allConflicts = this.listConflicts({});
    const allLineage = this.listLineage({ includeDisputed: false });
    const allIndustry = this.listIndustryGraph({});

    const snapshots = systems
      .filter((sys) => !filters?.systemId || sys.system_id === filters.systemId)
      .map((sys) => {
        const variants = allVariants.filter((v) => v.system_id === sys.system_id);
        const claims = allClaims.filter((c) => c.subject_id === sys.system_id);
        const events = allEvents.filter((e) => e.system_id === sys.system_id);
        const media = allMedia.filter((m) => m.system_id === sys.system_id);
        const conflicts = allConflicts.filter((cnf) => cnf.subject_id === sys.system_id);
        const lineage = allLineage.filter(
          (edge) =>
            edge.from_entity_id === sys.system_id ||
            edge.to_entity_id === sys.system_id ||
            variants.some((v) => v.variant_id === edge.from_entity_id || v.variant_id === edge.to_entity_id)
        );
        const orgRelationships = allIndustry.relationships.filter(
          (rel) => rel.system_id === sys.system_id
        );
        const organisations = allIndustry.organisations.filter(
          (org) =>
            org.roles.some((r) => r.system_id === sys.system_id) ||
            orgRelationships.some(
              (rel) => rel.from_organisation_id === org.org_id || rel.to_organisation_id === org.org_id
            )
        );

        return computeSystemCoverageSnapshot({
          system: sys,
          variants,
          claims,
          sources: allSources,
          events,
          media,
          conflicts,
          lineage,
          organisations,
          orgRelationships,
          datasetVersion: this.datasetVersion,
        });
      })
      .filter((snap) => !filters?.band || snap.completeness_band === filters.band);

    return {
      rubric: RUBRIC_DEFINITION_SUMMARY,
      snapshots,
      datasetVersion: this.datasetVersion,
    };
  }

  listSources(filters: { tier?: number | ""; q?: string }): SourceRecord[] {
    const rows = this.db
      .prepare(`
        SELECT s.*,
          (SELECT COUNT(DISTINCT e.claim_id)
           FROM evidence e
           JOIN claims c ON c.claim_id = e.claim_id
           WHERE e.source_id = s.source_id AND c.review_status = 'approved') AS citation_count
        FROM sources s
        ORDER BY s.tier ASC, COALESCE(s.publication_date, '9999') ASC, s.source_id ASC
      `)
      .all() as Array<Record<string, unknown>>;

    const qLower = (filters.q ?? "").trim().toLowerCase();
    return rows
      .map((r) => ({
        source_id: String(r.source_id),
        title: String(r.title),
        publisher: String(r.publisher),
        author: r.author ? String(r.author) : null,
        source_type: String(r.source_type),
        tier: Number(r.tier),
        canonical_url: String(r.canonical_url),
        publication_date: r.publication_date ? String(r.publication_date) : null,
        accessed_date: String(r.accessed_date),
        rights_status: String(r.rights_status),
        syndication_group: String(r.syndication_group),
        notes: String(r.notes),
        citation_count: Number(r.citation_count ?? 0),
      }))
      .filter((s) => {
        if (filters.tier !== undefined && filters.tier !== "" && s.tier !== Number(filters.tier)) {
          return false;
        }
        if (qLower) {
          const hay = `${s.title} ${s.publisher} ${s.notes} ${s.source_id}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  getSourceDetail(sourceId: string): {
    source: SourceRecord;
    citingClaims: AtomicClaimRecord[];
  } | null {
    const source = this.listSources({}).find((s) => s.source_id === sourceId);
    if (!source) return null;

    const claimRows = this.db
      .prepare(`
        SELECT DISTINCT c.* FROM claims c
        JOIN evidence e ON e.claim_id = c.claim_id
        WHERE e.source_id = ? AND c.review_status = 'approved'
        ORDER BY c.claim_id ASC
      `)
      .all(sourceId) as Array<Record<string, unknown>>;

    return {
      source,
      citingClaims: this.hydrateClaims(claimRows),
    };
  }

  searchApprovedClaims(query: string, systemId?: string): SearchHit[] {
    const rawTokens = query
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    if (rawTokens.length === 0) return [];

    // Stem short common suffixes so FTS prefix matching and coverage checks match naturally
    const normalizeToken = (t: string): string => {
      if (t.length > 5 && t.endsWith("ing")) return t.slice(0, -3);
      if (t.length > 5 && t.endsWith("ed")) return t.slice(0, -2);
      if (t.length > 5 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
      return t;
    };

    const stopWords = new Set([
      "is", "of", "in", "on", "to", "by", "or", "as", "an", "at", "be", "it",
      "do", "if", "no", "so", "up", "we", "he", "me", "my",
      "what", "when", "where", "which", "does", "with", "from", "that", "this",
      "have", "about", "indian", "india", "missile", "missiles", "system", "systems",
      "tell", "explain", "into", "were", "some", "while", "others",
      "say", "why", "the", "and", "for", "are", "was", "how", "known", "exact",
      "unit", "regarding", "did", "can", "you", "there", "between",
    ]);

    const meaningfulTokens = Array.from(
      new Set(rawTokens.filter((t) => !stopWords.has(t)).map(normalizeToken))
    );
    const searchTokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
    const ftsQuery = searchTokens.map((t) => `"${t.replace(/"/g, "")}"*`).join(" OR ");
    let candidateRows: Array<Record<string, unknown>> = [];

    try {
      const ftsSql = systemId
        ? `SELECT c.*, bm25(claims_fts) AS rank_score
           FROM claims_fts f
           JOIN claims c ON c.claim_id = f.claim_id
           WHERE claims_fts MATCH ? AND c.subject_id = ? AND c.review_status = 'approved'
           ORDER BY rank_score ASC LIMIT 24`
        : `SELECT c.*, bm25(claims_fts) AS rank_score
           FROM claims_fts f
           JOIN claims c ON c.claim_id = f.claim_id
           WHERE claims_fts MATCH ? AND c.review_status = 'approved'
           ORDER BY rank_score ASC LIMIT 24`;

      candidateRows = systemId
        ? (this.db.prepare(ftsSql).all(ftsQuery, systemId) as Array<Record<string, unknown>>)
        : (this.db.prepare(ftsSql).all(ftsQuery) as Array<Record<string, unknown>>);
    } catch {
      candidateRows = [];
    }

    const hydrated = this.hydrateClaims(candidateRows);
    const minMatchedTokens = searchTokens.length >= 2 ? 2 : 1;

    // Require high aggregate token coverage across retrieved atomic claims to reject out-of-corpus queries
    const matchedAcrossTop = new Set<string>();
    const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tokenRegexes = searchTokens.map((tok) => ({
      tok,
      re: new RegExp(`\\b${escapeRe(tok)}`, "i"),
    }));

    const sysRows = this.db
      .prepare("SELECT system_id, name, aliases_json FROM systems")
      .all() as Array<Record<string, unknown>>;
    const sysLookup = new Map(
      sysRows.map((s) => [
        String(s.system_id),
        `${String(s.name)} ${(JSON.parse(String(s.aliases_json)) as string[]).join(" ")}`,
      ])
    );

    const scored = hydrated
      .map((claim) => {
        const sysNameText = sysLookup.get(claim.subject_id) ?? "";
        const text = [
          sysNameText,
          claim.predicate.replace(/_/g, " "),
          claim.category,
          claim.object_value,
          claim.variant_id ?? "",
          claim.service_id ?? "",
          claim.event_date ?? "",
          ...claim.evidence.map((e) => `${e.locator} ${e.excerpt} ${e.source_title ?? ""}`),
        ].join(" ");

        let matched = 0;
        let systemFocusBonus = 0;
        for (const { tok, re } of tokenRegexes) {
          if (re.test(text)) {
            matched += 1;
            matchedAcrossTop.add(tok);
            if (sysNameText && re.test(sysNameText)) {
              systemFocusBonus += 2;
            }
          }
        }
        if (matched === 0) return { claim, score: 0 };

        const minTier = Math.min(...claim.evidence.map((e) => e.tier ?? 6));
        const tierBoost = minTier === 1 ? 0.5 : 0;
        return { claim, score: matched * 2 + systemFocusBonus + tierBoost };
      })
      .filter((h) => h.score > 0)
      .sort((a, b) => b.score - a.score);

    const coverageRatio = matchedAcrossTop.size / searchTokens.length;
    const minCoverage = searchTokens.length >= 4 ? 0.5 : 0.4;
    if (matchedAcrossTop.size < minMatchedTokens || coverageRatio < minCoverage) {
      return [];
    }

    return scored;
  }

  listCountries(filters?: { role?: string; q?: string }): {
    coverageUniverse: CoverageUniverseRecord;
    countries: CountryProfileRecord[];
  } {
    const rows = this.db
      .prepare("SELECT * FROM country_profiles ORDER BY in_coverage_universe DESC, name ASC")
      .all() as Array<Record<string, unknown>>;

    const qLower = (filters?.q ?? "").trim().toLowerCase();
    const countries = rows
      .map((r): CountryProfileRecord => ({
        country_id: String(r.country_id),
        iso_alpha3: String(r.iso_alpha3),
        name: String(r.name),
        slug: String(r.slug),
        region_band: String(r.region_band),
        atlas_role: String(r.atlas_role) as CountryProfileRecord["atlas_role"],
        in_coverage_universe: Boolean(Number(r.in_coverage_universe)),
        map_point: JSON.parse(String(r.map_point_json)) as CountryProfileRecord["map_point"],
        relationship_summary: String(r.relationship_summary),
        notes: String(r.notes),
        origin_or_joint_system_ids: JSON.parse(
          String(r.origin_or_joint_system_ids_json)
        ) as string[],
        safe_public_sites: JSON.parse(
          String(r.safe_public_sites_json)
        ) as CountryProfileRecord["safe_public_sites"],
        last_reviewed_at: String(r.last_reviewed_at),
      }))
      .filter((c) => {
        if (filters?.role && c.atlas_role !== filters.role) return false;
        if (qLower) {
          const hay = `${c.name} ${c.iso_alpha3} ${c.region_band} ${c.relationship_summary}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });

    return {
      coverageUniverse: this.coverageUniverse,
      countries,
    };
  }

  getCountryBySlug(slug: string): {
    country: CountryProfileRecord;
    coverageUniverse: CoverageUniverseRecord;
    verifiedSystems: SamSystemRecord[];
    researchGaps: ResearchGapRecord[];
    relatedOrganisations: OrganisationRecord[];
  } | null {
    const { coverageUniverse, countries } = this.listCountries({});
    const country = countries.find((c) => c.slug === slug);
    if (!country) return null;

    const sysSet = new Set(country.origin_or_joint_system_ids);
    const verifiedSystems = this.listVerifiedSystems({}).filter((s) => sysSet.has(s.system_id));
    const researchGaps = this.listResearchGaps({ countryId: country.country_id }).gaps;
    const allOrgs = this.listIndustryGraph({}).organisations;
    const relatedOrganisations = allOrgs.filter((org) => {
      const orgCountry = org.country.toLowerCase();
      const targetName = country.name.toLowerCase();
      return (
        orgCountry.includes("india") && country.country_id === "country_ind" ||
        orgCountry.includes("russia") && country.country_id === "country_rus" ||
        orgCountry.includes("ussr") && country.country_id === "country_rus" ||
        orgCountry.includes("israel") && country.country_id === "country_isr" ||
        (orgCountry.includes("united kingdom") || orgCountry.includes("uk")) &&
          country.country_id === "country_gbr" ||
        (orgCountry.includes("united states") || orgCountry === "usa") &&
          country.country_id === "country_usa" ||
        orgCountry.includes("france") && country.country_id === "country_fra" ||
        orgCountry.includes("china") && country.country_id === "country_chn" ||
        orgCountry === targetName
      );
    });

    return {
      country,
      coverageUniverse,
      verifiedSystems,
      researchGaps,
      relatedOrganisations,
    };
  }

  listResearchGaps(filters?: {
    countryId?: string;
    gapType?: string;
    category?: string;
    priority?: string;
  }): {
    coverageUniverse: CoverageUniverseRecord;
    gaps: ResearchGapRecord[];
    countryByDecade: CoverageHeatmapCell[];
    categoryByDecade: CoverageHeatmapCell[];
    datasetVersion: string;
  } {
    const rows = this.db
      .prepare(`
        SELECT * FROM research_gaps
        ORDER BY CASE priority_tier WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, gap_id ASC
      `)
      .all() as Array<Record<string, unknown>>;

    const allGaps = rows.map(
      (r): ResearchGapRecord => ({
        gap_id: String(r.gap_id),
        coverage_universe_id: String(r.coverage_universe_id),
        subject_type: String(r.subject_type) as ResearchGapRecord["subject_type"],
        subject_id: String(r.subject_id),
        country_id: r.country_id ? String(r.country_id) : null,
        category: r.category ? String(r.category) : null,
        decade_start: r.decade_start !== null && r.decade_start !== undefined ? Number(r.decade_start) : null,
        decade_end: r.decade_end !== null && r.decade_end !== undefined ? Number(r.decade_end) : null,
        domain: String(r.domain),
        gap_type: String(r.gap_type) as ResearchGapRecord["gap_type"],
        batch_status: String(r.batch_status),
        priority_tier: String(r.priority_tier) as ResearchGapRecord["priority_tier"],
        description: String(r.description),
        search_log_ids: JSON.parse(String(r.search_log_ids_json)) as string[],
        last_reviewed_at: String(r.last_reviewed_at),
        review_status: String(r.review_status) as ResearchGapRecord["review_status"],
      })
    );

    const filteredGaps = allGaps.filter((g) => {
      if (filters?.countryId && g.country_id !== filters.countryId) return false;
      if (filters?.gapType && g.gap_type !== filters.gapType) return false;
      if (filters?.category && g.category !== filters.category) return false;
      if (filters?.priority && g.priority_tier !== filters.priority) return false;
      return true;
    });

    const { countries } = this.listCountries({});
    const systems = this.listVerifiedSystems({});
    const events = this.listTimeline({});
    const heatmaps = buildCoverageHeatmaps({
      universe: this.coverageUniverse,
      countries,
      systems,
      events,
      candidates: this.candidates,
      gaps: allGaps,
    });

    return {
      coverageUniverse: this.coverageUniverse,
      gaps: filteredGaps,
      countryByDecade: heatmaps.countryByDecade,
      categoryByDecade: heatmaps.categoryByDecade,
      datasetVersion: this.datasetVersion,
    };
  }

  listDatasetReleases(): DatasetReleaseRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM dataset_releases ORDER BY release_id DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      release_id: String(r.release_id),
      version: String(r.version),
      schema_version: String(r.schema_version),
      created_at: String(r.created_at),
      data_cutoff: String(r.data_cutoff),
      summary: String(r.summary),
      record_counts: JSON.parse(String(r.record_counts_json)) as Record<string, number>,
      excluded_record_counts: JSON.parse(
        String(r.excluded_record_counts_json)
      ) as Record<string, number>,
      included_record_ids_sample: JSON.parse(
        String(r.included_record_ids_sample_json)
      ) as string[],
      licence_statement: String(r.licence_statement),
      third_party_rights_caveat: String(r.third_party_rights_caveat),
      citation_text: String(r.citation_text),
      changelog_url: String(r.changelog_url),
      approval_status: String(r.approval_status) as DatasetReleaseRecord["approval_status"],
    }));
  }

  getDatasetReleaseById(releaseId: string): DatasetReleaseRecord | null {
    return this.listDatasetReleases().find((r) => r.release_id === releaseId) ?? null;
  }

  createCorrection(input: {
    targetType: "system" | "claim" | "source" | "timeline_event";
    targetId: string;
    description: string;
    suggestedSourceUrl?: string;
    contactNote?: string;
  }): CorrectionSubmissionRecord {
    const id = `cor_${randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO correction_submissions (
          correction_id, target_type, target_id, description,
          suggested_source_url, contact_note, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
      `)
      .run(
        id,
        input.targetType,
        input.targetId,
        input.description,
        input.suggestedSourceUrl ? input.suggestedSourceUrl : null,
        input.contactNote ? input.contactNote : null,
        now
      );

    this.db
      .prepare(`
        INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at)
        VALUES (?, 'correction_queued', ?, ?, 'public_submission', ?)
      `)
      .run(`aud_${randomUUID().slice(0, 12)}`, input.targetType, input.targetId, now);

    return {
      correction_id: id,
      target_type: input.targetType,
      target_id: input.targetId,
      description: input.description,
      suggested_source_url: input.suggestedSourceUrl ? input.suggestedSourceUrl : null,
      contact_note: input.contactNote ? input.contactNote : null,
      status: "pending",
      created_at: now,
    };
  }

  getRepoRoot(): string {
    return this.repoRoot;
  }

  listCorrections(): CorrectionSubmissionRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM correction_submissions ORDER BY created_at DESC, correction_id DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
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

  decideCorrection(input: {
    correctionId: string;
    status: "approved_noted" | "rejected" | "pending";
    actor: string;
    reviewerNote: string;
  }): CorrectionSubmissionRecord | null {
    const existing = this.listCorrections().find((c) => c.correction_id === input.correctionId);
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE correction_submissions SET status = ? WHERE correction_id = ?")
      .run(input.status, input.correctionId);

    this.db
      .prepare(
        "INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .run(
        `aud_${randomUUID().slice(0, 12)}`,
        `correction_${input.status}:${input.reviewerNote.slice(0, 80)}`,
        "correction_submission",
        input.correctionId,
        input.actor,
        now
      );

    return {
      ...existing,
      status: input.status,
    };
  }

  reviewGlossaryTranslation(input: {
    termId: string;
    languageTag: string;
    status: GlossaryTranslationStatus;
    reviewedTerm?: string;
    reviewedDefinition?: string;
    actor: string;
  }): GlossaryTermRecord | null {
    const term = this.getGlossaryTerm(input.termId);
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

    this.db
      .prepare("UPDATE glossary SET translations_json = ? WHERE term_id = ?")
      .run(JSON.stringify(updatedTranslations), input.termId);

    this.db
      .prepare(
        "INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at) VALUES (?, ?, 'glossary', ?, ?, ?)"
      )
      .run(
        `aud_${randomUUID().slice(0, 12)}`,
        `glossary_translation_${input.status}_${input.languageTag}`,
        input.termId,
        input.actor,
        new Date().toISOString()
      );

    return this.getGlossaryTerm(input.termId);
  }

  recordQuarantinedUpload(input: {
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
  }): QuarantinedUploadRecord {
    const now = new Date().toISOString();
    this.db
      .prepare(`
        INSERT INTO quarantined_uploads (
          upload_id, original_filename, declared_mime, detected_kind, sha256,
          byte_size, page_count, extracted_text_preview, full_extracted_text,
          scan_status, safety_notes, uploaded_by, uploaded_at, reviewed_by, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
      `)
      .run(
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
        now
      );

    this.db
      .prepare(
        "INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at) VALUES (?, ?, 'quarantined_upload', ?, ?, ?)"
      )
      .run(
        `aud_${randomUUID().slice(0, 12)}`,
        `upload_${input.scanStatus}`,
        input.uploadId,
        input.uploadedBy,
        now
      );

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
      uploaded_at: now,
      reviewed_by: null,
      reviewed_at: null,
    };
  }

  listQuarantinedUploads(): QuarantinedUploadRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM quarantined_uploads ORDER BY uploaded_at DESC, upload_id DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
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

  promoteQuarantinedUpload(uploadId: string, actor: string): QuarantinedUploadRecord | null {
    const existing = this.listQuarantinedUploads().find((u) => u.upload_id === uploadId);
    if (!existing || existing.scan_status !== "quarantined_extracted") return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        "UPDATE quarantined_uploads SET scan_status = 'approved_promoted', reviewed_by = ?, reviewed_at = ? WHERE upload_id = ?"
      )
      .run(actor, now, uploadId);

    this.db
      .prepare(
        "INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at) VALUES (?, 'upload_approved_promoted', 'quarantined_upload', ?, ?, ?)"
      )
      .run(`aud_${randomUUID().slice(0, 12)}`, uploadId, actor, now);

    return {
      ...existing,
      scan_status: "approved_promoted",
      reviewed_by: actor,
      reviewed_at: now,
    };
  }

  createArchiveContribution(input: {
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
  }): ArchiveContributionRecord {
    if (!input.consentConfirmed) {
      throw new Error("Informed archival consent confirmation is required.");
    }
    const id = `ctr_${randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    this.db
      .prepare(`
        INSERT INTO archive_contributions (
          contribution_id, contributor_name, affiliation_note, contribution_type,
          system_id, narrative_summary, source_reference_url, rights_declaration,
          attribution_preference, consent_confirmed, consent_version, status,
          reviewer_note, reviewed_by, reviewed_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'quarantined_pending', NULL, NULL, NULL, ?)
      `)
      .run(
        id,
        input.contributorName,
        input.affiliationNote ? input.affiliationNote : null,
        input.contributionType,
        input.systemId ? input.systemId : null,
        input.narrativeSummary,
        input.sourceReferenceUrl ? input.sourceReferenceUrl : null,
        input.rightsDeclaration,
        input.attributionPreference,
        1,
        input.consentVersion,
        now
      );

    this.db
      .prepare(`
        INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at)
        VALUES (?, 'archive_contribution_quarantined', 'archive_contribution', ?, 'public_submission', ?)
      `)
      .run(`aud_${randomUUID().slice(0, 12)}`, id, now);

    return {
      contribution_id: id,
      contributor_name: input.contributorName,
      affiliation_note: input.affiliationNote ? input.affiliationNote : null,
      contribution_type: input.contributionType,
      system_id: input.systemId ? input.systemId : null,
      narrative_summary: input.narrativeSummary,
      source_reference_url: input.sourceReferenceUrl ? input.sourceReferenceUrl : null,
      rights_declaration: input.rightsDeclaration,
      attribution_preference: input.attributionPreference,
      consent_confirmed: true,
      consent_version: input.consentVersion,
      status: "quarantined_pending",
      reviewer_note: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: now,
    };
  }

  listArchiveContributions(): ArchiveContributionRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM archive_contributions ORDER BY created_at DESC, contribution_id DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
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
      consent_confirmed: Number(r.consent_confirmed) === 1,
      consent_version: String(r.consent_version),
      status: String(r.status) as ArchiveContributionStatus,
      reviewer_note: r.reviewer_note ? String(r.reviewer_note) : null,
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
      created_at: String(r.created_at),
    }));
  }

  decideArchiveContribution(input: {
    contributionId: string;
    status: ArchiveContributionStatus;
    actor: string;
    reviewerNote: string;
  }): ArchiveContributionRecord | null {
    const existing = this.listArchiveContributions().find(
      (c) => c.contribution_id === input.contributionId
    );
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(`
        UPDATE archive_contributions
        SET status = ?, reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
        WHERE contribution_id = ?
      `)
      .run(input.status, input.reviewerNote, input.actor, now, input.contributionId);

    this.db
      .prepare(`
        INSERT INTO audit_logs (audit_id, action, entity_type, entity_id, actor, created_at)
        VALUES (?, ?, 'archive_contribution', ?, ?, ?)
      `)
      .run(
        `aud_${randomUUID().slice(0, 12)}`,
        `contribution_${input.status}:${input.reviewerNote.slice(0, 80)}`,
        input.contributionId,
        input.actor,
        now
      );

    return {
      ...existing,
      status: input.status,
      reviewer_note: input.reviewerNote,
      reviewed_by: input.actor,
      reviewed_at: now,
    };
  }

  listAuditLogs(limit = 50): AuditLogEntry[] {
    const rows = this.db
      .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      audit_id: String(r.audit_id),
      action: String(r.action),
      entity_type: String(r.entity_type),
      entity_id: String(r.entity_id),
      actor: String(r.actor),
      created_at: String(r.created_at),
    }));
  }
}
