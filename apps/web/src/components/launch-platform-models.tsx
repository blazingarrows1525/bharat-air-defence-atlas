"use client";

/**
 * P2-3: detailed procedural launch platforms for the 3D launch stage. Every shape here is a
 * presentation model built from the system's launcher record (chassis, axles, road wheels) or its
 * generic platform archetype (ship class, operator, test rig). Nothing is a model of a named
 * vehicle, ship or person, and no dimension is a documented figure.
 *
 * Static parts are merged into one geometry per material, so a vehicle costs about ten draw calls.
 * The builders are pure geometry so their triangle counts can be tested without a browser.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SHIP_DIMENSIONS, type ShipArchetype } from "@/domain/platform-archetype";

/* -------------------------------------------------------------------------------------------- */
/* Part builder                                                                                  */
/* -------------------------------------------------------------------------------------------- */

export type MatKey =
  | "paint"
  | "paintDS"
  | "frame"
  | "tyre"
  | "rubber"
  | "dark"
  | "steel"
  | "glass"
  | "lamp"
  | "upper"
  | "fitting"
  | "rail"
  | "uniform"
  | "uniformDark"
  | "boot"
  | "head"
  | "tube"
  | "concrete"
  | "tgtOrange"
  | "tgtWhite"
  | "navRed"
  | "navGreen";

type V3 = [number, number, number];

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Collects geometries per material and merges them. */
export class Parts {
  private lists = new Map<MatKey, THREE.BufferGeometry[]>();

  /** Adds a geometry placed by position, Euler rotation (XYZ) and scale. The input is consumed. */
  add(key: MatKey, g: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]): void {
    tmpE.set(rot[0], rot[1], rot[2]);
    tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpP.set(pos[0], pos[1], pos[2]), tmpQ, tmpS.set(scale[0], scale[1], scale[2]));
    this.addMatrix(key, g, tmpM);
  }

  /** Adds a geometry placed by a position and a quaternion. */
  addQ(key: MatKey, g: THREE.BufferGeometry, pos: THREE.Vector3, q: THREE.Quaternion): void {
    tmpM.compose(pos, q, tmpS.set(1, 1, 1));
    this.addMatrix(key, g, tmpM);
  }

  addMatrix(key: MatKey, g: THREE.BufferGeometry, m: THREE.Matrix4): void {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    for (const name of Object.keys(geo.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") geo.deleteAttribute(name);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position!.count * 2), 2));
    geo.applyMatrix4(m);
    const list = this.lists.get(key) ?? [];
    list.push(geo);
    this.lists.set(key, list);
  }

  box(key: MatKey, size: V3, pos: V3, rot: V3 = [0, 0, 0]): void {
    this.add(key, new THREE.BoxGeometry(size[0], size[1], size[2]), pos, rot);
  }

  /** A cylinder along local Y (rotate to lay it down). */
  cyl(key: MatKey, rTop: number, rBottom: number, h: number, pos: V3, rot: V3 = [0, 0, 0], seg = 16): void {
    this.add(key, new THREE.CylinderGeometry(rTop, rBottom, h, seg), pos, rot);
  }

  /** A capsule between two points. */
  limb(key: MatKey, a: THREE.Vector3, b: THREE.Vector3, r: number): void {
    const d = b.clone().sub(a);
    const len = Math.max(0.001, d.length());
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(len));
    this.addQ(key, new THREE.CapsuleGeometry(r, len, 4, 10), a.clone().add(b).multiplyScalar(0.5), q);
  }

  /** A cylinder between two points. */
  rod(key: MatKey, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 10): void {
    const d = b.clone().sub(a);
    const len = Math.max(0.001, d.length());
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(len));
    this.addQ(key, new THREE.CylinderGeometry(r, r, len, seg), a.clone().add(b).multiplyScalar(0.5), q);
  }

  build(): Map<MatKey, THREE.BufferGeometry> {
    const out = new Map<MatKey, THREE.BufferGeometry>();
    for (const [k, list] of this.lists) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (merged) out.set(k, merged);
    }
    this.lists.clear();
    return out;
  }
}

/** Triangles in a built part set (for the budget test). */
export function triangleCount(parts: Map<MatKey, THREE.BufferGeometry>): number {
  let n = 0;
  for (const g of parts.values()) n += (g.index ? g.index.count : g.attributes.position!.count) / 3;
  return n;
}

/** A box whose top face is scaled in x and z (sloped sides, as on modern superstructures). */
export function frustumBox(w: number, h: number, d: number, topX = 1, topZ = 1): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const pos = g.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * topX);
      pos.setZ(i, pos.getZ(i) * topZ);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* -------------------------------------------------------------------------------------------- */
/* Shared parts: wheels, cab, outriggers                                                         */
/* -------------------------------------------------------------------------------------------- */

/** A tyre (lathe profile, axis along z) with a painted hub. */
function wheel(p: Parts, x: number, y: number, z: number, r: number, w: number): void {
  const prof = [
    [0.64, -0.5],
    [0.9, -0.5],
    [0.985, -0.4],
    [1, -0.22],
    [1, 0.22],
    [0.985, 0.4],
    [0.9, 0.5],
    [0.64, 0.5],
  ].map(([a, b]) => new THREE.Vector2(a! * r, b! * w));
  p.add("tyre", new THREE.LatheGeometry(prof, 24), [x, y, z], [Math.PI / 2, 0, 0]);
  p.cyl("frame", r * 0.64, r * 0.64, w * 0.86, [x, y, z], [Math.PI / 2, 0, 0], 18);
  const side = Math.sign(z) || 1;
  p.cyl("dark", r * 0.22, r * 0.26, 0.06, [x, y, z + side * w * 0.45], [Math.PI / 2, 0, 0], 10);
}

/** Axle positions along a vehicle: the first under the cab (+x), the rest grouped at the rear. */
export function axleStations(length: number, axles: number): number[] {
  if (axles <= 1) return [length * 0.3];
  const front = [length * 0.32];
  if (axles >= 4) front.push(length * 0.18);
  const rear = axles - front.length;
  const from = -length * 0.38;
  const to = rear > 1 ? -length * 0.38 + (rear - 1) * 1.45 : from;
  return [...front, ...Array.from({ length: rear }, (_, i) => (rear === 1 ? from : from + ((to - from) * i) / (rear - 1)))];
}

/**
 * A forward-control cab: flat nose, sloped two-pane windscreen, side windows, grille, lamps,
 * bumper and mirrors. `x0` is the cab's rear face, `y0` its floor.
 */
function cab(p: Parts, x0: number, y0: number, len = 2.3, h = 2.1, width = 2.45): void {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(len, 0);
  s.lineTo(len, h * 0.5);
  s.lineTo(len - 0.45, h * 0.97);
  s.lineTo(len - 0.6, h);
  s.lineTo(0.05, h);
  s.lineTo(0, h * 0.96);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, steps: 1 });
  p.add("paint", g, [x0, y0, -width / 2]);
  // Windscreen: two panes on the slope with a centre pillar.
  const dx = 0.45;
  const dy = h * 0.47 - 0.12;
  const sl = Math.hypot(dx, dy);
  const th = Math.asin(dx / sl);
  const mx = x0 + len - dx / 2 + Math.cos(th) * 0.045;
  const my = y0 + h * 0.5 + 0.06 + dy / 2 + Math.sin(th) * 0.045;
  for (const z of [-width * 0.24, width * 0.24]) p.box("glass", [0.03, sl * 0.82, width * 0.44], [mx, my, z], [0, 0, th]);
  // Side windows and doors.
  for (const sz of [-1, 1]) {
    p.box("glass", [len * 0.42, h * 0.28, 0.03], [x0 + len * 0.55, y0 + h * 0.72, sz * (width / 2 + 0.05)]);
    p.box("dark", [0.02, h * 0.62, 0.02], [x0 + len * 0.3, y0 + h * 0.5, sz * (width / 2 + 0.05)]);
    p.box("steel", [0.16, 0.04, 0.05], [x0 + len * 0.36, y0 + h * 0.5, sz * (width / 2 + 0.07)]);
    // Mirror on an arm.
    p.box("dark", [0.04, 0.04, 0.34], [x0 + len - 0.12, y0 + h * 0.74, sz * (width / 2 + 0.2)]);
    p.box("dark", [0.05, 0.34, 0.17], [x0 + len - 0.12, y0 + h * 0.74, sz * (width / 2 + 0.38)]);
    // Headlamp and step.
    p.cyl("lamp", 0.11, 0.11, 0.08, [x0 + len + 0.05, y0 + h * 0.2, sz * width * 0.37], [0, 0, Math.PI / 2], 14);
    p.box("dark", [0.5, 0.05, 0.3], [x0 + len * 0.45, y0 - 0.35, sz * (width / 2 - 0.05)]);
  }
  p.box("dark", [0.04, h * 0.26, width * 0.56], [x0 + len + 0.045, y0 + h * 0.24, 0]);
  for (let i = 0; i < 5; i++) p.box("frame", [0.05, 0.03, width * 0.56], [x0 + len + 0.07, y0 + h * 0.14 + i * h * 0.05, 0]);
  p.box("dark", [0.24, 0.24, width + 0.12], [x0 + len + 0.13, y0 - 0.02, 0]);
  // Roof hatch and a whip aerial.
  p.cyl("paint", 0.3, 0.32, 0.1, [x0 + len * 0.4, y0 + h + 0.08, width * 0.2], [0, 0, 0], 16);
  p.cyl("dark", 0.012, 0.02, 2.2, [x0 + 0.15, y0 + h + 1.1, -width * 0.42], [0, 0, 0], 6);
}

