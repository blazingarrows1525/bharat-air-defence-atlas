/**
 * Slice F11: per-missile exterior configuration ("airframe spec") and its layout in metres.
 *
 * A spec records what a missile looks like from outside: its body profile, nose, every set of
 * control and lifting surfaces, intakes, nozzle, paint and launch method. Shapes are stated as
 * fractions of the overall length and multiples of the body diameter, so a spec stays valid when a
 * documented length or diameter changes. Each spec lists its basis: a cited source, or a
 * rights-cleared photograph it was read from. A missile without a spec gets a class-typical one,
 * labelled as such. Exterior only: no seeker, guidance, fuzing or warhead detail is modelled.
 */
import type { SilhouetteType } from "./types";

export type NoseKind = "ogive" | "cone" | "blunt" | "dome" | "spike";
export type SurfaceKind = "nose_vane" | "canard" | "wing" | "fin" | "strake" | "tail" | "booster_fin";
export type PaintName =
  | "white"
  | "offwhite"
  | "light_grey"
  | "grey"
  | "olive"
  | "green_grey"
  | "sand"
  | "dark_grey"
  | "black"
  | "terracotta"
  | "red"
  | "yellow"
  | "slate"
  | "bronze"
  | "metal";
export type LaunchMethod = "rail" | "canister" | "tube" | "twin_arm" | "vls_cell" | "vertical";
/** "unstated" when no source says how the motor starts; the simulator then follows the launcher record. */
export type Ignition = "hot" | "cold" | "eject" | "unstated";
export type SpecConfidence = "documented" | "photo_read" | "class_typical";
export type ExteriorZone = "guidance" | "midbody" | "propulsion" | "fins";

export interface SurfaceSet {
  kind: SurfaceKind;
  /** Number of surfaces in the set (usually 4). */
  count: number;
  /** Roll of the first surface: 0 puts surfaces at top, side, bottom, side ("+"); 45 gives "X". */
  rollDeg: number;
  /** Station of the root trailing edge, as a fraction of overall length from the tail. */
  at: number;
  /** Root chord as a fraction of overall length. */
  root: number;
  /** Tip chord divided by root chord (0 is a pointed delta). */
  taper: number;
  /** Exposed span from the body surface, in body diameters. */
  span: number;
  /** Leading-edge sweep in degrees (the trailing edge follows from the taper). */
  sweepDeg: number;
  /** True when no source or photograph shows whether the set is in "+" or "X". */
  rollAssumed?: boolean;
}

export interface IntakeSet {
  count: number;
  rollDeg: number;
  /** Stations (fractions of length from the tail) where the duct starts and ends. */
  from: number;
  to: number;
  /** Duct height and width in body diameters. */
  height: number;
  width: number;
}

export interface AirframeBasis {
  part: "dimensions" | "profile" | "nose" | "surfaces" | "intakes" | "paint" | "launch";
  /** "source" cites a source_id; "photo" names the photograph read: a media_id, or the source_id of a registered image. */
  kind: "source" | "photo";
  ref: string;
  note?: string;
  /** Filled by the loader for display: the source or photograph title and its page. */
  title?: string;
  url?: string | null;
}

