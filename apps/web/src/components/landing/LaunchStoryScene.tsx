"use client";
/* eslint-disable react-hooks/immutability -- three.js objects, uniforms and the camera are updated in useFrame by design (as in LaunchSimulatorScene). */

import { SceneGrade } from "@/components/scene-grade";
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AirframeModel } from "../airframe-model";
import { BatterySite, LandVehicle, type LandVehicleSpec, type PaintLike } from "../launch-platform-models";
import { LaunchSiteLife } from "../launch-crew";
import { ForceRigObject, updateForceRig, useForceRig } from "../flight-forces";
import { resolveAirframe, specFor, type ResolvedAirframe } from "@/domain/airframe-spec";
import { roundDims } from "@/domain/exhibit-airframe";
import { sampleFlight, standardAtmosphere, type FlightSolution } from "@/domain/flight-dynamics";
import { PLATFORM_LAUNCH_HEIGHT_M, type LaunchPlatform } from "@/domain/launch-simulation";
import { smokeRatio, type LaunchSignature } from "@/domain/launch-signature";
import { clampStoryTime, forcesAt, segmentOf, smootherstep, storyTime, type StoryCamera } from "@/domain/launch-story";
import type { MissileTypeView, VariantRecord } from "@/domain/types";

/**
 * P3: the world of the home page's launch story. One persistent dusk range: procedural sky with
 * stars that come out as the camera climbs, terrain with distant hills and scrub, fog that thins
 * with altitude, a wheeled three-round launcher, the battery site and its live crew, and one round
 * that flies the atlas's own calibrated flight model, with its launch signature's flame and smoke
 * and the live forces on it. Camera and simulation clock come only from the scroll conductor.
 * Nothing is downloaded: the first frame needs no assets. Colours are stage artwork, a documented
 * exception in tests/unit/colour-literal-guard.test.ts.
 */

export interface StoryConductor {
  /** Exact chapter value from scroll (0 .. chapters - 1). */
  target: number;
  /** Smoothed value the world renders. */
  smooth: number;
  /** Set by the scene: asks for a frame when drawing on demand (reduced motion). */
  invalidate?: () => void;
}

export interface LaunchStorySceneProps {
  flight: FlightSolution;
  platform: LaunchPlatform;
  missile: MissileTypeView | null;
  variants: VariantRecord[];
  launcher: LandVehicleSpec | null;
  signature: LaunchSignature | null;
  conductor: React.MutableRefObject<StoryConductor>;
  reducedMotion: boolean;
  visible: boolean;
  /** Full scenery (crew, stand, camera, battery); false on small screens. */
  dense: boolean;
}

const SUN_DIR = new THREE.Vector3(0.88, 0.075, -0.46).normalize();
const SITE_PAINT: PaintLike = { body: "#56603f", map: null, frame: "#4b5340", naval: null };
const HORIZON = new THREE.Color("#e0906a");
const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------------------------------------ */
/* Procedural terrain                                                                          */
/* ------------------------------------------------------------------------------------------ */

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number): number {
  let f = 0;
  let amp = 0.5;
  let fr = 1;
  for (let i = 0; i < 5; i++) {
    f += amp * vnoise(x * fr, y * fr);
    fr *= 2.03;
    amp *= 0.5;
  }
  return f;
}
/** Flat around the site, rising into hills in the distance. */
export function storyTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const k = THREE.MathUtils.smoothstep(r, 400, 6000);
  if (k <= 0) return 0;
  return k * (40 + 260 * k) * (fbm(x * 0.00028 + 7.3, z * 0.00028 - 2.1) - 0.38);
}

function makeGround(size: number, segments: number, cx: number, near: boolean): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(size, size, segments, segments);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, 0, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(p.count * 3);
  const dry = new THREE.Color("#7a6c48");
  const scrub = new THREE.Color("#5a5c38");
  const dust = new THREE.Color("#8d7f5c");
  const gravel = new THREE.Color("#5e574b");
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, near ? 0.02 : storyTerrainHeight(x, z) - 0.05);
    const n = fbm(x * (near ? 0.04 : 0.0016), z * (near ? 0.04 : 0.0016));
    const m = fbm(x * 0.0009 + 3.1, z * 0.0009 + 1.7);
    c.copy(dry).lerp(scrub, THREE.MathUtils.smoothstep(m, 0.42, 0.62)).lerp(dust, THREE.MathUtils.smoothstep(n, 0.55, 0.75) * 0.6);
    if (near) {
      // A trampled gravel pad and track around the launcher.
      const r = Math.hypot(x - 4, z);
      c.lerp(gravel, (1 - THREE.MathUtils.smoothstep(r, 14, 30)) * 0.85);
      if (Math.abs(z + 26) < 3.2 && x < 40) c.lerp(gravel, 0.55);
      c.multiplyScalar(0.85 + 0.3 * vnoise(x * 0.9, z * 0.9));
    }
    colours.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return g;
}

