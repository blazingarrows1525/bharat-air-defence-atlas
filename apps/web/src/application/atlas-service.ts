import type {
  CandidateRegisterEntry,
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
    dataset: "systems" | "claims" | "sources" | "timeline" | "media" | "lineage" | "industry" | "conflicts" | "coverage",
    format: "json" | "csv"
  ): { contentType: string; filename: string; body: string } {
    const version = this.repo.getDatasetVersion();
    const licenseNote = "CC BY 4.0 compilation; underlying primary/secondary rights remain with original publishers.";

    if (dataset === "conflicts") {
      const rows = this.repo.listConflicts({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-conflicts-${version}.csv`,
          body: toCsv(
            ["conflict_id", "subject_id", "topic", "conflict_type", "status", "nature_of_difference", "reviewed_at", "reviewer_id"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-conflicts-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "coverage") {
      const cov = this.repo.listEvidenceCoverage({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-evidence-coverage-${version}.csv`,
          body: toCsv(
            ["snapshot_id", "subject_id", "rubric_version", "completeness_band", "numeric_ratio", "applicable_denominator_weight", "explanation", "generated_at"],
            cov.snapshots as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-evidence-coverage-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, rubric: cov.rubric, records: cov.snapshots }, null, 2),
      };
    }

    if (dataset === "lineage") {
      const rows = this.repo.listLineage({ includeDisputed: false });
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-lineage-${version}.csv`,
          body: toCsv(
            ["relationship_id", "from_entity_id", "to_entity_id", "from_label", "to_label", "relation_type", "valid_from", "valid_to", "evidence_status", "confidence_label", "review_status"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-lineage-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "industry") {
      const rows = this.repo.listIndustryGraph({}).relationships;
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-industry-${version}.csv`,
          body: toCsv(
            ["relationship_id", "from_organisation_id", "to_organisation_id", "relationship_type", "from_role", "to_role", "system_id", "agreement_type", "start_date", "end_date", "status", "review_status"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-industry-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "media") {
      const rows = this.repo.listMedia({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-media-${version}.csv`,
          body: toCsv(
            ["media_id", "system_id", "variant_id", "media_type", "evidence_role", "title", "publisher", "publication_date", "event_date", "canonical_url", "rights_status", "source_id", "availability_status"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-media-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "sources") {
      const rows = this.repo.listSources({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-sources-${version}.csv`,
          body: toCsv(
            ["source_id", "tier", "source_type", "title", "publisher", "publication_date", "accessed_date", "canonical_url"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-sources-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "timeline") {
      const rows = this.repo.listTimeline({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-timeline-${version}.csv`,
          body: toCsv(
            ["event_id", "system_id", "variant_id", "service_id", "event_type", "event_date", "date_precision", "title", "evidence_status"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-timeline-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    if (dataset === "systems") {
      const rows = this.repo.listVerifiedSystems({});
      if (format === "csv") {
        return {
          contentType: "text/csv; charset=utf-8",
          filename: `bharat-sam-systems-${version}.csv`,
          body: toCsv(
            ["system_id", "slug", "name", "taxonomy_category", "programme_status", "verification_status", "last_reviewed_at"],
            rows as unknown as Array<Record<string, unknown>>
          ),
        };
      }
      return {
        contentType: "application/json; charset=utf-8",
        filename: `bharat-sam-systems-${version}.json`,
        body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: rows }, null, 2),
      };
    }

    // Approved claims only (never leaks pending corrections or unverified drafts)
    const claims = this.repo.listAllApprovedClaims();
    if (format === "csv") {
      return {
        contentType: "text/csv; charset=utf-8",
        filename: `bharat-sam-claims-${version}.csv`,
        body: toCsv(
          ["claim_id", "subject_id", "variant_id", "service_id", "category", "predicate", "object_value", "event_date", "date_precision", "evidence_status", "review_status"],
          claims as unknown as Array<Record<string, unknown>>
        ),
      };
    }
    return {
      contentType: "application/json; charset=utf-8",
      filename: `bharat-sam-claims-${version}.json`,
      body: JSON.stringify({ dataset, datasetVersion: version, license: licenseNote, records: claims }, null, 2),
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
