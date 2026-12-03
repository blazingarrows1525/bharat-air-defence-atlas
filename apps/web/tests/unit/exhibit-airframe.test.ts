import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { describeAirframe, resolveAirframe, sideProfile, specFor, type AirframeSpec } from "../../src/domain/airframe-spec";
import { airframeDims, CLASS_HINT_DEFAULTS, roundDims, SILHOUETTE_DEFAULTS } from "../../src/domain/exhibit-airframe";
import type { MissileTypeView, SamSystemRecord, VariantRecord } from "../../src/domain/types";
import { loadMissileCatalogue } from "../../src/infrastructure/seed/missile-catalogue";

function missile(name: string, length_mm: number | null, diameter_mm: number | null, stages: 1 | 2 | null = null): MissileTypeView {
  const fact = (key: "length_mm" | "diameter_mm", value: number | null) =>
    value === null
      ? []
      : [{ key, value, value_text: null, unit: "mm", evidence_status: "officially_documented", claim_id: null, source_id: "src", locator: null, source: null }];
  return {
    missile_id: name,
    system_id: "sys_x",
    variant_ids: [],
    name,
    designation: null,
    status: "in_indian_service",
    class_hint: "medium",
    stages,
    summary: "",
    facts: [...fact("length_mm", length_mm), ...fact("diameter_mm", diameter_mm)],
    media_ids: [],
  } as unknown as MissileTypeView;
}

const twoStage: AirframeSpec = {
  missile_id: "msl_test",
  profile: [[0, 1.5], [0.3, 1.5], [0.32, 1], [0.85, 1]],
  nose: { kind: "ogive" },
  booster: { to: 0.32 },
  surfaces: [
    { kind: "booster_fin", count: 4, rollDeg: 45, at: 0.01, root: 0.12, taper: 0.5, span: 1.6, sweepDeg: 40 },
    { kind: "wing", count: 4, rollDeg: 0, at: 0.5, root: 0.15, taper: 0.3, span: 1, sweepDeg: 50 },
    { kind: "canard", count: 4, rollDeg: 0, at: 0.8, root: 0.03, taper: 0, span: 0.4, sweepDeg: 60 },
  ],
  nozzle: { exit: 0.8, length: 0.3 },
  paint: { body: "offwhite", nose: "dark_grey" },
  launch: { method: "rail", ignition: "hot" },
  basis: [{ part: "surfaces", kind: "photo", ref: "med_x" }],
  confidence: "photo_read",
};

describe("Slice F11: per-round dimensions", () => {
  it("uses each round's own cited length and diameter", () => {
    expect(roundDims(missile("A", 5780, 350, 1), "two_stage_command")).toMatchObject({ lengthM: 5.78, diameterM: 0.35, lengthDocumented: true, diameterDocumented: true });
    const b = roundDims(missile("B", 4000, null), "two_stage_command");
    expect(b.diameterDocumented).toBe(false);
    // An undocumented diameter follows the missile class's typical slenderness.
    expect(b.diameterM).toBeCloseTo(4 / (CLASS_HINT_DEFAULTS.medium.lengthM / CLASS_HINT_DEFAULTS.medium.diameterM), 9);
  });

  it("falls back to class-typical size, and keeps the F10 first-documented rule for the system", () => {
    const none = roundDims(missile("A", null, null), "manpads_tube");
    expect(none.lengthDocumented).toBe(false);
    expect(none.lengthM).toBe(CLASS_HINT_DEFAULTS.medium.lengthM);
    expect(roundDims(null, "manpads_tube").lengthM).toBe(SILHOUETTE_DEFAULTS.manpads_tube.lengthM);
    expect(airframeDims([missile("A", null, null), missile("B", 4000, 200)], "two_stage_command").missileName).toBe("B");
  });
});

