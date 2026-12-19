import { describe, expect, it } from "vitest";
import { getAtlasService } from "../../src/application/atlas-service";
import { buildFlight, flightInputsFor } from "../../src/domain/launch-simulation";
import { motorEvidenceFromRound, motorVoiceFor } from "../../src/domain/motor-voice";
import { launchSignatureFor, phaseLook, signatureForFlight, smokeRatio, SIGNATURE_FAMILIES, type LaunchSignature } from "../../src/domain/launch-signature";

/** P3: every round's launch look comes from its own records, and families look different. */
function atlasSignatures(): Map<string, LaunchSignature> {
  const service = getAtlasService();
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 100 });
  const out = new Map<string, LaunchSignature>();
  for (const s of systems) {
    const d = service.getSystemDossier(s.slug);
    if (!d) continue;
    for (const m of d.missiles ?? []) {
      const variant = d.variants.find((v) => m.variant_ids.includes(v.variant_id)) ?? d.variants[0];
      if (!variant) continue;
      const inputs = flightInputsFor(variant, m);
      const flight = buildFlight(inputs);
      const voice = motorVoiceFor(motorEvidenceFromRound(m, flight.vehicle.boosterSeparates, m.missile_id));
      out.set(m.missile_id, signatureForFlight({ missileId: m.missile_id, voice, platform: inputs.platform, flight, airframe: m.airframe ?? null }));
    }
  }
  return out;
}

describe("P3 launch signatures", () => {
  const sigs = atlasSignatures();

  it("reads each family from the round's records", () => {
    expect(sigs.get("msl_akash_mk1")?.family).toBe("integral_rocket_ramjet");
    expect(sigs.get("msl_3m9")?.family).toBe("integral_rocket_ramjet");
    expect(sigs.get("msl_pac3_mse")?.family).toBe("dual_pulse");
    expect(sigs.get("msl_v750")?.family).toBe("separating_booster");
    expect(sigs.get("msl_5v27")?.family).toBe("separating_booster");
    expect(sigs.get("msl_48n6")?.family).toBe("cold_ejection");
    expect(sigs.get("msl_vlsrsam")?.family).toBe("reduced_smoke");
    expect(sigs.get("msl_9m39")?.family).toBe("shoulder_eject");
  });

  it("shows at least six distinct families across the atlas", () => {
    const families = new Set([...sigs.values()].map((s) => s.family));
    expect(families.size).toBeGreaterThanOrEqual(6);
    for (const f of families) expect(SIGNATURE_FAMILIES).toContain(f);
  });

  it("gives every family its own flame: no two share boost and sustain looks", () => {
    const byFamily = new Map<string, LaunchSignature>();
    for (const s of sigs.values()) if (!byFamily.has(s.family)) byFamily.set(s.family, s);
    const keys = [...byFamily.values()].map((s) =>
      JSON.stringify([s.boost.plume, s.boost.smoke, s.sustain?.plume ?? null, s.sustain?.smoke ?? null, s.transitionFlashS, s.ignitionFlashS])
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("does not let two rounds flicker alike", () => {
    const flickers = new Set([...sigs.values()].map((s) => `${s.flicker.fastHz.toFixed(3)}:${s.flicker.slowHz.toFixed(3)}`));
    expect(flickers.size).toBeGreaterThan(sigs.size * 0.9);
  });

  it("an integral rocket-ramjet shortens, cools and clears once the ramjet lights", () => {
    const s = sigs.get("msl_akash_mk1")!;
    const boost = phaseLook(s, "boost");
    const ramjet = phaseLook(s, "sustain");
    expect(ramjet.plume.lengthK).toBeLessThan(boost.plume.lengthK);
    expect(ramjet.plume.outer[1]).not.toBe(boost.plume.outer[1]);
    expect(smokeRatio(s, "sustain", "trailK")).toBeLessThan(0.3);
    expect(s.transitionFlashS).toBeGreaterThan(0);
  });

  it("reduced-smoke propellant thins any family's smoke and says so", () => {
    const plain = launchSignatureFor({ missileId: "x", motorType: "integral_rocket_ramjet", motorBasis: "test", platform: "vertical_land", launchMode: "hot", missileClass: "medium", boosterSeparates: false });
    const reduced = launchSignatureFor({ missileId: "x", motorType: "integral_rocket_ramjet", motorBasis: "test", platform: "vertical_land", launchMode: "hot", missileClass: "medium", boosterSeparates: false, smoke: "reduced" });
    expect(reduced.boost.smoke.trailK).toBeLessThan(plain.boost.smoke.trailK);
    expect(reduced.label).toMatch(/reduced smoke/);
  });

  it("flags the class default so the page can say no record set it", () => {
    const d = launchSignatureFor({ missileId: "y", motorType: "boost_sustain_default", motorBasis: "class default", platform: "inclined_land", launchMode: "hot", missileClass: "medium", boosterSeparates: false });
    expect(d.family).toBe("class_default");
    expect(d.classDefault).toBe(true);
  });
});
