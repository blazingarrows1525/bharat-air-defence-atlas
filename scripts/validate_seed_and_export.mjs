import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const seedDir = path.join(root, 'data', 'seed');
const docsDir = path.join(root, 'docs');

function readJsonl(filePath) {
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

const claimIds = new Set();
for (const c of claims) {
  if (!c.claim_id || claimIds.has(c.claim_id)) {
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
  claimIds.add(c.claim_id);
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
    if (!claimIds.has(cid)) {
      throw new Error(`Event ${e.event_id} references unknown claim_id ${cid}`);
    }
  }
  eventIds.add(e.event_id);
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

console.log(`SEED VALIDATED: ${sources.length} sources, ${claims.length} claims, ${events.length} timeline events, ${catalog.systems.length} verified system(s), ${catalog.variants.length} variant(s).`);
