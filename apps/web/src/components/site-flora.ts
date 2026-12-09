/**
 * P2-4: procedural vegetation and rocks for the generic launch sites. Every model is built once per
 * biome palette as one geometry with vertex colours (instances add a small tint), so a biome's
 * whole near field is a handful of instanced draws. Shapes are generic: no plant is drawn as a
 * named species and no layout is of a real place.
 */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type FloraModel =
  | "rockBoulder"
  | "rockSlab"
  | "rockCluster"
  | "shrubRound"
  | "shrubSparse"
  | "grassTuft"
  | "treeAcacia"
  | "treeBroadleaf"
  | "treeConifer"
  | "treePalm";

export const ROCKS: readonly FloraModel[] = ["rockBoulder", "rockSlab", "rockCluster"];
export const PLANTS: readonly FloraModel[] = ["shrubRound", "shrubSparse", "grassTuft", "treeAcacia", "treeBroadleaf", "treeConifer", "treePalm"];

export interface FloraPalette {
  leaf: string;
  leafDark: string;
  dry: string;
  bark: string;
  rock: string;
  rockDark: string;
}

function hash(n: number) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Hash of a position, so coincident vertices of a non-indexed mesh move together (no cracks). */
function posHash(x: number, y: number, z: number, seed: number) {
  return hash(Math.round(x * 1000) * 0.0131 + Math.round(y * 1000) * 0.0173 + Math.round(z * 1000) * 0.0197 + seed * 7.13);
}

/** Pushes each vertex in or out along its direction from the centre (lumpy rocks and foliage). */
function lumpy(g: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const pos = g.attributes.position!;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 1 + (posHash(v.x, v.y, v.z, seed) - 0.5) * 2 * amount;
    pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  return g;
}

/** Converts to the shared layout (non-indexed position, normal, color) with a colour and per-vertex variation. */
function coloured(g: THREE.BufferGeometry, colour: string, vary: number, seed: number, smooth = false): THREE.BufferGeometry {
  let geo = g;
  for (const name of Object.keys(geo.attributes)) if (name !== "position") geo.deleteAttribute(name);
  if (smooth) {
    geo = mergeVertices(geo, 1e-4);
    geo.computeVertexNormals();
    geo = geo.toNonIndexed();
  } else {
    geo = geo.index ? geo.toNonIndexed() : geo;
    geo.computeVertexNormals();
  }
  const base = new THREE.Color(colour);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + (posHash(pos.getX(i), pos.getY(i), pos.getZ(i), seed + 3) - 0.5) * 2 * vary;
    c.copy(base).multiplyScalar(k);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

function place(g: THREE.BufferGeometry, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]): THREE.BufferGeometry {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale));
  return g.applyMatrix4(m);
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return g;
}

/** A twig or trunk between two points. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, colour: string, seed: number): THREE.BufferGeometry {
  const d = b.clone().sub(a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return coloured(g, colour, 0.12, seed);
}

/**
 * Builds one model, about 1 m across for rocks and shrubs and about 3 m tall for trees (instances
 * scale it), in the biome's colours.
 */
