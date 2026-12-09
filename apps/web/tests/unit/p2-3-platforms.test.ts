import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  Parts,
  buildHull,
  buildOperator,
  buildPedestal,
  buildSemiTrailer,
  buildShipFittings,
  buildTestRig,
  buildTracked,
  buildWheeled,
  buildCommandPost,
  buildRadarVehicle,
  buildRadarArray,
  buildGenerator,
  buildMast,
  buildSandbags,
  hullForm,
  SHIP_DECK_Y,
  triangleCount,
} from "@/components/launch-platform-models";
import { platformLabel, shipArchetypeFor, SHIP_ARCHETYPES, type PlatformRecord } from "@/domain/platform-archetype";

/** P2-3: platform models stay inside the triangle budget, and every platform states its basis. */
const BUDGET = 150_000;

function tris(build: (p: Parts) => void): number {
  const p = new Parts();
  build(p);
  return triangleCount(p.build());
}

describe("P2-3: platform triangle budget (<= 150k per platform on Standard)", () => {
  it.each([2, 3, 4, 5])("wheeled launcher with %i axles", (axles) => {
    const n = tris((p) => buildWheeled(p, axles, 12, "vertical"));
    expect(n).toBeGreaterThan(2_000);
    expect(n).toBeLessThan(BUDGET);
  });
  it("tracked, semi-trailer (hitched and unhitched), pedestal, test rig and operator", () => {
    for (const n of [
      tris((p) => buildTracked(p, 6, 7.2)),
      tris((p) => buildSemiTrailer(p, 2, 3, 12)),
      tris((p) => buildSemiTrailer(p, 2, 0, 12)),
      tris(buildPedestal),
      tris(buildTestRig),
      tris((p) => buildOperator(p, new THREE.Vector3(0, 1.5, 0), (22 * Math.PI) / 180, 0.04, 1.6)),
    ]) {
      expect(n).toBeGreaterThan(100);
      expect(n).toBeLessThan(BUDGET);
    }
  });
  it("generic battery site (command post, radar, generator, mast, sandbags)", () => {
    const n = [buildCommandPost, buildRadarVehicle, buildRadarArray, buildGenerator, buildMast, (p: Parts) => buildSandbags(p, 22)].reduce((sum, b) => sum + tris(b), 0);
    expect(n).toBeGreaterThan(2_000);
    expect(n).toBeLessThan(BUDGET);
  });
  it.each(SHIP_ARCHETYPES)("%s hull and fittings", (arch) => {
    const form = hullForm(arch);
    const hull = buildHull(form, "#6d7880");
    const hullTris = hull.side.index!.count / 3 + hull.deck.index!.count / 3;
    const p = new Parts();
    buildShipFittings(p, arch, form);
    expect(hullTris + triangleCount(p.build())).toBeLessThan(BUDGET);
  });
});

describe("P2-3: generic hulls", () => {
  it("keep the deck at the launch height at the launcher, with sheer forward", () => {
    for (const arch of SHIP_ARCHETYPES) {
      const f = hullForm(arch);
      expect(f.deckY(0)).toBeCloseTo(SHIP_DECK_Y, 5);
      expect(f.deckY(f.bowX - 1)).toBeGreaterThan(SHIP_DECK_Y + 1);
      expect(f.halfBeam(0)).toBeGreaterThan(2);
      expect(f.halfBeam(f.bowX)).toBeLessThan(0.2);
    }
  });
  it("differ by class", () => {
    expect(hullForm("destroyer").length).toBeGreaterThan(hullForm("frigate").length);
    expect(hullForm("frigate").length).toBeGreaterThan(hullForm("corvette").length);
  });
});

describe("P2-3: platform records and labels", () => {
  const doc = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../../data/seed/platforms.json"), "utf8")) as { platforms: PlatformRecord[] };
  const launchers = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../../data/seed/launchers.json"), "utf8")) as { launchers: Array<{ system_id: string }> };

  it("cover the 11 systems that had no launcher record", () => {
    const ids = doc.platforms.map((p) => p.system_id).sort();
    expect(ids).toEqual(
      ["sys_barak_1", "sys_igla_family", "sys_kusha", "sys_m1_volna", "sys_osa_m", "sys_samar", "sys_sea_cat", "sys_shtil", "sys_trishul", "sys_vlsrsam", "sys_vshorads"].sort()
    );
    const withLauncher = new Set(launchers.launchers.map((l) => l.system_id));
    expect(ids.some((id) => withLauncher.has(id))).toBe(false);
  });

  it("name a ship class only with a claim", () => {
    for (const p of doc.platforms) {
      if (["destroyer", "frigate", "corvette"].includes(p.archetype)) expect(p.basis.some((b) => b.kind === "claim")).toBe(true);
    }
  });

  it("give every platform a shape and a basis", () => {
    const seaCat = doc.platforms.find((p) => p.system_id === "sys_sea_cat")!;
    const label = platformLabel("inclined_naval", null, seaCat);
    expect(label.shape).toBe("generic frigate hull");
    expect(label.basis).toContain("clm_seacat_004");
    expect(label.basis).toContain("not a model of a named ship");
    expect(platformLabel("vertical_naval", null, null).shape).toContain("class not stated");
    expect(shipArchetypeFor(null)).toBe("warship_unspecified");
    expect(platformLabel("shoulder", null, null).shape).toBe("generic operator figure");
    expect(platformLabel("test_rig", null, null).shape).toBe("generic test launcher rig");
    expect(platformLabel("inclined_land", null, null).shape).toContain("chassis not recorded");
    expect(platformLabel("inclined_land", { system_id: "x", chassis: "wheeled", axles: 3, basis: [], confidence: "photo_read", seen: "", read_at: "" }, null).shape).toBe("three-axle wheeled launcher");
  });
});
