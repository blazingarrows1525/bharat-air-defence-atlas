/**
 * Maps canonical records (variant launcher type, missile-type facts, variant specs) onto the
 * physics engine in ./flight-dynamics. See docs/design/LAUNCH_SIMULATOR.md.
 *
 * Safety boundary: a fly-out only. No target, seeker, guidance law, intercept geometry, envelope
 * or kill probability is modelled. Documented figures calibrate the path; everything else
 * (motor timing, speeds, pressures) is a model output and labelled as such in the interface.
 */
import { solveFlight, type FlightSolution, type LaunchMode, type MissileClass } from "./flight-dynamics";
import type { MissileFactKey, MissileTypeView, VariantRecord } from "./types";

export type LaunchPlatform =
  | "vertical_land"
  | "vertical_naval"
  | "inclined_land"
  | "inclined_naval"
  | "shoulder"
  | "test_rig";

/** Derives the launch platform class from the canonical `launcher_type` text of a variant. */
export function classifyLaunchPlatform(launcherType: string): LaunchPlatform {
  const t = launcherType.toLowerCase();
  const naval = /(ship|naval|shipborne|frigate|corvette|destroyer|deck|fac\b|stabilised|zif-|sylver|fleet)/.test(t);
  if (/(shoulder|man-portable|manpad|gripstock|launch tube)/.test(t) && !/turret/.test(t)) return "shoulder";
  if (/(vertical|\bvls\b|cold-launch|cold launch)/.test(t)) return naval ? "vertical_naval" : "vertical_land";
  if (/(test launcher|launcher rig|test rig|trial)/.test(t) && !naval) return "test_rig";
  return naval ? "inclined_naval" : "inclined_land";
}

/** Launch elevation used by the model for each platform class (presentation choice, not a documented value). */
export const PLATFORM_LAUNCH_ELEVATION_DEG: Record<LaunchPlatform, number> = {
  vertical_land: 90,
  vertical_naval: 90,
  inclined_land: 45,
  inclined_naval: 35,
  shoulder: 22,
  test_rig: 60,
};

/** Launch mode from the canonical launcher text: cold where stated, soft for shoulder tubes, else hot. */
export function launchModeFor(launcherType: string, platform: LaunchPlatform): LaunchMode {
  if (/cold[- ]?launch/i.test(launcherType)) return "cold";
  if (platform === "shoulder") return "soft";
  return "hot";
}

export interface FigureWithSource {
  value: number;
  /** Claim ID or source title that documents the figure. */
  basis: string;
}

export interface FlightInputs {
  platform: LaunchPlatform;
  launchMode: LaunchMode;
  stages: 1 | 2;
  stagesDocumented: boolean;
  classHint: MissileClass | null;
  rangeKm: FigureWithSource | null;
  altitudeKm: FigureWithSource | null;
  speedMach: FigureWithSource | null;
  lengthM: FigureWithSource | null;
  diameterM: FigureWithSource | null;
  launchMassKg: FigureWithSource | null;
}

function missileFigure(missile: MissileTypeView | null, key: MissileFactKey, scale = 1): FigureWithSource | null {
  const f = missile?.facts.find((x) => x.key === key && typeof x.value === "number" && x.value > 0);
  if (!f || typeof f.value !== "number") return null;
  return { value: f.value * scale, basis: f.claim_id ?? f.source?.title ?? "cited source" };
}

function variantFigure(variant: VariantRecord, key: string, scale = 1): FigureWithSource | null {
  const spec = variant.specs?.[key] as { value?: unknown; claim_id?: string } | undefined;
  return spec && typeof spec.value === "number" && spec.value > 0 ? { value: spec.value * scale, basis: spec.claim_id ?? "variant record" } : null;
}

/** Collects the documented figures for a variant (and, when chosen, a missile type). Missile facts win. */
export function flightInputsFor(variant: VariantRecord, missile: MissileTypeView | null): FlightInputs {
  const launcherType = variant.launcher_type ?? "";
  const platform = classifyLaunchPlatform(launcherType);
  const pick = (k: MissileFactKey, vk: string, scale = 1) => missileFigure(missile, k, scale) ?? variantFigure(variant, vk, scale);
  // Slice F11: a researched airframe settles how the round leaves the launcher and whether it
  // sheds a booster, when the canonical records do not say.
  const air = missile?.airframe ?? null;
  const knows = (part: "launch" | "profile") => Boolean(air?.basis.some((b) => b.part === part));
  const specMode: LaunchMode | null =
    air && knows("launch") && air.launch.ignition !== "unstated" ? (air.launch.ignition === "cold" ? "cold" : air.launch.ignition === "eject" ? "soft" : "hot") : null;
  const specStages: 1 | 2 | null = air && knows("profile") ? (air.booster ? 2 : 1) : null;
  return {
    platform,
    launchMode: /cold[- ]?launch/i.test(launcherType) ? "cold" : (specMode ?? launchModeFor(launcherType, platform)),
    stages: missile?.stages ?? specStages ?? 1,
    stagesDocumented: missile?.stages != null || specStages !== null,
    classHint: missile?.class_hint ?? null,
    rangeKm: pick("range_km_max", "range_km_max"),
    altitudeKm: pick("altitude_km_max", "altitude_km_max"),
    speedMach: pick("speed_mach", "speed_mach"),
    lengthM: pick("length_mm", "length_mm", 0.001),
    diameterM: missileFigure(missile, "diameter_mm", 0.001),
    launchMassKg: pick("mass_kg", "weight_kg"),
  };
}

/** Solves the fly-out for the inputs (deterministic; ~10–250 ms). */
export function buildFlight(inputs: FlightInputs): FlightSolution {
  return solveFlight({
    vertical: inputs.platform === "vertical_land" || inputs.platform === "vertical_naval",
    defaultElevationDeg: PLATFORM_LAUNCH_ELEVATION_DEG[inputs.platform],
    launchMode: inputs.launchMode,
    stages: inputs.stages,
    shoulder: inputs.platform === "shoulder",
    classHint: inputs.classHint,
    lengthM: inputs.lengthM?.value ?? null,
    diameterM: inputs.diameterM?.value ?? null,
    launchMassKg: inputs.launchMassKg?.value ?? null,
    rangeKm: inputs.rangeKm?.value ?? null,
    altitudeKm: inputs.altitudeKm?.value ?? null,
    speedMach: inputs.speedMach?.value ?? null,
  });
}

export const PLATFORM_LABEL: Record<LaunchPlatform, string> = {
  vertical_land: "Vertical launch, land vehicle",
  vertical_naval: "Vertical launch, ship",
  inclined_land: "Inclined launch, land vehicle",
  inclined_naval: "Inclined launch, ship",
  shoulder: "Shoulder-launched",
  test_rig: "Test launcher",
};

export const LAUNCH_MODE_LABEL: Record<LaunchMode, string> = {
  hot: "Hot launch: the motor ignites on the launcher",
  cold: "Cold launch: gas ejects the missile, then the motor ignites",
  soft: "Soft launch: an ejection charge clears the tube, then the flight motor ignites",
};

/** Height of the launch point above the ground or sea in the 3D stage's procedural platforms, metres. */
export const PLATFORM_LAUNCH_HEIGHT_M: Record<LaunchPlatform, number> = {
  vertical_land: 4.2,
  vertical_naval: 9,
  inclined_land: 3.4,
  inclined_naval: 9.5,
  shoulder: 1.5,
  test_rig: 2.2,
};

/** Wind speeds behind the simulator's wind setting, m/s (smoke drift and ambient wind sound). */
export const WIND_SPEED_MS = { calm: 0.4, light: 4, strong: 11 } as const;
