/**
 * Acoustic model for the launch simulator (illustrative, labelled "model sound" in the interface).
 *
 * It turns a modelled fly-out into what a listener at the camera would hear:
 * - motor sound power from the jet's mechanical power and an acoustic efficiency (NASA SP-8072);
 * - a spectral peak that scales with exhaust velocity over nozzle diameter (Strouhal scaling);
 * - aft-peaked directivity, spherical spreading and a ground reflection;
 * - ISO 9613 atmospheric absorption, which strips high frequencies with distance;
 * - the travel time of sound, solved as the emission (retarded) time for the camera position;
 * - Doppler shift, and Mach-wave arrivals (sonic booms) from supersonic flight.
 *
 * Pure functions only. components/launch-audio-engine.ts renders the result with the Web Audio API.
 * Nothing here models a target, seeker, guidance or engagement.
 */
import { G0, sampleFlight, standardAtmosphere, type FlightSolution } from "./flight-dynamics";
import type { LaunchRecordingView } from "./types";
import type { MotorVoice } from "./motor-voice";

/** Reference sound power, watts (0 dB). */
export const W_REF = 1e-12;
/** Fraction of the jet's mechanical power radiated as sound: about 0.5 % for rocket motors (NASA SP-8072). */
export const ACOUSTIC_EFFICIENCY = 0.005;
/** Strouhal number f·De/Ue at the peak of the overall rocket-noise spectrum (model value; order 0.02 to 0.05). */
export const PEAK_STROUHAL = 0.03;
/** Nozzle exit diameter as a fraction of the stage diameter (model assumption). */
export const NOZZLE_EXIT_FRACTION = 0.62;
/** Sound level that plays at full scale before the limiter. */
export const FULL_SCALE_SPL_DB = 132;
/** Real level differences are compressed by this factor so distant launches stay audible. */
export const LOUDNESS_COMPRESSION = 0.6;

/**
 * Atmospheric attenuation by octave band, dB per km, at 20 °C and 70 % relative humidity
 * (ISO 9613-2:1996 Table 2, computed with the ISO 9613-1 method).
 */
export const ABSORPTION_DB_PER_KM: ReadonlyArray<readonly [number, number]> = [
  [63, 0.1],
  [125, 0.3],
  [250, 1.1],
  [500, 2.8],
  [1000, 5.0],
  [2000, 9.0],
  [4000, 22.9],
  [8000, 76.6],
];

/**
 * Directivity index against the angle from the plume axis (0° = straight down the exhaust).
 * Rocket noise radiates most strongly aft, peaking roughly 40° to 60° off the plume axis, and is
 * weakest ahead of the vehicle. Model values.
 */
const DIRECTIVITY_DB: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [20, 3],
  [45, 5],
  [65, 3.5],
  [90, 0],
  [120, -4],
  [150, -7],
  [180, -9],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function interpolate(table: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= table[0]![0]) return table[0]![1];
  for (let i = 0; i < table.length - 1; i++) {
    const [x0, y0] = table[i]!;
    const [x1, y1] = table[i + 1]!;
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return table[table.length - 1]![1];
}

/** Speed of sound in the standard atmosphere, m/s. */
export function speedOfSoundAt(altitudeM: number): number {
  return standardAtmosphere(Math.max(0, altitudeM)).speedOfSoundMs;
}

/** Effective speed of sound along a straight path between two altitudes (harmonic mean of the ends). */
export function pathSoundSpeed(sourceAltM: number, listenerAltM: number): number {
  return 2 / (1 / speedOfSoundAt(sourceAltM) + 1 / speedOfSoundAt(listenerAltM));
}

/** Atmospheric absorption at a frequency, dB per km (log-log interpolation of the octave table). */
export function absorptionDbPerKm(freqHz: number): number {
  const T = ABSORPTION_DB_PER_KM;
  const [f0, a0] = T[0]!;
  if (freqHz <= f0) return a0 * (freqHz / f0) ** 2;
  for (let i = 0; i < T.length - 1; i++) {
    const [fa, aa] = T[i]!;
    const [fb, ab] = T[i + 1]!;
    if (freqHz <= fb) {
      const k = Math.log(freqHz / fa) / Math.log(fb / fa);
      return Math.exp(Math.log(aa) + k * (Math.log(ab) - Math.log(aa)));
    }
  }
  const [fl, al] = T[T.length - 1]!;
  // Above 8 kHz absorption grows roughly with the square of frequency.
  return al * (freqHz / fl) ** 2;
}