describe("Slice F11: airframe layout", () => {
  const a = resolveAirframe(twoStage, 10, 0.5);

  it("runs from the tail to a pointed nose at the stated length", () => {
    expect(a.outline[0]).toEqual([0, 0.375]);
    const tip = a.outline[a.outline.length - 1]!;
    expect(tip[0]).toBeCloseTo(10, 9);
    expect(tip[1]).toBeLessThan(0.01);
    expect(a.noseBase).toBeCloseTo(8.5, 9);
    expect(a.maxRadius).toBeCloseTo(0.375, 9);
  });

  it("splits a separable booster and keeps its fins with it", () => {
    expect(a.boosterEnd).toBeCloseTo(3.2, 9);
    expect(a.surfaces.filter((s) => s.onBooster).map((s) => s.kind)).toEqual(["booster_fin"]);
    expect(a.zones.propulsion).toEqual([0, 3.2]);
  });

  it("sizes surfaces from length and diameter, sitting on the local body radius", () => {
    const wing = a.surfaces.find((s) => s.kind === "wing")!;
    expect(wing.root).toBeCloseTo(1.5, 9);
    expect(wing.span).toBeCloseTo(0.5, 9);
    expect(wing.r).toBeCloseTo(0.25, 9);
    const fin = a.surfaces.find((s) => s.kind === "booster_fin")!;
    expect(fin.r).toBeCloseTo(0.375, 9);
  });

  it("draws + surfaces in full side view and omits the ones pointing at the viewer", () => {
    const side = sideProfile(a);
    // Wing and canard sets are "+": 2 of 4 show each; the X booster fins show all 4, foreshortened.
    expect(side.surfaces.filter((s) => s.kind === "wing")).toHaveLength(2);
    expect(side.surfaces.filter((s) => s.kind === "booster_fin")).toHaveLength(4);
  });

  it("describes the airframe in words, tagged with how each part is known", () => {
    const text = describeAirframe(twoStage);
    expect(text.map((f) => f.text)).toContain("4 delta canards in + arrangement near the nose");
    expect(text.find((f) => f.part === "surfaces")!.basis).toBe("read from photo");
    expect(text.find((f) => f.part === "launch")!.basis).toBe("class-typical");
  });

  it("gives an unresearched round a class-typical spec", () => {
    const s = specFor("msl_unknown", "manpads_tube", [twoStage]);
    expect(s.confidence).toBe("class_typical");
    expect(s.launch.method).toBe("tube");
  });
});

describe("Slice F11: seed airframes", () => {
  const repo = path.join(__dirname, "..", "..", "..", "..");
  // Read the seed files directly: other test files hold the shared SQLite store while they re-seed it.
  const catalog = JSON.parse(fs.readFileSync(path.join(repo, "data", "seed", "systems.json"), "utf8")) as {
    systems: SamSystemRecord[];
    variants: VariantRecord[];
  };
  const missiles = loadMissileCatalogue(repo);

  it("lays out every catalogued round without degenerate geometry", () => {
    for (const sys of catalog.systems) {
      const silhouette = sys.schematic_profile?.silhouette_type ?? "two_stage_command";
      for (const m of missiles.get(sys.system_id) ?? []) {
        const dims = roundDims(m, silhouette, catalog.variants.filter((v) => v.system_id === sys.system_id));
        const a = resolveAirframe(specFor(m.missile_id, silhouette, m.airframe ? [m.airframe] : []), dims.lengthM, dims.diameterM);
        expect(a.outline.every(([x, r]) => Number.isFinite(x) && Number.isFinite(r) && r >= 0), m.missile_id).toBe(true);
        expect(a.outline[a.outline.length - 1]![0], m.missile_id).toBeCloseTo(dims.lengthM, 6);
        for (const s of a.surfaces) expect(s.span > 0 && s.root > 0 && s.x >= 0 && s.x + s.root <= a.L + 1e-9, `${m.missile_id} ${s.kind}`).toBe(true);
      }
    }
  });

  it("states documented launcher loads and reduced-smoke propellant (Slice F12)", () => {
    const akash = (missiles.get("sys_akash") ?? []).find((m) => m.missile_id === "msl_akash_mk1")!;
    expect(describeAirframe(akash.airframe!).find((f) => f.part === "launch")!.text).toContain("One launcher carries 3 rounds");
    const vl = (missiles.get("sys_vlsrsam") ?? [])[0]!;
    expect(vl.airframe!.launch.smoke).toBe("reduced");
    // Every SAMAR round now has a researched exterior read from the atlas's own photographs.
    expect((missiles.get("sys_samar") ?? []).every((m) => m.airframe?.confidence === "photo_read")).toBe(true);
  });

  it("uses a cited length wherever the simulator does", () => {
    const withLength = catalog.systems.filter((s) =>
      airframeDims(
        missiles.get(s.system_id) ?? [],
        s.schematic_profile?.silhouette_type ?? "two_stage_command",
        catalog.variants.filter((v) => v.system_id === s.system_id),
      ).lengthDocumented,
    );
    // Recorded on 1 December 2026; it should only grow as fact sheets are completed.
    expect(withLength.length).toBeGreaterThanOrEqual(8);
  });
});
