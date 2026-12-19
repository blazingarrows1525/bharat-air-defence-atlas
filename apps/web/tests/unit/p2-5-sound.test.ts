import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildFlight, flightInputsFor, PLATFORM_LAUNCH_HEIGHT_M } from "@/domain/launch-simulation";
import { buildAcousticTrack, soundFrame, type ListenerState } from "@/domain/launch-acoustics";
import { launchChoreography } from "@/domain/launch-choreography";
import { biomeFromEvidence } from "@/domain/site-biome";
import { fingerprintDistance, FINGERPRINT_THRESHOLD, motorVoiceFor, soundFingerprint, type MotorVoice } from "@/domain/motor-voice";
import type { MissileTypeView, VariantRecord } from "@/domain/types";

/**
 * P2-5: each round's model sound is its own where the archive documents a difference: motor type
 * from its records, thrust and nozzle from its flight, machinery from its launch method and
 * echoes from its site. Rounds with identical documented figures share a sound, and say so.
 */
const seed = path.resolve(__dirname, "../../../../data/seed");
const cat = JSON.parse(fs.readFileSync(path.join(seed, "systems.json"), "utf8")) as { variants: VariantRecord[] };
const missiles = (JSON.parse(fs.readFileSync(path.join(seed, "missiles.json"), "utf8")) as { missiles: MissileTypeView[] }).missiles.map((m) => ({ ...m, facts: m.facts.map((f) => ({ ...f, source: null })) }));
const airRaw = JSON.parse(fs.readFileSync(path.join(seed, "airframes.json"), "utf8"));
const airframes = (Array.isArray(airRaw) ? airRaw : airRaw.airframes) as Array<{ missile_id: string; note?: string; basis: Array<{ note?: string }>; launch?: { method?: string } }>;
const claims = fs
  .readFileSync(path.join(seed, "claims.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as { claim_id: string; subject_id: string; predicate: string; object_value: unknown; review_status: string });

function round(id: string) {
  const m = missiles.find((x) => x.missile_id === id)!;
  const v = cat.variants.find((x) => m.variant_ids.includes(x.variant_id))!;
  const inputs = flightInputsFor(v, m);
  const flight = buildFlight(inputs);
  const a = airframes.find((x) => x.missile_id === id);
  const prop = m.facts.find((f) => f.key === "propulsion" && f.value_text);
  const voice: MotorVoice = motorVoiceFor({
    missileId: id,
    airframeText: a ? [a.note ?? "", ...a.basis.map((b) => b.note ?? "")].join(" ") : null,
    propulsionFact: prop ? { text: prop.value_text!, sourceId: prop.source_id } : null,
    boosterSeparates: flight.vehicle.boosterSeparates,
  });
  const steps = launchChoreography({ platform: inputs.platform, method: (a?.launch?.method as never) ?? null, chassis: null, reducedMotion: false }).steps;
  const naval = inputs.platform === "vertical_naval" || inputs.platform === "inclined_naval";
  const site = biomeFromEvidence(claims.filter((c) => c.subject_id === m.system_id), naval).biome;
  const track = buildAcousticTrack(flight, PLATFORM_LAUNCH_HEIGHT_M[inputs.platform], 0.05, null, voice, steps);
  return { m, flight, voice, steps, site, track, fp: soundFingerprint(track, voice, steps, site) };
}

describe("P2-5: motor type from the round's own records", () => {
  it("reads an integral rocket-ramjet, a dual-pulse motor and a separating booster", () => {
    expect(round("msl_akash_mk1").voice.motorType).toBe("integral_rocket_ramjet");
    expect(round("msl_3m9").voice.motorType).toBe("integral_rocket_ramjet");
    expect(round("msl_pac3_mse").voice).toMatchObject({ motorType: "dual_pulse", secondIgnition: true });
    expect(round("msl_v750").voice.motorType).toBe("separating_booster");
  });
  it("does not read a negation as evidence, and labels the class default", () => {
    // Akash-NG's record says "no ramjet intakes".
    const ng = round("msl_akash_ng").voice;
    expect(ng.motorType).toBe("boost_sustain_default");
    expect(ng.basis.kind).toBe("class");
    expect(ng.basis.note).toContain("no propulsion record");
  });
  it("gives every round its own noise seed", () => {
    expect(new Set(missiles.map((m) => round(m.missile_id).voice.seed)).size).toBe(missiles.length);
  });
});

describe("P2-5: sound fingerprints across all 49 rounds", () => {
  // Rounds whose documented figures, launch method and site are identical, so the model cannot
  // tell them apart. Anything else that collides is a regression.
  const SAME_EVIDENCE = new Set(["msl_9m33m2|msl_9m33m3", "msl_derby|msl_python5", "msl_9m313|msl_9m39", "msl_9m313|msl_igla_s", "msl_9m39|msl_igla_s",
    // P4: no published size for either round of each pair, same class and launch.
    "msl_aad|msl_pdv", "msl_hq16|msl_iris_t_sl"]);
  const all = missiles.map((m) => ({ id: m.missile_id, ...round(m.missile_id) }));

  it("differ by at least the threshold for every pair the evidence distinguishes", () => {
    expect(all).toHaveLength(49);
    const collisions: string[] = [];
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const d = fingerprintDistance(all[i]!.fp, all[j]!.fp);
        if (d < FINGERPRINT_THRESHOLD) collisions.push([all[i]!.id, all[j]!.id].sort().join("|"));
      }
    }
    expect(new Set(collisions)).toEqual(SAME_EVIDENCE);
  });
  it("collide only where the documented inputs are the same or within a few per cent", () => {
    for (const pair of SAME_EVIDENCE) {
      const [a, b] = pair.split("|").map((id) => all.find((x) => x.id === id)!);
      // Same system, or two comparators whose rounds have no published size at all (P4).
      if (pair !== "msl_hq16|msl_iris_t_sl") expect(a!.m.system_id).toBe(b!.m.system_id);
      // Same burn times, propellant within 2% (documented masses differ by about 1% at most).
      a!.flight.vehicle.phases.forEach((p, k) => {
        const q = b!.flight.vehicle.phases[k]!;
        expect(p.burnTimeS).toBeCloseTo(q.burnTimeS, 6);
        expect(Math.abs(p.propellantKg - q.propellantKg) / q.propellantKg).toBeLessThan(0.02);
      });
      expect(a!.flight.vehicle.diameterM).toBeCloseTo(b!.flight.vehicle.diameterM, 6);
    }
  });
});

