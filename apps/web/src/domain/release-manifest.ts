/**
 * Slice F9 (B-08): dataset release checksums frozen at publish time.
 *
 * A release's export digests are written once, when the release is published, to
 * data/seed/release_manifests/<release_id>.json. Later edits to the seed change what the export
 * endpoints serve, but never the published digests: the live digest is compared with the frozen one
 * and any difference is reported as drift instead of silently replacing the release's checksum.
 */
import type { DatasetFileEntry } from "./types";

export interface FrozenFileEntry {
  dataset: string;
  format: DatasetFileEntry["format"];
  record_count: number;
  sha256: string;
}

export interface ReleaseManifest {
  release_id: string;
  version: string;
  /** ISO date the digests were frozen (the release's publication). */
  frozen_at: string;
  /** SHA-256 of the dataset version string the exports were built from. */
  dataset_version_sha256: string;
  files: FrozenFileEntry[];
  /** SHA-256 of manifestDigestInput(files): detects a hand-edited manifest. */
  manifest_sha256: string;
}

/** Canonical, order-independent serialisation of the frozen files, used for manifest_sha256. */
export function manifestDigestInput(files: readonly FrozenFileEntry[]): string {
  const rows = [...files]
    .map((f) => ({ dataset: f.dataset, format: f.format, record_count: f.record_count, sha256: f.sha256 }))
    .sort((a, b) => `${a.dataset}.${a.format}`.localeCompare(`${b.dataset}.${b.format}`));
  return JSON.stringify(rows);
}

/**
 * The files shown for a frozen release: the published digest always comes from the manifest; the
 * live digest (current export) is attached only for comparison.
 */
export function resolveFrozenFiles(
  manifest: ReleaseManifest,
  live: readonly DatasetFileEntry[] | null,
): DatasetFileEntry[] {
  const liveByKey = new Map((live ?? []).map((f) => [`${f.dataset}.${f.format}`, f]));
  return manifest.files.map((f) => {
    const current = liveByKey.get(`${f.dataset}.${f.format}`) ?? null;
    return {
      dataset: f.dataset,
      format: f.format,
      record_count: f.record_count,
      sha256: f.sha256,
      download_path: `/api/v1/exports/${f.dataset}?format=${f.format}`,
      live_sha256: current ? current.sha256 : null,
      matches_release: current ? current.sha256 === f.sha256 : false,
    };
  });
}

/** Builds the manifest to freeze from the live export files at publication. */
export function buildFrozenFiles(live: readonly DatasetFileEntry[]): FrozenFileEntry[] {
  return live.map((f) => ({ dataset: f.dataset, format: f.format, record_count: f.record_count, sha256: f.sha256 }));
}