function Ground({ dense }: { dense: boolean }) {
  const far = useMemo(() => makeGround(120_000, 240, 20_000, false), []);
  const near = useMemo(() => makeGround(900, dense ? 180 : 110, 0, true), [dense]);
  useEffect(() => () => far.dispose(), [far]);
  useEffect(() => () => near.dispose(), [near]);
  return (
    <>
      <mesh geometry={far} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.97} metalness={0} />
      </mesh>
      <mesh geometry={near} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
      </mesh>
    </>
  );
}

/** Low scrub scattered round the site, clear of the pad, the track and the crew. */
function Scrub({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; placed < count && i < count * 4; i++) {
      const a = hash2(i, 3) * Math.PI * 2;
      const r = 30 + Math.pow(hash2(i, 7), 0.7) * 520;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // Keep clear of the pad, the track, the crew and the opening camera's foreground.
      if (Math.hypot(x - 4, z) < 26 || (Math.abs(z + 26) < 5 && x < 45) || (z < -28 && z > -82 && x > -40 && x < 40) || (x < -8 && z > 8 && x > -140 && z < 150)) continue;
      const s = 0.5 + hash2(i, 11) * 1.4;
      o.position.set(x, s * 0.35, z);
      o.scale.set(s * (1 + hash2(i, 13) * 0.6), s * 0.7, s);
      o.rotation.set(0, hash2(i, 17) * 6.28, 0);
      o.updateMatrix();
      m.setMatrixAt(placed, o.matrix);
      m.setColorAt(placed, new THREE.Color().setHSL(0.17 + hash2(i, 19) * 0.06, 0.32, 0.2 + hash2(i, 23) * 0.08));
      placed++;
    }
    m.count = placed;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow receiveShadow>
      <meshStandardMaterial roughness={0.9} flatShading />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Sky                                                                                          */
/* ------------------------------------------------------------------------------------------ */

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;
const skyFragment = /* glsl */ `
  uniform vec3 uSun;
  uniform float uAlt;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    // The air thins with height: the sky deepens towards black and the horizon band narrows.
    float k = clamp(uAlt / 22000.0, 0.0, 1.0);
    vec3 zenith = mix(vec3(0.085, 0.095, 0.23), vec3(0.012, 0.014, 0.05), k);
    vec3 mid = mix(vec3(0.36, 0.3, 0.55), vec3(0.06, 0.07, 0.19), k);
    vec3 horizon = mix(vec3(1.0, 0.6, 0.38), vec3(0.62, 0.36, 0.32), k);
    vec3 col = mix(horizon, mid, smoothstep(-0.02, mix(0.2, 0.08, k), h));
    col = mix(col, zenith, smoothstep(0.16, 0.8, h));
    if (h < 0.0) col = mix(horizon * 0.55, vec3(0.16, 0.13, 0.12), smoothstep(0.0, -0.25, h));
    float s = max(dot(d, uSun), 0.0);
    col += vec3(1.0, 0.5, 0.22) * pow(s, 48.0) * (0.55 - 0.3 * k) + vec3(1.0, 0.62, 0.3) * pow(s, 6.0) * 0.12 + vec3(1.0, 0.72, 0.42) * smoothstep(0.99965, 0.99985, s) * 3.0;
    // Stars: faint at dusk, brightening as the camera climbs.
    vec3 cell = floor(d * 760.0);
    float star = step(0.9982, hash(cell)) * smoothstep(0.08, 0.55, h) * (0.18 + 0.82 * k);
    col += vec3(star) * (0.6 + 0.4 * hash(cell + 3.1));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function SkyDome() {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uSun: { value: SUN_DIR.clone() }, uAlt: { value: 0 } },
      }),
    []
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
    mat.uniforms.uAlt!.value = Math.max(0, camera.position.y);
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[100_000, 48, 24]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Exhaust and smoke                                                                            */
/* ------------------------------------------------------------------------------------------ */

const plumeVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const plumeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uDiamonds;
  uniform vec3 uHot;
  uniform vec3 uMid;
  uniform vec3 uCool;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    float along = 1.0 - vUv.y;
    float facing = abs(dot(normalize(vN), normalize(vV)));
    float body = pow(facing, 1.4);
    float turb = 0.7 + 0.6 * vnoise(vec2(along * 15.0 - uTime * 26.0, 3.0 * sin(vUv.x * 6.2831853)));
    float fade = pow(max(1.0 - along, 0.0), 1.3);
    float bands = pow(0.5 + 0.5 * cos(along * 6.2831853 * 5.0), 8.0);
    float diamonds = uDiamonds * bands * (1.0 - smoothstep(0.08, 0.55, along));
    float heat = clamp(body * (1.0 - along * 1.3) + diamonds, 0.0, 1.0);
    vec3 col = mix(uCool, uMid, fade);
    col = mix(col, uHot, heat);
    gl_FragColor = vec4(col * body * fade * turb * uIntensity * (1.0 + 2.5 * diamonds), 1.0);
  }
`;
function plumeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: plumeVertex,
    fragmentShader: plumeFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uDiamonds: { value: 0 },
      uHot: { value: new THREE.Color("#fff3d6") },
      uMid: { value: new THREE.Color("#ff9a3c") },
      uCool: { value: new THREE.Color("#e0521a") },
    },
  });
}

