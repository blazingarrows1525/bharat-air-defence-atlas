/**
 * P2-5: what makes each round's model sound its own. The motor's character comes from what the
 * archive documents about its propulsion (an integral rocket-ramjet, a dual-pulse motor, a
 * separating booster); without such a record the round uses the class default and the page says
 * so. Thrust, exhaust speed and nozzle size still come from the flight model. Launcher machinery
 * follows the launch method (P2-2), and reflections follow the site. Nothing here is a recording.
 */
import type { AcousticTrack } from "./launch-acoustics";

export type MotorType = "integral_rocket_ramjet" | "dual_pulse" | "separating_booster" | "boost_sustain_default";

export interface MotorBasis {
  kind: "airframe" | "fact" | "flight" | "class";
  /** Missile id, source id or claim id behind the call (empty for the class default). */
  ref: string;
  note: string;
}

export interface MotorVoice {
  motorType: MotorType;
  basis: MotorBasis;
  /** Seed for this round's noise textures, so no two rounds share the same grain. */
  seed: number;
  /** Multiplier on the roar's spectral peak while sustaining (a ramjet burns slower and lower). */
  sustainPeakK: number;
  /** Crackle while sustaining relative to boost (subsonic ramjet combustion is smoother). */
  sustainCrackleK: number;
  /** Combustion buzz of a ramjet: frequency and level while sustaining (0 for others). */
  buzzHz: number;
  buzzLevel: number;
  /** Intake whistle of a ramjet while sustaining (0 for others). */
  whistleHz: number;
  whistleLevel: number;
  /** A second ignition at the start of the sustain phase (dual-pulse motors). */
  secondIgnition: boolean;
}

export interface MotorEvidence {
  missileId: string;
  /** The round's airframe note and basis notes (airframes.json). */
  airframeText?: string | null;
  /** The round's propulsion fact text, if any (missiles.json). */
  propulsionFact?: { text: string; sourceId: string | null } | null;
  /** True when the modelled flight drops a booster stage. */
  boosterSeparates: boolean;
}

function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100_000 + 11;
}

/** Reads the motor type from the round's own records; a negation ("no ramjet intakes") does not count. */
export function motorVoiceFor(ev: MotorEvidence): MotorVoice {
  const base: MotorVoice = {
    motorType: "boost_sustain_default",
    basis: { kind: "class", ref: "", note: "class-default boost and sustain (no propulsion record for this round)" },
    seed: seedOf(ev.missileId),
    sustainPeakK: 1,
    sustainCrackleK: 0.75,
    buzzHz: 0,
    buzzLevel: 0,
    whistleHz: 0,
    whistleLevel: 0,
    secondIgnition: false,
  };
  const air = ev.airframeText ?? "";
  if (/integral rocket[- ]ramjet/i.test(air) && !/\bno ramjet\b/i.test(air)) {
    return {
      ...base,
      motorType: "integral_rocket_ramjet",
      basis: { kind: "airframe", ref: ev.missileId, note: "integral rocket-ramjet, per its airframe record" },
      sustainPeakK: 0.62,
      sustainCrackleK: 0.25,
      buzzHz: 118,
      buzzLevel: 0.32,
      whistleHz: 3100,
      whistleLevel: 0.12,
    };
  }
  if (ev.propulsionFact && /dual[- ]pulse/i.test(ev.propulsionFact.text)) {
    return {
      ...base,
      motorType: "dual_pulse",
      basis: { kind: "fact", ref: ev.propulsionFact.sourceId ?? ev.missileId, note: `${ev.propulsionFact.text.toLowerCase()}, as reported` },
      sustainPeakK: 1.08,
      sustainCrackleK: 0.9,
      secondIgnition: true,
    };
  }
  if (ev.boosterSeparates) {
    return {
      ...base,
      motorType: "separating_booster",
      basis: { kind: "flight", ref: ev.missileId, note: "a booster stage that separates, then a smaller sustainer (from its documented stages)" },
      sustainCrackleK: 0.6,
    };
  }
  return base;
}