/** A stabiliser jack: a beam out from the chassis, a ram to the ground and a foot pad. */
function outrigger(p: Parts, x: number, z: number, beamY: number, reach = 0.5): void {
  const side = Math.sign(z) || 1;
  p.box("frame", [0.28, 0.24, reach], [x, beamY, z - side * reach * 0.5]);
  p.cyl("frame", 0.13, 0.13, 0.55, [x, beamY - 0.2, z], [0, 0, 0], 12);
  p.cyl("steel", 0.085, 0.085, beamY - 0.2, [x, (beamY - 0.2) / 2 + 0.06, z], [0, 0, 0], 10);
  p.cyl("dark", 0.32, 0.34, 0.08, [x, 0.04, z], [0, 0, 0], 16);
}

/** Half-round wheel arches over an axle, both sides. */
function fenders(p: Parts, x: number, r: number, z: number): void {
  for (const sz of [-1, 1]) {
    p.add("paintDS", new THREE.CylinderGeometry(r + 0.13, r + 0.13, 0.5, 14, 1, true, Math.PI / 2, Math.PI), [x, r, sz * z], [Math.PI / 2, 0, 0]);
  }
}

/* -------------------------------------------------------------------------------------------- */
/* Land vehicles                                                                                 */
/* -------------------------------------------------------------------------------------------- */

const WHEEL_R = 0.55;

export type VehicleMode = "inclined" | "vertical";

/** A wheeled launcher: ladder frame, forward-control cab, deck, fenders, jacks and kit. */
export function buildWheeled(p: Parts, axles: number, length: number, mode: VehicleMode): number {
  const L = Math.max(length, 6 + axles * 1.6);
  const cabLen = 2.35;
  const cabX0 = L / 2 - cabLen;
  // Ladder frame and cross members.
  for (const z of [-0.55, 0.55]) p.box("dark", [L * 0.97, 0.32, 0.22], [0, 0.95, z]);
  for (let x = -L / 2 + 0.4; x < L / 2 - 0.3; x += 1.5) p.box("dark", [0.14, 0.2, 1.1], [x, 0.95, 0]);
  cab(p, cabX0, 1.05);
  // Deck behind the cab, with edge rails.
  const deckLen = L - cabLen - 0.15;
  const deckX = -L / 2 + deckLen / 2;
  p.box("paint", [deckLen, 0.3, 2.5], [deckX, 1.55, 0]);
  for (const sz of [-1, 1]) p.box("frame", [deckLen, 0.08, 0.08], [deckX, 1.72, sz * 1.21]);
  // Equipment cabinet behind the cab (low on vertical launchers so the lowered pack clears it).
  const cabH = mode === "vertical" ? 0.55 : 1.15;
  p.add("paint", frustumBox(0.9, cabH, 2.3, 0.92, 0.96), [cabX0 - 0.55, 1.7 + cabH / 2, 0]);
  p.box("dark", [0.02, cabH * 0.6, 1.6], [cabX0 - 0.995, 1.7 + cabH / 2, 0]);
  // Side lockers and fuel tank between the axles.
  const st = axleStations(L, axles);
  for (const sz of [-1, 1]) {
    p.box("paint", [1.0, 0.45, 0.26], [(st[0]! + st[1]!) / 2 - 0.3, 1.2, sz * 1.3]);
    p.box("dark", [0.02, 0.3, 0.2], [(st[0]! + st[1]!) / 2 - 0.3, 1.2, sz * 1.44]);
  }
  p.cyl("paint", 0.3, 0.3, 1.1, [(st[0]! + st[1]!) / 2 + 0.75, 1.15, -1.3], [0, 0, Math.PI / 2], 16);
  p.cyl("dark", 0.07, 0.07, 1.2, [cabX0 - 0.15, 3.1, 1.0], [0, 0, 0], 10);
  // Wheels, arches, mudflaps.
  for (const x of st) {
    for (const sz of [-1, 1]) wheel(p, x, WHEEL_R, sz * 1.2, WHEEL_R, 0.42);
    fenders(p, x, WHEEL_R, 1.2);
  }
  for (const sz of [-1, 1]) p.box("rubber", [0.03, 0.45, 0.42], [st[st.length - 1]! - 0.75, 0.55, sz * 1.2]);
  // Stabiliser jacks: behind the cab and at the tail.
  for (const x of [cabX0 - 0.35, -L / 2 + 0.35]) for (const sz of [-1, 1]) outrigger(p, x, sz * 1.62, 1.3);
  // Rear ladder and lamps.
  for (const z of [0.55, 0.95]) p.box("dark", [0.05, 1.3, 0.05], [-L / 2 - 0.05, 1.05, z]);
  for (let i = 0; i < 4; i++) p.box("dark", [0.05, 0.04, 0.4], [-L / 2 - 0.05, 0.55 + i * 0.3, 0.75]);
  for (const sz of [-1, 1]) p.box("lamp", [0.04, 0.1, 0.2], [-L / 2 - 0.02, 1.45, sz * 1.0]);
  return L;
}

/** A tracked launcher: glacis hull, track loops with sprocket, idler, road wheels and return rollers. */
export function buildTracked(p: Parts, roadWheels: number, length: number): number {
  const L = Math.min(length, 7.2);
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0.62);
  s.lineTo(L / 2 - 0.75, 0.62);
  s.lineTo(L / 2, 1.05);
  s.lineTo(L / 2 - 0.95, 1.78);
  s.lineTo(-L / 2 + 0.1, 1.78);
  s.lineTo(-L / 2, 1.6);
  s.closePath();
  p.add("paint", new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }), [0, 0, -1.2]);
  // Track loops.
  const xr = -L / 2 + 0.42;
  const xf = L / 2 - 0.5;
  const loop = (r: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(xr, 0.42 - r);
    sh.lineTo(xf, 0.42 - r);
    sh.absarc(xf, 0.42, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(xr, 0.42 + r);
    sh.absarc(xr, 0.42, r, Math.PI / 2, (3 * Math.PI) / 2, false);
    return sh;
  };
  const outer = loop(0.42);
  outer.holes.push(loop(0.3) as unknown as THREE.Path);
  for (const sz of [-1, 1]) {
    p.add("rubber", new THREE.ExtrudeGeometry(outer, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), [0, 0, sz * 1.45 - 0.25]);
    // Grousers on the top run.
    for (let x = xr; x <= xf; x += 0.2) p.box("dark", [0.06, 0.04, 0.5], [x, 0.86, sz * 1.45]);
    const pitch = (xf - xr - 0.7) / Math.max(1, roadWheels - 1);
    for (let i = 0; i < roadWheels; i++) wheel(p, xr + 0.35 + i * pitch, 0.36, sz * 1.45, 0.32, 0.36);
    // Sprocket (front) with teeth, idler (rear), return rollers.
    p.cyl("dark", 0.34, 0.34, 0.3, [xf, 0.42, sz * 1.45], [Math.PI / 2, 0, 0], 18);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      p.box("dark", [0.09, 0.09, 0.32], [xf + Math.cos(a) * 0.35, 0.42 + Math.sin(a) * 0.35, sz * 1.45], [0, 0, a]);
    }
    p.cyl("frame", 0.3, 0.3, 0.3, [xr, 0.42, sz * 1.45], [Math.PI / 2, 0, 0], 18);
    for (let k = 0; k < 3; k++) p.cyl("dark", 0.09, 0.09, 0.2, [xr + 0.9 + k * ((xf - xr - 1.8) / 2), 0.68, sz * 1.45], [Math.PI / 2, 0, 0], 10);
    // Skirt over the upper run.
    p.box("paint", [L * 0.86, 0.26, 0.05], [0, 0.98, sz * 1.73]);
  }
  // Hatches, periscopes, lamps, tow hooks, exhaust.
  p.cyl("paint", 0.34, 0.36, 0.12, [L / 2 - 1.5, 1.84, 0.7], [0, 0, 0], 16);
  p.box("glass", [0.08, 0.1, 0.5], [L / 2 - 0.62, 1.55, -0.6], [0, 0, 0.9]);
  for (const sz of [-1, 1]) {
    p.cyl("lamp", 0.09, 0.09, 0.08, [L / 2 - 0.2, 1.2, sz * 0.95], [0, 0, Math.PI / 2], 12);
    p.box("dark", [0.2, 0.12, 0.12], [L / 2 + 0.05, 0.8, sz * 0.6]);
    p.box("dark", [0.2, 0.12, 0.12], [-L / 2 - 0.05, 0.85, sz * 0.6]);
  }
  p.box("dark", [0.6, 0.25, 0.08], [-L / 2 + 0.8, 1.55, 1.24]);
  return L;
}

