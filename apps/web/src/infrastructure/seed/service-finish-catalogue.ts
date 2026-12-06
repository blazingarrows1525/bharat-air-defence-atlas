import fs from "node:fs";
import path from "node:path";
import type { MediaAssetRecord } from "../../domain/types";
import type { ServiceFinishRecord, ServiceFinishView } from "../../domain/service-finish";

let cache: { key: string; bySystem: Map<string, ServiceFinishView[]> } | null = null;

/**
 * Slice S1: loads data/seed/service_finishes.json and joins each finish to its photographs.
 * Validation (approved photographs of the same system, canonical colours and services) runs in
 * scripts/validate_seed_and_export.mjs; this loader drops any finish whose photographs are missing.
 */
export function loadServiceFinishes(repoRoot: string): Map<string, ServiceFinishView[]> {
  const seed = path.join(repoRoot, "data", "seed");
  const file = path.join(seed, "service_finishes.json");
  const mediaFile = path.join(seed, "media.jsonl");
  if (!fs.existsSync(file) || !fs.existsSync(mediaFile)) return new Map();
  const key = `${fs.statSync(file).mtimeMs}:${fs.statSync(mediaFile).mtimeMs}`;
  if (cache && cache.key === key) return cache.bySystem;

  const doc = JSON.parse(fs.readFileSync(file, "utf8")) as { finishes: ServiceFinishRecord[] };
  const media = new Map<string, MediaAssetRecord>();
  for (const line of fs.readFileSync(mediaFile, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as MediaAssetRecord;
    media.set(row.media_id, row);
  }

  const bySystem = new Map<string, ServiceFinishView[]>();
  for (const f of doc.finishes ?? []) {
    const photos = f.basis.map((b) => media.get(b.ref));
    if (photos.some((m) => !m || m.review_status !== "approved" || m.system_id !== f.system_id)) continue;
    const view: ServiceFinishView = {
      ...f,
      photos: photos.map((m) => ({
        media_id: m!.media_id,
        title: m!.title,
        publisher: m!.publisher,
        licence_label: m!.licence_label,
        canonical_url: m!.canonical_url ?? null,
        event_date: m!.event_date ?? null,
      })),
    };
    const list = bySystem.get(f.system_id) ?? [];
    list.push(view);
    bySystem.set(f.system_id, list);
  }
  cache = { key, bySystem };
  return bySystem;
}