describe("P2-5: what the motor type changes", () => {
  const listener: ListenerState = { x: -300, y: 2, z: 400, rx: 0.8, ry: 0, rz: 0.6, attached: false, onboard: false };
  it("a ramjet sustains lower, smoother and with a buzz", () => {
    const ram = round("msl_akash_mk1");
    const tSustain = 8; // inside the sustain phase (boost lasts 4 s)
    const withVoice = soundFrame(ram.track, listener, tSustain, 3, [], ram.voice);
    const plain = soundFrame(ram.track, listener, tSustain, 3, [], null);
    expect(withVoice.buzzGain).toBeGreaterThan(0);
    expect(withVoice.roarHz).toBeLessThan(plain.roarHz);
    expect(withVoice.crackleGain).toBeLessThan(plain.crackleGain);
  });
  it("adds a dual-pulse motor's second ignition and the launcher's own noises", () => {
    expect(round("msl_pac3_mse").track.events.map((e) => e.kind)).toEqual(expect.arrayContaining(["second_ignition", "rail_release", "cover_pop"]));
    expect(round("msl_akash_mk1").track.events.map((e) => e.kind)).toContain("rail_release");
    expect(round("msl_akash_mk1").track.events.map((e) => e.kind)).not.toContain("second_ignition");
  });
});
