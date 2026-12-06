import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadLaunchers } from "../../src/infrastructure/seed/launcher-catalogue";
import { describeLauncher, type LauncherRecord } from "../../src/domain/launcher-spec";

const repoRoot = path.resolve(__dirname, "../../../..");
const base: Omit<LauncherRecord, "chassis"> = { system_id: "sys_x", basis: [], confidence: "photo_read", seen: "x", read_at: "2026-12-06" };

describe("Realism slice S3: launcher chassis", () => {
  const launchers = loadLaunchers(repoRoot);

  it("loads every recorded launcher with its photographs joined", () => {
    expect(launchers.size).toBe(14);
    for (const l of launchers.values()) {
      expect(l.photos.length).toBe(l.basis.filter((b) => b.kind === "photo").length);
    }
  });

  it("marks a chassis drawn without a photograph", () => {
    const qrsam = launchers.get("sys_qrsam")!;
    expect(qrsam.confidence).toBe("launcher_text");
    expect(qrsam.axles_documented).toBe(false);
    expect(qrsam.photos).toEqual([]);
  });

  it("describes each chassis in plain words", () => {
    expect(describeLauncher({ ...base, chassis: "wheeled", axles: 3 })).toBe("three-axle wheeled launcher");
    expect(describeLauncher({ ...base, chassis: "tracked", road_wheels: 6 })).toBe("tracked launcher with six road wheels a side");
    expect(describeLauncher({ ...base, chassis: "semi_trailer", axles: 2, tractor_axles: 3 })).toBe(
      "two-axle semi-trailer launcher behind a three-axle tractor"
    );
    expect(describeLauncher({ ...base, chassis: "semi_trailer", axles: 2, tractor_axles: null })).toBe(
      "two-axle semi-trailer launcher, unhitched on outriggers"
    );
    expect(describeLauncher({ ...base, chassis: "fixed" })).toBe("ground pedestal launcher");
  });
});
