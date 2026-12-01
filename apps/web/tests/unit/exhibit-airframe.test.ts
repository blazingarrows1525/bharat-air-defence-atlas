import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { airframeDims, layoutAirframe, SILHOUETTE_DEFAULTS } from "../../src/domain/exhibit-airframe";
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

describe("Slice F10: procedural exhibit proportions", () => {
  it("takes length and diameter from the first round that documents both", () => {
    const d = airframeDims([missile("A", 5780, 350, 1), missile("B", 4000, 200)], "two_stage_command");
    expect(d).toMatchObject({ lengthM: 5.78, diameterM: 0.35, stages: 1, lengthDocumented: true, diameterDocumented: true, missileName: "A" });
    expect(airframeDims([missile("A", 5780, null)], "two_stage_command").diameterDocumented).toBe(false);
  });

  it("falls back to class-typical proportions and says so", () => {
    const d = airframeDims([missile("A", null, null)], "manpads_tube");
    expect(d.lengthDocumented).toBe(false);
    expect(d.lengthM).toBe(SILHOUETTE_DEFAULTS.manpads_tube.lengthM);
  });

  it("keeps the real slenderness and a nose of at most 3.2 calibres", () => {
    const dims = { lengthM: 5.78, diameterM: 0.35, stages: 1 as const, lengthDocumented: true, diameterDocumented: true, missileName: "Akash" };
    const a = layoutAirframe(dims, 5.6);
    expect((2 * a.r) / 5.6).toBeCloseTo(0.35 / 5.78, 6);
    expect(a.noseLen).toBeLessThanOrEqual(3.2 * 2 * a.r + 1e-9);
    expect(a.tail).toBeCloseTo(-2.8, 9);
    expect(a.bodyStart + a.bodyLen + a.noseLen).toBeCloseTo(2.8, 9);
    expect(a.boosterFins).toBeNull();
  });

  it("adds a wider booster with its own fins for two-stage rounds", () => {
    const a = layoutAirframe({ lengthM: 10.6, diameterM: 0.5, stages: 2, lengthDocumented: true, diameterDocumented: true, missileName: "V-750" });
    expect(a.boosterLen).toBeGreaterThan(0);
    expect(a.rBooster).toBeGreaterThan(a.r);
    expect(a.boosterFins?.span).toBeGreaterThan(a.tailFins.span);
  });

  it("uses a cited length wherever the simulator does", () => {
    // Read the seed files directly: other test files hold the shared SQLite store while they re-seed it.
    const catalog = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "..", "..", "..", "data", "seed", "systems.json"), "utf8"),
    ) as { systems: SamSystemRecord[]; variants: VariantRecord[] };
    const missiles = loadMissileCatalogue(path.join(__dirname, "..", "..", "..", ".."));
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
