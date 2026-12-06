import { z } from "zod";
import { sanitizeExternalUrl } from "../domain/invariants";

export const SystemsQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  service: z.enum(["", "svc_iaf", "svc_army", "svc_navy"]).optional().default(""),
  status: z.string().trim().max(64).optional().default(""),
  category: z.string().trim().max(64).optional().default(""),
  scope: z.enum(["", "all", "india_focus", "global_comparator"]).optional().default(""),
  page: z.coerce.number().int().min(1).max(100).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const TimelineQuerySchema = z.object({
  systemId: z.string().trim().max(64).optional().default(""),
  serviceId: z.string().trim().max(32).optional().default(""),
  eventType: z.string().trim().max(48).optional().default(""),
});

export const SourcesQuerySchema = z.object({
  tier: z
    .union([z.literal(""), z.coerce.number().int().min(1).max(6)])
    .optional()
    .default(""),
  q: z.string().trim().max(120).optional().default(""),
});

export const AssistantQuerySchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Question must be at least 3 characters.")
    .max(500, "Question must be 500 characters or fewer."),
  systemId: z.string().trim().max(64).optional(),
});

export const CorrectionCreateSchema = z.object({
  targetType: z.enum(["system", "claim", "source", "timeline_event"]),
  targetId: z.string().trim().min(2).max(64),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the factual issue or suggested source in at least 10 characters.")
    .max(2000),
  suggestedSourceUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || sanitizeExternalUrl(val) !== null, {
      message: "Suggested source URL must begin with http:// or https://",
    }),
  contactNote: z.string().trim().max(120).optional().or(z.literal("")),
});

export const ExportDatasetSchema = z.enum([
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
]);
export const ExportFormatSchema = z.enum(["json", "csv", "jsonl"]);

export const GlossaryQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  lang: z.enum(["", "en", "hi", "fr"]).optional().default(""),
  systemId: z.string().trim().max(64).optional().default(""),
});

export const MuseumTrailsQuerySchema = z.object({
  theme: z.string().trim().max(64).optional().default(""),
});

export const CountriesQuerySchema = z.object({
  role: z.string().trim().max(64).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
});

export const EditorialLoginSchema = z.object({
  username: z.string().trim().min(2).max(64),
  password: z.string().min(4).max(128),
});

export const CorrectionDecisionSchema = z.object({
  decision: z.enum(["approved_noted", "rejected", "pending"]),
  reviewerNote: z.string().trim().min(3).max(500),
});

export const GlossaryTranslationDecisionSchema = z.object({
  languageTag: z.enum(["hi", "fr"]),
  status: z.enum(["human_reviewed", "approved", "rejected"]),
  reviewedTerm: z.string().trim().min(1).max(200).optional(),
  reviewedDefinition: z.string().trim().min(5).max(1000).optional(),
});

export const ResearchGapsQuerySchema = z.object({
  countryId: z.string().trim().max(64).optional().default(""),
  gapType: z
    .enum([
      "",
      "not_yet_researched",
      "no_accessible_primary_source",
      "source_conflict",
      "media_unavailable",
      "identity_uncertain",
      "translation_needed",
      "rights_blocked",
      "public_information_limited",
      "other",
    ])
    .optional()
    .default(""),
  category: z.string().trim().max(64).optional().default(""),
  priority: z.enum(["", "high", "medium", "low"]).optional().default(""),
});

export const ConflictsQuerySchema = z.object({
  subjectId: z.string().trim().max(64).optional().default(""),
  conflictType: z
    .enum([
      "",
      "date_definition",
      "variant_identity",
      "specification",
      "operator_status",
      "procurement_status",
      "quantity_or_cost",
      "combat_claim",
      "translation",
      "other",
    ])
    .optional()
    .default(""),
  status: z
    .enum([
      "",
      "open",
      "partially_resolved",
      "editorially_resolved",
      "unresolved",
      "superseded",
    ])
    .optional()
    .default(""),
  q: z.string().trim().max(120).optional().default(""),
});

export const EvidenceCoverageQuerySchema = z.object({
  systemId: z.string().trim().max(64).optional().default(""),
  band: z.enum(["", "substantial", "moderate", "limited", "insufficient"]).optional().default(""),
});

export const LineageQuerySchema = z.object({
  entityId: z.string().trim().max(64).optional().default(""),
  relationType: z.string().trim().max(48).optional().default(""),
  includeDisputed: z.enum(["true", "false"]).optional().default("false"),
});

export const IndustryQuerySchema = z.object({
  orgType: z.string().trim().max(48).optional().default(""),
  status: z.string().trim().max(48).optional().default(""),
  systemId: z.string().trim().max(64).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
});

export const ProcurementQuerySchema = z.object({
  systemId: z.string().trim().max(64).optional().default(""),
  swimlane: z.string().trim().max(48).optional().default(""),
  milestoneStatus: z.string().trim().max(48).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
});

export const MediaQuerySchema = z.object({
  systemId: z.string().trim().max(64).optional().default(""),
  mediaType: z.enum(["", "video", "image", "diagram", "3d_model", "document"]).optional().default(""),
  evidenceRole: z
    .enum([
      "",
      "launch_test",
      "flight_test",
      "exercise",
      "induction",
      "static_display",
      "historical",
      "combat_claim",
      "illustration",
      "other",
    ])
    .optional()
    .default(""),
});

export const CompareQuerySchema = z.object({
  systems: z.string().trim().max(240).optional().default(""),
});

export const ArchiveContributionCreateSchema = z.object({
  contributorName: z
    .string()
    .trim()
    .min(2, "Please provide a contributor name or archival pseudonym (2+ characters).")
    .max(120),
  affiliationNote: z.string().trim().max(160).optional().or(z.literal("")),
  contributionType: z.enum([
    "oral_history",
    "archival_document_lead",
    "museum_photograph_offer",
    "veteran_memoir_citation",
  ]),
  systemId: z.string().trim().max(64).optional().or(z.literal("")),
  narrativeSummary: z
    .string()
    .trim()
    .min(20, "Please describe the oral history or archival document lead in at least 20 characters.")
    .max(3000),
  sourceReferenceUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || sanitizeExternalUrl(val) !== null, {
      message: "Optional reference URL must begin with http:// or https://",
    }),
  rightsDeclaration: z
    .string()
    .trim()
    .min(10, "Please specify rights/licence permission (e.g., own photography CC BY 4.0 or public library reference).")
    .max(400),
  attributionPreference: z.enum(["named_credit", "anonymous_archival"]),
  consentConfirmed: z.literal(true, {
    message: "Explicit informed archival consent confirmation is mandatory before submission.",
  }),
  consentVersion: z.string().trim().min(3).max(32).optional().default("consent_v1_2026_11"),
});

export const ArchiveContributionDecisionSchema = z.object({
  status: z.enum(["approved_for_research", "declined", "quarantined_pending"]),
  reviewerNote: z.string().trim().min(3).max(500),
});

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function apiError(code: string, message: string, details?: unknown): ApiErrorBody {
  return { error: { code, message, ...(details !== undefined ? { details } : {}) } };
}
