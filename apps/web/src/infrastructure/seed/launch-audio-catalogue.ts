import fs from "node:fs";
import path from "node:path";
import type { LaunchAudioRecord, LaunchRecordingView, MediaAssetRecord } from "../../domain/types";

let cache: { key: string; bySystem: Map<string, LaunchRecordingView[]> } | null = null;

/**
 * Loads data/seed/launch_audio.json and joins each recording to its media record. Validation
 * (approved Commons WebM of the same system, audio kind, launch time inside the clip) runs in
 * scripts/validate_seed_and_export.mjs; this loader only reads, joins and drops anything that is
 * not playable from upload.wikimedia.org.
 */
export function loadLaunchRecordings(repoRoot: string): Map<string, LaunchRecordingView[]> {
  const seed = path.join(repoRoot, "data", "seed");
  const file = path.join(seed, "launch_audio.json");
  const mediaFile = path.join(seed, "media.jsonl");
  if (!fs.existsSync(file) || !fs.existsSync(mediaFile)) return new Map();
  const key = `${fs.statSync(file).mtimeMs}:${fs.statSync(mediaFile).mtimeMs}`;
  if (cache && cache.key === key) return cache.bySystem;

  const doc = JSON.parse(fs.readFileSync(file, "utf8")) as { recordings: LaunchAudioRecord[] };
  const media = new Map<string, MediaAssetRecord>();
  for (const line of fs.readFileSync(mediaFile, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as MediaAssetRecord;
    media.set(row.media_id, row);
  }

  const bySystem = new Map<string, LaunchRecordingView[]>();
  for (const rec of doc.recordings ?? []) {
    const m = media.get(rec.media_id);
    const videoUrl = m?.video_file_url ?? null;
    if (!m || m.review_status !== "approved" || m.availability_status !== "available" || !videoUrl?.startsWith("https://upload.wikimedia.org/")) continue;
    const view: LaunchRecordingView = {
      ...rec,
      title: m.title,
      publisher: m.publisher,
      rights_status: m.rights_status,
      licence_label: m.licence_label,
      attribution: m.attribution,
      canonical_url: m.canonical_url,
      video_file_url: videoUrl,
      thumbnail_url: m.thumbnail_url ?? null,
      event_date: m.event_date ?? null,
    };
    const list = bySystem.get(rec.system_id) ?? [];
    list.push(view);
    bySystem.set(rec.system_id, list);
  }
  cache = { key, bySystem };
  return bySystem;
}