/** Frequency at which the air has absorbed `lossDb` over the path: the low-pass cutoff for a distance. */
export function absorptionCutoffHz(distanceM: number, lossDb = 6): number {
  if (distanceM <= 1) return 20_000;
  const needed = (lossDb * 1000) / distanceM;
  if (absorptionDbPerKm(20_000) < needed) return 20_000;
  if (absorptionDbPerKm(20) > needed) return 20;
  let lo = Math.log(20);
  let hi = Math.log(20_000);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (absorptionDbPerKm(Math.exp(mid)) < needed) lo = mid;
    else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}

/** Directivity index, dB, for an angle from the plume axis in degrees. */
export function directivityDb(thetaDeg: number): number {
  return interpolate(DIRECTIVITY_DB, clamp(thetaDeg, 0, 180));
}

export interface MotorNoise {
  /** Radiated acoustic power, watts. */
  powerW: number;
  /** Sound power level, dB re 1 pW. */
  powerLevelDb: number;
  /** Frequency of the spectral peak at the source, Hz. */
  peakHz: number;
  exhaustVelocityMs: number;
  exitDiameterM: number;
}

/** Sound radiated by a burning motor; null when the motor is not burning. */
export function motorNoise(thrustN: number, exhaustVelocityMs: number, exitDiameterM: number): MotorNoise | null {
  if (!(thrustN > 0)) return null;
  const ue = clamp(exhaustVelocityMs, 1600, 2900);
  const de = Math.max(0.02, exitDiameterM);
  const powerW = ACOUSTIC_EFFICIENCY * 0.5 * thrustN * ue;
  return { powerW, powerLevelDb: 10 * Math.log10(powerW / W_REF), peakHz: (PEAK_STROUHAL * ue) / de, exhaustVelocityMs: ue, exitDiameterM: de };
}

/** Sound pressure level at a distance: spreading, directivity and a +3 dB ground reflection. */
export function receivedSplDb(powerLevelDb: number, distanceM: number, thetaDeg: number): number {
  const r = Math.max(1, distanceM);
  return powerLevelDb + directivityDb(thetaDeg) - 10 * Math.log10(4 * Math.PI * r * r) + 3;
}

/** Playback gain (0 to 1) for a sound level: full scale at FULL_SCALE_SPL_DB, compressed below it. */
export function playbackGain(splDb: number): number {
  const rel = clamp((splDb - FULL_SCALE_SPL_DB) * LOUDNESS_COMPRESSION, -66, 0);
  return 10 ** (rel / 20);
}

/** Peak overpressure of the Mach wave (sonic boom) from a slender body, pascals (order-of-magnitude model). */
export function machWaveOverpressurePa(lengthM: number, distanceM: number, mach: number): number {
  if (!(mach > 1)) return 0;
  return 18 * (Math.max(0.5, lengthM) / 5) ** 0.75 * (1000 / Math.max(50, distanceM)) ** 0.75 * (mach * mach - 1) ** 0.125;
}

/* -------------------------------------------------------------------------------------------- */
/* Listener                                                                                      */
/* -------------------------------------------------------------------------------------------- */

/** Where the sound is heard: the camera, in scene metres (x along the ground track, y up). */
export interface ListenerState {
  x: number;
  y: number;
  z: number;
  /** The camera's right-hand unit vector, for stereo panning. */
  rx: number;
  ry: number;
  rz: number;
  /** Chase and on-board cameras ride with the missile: no travel time, no Doppler. */
  attached: boolean;
  onboard: boolean;
}

