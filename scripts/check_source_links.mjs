#!/usr/bin/env node
/**
 * Rate-limited external source & media availability monitor (RSK-15 / ISS-012).
 * Never mutates published seed files automatically; emits advisory review
 * findings when external URLs return 404/410 tombstones or repeated errors.
 *
 * Usage:
 *   node scripts/check_source_links.mjs --limit=15 --delay-ms=400 --write-report
 *   node scripts/check_source_links.mjs --fixtures-json=path/to/fixtures.json
 */
import fs from 'node:fs';
import path from 'node:path';

export function classifyHttpStatus(status) {
  if (status >= 200 && status < 300) return 'ok';
  if (status >= 300 && status < 400) return 'redirected';
  if (status === 404 || status === 410) return 'broken_404_410';
  if (status === 403 || status === 429 || status === 503 || status === 504) {
    return 'rate_limited_or_blocked';
  }
  if (status >= 400) return 'client_or_server_error';
  return 'unknown';
}

export function buildLinkHealthSummary(entries, meta = {}) {
  const counts = {
    total_checked: entries.length,
    ok: entries.filter((e) => e.classification === 'ok').length,
    redirected: entries.filter((e) => e.classification === 'redirected').length,
    broken_404_410: entries.filter((e) => e.classification === 'broken_404_410').length,
    rate_limited_or_blocked: entries.filter(
      (e) => e.classification === 'rate_limited_or_blocked'
    ).length,
    timeout_or_network_error: entries.filter(
      (e) => e.classification === 'timeout_or_network_error'
    ).length,
  };

  const reviewQueue = entries
    .filter((e) => e.classification === 'broken_404_410' || e.classification === 'client_or_server_error')
    .map((e) => ({
      record_id: e.record_id,
      kind: e.kind,
      url: e.url,
      recommended_action: 'Queue editorial tombstone check; do NOT auto-delete historical provenance.',
      classification: e.classification,
      http_status: e.http_status,
    }));

  return {
    generated_at: new Date().toISOString().slice(0, 10),
    policy: 'Conservative rate-limited monitor; temporary 403/429/timeouts never trigger auto-deletion.',
    mode: meta.mode ?? 'live',
    counts,
    review_queue: reviewQueue,
    results: entries,
  };
}

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map((line) => JSON.parse(line));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runLinkAudit(options = {}) {
  const root = options.root ?? process.cwd();
  const delayMs = Number(options.delayMs ?? 400);
  const timeoutMs = Number(options.timeoutMs ?? 8000);
  const limit = Number(options.limit ?? 100);

  if (options.fixturesPath) {
    const fixtures = JSON.parse(fs.readFileSync(options.fixturesPath, 'utf8'));
    const results = fixtures.map((f) => ({
      record_id: f.record_id,
      kind: f.kind ?? 'source',
      url: f.url,
      http_status: f.error ? null : Number(f.http_status ?? 200),
      classification: f.error
        ? 'timeout_or_network_error'
        : classifyHttpStatus(Number(f.http_status ?? 200)),
      note: f.error ?? null,
    }));
    return buildLinkHealthSummary(results, { mode: 'fixtures' });
  }

  const sources = readJsonl(path.join(root, 'data', 'seed', 'sources.jsonl')).map((s) => ({
    record_id: s.source_id,
    kind: 'source',
    url: s.canonical_url,
  }));
  const media = readJsonl(path.join(root, 'data', 'seed', 'media.jsonl')).map((m) => ({
    record_id: m.media_id,
    kind: 'media',
    url: m.canonical_url,
  }));

  const targets = [...sources, ...media].slice(0, limit);
  const fetchImpl = options.fetchImpl ?? fetch;
  const results = [];

  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    if (i > 0 && delayMs > 0) await sleep(delayMs);

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetchImpl(target.url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'user-agent': 'BharatAirDefenceAtlas-LinkAudit/1.0 (+research-archive)',
        },
      });
      clearTimeout(timer);
      results.push({
        record_id: target.record_id,
        kind: target.kind,
        url: target.url,
        http_status: res.status,
        classification: classifyHttpStatus(res.status),
        note: null,
      });
    } catch (err) {
      results.push({
        record_id: target.record_id,
        kind: target.kind,
        url: target.url,
        http_status: null,
        classification: 'timeout_or_network_error',
        note: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return buildLinkHealthSummary(results, { mode: 'live' });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('check_source_links.mjs')) {
  const args = process.argv.slice(2);
  const opts = {};
  let writeReport = false;
  for (const arg of args) {
    if (arg.startsWith('--limit=')) opts.limit = Number(arg.slice(8));
    if (arg.startsWith('--delay-ms=')) opts.delayMs = Number(arg.slice(11));
    if (arg.startsWith('--timeout-ms=')) opts.timeoutMs = Number(arg.slice(13));
    if (arg.startsWith('--fixtures-json=')) opts.fixturesPath = arg.slice(16);
    if (arg === '--write-report') writeReport = true;
  }

  const report = await runLinkAudit(opts);
  if (writeReport) {
    const outPath = path.join(process.cwd(), 'docs', 'audits', 'LINK_HEALTH_REPORT.json');
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(
    `LINK AUDIT (${report.mode}): checked=${report.counts.total_checked}, ok=${report.counts.ok}, redirected=${report.counts.redirected}, broken_404_410=${report.counts.broken_404_410}, rate_limited=${report.counts.rate_limited_or_blocked}, errors=${report.counts.timeout_or_network_error}, review_queue=${report.review_queue.length}`
  );
  if (report.review_queue.length > 0 && !opts.fixturesPath) {
    console.log('Review queue items flagged (advisory only):', JSON.stringify(report.review_queue));
  }
}
