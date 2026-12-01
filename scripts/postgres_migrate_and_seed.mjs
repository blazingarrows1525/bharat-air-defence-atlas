#!/usr/bin/env node
/**
 * Idempotent PostgreSQL + pgvector schema migration and canonical seed loader.
 * Requires DATABASE_URL in environment and pg dependency installed in apps/web.
 *
 * Usage:
 *   DATABASE_URL=postgres://... node scripts/postgres_migrate_and_seed.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Pool } = require(path.resolve(process.cwd(), 'apps', 'web', 'node_modules', 'pg'));

const dbUrl = process.env.DATABASE_URL?.trim();
if (!dbUrl) {
  console.error('ERROR: DATABASE_URL is not set.');
  process.exit(1);
}

const seedDir = path.join(process.cwd(), 'data', 'seed');
const schemaSql = fs.readFileSync(
  path.join(process.cwd(), 'apps', 'web', 'src', 'infrastructure', 'postgres', '001_initial_pgvector_schema.sql'),
  'utf8'
);

const readJsonl = (name) =>
  fs
    .readFileSync(path.join(seedDir, name), 'utf8')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));

const catalog = JSON.parse(fs.readFileSync(path.join(seedDir, 'systems.json'), 'utf8'));
const orgData = JSON.parse(fs.readFileSync(path.join(seedDir, 'organisations.json'), 'utf8'));
const glossaryData = JSON.parse(fs.readFileSync(path.join(seedDir, 'glossary.json'), 'utf8'));
const museumData = JSON.parse(fs.readFileSync(path.join(seedDir, 'museum_trails.json'), 'utf8'));
const countriesData = JSON.parse(fs.readFileSync(path.join(seedDir, 'countries.json'), 'utf8'));
const sources = readJsonl('sources.jsonl');
const claims = readJsonl('claims.jsonl');
const events = readJsonl('timeline_events.jsonl');
const media = readJsonl('media.jsonl');
const mediaLinks = readJsonl('media_claim_links.jsonl');
const lineageEdges = readJsonl('lineage.jsonl');
const orgRels = readJsonl('organisation_relationships.jsonl');
const conflicts = readJsonl('conflicts.jsonl');
const researchGaps = readJsonl('research_gaps.jsonl');
const releases = readJsonl('releases.jsonl');

const pool = new Pool({ connectionString: dbUrl });

try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(schemaSql);

    for (const svc of catalog.services) {
      await client.query(
        'INSERT INTO services (service_id, name, short_name) VALUES ($1, $2, $3) ON CONFLICT (service_id) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name',
        [svc.service_id, svc.name, svc.short_name]
      );
    }

    for (const src of sources) {
      await client.query(
        `INSERT INTO sources (source_id, title, publisher, author, source_type, tier, canonical_url, publication_date, accessed_date, rights_status, syndication_group, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (source_id) DO UPDATE SET title = EXCLUDED.title, publisher = EXCLUDED.publisher, tier = EXCLUDED.tier, canonical_url = EXCLUDED.canonical_url, notes = EXCLUDED.notes`,
        [src.source_id, src.title, src.publisher, src.author ?? null, src.source_type, src.tier, src.canonical_url, src.publication_date ?? null, src.accessed_date, src.rights_status, src.syndication_group, src.notes]
      );
    }

    for (const sys of catalog.systems) {
      await client.query(
        `INSERT INTO systems (system_id, slug, family_id, name, aliases_json, taxonomy_category, secondary_taxonomy, programme_status, verification_status, atlas_scope, country_of_origin, lead_services_json, summary, known_highlights_json, evidence_gaps_json, schematic_profile_json, last_reviewed_at, reviewer)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14::jsonb,$15::jsonb,$16::jsonb,$17,$18)
         ON CONFLICT (system_id) DO UPDATE SET summary = EXCLUDED.summary, programme_status = EXCLUDED.programme_status, verification_status = EXCLUDED.verification_status, atlas_scope = EXCLUDED.atlas_scope, country_of_origin = EXCLUDED.country_of_origin, schematic_profile_json = EXCLUDED.schematic_profile_json`,
        [sys.system_id, sys.slug, sys.family_id, sys.name, JSON.stringify(sys.aliases), sys.taxonomy_category, sys.secondary_taxonomy ?? null, sys.programme_status, sys.verification_status, sys.atlas_scope ?? 'india_focus', sys.country_of_origin ?? null, JSON.stringify(sys.lead_services), sys.summary, JSON.stringify(sys.known_highlights || []), JSON.stringify(sys.evidence_gaps || []), sys.schematic_profile ? JSON.stringify(sys.schematic_profile) : null, sys.last_reviewed_at, sys.reviewer]
      );
    }

    for (const sub of catalog.subsystems || []) {
      await client.query(
        `INSERT INTO subsystems (subsystem_id, system_id, kind, name, notes, claim_ids_json)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)
         ON CONFLICT (subsystem_id) DO UPDATE SET kind = EXCLUDED.kind, name = EXCLUDED.name, notes = EXCLUDED.notes, claim_ids_json = EXCLUDED.claim_ids_json`,
        [sub.subsystem_id, sub.system_id, sub.kind, sub.name, sub.notes, JSON.stringify(sub.claim_ids || [])]
      );
    }

    for (const v of catalog.variants) {
      await client.query(
        `INSERT INTO variants (variant_id, system_id, name, guidance_type, launcher_type, status, services_json, specs_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb)
         ON CONFLICT (variant_id) DO UPDATE SET specs_json = EXCLUDED.specs_json, status = EXCLUDED.status`,
        [v.variant_id, v.system_id, v.name, v.guidance_type, v.launcher_type, v.status, JSON.stringify(v.services), JSON.stringify(v.specs)]
      );
    }

    for (const clm of claims) {
      const tsvText = `${clm.claim_id} ${clm.subject_id} ${clm.category} ${clm.predicate} ${clm.object_value}`;
      await client.query(
        `INSERT INTO claims (claim_id, subject_id, variant_id, service_id, category, predicate, object_value, value_type, event_date, date_precision, evidence_status, confidence_rationale, review_status, reviewer, contradiction_ids_json, search_tsv)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,to_tsvector('english', $16))
         ON CONFLICT (claim_id) DO UPDATE SET object_value = EXCLUDED.object_value, review_status = EXCLUDED.review_status, search_tsv = EXCLUDED.search_tsv`,
        [clm.claim_id, clm.subject_id, clm.variant_id ?? null, clm.service_id ?? null, clm.category, clm.predicate, clm.object_value, clm.value_type, clm.event_date ?? null, clm.date_precision, clm.evidence_status, clm.confidence_rationale, clm.review_status, clm.reviewer, JSON.stringify(clm.contradiction_ids || []), tsvText]
      );
      for (const ev of clm.evidence || []) {
        await client.query(
          `INSERT INTO evidence (evidence_id, claim_id, source_id, locator, excerpt)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (evidence_id) DO UPDATE SET locator = EXCLUDED.locator, excerpt = EXCLUDED.excerpt`,
          [ev.evidence_id, clm.claim_id, ev.source_id, ev.locator, ev.excerpt]
        );
      }
    }

    for (const evt of events) {
      await client.query(
        `INSERT INTO timeline_events (event_id, system_id, variant_id, service_id, event_type, event_date, date_precision, title, summary, evidence_status, claim_ids_json, swimlane, milestone_type, milestone_status, publication_date, quantity_json, cost_json, authority_org_id, supplier_org_ids_json, conflict_ids_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16::jsonb,$17::jsonb,$18,$19::jsonb,$20::jsonb)
         ON CONFLICT (event_id) DO UPDATE SET summary = EXCLUDED.summary, milestone_status = EXCLUDED.milestone_status`,
        [evt.event_id, evt.system_id, evt.variant_id ?? null, evt.service_id ?? null, evt.event_type, evt.event_date, evt.date_precision, evt.title, evt.summary, evt.evidence_status, JSON.stringify(evt.claim_ids || []), evt.swimlane ?? null, evt.milestone_type ?? null, evt.milestone_status ?? null, evt.publication_date ?? null, evt.quantity ? JSON.stringify(evt.quantity) : null, evt.cost ? JSON.stringify(evt.cost) : null, evt.authority_org_id ?? null, JSON.stringify(evt.supplier_org_ids || []), JSON.stringify(evt.conflict_ids || [])]
      );
    }

    for (const org of orgData.organisations || []) {
      await client.query(
        `INSERT INTO organisations (org_id, slug, name, org_type, country, summary, roles_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)
         ON CONFLICT (org_id) DO UPDATE SET summary = EXCLUDED.summary, roles_json = EXCLUDED.roles_json`,
        [org.org_id, org.slug, org.name, org.org_type, org.country, org.summary ?? null, JSON.stringify(org.roles || [])]
      );
    }

    for (const g of glossaryData.terms || []) {
      await client.query(
        `INSERT INTO glossary (term_id, term, canonical_term, language_tag, source_language_term, acronym, aliases_json, transliterations_json, definition, context_note, related_term_ids_json, related_system_ids_json, source_evidence_ids_json, translations_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14::jsonb)
         ON CONFLICT (term_id) DO UPDATE SET canonical_term = EXCLUDED.canonical_term, translations_json = EXCLUDED.translations_json, definition = EXCLUDED.definition`,
        [g.term_id, g.term, g.canonical_term, g.language_tag, g.source_language_term ?? null, g.acronym ?? null, JSON.stringify(g.aliases || []), JSON.stringify(g.transliterations || []), g.definition, g.context_note ?? null, JSON.stringify(g.related_term_ids || []), JSON.stringify(g.related_system_ids || []), JSON.stringify(g.source_evidence_ids || []), JSON.stringify(g.translations || [])]
      );
    }

    for (const trl of museumData.trails || []) {
      await client.query(
        `INSERT INTO museum_trails (trail_id, slug, title, subtitle, theme, estimated_minutes, learning_outcomes_json, approval_status, curator, last_reviewed_at, steps_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11::jsonb)
         ON CONFLICT (trail_id) DO UPDATE SET title = EXCLUDED.title, steps_json = EXCLUDED.steps_json, approval_status = EXCLUDED.approval_status`,
        [trl.trail_id, trl.slug, trl.title, trl.subtitle, trl.theme, trl.estimated_minutes, JSON.stringify(trl.learning_outcomes || []), trl.approval_status, trl.curator, trl.last_reviewed_at, JSON.stringify(trl.steps || [])]
      );
    }

    for (const m of media) {
      await client.query(
        `INSERT INTO media_assets (media_id, system_id, variant_id, media_type, evidence_role, title, publisher, canonical_url, embed_url, thumbnail_url, publication_date, event_date, video_duration_seconds, start_seconds, end_seconds, caption, what_it_shows, what_it_does_not_prove, rights_status, attribution, source_id, availability_status, review_status, last_checked_at, depicts, video_file_url, licence_label, image_width, image_height)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)
         ON CONFLICT (media_id) DO UPDATE SET availability_status = EXCLUDED.availability_status, review_status = EXCLUDED.review_status, depicts = EXCLUDED.depicts, video_file_url = EXCLUDED.video_file_url, rights_status = EXCLUDED.rights_status, licence_label = EXCLUDED.licence_label, image_width = EXCLUDED.image_width, image_height = EXCLUDED.image_height`,
        [m.media_id, m.system_id, m.variant_id ?? null, m.media_type, m.evidence_role, m.title, m.publisher, m.canonical_url, m.embed_url ?? null, m.thumbnail_url ?? null, m.publication_date ?? null, m.event_date ?? null, m.video_duration_seconds ?? null, m.start_seconds ?? null, m.end_seconds ?? null, m.caption, m.what_it_shows, m.what_it_does_not_prove, m.rights_status, m.attribution, m.source_id, m.availability_status, m.review_status, m.last_checked_at, m.depicts ?? null, m.video_file_url ?? null, m.licence_label, m.image_width ?? null, m.image_height ?? null]
      );
    }

    for (const l of mediaLinks) {
      await client.query(
        `INSERT INTO media_claim_links (link_id, media_id, claim_id, relation_type, start_seconds, end_seconds, rationale, review_status, reviewer, reviewed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (link_id) DO UPDATE SET review_status = EXCLUDED.review_status`,
        [l.link_id, l.media_id, l.claim_id, l.relation_type, l.start_seconds ?? null, l.end_seconds ?? null, l.rationale, l.review_status, l.reviewer, l.reviewed_at]
      );
    }

    for (const l of lineageEdges) {
      await client.query(
        `INSERT INTO lineage_relationships (relationship_id, from_entity_id, to_entity_id, from_label, to_label, relation_type, valid_from, valid_to, date_precision, relationship_note, evidence_status, confidence_label, claim_ids_json, source_ids_json, conflict_ids_json, review_status, reviewer)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15::jsonb,$16,$17)
         ON CONFLICT (relationship_id) DO UPDATE SET review_status = EXCLUDED.review_status`,
        [l.relationship_id, l.from_entity_id, l.to_entity_id, l.from_label, l.to_label, l.relation_type, l.valid_from ?? null, l.valid_to ?? null, l.date_precision, l.relationship_note, l.evidence_status, l.confidence_label, JSON.stringify(l.claim_ids || []), JSON.stringify(l.source_ids || []), JSON.stringify(l.conflict_ids || []), l.review_status, l.reviewer]
      );
    }

    for (const r of orgRels) {
      await client.query(
        `INSERT INTO organisation_relationships (relationship_id, from_organisation_id, to_organisation_id, relationship_type, from_role, to_role, programme_id, system_id, variant_id, agreement_type, start_date, end_date, date_precision, status, summary, claim_ids_json, source_ids_json, conflict_ids_json, review_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17::jsonb,$18::jsonb,$19)
         ON CONFLICT (relationship_id) DO UPDATE SET status = EXCLUDED.status`,
        [r.relationship_id, r.from_organisation_id, r.to_organisation_id, r.relationship_type, r.from_role, r.to_role, r.programme_id ?? null, r.system_id ?? null, r.variant_id ?? null, r.agreement_type, r.start_date ?? null, r.end_date ?? null, r.date_precision, r.status, r.summary, JSON.stringify(r.claim_ids || []), JSON.stringify(r.source_ids || []), JSON.stringify(r.conflict_ids || []), r.review_status]
      );
    }

    for (const cnf of conflicts) {
      await client.query(
        `INSERT INTO source_conflicts (conflict_id, subject_id, topic, conflict_type, status, nature_of_difference, summary, editorial_disposition, competing_claim_ids_json, source_ids_json, resolution_evidence_ids_json, competing_claims_side_a_json, competing_claims_side_b_json, reviewed_at, reviewer_id, disposition_history_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13::jsonb,$14,$15,$16::jsonb)
         ON CONFLICT (conflict_id) DO UPDATE SET status = EXCLUDED.status, editorial_disposition = EXCLUDED.editorial_disposition, competing_claims_side_a_json = EXCLUDED.competing_claims_side_a_json, competing_claims_side_b_json = EXCLUDED.competing_claims_side_b_json`,
        [cnf.conflict_id, cnf.subject_id, cnf.topic, cnf.conflict_type, cnf.status, cnf.nature_of_difference, cnf.summary, cnf.editorial_disposition, JSON.stringify(cnf.competing_claim_ids || []), JSON.stringify(cnf.source_ids || []), JSON.stringify(cnf.resolution_evidence_ids || []), JSON.stringify(cnf.competing_claims_side_a || {}), JSON.stringify(cnf.competing_claims_side_b || {}), cnf.reviewed_at ?? '', cnf.reviewer_id ?? 'fact_check_editor', JSON.stringify(cnf.disposition_history || [])]
      );
    }

    for (const ctry of countriesData.countries || []) {
      await client.query(
        `INSERT INTO country_profiles (country_id, iso_alpha3, name, slug, region_band, atlas_role, in_coverage_universe, map_point_json, relationship_summary, notes, origin_or_joint_system_ids_json, safe_public_sites_json, last_reviewed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11::jsonb,$12::jsonb,$13)
         ON CONFLICT (country_id) DO UPDATE SET origin_or_joint_system_ids_json = EXCLUDED.origin_or_joint_system_ids_json`,
        [ctry.country_id, ctry.iso_alpha3, ctry.name, ctry.slug, ctry.region_band, ctry.atlas_role, ctry.in_coverage_universe, JSON.stringify(ctry.map_point), ctry.relationship_summary, ctry.notes, JSON.stringify(ctry.origin_or_joint_system_ids || []), JSON.stringify(ctry.safe_public_sites || []), ctry.last_reviewed_at]
      );
    }

    for (const g of researchGaps) {
      await client.query(
        `INSERT INTO research_gaps (gap_id, coverage_universe_id, subject_type, subject_id, country_id, category, decade_start, decade_end, domain, gap_type, batch_status, priority_tier, description, search_log_ids_json, last_reviewed_at, review_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,$16)
         ON CONFLICT (gap_id) DO UPDATE SET description = EXCLUDED.description, priority_tier = EXCLUDED.priority_tier`,
        [g.gap_id, g.coverage_universe_id, g.subject_type, g.subject_id, g.country_id ?? null, g.category ?? null, g.decade_start ?? null, g.decade_end ?? null, g.domain, g.gap_type, g.batch_status, g.priority_tier, g.description, JSON.stringify(g.search_log_ids || []), g.last_reviewed_at, g.review_status]
      );
    }

    for (const rel of releases) {
      await client.query(
        `INSERT INTO dataset_releases (release_id, version, schema_version, created_at, data_cutoff, summary, record_counts_json, excluded_record_counts_json, included_record_ids_sample_json, licence_statement, third_party_rights_caveat, citation_text, changelog_url, approval_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11,$12,$13,$14)
         ON CONFLICT (release_id) DO UPDATE SET summary = EXCLUDED.summary`,
        [rel.release_id, rel.version, rel.schema_version, rel.created_at, rel.data_cutoff, rel.summary, JSON.stringify(rel.record_counts), JSON.stringify(rel.excluded_record_counts), JSON.stringify(rel.included_record_ids_sample), rel.licence_statement, rel.third_party_rights_caveat, rel.citation_text, rel.changelog_url, rel.approval_status]
      );
    }

    await client.query('COMMIT');
    console.log('POSTGRES MIGRATION & SEED COMPLETE.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