/** The launcher camera's position, used before the 3D stage reports one and in 2D mode. */
export function defaultListener(lengthM: number, launchHeightM: number): ListenerState {
  const x = -Math.max(28, lengthM * 6);
  const y = launchHeightM + 6;
  const z = Math.max(26, lengthM * 5);
  // Looking at the launch point: right = forward × up.
  const fx = -x;
  const fz = -z;
  const n = Math.hypot(fx, fz) || 1;
  return { x, y, z, rx: -fz / n, ry: 0, rz: fx / n, attached: false, onboard: false };
}

/* -------------------------------------------------------------------------------------------- */
/* Acoustic track: the flight resampled with what the sound model needs                          */
/* -------------------------------------------------------------------------------------------- */

export type AcousticEventKind = "eject_cold" | "eject_soft" | "ignition" | "separation" | "burnout" | "intercept" | "second_ignition" | "rail_release" | "cover_pop";

export interface AcousticEvent {
  kind: AcousticEventKind;
  /** Emission time, s. */
  t: number;
  x: number;
  y: number;
  /** Sound power level used to scale the transient, dB re 1 pW. */
  powerLevelDb: number;
  label: string;
}

export interface AcousticTrack {
  dt: number;
  t: Float64Array;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  v: Float64Array;
  /** Speed of sound at the source, m/s. */
  c: Float64Array;
  thrust: Float64Array;
  mach: Float64Array;
  q: Float64Array;
  ue: Float64Array;
  de: Float64Array;
  /** P2-5: 1 while the motor is in its sustain phase (the roar changes character), else 0. */
  sustain: Uint8Array;
  events: AcousticEvent[];
  durationS: number;
  lengthM: number;
  maxPowerLevelDb: number;
}

const EVENT_LABEL: Record<AcousticEventKind, string> = {
  eject_cold: "Gas ejection from the canister",
  eject_soft: "Ejection charge",
  ignition: "Motor ignition",
  separation: "Booster separation",
  burnout: "Motor burnout",
  intercept: "Intercept burst (illustrative)",
  second_ignition: "Second motor pulse ignites",
  rail_release: "The round leaves the rail",
  cover_pop: "The canister cover blows off",
};

/**
 * Resamples a flight for the sound model. Positions use the scene frame (y includes the launch height).
 * P2-10: with an illustrative intercept the motor falls silent at the meeting point and the burst is
 * an event heard after the sound's travel time, like ignition.
 */