export interface AirframeSpec {
  missile_id: string;
  /**
   * Body profile from the tail to the nose base: [station, diameter ÷ body diameter]. The first
   * station is 0; the last is the nose base. Equal stations make a step (a shoulder).
   */
  profile: Array<[number, number]>;
  nose: { kind: NoseKind; /** Tip radius ÷ base radius for blunt and dome noses. */ bluntness?: number };
  /** Separable booster, if any: it occupies the stations below `to`. */
  booster?: { to: number };
  surfaces: SurfaceSet[];
  intakes?: IntakeSet;
  raceways?: Array<{ rollDeg: number; from: number; to: number }>;
  nozzle: { /** Exit diameter ÷ body diameter. */ exit: number; /** Bell length in body diameters. */ length: number };
  paint: {
    body: PaintName;
    nose: PaintName;
    booster?: PaintName;
    surfaces?: PaintName;
    bands?: Array<{ at: number; width: number; paint: PaintName }>;
  };
  launch: {
    method: LaunchMethod;
    ignition: Ignition;
    /** Surfaces fold inside the canister or tube and open after launch. */
    folding?: boolean;
    /** Canister or tube length ÷ missile length, and diameter ÷ body diameter; `documented` when a source gives them. */
    container?: { length: number; diameter: number; documented?: boolean };
    /** Slice F12: how many rounds one launcher carries (rails, canisters or arms), when documented. */
    rounds?: number;
    /** Slice F12: "reduced" where a source describes reduced-smoke or smokeless propulsion. */
    smoke?: "standard" | "reduced";
  };
  /** Length and diameter come from the round's cited facts (missiles.json), never from here. */
  basis: AirframeBasis[];
  confidence: SpecConfidence;
  /** Short plain-language note shown with the exhibit (what is read from photos, what is assumed). */
  note?: string;
}

/* ------------------------------------------------------------------------------------------ */
/* Class-typical specs for rounds no research has described                                    */
/* ------------------------------------------------------------------------------------------ */

const CLASS_SPECS: Record<SilhouetteType, Omit<AirframeSpec, "missile_id">> = {
  two_stage_command: {
    profile: [[0, 1.4], [0.34, 1.4], [0.36, 1], [0.84, 1]],
    nose: { kind: "ogive" },
    booster: { to: 0.36 },
    surfaces: [
      { kind: "booster_fin", count: 4, rollDeg: 45, at: 0.01, root: 0.13, taper: 0.45, span: 1.6, sweepDeg: 50 },
      { kind: "tail", count: 4, rollDeg: 45, at: 0.37, root: 0.07, taper: 0.4, span: 0.9, sweepDeg: 45 },
      { kind: "wing", count: 4, rollDeg: 45, at: 0.6, root: 0.12, taper: 0.3, span: 0.9, sweepDeg: 55 },
    ],
    nozzle: { exit: 0.8, length: 0.35 },
    paint: { body: "offwhite", nose: "dark_grey", booster: "green_grey", surfaces: "light_grey" },
    launch: { method: "rail", ignition: "hot" },
    basis: [],
    confidence: "class_typical",
  },
  naval_twinstage: {
    profile: [[0, 1.3], [0.3, 1.3], [0.32, 1], [0.86, 1]],
    nose: { kind: "ogive" },
    booster: { to: 0.32 },
    surfaces: [
      { kind: "booster_fin", count: 4, rollDeg: 45, at: 0.01, root: 0.12, taper: 0.5, span: 1.4, sweepDeg: 40 },
      { kind: "tail", count: 4, rollDeg: 45, at: 0.33, root: 0.08, taper: 0.4, span: 0.9, sweepDeg: 45 },
      { kind: "canard", count: 4, rollDeg: 45, at: 0.74, root: 0.05, taper: 0.3, span: 0.5, sweepDeg: 50 },
    ],
    nozzle: { exit: 0.8, length: 0.35 },
    paint: { body: "light_grey", nose: "dark_grey", booster: "grey", surfaces: "light_grey" },
    launch: { method: "twin_arm", ignition: "hot" },
    basis: [],
    confidence: "class_typical",
  },
  naval_short: {
    profile: [[0, 1], [0.86, 1]],
    nose: { kind: "ogive" },
    surfaces: [
      { kind: "tail", count: 4, rollDeg: 45, at: 0.02, root: 0.1, taper: 0.5, span: 1, sweepDeg: 40 },
      { kind: "wing", count: 4, rollDeg: 45, at: 0.45, root: 0.16, taper: 0.3, span: 1.2, sweepDeg: 55 },
    ],
    nozzle: { exit: 0.75, length: 0.3 },
    paint: { body: "light_grey", nose: "dark_grey", surfaces: "light_grey" },
    launch: { method: "rail", ignition: "hot" },
    basis: [],
    confidence: "class_typical",
  },
  vertical_launch_naval: {
    profile: [[0, 1], [0.84, 1]],
    nose: { kind: "ogive" },
    surfaces: [
      { kind: "tail", count: 4, rollDeg: 45, at: 0.01, root: 0.07, taper: 0.5, span: 0.9, sweepDeg: 40 },
      { kind: "strake", count: 4, rollDeg: 45, at: 0.3, root: 0.32, taper: 0.6, span: 0.25, sweepDeg: 70 },
    ],
    nozzle: { exit: 0.8, length: 0.3 },
    paint: { body: "offwhite", nose: "dark_grey", surfaces: "light_grey" },
    launch: { method: "canister", ignition: "hot", folding: true, container: { length: 1.08, diameter: 1.9 } },
    basis: [],
    confidence: "class_typical",
  },
  manpads_tube: {
    profile: [[0, 1], [0.9, 1]],
    nose: { kind: "dome", bluntness: 0.5 },
    surfaces: [
      { kind: "tail", count: 4, rollDeg: 45, at: 0.0, root: 0.06, taper: 0.7, span: 0.8, sweepDeg: 20 },
      { kind: "canard", count: 2, rollDeg: 0, at: 0.82, root: 0.04, taper: 0.4, span: 0.5, sweepDeg: 45 },
    ],
    nozzle: { exit: 0.7, length: 0.25 },
    paint: { body: "olive", nose: "dark_grey", surfaces: "olive" },
    launch: { method: "tube", ignition: "eject", folding: true, container: { length: 1.03, diameter: 1.25 } },
    basis: [],
    confidence: "class_typical",
  },
};

