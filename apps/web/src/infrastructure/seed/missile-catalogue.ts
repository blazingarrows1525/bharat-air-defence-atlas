import fs from "node:fs";
import path from "node:path";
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
  const stamp = `${file}:${fs.statSync(file).mtimeMs}`;
  if (cache && cache.key === stamp) return cache.bySystem;

  const catalog = JSON.parse(fs.readFileSync(file, "utf8")) as { missiles: MissileTypeRecord[] };
  const sources = new Map(readJsonl<SourceRecord>(path.join(seed, "sources.jsonl")).map((s) => [s.source_id, s]));
  const claims = new Map(readJsonl<AtomicClaimRecord>(path.join(seed, "claims.jsonl")).map((c) => [c.claim_id, c]));
  const toSource = (id: string | null | undefined): MissileFactSource | null => {
    const s = id ? sources.get(id) : undefined;
    return s ? { source_id: s.source_id, title: s.title, publisher: s.publisher, canonical_url: s.canonical_url, tier: s.tier } : null;
  };

  const bySystem = new Map<string, MissileTypeView[]>();
  for (const m of catalog.missiles) {
    const view: MissileTypeView = {
      ...m,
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
