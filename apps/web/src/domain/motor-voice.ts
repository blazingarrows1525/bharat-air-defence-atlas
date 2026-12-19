/**
 * P2-5: what makes each round's model sound its own. The motor's character comes from what the
 * archive documents about its propulsion (an integral rocket-ramjet, a dual-pulse motor, a
 * separating booster); without such a record the round uses the class default and the page says
 * so. Thrust, exhaust speed and nozzle size still come from the flight model. Launcher machinery
 * follows the launch method (P2-2), and reflections follow the site. Nothing here is a recording.
 */
import type { AcousticTrack } from "./launch-acoustics";
import type { MissileTypeView } from "./types";
import type { FlightSolution } from "./flight-dynamics";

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
  /** P3: this round's timbre (documented size and launch, plus an illustrative character). */
  timbre?: VoiceTimbre;
}

/**
 * P3: what makes one round's model sound its own beyond its motor type. The documented part comes
 * from the round's recorded diameter and length, its launch method and its motor family; the
 * illustrative character (a seeded pitch, flutter and transient pitch) separates rounds whose
 * records are the same, and is labelled as such on the page.
 */
export interface VoiceTimbre {
  /** A ring set by the body diameter, Hz, and its gain, dB (thin rounds ring higher). */
  ringHz: number;
  ringDb: number;
  /** The body's longitudinal mode from its length, Hz, and gain, dB. */
  lengthModeHz: number;
  lengthModeDb: number;
  /** The launcher's own resonance: a tube, canister or deck cell rings, a rail barely does. */
  launcherHz: number;
  launcherDb: number;
  /** Low-shelf weight (large boosters) and high-shelf brightness (reduced-smoke, shoulder motors), dB. */
  lowShelfDb: number;
  highShelfDb: number;
  /** Illustrative character: roar pitch factor, flame flutter rate and depth, transient pitch. */
  characterK: number;
  flutterRate: number;
  flutterDepth: number;
  transientRate: number;
}

export interface TimbreInput {
  missileId: string;
  diameterM: number;
  lengthM: number;
  motorType: MotorType;
  launchMethod?: "rail" | "canister" | "tube" | "twin_arm" | "vls_cell" | "vertical" | null;
  launchMode?: "hot" | "cold" | "soft" | null;
  smoke?: "standard" | "reduced" | null;
  boosterSeparates: boolean;
  shoulder: boolean;
}

function unit(id: string, salt: number): number {
  let h = 2166136261 ^ Math.imul(salt, 2654435761);
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100_000) / 100_000;
}

const LAUNCHER_RESONANCE: Record<NonNullable<TimbreInput["launchMethod"]>, { hz: number; db: number }> = {
  rail: { hz: 420, db: 0.5 },
  twin_arm: { hz: 330, db: 1.5 },
  canister: { hz: 520, db: 3.5 },
  tube: { hz: 900, db: 4 },
  vls_cell: { hz: 240, db: 4.5 },
  vertical: { hz: 300, db: 2.5 },
};

/** P3: a catalogued round's full voice: its motor type from records plus its timbre (as the simulator plays it). */
export function voiceForRound(m: MissileTypeView | null, flight: Pick<FlightSolution, "vehicle" | "missileClass">, fallbackId: string): MotorVoice {
  const base = motorVoiceFor(motorEvidenceFromRound(m, flight.vehicle.boosterSeparates, fallbackId));
  const timbre = voiceTimbreFor({
    missileId: m?.missile_id ?? fallbackId,
    diameterM: flight.vehicle.diameterM,
    lengthM: flight.vehicle.lengthM,
    motorType: base.motorType,
    launchMethod: m?.airframe?.launch.method ?? null,
    launchMode: flight.vehicle.launchMode,
    smoke: m?.airframe?.launch.smoke ?? null,
    boosterSeparates: flight.vehicle.boosterSeparates,
    shoulder: flight.missileClass === "manpads",
  });
  return { ...base, timbre };
}

