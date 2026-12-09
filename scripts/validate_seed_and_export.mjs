import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const seedDir = path.join(root, 'data', 'seed');
const docsDir = path.join(root, 'docs');

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map((line, idx) => {
    try {
      return JSON.parse(line);
    } catch (err) {
      throw new Error(`Invalid JSONL at ${filePath}:${idx + 1}: ${err.message}`);
    }
  });
}

function csvEscape(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function writeCsv(filePath, headers, rows) {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

const sources = readJsonl(path.join(seedDir, 'sources.jsonl'));
const claims = readJsonl(path.join(seedDir, 'claims.jsonl'));
const events = readJsonl(path.join(seedDir, 'timeline_events.jsonl'));
const media = readJsonl(path.join(seedDir, 'media.jsonl'));
const mediaLinks = readJsonl(path.join(seedDir, 'media_claim_links.jsonl'));
const lineageEdges = readJsonl(path.join(seedDir, 'lineage.jsonl'));
const orgRelationships = readJsonl(path.join(seedDir, 'organisation_relationships.jsonl'));
const conflicts = readJsonl(path.join(seedDir, 'conflicts.jsonl'));
const researchGaps = readJsonl(path.join(seedDir, 'research_gaps.jsonl'));
const releases = readJsonl(path.join(seedDir, 'releases.jsonl'));
const countriesData = JSON.parse(fs.readFileSync(path.join(seedDir, 'countries.json'), 'utf8'));
const glossaryData = JSON.parse(fs.readFileSync(path.join(seedDir, 'glossary.json'), 'utf8'));
const museumData = JSON.parse(fs.readFileSync(path.join(seedDir, 'museum_trails.json'), 'utf8'));
const orgData = JSON.parse(fs.readFileSync(path.join(seedDir, 'organisations.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(seedDir, 'systems.json'), 'utf8'));

const sourceIds = new Set();
for (const s of sources) {
  if (!s.source_id || sourceIds.has(s.source_id)) {
    throw new Error(`Duplicate or missing source_id: ${s.source_id}`);
  }
  if (!s.canonical_url || !s.canonical_url.startsWith('http')) {
    throw new Error(`Invalid canonical_url for ${s.source_id}`);
  }
  if (s.canonical_url.includes('vertexaisearch.cloud.google.com')) {
    throw new Error(`Unresolved redirect URL in ${s.source_id}`);
  }
  if (!s.accessed_date) {
    throw new Error(`Missing accessed_date for ${s.source_id}`);
  }
  sourceIds.add(s.source_id);
}

const systemIds = new Set(catalog.systems.map((s) => s.system_id));
const ALLOWED_SCOPES = new Set(['india_focus', 'global_comparator']);
for (const sys of catalog.systems) {
  if (!sys.schematic_profile || !Array.isArray(sys.schematic_profile.zones) || sys.schematic_profile.zones.length < 4) {
    throw new Error(`System ${sys.system_id} is missing seed-driven schematic_profile zones`);
  }
  const scope = sys.atlas_scope || 'india_focus';
  if (!ALLOWED_SCOPES.has(scope)) {
    throw new Error(`System ${sys.system_id} has invalid atlas_scope ${sys.atlas_scope}`);
  }
  if (scope === 'global_comparator' && Array.isArray(sys.lead_services) && sys.lead_services.length > 0) {
    throw new Error(`Global comparator ${sys.system_id} must not assert Indian Armed Forces lead_services`);
  }
}
const variantIds = new Set(catalog.variants.map((v) => v.variant_id));
const serviceIds = new Set(catalog.services.map((s) => s.service_id));
const orgIds = new Set();
const orgSlugs = new Set();
for (const org of orgData.organisations || []) {
  if (!org.org_id || orgIds.has(org.org_id)) {
    throw new Error(`Duplicate or missing org_id: ${org.org_id}`);
  }
  if (!org.slug || orgSlugs.has(org.slug)) {
    throw new Error(`Duplicate or missing slug on organisation ${org.org_id}`);
  }
  orgIds.add(org.org_id);
  orgSlugs.add(org.slug);
}

const claimMap = new Map();
for (const c of claims) {
  if (!c.claim_id || claimMap.has(c.claim_id)) {
    throw new Error(`Duplicate or missing claim_id: ${c.claim_id}`);
  }
  if (!systemIds.has(c.subject_id)) {
    throw new Error(`Claim ${c.claim_id} references unknown subject_id ${c.subject_id}`);
  }
  if (c.variant_id && !variantIds.has(c.variant_id)) {
    throw new Error(`Claim ${c.claim_id} references unknown variant_id ${c.variant_id}`);
  }
  if (c.service_id && !serviceIds.has(c.service_id)) {
    throw new Error(`Claim ${c.claim_id} references unknown service_id ${c.service_id}`);
  }
  if (c.review_status === 'approved' && (!Array.isArray(c.evidence) || c.evidence.length === 0)) {
    throw new Error(`Approved claim ${c.claim_id} lacks evidence links`);
  }
  for (const ev of c.evidence || []) {
    if (!sourceIds.has(ev.source_id)) {
      throw new Error(`Evidence ${ev.evidence_id} in ${c.claim_id} references missing source ${ev.source_id}`);
    }
    if (!ev.locator || !ev.excerpt) {
      throw new Error(`Evidence ${ev.evidence_id} missing locator or excerpt`);
    }
  }
  claimMap.set(c.claim_id, c);
}

const eventIds = new Set();
for (const e of events) {
  if (!e.event_id || eventIds.has(e.event_id)) {
    throw new Error(`Duplicate or missing event_id: ${e.event_id}`);
  }
  if (!systemIds.has(e.system_id)) {
    throw new Error(`Event ${e.event_id} references unknown system_id ${e.system_id}`);
  }
  if (!Array.isArray(e.claim_ids) || e.claim_ids.length === 0) {
    throw new Error(`Event ${e.event_id} has no claim_ids`);
  }
  for (const cid of e.claim_ids) {
    if (!claimMap.has(cid)) {
      throw new Error(`Event ${e.event_id} references unknown claim_id ${cid}`);
    }
  }
  eventIds.add(e.event_id);
}

const ALLOWED_MEDIA_RELATIONS = new Set([
  'direct_support',
  'contextual_illustration',
  'shows_event_occurrence',
  'contradicts',
  'does_not_establish',
]);

// Enum guards mirror apps/web/src/domain/types.ts (MediaType, MediaEvidenceRole, MediaAvailabilityStatus)
const ALLOWED_MEDIA_TYPES = new Set(['video', 'image', 'diagram', '3d_model', 'document']);
const ALLOWED_MEDIA_EVIDENCE_ROLES = new Set([
  'launch_test',
  'flight_test',
  'exercise',
  'induction',
  'static_display',
  'historical',
  'combat_claim',
  'illustration',
  'other',
]);
const ALLOWED_MEDIA_AVAILABILITY = new Set(['available', 'unavailable', 'link_only']);
const ALLOWED_MEDIA_SUBJECTS = new Set(['launcher', 'command_post', 'fire_control_radar', 'launch_event', 'missile']);
// Slice F9 (B-07): one canonical rights value per media record; the exact licence text lives in licence_label.
const ALLOWED_MEDIA_RIGHTS = new Set(['godl_india', 'goi_press_release', 'public_domain', 'cc0', 'cc_by', 'cc_by_sa', 'youtube_embed']);

const mediaMap = new Map();
for (const m of media) {
  if (!m.media_id || mediaMap.has(m.media_id)) {
    throw new Error(`Duplicate or missing media_id: ${m.media_id}`);
  }
  if (!ALLOWED_MEDIA_TYPES.has(m.media_type)) {
    throw new Error(`Media ${m.media_id} has non-canonical media_type ${m.media_type}`);
  }
  if (!ALLOWED_MEDIA_EVIDENCE_ROLES.has(m.evidence_role)) {
    throw new Error(`Media ${m.media_id} has non-canonical evidence_role ${m.evidence_role}`);
  }
  if (!ALLOWED_MEDIA_AVAILABILITY.has(m.availability_status)) {
    throw new Error(
      `Media ${m.media_id} has non-canonical availability_status ${m.availability_status} (expected available | unavailable | link_only)`
    );
  }
  if (!systemIds.has(m.system_id)) {
    throw new Error(`Media ${m.media_id} references unknown system_id ${m.system_id}`);
  }
  if (m.variant_id && !variantIds.has(m.variant_id)) {
    throw new Error(`Media ${m.media_id} references unknown variant_id ${m.variant_id}`);
  }
  if (!sourceIds.has(m.source_id)) {
    throw new Error(`Media ${m.media_id} references unknown source_id ${m.source_id}`);
  }
  if (!m.canonical_url || !m.canonical_url.startsWith('http')) {
    throw new Error(`Media ${m.media_id} lacks valid HTTP/HTTPS canonical_url`);
  }
  if (m.embed_url && !m.embed_url.startsWith('https://www.youtube-nocookie.com/embed/')) {
    throw new Error(`Media ${m.media_id} uses non-allowlisted embed_url ${m.embed_url}`);
  }
  if (m.video_file_url && !/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/.+\.webm$/.test(m.video_file_url)) {
    throw new Error(`Media ${m.media_id} video_file_url must be a Wikimedia Commons .webm file`);
  }
  if (m.video_file_url && m.media_type !== 'video') {
    throw new Error(`Media ${m.media_id} has a video_file_url but is not a video`);
  }
  if (m.depicts !== undefined && m.depicts !== null && !ALLOWED_MEDIA_SUBJECTS.has(m.depicts)) {
    throw new Error(`Media ${m.media_id} has non-canonical depicts ${m.depicts}`);
  }
  if (!m.rights_status || !m.attribution || !m.what_it_shows || !m.what_it_does_not_prove) {
    throw new Error(`Media ${m.media_id} missing rights, attribution, or provenance boundaries`);
  }
  if (!ALLOWED_MEDIA_RIGHTS.has(m.rights_status)) {
    throw new Error(
      `Media ${m.media_id} has non-canonical rights_status ${m.rights_status} (expected ${[...ALLOWED_MEDIA_RIGHTS].join(' | ')})`
    );
  }
  for (const dim of ['image_width', 'image_height']) {
    if (m[dim] !== undefined && m[dim] !== null && !(Number.isInteger(m[dim]) && m[dim] > 0)) {
      throw new Error(`Media ${m.media_id} has a non-positive ${dim}`);
    }
  }
  if ((m.thumbnail_url || '').startsWith('https://upload.wikimedia.org/') && !(m.image_width && m.image_height)) {
    throw new Error(`Media ${m.media_id} is a Commons file without image_width/image_height (needed for its srcset)`);
  }
  if (typeof m.licence_label !== 'string' || m.licence_label.trim().length < 4) {
    throw new Error(`Media ${m.media_id} needs a licence_label with the exact licence text`);
  }
  if (m.rights_status === 'youtube_embed' && (!m.embed_url || m.video_file_url)) {
    throw new Error(`Media ${m.media_id} is youtube_embed but is not an allowlisted embed-only clip`);
  }
  if (m.rights_status.startsWith('cc_') && !/^CC BY(-SA)? \d/.test(m.licence_label)) {
    throw new Error(`Media ${m.media_id} licence_label must name the CC licence and version`);
  }
  if (
    m.start_seconds !== null &&
    m.start_seconds !== undefined &&
    m.end_seconds !== null &&
    m.end_seconds !== undefined &&
    m.end_seconds < m.start_seconds
  ) {
    throw new Error(`Media ${m.media_id} has invalid timecode range`);
  }
  mediaMap.set(m.media_id, m);
}

const linkIds = new Set();
for (const link of mediaLinks) {
  if (!link.link_id || linkIds.has(link.link_id)) {
    throw new Error(`Duplicate or missing link_id: ${link.link_id}`);
  }
  const med = mediaMap.get(link.media_id);
  const clm = claimMap.get(link.claim_id);
  if (!med) {
    throw new Error(`MediaClaimLink ${link.link_id} references missing media ${link.media_id}`);
  }
  if (!clm) {
    throw new Error(`MediaClaimLink ${link.link_id} references missing claim ${link.claim_id}`);
  }
  if (!ALLOWED_MEDIA_RELATIONS.has(link.relation_type)) {
    throw new Error(`MediaClaimLink ${link.link_id} has invalid relation_type ${link.relation_type}`);
  }
  if (
    link.start_seconds !== null &&
    link.start_seconds !== undefined &&
    link.end_seconds !== null &&
    link.end_seconds !== undefined
  ) {
    if (link.start_seconds < 0 || link.end_seconds < link.start_seconds) {
      throw new Error(`MediaClaimLink ${link.link_id} has invalid timecodes`);
    }
    if (
      typeof med.video_duration_seconds === 'number' &&
      link.end_seconds > med.video_duration_seconds
    ) {
      throw new Error(`MediaClaimLink ${link.link_id} end_seconds exceeds video duration`);
    }
  }
  // Section 17.2A invariant: flight_test / launch_test media cannot directly prove combat or quantitative spec claims
  if (
    (med.evidence_role === 'launch_test' || med.evidence_role === 'flight_test') &&
    link.relation_type === 'direct_support' &&
    (clm.category === 'loss_engagement' ||
      ['range_km', 'dimension_mm', 'mass_kg'].includes(clm.value_type))
  ) {
    throw new Error(
      `MediaClaimLink ${link.link_id} violates anti-inflation rule: flight/launch media cannot direct_support combat or quantitative kinematic claims`
    );
  }
  linkIds.add(link.link_id);
}

const ALLOWED_LINEAGE_TYPES = new Set([
  'variant_of',
  'derived_from',
  'evolved_from',
  'successor_to',
  'predecessor_to',
  'naval_adaptation_of',
  'licensed_derivative_of',
  'technology_transfer_from',
  'shared_programme',
  'related_but_distinct',
]);
const lineageIds = new Set();
for (const edge of lineageEdges) {
  if (!edge.relationship_id || lineageIds.has(edge.relationship_id)) {
    throw new Error(`Duplicate or missing lineage relationship_id: ${edge.relationship_id}`);
  }
  if (!ALLOWED_LINEAGE_TYPES.has(edge.relation_type)) {
    throw new Error(`Lineage edge ${edge.relationship_id} has invalid relation_type ${edge.relation_type}`);
  }
  if (!Array.isArray(edge.claim_ids) || edge.claim_ids.length === 0) {
    throw new Error(`Lineage edge ${edge.relationship_id} lacks claim_ids`);
  }
  for (const cid of edge.claim_ids) {
    if (!claimMap.has(cid)) throw new Error(`Lineage edge ${edge.relationship_id} references unknown claim ${cid}`);
  }
  for (const sid of edge.source_ids || []) {
    if (!sourceIds.has(sid)) throw new Error(`Lineage edge ${edge.relationship_id} references unknown source ${sid}`);
  }
  lineageIds.add(edge.relationship_id);
}

const orgRelIds = new Set();
for (const rel of orgRelationships) {
  if (!rel.relationship_id || orgRelIds.has(rel.relationship_id)) {
    throw new Error(`Duplicate or missing org relationship_id: ${rel.relationship_id}`);
  }
  if (!orgIds.has(rel.from_organisation_id) || !orgIds.has(rel.to_organisation_id)) {
    throw new Error(`Organisation relationship ${rel.relationship_id} references unknown org_id`);
  }
  if (rel.system_id && !systemIds.has(rel.system_id)) {
    throw new Error(`Organisation relationship ${rel.relationship_id} references unknown system_id ${rel.system_id}`);
  }
  for (const cid of rel.claim_ids || []) {
    if (!claimMap.has(cid)) throw new Error(`Organisation relationship ${rel.relationship_id} references unknown claim ${cid}`);
  }
  for (const sid of rel.source_ids || []) {
    if (!sourceIds.has(sid)) throw new Error(`Organisation relationship ${rel.relationship_id} references unknown source ${sid}`);
  }
  orgRelIds.add(rel.relationship_id);
}

const ALLOWED_CONFLICT_TYPES = new Set([
  'date_definition',
  'variant_identity',
  'specification',
  'operator_status',
  'procurement_status',
  'quantity_or_cost',
  'combat_claim',
  'translation',
  'other',
]);
const ALLOWED_CONFLICT_STATUSES = new Set([
  'open',
  'partially_resolved',
  'editorially_resolved',
  'unresolved',
  'superseded',
]);
const conflictIds = new Set();
for (const cnf of conflicts) {
  if (!cnf.conflict_id || conflictIds.has(cnf.conflict_id)) {
    throw new Error(`Duplicate or missing conflict_id: ${cnf.conflict_id}`);
  }
  if (!ALLOWED_CONFLICT_TYPES.has(cnf.conflict_type)) {
    throw new Error(`Conflict ${cnf.conflict_id} has invalid conflict_type ${cnf.conflict_type}`);
  }
  if (!ALLOWED_CONFLICT_STATUSES.has(cnf.status)) {
    throw new Error(`Conflict ${cnf.conflict_id} has invalid status ${cnf.status}`);
  }
  if (!Array.isArray(cnf.competing_claim_ids) || cnf.competing_claim_ids.length === 0) {
    throw new Error(`Conflict ${cnf.conflict_id} lacks competing_claim_ids`);
  }
  for (const cid of cnf.competing_claim_ids) {
    if (!claimMap.has(cid)) {
      throw new Error(`Conflict ${cnf.conflict_id} references unknown claim ${cid}`);
    }
  }
  for (const sid of cnf.source_ids || []) {
    if (!sourceIds.has(sid)) {
      throw new Error(`Conflict ${cnf.conflict_id} references unknown source ${sid}`);
    }
  }
  if (!Array.isArray(cnf.disposition_history) || cnf.disposition_history.length === 0) {
    throw new Error(`Conflict ${cnf.conflict_id} lacks disposition_history audit trail`);
  }
  conflictIds.add(cnf.conflict_id);
}
for (const c of claims) {
  for (const cid of c.contradiction_ids || []) {
    if (!conflictIds.has(cid)) {
      throw new Error(`Claim ${c.claim_id} references unknown conflict ${cid} missing from conflicts.jsonl`);
    }
  }
}

writeCsv(
  path.join(docsDir, 'SOURCE_REGISTER.csv'),
  ['source_id', 'tier', 'source_type', 'title', 'publisher', 'publication_date', 'accessed_date', 'canonical_url', 'syndication_group', 'rights_status', 'notes'],
  sources
);

writeCsv(
  path.join(docsDir, 'CLAIM_REGISTER.csv'),
  ['claim_id', 'subject_id', 'variant_id', 'service_id', 'category', 'predicate', 'object_value', 'event_date', 'date_precision', 'evidence_status', 'review_status', 'source_ids', 'locators', 'contradiction_ids'],
  claims.map((c) => ({
    ...c,
    source_ids: c.evidence.map((e) => e.source_id).join('; '),
    locators: c.evidence.map((e) => `${e.source_id}: ${e.locator}`).join(' | '),
    contradiction_ids: (c.contradiction_ids || []).join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'TIMELINE_EVENTS.csv'),
  ['event_id', 'system_id', 'variant_id', 'service_id', 'swimlane', 'milestone_type', 'milestone_status', 'event_type', 'event_date', 'date_precision', 'publication_date', 'title', 'summary', 'evidence_status', 'claim_ids'],
  events.map((e) => ({
    ...e,
    claim_ids: e.claim_ids.join('; '),
  }))
);

// ---------------------------------------------------------------------------------------------
// Missile types (data/seed/missiles.json): every fact cites an approved claim of the same system
// or a registered source with a locator; proof media must belong to the same system.
// ---------------------------------------------------------------------------------------------
const missileCatalog = JSON.parse(fs.readFileSync(path.join(seedDir, 'missiles.json'), 'utf8'));
const MISSILE_STATUSES = new Set([
  'in_indian_service',
  'indian_trials',
  'reported_indian_service',
  'retired_from_indian_service',
  'cancelled',
  'contracted',
  'planned',
  'family_round_unconfirmed',
  'global_comparator',
]);
const MISSILE_CLASSES = new Set(['manpads', 'short', 'medium', 'long']);
const NUMERIC_FACTS = new Set(['range_km_max', 'altitude_km_max', 'length_mm', 'diameter_mm', 'mass_kg', 'speed_mach', 'warhead_kg']);
const TEXT_FACTS = new Set(['designation', 'stages', 'propulsion', 'guidance', 'note']);
const FACT_STATUSES = new Set(['officially_documented', 'corroborated', 'reported', 'manufacturer_stated']);
const variantSystem = new Map(catalog.variants.map((v) => [v.variant_id, v.system_id]));
const missileIds = new Set();
for (const msl of missileCatalog.missiles) {
  if (!/^msl_[a-z0-9_]+$/.test(msl.missile_id) || missileIds.has(msl.missile_id)) {
    throw new Error(`Duplicate or malformed missile_id ${msl.missile_id}`);
  }
  missileIds.add(msl.missile_id);
  if (!systemIds.has(msl.system_id)) throw new Error(`Missile ${msl.missile_id} references unknown system ${msl.system_id}`);
  if (!Array.isArray(msl.variant_ids) || msl.variant_ids.length === 0) throw new Error(`Missile ${msl.missile_id} lists no variants`);
  for (const vid of msl.variant_ids) {
    if (variantSystem.get(vid) !== msl.system_id) throw new Error(`Missile ${msl.missile_id} variant ${vid} is not a variant of ${msl.system_id}`);
  }
  if (!MISSILE_STATUSES.has(msl.status)) throw new Error(`Missile ${msl.missile_id} has non-canonical status ${msl.status}`);
  if (!MISSILE_CLASSES.has(msl.class_hint)) throw new Error(`Missile ${msl.missile_id} has non-canonical class_hint ${msl.class_hint}`);
  if (!(msl.stages === null || msl.stages === 1 || msl.stages === 2)) throw new Error(`Missile ${msl.missile_id} stages must be null, 1 or 2`);
  if (!msl.summary || msl.summary.length < 20) throw new Error(`Missile ${msl.missile_id} needs a plain-language summary`);
  if (!Array.isArray(msl.facts) || msl.facts.length === 0) throw new Error(`Missile ${msl.missile_id} has no cited facts`);
  for (const f of msl.facts) {
    if (!FACT_STATUSES.has(f.evidence_status)) throw new Error(`Missile ${msl.missile_id} fact ${f.key} has non-canonical evidence_status ${f.evidence_status}`);
    if (NUMERIC_FACTS.has(f.key)) {
      if (typeof f.value !== 'number' || !(f.value > 0)) throw new Error(`Missile ${msl.missile_id} numeric fact ${f.key} needs a positive value`);
    } else if (TEXT_FACTS.has(f.key)) {
      if (!f.value_text) throw new Error(`Missile ${msl.missile_id} text fact ${f.key} needs value_text`);
    } else {
      throw new Error(`Missile ${msl.missile_id} has non-canonical fact key ${f.key}`);
    }
    if (f.claim_id) {
      const clm = claimMap.get(f.claim_id);
      if (!clm) throw new Error(`Missile ${msl.missile_id} fact cites unknown claim ${f.claim_id}`);
      if (clm.subject_id !== msl.system_id) throw new Error(`Missile ${msl.missile_id} fact cites claim ${f.claim_id} of another system`);
      if (clm.review_status !== 'approved') throw new Error(`Missile ${msl.missile_id} fact cites unapproved claim ${f.claim_id}`);
    } else {
      if (!sourceIds.has(f.source_id)) throw new Error(`Missile ${msl.missile_id} fact ${f.key} cites unknown source ${f.source_id}`);
      if (!f.locator) throw new Error(`Missile ${msl.missile_id} fact ${f.key} lacks a locator`);
    }
  }
  for (const mid of msl.media_ids || []) {
    const med = mediaMap.get(mid);
    if (!med) throw new Error(`Missile ${msl.missile_id} references unknown media ${mid}`);
    if (med.system_id !== msl.system_id) throw new Error(`Missile ${msl.missile_id} media ${mid} belongs to another system`);
    if (med.review_status !== 'approved') throw new Error(`Missile ${msl.missile_id} media ${mid} is not approved`);
  }
}
writeCsv(
  path.join(docsDir, 'MISSILE_REGISTER.csv'),
  ['missile_id', 'system_id', 'name', 'designation', 'status', 'class_hint', 'stages', 'variant_ids', 'fact_count', 'range_km_max', 'altitude_km_max', 'media_count'],
  missileCatalog.missiles.map((m) => ({
    ...m,
    variant_ids: m.variant_ids.join('; '),
    fact_count: m.facts.length,
    range_km_max: m.facts.find((f) => f.key === 'range_km_max')?.value ?? '',
    altitude_km_max: m.facts.find((f) => f.key === 'altitude_km_max')?.value ?? '',
    media_count: (m.media_ids || []).length,
  }))
);

// ---------------------------------------------------------------------------------------------
// Airframe specs (data/seed/airframes.json, Slice F11): the exterior configuration of a missile
// type, for the procedural 3D exhibit, the 2D profile and the launch simulator. Every spec states
// its basis: a registered source, or an approved photograph of the same system it was read from.
// Length and diameter are never stored here; they come from the missile type's cited facts.
// ---------------------------------------------------------------------------------------------
const airframeFile = path.join(seedDir, 'airframes.json');
const airframes = fs.existsSync(airframeFile) ? JSON.parse(fs.readFileSync(airframeFile, 'utf8')).airframes : [];
const AIRFRAME_NOSES = new Set(['ogive', 'cone', 'blunt', 'dome', 'spike']);
const AIRFRAME_SURFACES = new Set(['nose_vane', 'canard', 'wing', 'fin', 'strake', 'tail', 'booster_fin']);
const AIRFRAME_PAINTS = new Set(['white', 'offwhite', 'light_grey', 'grey', 'olive', 'green_grey', 'sand', 'dark_grey', 'black', 'terracotta', 'red', 'yellow', 'slate', 'bronze', 'metal']);
const AIRFRAME_METHODS = new Set(['rail', 'canister', 'tube', 'twin_arm', 'vls_cell', 'vertical']);
const AIRFRAME_IGNITION = new Set(['hot', 'cold', 'eject', 'unstated']);
const AIRFRAME_PARTS = new Set(['dimensions', 'profile', 'nose', 'surfaces', 'intakes', 'paint', 'launch']);
const missileById = new Map(missileCatalog.missiles.map((m) => [m.missile_id, m]));
const airframeIds = new Set();
const inUnit = (v) => typeof v === 'number' && v >= 0 && v <= 1;
for (const a of airframes) {
  const where = `Airframe ${a.missile_id}`;
  const msl = missileById.get(a.missile_id);
  if (!msl) throw new Error(`${where} references unknown missile type`);
  if (airframeIds.has(a.missile_id)) throw new Error(`${where} is listed twice`);
  airframeIds.add(a.missile_id);
  if (!Array.isArray(a.profile) || a.profile.length < 2) throw new Error(`${where} needs at least two profile stations`);
  let prev = -1;
  for (const st of a.profile) {
    if (!Array.isArray(st) || st.length !== 2 || !inUnit(st[0]) || !(st[1] > 0 && st[1] <= 3)) throw new Error(`${where} has a malformed profile station ${JSON.stringify(st)}`);
    if (st[0] < prev) throw new Error(`${where} profile stations must not go backwards`);
    prev = st[0];
  }
  const noseBase = a.profile[a.profile.length - 1][0];
  if (a.profile[0][0] !== 0 || !(noseBase > 0.5 && noseBase < 1)) throw new Error(`${where} profile must start at 0 and end at a nose base between 0.5 and 1`);
  if (!AIRFRAME_NOSES.has(a.nose?.kind)) throw new Error(`${where} has non-canonical nose kind ${a.nose?.kind}`);
  if (a.nose.bluntness !== undefined && !(a.nose.bluntness > 0 && a.nose.bluntness <= 1)) throw new Error(`${where} nose bluntness must be in (0, 1]`);
  if (a.booster && !(a.booster.to > 0 && a.booster.to < noseBase)) throw new Error(`${where} booster must end before the nose`);
  if (msl.stages === 2 && !a.booster) throw new Error(`${where}: the missile type documents two stages but the airframe has no booster`);
  if (msl.stages === 1 && a.booster) throw new Error(`${where}: the missile type documents one stage but the airframe has a booster`);
  if (!Array.isArray(a.surfaces) || a.surfaces.length === 0) throw new Error(`${where} lists no surfaces`);
  for (const s of a.surfaces) {
    if (!AIRFRAME_SURFACES.has(s.kind)) throw new Error(`${where} has non-canonical surface kind ${s.kind}`);
    if (!(Number.isInteger(s.count) && s.count >= 1 && s.count <= 8)) throw new Error(`${where} ${s.kind} count must be 1–8`);
    if (!(s.rollDeg >= 0 && s.rollDeg < 360)) throw new Error(`${where} ${s.kind} roll must be 0–360°`);
    if (!inUnit(s.at) || !(s.root > 0) || s.at + s.root > 1.0001) throw new Error(`${where} ${s.kind} must lie within the airframe`);
    if (!(s.taper >= 0 && s.taper <= 1.5) || !(s.span > 0 && s.span <= 4) || !(s.sweepDeg >= 0 && s.sweepDeg <= 85)) {
      throw new Error(`${where} ${s.kind} has an implausible planform`);
    }
    if (s.kind === 'booster_fin' && !(a.booster && s.at + s.root / 2 < a.booster.to)) throw new Error(`${where} booster fins must sit on the booster`);
  }
  if (a.intakes) {
    const i = a.intakes;
    if (!(Number.isInteger(i.count) && i.count >= 1 && i.count <= 8) || !inUnit(i.from) || !inUnit(i.to) || !(i.from < i.to) || !(i.height > 0) || !(i.width > 0)) {
      throw new Error(`${where} has malformed intakes`);
    }
  }
  if (!(a.nozzle?.exit > 0 && a.nozzle.exit <= 2) || !(a.nozzle.length >= 0)) throw new Error(`${where} has a malformed nozzle`);
  const paints = [a.paint?.body, a.paint?.nose, a.paint?.booster, a.paint?.surfaces, ...(a.paint?.bands ?? []).map((b) => b.paint)].filter(Boolean);
  for (const p of paints) if (!AIRFRAME_PAINTS.has(p)) throw new Error(`${where} has non-canonical paint ${p}`);
  if (!AIRFRAME_METHODS.has(a.launch?.method) || !AIRFRAME_IGNITION.has(a.launch?.ignition)) throw new Error(`${where} has a non-canonical launch method or ignition`);
  if (a.launch.container && !(a.launch.container.length >= 1 && a.launch.container.diameter >= 1)) throw new Error(`${where} container must enclose the round`);
  if (a.launch.rounds !== undefined && !(Number.isInteger(a.launch.rounds) && a.launch.rounds >= 1 && a.launch.rounds <= 16)) throw new Error(`${where} launcher rounds must be 1–16`);
  if (a.launch.smoke !== undefined && !['standard', 'reduced'].includes(a.launch.smoke)) throw new Error(`${where} smoke must be standard or reduced`);
  if ((a.launch.rounds || a.launch.smoke) && !a.basis.some((x) => x.part === 'launch')) throw new Error(`${where} states a launcher load or smoke without a launch basis`);
  if (!Array.isArray(a.basis) || a.basis.length === 0) throw new Error(`${where} states no basis`);
  for (const b of a.basis) {
    if (!AIRFRAME_PARTS.has(b.part)) throw new Error(`${where} basis has non-canonical part ${b.part}`);
    if (b.kind === 'source') {
      if (!sourceIds.has(b.ref)) throw new Error(`${where} basis cites unknown source ${b.ref}`);
    } else if (b.kind === 'photo') {
      // An approved photograph of the same system, or a registered image source (e.g. a Commons file).
      const med = mediaMap.get(b.ref);
      const img = sources.find((s) => s.source_id === b.ref);
      if (med) {
        if (med.system_id !== msl.system_id) throw new Error(`${where} basis photograph ${b.ref} belongs to another system`);
        if (med.review_status !== 'approved' || med.media_type !== 'image') throw new Error(`${where} basis ${b.ref} is not an approved photograph`);
      } else if (!img || !/image$/.test(img.source_type)) {
        throw new Error(`${where} basis names unknown photograph ${b.ref}`);
      }
    } else {
      throw new Error(`${where} basis kind must be source or photo`);
    }
  }
  const sourced = a.basis.some((b) => b.kind === 'source' && (b.part === 'surfaces' || b.part === 'profile'));
  if (a.confidence === 'documented' ? !sourced : a.confidence !== 'photo_read') {
    throw new Error(`${where} confidence must be documented (with a cited source for its profile or surfaces) or photo_read`);
  }
}

// Slice S2: every missile type has a researched airframe or a stated reason why none is published.
{
  const doc = fs.existsSync(airframeFile) ? JSON.parse(fs.readFileSync(airframeFile, 'utf8')) : { not_published: [] };
  const unpublished = new Set();
  for (const u of doc.not_published ?? []) {
    const where = `Unpublished airframe ${u.missile_id}`;
    if (!missileById.has(u.missile_id)) throw new Error(`${where} references unknown missile type`);
    if (airframeIds.has(u.missile_id)) throw new Error(`${where} also has an airframe`);
    if (unpublished.has(u.missile_id)) throw new Error(`${where} is listed twice`);
    if (!u.reason || !Array.isArray(u.searched) || u.searched.length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(u.checked_on || '')) {
      throw new Error(`${where} must state a reason, what was searched and checked_on`);
    }
    unpublished.add(u.missile_id);
  }
  const uncovered = missileCatalog.missiles.filter((m) => !airframeIds.has(m.missile_id) && !unpublished.has(m.missile_id)).map((m) => m.missile_id);
  if (uncovered.length) throw new Error(`Missile types with neither an airframe nor a stated reason: ${uncovered.join(', ')}`);
  console.log(`Airframes: ${airframeIds.size} researched, ${unpublished.size} not published (reasons stated)`);
}

// ---------------------------------------------------------------------------------------------
// Service finishes (data/seed/service_finishes.json, Slice S1): how a service paints a system's
// launcher and, where visible, its missile, read from approved photographs of the same system.
// No photograph, no finish; missile paint applies only to missile types of the same system.
// ---------------------------------------------------------------------------------------------
{
  const finishFile = path.join(seedDir, 'service_finishes.json');
  const finishes = fs.existsSync(finishFile) ? JSON.parse(fs.readFileSync(finishFile, 'utf8')).finishes : [];
  const SERVICES = new Set(['svc_army', 'svc_iaf', 'svc_navy']);
  const LAUNCHER_COLOURS = new Set(['olive_drab', 'field_green', 'earth_brown', 'black', 'bright_green', 'naval_grey']);
  const systemIdSet = systemIds;
  const finishIds = new Set();
  for (const f of finishes) {
    const where = `Service finish ${f.finish_id}`;
    if (!/^fin_[a-z0-9_]+$/.test(f.finish_id || '')) throw new Error(`${where} needs an id of the form fin_*`);
    if (finishIds.has(f.finish_id)) throw new Error(`${where} is listed twice`);
    finishIds.add(f.finish_id);
    if (!systemIdSet.has(f.system_id)) throw new Error(`${where} references unknown system ${f.system_id}`);
    if (!SERVICES.has(f.service_id)) throw new Error(`${where} has non-canonical service ${f.service_id}`);
    if (!Array.isArray(f.missile_ids)) throw new Error(`${where} needs missile_ids (empty when no round is visible)`);
    for (const id of f.missile_ids) {
      const msl = missileById.get(id);
      if (!msl || msl.system_id !== f.system_id) throw new Error(`${where} missile ${id} is not a missile type of ${f.system_id}`);
    }
    if (f.missile) {
      if (f.missile_ids.length === 0) throw new Error(`${where} states missile paint without naming the missile types seen`);
      for (const p of Object.values(f.missile)) if (!AIRFRAME_PAINTS.has(p)) throw new Error(`${where} has non-canonical missile paint ${p}`);
    } else if (f.missile_ids.length > 0) {
      throw new Error(`${where} names missile types but records no missile paint`);
    }
    const l = f.launcher;
    if (!l || !['solid', 'disruptive'].includes(l.pattern)) throw new Error(`${where} launcher pattern must be solid or disruptive`);
    if (!Array.isArray(l.colours) || l.colours.length === 0 || l.colours.some((c) => !LAUNCHER_COLOURS.has(c))) throw new Error(`${where} has non-canonical launcher colours`);
    if (l.pattern === 'solid' && l.colours.length !== 1) throw new Error(`${where} a solid finish has exactly one colour`);
    if (l.pattern === 'disruptive' && l.colours.length < 2) throw new Error(`${where} a disruptive finish needs at least two colours`);
    if (l.frame !== undefined && !LAUNCHER_COLOURS.has(l.frame)) throw new Error(`${where} has a non-canonical frame colour`);
    if (!Array.isArray(f.basis) || f.basis.length === 0) throw new Error(`${where} cites no photograph`);
    for (const b of f.basis) {
      const med = mediaMap.get(b.ref);
      if (b.kind !== 'photo' || !med) throw new Error(`${where} basis must name an approved photograph (${b.ref})`);
      if (med.system_id !== f.system_id) throw new Error(`${where} basis photograph ${b.ref} belongs to another system`);
      if (med.review_status !== 'approved' || med.media_type !== 'image') throw new Error(`${where} basis ${b.ref} is not an approved photograph`);
    }
    if (f.confidence !== 'photo_read') throw new Error(`${where} confidence must be photo_read`);
    if (!f.seen || !f.not_shown || !/^\d{4}-\d{2}-\d{2}$/.test(f.read_at || '')) throw new Error(`${where} must state what is seen, what is not shown, and read_at`);
  }
  console.log(`Service finishes: ${finishes.length} validated`);
}

// ---------------------------------------------------------------------------------------------
// Land-launcher chassis (data/seed/launchers.json, realism slice S3): read from an approved
// photograph of the same system, or named by one of the system's own variant launcher texts.
// ---------------------------------------------------------------------------------------------
{
  const file = path.join(seedDir, 'launchers.json');
  const launchers = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).launchers : [];
  const seen = new Set();
  const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  for (const l of launchers) {
    const where = `Launcher ${l.system_id}`;
    if (!systemIds.has(l.system_id)) throw new Error(`${where} references unknown system`);
    if (seen.has(l.system_id)) throw new Error(`${where} is listed twice`);
    seen.add(l.system_id);
    if (l.chassis === 'wheeled') { if (!isInt(l.axles, 2, 6)) throw new Error(`${where} wheeled chassis needs 2–6 axles`); }
    else if (l.chassis === 'tracked') { if (!isInt(l.road_wheels, 4, 8)) throw new Error(`${where} tracked chassis needs 4–8 road wheels a side`); }
    else if (l.chassis === 'semi_trailer') {
      if (!isInt(l.axles, 1, 4)) throw new Error(`${where} semi-trailer needs 1–4 trailer axles`);
      if (l.tractor_axles !== null && !isInt(l.tractor_axles, 2, 5)) throw new Error(`${where} tractor axles must be 2–5 or null (unhitched)`);
    } else if (l.chassis !== 'fixed') throw new Error(`${where} has non-canonical chassis ${l.chassis}`);
    if (!Array.isArray(l.basis) || l.basis.length === 0) throw new Error(`${where} states no basis`);
    for (const b of l.basis) {
      if (b.kind === 'photo') {
        const med = mediaMap.get(b.ref);
        if (!med || med.system_id !== l.system_id || med.review_status !== 'approved' || med.media_type !== 'image') throw new Error(`${where} basis ${b.ref} is not an approved photograph of this system`);
      } else if (b.kind === 'variant') {
        const texts = catalog.variants.filter((v) => v.system_id === l.system_id).map((v) => v.launcher_type);
        if (!texts.includes(b.ref)) throw new Error(`${where} basis quotes launcher text not found in its variants: ${b.ref}`);
      } else throw new Error(`${where} basis kind must be photo or variant`);
    }
    const hasPhoto = l.basis.some((b) => b.kind === 'photo');
    if (l.confidence !== (hasPhoto ? 'photo_read' : 'launcher_text')) throw new Error(`${where} confidence must be photo_read with a photograph, launcher_text without`);
    if (!hasPhoto && l.chassis === 'wheeled' && l.axles_documented !== false) throw new Error(`${where} axle count without a photograph must be marked axles_documented: false`);
    if (!l.seen || !/^\d{4}-\d{2}-\d{2}$/.test(l.read_at || '')) throw new Error(`${where} must state what is seen and read_at`);
  }
  console.log(`Launchers: ${launchers.length} validated`);
}

// ---------------------------------------------------------------------------------------------
// Platform archetypes (data/seed/platforms.json, P2-3): systems without a photographed land
// launcher are drawn on a generic hull, operator or rig. A ship class needs an approved claim of
// the same system; every record quotes its basis.
// ---------------------------------------------------------------------------------------------
{
  const file = path.join(seedDir, 'platforms.json');
  const platforms = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).platforms : [];
  const ARCHETYPES = new Set(['destroyer', 'frigate', 'corvette', 'warship_unspecified', 'operator', 'test_rig', 'ground_launcher_unspecified']);
  const SHIPS = new Set(['destroyer', 'frigate', 'corvette']);
  const seen = new Set();
  for (const p of platforms) {
    const where = `Platform ${p.system_id}`;
    if (!systemIds.has(p.system_id)) throw new Error(`${where} references unknown system`);
    if (seen.has(p.system_id)) throw new Error(`${where} is listed twice`);
    seen.add(p.system_id);
    if (!ARCHETYPES.has(p.archetype)) throw new Error(`${where} has non-canonical archetype ${p.archetype}`);
    if (!Array.isArray(p.basis) || p.basis.length === 0) throw new Error(`${where} states no basis`);
    for (const b of p.basis) {
      if (b.kind === 'claim') {
        const c = claimMap.get(b.ref);
        if (!c || c.subject_id !== p.system_id || c.review_status !== 'approved') throw new Error(`${where} basis ${b.ref} is not an approved claim of this system`);
      } else if (b.kind === 'variant') {
        const texts = catalog.variants.filter((v) => v.system_id === p.system_id).map((v) => v.launcher_type);
        if (!texts.includes(b.ref)) throw new Error(`${where} basis quotes launcher text not found in its variants: ${b.ref}`);
      } else throw new Error(`${where} basis kind must be claim or variant`);
    }
    if (SHIPS.has(p.archetype) && !p.basis.some((b) => b.kind === 'claim')) throw new Error(`${where} names a ship class without a claim`);
    if (!p.note || !/^\d{4}-\d{2}-\d{2}$/.test(p.read_at || '')) throw new Error(`${where} must state a note and read_at`);
  }
  console.log(`Platforms: ${platforms.length} validated`);
}

// ---------------------------------------------------------------------------------------------
// 3D asset register (docs/3D_ASSET_REGISTER.csv, Slice F12): every row has exactly the header's
// columns (an unquoted comma once shifted ten rows' provenance text into the wrong fields).
// ---------------------------------------------------------------------------------------------
{
  const csvFields = (line) => {
    let n = 1;
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') {
        if (quoted && line[i + 1] === '"') i++;
        else quoted = !quoted;
      } else if (line[i] === ',' && !quoted) n++;
    }
    return n;
  };
  const register = fs.readFileSync(path.join(docsDir, '3D_ASSET_REGISTER.csv'), 'utf8').trim().split(/\r?\n/);
  const width = csvFields(register[0]);
  register.slice(1).forEach((line, i) => {
    if (csvFields(line) !== width) throw new Error(`3D_ASSET_REGISTER.csv row ${i + 2} has ${csvFields(line)} columns; the header has ${width}`);
  });
}

// ---------------------------------------------------------------------------------------------
// Launch audio (data/seed/launch_audio.json): what each Commons launch clip's soundtrack carries,
// measured by signal analysis. Only 'natural' clips may be offered as original launch sound.
// ---------------------------------------------------------------------------------------------
const launchAudio = JSON.parse(fs.readFileSync(path.join(seedDir, 'launch_audio.json'), 'utf8'));
const AUDIO_KINDS = new Set(['natural', 'music', 'unverified']);
const missileSystemOf = new Map(missileCatalog.missiles.map((m) => [m.missile_id, m.system_id]));
const recordingIds = new Set();
for (const rec of launchAudio.recordings) {
  if (!/^rec_[a-z0-9_]+$/.test(rec.recording_id) || recordingIds.has(rec.recording_id)) {
    throw new Error(`Duplicate or malformed recording_id ${rec.recording_id}`);
  }
  recordingIds.add(rec.recording_id);
  const med = mediaMap.get(rec.media_id);
  if (!med) throw new Error(`Recording ${rec.recording_id} references unknown media ${rec.media_id}`);
  if (med.system_id !== rec.system_id) throw new Error(`Recording ${rec.recording_id} media ${rec.media_id} belongs to another system`);
  if (med.review_status !== 'approved' || med.availability_status !== 'available') {
    throw new Error(`Recording ${rec.recording_id} media ${rec.media_id} must be approved and available`);
  }
  if (med.media_type !== 'video' || !/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/.+\.webm$/.test(med.video_file_url || '')) {
    throw new Error(`Recording ${rec.recording_id} must point at a Commons WebM video`);
  }
  if (!AUDIO_KINDS.has(rec.audio)) throw new Error(`Recording ${rec.recording_id} has non-canonical audio ${rec.audio}`);
  if (!Array.isArray(rec.missile_ids)) throw new Error(`Recording ${rec.recording_id} needs a missile_ids array (may be empty)`);
  for (const mid of rec.missile_ids) {
    if (missileSystemOf.get(mid) !== rec.system_id) throw new Error(`Recording ${rec.recording_id} missile ${mid} is not a missile type of ${rec.system_id}`);
  }
  if (rec.audio === 'natural') {
    if (typeof rec.launch_at_s !== 'number' || rec.launch_at_s < 0) throw new Error(`Natural recording ${rec.recording_id} needs launch_at_s`);
    if (med.video_duration_seconds && rec.launch_at_s > med.video_duration_seconds) {
      throw new Error(`Recording ${rec.recording_id} launch_at_s ${rec.launch_at_s} is beyond the ${med.video_duration_seconds} s clip`);
    }
  } else if (rec.launch_at_s !== null) {
    throw new Error(`Recording ${rec.recording_id}: launch_at_s is set only for natural sound`);
  }
  if (!rec.evidence || rec.evidence.length < 40) throw new Error(`Recording ${rec.recording_id} needs its measurement evidence`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rec.measured_at || '')) throw new Error(`Recording ${rec.recording_id} needs an ISO measured_at date`);
}
writeCsv(
  path.join(docsDir, 'LAUNCH_AUDIO_REGISTER.csv'),
  ['recording_id', 'media_id', 'system_id', 'missile_ids', 'audio', 'launch_at_s', 'measured_at', 'rights_status', 'licence_label', 'video_file_url', 'evidence'],
  launchAudio.recordings.map((r) => ({
    ...r,
    missile_ids: r.missile_ids.join('; '),
    launch_at_s: r.launch_at_s ?? '',
    rights_status: mediaMap.get(r.media_id).rights_status,
    licence_label: mediaMap.get(r.media_id).licence_label,
    video_file_url: mediaMap.get(r.media_id).video_file_url,
  }))
);

writeCsv(
  path.join(docsDir, 'MEDIA_REGISTER.csv'),
  ['media_id', 'system_id', 'variant_id', 'media_type', 'evidence_role', 'depicts', 'video_file_url', 'title', 'publisher', 'publication_date', 'event_date', 'canonical_url', 'embed_url', 'rights_status', 'licence_label', 'source_id', 'availability_status', 'review_status', 'last_checked_at'],
  media
);

writeCsv(
  path.join(docsDir, 'LINEAGE_REGISTER.csv'),
  ['relationship_id', 'from_entity_id', 'to_entity_id', 'relation_type', 'valid_from', 'valid_to', 'evidence_status', 'confidence_label', 'review_status', 'claim_ids', 'source_ids', 'conflict_ids'],
  lineageEdges.map((l) => ({
    ...l,
    claim_ids: (l.claim_ids || []).join('; '),
    source_ids: (l.source_ids || []).join('; '),
    conflict_ids: (l.conflict_ids || []).join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'INDUSTRY_RELATIONSHIPS.csv'),
  ['relationship_id', 'from_organisation_id', 'to_organisation_id', 'relationship_type', 'from_role', 'to_role', 'system_id', 'agreement_type', 'start_date', 'end_date', 'status', 'review_status', 'claim_ids'],
  orgRelationships.map((r) => ({
    ...r,
    claim_ids: (r.claim_ids || []).join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'CONFLICT_REGISTER.csv'),
  ['conflict_id', 'subject_id', 'topic', 'conflict_type', 'status', 'nature_of_difference', 'competing_claim_ids', 'source_ids', 'reviewed_at', 'reviewer_id'],
  conflicts.map((c) => ({
    ...c,
    competing_claim_ids: (c.competing_claim_ids || []).join('; '),
    source_ids: (c.source_ids || []).join('; '),
  }))
);

const ALLOWED_GAP_TYPES = new Set([
  'not_yet_researched',
  'no_accessible_primary_source',
  'source_conflict',
  'media_unavailable',
  'identity_uncertain',
  'translation_needed',
  'rights_blocked',
  'public_information_limited',
  'other',
]);
const universe = countriesData.coverage_universe;
const countryIds = new Set((countriesData.countries || []).map((c) => c.country_id));
if (!universe || !universe.coverage_universe_id) {
  throw new Error('Missing coverage_universe definition in data/seed/countries.json');
}
for (const c of countriesData.countries || []) {
  for (const sid of c.origin_or_joint_system_ids || []) {
    if (!systemIds.has(sid)) {
      throw new Error(`Country ${c.country_id} references unknown system ${sid}`);
    }
  }
}
const gapIds = new Set();
for (const g of researchGaps) {
  if (!g.gap_id || gapIds.has(g.gap_id)) {
    throw new Error(`Duplicate or missing gap_id: ${g.gap_id}`);
  }
  if (g.coverage_universe_id !== universe.coverage_universe_id) {
    throw new Error(`ResearchGap ${g.gap_id} references unknown universe ${g.coverage_universe_id}`);
  }
  if (!ALLOWED_GAP_TYPES.has(g.gap_type)) {
    throw new Error(`ResearchGap ${g.gap_id} has invalid gap_type ${g.gap_type}`);
  }
  if (g.country_id && !countryIds.has(g.country_id)) {
    throw new Error(`ResearchGap ${g.gap_id} references unknown country_id ${g.country_id}`);
  }
  gapIds.add(g.gap_id);
}
const releaseIds = new Set();
for (const rel of releases) {
  if (!rel.release_id || releaseIds.has(rel.release_id)) {
    throw new Error(`Duplicate or missing release_id: ${rel.release_id}`);
  }
  if (!rel.licence_statement || !rel.third_party_rights_caveat) {
    throw new Error(`DatasetRelease ${rel.release_id} missing licence/rights separation disclosures`);
  }
  releaseIds.add(rel.release_id);
}

// Slice F9 (B-08): export digests are frozen at publication in data/seed/release_manifests/.
// Releases published from this slice on must ship one; a manifest is checked against its own digest.
const FROZEN_FROM = '2026-12-01';
const manifestDir = path.join(seedDir, 'release_manifests');
const manifestFiles = fs.existsSync(manifestDir) ? fs.readdirSync(manifestDir).filter((f) => f.endsWith('.json')) : [];
const frozenReleaseIds = new Set();
for (const f of manifestFiles) {
  const manifest = JSON.parse(fs.readFileSync(path.join(manifestDir, f), 'utf8'));
  if (`${manifest.release_id}.json` !== f) throw new Error(`Release manifest ${f} must be named after its release_id`);
  if (!releaseIds.has(manifest.release_id)) throw new Error(`Release manifest ${f} has no release record`);
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) throw new Error(`Release manifest ${f} lists no files`);
  for (const file of manifest.files) {
    if (!/^[a-f0-9]{64}$/.test(file.sha256 || '')) throw new Error(`Release manifest ${f} has a malformed digest for ${file.dataset}.${file.format}`);
  }
  const canonical = JSON.stringify(
    manifest.files
      .map((x) => ({ dataset: x.dataset, format: x.format, record_count: x.record_count, sha256: x.sha256 }))
      .sort((a, b) => `${a.dataset}.${a.format}`.localeCompare(`${b.dataset}.${b.format}`))
  );
  if (createHash('sha256').update(canonical, 'utf8').digest('hex') !== manifest.manifest_sha256) {
    throw new Error(`Release manifest ${f} was edited after it was frozen (manifest_sha256 mismatch)`);
  }
  frozenReleaseIds.add(manifest.release_id);
}
for (const rel of releases) {
  if (String(rel.created_at).slice(0, 10) >= FROZEN_FROM && !frozenReleaseIds.has(rel.release_id)) {
    throw new Error(`DatasetRelease ${rel.release_id} was published without frozen checksums: run pnpm release:freeze`);
  }
}

const ALLOWED_TRANSLATION_STATES = new Set(['machine_draft', 'human_reviewed', 'approved', 'rejected']);
const termIds = new Set();
for (const g of glossaryData.terms || []) {
  if (!g.term_id || termIds.has(g.term_id)) {
    throw new Error(`Duplicate or missing glossary term_id: ${g.term_id}`);
  }
  if (!g.canonical_term || !g.definition) {
    throw new Error(`Glossary term ${g.term_id} missing canonical_term or definition`);
  }
  for (const sid of g.related_system_ids || []) {
    if (!systemIds.has(sid)) {
      throw new Error(`Glossary term ${g.term_id} references unknown system_id ${sid}`);
    }
  }
  for (const srcId of g.source_evidence_ids || []) {
    if (!sourceIds.has(srcId)) {
      throw new Error(`Glossary term ${g.term_id} references unknown source_id ${srcId}`);
    }
  }
  for (const tr of g.translations || []) {
    if (!ALLOWED_TRANSLATION_STATES.has(tr.status)) {
      throw new Error(`Glossary term ${g.term_id} has invalid translation status ${tr.status}`);
    }
    if (!tr.language_tag || !tr.term || !tr.definition) {
      throw new Error(`Glossary term ${g.term_id} translation incomplete`);
    }
    if ((tr.status === 'approved' || tr.status === 'human_reviewed') && !tr.translator_or_reviewer) {
      throw new Error(`Approved/human_reviewed translation on ${g.term_id} (${tr.language_tag}) requires translator_or_reviewer`);
    }
  }
  termIds.add(g.term_id);
}

const trailIds = new Set();
const trailMediaIds = new Set(media.map((m) => m.media_id));
const trailConflictIds = new Set(conflicts.map((c) => c.conflict_id));
const trailEventIds = new Set(events.map((e) => e.event_id));
for (const trl of museumData.trails || []) {
  if (!trl.trail_id || trailIds.has(trl.trail_id)) {
    throw new Error(`Duplicate or missing trail_id: ${trl.trail_id}`);
  }
  if (!Array.isArray(trl.steps) || trl.steps.length === 0) {
    throw new Error(`MuseumTrail ${trl.trail_id} has zero curated steps`);
  }
  for (const step of trl.steps) {
    if (!systemIds.has(step.system_id)) {
      throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown system ${step.system_id}`);
    }
    if (step.variant_id && !variantIds.has(step.variant_id)) {
      throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown variant ${step.variant_id}`);
    }
    for (const cid of step.claim_ids || []) {
      const clm = claimMap.get(cid);
      if (!clm || clm.review_status !== 'approved') {
        throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unapproved/unknown claim ${cid}`);
      }
    }
    if (step.event_id && !trailEventIds.has(step.event_id)) {
      throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown event ${step.event_id}`);
    }
    if (step.media_id && !trailMediaIds.has(step.media_id)) {
      throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown media ${step.media_id}`);
    }
    if (step.conflict_id && !trailConflictIds.has(step.conflict_id)) {
      throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown conflict ${step.conflict_id}`);
    }
    for (const tid of step.glossary_term_ids || []) {
      if (!termIds.has(tid)) {
        throw new Error(`MuseumTrail ${trl.trail_id} step ${step.step_id} references unknown glossary term ${tid}`);
      }
    }
  }
  trailIds.add(trl.trail_id);
}

writeCsv(
  path.join(docsDir, 'COUNTRY_PROFILES.csv'),
  ['country_id', 'iso_alpha3', 'name', 'slug', 'region_band', 'atlas_role', 'origin_or_joint_system_ids', 'last_reviewed_at'],
  (countriesData.countries || []).map((c) => ({
    ...c,
    origin_or_joint_system_ids: (c.origin_or_joint_system_ids || []).join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'RESEARCH_GAP_REGISTER.csv'),
  ['gap_id', 'coverage_universe_id', 'subject_type', 'subject_id', 'country_id', 'category', 'decade_start', 'decade_end', 'gap_type', 'priority_tier', 'batch_status', 'last_reviewed_at'],
  researchGaps
);

writeCsv(
  path.join(docsDir, 'GLOSSARY_REGISTER.csv'),
  ['term_id', 'canonical_term', 'acronym', 'language_tag', 'approved_languages', 'machine_draft_languages', 'related_system_ids', 'source_evidence_ids'],
  (glossaryData.terms || []).map((g) => ({
    term_id: g.term_id,
    canonical_term: g.canonical_term,
    acronym: g.acronym ?? '',
    language_tag: g.language_tag,
    approved_languages: (g.translations || []).filter((t) => t.status === 'approved' || t.status === 'human_reviewed').map((t) => t.language_tag).join('; '),
    machine_draft_languages: (g.translations || []).filter((t) => t.status === 'machine_draft').map((t) => t.language_tag).join('; '),
    related_system_ids: (g.related_system_ids || []).join('; '),
    source_evidence_ids: (g.source_evidence_ids || []).join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'MUSEUM_TRAILS.csv'),
  ['trail_id', 'slug', 'title', 'theme', 'estimated_minutes', 'step_count', 'approval_status', 'curator', 'last_reviewed_at'],
  (museumData.trails || []).map((t) => ({
    ...t,
    step_count: (t.steps || []).length,
  }))
);

writeCsv(
  path.join(docsDir, 'RELEASE_REGISTER.csv'),
  ['release_id', 'version', 'schema_version', 'created_at', 'data_cutoff', 'approval_status', 'summary'],
  releases
);

const dossierDir = path.join(docsDir, 'system-dossiers');
fs.mkdirSync(dossierDir, { recursive: true });
const existingDossierFiles = new Set(fs.readdirSync(dossierDir).map((f) => f.toUpperCase()));
const DOSSIER_FILE_ALIAS = {
  sys_akash: 'SYS-AKASH.md',
  sys_s75_dvina: 'SYS-S75-DVINA.md',
  sys_s125_pechora: 'SYS-S125-PECHORA.md',
  sys_sea_cat: 'SYS-SEA-CAT.md',
  sys_m1_volna: 'SYS-M1-VOLNA.md',
  sys_vlsrsam: 'SYS-VL-SRSAM.md',
  sys_trishul: 'SYS-TRISHUL.md',
  sys_9k33_osa: 'SYS-9K33-OSA.md',
};
let generatedDossiers = 0;
for (const sys of catalog.systems) {
  const filename =
    DOSSIER_FILE_ALIAS[sys.system_id] ??
    `SYS-${sys.slug.toUpperCase()}.md`;
  if (!existingDossierFiles.has(filename.toUpperCase()) || !DOSSIER_FILE_ALIAS[sys.system_id]) {
    const sysVariants = catalog.variants.filter((v) => v.system_id === sys.system_id);
    const sysClaims = claims.filter((c) => c.subject_id === sys.system_id && c.review_status === 'approved');
    const sysConflicts = conflicts.filter((cnf) => cnf.subject_id === sys.system_id);
    const lines = [
      `# System Dossier: \`${sys.name}\` (\`${sys.system_id}\`)`,
      '',
      `- **Slug:** \`/systems/${sys.slug}\``,
      `- **Scope:** \`${sys.atlas_scope || 'india_focus'}\` (${sys.country_of_origin || 'India'})`,
      `- **Verification Status:** \`${sys.verification_status}\``,
      `- **Programme Status:** \`${sys.programme_status}\``,
      `- **Role Taxonomy:** \`${sys.taxonomy_category}\`${sys.secondary_taxonomy ? ` / \`${sys.secondary_taxonomy}\`` : ''}`,
      `- **Lead Services:** ${sys.lead_services.length ? sys.lead_services.map((s) => `\`${s}\``).join(', ') : 'None (Global Comparative Benchmark / Closed TD)'}`,
      `- **Last Reviewed:** ${sys.last_reviewed_at} (${sys.reviewer})`,
      '',
      '---',
      '',
      '## 1. Historical & Programme Summary',
      '',
      sys.summary,
      '',
      '### Key Verified Highlights',
      ...(sys.known_highlights || []).map((h) => `- ${h}`),
      '',
      '### Explicit Evidence Gaps & Negative Boundaries',
      ...(sys.evidence_gaps || []).map((g) => `- ${g}`),
      '',
      '## 2. Isolated Variant Configurations',
      '',
      '| Variant ID | Name | Guidance Type | Launcher | Status |',
      '|---|---|---|---|---|',
      ...sysVariants.map((v) => `| \`${v.variant_id}\` | ${v.name} | ${v.guidance_type} | ${v.launcher_type} | \`${v.status}\` |`),
      '',
      '## 3. Approved Claim Anchors (' + sysClaims.length + ')',
      '',
      ...sysClaims.map((c) => `- **\`${c.claim_id}\`** (\`${c.evidence_status}\`, ${c.event_date || 'date undisclosed'}): ${c.object_value}`),
      '',
    ];
    if (sysConflicts.length > 0) {
      lines.push('## 4. Documented Source Conflicts', '');
      for (const cnf of sysConflicts) {
        lines.push(`- **\`${cnf.conflict_id}\`** (\`${cnf.status}\`): ${cnf.topic} — ${cnf.editorial_disposition}`);
      }
      lines.push('');
    }
    fs.writeFileSync(path.join(dossierDir, filename), lines.join('\n'), 'utf8');
    generatedDossiers += 1;
  }
}

console.log(`SEED VALIDATED: ${sources.length} sources, ${claims.length} claims, ${events.length} timeline events, ${catalog.systems.length} verified system(s), ${catalog.variants.length} variant(s), ${media.length} media asset(s), ${lineageEdges.length} lineage edge(s), ${orgRelationships.length} industry link(s), ${conflicts.length} source conflict(s), ${(countriesData.countries || []).length} country profile(s), ${researchGaps.length} research gap(s), ${(glossaryData.terms || []).length} glossary term(s), ${(museumData.trails || []).length} museum trail(s), ${releases.length} release(s) (${frozenReleaseIds.size} frozen), ${generatedDossiers} synced dossier markdown(s), ${missileCatalog.missiles.length} missile type(s), ${launchAudio.recordings.length} launch recording(s).`);
