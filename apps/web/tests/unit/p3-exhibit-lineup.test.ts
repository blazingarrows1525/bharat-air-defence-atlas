import { describe, expect, it } from "vitest";
import { buildLineup, formatMetres, selectHeroRounds, type LineupEntry } from "../../src/domain/exhibit-lineup";
import { getAtlasService } from "../../src/application/atlas-service";
import type { MissileTypeView } from "../../src/domain/types";

/** P3: the true-scale line-up and the exhibit hero are built only from cited figures. */
function entriesFromAtlas(): LineupEntry[] {
  const service = getAtlasService();
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 100 });
  return systems.flatMap((s) => {
    const d = service.getSystemDossier(s.slug);
    return d ? [{ system: d.system, missiles: d.missiles ?? [], variants: d.variants }] : [];
  });
}

describe("P3 exhibit line-up", () => {
  const lineup = buildLineup(entriesFromAtlas());

  it("draws only India-focus rounds, longest first", () => {
    expect(lineup.rounds.length).toBeGreaterThan(15);
    for (let i = 1; i < lineup.rounds.length; i++) {
      expect(lineup.rounds[i - 1]!.lengthM).toBeGreaterThanOrEqual(lineup.rounds[i]!.lengthM);
    }
    expect(lineup.rounds.some((r) => r.systemSlug.includes("patriot") || r.missileId.startsWith("msl_pac"))).toBe(false);
  });

  it("never draws a round whose length is not publicly verified; it names it instead", () => {
    const drawn = new Set(lineup.rounds.map((r) => r.missileId));
    for (const u of lineup.unmeasured) expect(drawn.has(u.missileId)).toBe(false);
    // Every drawn round's length is a positive measured figure.
    for (const r of lineup.rounds) expect(r.lengthM).toBeGreaterThan(0.5);
  });

  it("keeps the record a cited length rests on", () => {
    const akash = lineup.rounds.find((r) => r.missileId === "msl_akash_mk1");
    expect(akash?.lengthM).toBeCloseTo(5.87, 2);
    expect(akash?.lengthRef?.claimId).toBe("clm_akash_011");
  });

  it("groups rounds by service status", () => {
    const groups = new Set(lineup.rounds.map((r) => r.group));
    expect(groups.has("service")).toBe(true);
    expect(groups.has("heritage")).toBe(true);
  });

  it("opens the hero on researched exteriors, preferred rounds first", () => {
    const hero = selectHeroRounds(lineup.rounds);
    expect(hero.length).toBeGreaterThanOrEqual(3);
    expect(hero.length).toBeLessThanOrEqual(6);
    expect(hero[0]!.missileId).toBe("msl_akash_mk1");
    for (const r of hero) {
      expect(r.airframe).not.toBeNull();
      expect(r.confidence).not.toBe("class_typical");
    }
  });

  it("drops a round with no cited length from a synthetic entry", () => {
    const bare = {
      missile_id: "msl_test",
      system_id: "sys_test",
      variant_ids: [],
      name: "Test round",
      designation: null,
      status: "planned",
      class_hint: "short",
      stages: null,
      summary: "",
      facts: [],
      media_ids: [],
      airframe: null,
    } as unknown as MissileTypeView;
    const out = buildLineup([
      { system: { system_id: "sys_test", slug: "test", name: "Test", atlas_scope: "india_focus", schematic_profile: undefined } as unknown as LineupEntry["system"], missiles: [bare], variants: [] },
    ]);
    expect(out.rounds).toEqual([]);
    expect(out.unmeasured.map((u) => u.missileId)).toEqual(["msl_test"]);
  });

  it("stands the global comparators beside India's rounds only when asked (for /compare)", () => {
    const withCmp = buildLineup(entriesFromAtlas(), { includeComparators: true });
    const cmp = withCmp.rounds.filter((r) => r.group === "comparator");
    expect(cmp.length).toBeGreaterThan(0);
    expect(withCmp.rounds.length).toBeGreaterThan(lineup.rounds.length);
  });

  it("formats metres for captions", () => {
    expect(formatMetres(5.87)).toBe("5.87 m");
    expect(formatMetres(10.64)).toBe("10.6 m");
  });
});