/** A semi-trailer launcher, behind a tractor or unhitched on outriggers. */
export function buildSemiTrailer(p: Parts, trailerAxles: number, tractorAxles: number, length: number): number {
  const L = Math.max(length, 9);
  p.box("paint", [L, 0.4, 2.5], [0, 1.5, 0]);
  for (const sz of [-1, 1]) p.box("dark", [L, 0.18, 0.1], [0, 1.25, sz * 1.2]);
  // Gooseneck at the front.
  p.box("paint", [1.5, 0.45, 2.3], [L / 2 + 0.55, 1.95, 0]);
  p.add("paint", frustumBox(0.5, 0.5, 2.3, 1, 1), [L / 2 - 0.1, 1.75, 0], [0, 0, 0.6]);
  p.cyl("steel", 0.06, 0.06, 0.2, [L / 2 + 0.8, 1.62, 0], [0, 0, 0], 8);
  const rear = Array.from({ length: trailerAxles }, (_, i) => -L * 0.36 + i * 1.3);
  for (const x of rear) for (const sz of [-1, 1]) wheel(p, x, WHEEL_R, sz * 1.2, WHEEL_R, 0.42);
  for (const sz of [-1, 1]) p.box("rubber", [0.03, 0.45, 0.42], [rear[0]! - 0.75, 0.55, sz * 1.2]);
  if (tractorAxles > 0) {
    // Tractor: frame, cab, fuel tanks, fifth wheel, exhaust stack.
    const tx = L / 2 + 2.4;
    const tl = 4.8;
    for (const z of [-0.5, 0.5]) p.box("dark", [tl, 0.3, 0.2], [tx, 0.95, z]);
    cab(p, tx + tl / 2 - 2.3, 1.05);
    p.box("dark", [1.2, 0.18, 1.5], [tx - 0.9, 1.25, 0]);
    for (const sz of [-1, 1]) p.cyl("steel", 0.28, 0.28, 0.9, [tx - 0.2, 1.0, sz * 1.15], [0, 0, Math.PI / 2], 14);
    p.cyl("dark", 0.07, 0.07, 1.6, [tx + tl / 2 - 2.45, 3.0, 0.9], [0, 0, 0], 10);
    for (const x of axleStations(tl, tractorAxles)) {
      for (const sz of [-1, 1]) wheel(p, tx + x, WHEEL_R, sz * 1.2, WHEEL_R, 0.42);
      fenders(p, tx + x, WHEEL_R, 1.2);
    }
  } else {
    // Unhitched: four braced outriggers and two landing legs under the gooseneck.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        outrigger(p, sx * L * 0.42, sz * 1.95, 1.3, 0.75);
        p.rod("frame", new THREE.Vector3(sx * L * 0.42, 0.75, sz * 1.9), new THREE.Vector3(sx * L * 0.42 - sx * 0.6, 1.3, sz * 1.25), 0.05);
      }
    }
    for (const sz of [-1, 1]) {
      p.box("frame", [0.16, 1.6, 0.16], [L / 2 + 0.6, 0.9, sz * 0.8]);
      p.box("dark", [0.4, 0.06, 0.3], [L / 2 + 0.6, 0.05, sz * 0.8]);
    }
  }
  return L;
}

