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
const variantIds = new Set(catalog.variants.map((v) => v.variant_id));
const serviceIds = new Set(catalog.services.map((s) => s.service_id));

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

const mediaMap = new Map();
for (const m of media) {
  if (!m.media_id || mediaMap.has(m.media_id)) {
    throw new Error(`Duplicate or missing media_id: ${m.media_id}`);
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
  if (!m.rights_status || !m.attribution || !m.what_it_shows || !m.what_it_does_not_prove) {
    throw new Error(`Media ${m.media_id} missing rights, attribution, or provenance boundaries`);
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
  ['event_id', 'system_id', 'variant_id', 'service_id', 'event_type', 'event_date', 'date_precision', 'title', 'summary', 'evidence_status', 'claim_ids'],
  events.map((e) => ({
    ...e,
    claim_ids: e.claim_ids.join('; '),
  }))
);

writeCsv(
  path.join(docsDir, 'MEDIA_REGISTER.csv'),
  ['media_id', 'system_id', 'variant_id', 'media_type', 'evidence_role', 'title', 'publisher', 'publication_date', 'event_date', 'canonical_url', 'embed_url', 'rights_status', 'source_id', 'availability_status', 'review_status', 'last_checked_at'],
  media
);

console.log(`SEED VALIDATED: ${sources.length} sources, ${claims.length} claims, ${events.length} timeline events, ${catalog.systems.length} verified system(s), ${catalog.variants.length} variant(s), ${media.length} media asset(s), ${mediaLinks.length} media-claim link(s).`);