export interface SoundFingerprint {
  /** Thrust-weighted mean roar peak while boosting and while sustaining, Hz. */
  boostCentroidHz: number;
  sustainCentroidHz: number;
  /** Crackle and buzz as a 0-1 roughness while boosting and sustaining. */
  boostRoughness: number;
  sustainRoughness: number;
  /** Burn envelope: seconds of boost, seconds of sustain, sustain level relative to boost (dB). */
  boostS: number;
  sustainS: number;
  sustainDb: number;
  /** One-shot events in order (eject, ignition, second ignition, separation, machinery). */
  events: string[];
  /** The site whose reflections shape the sound. */
  site: string;
}

/** Roar peak frequency (Strouhal ~ 0.2 on exhaust speed over exit diameter), as the sound model uses. */
const STROUHAL = 0.2;

/**
 * Summarises the model sound of one round as a few numbers, from the same track and voice the
 * synthesiser uses, so rounds can be compared without playing audio.
 */
export function soundFingerprint(track: AcousticTrack, voice: MotorVoice, machinery: readonly string[] = [], site = ""): SoundFingerprint {
  let bW = 0, bF = 0, bR = 0, bS = 0, sW = 0, sF = 0, sR = 0, sS = 0;
  let boostLevel = 0, sustainLevel = 0;
  const peakT = Math.max(1, ...Array.from(track.thrust));
  // The boost phase is the first contiguous run near peak thrust; afterwards the motor sustains.
  let sustaining = false;
  for (let i = 0; i < track.t.length; i++) {
    const thrust = track.thrust[i]!;
    if (thrust <= 0) continue;
    if (!sustaining && i > 0 && track.thrust[i - 1]! > 0 && thrust < 0.7 * peakT && track.thrust[i - 1]! >= 0.7 * peakT) sustaining = true;
    const f = (STROUHAL * track.ue[i]!) / Math.max(0.01, track.de[i]!);
    const supersonic = track.ue[i]! > track.c[i]! ? 1 : 0;
    if (!sustaining) {
      bW += thrust;
      bF += thrust * f;
      bR += thrust * (0.3 + 0.7 * supersonic);
      bS += track.dt;
      boostLevel = Math.max(boostLevel, thrust);
    } else {
      const fk = f * voice.sustainPeakK;
      sW += thrust;
      sF += thrust * fk;
      sR += thrust * Math.min(1, (0.3 + 0.7 * supersonic) * voice.sustainCrackleK + voice.buzzLevel);
      sS += track.dt;
      sustainLevel = Math.max(sustainLevel, thrust);
    }
  }
  const events = [
    ...track.events.filter((e) => e.kind !== "burnout").map((e) => e.kind),
    ...(voice.secondIgnition && sS > 0 ? ["second_ignition"] : []),
    ...machinery,
  ];
  return {
    boostCentroidHz: bW > 0 ? bF / bW : 0,
    sustainCentroidHz: sW > 0 ? sF / sW : 0,
    boostRoughness: bW > 0 ? bR / bW : 0,
    sustainRoughness: sW > 0 ? sR / sW : 0,
    boostS: bS,
    sustainS: sS,
    sustainDb: boostLevel > 0 && sustainLevel > 0 ? 20 * Math.log10(sustainLevel / boostLevel) : -60,
    events,
    site,
  };
}

/**
 * Distance between two fingerprints: relative differences in pitch, roughness, envelope and level,
 * plus one unit for any difference in the sequence of one-shot events.
 */
export function fingerprintDistance(a: SoundFingerprint, b: SoundFingerprint): number {
  const rel = (x: number, y: number) => (x === 0 && y === 0 ? 0 : Math.abs(x - y) / Math.max(Math.abs(x), Math.abs(y)));
  const d =
    rel(a.boostCentroidHz, b.boostCentroidHz) +
    rel(a.sustainCentroidHz, b.sustainCentroidHz) +
    Math.abs(a.boostRoughness - b.boostRoughness) +
    Math.abs(a.sustainRoughness - b.sustainRoughness) +
    rel(a.boostS, b.boostS) +
    rel(a.sustainS, b.sustainS) +
    Math.abs(a.sustainDb - b.sustainDb) / 20 +
    (a.events.join(",") === b.events.join(",") ? 0 : 1) +
    (a.site === b.site ? 0 : 1);
  return d;
}

/** Below this distance two rounds sound the same in the model. */
export const FINGERPRINT_THRESHOLD = 0.03;
