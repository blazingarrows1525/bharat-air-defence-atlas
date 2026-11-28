/**
 * Core domain types for Bharat Air Defence Atlas.
 * Strictly separates SystemFamily, SamSystem, Variant, Subsystem, Service,
 * AtomicClaim, EvidenceRecord, SourceRecord, TimelineEvent, and Conflicts.
 */

export type EvidenceStatus =
  | "officially_documented"
  | "corroborated"
  | "reported"
  | "claimed_disputed"
  | "inferred"
  | "unknown"
  | "superseded";

export type DatePrecision =
  | "day"
  | "month"
  | "year"
  | "decade"
  | "approximate"
  | "unknown";

export type ReviewStatus =
  | "draft"
  | "fact_checked"
  | "approved"
  | "superseded"
  | "rejected";

export interface VariantSpecValue {
  value: number | null;
  unit: string;
  claim_id?: string;
  status_note?: string;
}

export interface VariantRecord {
  variant_id: string;
  system_id: string;
  name: string;
  guidance_type: string;
  launcher_type: string;
  status: string;
  services: string[];
  specs: Record<string, VariantSpecValue>;
}

export interface SamSystemRecord {
  system_id: string;
  slug: string;
  family_id: string;
  name: string;
  aliases: string[];
  taxonomy_category: string;
  secondary_taxonomy: string | null;
  programme_status: string;
  verification_status: string;
  lead_services: string[];
  summary: string;
  known_highlights?: string[];
  evidence_gaps?: string[];
  last_reviewed_at: string;
  reviewer: string;
}

export interface EvidenceRecord {
  evidence_id: string;
  claim_id: string;
  source_id: string;
  locator: string;
  excerpt: string;
  source_title?: string;
  source_publisher?: string;
  canonical_url?: string;
  publication_date?: string | null;
  accessed_date?: string;
  tier?: number;
}

export interface AtomicClaimRecord {
  claim_id: string;
  subject_id: string;
  variant_id: string | null;
  service_id: string | null;
  category: string;
  predicate: string;
  object_value: string;
  value_type: string;
  event_date: string | null;
  date_precision: DatePrecision;
  evidence_status: EvidenceStatus;
  confidence_rationale: string;
  review_status: ReviewStatus;
  reviewer: string;
  contradiction_ids: string[];
  evidence: EvidenceRecord[];
  linked_media?: MediaClaimBacklink[];
}

export interface SourceRecord {
  source_id: string;
  title: string;
  publisher: string;
  author: string | null;
  source_type: string;
  tier: number;
  canonical_url: string;
  publication_date: string | null;
  accessed_date: string;
  rights_status: string;
  syndication_group: string;
  notes: string;
  citation_count?: number;
}

export interface TimelineEventRecord {
  event_id: string;
  system_id: string;
  variant_id: string | null;
  service_id: string | null;
  event_type: string;
  event_date: string;
  date_precision: DatePrecision;
  title: string;
  summary: string;
  evidence_status: EvidenceStatus;
  claim_ids: string[];
}

export interface OrganisationRoleSummary {
  system_id: string;
  edge_type: string;
  notes: string;
  claim_id: string;
}

export interface OrganisationRecord {
  org_id: string;
  name: string;
  org_type: string;
  country: string;
  roles: OrganisationRoleSummary[];
}

export interface SubsystemRecord {
  subsystem_id: string;
  system_id: string;
  kind: string;
  name: string;
  notes: string;
  claim_ids: string[];
}

export interface ServiceRecord {
  service_id: string;
  name: string;
  short_name: string;
}

export interface GlossaryTermRecord {
  term_id: string;
  term: string;
  definition: string;
}

export interface CandidateRegisterEntry {
  candidateId: string;
  name: string;
  taxonomy: string;
  services: string;
  hypothesis: string;
  initialLead: string;
  status: string;
}

export interface ConflictDetail {
  conflictId: string;
  title: string;
  summary: string;
  resolution: string;
}

export interface AssistantCitation {
  claimId: string;
  sourceId: string;
  sourceTitle: string;
  canonicalUrl: string;
  locator: string;
  excerpt: string;
  evidenceStatus: EvidenceStatus;
}

export interface AssistantResponse {
  status: "answered" | "abstained" | "refused_policy";
  answer: string;
  citations: AssistantCitation[];
  missingEvidenceNote: string | null;
  providerAdapter: string;
  reasoningNote: string;
}

export interface CorrectionSubmissionRecord {
  correction_id: string;
  target_type: "system" | "claim" | "source" | "timeline_event";
  target_id: string;
  description: string;
  suggested_source_url: string | null;
  contact_note: string | null;
  status: "pending";
  created_at: string;
}

export type MediaType = "video" | "image" | "diagram" | "3d_model" | "document";

export type MediaEvidenceRole =
  | "launch_test"
  | "flight_test"
  | "exercise"
  | "induction"
  | "static_display"
  | "historical"
  | "combat_claim"
  | "illustration"
  | "other";

export type MediaAvailabilityStatus = "available" | "unavailable" | "link_only";

export type MediaClaimRelationType =
  | "direct_support"
  | "contextual_illustration"
  | "shows_event_occurrence"
  | "contradicts"
  | "does_not_establish";

export interface MediaAssetRecord {
  media_id: string;
  system_id: string;
  variant_id: string | null;
  media_type: MediaType;
  evidence_role: MediaEvidenceRole;
  title: string;
  publisher: string;
  canonical_url: string;
  embed_url: string | null;
  thumbnail_url: string | null;
  publication_date: string | null;
  event_date: string | null;
  video_duration_seconds: number | null;
  start_seconds: number | null;
  end_seconds: number | null;
  caption: string;
  what_it_shows: string;
  what_it_does_not_prove: string;
  rights_status: string;
  attribution: string;
  source_id: string;
  availability_status: MediaAvailabilityStatus;
  review_status: "pending" | "approved" | "rejected";
  last_checked_at: string;
}

export interface MediaClaimLinkRecord {
  link_id: string;
  media_id: string;
  claim_id: string;
  relation_type: MediaClaimRelationType;
  start_seconds: number | null;
  end_seconds: number | null;
  rationale: string;
  review_status: "pending" | "approved" | "rejected";
  reviewer: string;
  reviewed_at: string;
}

export interface MediaClaimBacklink {
  link_id: string;
  media_id: string;
  media_type: MediaType;
  evidence_role: MediaEvidenceRole;
  title: string;
  publisher: string;
  canonical_url: string;
  relation_type: MediaClaimRelationType;
  start_seconds: number | null;
  end_seconds: number | null;
  rationale: string;
  attribution: string;
}

export interface MediaAssetWithLinks extends MediaAssetRecord {
  claim_links: MediaClaimLinkRecord[];
}