export function buildAcousticTrack(
  flight: FlightSolution,
  launchHeightM: number,
  dt = 0.05,
  intercept: { tHit: number; hit: [number, number, number] } | null = null,
  voice: MotorVoice | null = null,
  machinery: readonly string[] = [],
): AcousticTrack {
  const dur = Math.max(dt, flight.durationS);
  const n = Math.floor(dur / dt) + 2;
  const veh = flight.vehicle;
  const boost = veh.phases.find((p) => p.kind === "boost") ?? veh.phases[0];
  const sustain = veh.phases.find((p) => p.kind === "sustain") ?? boost;
  const track: AcousticTrack = {
    dt,
    t: new Float64Array(n),
    x: new Float64Array(n),
    y: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    v: new Float64Array(n),
    c: new Float64Array(n),
    thrust: new Float64Array(n),
    mach: new Float64Array(n),
    q: new Float64Array(n),
    ue: new Float64Array(n),
    de: new Float64Array(n),
    sustain: new Uint8Array(n),
    events: [],
    durationS: flight.durationS,
    lengthM: veh.lengthM,
    maxPowerLevelDb: 0,
  };
  let lastBurn = -1;
  for (let i = 0; i < n; i++) {
    const t = Math.min(dur, i * dt);
    const s = sampleFlight(flight, intercept ? Math.min(t, intercept.tHit) : t);
    const g = (s.gammaDeg * Math.PI) / 180;
    const phase = s.phase === "sustain" ? sustain : boost;
    const stageD = veh.boosterSeparates && s.stage === 1 ? veh.boosterDiameterM : veh.diameterM;
    track.t[i] = t;
    track.x[i] = s.s;
    track.y[i] = s.h + launchHeightM;
    track.vx[i] = s.v * Math.cos(g);
    track.vy[i] = s.v * Math.sin(g);
    track.v[i] = s.v;
    track.c[i] = speedOfSoundAt(s.h);
    track.thrust[i] = intercept && t >= intercept.tHit ? 0 : s.thrust;
    track.sustain[i] = s.phase === "sustain" ? 1 : 0;
    track.mach[i] = s.mach;
    track.q[i] = s.q;
    track.ue[i] = (phase?.ispS ?? 240) * G0;
    track.de[i] = stageD * NOZZLE_EXIT_FRACTION;
    const noise = motorNoise(track.thrust[i]!, track.ue[i]!, track.de[i]!);
    if (noise) {
      track.maxPowerLevelDb = Math.max(track.maxPowerLevelDb, noise.powerLevelDb);
      lastBurn = t;
    }
  }

  const at = (t: number) => {
    const s = sampleFlight(flight, t);
    return { x: s.s, y: s.h + launchHeightM };
  };
  const push = (kind: AcousticEventKind, t: number, dbOffset: number) =>
    track.events.push({ kind, t, ...at(t), powerLevelDb: track.maxPowerLevelDb + dbOffset, label: EVENT_LABEL[kind] });
  const ignition = flight.events.find((e) => e.key === "ignition")?.t ?? 0;
  const separation = flight.events.find((e) => e.key === "separation")?.t ?? null;
  if (veh.launchMode === "cold") push("eject_cold", 0, -6);
  if (veh.launchMode === "soft") push("eject_soft", 0, 0);
  push("ignition", ignition, 0);
  if (separation !== null) push("separation", separation, -8);
  if (lastBurn > 0 && lastBurn < flight.durationS - 0.5 && (!intercept || lastBurn < intercept.tHit - 0.1)) push("burnout", lastBurn, -30);
  // P2-5: a dual-pulse motor's second ignition, and the launcher's own noises at ignition.
  if (voice?.secondIgnition) {
    const k = Array.from(track.sustain).findIndex((v, i) => v === 1 && track.thrust[i]! > 0);
    if (k > 0) push("second_ignition", track.t[k]!, -4);
  }
  if (machinery.includes("rail_recoil")) push("rail_release", ignition, -26);
  if (machinery.includes("cover_off")) push("cover_pop", ignition, -20);
  if (intercept) {
    track.events.push({ kind: "intercept", t: intercept.tHit, x: intercept.hit[0], y: intercept.hit[1], powerLevelDb: Math.max(track.maxPowerLevelDb, 150) + 8, label: EVENT_LABEL.intercept });
  }
  return track;
}

/** Time of the first launch sound (ejection or ignition) in the simulation. */
export function firstLaunchEventTime(track: AcousticTrack): number {
  return track.events.reduce((m, e) => (e.kind === "burnout" ? m : Math.min(m, e.t)), Number.POSITIVE_INFINITY);
}

/* -------------------------------------------------------------------------------------------- */
/* Propagation: emission (retarded) time, Doppler, Mach waves                                    */
/* -------------------------------------------------------------------------------------------- */

export interface Arrival {
  /** Emission time of the sound heard now, s. */
  tau: number;
  distanceM: number;
  /** Observed over emitted frequency (Doppler factor). */
  doppler: number;
  thrust: number;
  mach: number;
  ue: number;
  de: number;
  q: number;
  /** Angle between the plume axis and the line to the listener, degrees. */
  thetaDeg: number;
  /** Unit vector from the listener to the source. */
  ux: number;
  uy: number;
  uz: number;
  /** P2-5: the sound heard was emitted while the motor sustained. */
  sustain: boolean;
}

/**
 * Every emission time whose sound reaches the listener at time t: the roots of
 * τ + r(τ)/c = t. A receding missile gives one root; a supersonic approach can give several.
 */
