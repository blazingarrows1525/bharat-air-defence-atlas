import { createHash } from "node:crypto";
import type {
  CandidateRegisterEntry,
  DatasetFileEntry,
  DatasetReleaseRecord,
  SamSystemRecord,
  SourceRecord,
  TimelineEventRecord,
  VariantRecord,
} from "../domain/types";
import {
  SqliteAtlasRepository,
  type AtlasRepository,
  type SystemDetailPayload,
} from "../infrastructure/sqlite/atlas-repository";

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

export class AtlasService {
  constructor(private readonly repo: AtlasRepository) {}

  listSystemsCatalog(filters: {
    q?: string;
    service?: string;
    status?: string;
    category?: string;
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

  getSystemDossier(slug: string): SystemDetailPayload | null {
    return this.repo.getSystemDetailBySlug(slug);
  }

  listCandidates(): CandidateRegisterEntry[] {
    return this.repo.listCandidates();
  }

  listGlossary() {
    return this.repo.listGlossary();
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

  listDatasetReleases(): DatasetReleaseRecord[] {
    const raw = this.repo.listDatasetReleases();
    const version = this.repo.getDatasetVersion();
    const currentId = raw[0]?.release_id;
    const exportDatasets = [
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
    ] as const;

    return raw.map((rel) => {
      if (rel.release_id !== currentId) {
        return rel;
      }
      const files: DatasetFileEntry[] = [];
      const checksums: Record<string, string> = {};
      for (const ds of exportDatasets) {
        for (const fmt of ["json", "csv", "jsonl"] as const) {
          const exp = this.exportDataset(ds, fmt);
          const digest = sha256Hex(exp.body);
          const key = `${ds}.${fmt}`;
          checksums[key] = digest;
          files.push({
            dataset: ds,
            format: fmt,
            record_count: exp.recordCount,
            sha256: digest,
            download_path: `/api/v1/exports/${ds}?format=${fmt}`,
          });
        }
      }
      return {
        ...rel,
        checksums: { ...checksums, manifest_dataset_version: sha256Hex(version) },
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
      | "research_gaps",
    format: "json" | "csv" | "jsonl"
  ): { contentType: string; filename: string; body: string; recordCount: number } {
    const version = this.repo.getDatasetVersion();
    const licenseNote =
      "CC BY 4.0 compilation; underlying primary/secondary rights remain with original publishers.";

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
    };

    const cfg = configMap[dataset];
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
}

let cachedRepo: SqliteAtlasRepository | null = null;

export function getSharedAtlasRepository(): SqliteAtlasRepository {
  if (!cachedRepo) {
    cachedRepo = new SqliteAtlasRepository();
  }
  return cachedRepo;
}

export function getAtlasService(): AtlasService {
  return new AtlasService(getSharedAtlasRepository());
}