/** The research spec for a round, or the class-typical spec for its system's silhouette. */
export function specFor(missileId: string, silhouette: SilhouetteType, specs: readonly AirframeSpec[]): AirframeSpec {
  return specs.find((s) => s.missile_id === missileId) ?? { missile_id: missileId, ...CLASS_SPECS[silhouette] };
}

/* ------------------------------------------------------------------------------------------ */
/* Layout in metres                                                                             */
/* ------------------------------------------------------------------------------------------ */

export interface ResolvedSurface extends Omit<SurfaceSet, "at" | "root" | "span"> {
  /** Root trailing-edge station, root chord and exposed span, in metres. */
  x: number;
  root: number;
  span: number;
  /** Body radius under the root (m). */
  r: number;
  /** Planform corners in (axial, radial-from-root) metres: root TE, root LE, tip LE, tip TE. */
  planform: Array<[number, number]>;
  /** Plate thickness (m). */
  thickness: number;
  onBooster: boolean;
}

export interface ResolvedAirframe {
  spec: AirframeSpec;
  /** Overall length and body diameter (m). */
  L: number;
  d: number;
  /** Body outline from tail to nose tip: [x, radius] in metres, x from the tail. */
  outline: Array<[number, number]>;
  noseBase: number;
  boosterEnd: number | null;
  /** Largest body radius (m), for cameras and containers. */
  maxRadius: number;
  surfaces: ResolvedSurface[];
  intakes: (IntakeSet & { x0: number; x1: number; h: number; w: number }) | null;
  raceways: Array<{ rollDeg: number; x0: number; x1: number }>;
  nozzle: { exitR: number; throatR: number; len: number };
  /** Axial extent of each clickable exterior zone (m). */
  zones: Record<Exclude<ExteriorZone, "fins">, [number, number]>;
  bands: Array<{ x: number; width: number; paint: PaintName }>;
}

/** Radius of the body profile at station x (m), linear between stations, nose excluded. */
export function bodyRadiusAt(spec: AirframeSpec, L: number, d: number, x: number): number {
  const pts = spec.profile;
  const f = Math.min(Math.max(x / L, 0), pts[pts.length - 1]![0]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, d0] = pts[i - 1]!;
    const [x1, d1] = pts[i]!;
    if (f <= x1) {
      if (x1 === x0) return (d1 * d) / 2;
      return ((d0 + ((f - x0) / (x1 - x0)) * (d1 - d0)) * d) / 2;
    }
  }
  return (pts[pts.length - 1]![1] * d) / 2;
}

