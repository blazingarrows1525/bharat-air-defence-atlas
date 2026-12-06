import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveAirframe, specFor } from "../../src/domain/airframe-spec";
import { roundDims } from "../../src/domain/exhibit-airframe";
import { exhibitMeasurements, finSpanMetres, measurementLabel } from "../../src/domain/exhibit-measure";
import { loadMissileCatalogue } from "../../src/infrastructure/seed/missile-catalogue";

const repoRoot = path.resolve(__dirname, "../../../..");
const all = [...loadMissileCatalogue(repoRoot).values()].flat();
const byId = new Map(all.map((m) => [m.missile_id, m]));

function measure(id: string) {
  const m = byId.get(id)!;
  const dims = roundDims(m, "two_stage_command");
  const spec = specFor(m.missile_id, "two_stage_command", m.airframe ? [m.airframe] : []);
  const a = resolveAirframe(spec, dims.lengthM, dims.diameterM);
  return { a, rows: exhibitMeasurements(m, dims, a) };
}

/** Slice S11: every number the exhibit draws names its basis; fin span is never called cited. */
describe("Slice S11: exhibit measuring tool", () => {
  it("Akash shows its cited length and diameter with their ids", () => {
    const { rows } = measure("msl_akash_mk1");
    const length = rows.find((r) => r.key === "length")!;
    const dia = rows.find((r) => r.key === "diameter")!;
    expect(length).toMatchObject({ value: "5.87 m", basisKind: "cited", ref: "clm_akash_011" });
    expect(dia).toMatchObject({ value: "350 mm", basisKind: "cited", ref: "src_ddp_akash" });
    expect(measurementLabel(length)).toBe("5.87 m · clm_akash_011");
  });

  it("Akash fin span is an estimate from the photographed proportions, tip to tip", () => {
    const { a, rows } = measure("msl_akash_mk1");
    const span = rows.find((r) => r.key === "fin_span")!;
    expect(span.basisKind).toBe("estimated");
    expect(span.ref).toBe("src_wm_akash_aero2011");
    expect(span.basis).toMatch(/not a published figure/);
    expect(span.value.startsWith("≈ ")).toBe(true);
    // Wings: span 1.08 body diameters each side of a 350 mm body.
    expect(finSpanMetres(a)).toBeCloseTo(2 * (0.175 + 1.08 * 0.35), 2);
    expect(measurementLabel(span)).toMatch(/· estimated$/);
  });

  it("no measurement is labelled cited without an id, for every catalogued round", () => {
    for (const m of all) {
      const { rows } = measure(m.missile_id);
      for (const r of rows) {
        if (r.basisKind === "cited") expect(r.ref, `${m.missile_id} ${r.key}`).toMatch(/^(clm|src)_/);
        if (r.key === "fin_span") expect(r.basisKind).not.toBe("cited");
        expect(r.metres).toBeGreaterThan(0);
      }
    }
  });

  it("a round with no published length says so", () => {
    const unpublished = all.find((m) => !m.facts.some((f) => f.key === "length_mm") && m.variant_ids.length === 0);
    if (!unpublished) return;
    const { rows } = measure(unpublished.missile_id);
    expect(rows.find((r) => r.key === "length")!.basisKind).toBe("class_typical");
  });
});
