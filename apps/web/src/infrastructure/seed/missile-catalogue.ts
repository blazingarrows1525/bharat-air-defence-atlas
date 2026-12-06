import fs from "node:fs";
import path from "node:path";
import type { AirframeSpec } from "../../domain/airframe-spec";
import type {
  AtomicClaimRecord,
  MissileFactSource,
  MissileTypeRecord,
  MissileTypeView,
  SourceRecord,
} from "../../domain/types";

function readJsonl<T>(file: string): T[] {
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, "utf8").trim();
  return raw ? raw.split(/\r?\n/).map((l) => JSON.parse(l) as T) : [];
}

let cache: { key: string; bySystem: Map<string, MissileTypeView[]> } | null = null;

/**
 * Loads data/seed/missiles.json and resolves each fact's source for display. Validation (claims
 * of the same system, registered sources, locators, same-system media) runs in
 * scripts/validate_seed_and_export.mjs; this loader only reads and joins.
 */
export function loadMissileCatalogue(repoRoot: string): Map<string, MissileTypeView[]> {
  const seed = path.join(repoRoot, "data", "seed");
  const file = path.join(seed, "missiles.json");
  if (!fs.existsSync(file)) return new Map();
  const airframeFile = path.join(seed, "airframes.json");
  const stamp = `${file}:${fs.statSync(file).mtimeMs}:${fs.existsSync(airframeFile) ? fs.statSync(airframeFile).mtimeMs : 0}`;
  if (cache && cache.key === stamp) return cache.bySystem;

  const catalog = JSON.parse(fs.readFileSync(file, "utf8")) as { missiles: MissileTypeRecord[] };
  const sources = new Map(readJsonl<SourceRecord>(path.join(seed, "sources.jsonl")).map((s) => [s.source_id, s]));
  const claims = new Map(readJsonl<AtomicClaimRecord>(path.join(seed, "claims.jsonl")).map((c) => [c.claim_id, c]));
  const toSource = (id: string | null | undefined): MissileFactSource | null => {
    const s = id ? sources.get(id) : undefined;
    return s ? { source_id: s.source_id, title: s.title, publisher: s.publisher, canonical_url: s.canonical_url, tier: s.tier } : null;
  };

  // Slice F11: researched exterior configurations, keyed by missile, with each basis resolved to
  // the title and page of its source or photograph for display.
  const media = new Map(
    readJsonl<{ media_id: string; title: string; canonical_url: string | null }>(path.join(seed, "media.jsonl")).map((m) => [m.media_id, m]),
  );
  type Unpublished = { missile_id: string; reason: string; searched: string[]; checked_on: string };
  const airframeDoc = fs.existsSync(airframeFile)
    ? (JSON.parse(fs.readFileSync(airframeFile, "utf8")) as { airframes: AirframeSpec[]; not_published?: Unpublished[] })
    : { airframes: [], not_published: [] };
  const specs = airframeDoc.airframes;
  // Slice S2: rounds with no researched exterior, each with the reason and what was searched.
  const unpublished = new Map((airframeDoc.not_published ?? []).map((u) => [u.missile_id, { reason: u.reason, searched: u.searched, checked_on: u.checked_on }]));
  const airframes = new Map(
    specs.map((a) => [
      a.missile_id,
      {
        ...a,
        basis: a.basis.map((b) => {
          const src = b.kind === "source" ? sources.get(b.ref) : undefined;
          const med = b.kind === "photo" ? media.get(b.ref) : undefined;
          return { ...b, title: src?.title ?? med?.title ?? b.ref, url: src?.canonical_url ?? med?.canonical_url ?? null };
        }),
      },
    ]),
  );

  const bySystem = new Map<string, MissileTypeView[]>();
  for (const m of catalog.missiles) {
    const view: MissileTypeView = {
      ...m,
      airframe: airframes.get(m.missile_id) ?? null,
      airframe_unpublished: unpublished.get(m.missile_id) ?? null,
      facts: m.facts.map((f) => ({
        ...f,
        source: f.claim_id ? toSource(claims.get(f.claim_id)?.evidence?.[0]?.source_id) : toSource(f.source_id),
      })),
    };
    const list = bySystem.get(m.system_id) ?? [];
    list.push(view);
    bySystem.set(m.system_id, list);
  }
  cache = { key: stamp, bySystem };
  return bySystem;
}