/** Nose outline from its base radius rb at x = 0 to the tip at x = len: [x, r] pairs. */
export function noseOutline(kind: NoseKind, rb: number, len: number, bluntness = 0.35, samples = 20): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  if (kind === "cone" || kind === "spike") {
    // A spike nose: a cone to a slender rod that carries a small cap (Igla-style aerodynamic spike).
    const coneLen = kind === "spike" ? len * 0.62 : len;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      out.push([coneLen * t, Math.max(rb * (1 - t), kind === "spike" ? rb * 0.12 : 0)]);
    }
    if (kind === "spike") {
      out.push([len * 0.93, rb * 0.12], [len * 0.95, rb * 0.22], [len, 0]);
    }
    return out;
  }
  if (kind === "dome") {
    // A short cylinder-to-hemisphere IR dome: fairing to a dome of radius rb × bluntness.
    const rt = rb * Math.min(Math.max(bluntness, 0.2), 1);
    const fair = len - rt;
    for (let i = 0; i <= samples / 2; i++) {
      const t = i / (samples / 2);
      out.push([fair * t, rb - (rb - rt) * (1 - Math.cos((t * Math.PI) / 2))]);
    }
    for (let i = 1; i <= samples / 2; i++) {
      const a = ((i / (samples / 2)) * Math.PI) / 2;
      out.push([fair + rt * Math.sin(a), rt * Math.cos(a)]);
    }
    return out;
  }
  // Tangent ogive, optionally blunted with a spherical tip.
  const rho = (rb * rb + len * len) / (2 * rb);
  const tipR = kind === "blunt" ? rb * Math.min(Math.max(bluntness, 0.05), 0.6) : 0;
  for (let i = 0; i <= samples; i++) {
    const h = (len * i) / samples;
    const r = Math.sqrt(Math.max(0, rho * rho - h * h)) + rb - rho;
    if (tipR > 0 && r < tipR) {
      // Round the tip off with an elliptical cap that ends exactly at the stated length.
      const h0 = out.length ? out[out.length - 1]![0] : 0;
      const r0 = out.length ? out[out.length - 1]![1] : tipR;
      for (let k = 1; k <= 6; k++) {
        const t = k / 6;
        out.push([h0 + (len - h0) * Math.sin((t * Math.PI) / 2), r0 * Math.cos((t * Math.PI) / 2)]);
      }
      break;
    }
    out.push([h, Math.max(0, r)]);
  }
  return out;
}

