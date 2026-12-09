import fs from "node:fs";
import path from "node:path";
import type { PlatformRecord } from "../../domain/platform-archetype";

let cache: { key: string; bySystem: Map<string, PlatformRecord> } | null = null;

/** P2-3: loads data/seed/platforms.json (validated in scripts/validate_seed_and_export.mjs). */
export function loadPlatforms(repoRoot: string): Map<string, PlatformRecord> {
  const file = path.join(repoRoot, "data", "seed", "platforms.json");
  if (!fs.existsSync(file)) return new Map();
  const key = String(fs.statSync(file).mtimeMs);
  if (cache && cache.key === key) return cache.bySystem;
  const doc = JSON.parse(fs.readFileSync(file, "utf8")) as { platforms: PlatformRecord[] };
  const bySystem = new Map((doc.platforms ?? []).map((p) => [p.system_id, p] as const));
  cache = { key, bySystem };
  return bySystem;
}
