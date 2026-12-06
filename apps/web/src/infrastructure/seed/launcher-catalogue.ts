import fs from "node:fs";
import path from "node:path";
import type { MediaAssetRecord } from "../../domain/types";
import type { LauncherRecord, LauncherView } from "../../domain/launcher-spec";

let cache: { key: string; bySystem: Map<string, LauncherView> } | null = null;

/**
 * Realism slice S3: loads data/seed/launchers.json and joins each launcher to its photographs.
 * Validation runs in scripts/validate_seed_and_export.mjs; this loader drops a record whose cited
 * photograph is missing or unapproved.
 */
export function loadLaunchers(repoRoot: string): Map<string, LauncherView> {
  const seed = path.join(repoRoot, "data", "seed");
  const file = path.join(seed, "launchers.json");
  const mediaFile = path.join(seed, "media.jsonl");
  if (!fs.existsSync(file) || !fs.existsSync(mediaFile)) return new Map();
  const key = `${fs.statSync(file).mtimeMs}:${fs.statSync(mediaFile).mtimeMs}`;
  if (cache && cache.key === key) return cache.bySystem;

  const doc = JSON.parse(fs.readFileSync(file, "utf8")) as { launchers: LauncherRecord[] };
  const media = new Map<string, MediaAssetRecord>();
  for (const line of fs.readFileSync(mediaFile, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as MediaAssetRecord;
    media.set(row.media_id, row);
  }
  const bySystem = new Map<string, LauncherView>();
  for (const l of doc.launchers ?? []) {
    const photoRefs = l.basis.filter((b) => b.kind === "photo").map((b) => media.get(b.ref));
    if (photoRefs.some((m) => !m || m.review_status !== "approved" || m.system_id !== l.system_id)) continue;
    bySystem.set(l.system_id, {
      ...l,
      photos: photoRefs.map((m) => ({ media_id: m!.media_id, title: m!.title, licence_label: m!.licence_label, canonical_url: m!.canonical_url ?? null })),
    });
  }
  cache = { key, bySystem };
  return bySystem;
}