export function arrivalsAt(track: AcousticTrack, listener: ListenerState, t: number, out: Arrival[] = []): Arrival[] {
  out.length = 0;
  const n = track.t.length;
  const cL = speedOfSoundAt(listener.y);
  let fPrev = 0;
  let dPrev = 0;
  for (let i = 0; i < n; i++) {
    const dx = track.x[i]! - listener.x;
    const dy = track.y[i]! - listener.y;
    const dz = -listener.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const c = 2 / (1 / track.c[i]! + 1 / cL);
    const f = track.t[i]! + d / c;
    if (i > 0) {
      const g0 = fPrev - t;
      const g1 = f - t;
      if ((g0 <= 0 && g1 > 0) || (g0 >= 0 && g1 < 0)) {
        const j = i - 1;
        const k = g0 === g1 ? 0 : g0 / (g0 - g1);
        const mix = (a: Float64Array) => a[j]! + k * (a[i]! - a[j]!);
        const span = track.t[i]! - track.t[j]!;
        const slope = (f - fPrev) / (span || 1);
        const dist = dPrev + k * (d - dPrev);
        const sx = mix(track.x) - listener.x;
        const sy = mix(track.y) - listener.y;
        const sz = -listener.z;
        const norm = Math.hypot(sx, sy, sz) || 1;
        const vx = mix(track.vx);
        const vy = mix(track.vy);
        const vn = Math.hypot(vx, vy);
        const cos = vn > 1e-6 ? (vx * sx + vy * sy) / (vn * norm) : -1;
        out.push({
          tau: track.t[j]! + k * span,
          distanceM: dist,
          doppler: clamp(1 / Math.max(1e-3, Math.abs(slope)), 0.25, 4),
          thrust: k < 0.5 ? track.thrust[j]! : track.thrust[i]!,
          mach: mix(track.mach),
          ue: mix(track.ue),
          de: mix(track.de),
          q: mix(track.q),
          thetaDeg: (Math.acos(clamp(cos, -1, 1)) * 180) / Math.PI,
          ux: sx / norm,
          uy: sy / norm,
          uz: sz / norm,
          sustain: (k < 0.5 ? track.sustain[j]! : track.sustain[i]!) === 1,
        });
      }
    }
    fPrev = f;
    dPrev = d;
  }
  return out;
}

export interface MachWaveArrival {
  /** When the Mach wave reaches the listener, s. */
  t: number;
  mach: number;
  distanceM: number;
}

/**
 * Sonic booms: the Mach wave reaches a listener when two emission times merge, a local minimum of
 * τ + r(τ)/c during supersonic flight. A missile flying away from the camera never produces one.
 */
export function machWaveArrivals(track: AcousticTrack, listener: ListenerState): MachWaveArrival[] {
  const out: MachWaveArrival[] = [];
  const n = track.t.length;
  const cL = speedOfSoundAt(listener.y);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const dx = track.x[i]! - listener.x;
    const dy = track.y[i]! - listener.y;
    d[i] = Math.sqrt(dx * dx + dy * dy + listener.z * listener.z);
    f[i] = track.t[i]! + d[i]! / (2 / (1 / track.c[i]! + 1 / cL));
  }
  for (let i = 1; i < n - 1; i++) {
    if (f[i]! < f[i - 1]! && f[i]! <= f[i + 1]! && track.mach[i]! > 1.02) {
      out.push({ t: f[i]!, mach: track.mach[i]!, distanceM: d[i]! });
    }
  }
  return out;
}

/** When an emission event is heard by a listener on the ground (or immediately, for a camera riding along). */
export function eventArrivalTime(ev: AcousticEvent, listener: ListenerState): number {
  if (listener.attached) return ev.t;
  const d = Math.hypot(ev.x - listener.x, ev.y - listener.y, listener.z);
  return ev.t + d / pathSoundSpeed(ev.y, listener.y);
}

/* -------------------------------------------------------------------------------------------- */
/* One frame of sound parameters                                                                 */
/* -------------------------------------------------------------------------------------------- */