/** A ground pedestal under a fixed mount. */
export function buildPedestal(p: Parts): void {
  for (const r of [0, Math.PI / 2]) {
    p.box("paint", [5.2, 0.36, 0.45], [0, 0.18, 0], [0, r, 0]);
    for (const e of [-2.45, 2.45]) {
      const x = r === 0 ? e : 0;
      const z = r === 0 ? 0 : e;
      p.box("steel", [0.6, 0.06, 0.6], [x, 0.03, z]);
      for (const [bx, bz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as const) p.cyl("dark", 0.035, 0.035, 0.08, [x + bx, 0.4, z + bz], [0, 0, 0], 6);
    }
  }
  p.cyl("paint", 0.55, 0.85, 1.6, [0, 0.95, 0], [0, 0, 0], 22);
  p.cyl("frame", 0.95, 0.95, 0.08, [0, 0.4, 0], [0, 0, 0], 22);
  p.cyl("frame", 0.66, 0.66, 0.08, [0, 1.72, 0], [0, 0, 0], 22);
  p.box("dark", [3.2, 0.12, 0.2], [-2.2, 0.06, 0.9]);
  p.box("paint", [0.5, 0.7, 0.4], [-3.9, 0.35, 0.9]);
}

/* -------------------------------------------------------------------------------------------- */
/* Ships                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/** Deck height at the launcher (origin); the hull's sheer starts forward of it. */
export const SHIP_DECK_Y = 8.4;

export interface HullForm {
  length: number;
  beam: number;
  bowX: number;
  sternX: number;
  /** Half-breadth at the deck edge at x. */
  halfBeam: (x: number) => number;
  /** Deck height at x. */
  deckY: (x: number) => number;
}

export function hullForm(arch: ShipArchetype): HullForm {
  const { length, beam, bowX } = SHIP_DIMENSIONS[arch];
  const sternX = bowX - length;
  const u = (x: number) => Math.min(1, Math.max(0, (x - sternX) / length));
  const sheerStart = u(6);
  const halfBeam = (x: number) => {
    const t = u(x);
    if (t < 0.08) return (beam / 2) * (0.86 + 0.14 * (t / 0.08));
    if (t < 0.58) return beam / 2;
    const k = (t - 0.58) / 0.42;
    return Math.max(0.05, (beam / 2) * Math.pow(Math.max(0, 1 - Math.pow(k, 2.2)), 0.8));
  };
  const deckY = (x: number) => {
    const t = u(x);
    return SHIP_DECK_Y + (t > sheerStart ? 1.8 * Math.pow((t - sheerStart) / (1 - sheerStart), 2) : 0);
  };
  return { length, beam, bowX, sternX, halfBeam, deckY };
}

/**
 * The hull: lofted stations with a flared bow, transom stern, boot-topping and a dark
 * underwater body (vertex colours), plus the deck as a separate surface.
 */
export function buildHull(form: HullForm, hullColour: string): { side: THREE.BufferGeometry; deck: THREE.BufferGeometry } {
  const N = 56;
  const grey = new THREE.Color(hullColour);
  const boot = new THREE.Color("#2b2526");
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const PTS = 7;
  const stations: Array<Array<[number, number, number, THREE.Color]>> = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const x = form.sternX + t * form.length;
    const hb = form.halfBeam(x);
    const bow = Math.min(1, Math.max(0, (t - 0.55) / 0.45));
    const wl = hb * (1 - 0.32 * bow);
    const keel = -4 + (t > 0.85 ? 3 * Math.pow((t - 0.85) / 0.15, 1.5) : 0) + (t < 0.1 ? 1.6 * (1 - t / 0.1) : 0);
    const dy = form.deckY(x);
    stations.push([
      [x, dy, hb, grey],
      [x, dy * 0.55, hb * (1 - 0.12 * bow), grey],
      [x, 0.78, wl, grey],
      [x, 0.6, wl, boot],
      [x, -0.2, wl, boot],
      [x, keel * 0.55, wl * 0.88, boot],
      [x, keel, 0, boot],
    ]);
  }
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (const st of stations) for (const [x, y, z, c] of st) {
      pos.push(x, y, side * z);
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < N - 1; i++) {
      for (let j = 0; j < PTS - 1; j++) {
        const a = base + i * PTS + j;
        const b = base + (i + 1) * PTS + j;
        const c = a + 1;
        const d = b + 1;
        if (side > 0) idx.push(a, b, c, c, b, d);
        else idx.push(a, c, b, c, d, b);
      }
    }
  }
  // Transom: a flat face at the stern station.
  {
    const st = stations[0]!;
    const base = pos.length / 3;
    const cx = st[0]![0];
    for (const side of [1, -1]) for (const [, y, z, c] of st) {
      pos.push(cx, y, side * z);
      col.push(c.r * 0.9, c.g * 0.9, c.b * 0.9);
    }
    for (let j = 0; j < PTS - 1; j++) {
      const a = base + j;
      const b = base + PTS + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  side.setIndex(idx);
  side.computeVertexNormals();

  const dpos: number[] = [];
  const duv: number[] = [];
  const didx: number[] = [];
  for (let i = 0; i < N; i++) {
    const [x, y, z] = stations[i]![0]!;
    dpos.push(x, y + 0.01, -z, x, y + 0.01, z);
    duv.push(x / 4, -z / 4, x / 4, z / 4);
    if (i < N - 1) {
      const a = i * 2;
      didx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const deck = new THREE.BufferGeometry();
  deck.setAttribute("position", new THREE.Float32BufferAttribute(dpos, 3));
  deck.setAttribute("uv", new THREE.Float32BufferAttribute(duv, 2));
  deck.setIndex(didx);
  deck.computeVertexNormals();
  return { side, deck };
}

interface ShipLayout {
  gunX: number;
  bridge: [number, number];
  mastX: number;
  funnels: number[];
  mid: [number, number];
  hangar: [number, number];
  levels: number;
}

const SHIP_LAYOUT: Record<ShipArchetype, ShipLayout> = {
  destroyer: { gunX: 16, bridge: [-12, -34], mastX: -24, funnels: [-46, -66], mid: [-36, -74], hangar: [-78, -94], levels: 3 },
  frigate: { gunX: 13, bridge: [-12, -30], mastX: -21, funnels: [-48], mid: [-32, -60], hangar: [-62, -78], levels: 3 },
  corvette: { gunX: 9.5, bridge: [-9, -22], mastX: -15, funnels: [-30], mid: [-23, -40], hangar: [-42, -50], levels: 2 },
  warship_unspecified: { gunX: 13, bridge: [-12, -30], mastX: -21, funnels: [-48], mid: [-32, -60], hangar: [-62, -78], levels: 3 },
};

/** Superstructure, mast, funnels, gun, boats, guard rails. Returns the radar's position. */
export function buildShipFittings(p: Parts, arch: ShipArchetype, form: HullForm): THREE.Vector3 {
  const lay = SHIP_LAYOUT[arch];
  const hb = (x: number) => form.halfBeam(x);
  const d = SHIP_DECK_Y;
  // Bridge block: stepped levels with sloped sides, windows on the top level, bridge wings.
  const [b0, b1] = lay.bridge;
  let y = d;
  const levelH = [3.6, 3.0, 2.6];
  for (let k = 0; k < lay.levels; k++) {
    const x0 = b0 - k * 1.6;
    const x1 = b1 + k * 0.8;
    const w = hb((x0 + x1) / 2) * 2 * (0.82 - k * 0.07);
    const h = levelH[k]!;
    p.add("upper", frustumBox(x0 - x1, h, w, 0.97, 0.93), [(x0 + x1) / 2, y + h / 2, 0]);
    // Side detail: a row of scuttles or windows, watertight doors with sills, a deck-edge lip.
    for (const sz of [-1, 1]) {
      const zf = sz * (w / 2 - h * 0.035 + 0.03);
      for (let x = x1 + 1.2; x < x0 - 1.0; x += 1.6) {
        if (k === lay.levels - 1) p.box("glass", [0.9, 0.55, 0.04], [x, y + h * 0.62, zf], [sz * 0.035, 0, 0]);
        else p.cyl("dark", 0.17, 0.17, 0.05, [x, y + h * 0.66, zf], [Math.PI / 2, 0, 0], 10);
      }
      for (const dx of [0.3, 0.68]) {
        const dxp = x1 + (x0 - x1) * dx;
        p.box("fitting", [0.85, 1.75, 0.05], [dxp, y + 0.95, sz * (w / 2 - 0.03)], [sz * 0.035, 0, 0]);
        p.box("dark", [0.1, 0.12, 0.06], [dxp + 0.3, y + 1.0, sz * (w / 2 + 0.01)]);
      }
      p.box("fitting", [x0 - x1, 0.1, 0.12], [(x0 + x1) / 2, y + h + 0.02, sz * (w * 0.465)]);
    }
    y += h;
  }
  const topX0 = b0 - (lay.levels - 1) * 1.6;
  const topW = hb(topX0) * 2 * (0.82 - (lay.levels - 1) * 0.07);
  for (let i = 0; i < 7; i++) p.box("glass", [0.05, 0.75, topW * 0.11], [topX0 + 0.03, y - 1.0, -topW * 0.39 + i * topW * 0.13]);
  for (const sz of [-1, 1]) p.box("upper", [2.2, 0.25, 2.2], [topX0 - 1.4, y - 1.6, sz * (topW / 2 + 1.0)]);
  // Mast: tapered pole with a platform, yardarm and a radar on top (drawn separately to turn).
  const mastBase = y;
  const mastTop = mastBase + (arch === "corvette" ? 9 : 13);
  p.cyl("fitting", 0.35, 0.9, mastTop - mastBase, [lay.mastX, (mastBase + mastTop) / 2, 0], [0, 0, 0], 10);
  p.box("fitting", [2.4, 0.2, 2.4], [lay.mastX, mastBase + (mastTop - mastBase) * 0.55, 0]);
  p.box("fitting", [0.2, 0.15, 7], [lay.mastX, mastBase + (mastTop - mastBase) * 0.75, 0]);
  for (const sz of [-1, 1]) p.rod("fitting", new THREE.Vector3(lay.mastX, mastBase, sz * 1.6), new THREE.Vector3(lay.mastX, mastBase + (mastTop - mastBase) * 0.55, 0), 0.12, 6);
  // Midships deckhouse, funnels with dark caps.
  const [m0, m1] = lay.mid;
  const midW = hb((m0 + m1) / 2) * 1.25;
  p.add("upper", frustumBox(m0 - m1, 3.2, midW, 0.98, 0.92), [(m0 + m1) / 2, d + 1.6, 0]);
  for (const sz of [-1, 1]) for (let x = m1 + 1.5; x < m0 - 1; x += 2.2) p.cyl("dark", 0.16, 0.16, 0.05, [x, d + 2.2, sz * (midW / 2 - 0.02)], [Math.PI / 2, 0, 0], 10);
  for (const fx of lay.funnels) {
    const fh = arch === "corvette" ? 4.5 : 6.5;
    p.add("upper", frustumBox(6, fh, 4.2, 0.82, 0.8), [fx, d + 3.2 + fh / 2, 0], [0, 0, 0.06]);
    p.box("dark", [4.8, 0.5, 3.3], [fx - 0.25, d + 3.2 + fh + 0.1, 0]);
  }
  // Boats on their davits either side.
  for (const sz of [-1, 1]) {
    const bx = (m0 + m1) / 2;
    p.add("fitting", new THREE.CapsuleGeometry(0.9, 5, 4, 10), [bx, d + 4.1, sz * (hb(bx) * 0.62)], [0, 0, Math.PI / 2]);
    for (const dx of [-2.2, 2.2]) p.box("fitting", [0.15, 1.4, 0.15], [bx + dx, d + 3.9, sz * (hb(bx) * 0.75)]);
  }
  // Hangar aft with a small close-in mount on top.
  const [h0, h1] = lay.hangar;
  const hanW = hb((h0 + h1) / 2) * 1.5;
  p.add("upper", frustumBox(h0 - h1, 5, hanW, 0.98, 0.94), [(h0 + h1) / 2, d + 2.5, 0]);
  p.box("fitting", [0.08, 4.0, hanW * 0.7], [h1 - 0.02, d + 2.1, 0]);
  for (let k = 0; k < 8; k++) p.box("dark", [0.1, 0.05, hanW * 0.7], [h1 - 0.05, d + 0.4 + k * 0.5, 0]);
  // Hull: a rubbing strake below the deck edge and scuttles along the side.
  for (const sz of [-1, 1]) {
    for (let x = form.sternX + 4; x < form.bowX - 10; x += 3.2) p.cyl("dark", 0.14, 0.14, 0.05, [x, form.deckY(x) - 2.2, sz * (hb(x) * 0.995 + 0.02)], [Math.PI / 2, 0, 0], 8);
  }
  p.cyl("fitting", 0.8, 0.9, 1.0, [(h0 + h1) / 2, d + 5.5, 0], [0, 0, 0], 14);
  p.add("fitting", new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), [(h0 + h1) / 2, d + 6.0, 0]);
  // Gun on the foredeck: turret with a sloped face and a barrel.
  const gy = form.deckY(lay.gunX);
  p.cyl("fitting", 1.6, 1.6, 0.4, [lay.gunX, gy + 0.2, 0], [0, 0, 0], 20);
  p.add("upper", frustumBox(3.4, 1.6, 3, 0.75, 0.85), [lay.gunX, gy + 1.2, 0]);
  p.cyl("fitting", 0.11, 0.16, 5, [lay.gunX + 3.6, gy + 1.5, 0], [0, 0, -Math.PI / 2 + 0.06], 10);
  // Anchor recesses near the bow, both sides.
  for (const sz of [-1, 1]) p.box("dark", [1.2, 0.9, 0.2], [form.bowX - 7, form.deckY(form.bowX - 7) - 1.6, sz * (hb(form.bowX - 7) + 0.02)]);
  // Guard rails along the deck edge.
  for (const sz of [-1, 1]) {
    let prev: THREE.Vector3 | null = null;
    for (let x = form.sternX + 1; x <= form.bowX - 3; x += 2.5) {
      const z = sz * hb(x) * 0.97;
      const top = new THREE.Vector3(x, form.deckY(x) + 1.0, z);
      p.cyl("rail", 0.03, 0.03, 1.0, [x, form.deckY(x) + 0.5, z], [0, 0, 0], 5);
      if (prev) p.rod("rail", prev, top, 0.025, 5);
      prev = top;
    }
  }
  return new THREE.Vector3(lay.mastX, mastTop + 0.7, 0);
}

/* -------------------------------------------------------------------------------------------- */
/* Shoulder-fired operator                                                                       */
/* -------------------------------------------------------------------------------------------- */

/** Two-bone reach: the elbow (or knee) between a root and a target, bent toward the pole. */
function twoBone(root: THREE.Vector3, target: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3): { joint: THREE.Vector3; end: THREE.Vector3 } {
  const d = target.clone().sub(root);
  const dist = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
  const dir = d.normalize();
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const joint = root.clone().addScaledVector(dir, a).addScaledVector(perp, h);
  const end = root.clone().addScaledVector(dir, dist);
  return { joint, end };
}

/**
 * A generic standing operator firing from the right shoulder, built around the launch tube: the
 * tube's centre is at `centre`, pointing along +x raised by `elevationRad`. Arms and legs are
 * placed by two-bone reach so the hands hold the gripstock and the fore-end.
 */
export function buildOperator(p: Parts, centre: THREE.Vector3, elevationRad: number, tubeR: number, tubeLen: number): void {
  const dir = new THREE.Vector3(Math.cos(elevationRad), Math.sin(elevationRad), 0);
  const up = new THREE.Vector3(-Math.sin(elevationRad), Math.cos(elevationRad), 0);
  const at = (a: number) => centre.clone().addScaledVector(dir, a);
  const qTube = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  // Tube with end rings, a flared rear, sight, gripstock and battery unit.
  p.addQ("tube", new THREE.CylinderGeometry(tubeR, tubeR, tubeLen, 18), centre.clone(), qTube);
  for (const a of [tubeLen / 2 - 0.04, -tubeLen / 2 + 0.05, 0.15]) p.addQ("dark", new THREE.CylinderGeometry(tubeR * 1.12, tubeR * 1.12, 0.06, 18), at(a), qTube);
  p.addQ("dark", new THREE.CylinderGeometry(tubeR * 1.02, tubeR * 1.35, 0.14, 18), at(-tubeLen / 2 - 0.05), qTube);
  const sight = at(0.05).addScaledVector(up, tubeR * 0.6).add(new THREE.Vector3(0, 0, tubeR + 0.05));
  p.addQ("dark", new THREE.BoxGeometry(0.06, 0.16, 0.07), sight, qTube);
  p.addQ("glass", new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10), sight.clone().addScaledVector(dir, -0.09), qTube);
  const grip = at(0.3).addScaledVector(up, -(tubeR + 0.09));
  p.addQ("dark", new THREE.BoxGeometry(0.05, 0.16, 0.05), grip.clone().addScaledVector(up, 0.04), new THREE.Quaternion().setFromUnitVectors(UP, up));
  p.addQ("dark", new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), at(0.5).addScaledVector(up, -(tubeR + 0.11)), new THREE.Quaternion().setFromUnitVectors(UP, up.clone().multiplyScalar(-1).addScaledVector(dir, 0.4).normalize()));

  // Body: facing +x; the right shoulder (toward -z) sits under the tube.
  const torsoZ = 0.2;
  const shoulderY = Math.min(centre.y - tubeR - 0.04, 1.44);
  const hip = new THREE.Vector3(-0.06, shoulderY - 0.5, torsoZ);
  p.add("uniform", frustumBox(0.24, 0.3, 0.34, 1.05, 1.12), [hip.x, hip.y + 0.12, torsoZ]);
  p.add("uniform", frustumBox(0.28, 0.32, 0.42, 0.9, 1.05), [hip.x + 0.03, shoulderY - 0.18, torsoZ]);
  // Vest pouches and belt.
  for (const dz of [-0.1, 0.02, 0.14]) p.box("uniformDark", [0.06, 0.12, 0.1], [hip.x + 0.18, hip.y + 0.32, torsoZ + dz]);
  p.box("uniformDark", [0.27, 0.06, 0.4], [hip.x, hip.y - 0.02, torsoZ]);
  // Head (covered), helmet with a brim, neck.
  const head = new THREE.Vector3(0.05, shoulderY + 0.22, 0.12);
  p.cyl("uniform", 0.05, 0.055, 0.12, [head.x - 0.02, shoulderY + 0.07, head.z], [0, 0, 0.1], 10);
  p.add("head", new THREE.SphereGeometry(0.105, 16, 12), [head.x, head.y, head.z]);
  p.add("uniformDark", new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), [head.x - 0.01, head.y + 0.01, head.z], [0, 0, 0.12]);
  p.cyl("uniformDark", 0.15, 0.15, 0.015, [head.x - 0.01, head.y - 0.005, head.z], [0, 0, 0.12], 16);
  // Arms: right hand on the gripstock, left hand under the fore-end.
  const shoulderR = new THREE.Vector3(0.05, shoulderY, torsoZ - 0.2);
  const shoulderL = new THREE.Vector3(0.05, shoulderY, torsoZ + 0.2);
  const handR = grip.clone();
  const handL = at(Math.min(0.68, tubeLen / 2 - 0.1)).addScaledVector(up, -tubeR * 1.05);
  for (const [s, h, pole] of [
    [shoulderR, handR, new THREE.Vector3(0, -1, -0.7)],
    [shoulderL, handL, new THREE.Vector3(0, -1, 0.6)],
  ] as const) {
    const { joint, end } = twoBone(s, h, 0.3, 0.29, pole);
    p.limb("uniform", s, joint, 0.052);
    p.limb("uniform", joint, end, 0.045);
    p.add("boot", new THREE.SphereGeometry(0.05, 10, 8), [end.x, end.y, end.z]);
  }
  // Legs: left foot forward.
  for (const [hz, foot] of [
    [torsoZ + 0.1, new THREE.Vector3(0.34, 0.07, torsoZ + 0.14)],
    [torsoZ - 0.1, new THREE.Vector3(-0.3, 0.07, torsoZ - 0.12)],
  ] as const) {
    const h = new THREE.Vector3(hip.x, hip.y, hz);
    const { joint, end } = twoBone(h, foot, 0.47, 0.46, new THREE.Vector3(1, 0, 0));
    p.limb("uniform", h, joint, 0.075);
    p.limb("uniform", joint, end, 0.06);
    p.box("boot", [0.28, 0.12, 0.11], [end.x + 0.05, 0.06, end.z]);
  }
}

