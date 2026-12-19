/**
 * P3: how each round's launch looks, so that no two motor families share one flame and one trail.
 *
 * The family comes only from what the archive records about the round (the same evidence the motor
 * sound uses, P2-5): an integral rocket-ramjet or a dual-pulse motor from its airframe note or
 * propulsion fact, a separating booster from the modelled flight, a cold or eject start and
 * reduced-smoke propellant from its launch record. Where nothing is recorded the class default
 * applies and the page says so. Colours, flame shapes and smoke densities are an illustrative
 * rendering of those documented differences, not measurements of any real exhaust.
 *
 * Every number here is a multiplier on the simulator's existing physics-driven plume (length and
 * width already follow thrust and ambient pressure) and smoke (density already follows thrust).
 */
import type { FlightPhase, FlightSolution, LaunchMode, MissileClass } from "./flight-dynamics";
import type { MotorVoice, MotorType } from "./motor-voice";
import type { LaunchPlatform } from "./launch-simulation";
import type { AirframeSpec } from "./airframe-spec";

export type SignatureFamily =
  | "integral_rocket_ramjet"
  | "separating_booster"
  | "dual_pulse"
  | "cold_ejection"
  | "shoulder_eject"
  | "reduced_smoke"
  | "class_default";

export interface PlumeLook {
  /** Outer flame colours: hot (at the nozzle), mid, cool (towards the tail). */
  outer: readonly [string, string, string];
  /** Inner core colours: hot, mid, cool. */
  core: readonly [string, string, string];
  lengthK: number;
  widthK: number;
  /** Shock-diamond strength (0 hides them). */
  diamondsK: number;
  intensityK: number;
  /** Colour of the light the exhaust casts on its surroundings. */
  light: string;
}

export interface SmokeLook {
  /** Mixed into the sky-lit smoke colour by `tintWeight`. */
  tint: string;
  tintWeight: number;
  /** Density multipliers: the ribbon along the path, the billowing trail, the launch cloud. */
  ribbonK: number;
  trailK: number;
  cloudK: number;
}

export interface PhaseLook {
  plume: PlumeLook;
  smoke: SmokeLook;
}

export interface LaunchSignature {
  family: SignatureFamily;
  /** Short name for the HUD and notes. */
  label: string;
  /** What the viewer sees, in one sentence. */
  description: string;
  /** Where the family comes from. */
  basis: string;
  /** True when no record set the family (the class default). */
  classDefault: boolean;
  boost: PhaseLook;
  /** The look once the flight enters its sustain phase; null keeps the boost look throughout. */
  sustain: PhaseLook | null;
  /** A short flare where the sustain phase begins (ramjet light-off, second pulse), seconds. */
  transitionFlashS: number;
  /** A flare at motor ignition after a cold or eject start, seconds (0 for a hot start). */
  ignitionFlashS: number;
  /** Seeds this round's flame flicker, so no two rounds flicker alike. */
  flicker: { fastHz: number; slowHz: number; depth: number };
  /** Phase colours for the flight-path trace. */
  trace: { boost: string; sustain: string; coast: string };
}

export interface SignatureInput {
  missileId: string;
  motorType: MotorType;
  /** The motor voice's basis note (what record named the motor type). */
  motorBasis: string;
  platform: LaunchPlatform;
  launchMode: LaunchMode;
  missileClass: MissileClass;
  boosterSeparates: boolean;
  /** Airframe launch record: "reduced" where a source describes reduced-smoke propellant. */
  smoke?: "standard" | "reduced" | null;
  /** Airframe launch record ignition: "eject" for a shoulder round's eject motor. */
  ignition?: "hot" | "cold" | "eject" | "unstated" | null;
}

/* The simulator's original solid-motor flame and its smoke, the reference every family varies. */
const SOLID_OUTER = ["#fff3d6", "#ff9a3c", "#e0521a"] as const;
const SOLID_CORE = ["#ffffff", "#fff0c8", "#ffb35c"] as const;
const SOLID_LIGHT = "#ff9b45";

const BASE_PLUME: PlumeLook = { outer: SOLID_OUTER, core: SOLID_CORE, lengthK: 1, widthK: 1, diamondsK: 1, intensityK: 1, light: SOLID_LIGHT };
const BASE_SMOKE: SmokeLook = { tint: "#ffffff", tintWeight: 0, ribbonK: 1, trailK: 1, cloudK: 1 };

function look(plume: Partial<PlumeLook>, smoke: Partial<SmokeLook>): PhaseLook {
  return { plume: { ...BASE_PLUME, ...plume }, smoke: { ...BASE_SMOKE, ...smoke } };
}

