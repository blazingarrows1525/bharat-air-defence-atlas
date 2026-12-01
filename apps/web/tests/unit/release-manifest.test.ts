import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildFrozenFiles,
  manifestDigestInput,
  resolveFrozenFiles,
  type ReleaseManifest,
} from "../../src/domain/release-manifest";
import type { DatasetFileEntry } from "../../src/domain/types";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

function liveFiles(systemsBody: string): DatasetFileEntry[] {
  return [
    { dataset: "systems", format: "json", record_count: 2, sha256: sha(systemsBody), download_path: "/api/v1/exports/systems?format=json" },
    { dataset: "claims", format: "csv", record_count: 5, sha256: sha("claims"), download_path: "/api/v1/exports/claims?format=csv" },
  ];
}

function freeze(live: DatasetFileEntry[]): ReleaseManifest {
  const files = buildFrozenFiles(live);
  return {
    release_id: "rel_test",
    version: "1.0.0",
    frozen_at: "2026-12-01",
    dataset_version_sha256: sha("v"),
    files,
    manifest_sha256: sha(manifestDigestInput(files)),
  };
}

describe("Slice F9: release checksums frozen at publication (B-08)", () => {
  it("keeps the published digest when the seed is edited later, and reports the drift", () => {
    const manifest = freeze(liveFiles('[{"id":1},{"id":2}]'));
    const publishedSystems = manifest.files.find((f) => f.dataset === "systems")!.sha256;

    // A later seed edit changes the live export...
    const edited = liveFiles('[{"id":1},{"id":2,"note":"corrected"}]');
    const shown = resolveFrozenFiles(manifest, edited);
    const systems = shown.find((f) => f.dataset === "systems")!;

    // ...but the release keeps its published digest and flags the difference.
    expect(systems.sha256).toBe(publishedSystems);
    expect(systems.live_sha256).not.toBe(publishedSystems);
    expect(systems.matches_release).toBe(false);
    expect(shown.find((f) => f.dataset === "claims")!.matches_release).toBe(true);
  });

  it("matches every file when nothing has changed since publication", () => {
    const live = liveFiles("[]");
    const shown = resolveFrozenFiles(freeze(live), live);
    expect(shown.every((f) => f.matches_release)).toBe(true);
    expect(shown.map((f) => f.download_path)).toEqual(live.map((f) => f.download_path));
  });

  it("derives the manifest digest from the files regardless of order", () => {
    const files = buildFrozenFiles(liveFiles("[]"));
    expect(manifestDigestInput(files)).toBe(manifestDigestInput([...files].reverse()));
    const tampered = files.map((f, i) => (i === 0 ? { ...f, sha256: sha("other") } : f));
    expect(sha(manifestDigestInput(tampered))).not.toBe(sha(manifestDigestInput(files)));
  });

  it("treats a missing live export as changed rather than identical", () => {
    const manifest = freeze(liveFiles("[]"));
    const shown = resolveFrozenFiles(manifest, null);
    expect(shown.every((f) => f.matches_release === false && f.live_sha256 === null)).toBe(true);
  });
});