export interface SoundFrame {
  /** Motor roar gain, 0 to 1. */
  roarGain: number;
  /** Spectral peak of the roar at the listener, after Doppler, Hz. */
  roarHz: number;
  /** Air-absorption low-pass cutoff, Hz. */
  cutoffHz: number;
  rumbleGain: number;
  crackleGain: number;
  /** Wind: ambient at the camera, or airflow over a camera riding with the missile. */
  windGain: number;
  windHz: number;
  /** Stereo position, -1 (left) to 1 (right). */
  pan: number;
  /** Reverberant share: distant sound reaches the camera mostly by echoes off the ground. */
  wet: number;
  /** P2-5: a ramjet's combustion buzz and intake whistle (0 for other motors). */
  buzzGain: number;
  buzzHz: number;
  whistleGain: number;
  whistleHz: number;
  /** For the readout: distance and delay of the loudest sound heard, when one is heard. */
  distanceM: number | null;
  delayS: number | null;
  doppler: number | null;
}

function silentFrame(windGain: number, windHz: number): SoundFrame {
  return { roarGain: 0, roarHz: 200, cutoffHz: 18_000, rumbleGain: 0, crackleGain: 0, windGain, windHz, pan: 0, wet: 0.2, buzzGain: 0, buzzHz: 120, whistleGain: 0, whistleHz: 3000, distanceM: null, delayS: null, doppler: null };
}

/** Computes the sound parameters heard at time t. `scratch` is reused to avoid allocation per frame. */
export function soundFrame(track: AcousticTrack, listener: ListenerState, t: number, windMs: number, scratch: Arrival[] = [], voice: MotorVoice | null = null): SoundFrame {
  const ambient = 0.006 + 0.0035 * windMs;
  const ambientHz = 260 + 30 * windMs;

  if (listener.attached) {
    // Riding with the missile: the motor is metres away; on board ahead of a supersonic nozzle the
    // exhaust noise cannot reach forward, leaving structure-borne rumble and airflow.
    const i = Math.min(track.t.length - 1, Math.max(0, Math.round(t / track.dt)));
    const noise = motorNoise(track.thrust[i]!, track.ue[i]!, track.de[i]!);
    const q = track.q[i]!;
    const flow = clamp(Math.log10(1 + q / 1500) / 2.3, 0, 1);
    const windGain = Math.max(ambient, 0.42 * flow);
    const windHz = clamp(320 + 2.4 * track.v[i]!, 320, 6500);
    if (!noise) return silentFrame(windGain, windHz);
    const range = Math.max(3, track.lengthM * 2.6);
    const spl = receivedSplDb(noise.powerLevelDb, range, listener.onboard ? 150 : 30);
    const supersonicAhead = listener.onboard && track.mach[i]! > 0.95;
    const roar = playbackGain(spl) * (supersonicAhead ? 0.12 : 1);
    const sus = track.sustain[i] === 1 && voice !== null;
    return {
      roarGain: roar,
      roarHz: clamp(noise.peakHz * (sus ? voice!.sustainPeakK : 1), 25, 9000),
      cutoffHz: supersonicAhead ? 420 : 16_000,
      rumbleGain: roar * (supersonicAhead ? 2.2 : 0.7),
      crackleGain: supersonicAhead ? 0 : roar * 0.55 * (sus ? voice!.sustainCrackleK : 1),
      windGain,
      windHz,
      pan: 0,
      wet: 0.06,
      buzzGain: sus ? roar * voice!.buzzLevel : 0,
      buzzHz: sus ? voice!.buzzHz : 120,
      whistleGain: sus && !supersonicAhead ? roar * voice!.whistleLevel : 0,
      whistleHz: sus ? voice!.whistleHz : 3000,
      distanceM: range,
      delayS: range / track.c[i]!,
      doppler: 1,
    };
  }

  const arrivals = arrivalsAt(track, listener, t, scratch);
  let intensity = 0;
  let loud: { a: Arrival; spl: number; peakHz: number; thrust: number } | null = null;
  for (const a of arrivals) {
    const noise = motorNoise(a.thrust, a.ue, a.de);
    if (!noise) continue;
    // Convective amplification: an approaching source is louder, a receding one quieter.
    const spl = receivedSplDb(noise.powerLevelDb, a.distanceM, a.thetaDeg) + 20 * Math.log10(clamp(a.doppler, 0.5, 2));
    intensity += 10 ** (spl / 10);
    if (!loud || spl > loud.spl) loud = { a, spl, peakHz: noise.peakHz, thrust: a.thrust };
  }
  if (!loud) return silentFrame(ambient, ambientHz);
  const total = 10 * Math.log10(intensity);
  const roar = playbackGain(total);
  const d = loud.a.distanceM;
  const rumbleShare = clamp((Math.log10(loud.thrust) - 3) / 2.5, 0.1, 0.9);
  const pan = clamp(loud.a.ux * listener.rx + loud.a.uy * listener.ry + loud.a.uz * listener.rz, -1, 1) * 0.85;
  const sus = loud.a.sustain && voice !== null;
  const cutoff = clamp(absorptionCutoffHz(d), 120, 18_000);
  return {
    roarGain: roar,
    roarHz: clamp(loud.peakHz * (sus ? voice!.sustainPeakK : 1) * loud.a.doppler, 25, 9000),
    cutoffHz: cutoff,
    rumbleGain: roar * rumbleShare,
    crackleGain: roar * 0.55 * clamp(1 - d / 2500, 0, 1) * (sus ? voice!.sustainCrackleK : 1),
    windGain: ambient,
    windHz: ambientHz,
    pan,
    wet: 0.08 + 0.42 * clamp(Math.log10(Math.max(1, d) / 40) / 2.4, 0, 1),
    buzzGain: sus ? roar * voice!.buzzLevel : 0,
    buzzHz: sus ? clamp(voice!.buzzHz * loud.a.doppler, 30, 2000) : 120,
    // The whistle is a narrow high band: air absorbs it first at a distance.
    whistleGain: sus ? roar * voice!.whistleLevel * clamp(cutoff / (voice!.whistleHz * 1.5), 0, 1) : 0,
    whistleHz: sus ? clamp(voice!.whistleHz * loud.a.doppler, 200, 12_000) : 3000,
    distanceM: d,
    delayS: t - loud.a.tau,
    doppler: loud.a.doppler,
  };
}

