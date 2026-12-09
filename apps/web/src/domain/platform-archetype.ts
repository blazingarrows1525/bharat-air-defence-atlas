/**
 * P2-3: the platform a system is drawn on when it has no photographed land-launcher record
 * (data/seed/platforms.json). Ships are generic hull archetypes, chosen only where a claim in the
 * archive names the class of ship that carried the system; otherwise the ship is a generic warship
 * with its class stated as unknown. Shoulder systems use a generic operator figure. Every shape is
 * procedural and illustrative, never a model of a named ship, vehicle or person.
 */
import type { LaunchPlatform } from "./launch-simulation";
import { describeLauncher, type LauncherRecord } from "./launcher-spec";

export type PlatformArchetype =
  | "destroyer"
  | "frigate"
  | "corvette"
  | "warship_unspecified"
  | "operator"
  | "test_rig"
  | "ground_launcher_unspecified";

export type ShipArchetype = "destroyer" | "frigate" | "corvette" | "warship_unspecified";

export interface PlatformBasis {
  kind: "claim" | "variant";
  /** Claim id, or a launcher text quoted from one of the system's variants. */
  ref: string;
}

export interface PlatformRecord {
  system_id: string;
  archetype: PlatformArchetype;
  basis: PlatformBasis[];
  /** One plain sentence on what the basis says. */
  note: string;
  read_at: string;
}

export const SHIP_ARCHETYPES: readonly ShipArchetype[] = ["destroyer", "frigate", "corvette", "warship_unspecified"];

/**
 * Representative sizes of the generic hulls, in metres. These are class-typical figures for a
 * presentation model (not the dimensions of any named ship); the launcher always sits on the
 * foredeck at the origin and the deck there stays at the platform's launch height.
 */
export const SHIP_DIMENSIONS: Record<ShipArchetype, { length: number; beam: number; bowX: number }> = {
  destroyer: { length: 146, beam: 15.8, bowX: 30 },
  frigate: { length: 122, beam: 13.5, bowX: 24 },
  corvette: { length: 78, beam: 11, bowX: 17 },
  warship_unspecified: { length: 122, beam: 13.5, bowX: 24 },
};

const ARCHETYPE_TEXT: Record<PlatformArchetype, string> = {
  destroyer: "generic destroyer hull",
  frigate: "generic frigate hull",
  corvette: "generic corvette hull",
  warship_unspecified: "generic warship (class not stated in the archive)",
  operator: "generic operator figure",
  test_rig: "generic test launcher rig",
  ground_launcher_unspecified: "generic ground launcher vehicle (chassis not recorded)",
};

export function isShipArchetype(a: PlatformArchetype | null | undefined): a is ShipArchetype {
  return a != null && (SHIP_ARCHETYPES as readonly string[]).includes(a);
}

/** The ship hull to draw for a naval launch: the record's class where one is cited, else unspecified. */
export function shipArchetypeFor(record: PlatformRecord | null | undefined): ShipArchetype {
  return isShipArchetype(record?.archetype) ? record.archetype : "warship_unspecified";
}

export interface PlatformLabel {
  /** What is drawn, e.g. "generic frigate hull". */
  shape: string;
  /** Why, in one clause: the record or claim behind it, or that none exists. */
  basis: string;
}

/**
 * The on-screen statement of what platform is drawn and on what basis, for every launch platform.
 */
export function platformLabel(
  platform: LaunchPlatform,
  launcher: LauncherRecord | null | undefined,
  record: PlatformRecord | null | undefined,
): PlatformLabel {
  const naval = platform === "vertical_naval" || platform === "inclined_naval";
  if (naval) {
    const ship = shipArchetypeFor(record);
    const claims = record?.basis.filter((b) => b.kind === "claim").map((b) => b.ref) ?? [];
    if (ship !== "warship_unspecified" && claims.length > 0) {
      return { shape: ARCHETYPE_TEXT[ship], basis: `${record!.note} (${claims.length > 1 ? "claims" : "claim"} ${claims.join(", ")}); procedural shape, not a model of a named ship` };
    }
    return { shape: ARCHETYPE_TEXT.warship_unspecified, basis: "no claim in the archive names the class of ship; procedural shape" };
  }
  if (platform === "shoulder") {
    return { shape: ARCHETYPE_TEXT.operator, basis: record ? `${record.note}; posture and kit are representative` : "posture and kit are representative" };
  }
  if (platform === "test_rig") {
    return { shape: ARCHETYPE_TEXT.test_rig, basis: record ? `${record.note}; procedural shape` : "procedural shape" };
  }
  if (launcher) {
    return { shape: describeLauncher(launcher), basis: launcher.confidence === "photo_read" ? "read from a cited photograph; procedural shape" : "as named by the launcher text; procedural shape" };
  }
  return { shape: ARCHETYPE_TEXT.ground_launcher_unspecified, basis: record ? `${record.note}; procedural shape` : "no photographed chassis recorded; procedural shape" };
}