const smokeVertex = /* glsl */ `
  attribute float aBirth;
  attribute vec3 aVel;
  attribute float aSize;
  attribute float aLife;
  attribute float aSeed;
  attribute float aK;
  uniform float uTime;
  uniform float uScale;
  uniform vec3 uWind;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    float age = uTime - aBirth;
    bool alive = age >= 0.0 && age < aLife;
    float a = max(age, 0.0);
    vec3 p = position + aVel * (1.0 - exp(-a * 0.45)) / 0.45 + uWind * a + vec3(0.0, 0.35 * a, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float size = aSize * (1.0 + 0.9 * sqrt(a));
    gl_PointSize = alive ? clamp(size * uScale / max(-mv.z, 1.0), 1.0, 900.0) : 0.0;
    gl_Position = projectionMatrix * mv;
    vAlpha = alive ? aK * smoothstep(0.0, 0.35, a) * (1.0 - smoothstep(aLife * 0.5, aLife, a)) : 0.0;
    vSeed = aSeed;
  }
`;
const smokeFragment = /* glsl */ `
  uniform vec3 uLit;
  uniform vec3 uShade;
  uniform float uDensity;
  varying float vAlpha;
  varying float vSeed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float n = vnoise(gl_PointCoord * 4.0 + vSeed * 17.0) * 0.6 + vnoise(gl_PointCoord * 9.0 - vSeed * 5.0) * 0.4;
    float soft = smoothstep(0.5, 0.12, r + (n - 0.5) * 0.18);
    float lit = clamp(0.55 + (0.5 - gl_PointCoord.y) * 0.9 + (n - 0.5) * 0.3, 0.0, 1.0);
    gl_FragColor = vec4(mix(uShade, uLit, lit), soft * vAlpha * uDensity);
  }
`;
function smokeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: smokeVertex,
    fragmentShader: smokeFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: -1 },
      uScale: { value: 600 },
      uWind: { value: new THREE.Vector3(1.4, 0, -2.2) },
      uLit: { value: new THREE.Color("#f2e6da") },
      uShade: { value: new THREE.Color("#6d6a78") },
      uDensity: { value: 1 },
    },
  });
}

function makeGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,240,210,1)");
  grad.addColorStop(0.25, "rgba(255,170,90,0.55)");
  grad.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

interface Prepared {
  launchH: number;
  elevation: number;
  dir0: THREE.Vector3;
  rest: THREE.Vector3;
  ignitionT: number;
  sustainT: number | null;
  burnEnd: number;
  maxThrust: number;
  trail: THREE.BufferGeometry;
  cloud: THREE.BufferGeometry;
}