/** P2-4: poses for the generic crew standing at the battery site. */
export type CrewPose = "ease" | "point" | "binoculars";

/**
 * A generic crew figure standing at its origin and facing +x: helmet, uniform, vest and boots.
 * Arms and legs are placed by two-bone reach for the pose. Not a depiction of any real person.
 */
export function buildCrewFigure(p: Parts, pose: CrewPose): void {
  const hipY = 0.95;
  const shoulderY = 1.44;
  for (const side of [-1, 1]) {
    const hip = new THREE.Vector3(0, hipY, side * 0.1);
    const foot = new THREE.Vector3(side * 0.04, 0.07, side * 0.13);
    const { joint, end } = twoBone(hip, foot, 0.47, 0.46, new THREE.Vector3(1, 0, 0));
    p.limb("uniform", hip, joint, 0.075);
    p.limb("uniform", joint, end, 0.06);
    p.box("boot", [0.28, 0.12, 0.11], [end.x + 0.05, 0.06, end.z]);
  }
  p.add("uniform", frustumBox(0.24, 0.32, 0.34, 1.05, 1.1), [0, hipY + 0.12, 0]);
  p.add("uniform", frustumBox(0.27, 0.34, 0.42, 0.9, 1.05), [0.01, shoulderY - 0.18, 0]);
  for (const dz of [-0.12, 0, 0.12]) p.box("uniformDark", [0.06, 0.12, 0.1], [0.15, hipY + 0.3, dz]);
  p.box("uniformDark", [0.26, 0.06, 0.4], [0, hipY - 0.02, 0]);
  const head = new THREE.Vector3(0.02, shoulderY + 0.22, 0);
  p.cyl("uniform", 0.05, 0.055, 0.12, [0.01, shoulderY + 0.07, 0], [0, 0, 0], 10);
  p.add("head", new THREE.SphereGeometry(0.105, 16, 12), [head.x, head.y, head.z]);
  p.add("uniformDark", new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), [head.x - 0.01, head.y + 0.01, 0]);
  p.cyl("uniformDark", 0.15, 0.15, 0.015, [head.x - 0.01, head.y - 0.005, 0], [0, 0, 0], 16);
  const hands: Record<CrewPose, [THREE.Vector3, THREE.Vector3]> = {
    ease: [new THREE.Vector3(0.04, 0.78, -0.27), new THREE.Vector3(0.04, 0.78, 0.27)],
    point: [new THREE.Vector3(0.6, 1.5, -0.3), new THREE.Vector3(0.04, 0.78, 0.27)],
    binoculars: [new THREE.Vector3(0.24, 1.62, -0.06), new THREE.Vector3(0.24, 1.62, 0.06)],
  };
  const [handR, handL] = hands[pose];
  for (const [side, hand] of [
    [-1, handR],
    [1, handL],
  ] as const) {
    const sh = new THREE.Vector3(0.02, shoulderY, side * 0.2);
    const { joint, end } = twoBone(sh, hand, 0.3, 0.29, new THREE.Vector3(-0.2, -1, side * 0.6));
    p.limb("uniform", sh, joint, 0.052);
    p.limb("uniform", joint, end, 0.045);
    p.add("boot", new THREE.SphereGeometry(0.05, 10, 8), [end.x, end.y, end.z]);
  }
  if (pose === "binoculars") {
    for (const dz of [-0.04, 0.04]) p.cyl("dark", 0.03, 0.035, 0.16, [0.22, 1.66, dz], [0, 0, Math.PI / 2], 10);
  }
}

/* -------------------------------------------------------------------------------------------- */
/* Test rig                                                                                      */
/* -------------------------------------------------------------------------------------------- */

/** The fixed parts of a test launcher rig: pad, blast deflector, umbilical tower, shelter. */
export function buildTestRig(p: Parts): void {
  p.box("concrete", [14, 0.5, 10], [0, 0.25, 0]);
  p.add("concrete", frustumBox(3.2, 1.6, 6, 0.4, 1), [-3.6, 1.3, 0], [0, 0, -0.5]);
  for (const x of [-4, 4]) {
    p.box("steel", [0.4, 10, 0.4], [x, 5, -4]);
    for (let y = 2; y < 10; y += 2) p.rod("steel", new THREE.Vector3(x, y - 2, -4), new THREE.Vector3(x === -4 ? x + 8 : x - 8, y, -4), 0.06, 6);
  }
  p.box("steel", [8.4, 0.3, 0.3], [0, 10, -4]);
  p.box("dark", [0.25, 0.25, 3.6], [0, 9.6, -2.2]);
  p.box("concrete", [3, 2.4, 2.4], [5.2, 1.7, 3.2]);
  p.box("glass", [0.05, 0.5, 1.4], [3.68, 2.2, 3.2]);
}

