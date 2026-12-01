/**
 * `pnpm release:freeze` — Slice F9 (B-08).
 *
 * Freezes the export digests of the newest release that has no manifest yet, writing
 * data/seed/release_manifests/<release_id>.json. Run it once, when a release record is published.
 * It never overwrites an existing manifest: a published release's digests are immutable.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { getAtlasService } from "../src/application/atlas-service";
import { buildFrozenFiles, manifestDigestInput, type ReleaseManifest } from "../src/domain/release-manifest";
import { resolveRepoRoot } from "../src/infrastructure/sqlite/atlas-repository";
import { releaseManifestDir } from "../src/infrastructure/seed/release-manifests";

it("freezes the newest unfrozen release", () => {
  const service = getAtlasService();
  const releases = service.listDatasetReleases();
  const target = releases[0];
  if (!target) throw new Error("No release records to freeze.");
  if (target.freeze_status === "frozen") {
    console.log(`release:freeze — ${target.release_id} is already frozen (${target.frozen_at}); nothing to do.`);
    return;
  }

  const files = buildFrozenFiles(service.listLiveExportFiles());
  const manifest: ReleaseManifest = {
    release_id: target.release_id,
    version: target.version,
    frozen_at: new Date().toISOString().slice(0, 10),
    dataset_version_sha256: service.datasetVersionDigest(),
    files,
    manifest_sha256: createHash("sha256").update(manifestDigestInput(files), "utf8").digest("hex"),
  };

  const dir = releaseManifestDir(resolveRepoRoot());
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${target.release_id}.json`);
  expect(fs.existsSync(file), `${file} already exists`).toBe(false);
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx" });
  console.log(`release:freeze — wrote ${path.relative(resolveRepoRoot(), file)} (${files.length} files).`);
});
