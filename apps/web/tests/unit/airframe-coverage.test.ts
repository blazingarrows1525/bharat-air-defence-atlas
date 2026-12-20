import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadMissileCatalogue } from "../../src/infrastructure/seed/missile-catalogue";

const repoRoot = path.resolve(__dirname, "../../../..");

/** Slice S2: every round has a researched exterior or a stated reason why none is published. */
describe("Slice S2: airframe coverage", () => {
  const rounds = [...loadMissileCatalogue(repoRoot).values()].flat();

  it("covers every missile type exactly once", () => {
    expect(rounds.length).toBe(57);
    for (const m of rounds) {
      expect(Boolean(m.airframe) !== Boolean(m.airframe_unpublished), m.missile_id).toBe(true);
    }
  });

  it("states why Trishul, 40N6, HQ-9 and HQ-9B have no researched exterior", () => {
    const missing = rounds.filter((m) => m.airframe_unpublished).map((m) => m.missile_id).sort();
    // P4 rounds come from text sources only, so they carry a stated reason instead of a read exterior.
    expect(missing).toEqual(["msl_40n6", "msl_57e6", "msl_5v55r", "msl_9m330", "msl_aad", "msl_ad1", "msl_aim120_sl", "msl_arrow2", "msl_aspide2000", "msl_camm", "msl_hq16", "msl_hq7", "msl_hq9", "msl_hq9b", "msl_iris_t_sl", "msl_pdv", "msl_r440", "msl_stunner", "msl_tamir", "msl_thaad", "msl_trishul"]);
    for (const m of rounds.filter((r) => r.airframe_unpublished)) {
      expect(m.airframe_unpublished!.reason.length).toBeGreaterThan(40);
      expect(m.airframe_unpublished!.searched.length).toBeGreaterThan(0);
    }
  });
});