function prepare(flight: FlightSolution, platform: LaunchPlatform, air: ResolvedAirframe, sig: LaunchSignature | null): Prepared {
  const samples = flight.samples;
  const launchH = PLATFORM_LAUNCH_HEIGHT_M[platform];
  const elevation = ((flight.controls.vertical ? 90 : flight.controls.elevationDeg) * Math.PI) / 180;
  const dir0 = new THREE.Vector3(Math.cos(elevation), Math.sin(elevation), 0);
  const s0 = samples[0]!;
  const rest = new THREE.Vector3(s0.s, s0.h + launchH, 0).addScaledVector(dir0, -air.L * 0.15);
  const ignitionT = flight.events.find((e) => e.key === "ignition")?.t ?? 0;
  const burnEnd = samples.reduce((m, s) => (s.thrust > 0 ? s.t : m), 0);
  const maxThrust = Math.max(1, ...samples.map((s) => s.thrust));
  const sustainT = samples.find((s) => s.phase === "sustain")?.t ?? null;

  // Trail: puffs born along the powered path, densest near the launcher.
  const N = 1500;
  const tp = new Float32Array(N * 3);
  const tb = new Float32Array(N);
  const tv = new Float32Array(N * 3);
  const ts = new Float32Array(N);
  const tl = new Float32Array(N);
  const tsd = new Float32Array(N);
  const tk = new Float32Array(N);
  const span = Math.max(0.2, burnEnd - ignitionT);
  for (let i = 0; i < N; i++) {
    const t = ignitionT + span * Math.pow(i / N, 1.7);
    const s = sampleFlight(flight, t);
    const g = (s.gammaDeg * Math.PI) / 180;
    const back = air.L * 0.55 + air.d * 3;
    tp.set([s.s - Math.cos(g) * back, s.h + launchH - Math.sin(g) * back, (hash2(i, 31) - 0.5) * air.d * 2], i * 3);
    tb[i] = t;
    const a = hash2(i, 41) * Math.PI * 2;
    const out = 0.6 + 2.2 * hash2(i, 43);
    tv.set([-Math.sin(g) * Math.cos(a) * out, Math.cos(g) * Math.cos(a) * out, Math.sin(a) * out], i * 3);
    ts[i] = Math.max(1.4, air.d * 6.5) * (0.8 + 0.5 * hash2(i, 47));
    tl[i] = 50 + 60 * hash2(i, 53);
    tsd[i] = hash2(i, 59);
    const k = s.thrust > 0 ? 0.45 + 0.4 * Math.min(1, s.thrust / maxThrust) : 0;
    tk[i] = k * (sig ? smokeRatio(sig, s.phase, "trailK") : 1);
  }
  const trail = new THREE.BufferGeometry();
  trail.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  trail.setAttribute("aBirth", new THREE.BufferAttribute(tb, 1));
  trail.setAttribute("aVel", new THREE.BufferAttribute(tv, 3));
  trail.setAttribute("aSize", new THREE.BufferAttribute(ts, 1));
  trail.setAttribute("aLife", new THREE.BufferAttribute(tl, 1));
  trail.setAttribute("aSeed", new THREE.BufferAttribute(tsd, 1));
  trail.setAttribute("aK", new THREE.BufferAttribute(tk, 1));
  trail.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

  // Launch cloud: blown back off the rail and along the ground at ignition.
  const M = 460;
  const cp = new Float32Array(M * 3);
  const cb = new Float32Array(M);
  const cv = new Float32Array(M * 3);
  const cs = new Float32Array(M);
  const cl = new Float32Array(M);
  const csd = new Float32Array(M);
  const ck = new Float32Array(M);
  const blastAt = rest.clone().addScaledVector(dir0, -1.2);
  for (let i = 0; i < M; i++) {
    const a = hash2(i, 61) * Math.PI * 2;
    const ground = i % 3 !== 0;
    cp.set([blastAt.x + (hash2(i, 63) - 0.5) * 2, ground ? 0.6 + hash2(i, 65) * 1.5 : blastAt.y, blastAt.z + (hash2(i, 67) - 0.5) * 2], i * 3);
    cb[i] = ignitionT + hash2(i, 69) * 0.9;
    const sp = ground ? 5 + 13 * hash2(i, 71) : 2 + 5 * hash2(i, 73);
    cv.set([Math.cos(a) * sp - (ground ? 6 : 3) * dir0.x, ground ? 0.3 + hash2(i, 75) * 1.2 : 1.5 + hash2(i, 77) * 3, Math.sin(a) * sp], i * 3);
    cs[i] = (ground ? 3.5 : 2.4) * (0.7 + 0.8 * hash2(i, 79));
    cl[i] = 28 + 30 * hash2(i, 81);
    csd[i] = hash2(i, 83);
    ck[i] = (ground ? 0.55 : 0.7) * (sig ? sig.boost.smoke.cloudK : 1);
  }
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  cloud.setAttribute("aBirth", new THREE.BufferAttribute(cb, 1));
  cloud.setAttribute("aVel", new THREE.BufferAttribute(cv, 3));
  cloud.setAttribute("aSize", new THREE.BufferAttribute(cs, 1));
  cloud.setAttribute("aLife", new THREE.BufferAttribute(cl, 1));
  cloud.setAttribute("aSeed", new THREE.BufferAttribute(csd, 1));
  cloud.setAttribute("aK", new THREE.BufferAttribute(ck, 1));
  cloud.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  return { launchH, elevation, dir0, rest, ignitionT, sustainT, burnEnd, maxThrust, trail, cloud };
}

