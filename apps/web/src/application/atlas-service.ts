import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  auditTimelineAnomalies,
  buildReleaseChangelogDiffs,
  sanitizePublicContributionSummary,
  sanitizePublicCorrectionLog,
} from "../domain/research-lab";
import type {
  ArchiveContributionRecord,
  ArchiveContributionStatus,
  ArchiveContributionType,
  AtlasScope,
  CandidateRegisterEntry,
  CompareSystemEntry,
  CompareWorkspacePayload,
  CorrectionSubmissionRecord,
  DatasetFileEntry,
  DatasetReleaseRecord,
  GlossaryTermRecord,
  LinkHealthSummary,
  LaunchRecordingView,
  MissileTypeView,
  MlLabReportRecord,
  ResearchLabPayload,
  SamSystemRecord,
  SourceRecord,
  TimelineEventRecord,
  VariantRecord,
  MediaAssetWithLinks,
} from "../domain/types";
import { selectHeroStill } from "../domain/media-presentation";
import { humanisePredicate, searchDocs, type SearchDoc, type SearchKind, type SearchResult } from "../domain/atlas-search";
import {
  SqliteAtlasRepository,
  resolveRepoRoot,
  type AtlasRepository,
  type SystemDetailPayload,
} from "../infrastructure/sqlite/atlas-repository";
import { loadMissileCatalogue } from "../infrastructure/seed/missile-catalogue";
import { loadLaunchRecordings } from "../infrastructure/seed/launch-audio-catalogue";
import { loadServiceFinishes } from "../infrastructure/seed/service-finish-catalogue";
import { loadLaunchers } from "../infrastructure/seed/launcher-catalogue";
import type { LauncherView } from "../domain/launcher-spec";
import { loadPlatforms } from "../infrastructure/seed/platform-catalogue";
import type { PlatformRecord } from "../domain/platform-archetype";
import type { ServiceFinishView } from "../domain/service-finish";
import { loadReleaseManifests } from "../infrastructure/seed/release-manifests";
import { resolveFrozenFiles, type ReleaseManifest } from "../domain/release-manifest";

/** A dossier plus the system's documented missile types and launch recordings (data/seed). */
export type SystemDossierPayload = SystemDetailPayload & { missiles: MissileTypeView[]; recordings: LaunchRecordingView[]; finishes: ServiceFinishView[]; launcher: LauncherView | null; platform: PlatformRecord | null };

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => csvCell(row[h])).join(","));
  }
  return lines.join("\n") + "\n";
}

function toJsonl(rows: unknown[]): string {
  if (rows.length === 0) return "";
  return rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
}

