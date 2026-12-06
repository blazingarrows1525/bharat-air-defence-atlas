/**
 * Realism slice S3: the chassis of a system's land launcher (data/seed/launchers.json), read from
 * an approved photograph of the same system or named by its variant launcher text. Only the layout
 * is recorded (wheeled axles, tracked road wheels, semi-trailer, fixed pedestal); the geometry is
 * procedural and illustrative. Rails and canisters come from the round's airframe record.
 */
export type LauncherChassis = "wheeled" | "tracked" | "semi_trailer" | "fixed";

export interface LauncherRecord {
  system_id: string;
  chassis: LauncherChassis;
  /** Wheeled: total axles. Semi-trailer: trailer axles. */
  axles?: number;
  /** false when the axle count is drawn without a photograph. */
  axles_documented?: boolean;
  /** Semi-trailer: tractor axles, or null when shown unhitched on outriggers. */
  tractor_axles?: number | null;
  /** Tracked: road wheels per side. */
  road_wheels?: number;
  basis: Array<{ kind: "photo" | "variant"; ref: string }>;
  confidence: "photo_read" | "launcher_text";
  seen: string;
  read_at: string;
}

/** A launcher joined to its photographs for display. */
export interface LauncherView extends LauncherRecord {
  photos: Array<{ media_id: string; title: string; licence_label: string; canonical_url: string | null }>;
}

const CHASSIS_TEXT: Record<LauncherChassis, string> = {
  wheeled: "wheeled launcher",
  tracked: "tracked launcher",
  semi_trailer: "semi-trailer launcher",
  fixed: "ground pedestal launcher",
};

/** e.g. "three-axle wheeled launcher", "tracked launcher with six road wheels a side". */
export function describeLauncher(l: LauncherRecord): string {
  const n = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];
  if (l.chassis === "wheeled" && l.axles) return `${n[l.axles] ?? l.axles}-axle ${CHASSIS_TEXT.wheeled}`;
  if (l.chassis === "tracked" && l.road_wheels) return `${CHASSIS_TEXT.tracked} with ${n[l.road_wheels] ?? l.road_wheels} road wheels a side`;
  if (l.chassis === "semi_trailer") {
    const trailer = l.axles ? `${n[l.axles] ?? l.axles}-axle ${CHASSIS_TEXT.semi_trailer}` : CHASSIS_TEXT.semi_trailer;
    return l.tractor_axles ? `${trailer} behind a ${n[l.tractor_axles] ?? l.tractor_axles}-axle tractor` : `${trailer}, unhitched on outriggers`;
  }
  return CHASSIS_TEXT[l.chassis];
}