export function buildFloraModel(model: FloraModel, pal: FloraPalette, seed = 1): THREE.BufferGeometry {
  switch (model) {
    case "rockBoulder":
      return coloured(place(lumpy(new THREE.IcosahedronGeometry(0.5, 1), 0.2, seed), [0, 0.16, 0], [0, 0, 0], [1, 0.68, 0.9]), pal.rock, 0.16, seed);
    case "rockSlab":
      return coloured(place(lumpy(new THREE.DodecahedronGeometry(0.5, 0), 0.12, seed), [0, 0.08, 0], [0.12, 0.4, 0.08], [1.45, 0.34, 0.95]), pal.rockDark, 0.14, seed);
    case "rockCluster":
      return merge(
        [
          [0, 0.13, 0, 0.42],
          [0.42, 0.08, 0.18, 0.28],
          [-0.3, 0.06, 0.32, 0.22],
          [0.12, 0.05, -0.38, 0.2],
        ].map(([x, y, z, r], i) => coloured(place(lumpy(new THREE.IcosahedronGeometry(r!, 1), 0.22, seed + i), [x!, y!, z!], [0, i, 0], [1, 0.75, 1]), i % 2 ? pal.rockDark : pal.rock, 0.16, seed + i))
      );
    case "shrubRound":
      return merge([
        coloured(place(lumpy(new THREE.IcosahedronGeometry(0.5, 2), 0.24, seed), [0, 0.32, 0], [0, 0, 0], [1, 0.72, 1]), pal.leaf, 0.2, seed, true),
        coloured(place(lumpy(new THREE.IcosahedronGeometry(0.3, 1), 0.2, seed + 1), [0.28, 0.42, 0.12], [0, 0, 0], [1, 0.8, 1]), pal.leafDark, 0.15, seed + 1, true),
      ]);
    case "shrubSparse": {
      const parts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + hash(seed + i);
        const r = 0.18 + 0.22 * hash(seed + i + 10);
        const y = 0.25 + 0.3 * hash(seed + i + 20);
        parts.push(coloured(place(lumpy(new THREE.IcosahedronGeometry(0.17 + 0.08 * hash(seed + i + 30), 1), 0.28, seed + i), [Math.cos(a) * r, y, Math.sin(a) * r]), i % 2 ? pal.dry : pal.leafDark, 0.18, seed + i, true));
        parts.push(limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), 0.03, 0.015, pal.bark, seed + i));
      }
      return merge(parts);
    }
    case "grassTuft": {
      const parts: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const h = 0.45 + 0.35 * hash(seed + i);
        const g = new THREE.ConeGeometry(0.035, h, 4, 1, true).translate(0, h / 2, 0);
        parts.push(coloured(place(g, [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]), i % 3 ? pal.dry : pal.leaf, 0.15, seed + i));
      }
      return merge(parts);
    }
    case "treeAcacia": {
      // An umbrella crown on a leaning, forked trunk (the dry-country silhouette).
      const top = new THREE.Vector3(0.25, 1.9, 0.05);
      const parts = [
        limb(new THREE.Vector3(0, 0, 0), top, 0.1, 0.07, pal.bark, seed),
        limb(top, new THREE.Vector3(-0.55, 2.5, 0.2), 0.06, 0.03, pal.bark, seed + 1),
        limb(top, new THREE.Vector3(0.85, 2.45, -0.2), 0.06, 0.03, pal.bark, seed + 2),
      ];
      for (const [x, z, r] of [
        [-0.5, 0.2, 0.75],
        [0.7, -0.15, 0.8],
        [0.1, 0.1, 0.9],
        [0.2, -0.6, 0.55],
      ] as const) {
        parts.push(coloured(place(lumpy(new THREE.IcosahedronGeometry(r, 2), 0.18, seed + x * 10), [x, 2.6, z], [0, 0, 0], [1, 0.32, 1]), pal.leaf, 0.22, seed + z * 10, true));
      }
      return merge(parts);
    }
    case "treeBroadleaf": {
      const parts = [limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 1.5, 0), 0.12, 0.08, pal.bark, seed)];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.55;
        parts.push(coloured(place(lumpy(new THREE.IcosahedronGeometry(0.6 + 0.15 * hash(seed + i), 2), 0.2, seed + i), [Math.cos(a) * r, 2.15 + 0.35 * hash(seed + i + 5), Math.sin(a) * r], [0, 0, 0], [1, 0.85, 1]), i % 2 ? pal.leafDark : pal.leaf, 0.2, seed + i, true));
      }
      return merge(parts);
    }
    case "treeConifer": {
      const parts = [limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.9, 0), 0.08, 0.06, pal.bark, seed)];
      for (let i = 0; i < 4; i++) {
        const r = 0.75 - i * 0.16;
        const g = lumpy(new THREE.ConeGeometry(r, 1.0, 9, 2), 0.12, seed + i).translate(0, 0.5, 0);
        parts.push(coloured(place(g, [0, 0.7 + i * 0.55, 0], [0, i, 0]), i % 2 ? pal.leafDark : pal.leaf, 0.18, seed + i));
      }
      return merge(parts);
    }
    case "treePalm": {
      // A curving trunk of short segments and drooping fronds.
      const parts: THREE.BufferGeometry[] = [];
      let prev = new THREE.Vector3(0, 0, 0);
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        const next = new THREE.Vector3(0.45 * t * t, 3 * t, 0.1 * t);
        parts.push(limb(prev, next, 0.11 - 0.03 * t, 0.1 - 0.03 * t, pal.bark, seed + i));
        prev = next;
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const frond = new THREE.BoxGeometry(1.5, 0.02, 0.22).translate(0.75, 0, 0);
        parts.push(coloured(place(frond, [prev.x, prev.y, prev.z], [0, a, -0.45 - 0.25 * hash(seed + i)]), i % 2 ? pal.leafDark : pal.leaf, 0.15, seed + i));
      }
      return merge(parts);
    }
  }
}

