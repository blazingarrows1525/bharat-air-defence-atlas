/**
 * Core domain types for Bharat Air Defence Atlas.
 * Strictly separates SystemFamily, SamSystem, Variant, Subsystem, Service,
 * AtomicClaim, EvidenceRecord, SourceRecord, TimelineEvent, and Conflicts.
 */
import type { AirframeSpec } from "./airframe-spec";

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

export interface SystemSchematicZone {
  id: string;
  label: string;
  summary: string;
  source_ref: string;
}

export type SilhouetteType =
  | "two_stage_command"
  | "naval_short"
  | "naval_twinstage"
  | "vertical_launch_naval"
  | "manpads_tube";

export type AtlasScope = "india_focus" | "global_comparator";

export interface SystemSchematicProfile {
  silhouette_type: SilhouetteType;
  dimension_callout: string;
  guidance_label: string;
  propulsion_label: string;
  zones: SystemSchematicZone[];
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
  atlas_scope?: AtlasScope;
  country_of_origin?: string | null;
  lead_services: string[];
  summary: string;
  known_highlights?: string[];
  evidence_gaps?: string[];
  schematic_profile?: SystemSchematicProfile;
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

export type ProcurementSwimlane =
  | "development"
  | "testing"
  | "procurement"
  | "production_delivery"
  | "service_lifecycle";

export type ProcurementMilestoneStatus =
  | "planned"
  | "announced"
  | "approved"
  | "contracted"
  | "occurred"
  | "delayed"
  | "cancelled"
  | "disputed"
  | "unknown";

export interface ProcurementQuantity {
  value: number | null;
  unit: string;
  qualifier: string;
  source_claim_id: string;
}

export interface ProcurementCost {
  value: number | null;
  currency: string;
  price_year: string | null;
  nominal_or_real: "nominal" | "real" | "unspecified";
  scope_note: string;
  source_claim_id: string;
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
  swimlane?: ProcurementSwimlane;
  milestone_type?: string;
  milestone_status?: ProcurementMilestoneStatus;
  publication_date?: string | null;
  quantity?: ProcurementQuantity | null;
  cost?: ProcurementCost | null;
  authority_org_id?: string | null;
  supplier_org_ids?: string[];
  conflict_ids?: string[];
}

export interface ProcurementMilestoneView extends TimelineEventRecord {
  swimlane: ProcurementSwimlane;
  milestone_type: string;
  milestone_status: ProcurementMilestoneStatus;
  system_slug: string;
  system_name: string;
  authority_org_name: string | null;
  supplier_orgs: Array<{ org_id: string; slug: string; name: string }>;
}

export interface OrganisationRoleSummary {
  system_id: string;
  edge_type: string;
  notes: string;
  claim_id: string;
}

export interface OrganisationRecord {
  org_id: string;
  slug: string;
  name: string;
  org_type: string;
  country: string;
  summary?: string;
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

export type GlossaryTranslationStatus =
  | "machine_draft"
  | "human_reviewed"
  | "approved"
  | "rejected";

export interface GlossaryTranslationRecord {
  language_tag: string;
  term: string;
  transliteration: string;
  definition: string;
  translator_or_reviewer: string | null;
  reviewed_at: string | null;
  status: GlossaryTranslationStatus;
  evidence_ids: string[];
}

export interface GlossaryTermRecord {
  term_id: string;
  term: string;
  canonical_term: string;
  language_tag: string;
  source_language_term: string | null;
  acronym: string | null;
  aliases: string[];
  transliterations: string[];
  definition: string;
  context_note: string | null;
  related_term_ids: string[];
  related_system_ids: string[];
  source_evidence_ids: string[];
  translations: GlossaryTranslationRecord[];
}

export type MuseumTrailReviewHealth =
  | "verified_clean"
  | "needs_review_pending_correction"
  | "needs_review_missing_reference";

export interface MuseumTrailStepRecord {
  step_id: string;
  step_order: number;
  title: string;
  learning_takeaway: string;
  narrative: string;
  evidence_caveat: string;
  caption_text: string;
  system_id: string;
  variant_id: string | null;
  claim_ids: string[];
  event_id: string | null;
  media_id: string | null;
  conflict_id: string | null;
  glossary_term_ids: string[];
}

export interface MuseumTrailRecord {
  trail_id: string;
  slug: string;
  title: string;
  subtitle: string;
  theme: string;
  estimated_minutes: number;
  learning_outcomes: string[];
  approval_status: ReviewStatus;
  curator: string;
  last_reviewed_at: string;
  steps: MuseumTrailStepRecord[];
  review_health?: MuseumTrailReviewHealth;
  flagged_correction_ids?: string[];
  missing_reference_ids?: string[];
}

export type EditorialRole = "researcher" | "reviewer" | "editor" | "admin";

export interface EditorialSessionUser {
  username: string;
  role: EditorialRole;
  display_name: string;
}

export type QuarantineScanStatus = "quarantined_extracted" | "rejected_unsafe" | "approved_promoted";

export interface QuarantinedUploadRecord {
  upload_id: string;
  original_filename: string;
  declared_mime: string;
  detected_kind: string;
  sha256: string;
  byte_size: number;
  page_count: number | null;
  extracted_text_preview: string;
  scan_status: QuarantineScanStatus;
  safety_notes: string;
  uploaded_by: string;
  uploaded_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export interface AuditLogEntry {
  audit_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  actor: string;
  created_at: string;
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
  status: "pending" | "approved_noted" | "rejected";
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

/**
 * What a still or clip principally depicts. Optional: only set when the subject is
 * unambiguous from the file's own description. Command posts and radars are shown only
 * as publicly displayed vehicles (parade, museum, trade show), never operational sites.
 */
export type MediaSubject = "launcher" | "command_post" | "fire_control_radar" | "launch_event" | "missile";

export type MediaClaimRelationType =
  | "direct_support"
  | "contextual_illustration"
  | "shows_event_occurrence"
  | "contradicts"
  | "does_not_establish";

/**
 * Canonical media rights classes. youtube_embed clips are shown only through YouTube's standard
 * embed and are not licensed for reuse; goi_press_release photographs carry no separate licence.
 */
export type MediaRightsStatus =
  | "godl_india"
  | "goi_press_release"
  | "public_domain"
  | "cc0"
  | "cc_by"
  | "cc_by_sa"
  | "youtube_embed";

export interface MediaAssetRecord {
  media_id: string;
  system_id: string;
  variant_id: string | null;
  media_type: MediaType;
  evidence_role: MediaEvidenceRole;
  /** Optional subject tag (launcher, command post, fire-control radar, launch). */
  depicts?: MediaSubject | null;
  title: string;
  publisher: string;
  canonical_url: string;
  embed_url: string | null;
  thumbnail_url: string | null;
  /** Pixel size of the original Commons file (Slice F9): bounds the responsive srcset. */
  image_width?: number | null;
  image_height?: number | null;
  /**
   * Rights-cleared video file played natively on click (Wikimedia Commons, upload.wikimedia.org
   * only). Used instead of embed_url for public-domain, CC and GODL-India footage.
   */
  video_file_url?: string | null;
  publication_date: string | null;
  event_date: string | null;
  video_duration_seconds: number | null;
  start_seconds: number | null;
  end_seconds: number | null;
  caption: string;
  what_it_shows: string;
  what_it_does_not_prove: string;
  /** Canonical rights class (Slice F9, B-07). The exact licence text is in licence_label. */
  rights_status: MediaRightsStatus;
  /** Exact licence as stated by the rights holder, for example "CC BY-SA 4.0". */
  licence_label: string;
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

export type LineageRelationType =
  | "variant_of"
  | "derived_from"
  | "evolved_from"
  | "successor_to"
  | "predecessor_to"
  | "naval_adaptation_of"
  | "licensed_derivative_of"
  | "technology_transfer_from"
  | "shared_programme"
  | "related_but_distinct";

export interface LineageRelationshipRecord {
  relationship_id: string;
  from_entity_id: string;
  to_entity_id: string;
  from_label: string;
  to_label: string;
  relation_type: LineageRelationType;
  valid_from: string | null;
  valid_to: string | null;
  date_precision: DatePrecision;
  relationship_note: string;
  evidence_status: EvidenceStatus;
  confidence_label: "high" | "medium" | "low" | "insufficient";
  claim_ids: string[];
  source_ids: string[];
  conflict_ids: string[];
  review_status: ReviewStatus;
  reviewer: string;
}

export type OrganisationRoleType =
  | "design_agency"
  | "research_lab"
  | "lead_integrator"
  | "licensed_manufacturer"
  | "subsystem_supplier"
  | "sensor_developer"
  | "propulsion_supplier"
  | "launcher_manufacturer"
  | "software_c2_integrator"
  | "government_customer"
  | "test_range_authority"
  | "modernisation_partner"
  | "refurbishment_partner"
  | "foreign_oem"
  | "co_developer"
  | "shipyard_integrator";

export type OrganisationRelationshipType =
  | "design_to_production"
  | "joint_co_development"
  | "licensed_production_transfer"
  | "subsystem_supply"
  | "supplier_to_integrator"
  | "contract_upgrade_partner"
  | "contract_sustainment_partner"
  | "exploratory_bilateral_talks"
  | "foreign_import_supply"
  | "foreign_import_contract"
  | "trial_support"
  | "policy_or_funding_oversight";

export type AgreementStatus =
  | "mou_proposed_only"
  | "proposed"
  | "announced"
  | "contracted"
  | "active"
  | "completed"
  | "cancelled"
  | "disputed"
  | "unknown";

export interface OrganisationRelationshipRecord {
  relationship_id: string;
  from_organisation_id: string;
  to_organisation_id: string;
  from_organisation_name?: string;
  from_organisation_slug?: string;
  to_organisation_name?: string;
  to_organisation_slug?: string;
  relationship_type: OrganisationRelationshipType;
  from_role: OrganisationRoleType;
  to_role: OrganisationRoleType;
  programme_id: string | null;
  system_id: string | null;
  system_slug?: string | null;
  system_name?: string | null;
  variant_id: string | null;
  agreement_type: string;
  start_date: string | null;
  end_date: string | null;
  date_precision: DatePrecision;
  status: AgreementStatus;
  summary: string;
  claim_ids: string[];
  source_ids: string[];
  conflict_ids: string[];
  review_status: ReviewStatus;
}

export type SourceConflictType =
  | "date_definition"
  | "variant_identity"
  | "specification"
  | "operator_status"
  | "procurement_status"
  | "quantity_or_cost"
  | "combat_claim"
  | "translation"
  | "other";

export type SourceConflictStatus =
  | "open"
  | "partially_resolved"
  | "editorially_resolved"
  | "unresolved"
  | "superseded";

export interface SourceConflictSide {
  label: string;
  source_ids: string[];
  statement: string;
}

export interface ConflictDispositionEntry {
  date: string;
  status: SourceConflictStatus;
  actor: string;
  note: string;
}

export interface SourceConflictRecord {
  conflict_id: string;
  subject_id: string;
  subject_slug?: string;
  subject_name?: string;
  topic: string;
  conflict_type: SourceConflictType;
  status: SourceConflictStatus;
  nature_of_difference: string;
  summary: string;
  editorial_disposition: string;
  competing_claim_ids: string[];
  source_ids: string[];
  resolution_evidence_ids: string[];
  competing_claims_side_a: SourceConflictSide;
  competing_claims_side_b: SourceConflictSide;
  reviewed_at: string;
  reviewer_id: string;
  disposition_history: ConflictDispositionEntry[];
}

export type CoverageDimensionStatus =
  | "covered"
  | "partial"
  | "missing"
  | "conflicted"
  | "not_applicable";

export type CoverageExpectedLevel = "required" | "recommended" | "not_applicable";

export interface CoverageDimensionResult {
  dimension: string;
  label: string;
  expected: CoverageExpectedLevel;
  status: CoverageDimensionStatus;
  approved_claim_ids: string[];
  source_ids: string[];
  conflict_ids: string[];
  notes: string;
}

export interface EvidenceCoverageSnapshot {
  snapshot_id: string;
  subject_id: string;
  subject_slug: string;
  subject_name: string;
  subject_type: "system";
  programme_status: string;
  rubric_version: string;
  generated_at: string;
  source_dataset_version: string;
  dimension_results: CoverageDimensionResult[];
  completeness_band: "substantial" | "moderate" | "limited" | "insufficient";
  numeric_ratio: number;
  applicable_denominator_weight: number;
  hard_stops: string[];
  evidence_confidence: {
    officially_documented: number;
    corroborated: number;
    reported: number;
    claimed_disputed: number;
    total_dedup_claims: number;
  };
  source_quality: {
    tier_1_sources: number;
    tier_2_3_sources: number;
    tier_4_plus_sources: number;
    unique_syndication_groups: number;
    total_dedup_sources: number;
    primary_source_share_pct: number;
  };
  freshness: {
    last_reviewed_at: string;
    reviewer: string;
    days_since_cutoff: number;
    status: "current" | "aging" | "stale";
  };
  explanation: string;
}

export interface RubricDefinitionSummary {
  rubric_version: string;
  data_cutoff: string;
  formula_description: string;
  limitations_note: string;
  dimensions: Array<{ key: string; label: string; description: string }>;
}

export interface ThreeDAssetMetadata {
  asset_id: string;
  system_id: string;
  variant_id: string;
  asset_name: string;
  asset_origin: string;
  creator_or_source: string;
  source_url: string;
  licence: string;
  attribution_wording: string;
  modelling_references: string;
  documented_features: string;
  approximated_features: string;
  accuracy_label: string;
  format: string;
  poly_budget: string;
  status: string;
  last_reviewed_at: string;
}

export type CountryAtlasRole =
  | "primary_focus"
  | "verified_origin_partner"
  | "export_recipient"
  | "global_comparator"
  | "universe_queued";

export interface CountrySafeSite {
  site_name: string;
  region: string;
  note: string;
}

export interface CountryProfileRecord {
  country_id: string;
  iso_alpha3: string;
  name: string;
  slug: string;
  region_band: string;
  atlas_role: CountryAtlasRole;
  in_coverage_universe: boolean;
  map_point: { x_pct: number; y_pct: number };
  relationship_summary: string;
  notes: string;
  origin_or_joint_system_ids: string[];
  safe_public_sites: CountrySafeSite[];
  last_reviewed_at: string;
}

export interface CoverageUniverseRecord {
  coverage_universe_id: string;
  version: string;
  defined_at: string;
  data_cutoff: string;
  scope_note: string;
  country_ids: string[];
  decades: number[];
  categories: string[];
  candidate_register_version: string;
  inclusion_rules: string[];
  exclusions: string[];
}

export type ResearchGapType =
  | "not_yet_researched"
  | "no_accessible_primary_source"
  | "source_conflict"
  | "media_unavailable"
  | "identity_uncertain"
  | "translation_needed"
  | "rights_blocked"
  | "public_information_limited"
  | "other";

export type ResearchGapSubjectType =
  | "country"
  | "system_family"
  | "variant"
  | "decade"
  | "category"
  | "claim_domain";

export interface ResearchGapRecord {
  gap_id: string;
  coverage_universe_id: string;
  subject_type: ResearchGapSubjectType;
  subject_id: string;
  country_id: string | null;
  category: string | null;
  decade_start: number | null;
  decade_end: number | null;
  domain: string;
  gap_type: ResearchGapType;
  batch_status: string;
  priority_tier: "high" | "medium" | "low";
  description: string;
  search_log_ids: string[];
  last_reviewed_at: string;
  review_status: ReviewStatus;
}

export type HeatmapCellState =
  | "verified"
  | "candidate_only"
  | "gap_documented"
  | "no_known_candidate";

export interface CoverageHeatmapCell {
  row_key: string;
  row_label: string;
  decade: number;
  cell_state: HeatmapCellState;
  verified_count: number;
  candidate_count: number;
  gap_count: number;
  verified_system_slugs: string[];
  gap_ids: string[];
  denominator_note: string;
}

export interface DatasetFileEntry {
  dataset: string;
  format: "json" | "csv" | "jsonl";
  record_count: number;
  /** For a frozen release, the digest stored at publication; otherwise the current export's. */
  sha256: string;
  download_path: string;
  /** Frozen releases only: the current export's digest, for comparison (Slice F9, B-08). */
  live_sha256?: string | null;
  /** Frozen releases only: true when today's download is byte-identical to the published file. */
  matches_release?: boolean;
}

/**
 * frozen: digests stored when the release was published (immutable).
 * provisional: the newest release has no frozen manifest yet; digests are computed from current data.
 * not_recorded: an older release published before digests were stored.
 */
export type ReleaseFreezeStatus = "frozen" | "provisional" | "not_recorded";

export interface DatasetReleaseRecord {
  release_id: string;
  version: string;
  schema_version: string;
  created_at: string;
  data_cutoff: string;
  summary: string;
  record_counts: Record<string, number>;
  excluded_record_counts: Record<string, number>;
  included_record_ids_sample: string[];
  licence_statement: string;
  third_party_rights_caveat: string;
  citation_text: string;
  changelog_url: string;
  approval_status: ReviewStatus;
  checksums?: Record<string, string>;
  files?: DatasetFileEntry[];
  freeze_status?: ReleaseFreezeStatus;
  /** ISO date the digests were frozen, for a frozen release. */
  frozen_at?: string;
}

export interface MlLabRuntimeInfo {
  runtime_mode: string;
  device_label: string;
  cuda_available: boolean;
  mps_available: boolean;
  torch_version: string;
  numpy_version: string;
  sklearn_version: string;
  python_version: string;
}

export interface MlLabClassMetric {
  class_name: string;
  support: number;
  precision: number;
  recall: number;
}

export interface MlLabClassifierExperiment {
  task_id: string;
  title: string;
  runtime: MlLabRuntimeInfo;
  random_seed: number;
  dataset_provenance: string;
  train_samples: number;
  eval_samples: number;
  eval_accuracy: number;
  execution_ms: number;
  classes: string[];
  confusion_matrix: number[][];
  per_class_metrics: MlLabClassMetric[];
  human_review_boundary: string;
}

export interface MlLabDedupePair {
  anchor_id: string;
  documentary_class: string;
  near_duplicate_dhash_distance: number;
  near_duplicate_cosine_sim: number;
  distinct_class_dhash_distance: number;
  distinct_class_cosine_sim: number;
  triage_status: string;
}

export interface MlLabDedupeExperiment {
  task_id: string;
  title: string;
  threshold_dhash_bits: number;
  precision: number;
  recall: number;
  evaluated_pairs: number;
  sample_results: MlLabDedupePair[];
  human_review_boundary: string;
}

export interface MlLabReportRecord {
  report_id: string;
  generated_at: string;
  model_card: {
    model_id: string;
    revision_hash: string;
    licence: string;
    training_data_policy: string;
    intended_use: string;
    prohibited_uses: string[];
    known_limitations: string[];
  };
  corpus_snapshot: {
    dataset_version: string;
    verified_systems: number;
    variants: number;
    approved_claims: number;
    timeline_events: number;
    research_gaps: number;
    evidence_status_distribution: Record<string, number>;
  };
  classifier_experiment: MlLabClassifierExperiment;
  dedupe_experiment: MlLabDedupeExperiment;
}

export interface TimelineAnomalyFinding {
  anomaly_id: string;
  severity: "info" | "warning";
  category: "conflict_linked" | "programme_foreclosure" | "precision_caveat" | "procurement_distinction";
  system_id: string;
  event_id: string;
  title: string;
  explanation: string;
  source_conflict_id: string | null;
}

export interface DatasetReleaseDiffMetric {
  metric: string;
  before: number;
  after: number;
  delta: number;
}

export interface DatasetReleaseDiffRecord {
  from_release_id: string;
  to_release_id: string;
  from_version: string;
  to_version: string;
  deltas: DatasetReleaseDiffMetric[];
}

export interface PublicCorrectionSummaryEntry {
  correction_id: string;
  target_type: "system" | "claim" | "source" | "timeline_event";
  target_id: string;
  status: "pending" | "approved_noted" | "rejected";
  created_at: string;
}

export interface LinkHealthSummary {
  generated_at: string;
  policy: string;
  mode: string;
  counts: {
    total_checked: number;
    ok: number;
    redirected: number;
    broken_404_410: number;
    rate_limited_or_blocked: number;
    timeout_or_network_error: number;
  };
  review_queue: Array<{ record_id: string; url: string; classification: string; note: string | null }>;
}

export type ArchiveContributionType =
  | "oral_history"
  | "archival_document_lead"
  | "museum_photograph_offer"
  | "veteran_memoir_citation";

export type ArchiveContributionStatus =
  | "quarantined_pending"
  | "approved_for_research"
  | "declined";

export interface ArchiveContributionRecord {
  contribution_id: string;
  contributor_name: string;
  affiliation_note: string | null;
  contribution_type: ArchiveContributionType;
  system_id: string | null;
  narrative_summary: string;
  source_reference_url: string | null;
  rights_declaration: string;
  attribution_preference: "named_credit" | "anonymous_archival";
  consent_confirmed: boolean;
  consent_version: string;
  status: ArchiveContributionStatus;
  reviewer_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface PublicContributionSummary {
  total: number;
  quarantined_pending: number;
  approved_for_research: number;
  declined: number;
  by_type: Record<ArchiveContributionType, number>;
}

export interface ResearchLabPayload {
  datasetVersion: string;
  mlLabReport: MlLabReportRecord | null;
  timelineAnomalies: TimelineAnomalyFinding[];
  releaseDiffs: DatasetReleaseDiffRecord[];
  linkHealth: LinkHealthSummary | null;
  publicCorrectionLog: PublicCorrectionSummaryEntry[];
  correctionCounts: {
    total: number;
    pending: number;
    approved_noted: number;
    rejected: number;
  };
  contributionSummary?: PublicContributionSummary;
}

export interface CompareSystemEntry {
  system: SamSystemRecord;
  variants: VariantRecord[];
  completenessBand: EvidenceCoverageSnapshot["completeness_band"];
  numericRatio: number;
  claimCount: number;
  sourceCount: number;
  conflictCount: number;
  mediaCount: number;
}

export interface CompareWorkspacePayload {
  datasetVersion: string;
  selectedSlugs: string[];
  availableSystems: Array<{
    system_id: string;
    slug: string;
    name: string;
    taxonomy_category: string;
    programme_status: string;
    atlas_scope?: AtlasScope;
  }>;
  entries: CompareSystemEntry[];
  editorialNotice: string;
}

/* ---------------------------------------------------------------------------------------------- */
/* Missile types (data/seed/missiles.json)                                                         */
/* ---------------------------------------------------------------------------------------------- */

export type MissileServiceStatus =
  | "in_indian_service"
  | "indian_trials"
  | "reported_indian_service"
  | "retired_from_indian_service"
  | "cancelled"
  | "contracted"
  | "planned"
  | "family_round_unconfirmed"
  | "global_comparator";

export type MissileClassHint = "manpads" | "short" | "medium" | "long";

export type MissileFactKey =
  | "designation"
  | "range_km_max"
  | "altitude_km_max"
  | "length_mm"
  | "diameter_mm"
  | "mass_kg"
  | "speed_mach"
  | "warhead_kg"
  | "stages"
  | "propulsion"
  | "guidance"
  | "note";

export type MissileFactEvidence = "officially_documented" | "corroborated" | "reported" | "manufacturer_stated";

/** One cited fact: either an approved claim of the same system, or a source with a locator. */
export interface MissileFact {
  key: MissileFactKey;
  value: number | null;
  value_text: string | null;
  unit: string | null;
  evidence_status: MissileFactEvidence;
  claim_id: string | null;
  source_id: string | null;
  locator: string | null;
}

export interface MissileTypeRecord {
  missile_id: string;
  system_id: string;
  variant_ids: string[];
  name: string;
  designation: string | null;
  status: MissileServiceStatus;
  class_hint: MissileClassHint;
  /** Number of stages when documented; null when not publicly verified. */
  stages: 1 | 2 | null;
  summary: string;
  facts: MissileFact[];
  media_ids: string[];
}

export interface MissileFactSource {
  source_id: string;
  title: string;
  publisher: string;
  canonical_url: string;
  tier: number;
}

export interface ResolvedMissileFact extends MissileFact {
  /** The source behind the fact (for claims, the claim's first evidence source). */
  source: MissileFactSource | null;
}

export interface MissileTypeView extends Omit<MissileTypeRecord, "facts"> {
  facts: ResolvedMissileFact[];
  /** Slice F11: researched exterior configuration (data/seed/airframes.json), when one exists. */
  airframe?: AirframeSpec | null;
  /** Slice S2: why no researched exterior is published for this round, and what was searched. */
  airframe_unpublished?: { reason: string; searched: string[]; checked_on: string } | null;
}

/**
 * What a launch clip's soundtrack carries, established by signal analysis
 * (data/seed/launch_audio.json). Only "natural" clips are offered as original launch sound.
 */
export type LaunchAudioKind = "natural" | "music" | "unverified";

export interface LaunchAudioRecord {
  recording_id: string;
  media_id: string;
  system_id: string;
  /** Missile types the clip shows; empty when the source does not name the round. */
  missile_ids: string[];
  audio: LaunchAudioKind;
  /** Seconds into the file at which the first launch is heard (natural sound only). */
  launch_at_s: number | null;
  /** How the audio verdict and launch time were measured. */
  evidence: string;
  measured_at: string;
}

/** A launch recording joined to its approved media record, ready to play. */
export interface LaunchRecordingView extends LaunchAudioRecord {
  title: string;
  publisher: string;
  rights_status: MediaRightsStatus;
  licence_label: string;
  attribution: string;
  canonical_url: string;
  video_file_url: string;
  thumbnail_url: string | null;
  event_date: string | null;
}