/* ------------------------------------------------------------------------------------------ */
/* The world                                                                                    */
/* ------------------------------------------------------------------------------------------ */

const tmp = {
  pos: new THREE.Vector3(),
  dir: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  camA: new THREE.Vector3(),
  camB: new THREE.Vector3(),
  tgtA: new THREE.Vector3(),
  tgtB: new THREE.Vector3(),
  look: new THREE.Vector3(),
  centre: new THREE.Vector3(),
  nose: new THREE.Vector3(),
  colA: new THREE.Color(),
  colB: new THREE.Color(),
};

function resolveCamera(cam: StoryCamera, missile: THREE.Vector3, portrait: boolean, outPos: THREE.Vector3, outTgt: THREE.Vector3): number {
  const p = portrait && cam.portrait?.position ? cam.portrait.position : cam.position;
  const fov = portrait && cam.portrait?.fov ? cam.portrait.fov : cam.fov;
  if (cam.frame === "follow") {
    outPos.set(missile.x + p[0], missile.y + p[1], missile.z + p[2]);
    outTgt.set(missile.x + cam.target[0], missile.y + cam.target[1], missile.z + cam.target[2]);
  } else {
    outPos.set(p[0], p[1], p[2]);
    outTgt.set(cam.target[0], cam.target[1], cam.target[2]);
  }
  return fov;
}

