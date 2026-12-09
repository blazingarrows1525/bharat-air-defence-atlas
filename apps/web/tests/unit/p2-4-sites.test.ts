import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { biomeFromEvidence } from "@/domain/site-biome";
import { BIOME_FLORA, buildFloraModel, PLANTS, ROCKS } from "@/components/site-flora";
import { CREW_SPOTS, Parts, buildCrewFigure, triangleCount } from "@/components/launch-platform-models";

/** P2-4: richer generic sites. Default scenery follows the archive's evidence, never a name. */
const seed = path.resolve(__dirname, "../../../../data/seed");
const claims = fs
  .readFileSync(path.join(seed, "claims.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as { claim_id: string; subject_id: string; predicate: string; object_value: unknown; review_status: string });
const of = (id: string) => claims.filter((c) => c.subject_id === id);

describe("P2-4: default scenery from evidence", () => {
  it("picks the biome from where the system was fired, citing the claims", () => {
    expect(biomeFromEvidence(of("sys_vlsrsam"), false)).toMatchObject({ biome: "coastal_range" });
    expect(biomeFromEvidence(of("sys_vlsrsam"), false).claimIds).toContain("clm_vlsrsam_002");
    expect(biomeFromEvidence(of("sys_akash"), false)).toMatchObject({ biome: "highland", claimIds: ["clm_akash_018"] });
    expect(biomeFromEvidence(of("sys_samar"), false)).toMatchObject({ biome: "proving_ground", claimIds: ["clm_samar_002"] });
    expect(biomeFromEvidence(of("sys_kusha"), false)).toMatchObject({ biome: "coastal_range", claimIds: ["clm_kusha_001"] });
  });
  it("does not read a target or threat as the firing place", () => {
    // Barak-8's claim names sea-skimming missiles as targets, not a coastal firing.
    expect(biomeFromEvidence(of("sys_barak_8"), false)).toMatchObject({ biome: "proving_ground", claimIds: [] });
    expect(biomeFromEvidence([{ claim_id: "x", object_value: "tested against a high-altitude threat" }], false).biome).toBe("proving_ground");
  });
  it("says so when there is no record, and keeps ships at sea", () => {
    const none = biomeFromEvidence([], false);
    expect(none.claimIds).toEqual([]);
    expect(none.why).toContain("no record");
    expect(biomeFromEvidence(of("sys_vlsrsam"), true).biome).toBe("naval_deck");
  });
});

describe("P2-4: vegetation and rocks", () => {
  it("gives every natural biome at least three distinct plant and three distinct rock models", () => {
    for (const [biome, spec] of Object.entries(BIOME_FLORA)) {
      const models = new Set(spec.set.map((s) => s.model));
      expect([...models].filter((m) => PLANTS.includes(m)).length, biome).toBeGreaterThanOrEqual(3);
      expect([...models].filter((m) => ROCKS.includes(m)).length, biome).toBe(3);
    }
  });
  it("builds every model with vertex colours and a modest triangle count", () => {
    for (const m of [...PLANTS, ...ROCKS]) {
      const g = buildFloraModel(m, BIOME_FLORA.scrubland.palette, 3);
      expect(g.attributes.color, m).toBeDefined();
      const tris = g.attributes.position!.count / 3;
      expect(tris, m).toBeGreaterThan(20);
      expect(tris, m).toBeLessThan(6000);
      g.dispose();
    }
  });
  it("draws the three models of one kind differently", () => {
    const sizes = ROCKS.map((m) => {
      const g = buildFloraModel(m, BIOME_FLORA.highland.palette, 1);
      g.computeBoundingBox();
      const s = g.boundingBox!.getSize(new THREE.Vector3());
      g.dispose();
      return `${s.x.toFixed(2)}x${s.y.toFixed(2)}`;
    });
    expect(new Set(sizes).size).toBe(3);
  });
});

describe("P2-4: crew", () => {
  it("stands every crew figure at least 40 m from the launcher", () => {
    expect(CREW_SPOTS.length).toBeGreaterThanOrEqual(4);
    for (const [x, z] of CREW_SPOTS) expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(40);
  });
  it("builds each pose within budget", () => {
    for (const pose of ["ease", "point", "binoculars"] as const) {
      const p = new Parts();
      buildCrewFigure(p, pose);
      const n = triangleCount(p.build());
      expect(n).toBeGreaterThan(500);
      expect(n).toBeLessThan(8000);
    }
  });
});