/** Lays a spec out in metres for a round of length L and body diameter d. */
export function resolveAirframe(spec: AirframeSpec, L: number, d: number): ResolvedAirframe {
  const noseBaseF = spec.profile[spec.profile.length - 1]![0];
  const noseBase = noseBaseF * L;
  const rb = (spec.profile[spec.profile.length - 1]![1] * d) / 2;
  const outline: Array<[number, number]> = spec.profile.map(([f, dr]) => [f * L, (dr * d) / 2]);
  const nose = noseOutline(spec.nose.kind, rb, L - noseBase, spec.nose.bluntness);
  for (const [x, r] of nose.slice(1)) outline.push([noseBase + x, r]);

  const boosterEnd = spec.booster ? spec.booster.to * L : null;
  const surfaces: ResolvedSurface[] = spec.surfaces.map((s) => {
    const x = s.at * L;
    const root = s.root * L;
    const span = s.span * d;
    const r = bodyRadiusAt(spec, L, d, x + root / 2);
    // The tip leading edge sits behind the root leading edge by span × tan(sweep).
    const tipLE = root - Math.tan((s.sweepDeg * Math.PI) / 180) * span;
    const tipTE = tipLE - root * s.taper;
    const planform: Array<[number, number]> = [
      [0, 0],
      [root, 0],
      [tipLE, span],
      [tipTE, span],
    ];
    return {
      ...s,
      x,
      root,
      span,
      r,
      planform,
      thickness: Math.max(0.004, Math.min(root * 0.035, d * 0.08)),
      onBooster: boosterEnd !== null && x + root / 2 < boosterEnd,
    };
  });

  const i = spec.intakes;
  const intakes = i ? { ...i, x0: i.from * L, x1: i.to * L, h: i.height * d, w: i.width * d } : null;
  const maxRadius = Math.max(...outline.map(([, r]) => r));
  const nozzle = { exitR: (spec.nozzle.exit * d) / 2, throatR: (spec.nozzle.exit * d) / 2 * 0.62, len: spec.nozzle.length * d };

  // Zones: the nose is guidance; the booster (or the aft 38% of a single-stage round) is propulsion.
  const propulsionEnd = boosterEnd ?? Math.min(0.38 * L, noseBase * 0.6);
  const zones = {
    guidance: [noseBase, L] as [number, number],
    midbody: [propulsionEnd, noseBase] as [number, number],
    propulsion: [0, propulsionEnd] as [number, number],
  };
  const bands = (spec.paint.bands ?? []).map((b) => ({ x: b.at * L, width: b.width * L, paint: b.paint }));
  return {
    spec,
    L,
    d,
    outline,
    noseBase,
    boosterEnd,
    maxRadius,
    surfaces,
    intakes,
    raceways: (spec.raceways ?? []).map((rw) => ({ rollDeg: rw.rollDeg, x0: rw.from * L, x1: rw.to * L })),
    nozzle,
    zones,
    bands,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Side-view drawing (2D profile)                                                              */
/* ------------------------------------------------------------------------------------------ */

/**
 * Side-view outlines in metres (x from the tail, y up), as closed polygons: the body, and each
 * surface as seen from the side. A surface rolled to the top or bottom shows its full planform; a
 * surface at 45° shows its planform foreshortened by cos 45°; one pointing at the viewer shows
 * only its edge and is omitted.
 */
export function sideProfile(a: ResolvedAirframe): { body: Array<[number, number]>; surfaces: Array<{ kind: SurfaceKind; points: Array<[number, number]> }> } {
  const top = a.outline.map(([x, r]) => [x, r] as [number, number]);
  const bottom = [...a.outline].reverse().map(([x, r]) => [x, -r] as [number, number]);
  const surfaces: Array<{ kind: SurfaceKind; points: Array<[number, number]> }> = [];
  for (const s of a.surfaces) {
    for (let k = 0; k < s.count; k++) {
      const roll = ((s.rollDeg + (k * 360) / s.count) * Math.PI) / 180;
      const vertical = Math.cos(roll); // +1 at top, -1 at bottom, 0 at the sides
      if (Math.abs(vertical) < 0.2) continue;
      const pts = s.planform.map(([ax, rad]) => [s.x + ax, Math.sign(vertical) * (s.r + rad * Math.abs(vertical))] as [number, number]);
      surfaces.push({ kind: s.kind, points: pts });
    }
  }
  return { body: [...top, ...bottom], surfaces };
}

/* ------------------------------------------------------------------------------------------ */
/* Plain-language description (the text alternative for the 3D view)                          */
/* ------------------------------------------------------------------------------------------ */

export type FeatureBasis = "cited" | "read from photo" | "class-typical";

export interface AirframeFeature {
  part: AirframeBasis["part"];
  text: string;
  basis: FeatureBasis;
}

const SURFACE_NAME: Record<SurfaceKind, [string, string]> = {
  nose_vane: ["nose vane", "nose vanes"],
  canard: ["canard", "canards"],
  wing: ["wing", "wings"],
  fin: ["fixed fin", "fixed fins"],
  strake: ["long strake", "long strakes"],
  tail: ["tail fin", "tail fins"],
  booster_fin: ["booster fin", "booster fins"],
};

function planformName(s: SurfaceSet): string {
  if (s.kind === "strake") return "";
  if (s.taper > 1.05) return "butterfly ";
  if (s.taper <= 0.05) return "delta ";
  if (s.sweepDeg < 12) return s.taper > 0.85 ? "rectangular " : "trapezoidal ";
  if (s.taper < 0.5 && s.sweepDeg >= 35) return "cropped-delta ";
  return "swept ";
}

function position(at: number, root: number): string {
  const mid = at + root / 2;
  if (mid > 0.7) return "near the nose";
  if (mid > 0.45) return "at mid-body";
  if (mid > 0.25) return "on the aft body";
  return "at the tail";
}

function basisFor(spec: AirframeSpec, part: AirframeBasis["part"]): FeatureBasis {
  const b = spec.basis.filter((x) => x.part === part);
  if (b.some((x) => x.kind === "source")) return "cited";
  if (b.length > 0) return "read from photo";
  return "class-typical";
}

const NOSE_TEXT: Record<NoseKind, string> = {
  ogive: "Pointed ogive nose",
  cone: "Conical nose",
  blunt: "Blunt ogive nose",
  dome: "Rounded nose dome",
  spike: "Slender aerodynamic spike ahead of the nose",
};

const LAUNCH_TEXT: Record<LaunchMethod, string> = {
  rail: "Fired from an inclined launch rail",
  canister: "Fired from a sealed transport-launch canister",
  tube: "Fired from a shoulder-launch tube",
  twin_arm: "Fired from a trainable twin-arm naval launcher",
  vls_cell: "Fired vertically from a launch cell",
  vertical: "Fired vertically",
};

const IGNITION_TEXT: Record<Ignition, string> = {
  hot: "the motor lights on the launcher",
  cold: "a gas generator ejects it before the motor lights (cold launch)",
  eject: "a small eject motor pushes it clear before the flight motor lights",
  unstated: "no source states whether it is a hot or a cold launch",
};

/** The spec as short sentences, each tagged with how it is known. */
export function describeAirframe(spec: AirframeSpec): AirframeFeature[] {
  const out: AirframeFeature[] = [];
  out.push({ part: "nose", text: NOSE_TEXT[spec.nose.kind], basis: basisFor(spec, "nose") });
  const maxD = Math.max(...spec.profile.map(([, dr]) => dr));
  if (spec.booster) {
    const wider = maxD > 1.05 ? ", wider than the sustainer" : "";
    out.push({ part: "profile", text: `Separable booster stage${wider}`, basis: basisFor(spec, "profile") });
  } else if (spec.profile.some(([, dr]) => Math.abs(dr - 1) > 0.05)) {
    out.push({
      part: "profile",
      text: maxD > 1.05 ? "Body widens towards the tail behind a conical flare" : "Body tapers towards the tail",
      basis: basisFor(spec, "profile"),
    });
  } else {
    out.push({ part: "profile", text: "Single-stage cylindrical body", basis: basisFor(spec, "profile") });
  }
  for (const s of spec.surfaces) {
    const [one, many] = SURFACE_NAME[s.kind];
    const arr = s.count === 4 && !s.rollAssumed ? (s.rollDeg % 90 === 0 ? " in + arrangement" : " in X arrangement") : "";
    out.push({
      part: "surfaces",
      text: `${s.count} ${planformName(s)}${s.count === 1 ? one : many}${arr} ${position(s.at, s.root)}`,
      basis: basisFor(spec, "surfaces"),
    });
  }
  if (spec.intakes) {
    out.push({ part: "intakes", text: `${spec.intakes.count} air intakes along the body`, basis: basisFor(spec, "intakes") });
  }
  if (spec.raceways?.length) {
    out.push({ part: "profile", text: `${spec.raceways.length === 1 ? "An external cable raceway" : `${spec.raceways.length} external raceways`} along the body`, basis: basisFor(spec, "profile") });
  }
  const fold = spec.launch.folding ? ". Its surfaces fold for stowage and open after launch" : "";
  const load = spec.launch.rounds && spec.launch.rounds > 1 ? `. One launcher carries ${spec.launch.rounds} rounds` : "";
  const smoke = spec.launch.smoke === "reduced" ? ". Its propellant is described as reduced-smoke" : "";
  out.push({ part: "launch", text: `${LAUNCH_TEXT[spec.launch.method]}; ${IGNITION_TEXT[spec.launch.ignition]}${fold}${load}${smoke}`, basis: basisFor(spec, "launch") });
  return out;
}
