import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  assertApprovedClaimHasEvidence,
  validateMediaClaimAntiInflation,
} from "../../domain/invariants";
import type {
  AtomicClaimRecord,
  CandidateRegisterEntry,
  CorrectionSubmissionRecord,
  EvidenceRecord,
  GlossaryTermRecord,
  MediaAssetRecord,
  MediaAssetWithLinks,
  MediaClaimBacklink,
  MediaClaimLinkRecord,
  OrganisationRecord,
  SamSystemRecord,
  ServiceRecord,
  SourceRecord,
  SubsystemRecord,
  TimelineEventRecord,
  VariantRecord,
} from "../../domain/types";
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
  createCorrection(input: {
    targetType: "system" | "claim" | "source" | "timeline_event";
    targetId: string;
    description: string;
    suggestedSourceUrl?: string;
    contactNote?: string;
  }): CorrectionSubmissionRecord;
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

function resolveRepoRoot(): string {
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

  constructor(options?: { dbPath?: string; repoRoot?: string }) {
    this.repoRoot = options?.repoRoot ?? resolveRepoRoot();
    const dbPath = resolveWritableDbPath(this.repoRoot, options?.dbPath);

    this.db = new DatabaseSync(dbPath);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.candidates = loadCandidateRegisterEntries(this.repoRoot);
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
        lead_services_json TEXT NOT NULL,
        summary TEXT NOT NULL,
        known_highlights_json TEXT NOT NULL DEFAULT '[]',
        evidence_gaps_json TEXT NOT NULL DEFAULT '[]',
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
        claim_ids_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS organisations (
        org_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        org_type TEXT NOT NULL,
        country TEXT NOT NULL,
        roles_json TEXT NOT NULL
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
        definition TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS media_assets (
        media_id TEXT PRIMARY KEY,
        system_id TEXT NOT NULL REFERENCES systems(system_id),
        variant_id TEXT REFERENCES variants(variant_id),
        media_type TEXT NOT NULL,
        evidence_role TEXT NOT NULL,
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
      CREATE TABLE IF NOT EXISTS audit_logs (
        audit_id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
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

    // Idempotent column upgrades for pre-existing local SQLite caches
    const sysCols = (
      this.db.prepare("PRAGMA table_info(systems)").all() as Array<Record<string, unknown>>
    ).map((c) => String(c.name));
    if (!sysCols.includes("known_highlights_json")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN known_highlights_json TEXT NOT NULL DEFAULT '[]';");
    }
    if (!sysCols.includes("evidence_gaps_json")) {
      this.db.exec("ALTER TABLE systems ADD COLUMN evidence_gaps_json TEXT NOT NULL DEFAULT '[]';");
    }

    // Refresh approved seed tables cleanly in a transaction while preserving user correction_submissions
    this.db.exec("BEGIN;");
    try {
      this.db.exec(`
        DELETE FROM claims_fts;
        DELETE FROM media_claim_links;
        DELETE FROM media_assets;
        DELETE FROM evidence;
        DELETE FROM claims;
        DELETE FROM timeline_events;
        DELETE FROM subsystems;
        DELETE FROM variants;
        DELETE FROM systems;
        DELETE FROM sources;
        DELETE FROM services;
        DELETE FROM organisations;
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
          secondary_taxonomy, programme_status, verification_status,
          lead_services_json, summary, known_highlights_json, evidence_gaps_json,
          last_reviewed_at, reviewer
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
          JSON.stringify(sys.lead_services),
          sys.summary,
          JSON.stringify(sys.known_highlights ?? []),
          JSON.stringify(sys.evidence_gaps ?? []),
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
          event_date, date_precision, title, summary, evidence_status, claim_ids_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
          JSON.stringify(e.claim_ids)
        );
      }

      const insOrg = this.db.prepare(
        "INSERT INTO organisations (org_id, name, org_type, country, roles_json) VALUES (?, ?, ?, ?, ?)"
      );
      for (const o of orgsData.organisations) {
        insOrg.run(o.org_id, o.name, o.org_type, o.country, JSON.stringify(o.roles));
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

      const insGlossary = this.db.prepare(
        "INSERT INTO glossary (term_id, term, definition) VALUES (?, ?, ?)"
      );
      for (const g of glossaryData.terms) {
        insGlossary.run(g.term_id, g.term, g.definition);
      }

      const insMedia = this.db.prepare(`
        INSERT INTO media_assets (
          media_id, system_id, variant_id, media_type, evidence_role, title, publisher,
          canonical_url, embed_url, thumbnail_url, publication_date, event_date,
          video_duration_seconds, start_seconds, end_seconds, caption, what_it_shows,
          what_it_does_not_prove, rights_status, attribution, source_id,
          availability_status, review_status, last_checked_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
          m.last_checked_at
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

      this.db
        .prepare("INSERT OR REPLACE INTO schema_versions (version, applied_at) VALUES (?, ?)")
        .run("1.1.0", new Date().toISOString());

      this.db.exec("COMMIT;");
    } catch (err) {
      this.db.exec("ROLLBACK;");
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
      .prepare("SELECT term_id, term, definition FROM glossary ORDER BY term ASC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      term_id: String(r.term_id),
      term: String(r.term),
      definition: String(r.definition),
    }));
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
      lead_services: JSON.parse(String(row.lead_services_json)) as string[],
      summary: String(row.summary),
      known_highlights: row.known_highlights_json
        ? (JSON.parse(String(row.known_highlights_json)) as string[])
        : [],
      evidence_gaps: row.evidence_gaps_json
        ? (JSON.parse(String(row.evidence_gaps_json)) as string[])
        : [],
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
  }): SamSystemRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM systems WHERE verification_status = 'verified_published' ORDER BY name ASC")
      .all() as Array<Record<string, unknown>>;

    const variants = this.listAllVariants();
    const qLower = (filters.q ?? "").trim().toLowerCase();

    return rows
      .map((r) => this.mapSystemRow(r))
      .filter((sys) => {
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
        name: String(o.name),
        org_type: String(o.org_type),
        country: String(o.country),
        roles: (JSON.parse(String(o.roles_json)) as OrganisationRecord["roles"]).filter(
          (role) => role.system_id === system.system_id
        ),
      }))
      .filter((o) => o.roles.length > 0);

    const subsystems = this.listSubsystems(system.system_id);
    const services = this.listServices();
    const glossary = this.listGlossary();
    const media = this.listMedia({ systemId: system.system_id });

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
        title: String(r.title),
        publisher: String(r.publisher),
        canonical_url: String(r.canonical_url),
        embed_url: r.embed_url ? String(r.embed_url) : null,
        thumbnail_url: r.thumbnail_url ? String(r.thumbnail_url) : null,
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
        rights_status: String(r.rights_status),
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
    return rows.map((r) => ({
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
    }));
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
      "akash", "tell", "explain", "into", "were", "some", "while", "others",
      "say", "why", "the", "and", "for", "are", "was", "how", "known", "exact",
      "unit", "regarding", "did", "can", "you", "there", "between", "baseline",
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
           ORDER BY rank_score ASC LIMIT 16`
        : `SELECT c.*, bm25(claims_fts) AS rank_score
           FROM claims_fts f
           JOIN claims c ON c.claim_id = f.claim_id
           WHERE claims_fts MATCH ? AND c.review_status = 'approved'
           ORDER BY rank_score ASC LIMIT 16`;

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
        const text = [
          sysLookup.get(claim.subject_id) ?? "",
          claim.predicate.replace(/_/g, " "),
          claim.category,
          claim.object_value,
          claim.variant_id ?? "",
          claim.service_id ?? "",
          claim.event_date ?? "",
          ...claim.evidence.map((e) => `${e.locator} ${e.excerpt} ${e.source_title ?? ""}`),
        ].join(" ");

        let matched = 0;
        for (const { tok, re } of tokenRegexes) {
          if (re.test(text)) {
            matched += 1;
            matchedAcrossTop.add(tok);
          }
        }
        if (matched === 0) return { claim, score: 0 };

        const minTier = Math.min(...claim.evidence.map((e) => e.tier ?? 6));
        const tierBoost = minTier === 1 ? 0.5 : 0;
        return { claim, score: matched * 2 + tierBoost };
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
}