function sha256Hex(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

/** Datasets exported with SHA-256 digests in every release manifest (json, csv and jsonl each). */
const EXPORT_DATASETS = [
  "systems",
  "claims",
  "sources",
  "timeline",
  "media",
  "lineage",
  "industry",
  "conflicts",
  "coverage",
  "countries",
  "research_gaps",
  "glossary",
] as const;

export class AtlasService {
  private liveExportCache: { key: string; files: DatasetFileEntry[] } | null = null;
  private manifestCache: Map<string, ReleaseManifest> | null = null;

  constructor(private readonly repo: AtlasRepository) { }

  listSystemsCatalog(filters: {
    q?: string;
    service?: string;
    status?: string;
    category?: string;
    scope?: "all" | AtlasScope;
    page: number;
    pageSize: number;
  }): {
    systems: SamSystemRecord[];
    variants: VariantRecord[];
    candidates: CandidateRegisterEntry[];
    pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
    datasetVersion: string;
  } {
    const all = this.repo.listVerifiedSystems(filters);
    const totalItems = all.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    const offset = (filters.page - 1) * filters.pageSize;

    return {
      systems: all.slice(offset, offset + filters.pageSize),
      variants: this.repo.listAllVariants(),
      candidates: this.repo.listCandidates(),
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        totalItems,
        totalPages,
      },
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  getSystemDossier(slug: string): SystemDossierPayload | null {
    const detail = this.repo.getSystemDetailBySlug(slug);
    if (!detail) return null;
    return {
      ...detail,
      missiles: this.listMissileTypes(detail.system.system_id),
      recordings: this.listLaunchRecordings(detail.system.system_id),
      finishes: this.listServiceFinishes(detail.system.system_id),
      launcher: this.getLauncher(detail.system.system_id),
      platform: this.getPlatform(detail.system.system_id),
    };
  }

  /** P2-3: the generic platform archetype of a system without a land-launcher record (data/seed/platforms.json). */
  getPlatform(systemId: string): PlatformRecord | null {
    let root: string;
    try {
      root = resolveRepoRoot();
    } catch {
      return null;
    }
    return loadPlatforms(root).get(systemId) ?? null;
  }

  /** Realism slice S3: the system's land-launcher chassis (data/seed/launchers.json), if recorded. */
  getLauncher(systemId: string): LauncherView | null {
    let root: string;
    try {
      root = resolveRepoRoot();
    } catch {
      return null;
    }
    return loadLaunchers(root).get(systemId) ?? null;
  }

  /** Slice S1: service finishes of a system read from cited photographs (data/seed/service_finishes.json). */
  listServiceFinishes(systemId: string): ServiceFinishView[] {
    let root: string;
    try {
      root = resolveRepoRoot();
    } catch {
      return [];
    }
    return loadServiceFinishes(root).get(systemId) ?? [];
  }

  /** Launch clips of a system with their measured audio verdict (data/seed/launch_audio.json). */
  listLaunchRecordings(systemId: string): LaunchRecordingView[] {
    let root: string;
    try {
      root = resolveRepoRoot();
    } catch {
      return [];
    }
    return loadLaunchRecordings(root).get(systemId) ?? [];
  }

  /** Documented missile types of a system, with each fact's source resolved for display. */
  listMissileTypes(systemId: string): MissileTypeView[] {
    let root: string;
    try {
      root = resolveRepoRoot();
    } catch {
      return [];
    }
    return loadMissileCatalogue(root).get(systemId) ?? [];
  }

  listCandidates(): CandidateRegisterEntry[] {
    return this.repo.listCandidates();
  }

  /**
   * Canonical coverage denominators for public UI copy. India families are counted from the
   * candidate register (`sys_*` entries), excluding isolated global comparators and context
   * entries such as `ctx_iadws`. Never hardcode these figures in components.
   */
  getCoverageSummary(): {
    indiaVerified: number;
    indiaInventoried: number;
    comparators: number;
    approvedClaims: number;
    sources: number;
    timelineEvents: number;
    mediaAssets: number;
  } {
    const systems = this.repo.listVerifiedSystems({ scope: "all" });
    const comparatorIds = new Set(
      systems.filter((s) => s.atlas_scope === "global_comparator").map((s) => s.system_id)
    );
    const indiaVerified = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus").length;
    const indiaInventoried = this.repo
      .listCandidates()
      .filter((c) => c.candidateId.startsWith("sys_") && !comparatorIds.has(c.candidateId)).length;
    return {
      indiaVerified,
      indiaInventoried,
      comparators: comparatorIds.size,
      approvedClaims: this.repo.listAllApprovedClaims().length,
      sources: this.repo.listSources({}).length,
      timelineEvents: this.repo.listTimeline({}).length,
      mediaAssets: this.repo.listMedia({}).length,
    };
  }

  getDatasetVersion(): string {
    return this.repo.getDatasetVersion();
  }

  listGlossary(filters?: { q?: string; lang?: string; systemId?: string }) {
    return filterGlossaryTerms(this.repo.listGlossary(), filters);
  }

  getGlossaryTerm(termId: string) {
    return this.repo.getGlossaryTerm(termId);
  }

  listMuseumTrails(filters?: { theme?: string }) {
    return this.repo.listMuseumTrails(filters);
  }

  getMuseumTrail(slugOrId: string) {
    return this.repo.getMuseumTrailBySlugOrId(slugOrId);
  }

  listCorrections() {
    return this.repo.listCorrections();
  }

  decideCorrection(input: {
    correctionId: string;
    status: "approved_noted" | "rejected" | "pending";
    actor: string;
    reviewerNote: string;
  }) {
    return this.repo.decideCorrection(input);
  }

  reviewGlossaryTranslation(input: {
    termId: string;
    languageTag: string;
    status: "machine_draft" | "human_reviewed" | "approved" | "rejected";
    reviewedTerm?: string;
    reviewedDefinition?: string;
    actor: string;
  }) {
    return this.repo.reviewGlossaryTranslation(input);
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
    scanStatus: "quarantined_extracted" | "rejected_unsafe" | "approved_promoted";
    safetyNotes: string;
    uploadedBy: string;
  }) {
    return this.repo.recordQuarantinedUpload(input);
  }

  listQuarantinedUploads() {
    return this.repo.listQuarantinedUploads();
  }

  promoteQuarantinedUpload(uploadId: string, actor: string) {
    return this.repo.promoteQuarantinedUpload(uploadId, actor);
  }

  listAuditLogs(limit?: number) {
    return this.repo.listAuditLogs(limit);
  }

  listTimeline(filters: {
    systemId?: string;
    serviceId?: string;
    eventType?: string;
  }): { events: TimelineEventRecord[]; datasetVersion: string } {
    return {
      events: this.repo.listTimeline(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  listSources(filters: { tier?: number | ""; q?: string }): {
    sources: SourceRecord[];
    datasetVersion: string;
  } {
    return {
      sources: this.repo.listSources(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  getSourceDetail(sourceId: string) {
    return this.repo.getSourceDetail(sourceId);
  }

  listAllApprovedClaims() {
    return this.repo.listAllApprovedClaims();
  }

  /**
   * Slice F9: every searchable record as a search document. Approved records only; the same
   * visibility rules as the pages they link to.
   */
  listSearchDocuments(): SearchDoc[] {
    const verified = this.repo.listVerifiedSystems({});
    const allVariants = this.repo.listAllVariants();
    const systems = new Map(verified.map((sys) => [sys.system_id, sys]));
    const docs: SearchDoc[] = [];
    const systemName = (id: string) => systems.get(id)?.name ?? "";
    const systemHref = (id: string, anchor: string) => {
      const sys = systems.get(id);
      return sys ? `/systems/${sys.slug}${anchor}` : "/catalogue";
    };

    for (const sys of verified) {
      const variants = allVariants.filter((v) => v.system_id === sys.system_id);
      docs.push({
        kind: "system",
        id: sys.system_id,
        title: sys.name,
        context: [sys.atlas_scope === "global_comparator" ? "Global comparator" : "India", sys.country_of_origin]
          .filter(Boolean)
          .join(" · "),
        body: [sys.summary, sys.aliases.join(" "), variants.map((v) => v.name).join(" ")].join(" "),
        href: `/systems/${sys.slug}`,
      });
    }

    let root: string | null = null;
    try {
      root = resolveRepoRoot();
    } catch {
      root = null;
    }
    if (root) {
      for (const missiles of loadMissileCatalogue(root).values()) {
        for (const m of missiles) {
          if (!systems.has(m.system_id)) continue;
          docs.push({
            kind: "missile",
            id: m.missile_id,
            title: m.name,
            context: [systemName(m.system_id), m.designation].filter(Boolean).join(" · "),
            body: [m.summary, m.facts.map((f) => `${f.key.replace(/_/g, " ")} ${f.value_text ?? f.value ?? ""} ${f.unit ?? ""}`).join(" ")].join(" "),
            href: systemHref(m.system_id, "#missile-types-heading"),
          });
        }
      }
    }

    for (const c of this.repo.listAllApprovedClaims()) {
      if (!systems.has(c.subject_id)) continue;
      docs.push({
        kind: "claim",
        id: c.claim_id,
        title: `${humanisePredicate(c.predicate)}: ${c.object_value}`,
        context: [systemName(c.subject_id), c.category].filter(Boolean).join(" · "),
        body: c.confidence_rationale,
        href: systemHref(c.subject_id, "#claims-heading"),
        date: c.event_date,
      });
    }

    for (const src of this.repo.listSources({})) {
      docs.push({
        kind: "source",
        id: src.source_id,
        title: src.title,
        context: [src.publisher, `Tier ${src.tier}`].join(" · "),
        body: [src.notes, src.source_type].join(" "),
        href: `/sources/${src.source_id}`,
        date: src.publication_date,
      });
    }

    for (const m of this.repo.listMedia()) {
      if (m.review_status !== "approved" || !systems.has(m.system_id)) continue;
      docs.push({
        kind: "media",
        id: m.media_id,
        title: m.title,
        context: [systemName(m.system_id), m.media_type === "video" ? "Video" : "Photo", m.publisher].join(" · "),
        body: [m.caption, m.what_it_shows].join(" "),
        href: systemHref(m.system_id, `#media-${m.media_id}`),
        date: m.event_date ?? m.publication_date,
      });
    }

    for (const ev of this.repo.listTimeline({})) {
      if (!systems.has(ev.system_id)) continue;
      docs.push({
        kind: "timeline",
        id: ev.event_id,
        title: ev.title,
        context: systemName(ev.system_id),
        body: ev.summary,
        href: `/timeline#${ev.event_id}`,
        date: ev.event_date,
      });
    }

    for (const g of this.repo.listGlossary()) {
      docs.push({
        kind: "glossary",
        id: g.term_id,
        title: g.canonical_term,
        context: [g.acronym, g.aliases.join(", ")].filter(Boolean).join(" · "),
        body: [g.definition, g.term, g.transliterations.join(" "), g.source_language_term ?? ""].join(" "),
        href: `/glossary/${g.term_id}`,
      });
    }
    return docs;
  }

  /** Slice F9: site-wide search. */
  searchAtlas(query: string, kind: SearchKind | null = null, perKind = 8): SearchResult {
    return searchDocs(this.listSearchDocuments(), query, { kind, perKind });
  }

  /**
   * Slice F9 (BAA-UX-006): each system's lead photograph (the dossier hero rule) and how many
   * approved photos and clips it has, for image-led catalogue rows.
   */
  listSystemStills(): Map<string, { still: MediaAssetWithLinks | null; photos: number; videos: number }> {
    const bySystem = new Map<string, MediaAssetWithLinks[]>();
    for (const m of this.repo.listMedia()) {
      const list = bySystem.get(m.system_id) ?? [];
      list.push(m);
      bySystem.set(m.system_id, list);
    }
    const out = new Map<string, { still: MediaAssetWithLinks | null; photos: number; videos: number }>();
    for (const [systemId, media] of bySystem) {
      const approved = media.filter((m) => m.review_status === "approved");
      out.set(systemId, {
        still: selectHeroStill(approved),
        photos: approved.filter((m) => m.media_type !== "video").length,
        videos: approved.filter((m) => m.media_type === "video").length,
      });
    }
    return out;
  }

  listMedia(filters?: { systemId?: string; mediaType?: string; evidenceRole?: string }) {
    return {
      media: this.repo.listMedia(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  listLineage(filters?: {
    entityId?: string;
    relationType?: string;
    includeDisputed?: boolean;
  }) {
    return {
      edges: this.repo.listLineage(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  listIndustry(filters?: {
    orgType?: string;
    status?: string;
    systemId?: string;
    q?: string;
  }) {
    const graph = this.repo.listIndustryGraph(filters);
    return {
      ...graph,
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  getOrganisationDetail(slug: string) {
    return this.repo.getOrganisationBySlug(slug);
  }

  listProcurement(filters?: {
    systemId?: string;
    swimlane?: string;
    milestoneStatus?: string;
    q?: string;
  }) {
    return {
      milestones: this.repo.listProcurementMilestones(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  listConflicts(filters?: {
    subjectId?: string;
    conflictType?: string;
    status?: string;
    q?: string;
  }) {
    return {
      conflicts: this.repo.listConflicts(filters),
      datasetVersion: this.repo.getDatasetVersion(),
    };
  }

  getConflictDetail(conflictId: string) {
    return this.repo.getConflictDetail(conflictId);
  }

  listEvidenceCoverage(filters?: { systemId?: string; band?: string }) {
    return this.repo.listEvidenceCoverage(filters);
  }

  listThreeDAssets(systemId?: string) {
    return this.repo.listThreeDAssets(systemId);
  }

  listCountries(filters?: { role?: string; q?: string }) {
    return this.repo.listCountries(filters);
  }

  getCountryDetail(slug: string) {
    return this.repo.getCountryBySlug(slug);
  }

  listResearchGaps(filters?: {
    countryId?: string;
    gapType?: string;
    category?: string;
    priority?: string;
  }) {
    return this.repo.listResearchGaps(filters);
  }

  /**
   * Live SHA-256 digests of every export file, built from the current seed. Used to freeze a release
   * at publication and, afterwards, only to report drift from the frozen digests.
   */
  listLiveExportFiles(): DatasetFileEntry[] {
    const version = this.repo.getDatasetVersion();
    const sources = this.repo.listSources({});
    const claims = this.repo.listAllApprovedClaims();
    const timeline = this.repo.listTimeline({});
    const media = this.repo.listMedia({});
    const glossary = this.repo.listGlossary();
    const cacheKey = [
      version,
      this.repo.listVerifiedSystems({}).length,
      claims.length,
      sources.length,
      timeline.length,
      media.length,
      this.repo.listLineage({ includeDisputed: false }).length,
      this.repo.listIndustryGraph({}).relationships.length,
      this.repo.listConflicts({}).length,
      glossary.length,
      glossary.map((g) => g.translations.map((t) => t.status).join(",")).join("|"),
    ].join("::");
    if (this.liveExportCache?.key === cacheKey) {
      return this.liveExportCache.files;
    }

    const files: DatasetFileEntry[] = [];
    for (const ds of EXPORT_DATASETS) {
      const cfg = this.buildExportConfig(ds);
      for (const fmt of ["json", "csv", "jsonl"] as const) {
        const exp = this.formatExportFromConfig(ds, cfg, fmt, version);
        files.push({
          dataset: ds,
          format: fmt,
          record_count: exp.recordCount,
          sha256: sha256Hex(exp.body),
          download_path: `/api/v1/exports/${ds}?format=${fmt}`,
        });
      }
    }
    this.liveExportCache = { key: cacheKey, files };
    return files;
  }

  /** SHA-256 of the dataset version string the exports are built from. */
  datasetVersionDigest(): string {
    return sha256Hex(this.repo.getDatasetVersion());
  }

  /**
   * Releases with their export checksums. Slice F9 (B-08): a release published with a frozen
   * manifest always shows the digests stored at publication; the current exports are compared
   * against them, never substituted. Releases published before F9 have no stored digests.
   */
  listDatasetReleases(): DatasetReleaseRecord[] {
    const raw = this.repo.listDatasetReleases();
    const currentId = raw[0]?.release_id;
    let manifests = new Map<string, ReleaseManifest>();
    try {
      manifests = (this.manifestCache ??= loadReleaseManifests(resolveRepoRoot()));
    } catch {
      // No checkout on disk: fall back to provisional live digests for the current release.
    }
    let live: DatasetFileEntry[] | null = null;
    const liveFiles = () => (live ??= this.listLiveExportFiles());

    return raw.map((rel) => {
      const manifest = manifests.get(rel.release_id);
      if (manifest) {
        const files = resolveFrozenFiles(manifest, liveFiles());
        return {
          ...rel,
          freeze_status: "frozen" as const,
          frozen_at: manifest.frozen_at,
          checksums: {
            ...Object.fromEntries(files.map((f) => [`${f.dataset}.${f.format}`, f.sha256])),
            manifest_dataset_version: manifest.dataset_version_sha256,
          },
          files,
        };
      }
      if (rel.release_id !== currentId) {
        return { ...rel, freeze_status: "not_recorded" as const };
      }
      const files = liveFiles();
      return {
        ...rel,
        freeze_status: "provisional" as const,
        checksums: {
          ...Object.fromEntries(files.map((f) => [`${f.dataset}.${f.format}`, f.sha256])),
          manifest_dataset_version: this.datasetVersionDigest(),
        },
        files,
      };
    });
  }

  getDatasetReleaseDetail(releaseId: string): DatasetReleaseRecord | null {
    return this.listDatasetReleases().find((r) => r.release_id === releaseId) ?? null;
  }

  submitCorrection(input: {
    targetType: "system" | "claim" | "source" | "timeline_event";
    targetId: string;
    description: string;
    suggestedSourceUrl?: string;
    contactNote?: string;
  }) {
    return this.repo.createCorrection(input);
  }

  private buildExportConfig(
    dataset:
      | "systems"
      | "claims"
      | "sources"
      | "timeline"
      | "media"
      | "lineage"
      | "industry"
      | "conflicts"
      | "coverage"
      | "countries"
      | "research_gaps"
      | "glossary"
  ): {
    filePrefix: string;
    headers: string[];
    rows: unknown[];
    extraJson?: Record<string, unknown>;
  } {
    const configMap: Record<
      typeof dataset,
      {
        filePrefix: string;
        headers: string[];
        rows: unknown[];
        extraJson?: Record<string, unknown>;
      }
    > = {
      systems: {
        filePrefix: "systems",
        headers: [
          "system_id",
          "slug",
          "name",
          "taxonomy_category",
          "programme_status",
          "verification_status",
          "last_reviewed_at",
        ],
        rows: this.repo.listVerifiedSystems({}),
      },
      claims: {
        filePrefix: "claims",
        headers: [
          "claim_id",
          "subject_id",
          "variant_id",
          "service_id",
          "category",
          "predicate",
          "object_value",
          "event_date",
          "date_precision",
          "evidence_status",
          "review_status",
        ],
        rows: this.repo.listAllApprovedClaims(),
      },
      sources: {
        filePrefix: "sources",
        headers: [
          "source_id",
          "tier",
          "source_type",
          "title",
          "publisher",
          "publication_date",
          "accessed_date",
          "canonical_url",
        ],
        rows: this.repo.listSources({}),
      },
      timeline: {
        filePrefix: "timeline",
        headers: [
          "event_id",
          "system_id",
          "variant_id",
          "service_id",
          "event_type",
          "event_date",
          "date_precision",
          "title",
          "evidence_status",
        ],
        rows: this.repo.listTimeline({}),
      },
      media: {
        filePrefix: "media",
        headers: [
          "media_id",
          "system_id",
          "variant_id",
          "media_type",
          "evidence_role",
          "title",
          "publisher",
          "publication_date",
          "event_date",
          "canonical_url",
          "rights_status",
          "source_id",
          "availability_status",
        ],
        rows: this.repo.listMedia({}),
      },
      lineage: {
        filePrefix: "lineage",
        headers: [
          "relationship_id",
          "from_entity_id",
          "to_entity_id",
          "from_label",
          "to_label",
          "relation_type",
          "valid_from",
          "valid_to",
          "evidence_status",
          "confidence_label",
          "review_status",
        ],
        rows: this.repo.listLineage({ includeDisputed: false }),
      },
      industry: {
        filePrefix: "industry",
        headers: [
          "relationship_id",
          "from_organisation_id",
          "to_organisation_id",
          "relationship_type",
          "from_role",
          "to_role",
          "system_id",
          "agreement_type",
          "start_date",
          "end_date",
          "status",
          "review_status",
        ],
        rows: this.repo.listIndustryGraph({}).relationships,
      },
      conflicts: {
        filePrefix: "conflicts",
        headers: [
          "conflict_id",
          "subject_id",
          "topic",
          "conflict_type",
          "status",
          "nature_of_difference",
          "reviewed_at",
          "reviewer_id",
        ],
        rows: this.repo.listConflicts({}),
      },
      coverage: (() => {
        const cov = this.repo.listEvidenceCoverage({});
        return {
          filePrefix: "evidence-coverage",
          headers: [
            "snapshot_id",
            "subject_id",
            "rubric_version",
            "completeness_band",
            "numeric_ratio",
            "applicable_denominator_weight",
            "explanation",
            "generated_at",
          ],
          rows: cov.snapshots,
          extraJson: { rubric: cov.rubric },
        };
      })(),
      countries: (() => {
        const c = this.repo.listCountries({});
        return {
          filePrefix: "countries",
          headers: [
            "country_id",
            "iso_alpha3",
            "name",
            "slug",
            "region_band",
            "atlas_role",
            "in_coverage_universe",
            "last_reviewed_at",
          ],
          rows: c.countries,
          extraJson: { coverage_universe: c.coverageUniverse },
        };
      })(),
      research_gaps: (() => {
        const g = this.repo.listResearchGaps({});
        return {
          filePrefix: "research-gaps",
          headers: [
            "gap_id",
            "coverage_universe_id",
            "subject_type",
            "subject_id",
            "country_id",
            "category",
            "decade_start",
            "decade_end",
            "gap_type",
            "priority_tier",
            "batch_status",
            "last_reviewed_at",
          ],
          rows: g.gaps,
          extraJson: { coverage_universe: g.coverageUniverse },
        };
      })(),
      glossary: (() => {
        // Section 23.9 public compliance: never surface machine_draft or rejected translations in public exports
        const sanitized = this.repo.listGlossary().map((g) => ({
          ...g,
          approved_translations: g.translations
            .filter((tr) => tr.status === "approved" || tr.status === "human_reviewed")
            .map((tr) => `${tr.language_tag}: ${tr.term}`)
            .join("; "),
          translations: g.translations.filter(
            (tr) => tr.status === "approved" || tr.status === "human_reviewed"
          ),
        }));
        return {
          filePrefix: "glossary",
          headers: [
            "term_id",
            "canonical_term",
            "acronym",
            "language_tag",
            "approved_translations",
            "definition",
          ],
          rows: sanitized,
        };
      })(),
    };

    return configMap[dataset];
  }

  private formatExportFromConfig(
    dataset: string,
    cfg: {
      filePrefix: string;
      headers: string[];
      rows: unknown[];
      extraJson?: Record<string, unknown>;
    },
    format: "json" | "csv" | "jsonl",
    version: string
  ): { contentType: string; filename: string; body: string; recordCount: number } {
    const licenseNote =
      "CC BY 4.0 compilation; underlying primary/secondary rights remain with original publishers.";
    const recordCount = cfg.rows.length;

    if (format === "csv") {
      return {
        contentType: "text/csv; charset=utf-8",
        filename: `bharat-sam-${cfg.filePrefix}-${version}.csv`,
        body: toCsv(cfg.headers, cfg.rows as Array<Record<string, unknown>>),
        recordCount,
      };
    }

    if (format === "jsonl") {
      return {
        contentType: "application/x-ndjson; charset=utf-8",
        filename: `bharat-sam-${cfg.filePrefix}-${version}.jsonl`,
        body: toJsonl(cfg.rows),
        recordCount,
      };
    }

    return {
      contentType: "application/json; charset=utf-8",
      filename: `bharat-sam-${cfg.filePrefix}-${version}.json`,
      body: JSON.stringify(
        {
          dataset,
          datasetVersion: version,
          license: licenseNote,
          recordCount,
          ...(cfg.extraJson ?? {}),
          records: cfg.rows,
        },
        null,
        2
      ),
      recordCount,
    };
  }

  exportDataset(
    dataset:
      | "systems"
      | "claims"
      | "sources"
      | "timeline"
      | "media"
      | "lineage"
      | "industry"
      | "conflicts"
      | "coverage"
      | "countries"
      | "research_gaps"
      | "glossary",
    format: "json" | "csv" | "jsonl"
  ): { contentType: string; filename: string; body: string; recordCount: number } {
    const version = this.repo.getDatasetVersion();
    const cfg = this.buildExportConfig(dataset);
    return this.formatExportFromConfig(dataset, cfg, format, version);
  }

  private resolveRepoRoot(explicitRoot?: string): string {
    if (explicitRoot) return explicitRoot;
    if (process.env.ATLAS_REPO_ROOT?.trim()) return process.env.ATLAS_REPO_ROOT.trim();
    const cwd = process.cwd();
    return fs.existsSync(path.join(cwd, "data", "seed")) ? cwd : path.resolve(cwd, "..", "..");
  }

  getResearchLabPayload(explicitRoot?: string): ResearchLabPayload {
    const root = this.resolveRepoRoot(explicitRoot);
    let mlLabReport: MlLabReportRecord | null = null;
    try {
      const mlPath = path.join(root, "data", "seed", "ml_lab_report.json");
      if (fs.existsSync(mlPath)) {
        mlLabReport = JSON.parse(fs.readFileSync(mlPath, "utf8")) as MlLabReportRecord;
      }
    } catch {
      mlLabReport = null;
    }

    let linkHealth: LinkHealthSummary | null = null;
    try {
      const lhPath = path.join(root, "docs", "audits", "LINK_HEALTH_REPORT.json");
      if (fs.existsSync(lhPath)) {
        linkHealth = JSON.parse(fs.readFileSync(lhPath, "utf8")) as LinkHealthSummary;
      }
    } catch {
      linkHealth = null;
    }

    const events = this.repo.listTimeline({});
    const systems = this.repo.listVerifiedSystems({});
    const conflicts = this.repo.listConflicts({});
    const releases = this.repo.listDatasetReleases();
    const corrections = this.repo.listCorrections();
    const sanitized = sanitizePublicCorrectionLog(corrections);
    const contributionSummary = sanitizePublicContributionSummary(
      this.repo.listArchiveContributions()
    );

    return {
      datasetVersion: this.repo.getDatasetVersion(),
      mlLabReport,
      timelineAnomalies: auditTimelineAnomalies(events, systems, conflicts),
      releaseDiffs: buildReleaseChangelogDiffs(releases),
      linkHealth,
      publicCorrectionLog: sanitized.entries,
      correctionCounts: sanitized.counts,
      contributionSummary,
    };
  }

  submitArchiveContribution(input: {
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
    return this.repo.createArchiveContribution(input);
  }

  listArchiveContributions(): ArchiveContributionRecord[] {
    return this.repo.listArchiveContributions();
  }

  decideArchiveContribution(input: {
    contributionId: string;
    status: ArchiveContributionStatus;
    actor: string;
    reviewerNote: string;
  }): ArchiveContributionRecord | null {
    return this.repo.decideArchiveContribution(input);
  }

  getCompareWorkspace(requestedSlugs?: string[]): CompareWorkspacePayload {
    const allSystems = this.repo.listVerifiedSystems({});
    const allVariants = this.repo.listAllVariants();
    const allClaims = this.repo.listAllApprovedClaims();
    const allMedia = this.repo.listMedia({});
    const coverage = this.repo.listEvidenceCoverage({});
    const allConflicts = this.repo.listConflicts({});

    const cleaned = Array.from(
      new Set(
        (requestedSlugs ?? [])
          .map((s) => s.trim().toLowerCase())
          .filter((s) => s.length > 0 && allSystems.some((sys) => sys.slug === s))
      )
    ).slice(0, 4);

    const defaults = ["akash", "barak-8", "strela-igla-manpads"].filter((slug) =>
      allSystems.some((s) => s.slug === slug)
    );
    const selectedSlugs =
      cleaned.length > 0 ? cleaned : defaults.length > 0 ? defaults : allSystems.slice(0, 3).map((s) => s.slug);

    const coverageBySys = new Map(coverage.snapshots.map((snap) => [snap.subject_id, snap]));

    const entries: CompareSystemEntry[] = selectedSlugs
      .map((slug) => allSystems.find((s) => s.slug === slug))
      .filter((s): s is SamSystemRecord => Boolean(s))
      .map((system) => {
        const variants = allVariants.filter((v) => v.system_id === system.system_id);
        const sysClaims = allClaims.filter((c) => c.subject_id === system.system_id);
        const sysSourceIds = new Set(
          sysClaims.flatMap((c) => c.evidence.map((e) => e.source_id))
        );
        const sysConflicts = allConflicts.filter((cnf) => cnf.subject_id === system.system_id);
        const sysMedia = allMedia.filter((m) => m.system_id === system.system_id);
        const snap = coverageBySys.get(system.system_id);
        return {
          system,
          variants,
          completenessBand: snap?.completeness_band ?? "limited",
          numericRatio: snap?.numeric_ratio ?? 0,
          claimCount: sysClaims.length,
          sourceCount: sysSourceIds.size,
          conflictCount: sysConflicts.length,
          mediaCount: sysMedia.length,
        };
      });

    return {
      datasetVersion: this.repo.getDatasetVersion(),
      selectedSlugs,
      availableSystems: allSystems.map((s) => ({
        system_id: s.system_id,
        slug: s.slug,
        name: s.name,
        taxonomy_category: s.taxonomy_category,
        programme_status: s.programme_status,
        atlas_scope: s.atlas_scope ?? "india_focus",
      })),
      entries,
      editorialNotice:
        "Public comparison strictly isolates variants and preserves disclosed caveats. Undisclosed metrics remain 'Not publicly verified'; completeness bands measure public archival coverage, never tactical effectiveness or rankings.",
    };
  }
}

let cachedRepo: SqliteAtlasRepository | null = null;

export function getSharedAtlasRepository(): SqliteAtlasRepository {
  if (!cachedRepo) {
    cachedRepo = new SqliteAtlasRepository();
  }
  return cachedRepo;
}

export function filterGlossaryTerms(
  terms: GlossaryTermRecord[],
  filters?: { q?: string; lang?: string; systemId?: string }
): GlossaryTermRecord[] {
  const qLower = (filters?.q ?? "").trim().toLowerCase();
  const sysId = (filters?.systemId ?? "").trim();
  return terms.filter((t) => {
    if (sysId && !t.related_system_ids.includes(sysId)) return false;
    if (!qLower) return true;
    const approvedTranslations = t.translations
      .filter((tr) => tr.status === "approved" || tr.status === "human_reviewed")
      .flatMap((tr) => [tr.term, tr.transliteration, tr.definition]);
    const hay = [
      t.term_id,
      t.canonical_term,
      t.source_language_term ?? "",
      t.acronym ?? "",
      t.definition,
      ...t.aliases,
      ...t.transliterations,
      ...approvedTranslations,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(qLower);
  });
}

export function getAtlasService(): AtlasService {
  return new AtlasService(getSharedAtlasRepository());
}

/**
 * Overlays live PostgreSQL correction & consent-quarantine counts cleanly onto the
 * baseline ResearchLabPayload when managed PostgreSQL storage is activated.
 */
export function mergeResearchLabGovernance(
  base: ResearchLabPayload,
  corrections: CorrectionSubmissionRecord[],
  contributions: ArchiveContributionRecord[]
): ResearchLabPayload {
  const sanitized = sanitizePublicCorrectionLog(corrections);
  return {
    ...base,
    publicCorrectionLog: sanitized.entries,
    correctionCounts: sanitized.counts,
    contributionSummary: sanitizePublicContributionSummary(contributions),
  };
}
