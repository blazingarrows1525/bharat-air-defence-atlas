-- Bharat Air Defence Atlas — Release 3 PostgreSQL + pgvector Staging Schema
-- Idempotent migration script matching SQLite Release 1/2 domain contracts
-- plus semantic pgvector embedding column and tsvector FTS index.

CREATE EXTENSION IF NOT EXISTS vector;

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
  aliases_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  taxonomy_category TEXT NOT NULL,
  secondary_taxonomy TEXT,
  programme_status TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  atlas_scope TEXT NOT NULL DEFAULT 'india_focus',
  country_of_origin TEXT,
  lead_services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT NOT NULL,
  known_highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence_gaps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  schematic_profile_json JSONB,
  last_reviewed_at TEXT NOT NULL,
  reviewer TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS variants (
  variant_id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL REFERENCES systems(system_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  guidance_type TEXT NOT NULL,
  launcher_type TEXT NOT NULL,
  status TEXT NOT NULL,
  services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS claims (
  claim_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  variant_id TEXT,
  service_id TEXT,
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
  contradiction_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  search_tsv tsvector,
  embedding vector(768)
);

CREATE INDEX IF NOT EXISTS idx_claims_approved_subject
  ON claims (subject_id)
  WHERE review_status = 'approved';

CREATE INDEX IF NOT EXISTS idx_claims_search_tsv
  ON claims USING GIN (search_tsv);

CREATE INDEX IF NOT EXISTS idx_claims_embedding_hnsw
  ON claims USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS evidence (
  evidence_id TEXT PRIMARY KEY,
  claim_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES sources(source_id) ON DELETE RESTRICT,
  locator TEXT NOT NULL,
  excerpt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS timeline_events (
  event_id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL REFERENCES systems(system_id) ON DELETE CASCADE,
  variant_id TEXT,
  service_id TEXT,
  event_type TEXT NOT NULL,
  event_date TEXT NOT NULL,
  date_precision TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  evidence_status TEXT NOT NULL,
  claim_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  swimlane TEXT,
  milestone_type TEXT,
  milestone_status TEXT,
  publication_date TEXT,
  quantity_json JSONB,
  cost_json JSONB,
  authority_org_id TEXT,
  supplier_org_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  conflict_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS organisations (
  org_id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL,
  country TEXT NOT NULL,
  summary TEXT,
  roles_json JSONB NOT NULL DEFAULT '[]'::jsonb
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
  claim_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  conflict_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_status TEXT NOT NULL,
  reviewer TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organisation_relationships (
  relationship_id TEXT PRIMARY KEY,
  from_organisation_id TEXT NOT NULL REFERENCES organisations(org_id) ON DELETE CASCADE,
  to_organisation_id TEXT NOT NULL REFERENCES organisations(org_id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL,
  from_role TEXT NOT NULL,
  to_role TEXT NOT NULL,
  programme_id TEXT,
  system_id TEXT REFERENCES systems(system_id) ON DELETE SET NULL,
  variant_id TEXT,
  agreement_type TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  date_precision TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  claim_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  conflict_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subsystems (
  subsystem_id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL REFERENCES systems(system_id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  notes TEXT NOT NULL,
  claim_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS glossary (
  term_id TEXT PRIMARY KEY,
  term TEXT NOT NULL,
  canonical_term TEXT,
  language_tag TEXT NOT NULL DEFAULT 'en',
  source_language_term TEXT,
  acronym TEXT,
  aliases_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  transliterations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  definition TEXT NOT NULL,
  context_note TEXT,
  related_term_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_system_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_evidence_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  translations_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

ALTER TABLE glossary ADD COLUMN IF NOT EXISTS canonical_term TEXT;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS language_tag TEXT NOT NULL DEFAULT 'en';
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS source_language_term TEXT;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS acronym TEXT;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS aliases_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS transliterations_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS context_note TEXT;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS related_term_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS related_system_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS source_evidence_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE glossary ADD COLUMN IF NOT EXISTS translations_json JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS museum_trails (
  trail_id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  theme TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  learning_outcomes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_status TEXT NOT NULL,
  curator TEXT NOT NULL,
  last_reviewed_at TEXT NOT NULL,
  steps_json JSONB NOT NULL DEFAULT '[]'::jsonb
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
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS media_assets (
  media_id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL REFERENCES systems(system_id) ON DELETE CASCADE,
  variant_id TEXT REFERENCES variants(variant_id) ON DELETE SET NULL,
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
  source_id TEXT NOT NULL REFERENCES sources(source_id) ON DELETE RESTRICT,
  availability_status TEXT NOT NULL,
  review_status TEXT NOT NULL,
  last_checked_at TEXT NOT NULL
);

ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS depicts TEXT;
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS video_file_url TEXT;
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS licence_label TEXT NOT NULL DEFAULT '';
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS image_width INTEGER;
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS image_height INTEGER;

CREATE TABLE IF NOT EXISTS media_claim_links (
  link_id TEXT PRIMARY KEY,
  media_id TEXT NOT NULL REFERENCES media_assets(media_id) ON DELETE CASCADE,
  claim_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS source_conflicts (
  conflict_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES systems(system_id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  conflict_type TEXT NOT NULL,
  status TEXT NOT NULL,
  nature_of_difference TEXT NOT NULL,
  summary TEXT NOT NULL,
  editorial_disposition TEXT NOT NULL,
  competing_claim_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolution_evidence_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  competing_claims_side_a_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  competing_claims_side_b_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviewed_at TEXT NOT NULL,
  reviewer_id TEXT NOT NULL,
  disposition_history_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS country_profiles (
  country_id TEXT PRIMARY KEY,
  iso_alpha3 TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  region_band TEXT NOT NULL,
  atlas_role TEXT NOT NULL,
  in_coverage_universe BOOLEAN NOT NULL DEFAULT TRUE,
  map_point_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  relationship_summary TEXT NOT NULL,
  notes TEXT NOT NULL,
  origin_or_joint_system_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  safe_public_sites_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_reviewed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS research_gaps (
  gap_id TEXT PRIMARY KEY,
  coverage_universe_id TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  country_id TEXT REFERENCES country_profiles(country_id) ON DELETE SET NULL,
  category TEXT,
  decade_start INTEGER,
  decade_end INTEGER,
  domain TEXT NOT NULL,
  gap_type TEXT NOT NULL,
  batch_status TEXT NOT NULL,
  priority_tier TEXT NOT NULL,
  description TEXT NOT NULL,
  search_log_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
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
  record_counts_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  excluded_record_counts_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  included_record_ids_sample_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  licence_statement TEXT NOT NULL,
  third_party_rights_caveat TEXT NOT NULL,
  citation_text TEXT NOT NULL,
  changelog_url TEXT NOT NULL,
  approval_status TEXT NOT NULL
);

ALTER TABLE systems ADD COLUMN IF NOT EXISTS atlas_scope TEXT NOT NULL DEFAULT 'india_focus';
ALTER TABLE systems ADD COLUMN IF NOT EXISTS country_of_origin TEXT;
ALTER TABLE correction_submissions ADD COLUMN IF NOT EXISTS reviewer_note TEXT;
ALTER TABLE correction_submissions ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE correction_submissions ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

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
  consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  consent_version TEXT NOT NULL DEFAULT 'consent_v1_2026_11',
  status TEXT NOT NULL DEFAULT 'quarantined_pending',
  reviewer_note TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schema_versions (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_versions (version)
VALUES ('1.0.0-pgvector')
ON CONFLICT (version) DO NOTHING;