function hash01(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

/** A thinner smoke for a round recorded as using reduced-smoke propellant, whatever its family. */
function reduceSmoke(p: PhaseLook): PhaseLook {
  return {
    plume: { ...p.plume, diamondsK: p.plume.diamondsK * 1.5, intensityK: p.plume.intensityK * 0.9 },
    smoke: { ...p.smoke, ribbonK: p.smoke.ribbonK * 0.3, trailK: p.smoke.trailK * 0.28, cloudK: p.smoke.cloudK * 0.4, tint: "#e8ecf2", tintWeight: 0.2 },
  };
}

export function launchSignatureFor(input: SignatureInput): LaunchSignature {
  const reduced = input.smoke === "reduced";
  const flicker = {
    fastHz: 53 * (0.82 + 0.36 * hash01(input.missileId, 1)),
    slowHz: 17.3 * (0.8 + 0.4 * hash01(input.missileId, 2)),
    depth: 0.1 + 0.05 * hash01(input.missileId, 3),
  };
  const coastTrace = "#9aa6c8";

  let sig: Omit<LaunchSignature, "flicker">;
  switch (input.motorType) {
    case "integral_rocket_ramjet":
      sig = {
        family: "integral_rocket_ramjet",
        label: "Integral rocket-ramjet",
        description:
          "A bright, smoky boost from the booster grain inside the combustor; once the ramjet lights, a short translucent blue-violet flame and only a faint haze of a trail.",
        basis: input.motorBasis,
        classDefault: false,
        boost: look({ lengthK: 1.05, intensityK: 1.05 }, { ribbonK: 1.1, trailK: 1.15, cloudK: 1.1 }),
        sustain: look(
          { outer: ["#f6f0ff", "#b9a3ff", "#7b56ff"], core: ["#ffffff", "#ece2ff", "#b89cff"], lengthK: 0.64, widthK: 0.74, diamondsK: 0.8, intensityK: 0.92, light: "#b3a2ff" },
          { ribbonK: 0.28, trailK: 0.22, tint: "#dfe3ef", tintWeight: 0.3 }
        ),
        transitionFlashS: 0.22,
        ignitionFlashS: 0,
        trace: { boost: "#ffb547", sustain: "#a9b4ff", coast: coastTrace },
      };
      break;
    case "dual_pulse":
      sig = {
        family: "dual_pulse",
        label: "Dual-pulse solid motor",
        description: "Two separate ignitions: the first pulse's flame and trail, then a second flare as the second pulse lights and the flame returns.",
        basis: input.motorBasis,
        classDefault: false,
        boost: look({}, {}),
        sustain: look({ outer: ["#fff8e6", "#ffad55", "#e86a2a"], lengthK: 0.88, intensityK: 0.95 }, { ribbonK: 0.85, trailK: 0.85 }),
        transitionFlashS: 0.32,
        ignitionFlashS: 0,
        trace: { boost: "#ffb547", sustain: "#ff8f6a", coast: coastTrace },
      };
      break;
    case "separating_booster":
      sig = {
        family: "separating_booster",
        label: "Separating booster",
        description: "A large, heavy-smoke booster flame and a broad launch cloud; after separation the upper stage flies on a smaller, cleaner flame.",
        basis: input.motorBasis,
        classDefault: false,
        boost: look({ lengthK: 1.25, widthK: 1.2, intensityK: 1.15, diamondsK: 1.1 }, { ribbonK: 1.2, trailK: 1.25, cloudK: 1.3, tint: "#f4efe6", tintWeight: 0.15 }),
        sustain: look({ outer: ["#fff8e0", "#ffb04a", "#e8682a"], lengthK: 0.7, widthK: 0.8, intensityK: 0.85, diamondsK: 0.6 }, { ribbonK: 0.7, trailK: 0.65 }),
        transitionFlashS: 0,
        ignitionFlashS: 0,
        trace: { boost: "#ff9a3c", sustain: "#ffd27a", coast: coastTrace },
      };
      break;
    default: {
      // A shoulder round's eject start is modelled as a soft launch; its own family is more specific.
      if (input.platform === "shoulder" || input.ignition === "eject" || input.missileClass === "manpads") {
        sig = {
          family: "shoulder_eject",
          label: "Eject motor and flight motor",
          description: "A small eject charge throws the round clear of the tube; its flight motor then lights in a sharp, short flame with a thin, quickly fading trail.",
          basis: input.ignition === "eject" ? "eject start, per the round's launch record" : "shoulder-launched class",
          classDefault: input.ignition !== "eject",
          boost: look({ lengthK: 0.85, widthK: 0.8, intensityK: 1.2, diamondsK: 0.4 }, { ribbonK: 0.6, trailK: 0.55, cloudK: 0.45 }),
          sustain: look({ lengthK: 0.6, widthK: 0.7, intensityK: 0.9, diamondsK: 0.2 }, { ribbonK: 0.45, trailK: 0.4 }),
          transitionFlashS: 0,
          ignitionFlashS: input.ignition === "eject" ? 0.18 : 0,
          trace: { boost: "#ffc46b", sustain: "#ffe3a3", coast: coastTrace },
        };
      } else if (input.launchMode === "cold" || input.launchMode === "soft") {
        sig = {
          family: "cold_ejection",
          label: input.launchMode === "cold" ? "Cold start" : "Soft start",
          description: "The round is pushed clear before its motor lights: a pale gas cloud at the launcher, then the motor flares into life clear of it.",
          basis: `${input.launchMode === "cold" ? "cold" : "soft"} launch, per the round's launch record`,
          classDefault: false,
          boost: look({}, { cloudK: 0.8 }),
          sustain: look({ lengthK: 0.8, intensityK: 0.85 }, { ribbonK: 0.8, trailK: 0.8 }),
          transitionFlashS: 0,
          ignitionFlashS: 0.35,
          trace: { boost: "#ffb547", sustain: "#ffd27a", coast: coastTrace },
        };
      } else if (reduced) {
        sig = {
          family: "reduced_smoke",
          label: "Reduced-smoke motor",
          description: "A clear flame with strong shock diamonds and almost no visible trail.",
          basis: "reduced-smoke propellant, per the round's launch record",
          classDefault: false,
          boost: look({ outer: ["#fff7e8", "#ffc27a", "#ff7f3f"], intensityK: 0.9 }, {}),
          sustain: look({ outer: ["#fff7e8", "#ffc27a", "#ff7f3f"], lengthK: 0.8, intensityK: 0.8 }, {}),
          transitionFlashS: 0,
          ignitionFlashS: 0,
          trace: { boost: "#ffc27a", sustain: "#ffe0b0", coast: coastTrace },
        };
      } else {
        sig = {
          family: "class_default",
          label: "Boost and sustain (class default)",
          description: "A solid motor's bright boost and a smaller sustain flame, with the class's usual smoke.",
          basis: input.motorBasis,
          classDefault: true,
          boost: look({}, {}),
          sustain: look({ lengthK: 0.75, intensityK: 0.8 }, { ribbonK: 0.75, trailK: 0.75 }),
          transitionFlashS: 0,
          ignitionFlashS: 0,
          trace: { boost: "#ffb547", sustain: "#ffd27a", coast: coastTrace },
        };
      }
    }
  }

  // Reduced-smoke propellant thins the smoke of whichever family the motor belongs to.
  if (reduced && sig.family !== "reduced_smoke") {
    sig = { ...sig, boost: reduceSmoke(sig.boost), sustain: sig.sustain ? reduceSmoke(sig.sustain) : null, label: `${sig.label}, reduced smoke` };
  } else if (reduced) {
    sig = { ...sig, boost: reduceSmoke(sig.boost), sustain: sig.sustain ? reduceSmoke(sig.sustain) : null };
  }
  return { ...sig, flicker };
}

/** The signature of a round as the simulator flies it: its motor voice, platform, flight and launch record. */
export function signatureForFlight(args: {
  missileId: string;
  voice: Pick<MotorVoice, "motorType" | "basis">;
  platform: LaunchPlatform;
  flight: Pick<FlightSolution, "vehicle" | "missileClass">;
  airframe?: Pick<AirframeSpec, "launch"> | null;
}): LaunchSignature {
  return launchSignatureFor({
    missileId: args.missileId,
    motorType: args.voice.motorType,
    motorBasis: args.voice.basis.note,
    platform: args.platform,
    launchMode: args.flight.vehicle.launchMode,
    missileClass: args.flight.missileClass,
    boosterSeparates: args.flight.vehicle.boosterSeparates,
    smoke: args.airframe?.launch.smoke ?? null,
    ignition: args.airframe?.launch.ignition ?? null,
  });
}

/** The look for a flight phase: sustain uses its own look when the family has one. */
export function phaseLook(sig: LaunchSignature, phase: FlightPhase): PhaseLook {
  return phase === "sustain" && sig.sustain ? sig.sustain : sig.boost;
}

/**
 * Smoke density relative to the boost look, for a flight phase: baked into the trail and ribbon
 * geometry, while the boost density rides on the shared uniforms.
 */
export function smokeRatio(sig: LaunchSignature, phase: FlightPhase, part: "ribbonK" | "trailK"): number {
  const b = sig.boost.smoke[part];
  if (b <= 0) return 0;
  return phaseLook(sig, phase).smoke[part] / b;
}

/** Every family the simulator can show, with a one-line description (for notes and tests). */
export const SIGNATURE_FAMILIES: readonly SignatureFamily[] = [
  "integral_rocket_ramjet",
  "separating_booster",
  "dual_pulse",
  "cold_ejection",
  "shoulder_eject",
  "reduced_smoke",
  "class_default",
];