/** The elevating rail of the test rig (drawn in the rail's rotated frame). */
export function buildTestRail(p: Parts): void {
  p.box("frame", [6, 0.3, 0.45], [2.6, 0, 0]);
  for (const x of [0.6, 2.6, 4.6]) p.box("dark", [0.2, 0.45, 0.7], [x, -0.3, 0]);
  p.box("steel", [6, 0.06, 0.12], [2.6, 0.18, 0]);
}

/* -------------------------------------------------------------------------------------------- */
/* Materials and React components                                                                */
/* -------------------------------------------------------------------------------------------- */

export interface PaintLike {
  body: string;
  map: THREE.Texture | null;
  frame: string;
  naval: string | null;
}

let detailNormal: THREE.CanvasTexture | null = null;
let treadNormal: THREE.CanvasTexture | null = null;

/** Normal map from a height field drawn by `height(x, y)` on a size x size canvas. */
function normalTexture(size: number, height: (x: number, y: number) => number, strength: number): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  const hf = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) hf[y * size + x] = height(x, y);
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hx = hf[y * size + ((x + 1) % size)]! - hf[y * size + ((x - 1 + size) % size)]!;
      const hy = hf[((y + 1) % size) * size + x]! - hf[((y - 1 + size) % size) * size + x]!;
      const n = new THREE.Vector3(-hx * strength, -hy * strength, 1).normalize();
      const o = (y * size + x) * 4;
      img.data[o] = (n.x * 0.5 + 0.5) * 255;
      img.data[o + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[o + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Fine surface variation for painted metal (seeded value noise). */
export function getDetailNormal(): THREE.CanvasTexture | null {
  if (detailNormal) return detailNormal;
  const rnd = (i: number) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const S = 128;
  const lattice = (x: number, y: number, cell: number) => {
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    const fx = x / cell - gx;
    const fy = y / cell - gy;
    const n = S / cell;
    const v = (a: number, b: number) => rnd(((a % n) + n) % n + (((b % n) + n) % n) * 1013);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return (v(gx, gy) * (1 - sx) + v(gx + 1, gy) * sx) * (1 - sy) + (v(gx, gy + 1) * (1 - sx) + v(gx + 1, gy + 1) * sx) * sy;
  };
  detailNormal = normalTexture(S, (x, y) => lattice(x, y, 32) * 0.6 + lattice(x, y, 8) * 0.3 + lattice(x, y, 4) * 0.1, 2.2);
  return detailNormal;
}

/** Chevron tread blocks around a tyre (u runs round the tyre). */
function getTreadNormal(): THREE.CanvasTexture | null {
  if (treadNormal) return treadNormal;
  treadNormal = normalTexture(64, (x, y) => {
    const v = Math.abs(y / 64 - 0.5);
    const off = (x + v * 40) % 16;
    return off < 9 ? 1 : 0;
  }, 1.4);
  if (treadNormal) treadNormal.repeat.set(1, 18);
  return treadNormal;
}

export function usePlatformMaterials(paint: PaintLike): Record<MatKey, THREE.Material> {
  const mats = useMemo(() => {
    const dn = getDetailNormal();
    const tread = getTreadNormal();
    const ns = (s: number) => new THREE.Vector2(s, s);
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    const naval = paint.naval ?? "#7c868d";
    return {
      paint: std({ color: paint.body, map: paint.map, roughness: 0.78, metalness: 0.2, normalMap: dn, normalScale: ns(0.35) }),
      paintDS: std({ color: paint.body, map: paint.map, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide }),
      frame: std({ color: paint.frame, roughness: 0.72, metalness: 0.3, normalMap: dn, normalScale: ns(0.3) }),
      tyre: std({ color: "#1d1f1b", roughness: 0.95, metalness: 0, normalMap: tread, normalScale: ns(0.9) }),
      rubber: std({ color: "#222420", roughness: 0.95, metalness: 0.05 }),
      dark: std({ color: "#23261f", roughness: 0.82, metalness: 0.3 }),
      steel: std({ color: "#73787a", roughness: 0.42, metalness: 0.78 }),
      glass: std({ color: "#1a252d", roughness: 0.06, metalness: 0.7 }),
      lamp: std({ color: "#ddd8c2", roughness: 0.2, metalness: 0.2 }),
      upper: std({ color: naval, roughness: 0.66, metalness: 0.12, normalMap: dn, normalScale: ns(0.25) }),
      fitting: std({ color: "#6a7378", roughness: 0.6, metalness: 0.35 }),
      rail: std({ color: "#9aa1a5", roughness: 0.5, metalness: 0.5 }),
      uniform: std({ color: "#556047", roughness: 0.92, normalMap: dn, normalScale: ns(0.5) }),
      uniformDark: std({ color: "#454c3a", roughness: 0.88 }),
      boot: std({ color: "#25261f", roughness: 0.85 }),
      head: std({ color: "#3f4236", roughness: 0.95 }),
      tube: std({ color: "#4d5340", roughness: 0.6, metalness: 0.15 }),
      concrete: std({ color: "#a7a197", roughness: 1, normalMap: dn, normalScale: ns(0.6) }),
      tgtOrange: std({ color: "#e0521f", roughness: 0.45, metalness: 0.15, normalMap: dn, normalScale: ns(0.15) }),
      tgtWhite: std({ color: "#eceae4", roughness: 0.4, metalness: 0.1 }),
      navRed: std({ color: "#ff3b2a", emissive: "#ff2a1a", emissiveIntensity: 2.2, roughness: 0.3 }),
      navGreen: std({ color: "#2ee86a", emissive: "#1ed35a", emissiveIntensity: 2.2, roughness: 0.3 }),
    } satisfies Record<MatKey, THREE.Material>;
  }, [paint.body, paint.map, paint.frame, paint.naval]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/** Runs a builder on a fresh part set and merges it. */
function built(build: (p: Parts) => void): Map<MatKey, THREE.BufferGeometry> {
  const p = new Parts();
  build(p);
  return p.build();
}

/** Disposes a merged part set when it is replaced or unmounted. */
function useDisposeParts(parts: Map<MatKey, THREE.BufferGeometry>): void {
  useEffect(() => () => parts.forEach((g) => g.dispose()), [parts]);
}

function Merged({ parts, mats }: { parts: Map<MatKey, THREE.BufferGeometry>; mats: Record<MatKey, THREE.Material> }) {
  return (
    <>
      {[...parts].map(([k, g]) => (
        <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow />
      ))}
    </>
  );
}

export interface LandVehicleSpec {
  chassis: "wheeled" | "tracked" | "semi_trailer" | "fixed";
  axles?: number;
  road_wheels?: number;
  tractor_axles?: number | null;
}

/** The land launcher vehicle from its record, or a generic four-axle vehicle without one. */
export function LandVehicle({ spec, length = 10, paint, mode }: { spec: LandVehicleSpec | null | undefined; length?: number; paint: PaintLike; mode: VehicleMode }) {
  const mats = usePlatformMaterials(paint);
  const chassis = spec?.chassis ?? null;
  const axles = spec?.axles;
  const roadWheels = spec?.road_wheels;
  const tractor = spec?.tractor_axles;
  const parts = useMemo(
    () =>
      built((p) => {
        if (chassis === null) buildWheeled(p, 4, length, mode);
        else if (chassis === "wheeled") buildWheeled(p, axles ?? 3, length, mode);
        else if (chassis === "tracked") buildTracked(p, roadWheels ?? 6, length);
        else if (chassis === "semi_trailer") buildSemiTrailer(p, axles ?? 2, tractor ?? 0, length);
        else for (const [k, geo] of built(buildPedestal)) p.add(k, geo, [-length / 2 + 2.5, 0, 0]);
      }),
    [chassis, axles, roadWheels, tractor, length, mode]
  );
  useDisposeParts(parts);
  return <Merged parts={parts} mats={mats} />;
}

/** A generic warship hull of the given archetype with its superstructure and a turning radar. */
export function ShipModel({ arch, paint }: { arch: ShipArchetype; paint: PaintLike }) {
  const mats = usePlatformMaterials(paint);
  const form = useMemo(() => hullForm(arch), [arch]);
  const hull = useMemo(() => buildHull(form, paint.naval ?? "#6d7880"), [form, paint.naval]);
  useEffect(() => () => {
    hull.side.dispose();
    hull.deck.dispose();
  }, [hull]);
  const { parts, radarAt } = useMemo(() => {
    const p = new Parts();
    const at = buildShipFittings(p, arch, form);
    return { parts: p.build(), radarAt: at };
  }, [arch, form]);
  useDisposeParts(parts);
  const hullMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.12 }), []);
  const deckMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a6064", roughness: 0.92, metalness: 0.1, normalMap: getDetailNormal(), normalScale: new THREE.Vector2(0.8, 0.8) }), []);
  useEffect(() => () => {
    hullMat.dispose();
    deckMat.dispose();
  }, [hullMat, deckMat]);
  const radar = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (radar.current) radar.current.rotation.y += dt * 1.6;
  });
  return (
    <group>
      <mesh geometry={hull.side} material={hullMat} castShadow receiveShadow />
      <mesh geometry={hull.deck} material={deckMat} receiveShadow />
      <Merged parts={parts} mats={mats} />
      <group ref={radar} position={radarAt}>
        <mesh position={[0, 0.5, 0]} castShadow material={mats.dark}>
          <boxGeometry args={[0.5, 1.1, 5.5]} />
        </mesh>
        <mesh position={[0, -0.3, 0]} material={mats.fitting}>
          <cylinderGeometry args={[0.3, 0.4, 0.6, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/** The shoulder-fired operator with the launch tube. */
export function OperatorModel({ elevationRad, tubeR, tubeLen, centre }: { elevationRad: number; tubeR: number; tubeLen: number; centre: [number, number, number] }) {
  const mats = usePlatformMaterials(OPERATOR_PAINT);
  const [cx, cy, cz] = centre;
  const parts = useMemo(() => built((p) => buildOperator(p, new THREE.Vector3(cx, cy, cz), elevationRad, tubeR, tubeLen)), [elevationRad, tubeR, tubeLen, cx, cy, cz]);
  useDisposeParts(parts);
  return <Merged parts={parts} mats={mats} />;
}

const OPERATOR_PAINT: PaintLike = { body: "#556047", map: null, frame: "#4b5340", naval: null };
const TEST_RIG_PAINT: PaintLike = { body: "#8a8d91", map: null, frame: "#5c5f63", naval: null };

/** The test launcher rig with its elevating rail. */
export function TestRigModel({ elevationRad }: { elevationRad: number }) {
  const mats = usePlatformMaterials(TEST_RIG_PAINT);
  const fixed = useMemo(() => built(buildTestRig), []);
  const rail = useMemo(() => built(buildTestRail), []);
  useDisposeParts(fixed);
  useDisposeParts(rail);
  return (
    <group>
      <Merged parts={fixed} mats={mats} />
      <group position={[0, 1.4, 0]} rotation={[0, 0, elevationRad]}>
        <Merged parts={rail} mats={mats} />
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* P2-10: generic jet target drone                                                               */
/* -------------------------------------------------------------------------------------------- */

/**
 * A generic jet target drone (about 5.5 m long, 3.4 m span) in high-visibility paint, built as
 * five pieces so it can break up. Frame: +x nose, y up, z across. Each piece's geometry is centred
 * on its own `offset`, so a piece tumbles about its own middle when it falls. The shape is a
 * presentation model of the class (fuselage, straight wing, ventral engine, tailplane), not of any
 * named target.
 */
export interface TargetPieceDef {
  offset: [number, number, number];
  build: (p: Parts) => void;
}

const TGT_R = 0.22;

function wingShape(rootChord: number, tipChord: number, span: number, sweep: number): THREE.Shape {
  const sh = new THREE.Shape();
  sh.moveTo(-rootChord / 2, 0);
  sh.lineTo(rootChord / 2, 0);
  sh.lineTo(rootChord / 2 - sweep, span);
  sh.lineTo(rootChord / 2 - sweep - tipChord, span);
  sh.closePath();
  return sh;
}

/** A thin flat surface from a planform in (x, span); `side` +1 extends along +z, -1 along -z. */
function surface(p: Parts, key: MatKey, shape: THREE.Shape, thick: number, pos: V3, side: 1 | -1): void {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  // Shape y (span) becomes +z or -z; extrusion becomes the thickness in y.
  p.add(key, g, pos, [side * (Math.PI / 2), 0, 0], [1, 1, 1]);
}

export const TARGET_PIECES: TargetPieceDef[] = [
  {
    // Forward fuselage and nose.
    offset: [1.5, 0, 0],
    build: (p) => {
      p.cyl("tgtOrange", TGT_R, TGT_R, 2.0, [-0.3, 0, 0], [0, 0, Math.PI / 2], 18);
      const prof = Array.from({ length: 9 }, (_, i) => {
        const y = (i / 8) * 0.75;
        return new THREE.Vector2(Math.max(0.005, TGT_R * Math.sqrt(1 - Math.pow(y / 0.75, 1.6))), y);
      });
      p.add("tgtWhite", new THREE.LatheGeometry(prof, 18), [0.7, 0, 0], [0, 0, -Math.PI / 2]);
      p.cyl("tgtWhite", TGT_R + 0.004, TGT_R + 0.004, 0.3, [0.45, 0, 0], [0, 0, Math.PI / 2], 18);
      p.cyl("dark", 0.012, 0.012, 0.5, [-0.4, TGT_R + 0.2, 0], [0, 0, -0.3], 6);
    },
  },
  {
    // Aft fuselage, tail cone and the ventral engine.
    offset: [-1.2, 0, 0],
    build: (p) => {
      p.cyl("tgtOrange", TGT_R, TGT_R, 2.8, [0, 0, 0], [0, 0, Math.PI / 2], 18);
      p.cyl("tgtOrange", TGT_R, TGT_R * 0.55, 0.45, [-1.62, 0, 0], [0, 0, Math.PI / 2], 18);
      p.cyl("tgtWhite", 0.17, 0.17, 1.6, [-0.5, -0.38, 0], [0, 0, Math.PI / 2], 16);
      p.cyl("dark", 0.15, 0.17, 0.08, [0.32, -0.38, 0], [0, 0, Math.PI / 2], 16);
      p.cyl("dark", 0.12, 0.15, 0.22, [-1.4, -0.38, 0], [0, 0, Math.PI / 2], 14);
      p.box("tgtOrange", [0.9, 0.18, 0.06], [-0.5, -0.2, 0]);
    },
  },
  {
    // Starboard wing with a green navigation light.
    offset: [0.35, 0, 0.95],
    build: (p) => {
      surface(p, "tgtOrange", wingShape(0.72, 0.38, 1.5, 0.12), 0.07, [0, 0, -0.75], 1);
      p.box("tgtWhite", [0.4, 0.075, 0.28], [-0.05, 0, 0.6]);
      p.add("navGreen", new THREE.SphereGeometry(0.045, 10, 8), [-0.07, 0, 0.77]);
    },
  },
  {
    // Port wing with a red navigation light.
    offset: [0.35, 0, -0.95],
    build: (p) => {
      surface(p, "tgtOrange", wingShape(0.72, 0.38, 1.5, 0.12), 0.07, [0, 0, 0.75], -1);
      p.box("tgtWhite", [0.4, 0.075, 0.28], [-0.05, 0, -0.6]);
      p.add("navRed", new THREE.SphereGeometry(0.045, 10, 8), [-0.07, 0, -0.77]);
    },
  },
  {
    // Tail: fin and tailplane.
    offset: [-2.4, 0.25, 0],
    build: (p) => {
      const fin = new THREE.Shape();
      fin.moveTo(-0.3, 0);
      fin.lineTo(0.3, 0);
      fin.lineTo(-0.05, 0.62);
      fin.lineTo(-0.32, 0.62);
      fin.closePath();
      const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.05, bevelEnabled: false });
      fg.translate(0, -0.05, -0.025);
      p.add("tgtOrange", fg, [0, 0, 0]);
      p.box("tgtWhite", [0.28, 0.12, 0.055], [-0.18, 0.55, 0]);
      for (const side of [1, -1] as const) surface(p, "tgtOrange", wingShape(0.42, 0.24, 0.62, 0.1), 0.05, [0.05, -0.2, 0], side);
    },
  },
];

/** Builds every target piece (for the budget test). */
export function buildTargetPieces(): Array<Map<MatKey, THREE.BufferGeometry>> {
  return TARGET_PIECES.map((d) => built(d.build));
}

const TARGET_PAINT: PaintLike = { body: "#e0521f", map: null, frame: "#eceae4", naval: null };

/**
 * The target drone. The scene moves `root` along the target's track before the meeting point and
 * the `pieces` separately afterwards; `strobe` blinks a white anti-collision light on the fin.
 */
export function TargetModel({ root, pieces, strobe, children }: { root: React.RefObject<THREE.Group | null>; pieces: Array<React.RefObject<THREE.Group | null>>; strobe: React.RefObject<THREE.Mesh | null>; children?: React.ReactNode }) {
  const mats = usePlatformMaterials(TARGET_PAINT);
  const parts = useMemo(() => buildTargetPieces(), []);
  useEffect(() => () => parts.forEach((m) => m.forEach((g) => g.dispose())), [parts]);
  return (
    <group ref={root}>
      {parts.map((m, i) => (
        <group key={i} ref={pieces[i]} position={TARGET_PIECES[i]!.offset}>
          <Merged parts={m} mats={mats} />
          {i === 4 && (
            <mesh ref={strobe} position={[-0.25, 0.66, 0]}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {children}
    </group>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* P2-3: generic battery site (command post, radar vehicle, generator, mast, sandbags)           */
/* -------------------------------------------------------------------------------------------- */

/** A truck chassis with a cab and wheels, deck top at 1.7 m (shared by the command post and radar). */
function truckChassis(p: Parts, L: number, axles: number): void {
  for (const z of [-0.55, 0.55]) p.box("dark", [L * 0.97, 0.32, 0.22], [0, 0.95, z]);
  cab(p, L / 2 - 2.35, 1.05);
  p.box("paint", [L - 2.5, 0.3, 2.5], [-1.2, 1.55, 0]);
  for (const x of axleStations(L, axles)) {
    for (const sz of [-1, 1]) wheel(p, x, WHEEL_R, sz * 1.2, WHEEL_R, 0.42);
    fenders(p, x, WHEEL_R, 1.2);
  }
}

/** Command post: a shelter body on a three-axle truck, door and ladder, air conditioner, antennas, cable reels. */
export function buildCommandPost(p: Parts): void {
  const L = 9;
  truckChassis(p, L, 3);
  const sx = -1.3;
  const sl = 5.6;
  p.add("paint", frustumBox(sl, 2.3, 2.45, 1, 1), [sx, 1.7 + 1.15, 0]);
  // Ribs along the shelter, a door with a ladder, a window, an air conditioner on the front face.
  for (let x = sx - sl / 2 + 0.3; x <= sx + sl / 2 - 0.2; x += 0.7) for (const sz of [-1, 1]) p.box("frame", [0.06, 2.2, 0.04], [x, 2.85, sz * 1.245]);
  p.box("dark", [0.9, 1.9, 0.04], [sx - 1.6, 2.7, 1.25]);
  p.box("steel", [0.1, 0.05, 0.08], [sx - 1.25, 2.7, 1.29]);
  for (let i = 0; i < 4; i++) p.box("steel", [0.5, 0.04, 0.25], [sx - 1.6, 0.4 + i * 0.35, 1.45]);
  for (const z of [1.4, 1.75]) p.box("steel", [0.04, 1.4, 0.04], [sx - 1.86 + (z - 1.4) * 1.5, 0.95, 1.55]);
  p.box("glass", [0.6, 0.4, 0.04], [sx + 0.6, 3.1, 1.25]);
  p.box("frame", [0.7, 0.8, 1.3], [sx + sl / 2 + 0.36, 2.5, 0]);
  p.box("dark", [0.04, 0.6, 1.0], [sx + sl / 2 + 0.72, 2.5, 0]);
  // Antennas: two whips and a folded mast on the roof.
  for (const z of [-0.9, 0.9]) p.cyl("dark", 0.012, 0.02, 3.2, [sx - 2.2, 4.0 + 1.6, z], [0, 0, 0], 6);
  p.box("frame", [3.6, 0.16, 0.16], [sx, 4.12, -0.8]);
  p.cyl("dark", 0.2, 0.2, 0.25, [sx + 1.8, 4.12, -0.8], [Math.PI / 2, 0, 0], 12);
  // Cable reels on the ground beside it.
  for (const x of [-3.2, -2.2]) {
    p.cyl("dark", 0.45, 0.45, 0.4, [x, 0.45, 2.4], [Math.PI / 2, 0, 0], 18);
    p.cyl("frame", 0.2, 0.2, 0.42, [x, 0.45, 2.4], [Math.PI / 2, 0, 0], 12);
  }
}

/** Radar vehicle: truck with a turntable; the planar array is drawn separately so it can turn. */
export function buildRadarVehicle(p: Parts): void {
  truckChassis(p, 9, 3);
  p.box("paint", [2.2, 1.0, 2.3], [-0.6, 2.2, 0]);
  p.cyl("frame", 1.0, 1.1, 0.4, [-2.6, 1.9, 0], [0, 0, 0], 24);
  p.box("dark", [0.04, 0.6, 1.6], [0.52, 2.2, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) outrigger(p, sx > 0 ? 1.6 : -4.1, sz * 1.62, 1.3);
}

/** The radar's planar array on its mast (local frame: rotate about y). */
export function buildRadarArray(p: Parts): void {
  p.box("frame", [0.5, 1.2, 0.5], [0, 0.6, 0]);
  p.add("paint", frustumBox(0.4, 2.6, 3.4, 0.7, 0.9), [0.35, 2.4, 0], [0, 0, -0.3]);
  // Panel grid on the array face.
  for (let i = -3; i <= 3; i++) p.box("dark", [0.03, 2.3, 0.03], [0.72, 2.45, i * 0.44], [0, 0, -0.3]);
  for (let j = 0; j < 5; j++) p.box("dark", [0.03, 0.03, 3.1], [0.62 + j * 0.06, 1.5 + j * 0.47, 0], [0, 0, -0.3]);
}

/** A generator set on a two-wheel trailer with its exhaust. */
export function buildGenerator(p: Parts): void {
  p.box("paint", [2.8, 1.5, 1.6], [0, 1.4, 0]);
  for (let i = 0; i < 6; i++) p.box("dark", [0.04, 0.8, 0.05], [-1.0 + i * 0.25, 1.4, 0.81]);
  p.cyl("dark", 0.06, 0.06, 0.8, [1.0, 2.5, -0.5], [0, 0, 0], 8);
  for (const sz of [-1, 1]) wheel(p, -0.3, 0.45, sz * 0.95, 0.45, 0.3);
  p.box("dark", [1.6, 0.1, 0.1], [2.0, 0.7, 0]);
  p.box("dark", [0.1, 0.6, 0.1], [2.75, 0.35, 0]);
}

/** A guyed antenna mast. */
export function buildMast(p: Parts): void {
  p.cyl("steel", 0.06, 0.1, 11, [0, 5.5, 0], [0, 0, 0], 8);
  p.box("dark", [0.9, 0.35, 0.3], [0, 11.1, 0]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    p.rod("rail", new THREE.Vector3(0, 9.5, 0), new THREE.Vector3(Math.cos(a) * 6, 0.05, Math.sin(a) * 6), 0.012, 4);
    p.box("dark", [0.3, 0.1, 0.3], [Math.cos(a) * 6, 0.05, Math.sin(a) * 6]);
  }
}

/** A sandbag berm `length` metres long (local x), two courses high. */
export function buildSandbags(p: Parts, length: number): void {
  const n = Math.floor(length / 0.62);
  for (let course = 0; course < 3; course++) {
    for (let i = 0; i < n - course; i++) {
      const x = -length / 2 + 0.31 + i * 0.62 + course * 0.31;
      p.add("concrete", new THREE.CapsuleGeometry(0.15, 0.32, 3, 8), [x, 0.16 + course * 0.27, 0], [0, 0, Math.PI / 2], [1, 1, 1.6]);
    }
  }
}

const SITE_PAINT_KEY = "site";

/** The generic battery site, placed by the caller on the terrain (`at` gives ground height). */
/** Crew positions: x, z, pose (0 ease, 1 point, 2 binoculars), heading. All at least 40 m from the pad. */
export const CREW_SPOTS: Array<[number, number, number, number]> = [
  [2, -45, 0, 1.2],
  [4, -46, 1, 1.4],
  [13, -46, 2, 1.9],
  [18, -48, 0, 2.2],
  [-3, -46, 0, 0.9],
  [30, -43, 2, 2.3],
];

export function BatterySite({ paint, at, crew: showCrew = true }: { paint: PaintLike; at: (x: number, z: number) => number; crew?: boolean }) {
  const mats = usePlatformMaterials(paint);
  const crewMats = usePlatformMaterials(OPERATOR_PAINT);
  const cp = useMemo(() => built(buildCommandPost), []);
  const radar = useMemo(() => built(buildRadarVehicle), []);
  const array = useMemo(() => built(buildRadarArray), []);
  const gen = useMemo(() => built(buildGenerator), []);
  const mast = useMemo(() => built(buildMast), []);
  const bags = useMemo(() => built((p) => buildSandbags(p, 22)), []);
  const crew = useMemo(() => (["ease", "point", "binoculars"] as const).map((pose) => built((p) => buildCrewFigure(p, pose))), []);
  useDisposeParts(cp);
  useDisposeParts(radar);
  useDisposeParts(array);
  useDisposeParts(gen);
  useDisposeParts(mast);
  useDisposeParts(bags);
  useEffect(() => () => crew.forEach((m) => m.forEach((g) => g.dispose())), [crew]);
  const arrayRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (arrayRef.current) arrayRef.current.rotation.y += dt * 0.8;
  });
  return (
    <group name={SITE_PAINT_KEY}>
      <group position={[8, at(8, -40), -40]} rotation={[0, 0.25, 0]}>
        <Merged parts={cp} mats={mats} />
      </group>
      <group position={[24, at(24, -52), -52]} rotation={[0, -0.35, 0]}>
        <Merged parts={radar} mats={mats} />
        <group ref={arrayRef} position={[-2.6, 2.1, 0]}>
          <Merged parts={array} mats={mats} />
        </group>
      </group>
      <group position={[-6, at(-6, -36), -36]} rotation={[0, 1.2, 0]}>
        <Merged parts={gen} mats={mats} />
      </group>
      <group position={[34, at(34, -32), -32]}>
        <Merged parts={mast} mats={mats} />
      </group>
      <group position={[-8, at(-8, -54), -54]} rotation={[0, 0.15, 0]}>
        <Merged parts={bags} mats={mats} />
      </group>
      {/* P2-4: crew at the site, 40 m or more from the launcher, facing it. */}
      {showCrew && CREW_SPOTS.map(([x, z, pose, yaw], i) => (
        <group key={i} position={[x, at(x, z), z]} rotation={[0, yaw, 0]}>
          <Merged parts={crew[pose]!} mats={crewMats} />
        </group>
      ))}
    </group>
  );
}