/** What grows or lies around each biome (counts at Cinematic; Standard draws 40%). */
export const BIOME_FLORA: Record<"proving_ground" | "coastal_range" | "scrubland" | "highland", { palette: FloraPalette; set: Array<{ model: FloraModel; count: number; size: [number, number] }> }> = {
  proving_ground: {
    palette: { leaf: "#6f6d44", leafDark: "#5c5a3a", dry: "#9a8a5e", bark: "#5a4632", rock: "#9c8a6a", rockDark: "#857358" },
    set: [
      { model: "shrubSparse", count: 140, size: [0.8, 1.6] },
      { model: "grassTuft", count: 240, size: [0.6, 1.1] },
      { model: "treeAcacia", count: 22, size: [3.5, 6] },
      { model: "rockBoulder", count: 110, size: [0.3, 1.1] },
      { model: "rockSlab", count: 80, size: [0.4, 1.3] },
      { model: "rockCluster", count: 40, size: [0.6, 1.4] },
    ],
  },
  coastal_range: {
    palette: { leaf: "#55663c", leafDark: "#465533", dry: "#8f8a5c", bark: "#6a553d", rock: "#8a8370", rockDark: "#6e695a" },
    set: [
      { model: "treePalm", count: 34, size: [6, 10] },
      { model: "treeBroadleaf", count: 24, size: [4, 7] },
      { model: "shrubRound", count: 180, size: [0.8, 1.8] },
      { model: "grassTuft", count: 380, size: [0.6, 1.1] },
      { model: "rockBoulder", count: 50, size: [0.3, 1.0] },
      { model: "rockSlab", count: 40, size: [0.4, 1.2] },
      { model: "rockCluster", count: 20, size: [0.6, 1.3] },
    ],
  },
  scrubland: {
    palette: { leaf: "#5a6440", leafDark: "#4a5236", dry: "#7c7650", bark: "#57452f", rock: "#7a735e", rockDark: "#635d4c" },
    set: [
      { model: "shrubRound", count: 260, size: [0.8, 1.9] },
      { model: "shrubSparse", count: 140, size: [0.8, 1.6] },
      { model: "grassTuft", count: 220, size: [0.6, 1.1] },
      { model: "treeAcacia", count: 50, size: [3.5, 6.5] },
      { model: "treeBroadleaf", count: 45, size: [4, 7.5] },
      { model: "rockBoulder", count: 60, size: [0.3, 1.0] },
      { model: "rockSlab", count: 40, size: [0.4, 1.2] },
      { model: "rockCluster", count: 25, size: [0.6, 1.3] },
    ],
  },
  highland: {
    palette: { leaf: "#5d6448", leafDark: "#4c523d", dry: "#8a8466", bark: "#4f4335", rock: "#6a6f74", rockDark: "#54595e" },
    set: [
      { model: "rockBoulder", count: 300, size: [0.4, 2.2] },
      { model: "rockSlab", count: 220, size: [0.5, 2.4] },
      { model: "rockCluster", count: 120, size: [0.8, 2.0] },
      { model: "grassTuft", count: 260, size: [0.5, 0.9] },
      { model: "shrubSparse", count: 60, size: [0.6, 1.2] },
      { model: "treeConifer", count: 12, size: [3, 5] },
    ],
  },
};
