import { describe, expect, it } from "vitest";
import { getAtlasService } from "../../src/application/atlas-service";
import { buildFlight, flightInputsFor, PLATFORM_LAUNCH_HEIGHT_M } from "../../src/domain/launch-simulation";
import { buildAcousticTrack } from "../../src/domain/launch-acoustics";
import { launchChoreography } from "../../src/domain/launch-choreography";
import { fingerprintDistance, FINGERPRINT_THRESHOLD, soundFingerprint, voiceForRound, type SoundFingerprint } from "../../src/domain/motor-voice";

/** P3: every round has a sound of its own; the page says which part of the difference is evidence. */
interface Round {
  id: string;
  full: SoundFingerprint;
  documented: SoundFingerprint;
  ringHz: number;
  lowShelfDb: number;
  launcherDb: number;
}

function rounds(): Round[] {
  const service = getAtlasService();
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 100 });
  const out: Round[] = [];
  for (const s of systems) {
    const d = service.getSystemDossier(s.slug);
    if (!d) continue;
    for (const m of d.missiles ?? []) {
      const variant = d.variants.find((v) => m.variant_ids.includes(v.variant_id)) ?? d.variants[0];
      if (!variant) continue;
      const inputs = flightInputsFor(variant, m);
      const flight = buildFlight(inputs);
      const voice = voiceForRound(m, flight, m.missile_id);
      const steps = launchChoreography({ platform: inputs.platform, method: m.airframe?.launch.method ?? null }).steps;
      const track = buildAcousticTrack(flight, PLATFORM_LAUNCH_HEIGHT_M[inputs.platform], 0.05, null, voice, steps);
      out.push({
        id: m.missile_id,
        full: soundFingerprint(track, voice, steps, ""),
        documented: soundFingerprint(track, voice, steps, "", { character: false }),
        ringHz: voice.timbre!.ringHz,
        lowShelfDb: voice.timbre!.lowShelfDb,
        launcherDb: voice.timbre!.launcherDb,
      });
    }
  }
  return out;
}

describe("P3: a distinct sound for every round", () => {
  const all = rounds();
  const byId = new Map(all.map((r) => [r.id, r]));

  it("no two of the atlas's rounds sound alike", () => {
    expect(all.length).toBe(57);
    const close: string[] = [];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        if (fingerprintDistance(all[i]!.full, all[j]!.full) < FINGERPRINT_THRESHOLD) close.push(`${all[i]!.id}|${all[j]!.id}`);
    expect(close).toEqual([]);
  });

  it("on documented evidence alone, only rounds with matching records still collide", () => {
    // Identical or near-identical records, and two rounds with no published size at all (both fall
    // back to the same class-typical figures and canister launch).
    const SAME_RECORDS = new Set(["msl_9m33m2|msl_9m33m3", "msl_9m313|msl_9m39", "msl_9m313|msl_igla_s", "msl_9m39|msl_igla_s", "msl_akash_ng|msl_pac3_cri", "msl_aad|msl_pdv", "msl_hq16|msl_iris_t_sl"]);
    const collisions: string[] = [];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        if (fingerprintDistance(all[i]!.documented, all[j]!.documented) < FINGERPRINT_THRESHOLD) collisions.push([all[i]!.id, all[j]!.id].sort().join("|"));
    for (const c of collisions) expect(SAME_RECORDS.has(c), c).toBe(true);
    // Derby and Python-5 differ in documented length, so they no longer collide.
    expect(collisions).not.toContain("msl_derby|msl_python5");
  });

  it("thin rounds ring higher, large separating boosters weigh more, tubes ring", () => {
    expect(byId.get("msl_9m39")!.ringHz).toBeGreaterThan(byId.get("msl_akash_mk1")!.ringHz);
    expect(byId.get("msl_v750")!.lowShelfDb).toBeGreaterThan(byId.get("msl_akash_mk1")!.lowShelfDb);
    expect(byId.get("msl_9m39")!.launcherDb).toBeGreaterThan(byId.get("msl_akash_mk1")!.launcherDb);
  });
});