export function voiceTimbreFor(t: TimbreInput): VoiceTimbre {
  const c = 343;
  const d = Math.max(0.05, t.diameterM);
  const L = Math.max(0.8, t.lengthM);
  const launcher = LAUNCHER_RESONANCE[t.launchMethod ?? "rail"];
  let bright = Math.min(2, Math.max(-1.5, (0.25 - d) * 6));
  if (t.smoke === "reduced") bright += 3;
  if (t.shoulder) bright += 4;
  if (t.motorType === "integral_rocket_ramjet") bright -= 3;
  if (t.motorType === "dual_pulse") bright += 1;
  if (t.launchMode === "cold") bright -= 1.5;
  return {
    ringHz: Math.min(2400, Math.max(150, c / (Math.PI * d))),
    ringDb: 3.5 + (t.motorType === "separating_booster" ? 1 : 0),
    lengthModeHz: Math.min(900, Math.max(40, (2 * c) / L)),
    lengthModeDb: 3,
    launcherHz: launcher.hz,
    launcherDb: launcher.db,
    lowShelfDb: Math.min(7, Math.max(-4, 16 * (d - 0.22))) + (t.boosterSeparates ? 2 : 0),
    highShelfDb: bright,
    characterK: 0.9 + 0.2 * unit(t.missileId, 11),
    flutterRate: 0.7 + 0.8 * unit(t.missileId, 12),
    flutterDepth: 0.14 + 0.14 * unit(t.missileId, 13),
    transientRate: Math.min(1.6, Math.max(0.7, Math.sqrt(0.35 / d))) * (0.96 + 0.08 * unit(t.missileId, 14)),
  };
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

/** The motor evidence of a catalogued round: its airframe notes and propulsion fact (P2-5, shared by P3). */
export function motorEvidenceFromRound(m: MissileTypeView | null, boosterSeparates: boolean, fallbackId: string): MotorEvidence {
  const air = m?.airframe ? [m.airframe.note ?? "", ...m.airframe.basis.map((b) => b.note ?? "")].join(" ") : null;
  const prop = m?.facts.find((f) => f.key === "propulsion" && f.value_text);
  return {
    missileId: m?.missile_id ?? fallbackId,
    airframeText: air,
    propulsionFact: prop ? { text: prop.value_text!, sourceId: prop.source_id } : null,
    boosterSeparates,
  };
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
  /** P3: timbre from documented size and launch (Hz, dB), and the illustrative character. */
  ringHz: number;
  lengthModeHz: number;
  launcherHz: number;
  lowShelfDb: number;
  highShelfDb: number;
  characterK: number;
  flutterRate: number;
}

/** Roar peak frequency (Strouhal ~ 0.2 on exhaust speed over exit diameter), as the sound model uses. */
const STROUHAL = 0.2;

/**
 * Summarises the model sound of one round as a few numbers, from the same track and voice the
 * synthesiser uses, so rounds can be compared without playing audio.
 */
export function soundFingerprint(
  track: AcousticTrack,
  voice: MotorVoice,
  machinery: readonly string[] = [],
  site = "",
  opts: { character?: boolean } = {}
): SoundFingerprint {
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
    ringHz: voice.timbre?.ringHz ?? 0,
    lengthModeHz: voice.timbre?.lengthModeHz ?? 0,
    launcherHz: voice.timbre?.launcherHz ?? 0,
    lowShelfDb: voice.timbre?.lowShelfDb ?? 0,
    highShelfDb: voice.timbre?.highShelfDb ?? 0,
    // The illustrative character counts only when asked: "what the records distinguish" leaves it out.
    characterK: opts.character === false ? 1 : (voice.timbre?.characterK ?? 1),
    flutterRate: opts.character === false ? 1 : (voice.timbre?.flutterRate ?? 1),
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
    (a.site === b.site ? 0 : 1) +
    rel(a.ringHz, b.ringHz) +
    rel(a.lengthModeHz, b.lengthModeHz) +
    rel(a.launcherHz, b.launcherHz) +
    Math.abs(a.lowShelfDb - b.lowShelfDb) / 12 +
    Math.abs(a.highShelfDb - b.highShelfDb) / 12 +
    rel(a.characterK, b.characterK) * 4 +
    rel(a.flutterRate, b.flutterRate);
  return d;
}

/** Below this distance two rounds sound the same in the model. */
export const FINGERPRINT_THRESHOLD = 0.03;