function World({ flight, platform, missile, variants, launcher, signature, conductor, reducedMotion, dense }: Omit<LaunchStorySceneProps, "visible">) {
  const { invalidate, scene } = useThree();
  const air = useMemo(() => {
    const dims = roundDims(missile, "two_stage_command", variants);
    const spec = specFor(missile?.missile_id ?? "story", "two_stage_command", missile?.airframe ? [missile.airframe] : []);
    return resolveAirframe(spec, dims.lengthM, dims.diameterM);
  }, [missile, variants]);
  const prep = useMemo(() => prepare(flight, platform, air, signature), [flight, platform, air, signature]);
  useEffect(
    () => () => {
      prep.trail.dispose();
      prep.cloud.dispose();
    },
    [prep]
  );

  const flyRef = useRef<THREE.Group>(null);
  const plumeRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const crewSim = useRef({ time: 0 });
  const outer = useMemo(() => plumeMaterial(), []);
  const core = useMemo(() => plumeMaterial(), []);
  const trailMat = useMemo(() => smokeMaterial(), []);
  const cloudMat = useMemo(() => smokeMaterial(), []);
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const rig = useForceRig();
  const colours = useMemo(() => {
    const b = signature?.boost.plume;
    const s = signature?.sustain?.plume ?? b;
    const pair = (x: string | undefined, y: string | undefined, f: string): [THREE.Color, THREE.Color] => [new THREE.Color(x ?? f), new THREE.Color(y ?? x ?? f)];
    return {
      outer: [pair(b?.outer[0], s?.outer[0], "#fff3d6"), pair(b?.outer[1], s?.outer[1], "#ff9a3c"), pair(b?.outer[2], s?.outer[2], "#e0521a")],
      core: [pair(b?.core[0], s?.core[0], "#ffffff"), pair(b?.core[1], s?.core[1], "#fff0c8"), pair(b?.core[2], s?.core[2], "#ffb35c")],
      light: pair(b?.light, s?.light, "#ff9b45"),
    };
  }, [signature]);
  useEffect(
    () => () => {
      outer.dispose();
      core.dispose();
      trailMat.dispose();
      cloudMat.dispose();
      glowTex?.dispose();
    },
    [outer, core, trailMat, cloudMat, glowTex]
  );
  useEffect(() => {
    scene.fog = new THREE.FogExp2(HORIZON.clone().multiplyScalar(0.7), 0.00011);
    return () => {
      scene.fog = null;
    };
  }, [scene]);
  useLayoutEffect(() => {
    const c = conductor.current;
    c.invalidate = invalidate;
    return () => {
      if (c.invalidate === invalidate) c.invalidate = undefined;
    };
  }, [conductor, invalidate]);

  const plumeLen = Math.max(air.L * 0.9, air.d * 8);
  const nozzleR = air.d / 2;
  const railZ = Math.max(0.9, air.maxRadius * 2.6);
  const perp = useMemo(() => new THREE.Vector3(-Math.sin(prep.elevation), Math.cos(prep.elevation), 0), [prep.elevation]);
  const railQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(UP, prep.dir0), [prep.dir0]);
  const pivot = useMemo(() => prep.rest.clone().addScaledVector(prep.dir0, air.L * 0.3).addScaledVector(perp, -(air.d / 2 + 0.45)), [prep, air, perp]);
  const vehicleX = pivot.x + 2.4;

  useFrame((state, delta) => {
    const c = conductor.current;
    // Ease towards the scrolled chapter; a long frame (a throttled or busy page) catches up at once
    // rather than crawling, so the camera never trails the text by more than a few frames.
    const dt = Math.min(delta, 0.25);
    c.smooth = reducedMotion ? c.target : c.smooth + (c.target - c.smooth) * (1 - Math.exp(-4.2 * dt));
    if (Math.abs(c.target - c.smooth) < 1e-4) c.smooth = c.target;
    const t = clampStoryTime(storyTime(c.smooth), flight);
    crewSim.current.time = t;
    const launched = t > prep.ignitionT + 1e-4;
    const s = sampleFlight(flight, t);

    // The round: on its rail until launch, then along the modelled path, nose forward.
    const gamma = launched ? (s.gammaDeg * Math.PI) / 180 : prep.elevation;
    tmp.dir.set(Math.cos(gamma), Math.sin(gamma), 0).normalize();
    tmp.pos.set(s.s, s.h + prep.launchH, 0);
    const fly = flyRef.current;
    if (fly) {
      if (launched) fly.position.copy(tmp.pos).addScaledVector(tmp.dir, -air.L * 0.15);
      else fly.position.copy(prep.rest);
      fly.quaternion.copy(tmp.q.setFromUnitVectors(UP, tmp.dir));
    }

    // Flame: grows with thrust and with thinning air; blends into the sustain look; flares at light-off.
    const powered = launched && s.thrust > 0;
    const thrustK = powered ? Math.min(1, s.thrust / prep.maxThrust) : 0;
    const clock = state.clock.elapsedTime;
    const fk = signature?.flicker;
    const flicker = reducedMotion ? 1 : fk ? 1 - fk.depth + fk.depth * 1.2 * Math.sin(clock * fk.fastHz) * Math.sin(clock * fk.slowHz) : 0.92 + 0.1 * Math.sin(clock * 53) * Math.sin(clock * 17.3);
    const mix = prep.sustainT !== null && signature?.sustain ? THREE.MathUtils.smoothstep(t, prep.sustainT, prep.sustainT + 0.3) : 0;
    const b = signature?.boost.plume;
    const sl = signature?.sustain?.plume ?? b;
    const lk = (key: "lengthK" | "widthK" | "intensityK" | "diamondsK") => (b && sl ? b[key] + (sl[key] - b[key]) * mix : 1);
    const ign = launched ? Math.exp(-(t - prep.ignitionT) / 0.28) : 0;
    const light = prep.sustainT !== null && signature && signature.transitionFlashS > 0 && t >= prep.sustainT ? Math.exp(-(t - prep.sustainT) / signature.transitionFlashS) : 0;
    const flare = ign + light;
    if (plumeRef.current && flameRef.current && coreRef.current) {
      plumeRef.current.visible = powered;
      const p = standardAtmosphere(s.h).pressurePa;
      const expand = 1 + 2.4 * Math.pow(1 - Math.min(1, p / 101325), 1.5);
      const lenK = (0.7 + 1.5 * thrustK) * flicker * lk("lengthK") * (1 + 0.35 * flare);
      const w = lk("widthK");
      flameRef.current.scale.set(expand * w, lenK * (1 + 0.6 * (expand - 1)), expand * w);
      coreRef.current.scale.set(w, lenK, w);
      const glow = lk("intensityK") * (1 + 2.2 * flare);
      const keys = ["uHot", "uMid", "uCool"] as const;
      for (let i = 0; i < 3; i++) {
        (outer.uniforms[keys[i]!]!.value as THREE.Color).lerpColors(colours.outer[i]![0], colours.outer[i]![1], mix);
        (core.uniforms[keys[i]!]!.value as THREE.Color).lerpColors(colours.core[i]![0], colours.core[i]![1], mix);
      }
      outer.uniforms.uTime!.value = clock;
      core.uniforms.uTime!.value = clock;
      outer.uniforms.uIntensity!.value = (1.2 + 1.8 * thrustK) * flicker * glow;
      core.uniforms.uIntensity!.value = (3 + 4.2 * thrustK) * flicker * glow;
      core.uniforms.uDiamonds!.value = Math.min(1.6, THREE.MathUtils.smoothstep(p, 20_000, 60_000) * lk("diamondsK"));
      if (glowRef.current) {
        glowRef.current.visible = powered;
        const g = (air.d * 9 + air.d * 22 * thrustK) * (1 + 1.5 * flare) * lk("widthK");
        glowRef.current.scale.set(g, g, 1);
        (glowRef.current.material as THREE.SpriteMaterial).color.lerpColors(colours.light[0], colours.light[1], mix);
      }
    }
    if (lightRef.current && fly) {
      lightRef.current.visible = powered;
      lightRef.current.intensity = powered ? (5200 * thrustK + 26000 * ign) * flicker * lk("intensityK") : 0;
      lightRef.current.color.lerpColors(colours.light[0], colours.light[1], mix);
      lightRef.current.position.copy(fly.position).addScaledVector(tmp.dir, -air.L * 0.3);
    }

    // Smoke follows simulation time, so scrubbing back un-makes it.
    const scale = state.gl.domElement.height / (2 * Math.tan(((state.camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    for (const m of [trailMat, cloudMat]) {
      m.uniforms.uTime!.value = launched ? t : -1;
      m.uniforms.uScale!.value = scale;
    }
    trailMat.uniforms.uDensity!.value = (signature?.boost.smoke.trailK ?? 1) * 0.85;

    // Forces, shown from ignition through the climb.
    if (fly) {
      tmp.centre.copy(tmp.pos);
      tmp.nose.copy(fly.position).addScaledVector(tmp.dir, air.L);
      const vis = launched ? THREE.MathUtils.smoothstep(c.smooth, 1.55, 1.95) * (1 - THREE.MathUtils.smoothstep(c.smooth, 4.35, 4.75)) : 0;
      updateForceRig(rig, { centre: tmp.centre, body: tmp.dir, velocity: tmp.dir, nose: tmp.nose, forces: forcesAt(s, air.d), baseLength: air.L * 0.6, width: Math.max(0.07, air.d * 0.32), visibility: vis });
    }

    // Camera: the two adjacent chapters' compositions, resolved against the round, eased between.
    const cam = state.camera as THREE.PerspectiveCamera;
    const portrait = state.size.width / Math.max(1, state.size.height) < 0.8;
    const { a, b: nb, t: segT } = segmentOf(c.smooth);
    const fa = resolveCamera(a.camera, tmp.pos, portrait, tmp.camA, tmp.tgtA);
    const fb = resolveCamera(nb.camera, tmp.pos, portrait, tmp.camB, tmp.tgtB);
    const e = smootherstep(segT);
    cam.position.lerpVectors(tmp.camA, tmp.camB, e);
    tmp.look.lerpVectors(tmp.tgtA, tmp.tgtB, e);
    // Never below the ground.
    cam.position.y = Math.max(cam.position.y, storyTerrainHeight(cam.position.x, cam.position.z) + 1.2);
    cam.lookAt(tmp.look);
    const fov = fa + (fb - fa) * e;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // Fog thins as the camera climbs, so the range stays visible from altitude.
    if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.00011 * Math.exp(-Math.max(0, cam.position.y) / 3500);
  });

  const sideRounds = [-railZ, railZ];
  return (
    <>
      <SkyDome />
      <hemisphereLight args={["#8d86c8", "#4a3a2e", 1.25]} />
      {/* A soft, cool fill from the viewer's side keeps the launcher readable against the sunset. */}
      <directionalLight position={[-120, 60, 140]} color="#a9b4ff" intensity={0.55} />
      <directionalLight
        position={[SUN_DIR.x * 300, SUN_DIR.y * 300 + 60, SUN_DIR.z * 300]}
        color="#ffb27a"
        intensity={2.4}
        castShadow
        shadow-mapSize-width={dense ? 2048 : 1024}
        shadow-mapSize-height={dense ? 2048 : 1024}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={10}
        shadow-camera-far={700}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
      <Ground dense={dense} />
      <Scrub count={dense ? 420 : 160} />

      {/* The launcher: a three-axle wheeled vehicle with three rounds on inclined rails. */}
      <group position={[vehicleX, 0, 0]}>
        <LandVehicle spec={launcher ?? { chassis: "wheeled", axles: 3 }} length={10} paint={SITE_PAINT} mode="inclined" />
      </group>
      <mesh position={[pivot.x, 2.05, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.25, 0.45, 28]} />
        <meshStandardMaterial color="#4b5340" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh position={[pivot.x, (pivot.y + 2.2) / 2, 0]} castShadow>
        <boxGeometry args={[0.6, Math.max(0.4, pivot.y - 2.2), railZ * 2.4]} />
        <meshStandardMaterial color="#4b5340" roughness={0.7} metalness={0.3} />
      </mesh>
      {[-railZ, 0, railZ].map((z) => (
        <mesh
          key={z}
          position={prep.rest.clone().addScaledVector(prep.dir0, air.L * 0.5).addScaledVector(perp, -(air.d / 2 + 0.1)).setZ(z).toArray() as [number, number, number]}
          quaternion={railQuat}
          castShadow
        >
          <boxGeometry args={[0.16, air.L * 1.05, 0.2]} />
          <meshStandardMaterial color="#3f4535" roughness={0.6} metalness={0.45} />
        </mesh>
      ))}
      {sideRounds.map((z) => (
        <group key={z} position={[prep.rest.x, prep.rest.y, z]} quaternion={railQuat}>
          <AirframeModel a={air} finish="flight" segments={28} />
        </group>
      ))}

      {/* The round that flies, with its flame, glow and the light it throws. */}
      <group ref={flyRef}>
        <AirframeModel a={air} finish="flight" segments={32} />
        <group ref={plumeRef} visible={false} position={[0, -air.nozzle.len, 0]}>
          <group ref={flameRef}>
            <mesh position={[0, -plumeLen / 2, 0]} material={outer}>
              <cylinderGeometry args={[nozzleR, nozzleR * 2.5, plumeLen, 28, 1, true]} />
            </mesh>
          </group>
          <group ref={coreRef}>
            <mesh position={[0, -plumeLen * 0.25, 0]} material={core}>
              <cylinderGeometry args={[nozzleR * 0.82, nozzleR * 0.3, plumeLen * 0.5, 20, 1, true]} />
            </mesh>
          </group>
          <sprite ref={glowRef} position={[0, -nozzleR * 2, 0]}>
            <spriteMaterial map={glowTex ?? undefined} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
          </sprite>
        </group>
      </group>
      <pointLight ref={lightRef} distance={900} decay={2} visible={false} />
      <points geometry={prep.cloud} material={cloudMat} frustumCulled={false} renderOrder={3} />
      <points geometry={prep.trail} material={trailMat} frustumCulled={false} renderOrder={4} />
      <ForceRigObject rig={rig} />

      {/* The battery and the people around the launch. */}
      <BatterySite paint={SITE_PAINT} at={storyTerrainHeight} crew={false} />
      <LaunchSiteLife at={storyTerrainHeight} sim={crewSim} missile={flyRef} ignitionT={prep.ignitionT} reducedMotion={reducedMotion} dense={dense} />
    </>
  );
}

export default function LaunchStoryScene(props: LaunchStorySceneProps) {
  const { visible, reducedMotion } = props;
  const [gradeOn] = React.useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 40rem)").matches);
  return (
    <Canvas
      shadows
      dpr={[1, props.dense ? 1.5 : 1.25]}
      frameloop={!visible ? "never" : reducedMotion ? "demand" : "always"}
      camera={{ position: [-46, 11, 42], fov: 38, near: 0.5, far: 220_000 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
    >
      <World {...props} />
      {/* P4: lens grade (plume bloom, filmic roll-off, vignette, grain) from tablet width up. */}
      {gradeOn && <SceneGrade level={props.dense ? "full" : "light"} />}
    </Canvas>
  );
}
