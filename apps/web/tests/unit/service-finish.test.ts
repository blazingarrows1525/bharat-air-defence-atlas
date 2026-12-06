import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadServiceFinishes } from "../../src/infrastructure/seed/service-finish-catalogue";
import {
  applyMissileFinish,
  describeFinish,
  finishesForMissile,
  finishFitsPlatform,
  LAUNCHER_COLOUR_HEX,
  type ServiceFinishView,
} from "../../src/domain/service-finish";
import type { AirframeSpec } from "../../src/domain/airframe-spec";

const repoRoot = path.resolve(__dirname, "../../../..");

const spec = (missile_id: string): AirframeSpec => ({
  missile_id,
  profile: [[0, 1], [0.85, 1]],
  nose: { kind: "ogive" },
  surfaces: [],
  nozzle: { exit: 0.6, length: 0.2 },
  paint: { body: "white", nose: "white", surfaces: "yellow", bands: [{ at: 0.5, width: 0.1, paint: "grey" }] },
  launch: { method: "rail", ignition: "hot" },
  basis: [],
  confidence: "photo_read",
});

describe("Slice S1: service finishes", () => {
  const all = [...loadServiceFinishes(repoRoot).values()].flat();

  it("loads every finish with its photographs joined", () => {
    expect(all.length).toBeGreaterThanOrEqual(4);
    for (const f of all) {
      expect(f.photos.length).toBe(f.basis.length);
      for (const p of f.photos) expect(p.title.length).toBeGreaterThan(0);
    }
  });

  it("has a scene colour for every launcher colour it uses", () => {
    for (const f of all) {
      for (const c of [...f.launcher.colours, ...(f.launcher.frame ? [f.launcher.frame] : [])]) {
        expect(LAUNCHER_COLOUR_HEX[c]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it("applies missile paint only to the missile types seen in the photograph", () => {
    const tigercat = all.find((f) => f.finish_id === "fin_tigercat_army_2022") as ServiceFinishView;
    const painted = applyMissileFinish(spec("msl_seacat"), tigercat);
    expect(painted.paint.nose).toBe("red");
    expect(painted.paint.surfaces).toBe("white");
    expect(painted.paint.bands).toEqual([{ at: 0.5, width: 0.1, paint: "grey" }]);
    // Another round of another system keeps its own cited paint.
    expect(applyMissileFinish(spec("msl_other"), tigercat).paint.nose).toBe("white");
    expect(applyMissileFinish(spec("msl_seacat"), null).paint.nose).toBe("white");
  });

  it("offers launcher-only finishes for every round of the system, missile finishes only for their rounds", () => {
    expect(finishesForMissile(all, "sys_akash", "msl_akash_mk1").map((f) => f.finish_id)).toEqual(["fin_akash_army_2017"]);
    // Akash-NG was not in the 2017 parade photograph, so no finish is offered for it.
    expect(finishesForMissile(all, "sys_akash", "msl_akash_ng")).toEqual([]);
    expect(finishesForMissile(all, "sys_shtil", "msl_vl_shtil").map((f) => f.finish_id)).toEqual(["fin_shtil_navy_2017"]);
  });

  it("describes a finish in plain words", () => {
    const akash = all.find((f) => f.finish_id === "fin_akash_army_2017")!;
    expect(describeFinish(akash)).toBe("Indian Army finish: disruptive field green, earth brown and near-black");
  });

  it("paints ships only with Navy finishes and land launchers only with Army or Air Force finishes", () => {
    const tigercat = all.find((f) => f.finish_id === "fin_tigercat_army_2022")!;
    const shtil = all.find((f) => f.finish_id === "fin_shtil_navy_2017")!;
    expect(finishFitsPlatform(tigercat, "inclined_land")).toBe(true);
    expect(finishFitsPlatform(tigercat, "inclined_naval")).toBe(false);
    expect(finishFitsPlatform(shtil, "inclined_naval")).toBe(true);
    expect(finishFitsPlatform(shtil, "vertical_land")).toBe(false);
    expect(finishFitsPlatform(tigercat, "test_rig")).toBe(false);
    expect(finishFitsPlatform(tigercat, null)).toBe(false);
  });
});
