/**
 * P2-2: what happens around each launch, by platform and launch method, so that a ship's vertical
 * cell, a land TEL, a ship's trainable launcher, a rail launcher and a shoulder tube each look like
 * themselves. Every step is generic (no real launcher's exact timing is published in the archive),
 * so the pre-launch timings are labelled illustrative on screen.
 *
 * Pre-launch steps play before the flight clock starts (shown as T−), so sound and original
 * recordings stay locked to the flight clock. With reduced motion there is no pre-launch phase.
 */
import type { LaunchPlatform } from "./launch-simulation";

export type LaunchMethod = "rail" | "canister" | "tube" | "twin_arm" | "vls_cell" | "vertical";
export type ChassisKind = "wheeled" | "tracked" | "semi_trailer" | "fixed";

export type ChoreographyStep =
  | "open_cell_hatch"
  | "uptake_efflux"
  | "train_launcher"
  | "erect_canisters"
  | "cover_off"
  | "rail_recoil"
  | "backblast";

export interface LaunchChoreography {
  /** Seconds of pre-launch motion before the flight clock starts (0 when none). */
  preLaunchS: number;
  /** What the HUD shows during the pre-launch phase. */
  preLabel: string | null;
  steps: ChoreographyStep[];
}

/** Illustrative pre-launch durations (s). */
export const PRELAUNCH_S = {
  open_cell_hatch: 1.2,
  train_launcher: 2.5,
  erect_canisters: 3.0,
} as const;

export function launchChoreography(input: {
  platform: LaunchPlatform;
  method: LaunchMethod | null;
  chassis?: ChassisKind | null;
  reducedMotion?: boolean;
}): LaunchChoreography {
  const { platform, method, chassis = null, reducedMotion = false } = input;
  const steps: ChoreographyStep[] = [];
  let preLaunchS = 0;
  let preLabel: string | null = null;

  switch (platform) {
    case "vertical_naval":
      // A deck cell: the hatch opens, then the motor's gas vents through the cell's uptake.
      steps.push("open_cell_hatch", "uptake_efflux");
      preLaunchS = PRELAUNCH_S.open_cell_hatch;
      preLabel = "Opening cell hatch";
      break;
    case "inclined_naval":
      // A trainable deck launcher (twin arm or rail) swings onto the bearing and elevates.
      steps.push("train_launcher");
      preLaunchS = PRELAUNCH_S.train_launcher;
      preLabel = "Training launcher";
      break;
    case "vertical_land":
      // A mobile launcher travels with its canisters lowered and raises them to fire.
      if (chassis && chassis !== "fixed") {
        steps.push("erect_canisters");
        preLaunchS = PRELAUNCH_S.erect_canisters;
        preLabel = "Raising canisters";
      }
      if (method === "canister" || method === "vertical") steps.push("cover_off");
      break;
    case "inclined_land":
      steps.push("rail_recoil");
      if (method === "canister") steps.push("cover_off");
      break;
    case "shoulder":
      steps.push("backblast");
      break;
    case "test_rig":
      break;
  }

  if (reducedMotion) {
    preLaunchS = 0;
    preLabel = null;
  }
  return { preLaunchS, preLabel, steps };
}

/** Pre-launch progress 0..1 of a step that runs over the whole pre-launch phase, eased. */
export function prelaunchProgress(elapsedS: number, preLaunchS: number): number {
  if (preLaunchS <= 0) return 1;
  const t = Math.min(1, Math.max(0, elapsedS / preLaunchS));
  return t * t * (3 - 2 * t);
}
