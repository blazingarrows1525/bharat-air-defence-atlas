import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sampleFlight } from "@/domain/flight-dynamics";
import { buildFlight, flightInputsFor } from "@/domain/launch-simulation";
import { aerialTargetTests, debrisPieces, debrisPosition, flashIntensity, interceptPlan, INTERCEPT_HOLD_S, targetPosition, TARGET_SPEED_MS } from "@/domain/intercept-demo";
import { buildAcousticTrack } from "@/domain/launch-acoustics";
import { buildTargetPieces, triangleCount } from "@/components/launch-platform-models";
import type { MissileTypeView, SamSystemRecord, VariantRecord } from "@/domain/types";

/**
 * P2-10: the illustrative intercept is scripted onto the modelled fly-out. It never changes the
 * missile's flight, the target meets the missile exactly at the chosen point, and the debris falls.
 */
const seed = path.resolve(__dirname, "../../../../data/seed");
const catalog = JSON.parse(fs.readFileSync(path.join(seed, "systems.json"), "utf8")) as { systems: SamSystemRecord[]; variants: VariantRecord[] };
const missiles = (JSON.parse(fs.readFileSync(path.join(seed, "missiles.json"), "utf8")) as { missiles: MissileTypeView[] }).missiles.map(
  (m) => ({ ...m, facts: m.facts.map((f) => ({ ...f, source: null })) })
);
const claims = fs
  .readFileSync(path.join(seed, "claims.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as { claim_id: string; subject_id: string; object_value: unknown; review_status: string });
const cat = { systems: catalog.systems, claims };

function flightFor(systemSlug: string) {
  const sys = catalog.systems.find((s) => s.slug === systemSlug)!;
  const variant = catalog.variants.find((v) => v.system_id === sys.system_id)!;
  const missile = missiles.find((m) => m.variant_ids.includes(variant.variant_id)) ?? null;
  return buildFlight(flightInputsFor(variant, missile));
}

describe("P2-10: intercept plan", () => {
  for (const slug of ["akash", "s400-triumf", "barak-8", "vshorads", "qrsam"]) {
    it(`${slug}: the meeting point lies on the modelled fly-out`, () => {
      const flight = flightFor(slug);
      const plan = interceptPlan(flight, 3)!;
      expect(plan).not.toBeNull();
      const ignition = flight.events.find((e) => e.key === "ignition")?.t ?? 0;
      expect(plan.tHit).toBeGreaterThanOrEqual(ignition + 2.5 - 1e-9);
      expect(plan.tHit).toBeLessThan(flight.durationS);
      const s = sampleFlight(flight, plan.tHit);
      expect(plan.hit[0]).toBeCloseTo(s.s, 6);
      expect(plan.hit[1]).toBeCloseTo(s.h + 3, 6);
      expect(plan.hit[2]).toBe(0);
      expect(plan.endT).toBeCloseTo(plan.tHit + INTERCEPT_HOLD_S, 9);
    });
  }

  it("flies the target straight at a constant speed to the meeting point", () => {
    const plan = interceptPlan(flightFor("akash"), 3)!;
    const at = targetPosition(plan, plan.tHit);
    expect(at[0]).toBeCloseTo(plan.hit[0], 6);
    expect(at[1]).toBeCloseTo(plan.hit[1], 6);
    const a = targetPosition(plan, plan.tHit - 2);
    const b = targetPosition(plan, plan.tHit - 1);
    expect(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])).toBeCloseTo(TARGET_SPEED_MS, 3);
    // Inbound: earlier it was further downrange.
    expect(a[0]).toBeGreaterThan(plan.hit[0]);
  });

  it("drops debris to the ground and flashes once", () => {
    const plan = interceptPlan(flightFor("akash"), 3)!;
    const { big, small } = debrisPieces(plan, 5, 90);
    expect(big).toHaveLength(5);
    expect(small).toHaveLength(90);
    for (const p of [...big, ...small]) {
      const start = debrisPosition(plan, p, 0);
      expect(start[0]).toBeCloseTo(plan.hit[0], 6);
      expect(debrisPosition(plan, p, 5000)[1]).toBeCloseTo(0.3, 6);
    }
    expect(flashIntensity(-0.1)).toBe(0);
    expect(flashIntensity(0)).toBeGreaterThan(3);
    expect(flashIntensity(2)).toBeLessThan(0.05);
  });

  it("silences the motor at the meeting point and adds the burst sound", () => {
    const flight = flightFor("akash");
    const plan = interceptPlan(flight, 3)!;
    const track = buildAcousticTrack(flight, 3, 0.05, plan);
    const after = Array.from(track.t).findIndex((t) => t >= plan.tHit + 0.05);
    expect(track.thrust[after]).toBe(0);
    expect(track.events.some((e) => e.kind === "intercept" && Math.abs(e.t - plan.tHit) < 1e-9)).toBe(true);
    expect(buildAcousticTrack(flight, 3).events.some((e) => e.kind === "intercept")).toBe(false);
  });

  it("keeps the target drone well inside the triangle budget", () => {
    const n = buildTargetPieces().reduce((sum, m) => sum + triangleCount(m), 0);
    expect(n).toBeGreaterThan(300);
    expect(n).toBeLessThan(20_000);
  });

  it("cites only claims that record a test against an aerial target", () => {
    const cites = (slug: string) => aerialTargetTests(cat.claims.filter((c) => c.subject_id === cat.systems.find((s) => s.slug === slug)!.system_id)).map((c) => c.claim_id);
    expect(cites("vlsrsam")).toEqual(expect.arrayContaining(["clm_vlsrsam_002"]));
    expect(cites("akash")).toContain("clm_akash_018");
    expect(cites("qrsam")).toContain("clm_qrsam_002");
    expect(cites("sea-cat")).toEqual([]);
    expect(cites("hq-9")).toEqual([]);
  });
});
