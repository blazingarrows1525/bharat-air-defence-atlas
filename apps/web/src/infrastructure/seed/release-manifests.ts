import fs from "node:fs";
import path from "node:path";
import type { ReleaseManifest } from "../../domain/release-manifest";

/** Directory of frozen release manifests (one JSON file per published release). */
export function releaseManifestDir(repoRoot: string): string {
  return path.join(repoRoot, "data", "seed", "release_manifests");
}

let cache: { key: string; manifests: Map<string, ReleaseManifest> } | null = null;

/** Loads every frozen manifest, keyed by release_id. Cached on the directory listing and mtimes. */
export function loadReleaseManifests(repoRoot: string): Map<string, ReleaseManifest> {
  const dir = releaseManifestDir(repoRoot);
  if (!fs.existsSync(dir)) return new Map();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const key = files.map((f) => `${f}:${fs.statSync(path.join(dir, f)).mtimeMs}`).join("|");
  if (cache && cache.key === key) return cache.manifests;

  const manifests = new Map<string, ReleaseManifest>();
  for (const f of files) {
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as ReleaseManifest;
    manifests.set(manifest.release_id, manifest);
  }
  cache = { key, manifests };
  return manifests;
}
