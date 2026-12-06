import type { AirframeSpec, PaintName } from "./airframe-spec";

/**
 * Slice S1 (realism phase): service finishes. A finish records how one service paints a system's
 * launcher and, where visible, its missile, read from a cited, approved photograph of that system
 * in that service. Nothing here is inferred: no photograph, no finish. Without a finish the
 * exhibit and simulator use the neutral museum finish and say so.
 *
 * Pattern shapes (the blotches of a disruptive scheme) are drawn procedurally and are
 * representative; the colours and the presence of the pattern are what the photograph shows.
 */

export type ServiceId = "svc_army" | "svc_iaf" | "svc_navy";

/** Launcher and vehicle colours seen in photographs (a separate palette from missile paint). */
export type LauncherColour = "olive_drab" | "field_green" | "earth_brown" | "black" | "bright_green" | "naval_grey";

export type FinishPattern = "solid" | "disruptive";

export interface ServiceFinishRecord {
  finish_id: string;
  system_id: string;
  service_id: ServiceId;
  /** Missile types the missile paint applies to (the round seen in the photograph). */
  missile_ids: string[];
  /** Missile paint as seen; absent when the photograph does not show the round clearly. */
  missile?: { body: PaintName; nose: PaintName; surfaces?: PaintName; booster?: PaintName };
  /** Launcher or ship finish as seen. */
  launcher: { pattern: FinishPattern; colours: LauncherColour[]; frame?: LauncherColour };
  basis: Array<{ kind: "photo"; ref: string }>;
  confidence: "photo_read";
  /** What the photograph shows of the finish, in plain words. */
  seen: string;
  /** What the photograph does not establish (e.g. parade rounds may be display rounds). */
  not_shown: string;
  read_at: string;
}

/** A finish joined to its photographs for display. */
export interface ServiceFinishView extends ServiceFinishRecord {
  photos: Array<{ media_id: string; title: string; publisher: string; licence_label: string; canonical_url: string | null; event_date: string | null }>;
}

export const SERVICE_LABEL: Record<ServiceId, string> = {
  svc_army: "Indian Army",
  svc_iaf: "Indian Air Force",
  svc_navy: "Indian Navy",
};

/** Scene colours for launcher finishes (linear-ish sRGB picks matched to the photographs). */
export const LAUNCHER_COLOUR_HEX: Record<LauncherColour, string> = {
  olive_drab: "#4f5a3a",
  field_green: "#56703f",
  earth_brown: "#6b5238",
  black: "#25261f",
  bright_green: "#3f8f3a",
  naval_grey: "#7a8389",
};

export const LAUNCHER_COLOUR_LABEL: Record<LauncherColour, string> = {
  olive_drab: "olive drab",
  field_green: "field green",
  earth_brown: "earth brown",
  black: "near-black",
  bright_green: "bright green",
  naval_grey: "light naval grey",
};

export const NEUTRAL_FINISH_NOTE =
  "Neutral museum finish: no cited photograph of this system in a service scheme.";

/**
 * A finish fits the launch platform it was photographed on: Navy finishes paint ships, Army and Air
 * Force finishes paint land launchers. (The land-based Tigercat finish must not paint a ship.)
 */
export function finishFitsPlatform(finish: ServiceFinishRecord, platform: string | null | undefined): boolean {
  if (!platform) return false;
  const naval = platform.endsWith("_naval");
  return finish.service_id === "svc_navy" ? naval : !naval && platform !== "test_rig";
}

/** The finishes that apply to one missile type: its own, plus launcher-only finishes of the system. */
export function finishesForMissile(finishes: readonly ServiceFinishView[], systemId: string, missileId: string | null): ServiceFinishView[] {
  return finishes.filter(
    (f) => f.system_id === systemId && (!f.missile || (missileId !== null && f.missile_ids.includes(missileId)))
  );
}

/** The airframe with the finish's missile paint applied (bands and other parts unchanged). */
export function applyMissileFinish(spec: AirframeSpec, finish: ServiceFinishRecord | null): AirframeSpec {
  if (!finish?.missile || !finish.missile_ids.includes(spec.missile_id)) return spec;
  return { ...spec, paint: { ...spec.paint, ...finish.missile } };
}

/** One-line description for the scenery note, e.g. "Indian Army finish: disruptive field green, earth brown and near-black". */
export function describeFinish(f: ServiceFinishRecord): string {
  const colours = f.launcher.colours.map((c) => LAUNCHER_COLOUR_LABEL[c]);
  const list = colours.length > 1 ? `${colours.slice(0, -1).join(", ")} and ${colours[colours.length - 1]}` : colours[0];
  const scheme = f.launcher.pattern === "disruptive" ? `disruptive ${list}` : `solid ${list}`;
  return `${SERVICE_LABEL[f.service_id]} finish: ${scheme}`;
}