/** Gain and filtering for a one-shot transient (ejection, ignition, separation) heard at a listener. */
export function transientLevel(ev: AcousticEvent, listener: ListenerState): { gain: number; cutoffHz: number; pan: number } {
  const dx = ev.x - listener.x;
  const dy = ev.y - listener.y;
  const dz = -listener.z;
  const d = listener.attached ? Math.max(3, Math.hypot(dx, dy, dz)) : Math.hypot(dx, dy, dz);
  const spl = receivedSplDb(ev.powerLevelDb, d, 60);
  const n = d || 1;
  return {
    gain: playbackGain(spl),
    cutoffHz: clamp(absorptionCutoffHz(d), 150, 18_000),
    pan: listener.attached ? 0 : clamp((dx * listener.rx + dy * listener.ry + dz * listener.rz) / n, -1, 1) * 0.85,
  };
}

/** Gain for a Mach-wave arrival (sonic boom) at a listener. */
export function machWaveGain(track: AcousticTrack, boom: MachWaveArrival): number {
  const p = machWaveOverpressurePa(track.lengthM, boom.distanceM, boom.mach);
  return p > 0 ? playbackGain(20 * Math.log10(p / 20e-6)) : 0;
}

/* -------------------------------------------------------------------------------------------- */
/* Recordings                                                                                    */
/* -------------------------------------------------------------------------------------------- */

/** Whether a natural launch clip explicitly names the selected missile round rather than the parent system only. */
export function isRoundSpecificRecording(recording: LaunchRecordingView, missileId: string | null): boolean {
  return missileId !== null && recording.missile_ids.includes(missileId);
}

/** Natural-sound recordings that show a missile type, or the system when the source names no round. Round-specific clips come first. */
export function recordingsForMissile(recordings: LaunchRecordingView[], missileId: string | null): LaunchRecordingView[] {
  return recordings
    .filter(
      (r) => r.audio === "natural" && r.launch_at_s !== null && (r.missile_ids.length === 0 || (missileId !== null && r.missile_ids.includes(missileId)))
    )
    .sort((a, b) => Number(isRoundSpecificRecording(b, missileId)) - Number(isRoundSpecificRecording(a, missileId)));
}
