"use client";
/*
 * react-hooks/immutability is disabled for this file only: React Three Fiber renders by mutating
 * three.js objects (uniforms, transforms, camera) and a shared simulation ref inside useFrame,
 * the documented R3F pattern for per-frame work without React re-renders
 * (https://r3f.docs.pmnd.rs/advanced/pitfalls). No React state or props are mutated outside it.
 */
/* eslint-disable react-hooks/immutability */

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Line, OrbitControls, PerformanceMonitor, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { Sky as SkyObject } from "three/examples/jsm/objects/Sky.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { makeSortScratch, sortPuffsBackToFront } from "@/domain/smoke-sort";
import { brightestDirection, groundUrls, isPhotoBiome, PHOTO_GROUND, photoLoadLadder, photoResolutionFor, skyLuminance, skyUrl, type PhotoResolution } from "@/domain/photo-environment";
import { sampleFlight, standardAtmosphere, type FlightSolution } from "@/domain/flight-dynamics";
import { smokeRatio, type LaunchSignature } from "@/domain/launch-signature";
import { PLATFORM_LAUNCH_HEIGHT_M, WIND_SPEED_MS, type LaunchPlatform } from "@/domain/launch-simulation";
import type { ListenerState } from "@/domain/launch-acoustics";
import { resolveAirframe, specFor, type AirframeSpec, type ResolvedAirframe } from "@/domain/airframe-spec";
import type { SilhouetteType } from "@/domain/types";
import { AirframeModel } from "./airframe-model";
import { LaunchSiteLife } from "./launch-crew";
import { ForceRigObject, updateForceRig, useForceRig } from "./flight-forces";
import { forcesAt } from "@/domain/launch-story";
import { BIOME_FLORA, buildFloraModel } from "./site-flora";
import { BatterySite, getDetailNormal, hullForm, LandVehicle, OperatorModel, ShipModel, TARGET_PIECES, TargetModel, TestRigModel } from "./launch-platform-models";
import { debrisPieces, debrisPosition, flashIntensity, targetPosition, type InterceptPlan } from "@/domain/intercept-demo";
import { LAUNCHER_COLOUR_HEX, type ServiceFinishRecord } from "@/domain/service-finish";
import type { LauncherRecord } from "@/domain/launcher-spec";
import { shipArchetypeFor, type PlatformRecord, type ShipArchetype } from "@/domain/platform-archetype";
import { playbackRate } from "@/domain/launch-playback";
import { launchChoreography, prelaunchProgress, type LaunchChoreography } from "@/domain/launch-choreography";
import { groundCloudApplies, PAD_FLAT_R, PATCH_HALF, terrainHeight } from "@/domain/launch-scenery";
import { clampToLensRange, CLOSE_F_NUMBER, focalLengthMm, fovForFocalLength, labelRect, MAX_COC_FRACTION, placeLabel, rectsOverlap, SENSOR_HEIGHT_MM, shakeAmplitudeRad, shakeAngles, SHUTTER_S, soundArrivalTime, type Rect, type ShakeSource } from "@/domain/cinematography";

/**
 * Real-time 3D launch scene in true metres (illustrative). A logarithmic depth buffer lets one
 * view hold a 2 m missile and a 400 km trajectory. Everything that moves is a pure function of
 * simulation time, so pausing, scrubbing and replaying are exact. Colours are scene materials for
 * stage artwork, a documented exception in tests/unit/colour-literal-guard.test.ts.
 */

/** P2-20: flights shorter than this stay on the chase camera until the closing side view. */
export const SHORT_FLIGHT_S = 30;
export type CameraMode = "director" | "launcher" | "tracking" | "chase" | "onboard" | "side" | "free";
export type TimeOfDay = "dawn" | "day" | "dusk" | "night";
export type WindSetting = "calm" | "light" | "strong";
export type LaunchEnvironment =
  | "proving_ground"
  | "coastal_range"
  | "scrubland"
  | "highland"
  | "naval_deck"
  | "exhibition_apron";
/** Cinematic adds bloom on the exhaust and a higher render resolution; Standard is lighter. */
export type { GraphicsQuality } from "@/domain/quality-tier";
import { TIERS, type GraphicsQuality } from "@/domain/quality-tier";

export interface SimState {
  /** Simulation time in seconds since the launch command. */
  time: number;
  playing: boolean;
  speed: number;
  /**
   * Realism v2: when true (the reader has not picked a speed), the first seconds after ignition
   * play in real time and then ease up to `speed`, so the launch itself is never skipped.
   */
  rampLaunch?: boolean;
  /** P2-2: seconds of pre-launch motion played so far (hatch, training, canister raising). */
  pre?: number;
}

export interface HudRefs {
  time: React.RefObject<HTMLSpanElement | null>;
  phase: React.RefObject<HTMLSpanElement | null>;
  altitude: React.RefObject<HTMLSpanElement | null>;
  downrange: React.RefObject<HTMLSpanElement | null>;
  speed: React.RefObject<HTMLSpanElement | null>;
  q: React.RefObject<HTMLSpanElement | null>;
  /** P2-6: the lens in use, 35 mm equivalent. */
  lens?: React.RefObject<HTMLSpanElement | null>;
}

/**
 * P2-6: a test hook. When a page sets `window.__simAudit` before the stage opens, the scene counts
 * every frame in which a shown label overlaps the missile or its plume, and records when each
 * shake begins against when its sound reaches the camera.
 */
export interface SimAudit {
  frames: number;
  labelFrames: number;
  overlapFrames: number;
  overlaps: Array<{ t: number; label: string }>;
  shakes: Array<{ kind: string; t: number; arrival: number; emission: number; distM: number; step: number }>;
  lensMm: number[];
  /** Frames with missile motion blur, and the longest streak, px. */
  blurFrames?: number;
  blurMaxPx?: number;
  /** P2-20: each change of the director's shot, with the sim time it began. */
  shots?: Array<{ t: number; mode: string }>;
  /** P3: the launch signature in use and how far its flame has moved into the sustain look (0..1). */
  signature?: string;
  sustainMix?: number;
}
function simAudit(): SimAudit | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { __simAudit?: SimAudit }).__simAudit ?? null;
}

export interface SceneProps {
  flight: FlightSolution;
  platform: LaunchPlatform;
  sim: React.MutableRefObject<SimState>;
  hud: HudRefs;
  cameraMode: CameraMode;
  showTrace: boolean;
  showSmoke: boolean;
  showLabels: boolean;
  timeOfDay: TimeOfDay;
  wind: WindSetting;
  environment?: LaunchEnvironment;
  reducedMotion: boolean;
  resetSignal: number;
  documentedLabels: { altitude: string | null; range: string | null };
  /** `preLaunch` is true while the pre-launch motion plays and the flight clock waits at 0 (P2-2). */
  onTick: (time: number, finished: boolean, preLaunch?: boolean) => void;
  onFail: () => void;
  /** Receives the camera position each frame: the sound model's listener. */
  listener?: React.MutableRefObject<ListenerState | null>;
  quality: GraphicsQuality;
  /** Called when the frame rate stays low, so the shell can step down to Standard graphics. */
  onPerformanceDrop?: () => void;
  /**
   * P2-4: called once when the browser draws 3D without graphics acceleration (a software
   * renderer). The stage then lowers its resolution and leaves out the heaviest scenery.
   */
  onSoftwareRenderer?: () => void;
  /** Set by the canvas wrapper, not by callers. */
  softwareRenderer?: boolean;
  /** Slice F11: the round's researched exterior; without one a class-typical airframe flies. */
  airframe?: AirframeSpec | null;
  /** Slice S1: a service finish read from a cited photograph; null keeps the neutral museum finish. */
  finish?: ServiceFinishRecord | null;
  /** Realism slice S3: the photographed chassis of the system's land launcher; null draws the generic truck. */
  launcher?: LauncherRecord | null;
  /** P2-3: the generic ship, operator or rig archetype where no land-launcher record exists. */
  platformRecord?: PlatformRecord | null;
  /** P2-10: an illustrative intercept (scripted target and burst); null flies the plain fly-out. */
  intercept?: InterceptPlan | null;
  /** P3: the round's launch signature (motor family from its records); null keeps the class flame. */
  signature?: LaunchSignature | null;
  /** P3: draw the live forces on the round (thrust, drag, weight) and its shock cone above Mach 1. */
  showForces?: boolean;
}

const PHASE_LABEL: Record<string, string> = {
  pad: "On launcher",
  eject: "Ejection",
  boost: "Boost",
  sustain: "Sustain",
  coast: "Coast",
  glide: "Programmed glide",
};

const LAUNCH_HEIGHT = PLATFORM_LAUNCH_HEIGHT_M;
const WIND_MS: Record<WindSetting, number> = WIND_SPEED_MS;

/**
 * Sky and light per time of day. `key` (night only) places the scene's main light apart from the
 * sun: with the sun below the horizon the light only grazed the ground and the launcher vanished.
 * The night key is a representative moonlight, not an ephemeris position.
 */
const SKY: Record<TimeOfDay, { elevation: number; azimuth: number; turbidity: number; rayleigh: number; sun: string; sunI: number; hemiSky: string; hemiI: number; fog: string; smoke: string; exposure: number; key?: { elevation: number; azimuth: number } }> = {
  dawn: { elevation: 6, azimuth: 120, turbidity: 8, rayleigh: 2.4, sun: "#ffc28a", sunI: 1.4, hemiSky: "#ffd9b8", hemiI: 0.9, fog: "#d8b9a2", smoke: "#e9ddd2", exposure: 0.85 },
  day: { elevation: 48, azimuth: 160, turbidity: 5, rayleigh: 1.1, sun: "#fff4e2", sunI: 1.6, hemiSky: "#dfeaf3", hemiI: 0.5, fog: "#c3d3df", smoke: "#eef0f1", exposure: 0.95 },
  dusk: { elevation: 2.5, azimuth: 250, turbidity: 10, rayleigh: 3.2, sun: "#ff9b5c", sunI: 1.1, hemiSky: "#ffcaa6", hemiI: 0.9, fog: "#b98d77", smoke: "#d8c3b6", exposure: 0.8 },
  night: { elevation: -12, azimuth: 250, turbidity: 2, rayleigh: 0.4, sun: "#9db4d6", sunI: 3.0, hemiSky: "#5a6f96", hemiI: 2.9, fog: "#0d1524", smoke: "#6f7887", exposure: 0.8, key: { elevation: 32, azimuth: 70 } },
};

function dirFrom(elevationDeg: number, azimuthDeg: number) {
  const el = (elevationDeg * Math.PI) / 180;
  const az = (azimuthDeg * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
}

function sunDirection(t: TimeOfDay) {
  const s = SKY[t];
  return dirFrom(s.elevation, s.azimuth);
}

/** Direction of the scene's main light: the sun, or the night key light when the sun is down. */
function keyDirection(t: TimeOfDay) {
  const s = SKY[t];
  return s.key ? dirFrom(s.key.elevation, s.key.azimuth) : dirFrom(s.elevation, s.azimuth);
}

/** P2-2: pivot of a ship's trainable launcher (deck mount top). */
const TRAIN_PIVOT = new THREE.Vector3(0, 9.3, 0);
/** Stowed pose of a trainable ship launcher: trained 100 degrees off the bearing, arm vertical for loading. */
const STOWED_TRAIN_RAD = (100 * Math.PI) / 180;
const tmpTrain = { q: new THREE.Quaternion(), base: new THREE.Quaternion(), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1), qy: new THREE.Quaternion(), qz: new THREE.Quaternion() };

/**
 * Rotation that takes the launcher (and the round on it) from its firing pose back towards the
 * stowed pose: at k = 0 fully stowed, at k = 1 identity (firing pose).
 */
function trainRotation(k: number, elevationRad: number, out: THREE.Quaternion): THREE.Quaternion {
  const yaw = (1 - k) * STOWED_TRAIN_RAD;
  const dEl = (1 - k) * (Math.PI / 2 - elevationRad);
  tmpTrain.qy.setFromAxisAngle(tmpTrain.y, yaw);
  tmpTrain.qz.setFromAxisAngle(tmpTrain.z, dEl);
  return out.copy(tmpTrain.qy).multiply(tmpTrain.qz);
}

/** Deterministic pseudo-random in [0, 1). */
function hash(n: number) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* -------------------------------------------------------------------------------------------- */
/* Launch platforms in metres (procedural, illustrative)                                         */
/* -------------------------------------------------------------------------------------------- */

const OLIVE = "#5a6145";
const DARK = "#23261f";

/** Slice S1: how a platform is painted. `map` carries a disruptive pattern; `color` a solid finish. */
interface PlatformPaint {
  body: string;
  map: THREE.Texture | null;
  frame: string;
  naval: string | null;
}

const NEUTRAL_PAINT: PlatformPaint = { body: OLIVE, map: null, frame: OLIVE, naval: null };

/**
 * A disruptive pattern from the finish's colours: the first colour is the ground, the others are
 * blotches. Deterministic (seeded by the finish id) so every visit draws the same vehicle; the
 * blotch shapes are representative, the colours come from the photograph.
 */
function makeDisruptiveTexture(colours: string[], seedKey: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d")!;
  g.fillStyle = colours[0] ?? OLIVE;
  g.fillRect(0, 0, size, size);
  let seed = 0;
  for (let i = 0; i < seedKey.length; i++) seed = (seed * 31 + seedKey.charCodeAt(i)) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let k = 0; k < 34; k++) {
    g.fillStyle = colours[1 + (k % (colours.length - 1))] ?? colours[0] ?? OLIVE;
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = 14 + rnd() * 30;
    g.beginPath();
    for (let a = 0; a < 9; a++) {
      const ang = (a / 9) * Math.PI * 2;
      const rr = r * (0.55 + rnd() * 0.7);
      const x = cx + Math.cos(ang) * rr * 1.5;
      const y = cy + Math.sin(ang) * rr;
      if (a === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function usePlatformPaint(finish: ServiceFinishRecord | null | undefined): PlatformPaint {
  const map = useMemo(() => {
    if (!finish || finish.launcher.pattern !== "disruptive") return null;
    return makeDisruptiveTexture(finish.launcher.colours.map((c) => LAUNCHER_COLOUR_HEX[c]), finish.finish_id);
  }, [finish]);
  useEffect(() => () => map?.dispose(), [map]);
  if (!finish) return NEUTRAL_PAINT;
  const base = LAUNCHER_COLOUR_HEX[finish.launcher.colours[0] ?? "olive_drab"];
  const frame = finish.launcher.frame ? LAUNCHER_COLOUR_HEX[finish.launcher.frame] : base;
  const naval = finish.launcher.colours.includes("naval_grey") ? LAUNCHER_COLOUR_HEX.naval_grey : null;
  return { body: map ? "#ffffff" : base, map, frame, naval };
}

/**
 * Slice F12: an inclined launcher carrying `rounds` rails or canisters, laid out across the
 * launcher with the firing position on the flight line (z = 0). Rails carry static copies of the
 * round; canisters hide theirs. Coordinates are in the rotated launcher frame (x along the rail).
 */
function InclinedLauncher({ air, elevationRad, rise, rounds, color, railScale = 1 }: { air: ResolvedAirframe; elevationRad: number; rise: number; rounds: number; color: string; railScale?: number }) {
  const extent = Math.max(air.maxRadius, ...air.surfaces.map((s) => s.r + s.span));
  const canister = air.spec.launch.method === "canister" || air.spec.launch.method === "tube";
  const container = air.spec.launch.container ?? { length: 1.08, diameter: 1.9 };
  const canR = Math.max((air.d * container.diameter) / 2, air.maxRadius * 1.15);
  const pitch = Math.max(canister ? canR * 2.3 : extent * 2.4, 0.6);
  const fire = Math.floor(rounds / 2);
  const railLen = Math.max(2, air.L * 0.95 + 0.5) * railScale;
  // Where the firing round's tail sits before launch, in this frame (launch point less 15% of its length).
  const tailX = rise * Math.sin(elevationRad) - air.L * 0.15;
  const axisY = rise * Math.cos(elevationRad);
  return (
    <>
      {Array.from({ length: rounds }).map((_, i) => {
        const z = (i - fire) * pitch;
        return (
          <group key={i} position={[0, 0, z]}>
            {canister ? (
              <mesh position={[tailX - air.nozzle.len + (air.L * container.length) / 2, axisY, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
                <cylinderGeometry args={[canR, canR, air.L * container.length, 24]} />
                <meshStandardMaterial color={color} roughness={0.72} metalness={0.28} />
              </mesh>
            ) : (
              <>
                <mesh position={[railLen / 2 - 0.25, axisY - air.maxRadius - 0.1, 0]} castShadow>
                  <boxGeometry args={[railLen, 0.16, 0.22]} />
                  <meshStandardMaterial color={color} roughness={0.6} metalness={0.45} />
                </mesh>
                {i !== fire && (
                  <group position={[tailX, axisY, 0]} rotation={[0, 0, -Math.PI / 2]}>
                    <AirframeModel a={air} segments={20} />
                  </group>
                )}
              </>
            )}
          </group>
        );
      })}
    </>
  );
}

/**
 * Slice F11: rails, canisters and tubes are sized to the round (its length, diameter and
 * container from the airframe spec) instead of one fixed size for every missile.
 */
/** P2-2: groups the scene animates around a launch (pre-launch motion and recoil). */
interface PlatformAnimRefs {
  rail: React.RefObject<THREE.Group | null>;
  pack: React.RefObject<THREE.Group | null>;
  hatch: React.RefObject<THREE.Group | null>;
  arm: React.RefObject<THREE.Group | null>;
}

/** P2-3: unit cylinders based at the origin for the erector rams (scaled to length each frame). */
const RAM_BARREL = new THREE.CylinderGeometry(0.13, 0.13, 1, 12).translate(0, 0.5, 0);
const RAM_ROD = new THREE.CylinderGeometry(0.075, 0.075, 1, 10).translate(0, 0.5, 0);
const RAM_UP = new THREE.Vector3(0, 1, 0);
const ramTmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3() };

/**
 * P2-3: a hydraulic erector ram from the chassis to the underside of the canister pack. It reads
 * the pack's angle each frame, so it extends as the pack rises. Positions are in the vehicle frame.
 */
function ErectorRam({ pack, pivot, along, offset, z, colour }: { pack: React.RefObject<THREE.Group | null> | undefined; pivot: [number, number]; along: number; offset: number; z: number; colour: string }) {
  const barrel = useRef<THREE.Mesh>(null);
  const rod = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const phi = pack?.current?.rotation.z ?? 0;
    const { a, b, d } = ramTmp;
    a.set(pivot[0] + 1.6, 1.8, z);
    b.set(pivot[0] + offset * Math.cos(phi) - along * Math.sin(phi), pivot[1] + offset * Math.sin(phi) + along * Math.cos(phi), z);
    d.copy(b).sub(a);
    const len = d.length();
    d.divideScalar(len || 1);
    if (barrel.current) {
      barrel.current.position.copy(a);
      barrel.current.quaternion.setFromUnitVectors(RAM_UP, d);
      barrel.current.scale.set(1, len * 0.6, 1);
    }
    if (rod.current) {
      rod.current.position.copy(b);
      rod.current.quaternion.setFromUnitVectors(RAM_UP, d.negate());
      rod.current.scale.set(1, len * 0.6, 1);
    }
  });
  return (
    <>
      <mesh ref={barrel} geometry={RAM_BARREL} castShadow>
        <meshStandardMaterial color={colour} roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh ref={rod} geometry={RAM_ROD} castShadow>
        <meshStandardMaterial color="#9aa0a2" roughness={0.3} metalness={0.85} />
      </mesh>
    </>
  );
}

function Platform({ platform, elevationRad, air, paint = NEUTRAL_PAINT, launcher = null, anim, ship = "warship_unspecified" }: { platform: LaunchPlatform; elevationRad: number; air: ResolvedAirframe; paint?: PlatformPaint; launcher?: LauncherRecord | null; anim?: PlatformAnimRefs; ship?: ShipArchetype }) {
  const container = air.spec.launch.container ?? { length: 1.08, diameter: 1.9 };
  const canLen = air.L * container.length;
  const canR = Math.max((air.d * container.diameter) / 2, air.maxRadius * 1.15);
  // Vertical canisters hold the round with its tail at the launch point less 15% of its length.
  const canBase = LAUNCH_HEIGHT.vertical_land - air.L * 0.15 - air.nozzle.len - 0.1;
  // Rounds per launcher where a source documents it; otherwise one pair (two rails or canisters).
  const rounds = air.spec.launch.rounds ?? 2;
  switch (platform) {
    case "inclined_land":
      return (
        <group position={[2.5, 0, 0]}>
          <LandVehicle spec={launcher} paint={paint} mode="inclined" />
          <mesh position={[-2.5, 1.9, 0]} castShadow>
            <cylinderGeometry args={[1.1, 1.25, 0.5, 24]} />
            <meshStandardMaterial color={paint.frame} roughness={0.7} metalness={0.3} />
          </mesh>
          <group ref={anim?.rail} position={[-2.5, 2.2, 0]} rotation={[0, 0, elevationRad]}>
            <InclinedLauncher air={air} elevationRad={elevationRad} rise={LAUNCH_HEIGHT.inclined_land - 2.2} rounds={rounds} color={paint !== NEUTRAL_PAINT ? paint.frame : air.spec.launch.method === "canister" ? OLIVE : "#3e4433"} />
          </group>
        </group>
      );
    case "vertical_land":
      return (
        <group position={[4, 0, 0]}>
          <LandVehicle spec={launcher} length={12} paint={paint} mode="vertical" />
          {/* Raised transport-launch canisters at the rear, two abreast; the round fires from the one on
              the flight line (x = -4 here, z = 0), whose cover pops at launch. */}
          {/* P2-2: the canister pack pivots at its base; lowered for travel, raised to fire. */}
          <group ref={anim?.pack} position={[-4, canBase, 0]}>
          {Array.from({ length: rounds }).map((_, k) => {
            const pitch = canR * 2.25;
            return (
              <group key={k} position={[Math.floor(k / 2) * pitch, 0, (k % 2) * pitch]}>
                <mesh position={[0, canLen / 2, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[canR, canR, canLen, 28]} />
                  <meshStandardMaterial color={paint.frame} roughness={0.75} metalness={0.25} />
                </mesh>
                {/* P2-3: stiffening bands along the canister. */}
                {[0.1, 0.36, 0.64, 0.9].map((f) => (
                  <mesh key={f} position={[0, canLen * f, 0]} castShadow>
                    <cylinderGeometry args={[canR * 1.05, canR * 1.05, 0.09, 28]} />
                    <meshStandardMaterial color={DARK} roughness={0.8} metalness={0.3} />
                  </mesh>
                ))}
                {k !== 0 && (
                  <mesh position={[0, canLen + 0.03, 0]}>
                    <cylinderGeometry args={[canR * 1.02, canR * 1.02, 0.06, 28]} />
                    <meshStandardMaterial color="#2c3024" roughness={0.85} />
                  </mesh>
                )}
              </group>
            );
          })}
          {/* P2-3: erector beams on the pack's underside (its +x side, which faces down when lowered). */}
          {[-0.45, 0.45].map((dz) => (
            <mesh key={dz} position={[canR + 0.14, canLen * 0.45, (rounds > 1 ? canR * 1.125 : 0) + dz]} castShadow>
              <boxGeometry args={[0.2, canLen * 0.85, 0.18]} />
              <meshStandardMaterial color={DARK} roughness={0.75} metalness={0.35} />
            </mesh>
          ))}
          </group>
          {[-0.45, 0.45].map((dz) => (
            <ErectorRam key={dz} pack={anim?.pack} pivot={[-4, canBase]} along={canLen * 0.42} offset={canR + 0.22} z={(rounds > 1 ? canR * 1.125 : 0) + dz} colour={paint.frame} />
          ))}
          {canBase > 1.7 && (
            <mesh position={[-4 + (Math.ceil(rounds / 2) - 1) * canR * 1.125, (1.7 + canBase) / 2, canR * 1.125]} castShadow>
              <boxGeometry args={[canR * 2.25 * Math.ceil(rounds / 2), canBase - 1.7, canR * 4.4]} />
              <meshStandardMaterial color={DARK} roughness={0.8} metalness={0.3} />
            </mesh>
          )}
        </group>
      );
    case "inclined_naval":
      return (
        <group>
          <ShipModel arch={ship} paint={paint} />
          <mesh position={[0, 8.6, 0]} castShadow>
            <cylinderGeometry args={[1.4, 1.7, 1.2, 24]} />
            <meshStandardMaterial color="#7c868d" roughness={0.55} metalness={0.4} />
          </mesh>
          <group ref={anim?.arm} position={[0, 9.3, 0]} rotation={[0, 0, elevationRad]}>
            <InclinedLauncher air={air} elevationRad={elevationRad} rise={LAUNCH_HEIGHT.inclined_naval - 9.3} rounds={rounds} color="#59636a" railScale={0.6} />
          </group>
        </group>
      );
    case "vertical_naval":
      return (
        <group>
          <ShipModel arch={ship} paint={paint} />
          {/* P2-2: a 4 x 4 cell block centred on the firing cell (cell 5 at the launch point). */}
          {Array.from({ length: 16 }).map((_, i) =>
            i === 5 ? null : (
              <mesh key={i} position={[((i % 4) - 1) * 1.35, 8.41, (Math.floor(i / 4) - 1) * 1.35]}>
                <boxGeometry args={[1.15, 0.05, 1.15]} />
                <meshStandardMaterial color="#8b959c" roughness={0.5} metalness={0.4} />
              </mesh>
            )
          )}
          {/* The firing cell: a dark well under a hatch hinged on its aft edge. */}
          <mesh position={[0, 8.3, 0]}>
            <boxGeometry args={[1.05, 0.22, 1.05]} />
            <meshStandardMaterial color="#1b1f22" roughness={0.9} />
          </mesh>
          <group ref={anim?.hatch} position={[-0.575, 8.44, 0]}>
            <mesh position={[0.575, 0, 0]} castShadow>
              <boxGeometry args={[1.15, 0.06, 1.15]} />
              <meshStandardMaterial color="#8b959c" roughness={0.5} metalness={0.45} />
            </mesh>
          </group>
          {/* Uptake beside the cell where the motor's gas vents during the launch. */}
          <mesh position={[0, 8.45, 0.95]}>
            <boxGeometry args={[1.15, 0.08, 0.5]} />
            <meshStandardMaterial color="#2a2f33" roughness={0.8} metalness={0.3} />
          </mesh>
        </group>
      );
    case "shoulder":
      return <OperatorModel elevationRad={elevationRad} tubeR={canR} tubeLen={canLen} centre={[0, 1.5, 0]} />;
    case "test_rig":
      return <TestRigModel elevationRad={elevationRad} />;
  }
}

/* -------------------------------------------------------------------------------------------- */
/* Missile built from documented length and diameter                                            */
/* -------------------------------------------------------------------------------------------- */

interface MissileDims {
  L: number;
  d: number;
  stages: 1 | 2;
}

/** The class-typical airframe for a round with no researched spec, from how it is launched. */
function fallbackSilhouette(platform: LaunchPlatform, stages: 1 | 2): SilhouetteType {
  if (platform === "shoulder") return "manpads_tube";
  if (stages === 2) return platform === "inclined_naval" ? "naval_twinstage" : "two_stage_command";
  if (platform === "vertical_land" || platform === "vertical_naval") return "vertical_launch_naval";
  return "naval_short";
}

/* -------------------------------------------------------------------------------------------- */
/* Exhaust: plume cones, shock diamonds, nozzle light                                            */
/* -------------------------------------------------------------------------------------------- */

// A glowing exhaust: brightest where the plume faces the camera, fading towards the tail, with
// turbulent flicker and periodic shock diamonds near the nozzle while ambient pressure is high.
// Output is HDR (above 1.0) so the bloom pass picks it up.
const plumeVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

const plumeFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float uTime;
  uniform float uIntensity;
  uniform float uDiamonds;
  uniform float uCore;
  uniform vec3 uHot;
  uniform vec3 uMid;
  uniform vec3 uCool;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    #include <logdepthbuf_fragment>
    float along = 1.0 - vUv.y;
    float facing = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float body = pow(facing, 1.5);
    float turb = 0.7 + 0.6 * vnoise(vec2(along * 16.0 - uTime * 24.0, 3.0 * sin(vUv.x * 6.2831853)));
    float fade = pow(max(1.0 - along, 0.0), 1.4);
    float bands = pow(0.5 + 0.5 * cos(along * 6.2831853 * 5.0), 8.0);
    float diamonds = uDiamonds * bands * (1.0 - smoothstep(0.08, 0.55, along));
    float heat = clamp(uCore * body * (1.0 - along * 1.3) + diamonds, 0.0, 1.0);
    vec3 col = mix(uCool, uMid, fade);
    col = mix(col, uHot, heat);
    float a = body * fade * turb;
    gl_FragColor = vec4(col * a * uIntensity * (1.0 + 2.5 * diamonds), 1.0);
  }
`;

/** P3: the pale tan that airborne dust lightens towards. */
const DUST_LIGHT = new THREE.Color("#c9b894");

/** The class flame's colours, used when a round has no launch signature. */
const DEFAULT_OUTER = ["#fff3d6", "#ff9a3c", "#e0521a"] as const;
const DEFAULT_CORE = ["#ffffff", "#fff0c8", "#ffb35c"] as const;
const DEFAULT_EXHAUST_LIGHT = "#ff9b45";

function makePlumeMaterial(hot: string, mid: string, cool: string) {
  return new THREE.ShaderMaterial({
    vertexShader: plumeVertex,
    fragmentShader: plumeFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uDiamonds: { value: 0 },
      uCore: { value: 1 },
      uHot: { value: new THREE.Color(hot) },
      uMid: { value: new THREE.Color(mid) },
      uCool: { value: new THREE.Color(cool) },
    },
  });
}

/* -------------------------------------------------------------------------------------------- */
/* Smoke ribbon (billboarded strip along the powered path) and launch cloud (point sprites)       */
/* -------------------------------------------------------------------------------------------- */

/** Slice S5: particles in the ground-hugging cloud of a land launch whose motor lights near the ground. */
const GROUND_CLOUD_COUNT = 360;

/* -------------------------------------------------------------------------------------------- */
/* -------------------------------------------------------------------------------------------- */

const ribbonVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aTangent;
  attribute float aSide;
  attribute float aBirth;
  attribute float aIntensity;
  uniform float uTime;
  uniform vec3 uWind;
  uniform float uW0;
  uniform vec3 uHead;
  uniform vec3 uSunDir;
  uniform float uEmitMax;
  varying float vAlpha;
  varying float vHeat;
  varying float vSide;
  varying float vLit;
  varying float vPuff;
  void main() {
    float rawAge = uTime - aBirth;
    // Not-yet-emitted points collapse onto the missile's tail, so the trail stays attached to it.
    // P2-10: past an intercept nothing more is emitted; those points collapse onto the meeting point.
    bool cut = aBirth > uEmitMax;
    bool unborn = rawAge < 0.0 || cut;
    float age = max(rawAge, 0.0);
    float alive = uTime > -1e5 ? 1.0 : 0.0;
    vec3 base = unborn ? uHead : position;
    vec3 p = base + uWind * age;
    vec3 toCam = normalize(cameraPosition - p);
    vec3 side = normalize(cross(normalize(aTangent), toCam));
    float width = uW0 + 3.2 * sqrt(max(age, 0.0)) + 0.06 * max(age, 0.0);
    p += side * aSide * width * 0.5;
    float altFade = clamp(1.0 - (position.y - 12000.0) / 22000.0, 0.12, 1.0);
    vAlpha = (cut ? 0.0 : 1.0) * alive * aIntensity * exp(-age / 85.0) * altFade;
    vHeat = alive * (1.0 - smoothstep(0.0, 0.2, age)) * aIntensity;
    vSide = aSide;
    // Smoke looks brighter when the camera looks through it towards the sun (forward scattering).
    vLit = pow(max(dot(normalize(p - cameraPosition), uSunDir), 0.0), 5.0);
    // Irregular density along the trail: smoothed value noise over emission time, not a sine.
    float cell = floor(aBirth * 7.0);
    float n0 = fract(sin(cell * 12.9898) * 43758.5453);
    float n1 = fract(sin((cell + 1.0) * 12.9898) * 43758.5453);
    vPuff = 0.82 + 0.18 * mix(n0, n1, smoothstep(0.0, 1.0, fract(aBirth * 7.0)));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const ribbonFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uSmoke;
  uniform float uDensity;
  varying float vAlpha;
  varying float vHeat;
  varying float vSide;
  varying float vLit;
  varying float vPuff;
  void main() {
    #include <logdepthbuf_fragment>
    float edge = 1.0 - smoothstep(0.45, 1.0, abs(vSide));
    vec3 col = mix(uSmoke * (0.86 + 0.55 * vLit), vec3(1.0, 0.66, 0.32), vHeat);
    gl_FragColor = vec4(col, vAlpha * 0.66 * edge * vPuff * uDensity);
  }
`;


/**
 * P2-1: shared GLSL for smoke. Wind grows with height by the neutral-atmosphere power law
 * (v(h) = v(10 m) * (h / 10)^(1/7), capped at 3.2x near 30 km), mirrored in TS as windScaleAt()
 * in domain/smoke-physics.ts. Sprites are pulled towards the camera by part of their radius, so
 * their depth sits at the puff's front surface instead of its centre and they no longer cut a hard
 * straight line where they meet the ground or a ship's deck.
 */
const SMOKE_GLSL_VERTEX = /* glsl */ `
  float windScaleAt(float h) { return clamp(pow(max(h, 10.0) / 10.0, 0.142857), 1.0, 3.2); }
  vec4 frontFacingView(vec3 worldPos, float radiusM) {
    vec4 mv = viewMatrix * vec4(worldPos, 1.0);
    float pull = min(radiusM * 0.85, max(0.0, -mv.z - 0.6));
    mv.z += pull;
    return mv;
  }
`;
const SMOKE_GLSL_NOISE = /* glsl */ `
  float smokeH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float smokeVn(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(smokeH2(i), smokeH2(i + vec2(1.0, 0.0)), f.x), mix(smokeH2(i + vec2(0.0, 1.0)), smokeH2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float smokeFbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * smokeVn(p); p *= 2.03; a *= 0.5; } return v; }
`;

/**
 * P2-11 (audit P2-07): soft particles. In Cinematic and Ultra a half-resolution depth pre-pass
 * records the solid scene (ground, launcher, ship, sea) each frame; every smoke puff fades out as it
 * meets it, so smoke settles on the ground and deck instead of ending in hard cut lines. The fade
 * distance scales with the puff's own size. In Standard the pre-pass is off and puffs are unchanged.
 */
const SOFT_UNIFORMS = {
  tSceneDepth: { value: null as THREE.Texture | null },
  uSoftOn: { value: 0 },
  uDepthRes: { value: new THREE.Vector2(1, 1) },
  uSoftLogFar: { value: 1 },
};
function linkSoftUniforms(mat: THREE.ShaderMaterial): THREE.ShaderMaterial {
  Object.assign(mat.uniforms, SOFT_UNIFORMS);
  return mat;
}
const SOFT_PARTICLE_GLSL = /* glsl */ `
  uniform sampler2D tSceneDepth;
  uniform float uSoftOn;
  uniform vec2 uDepthRes;
  uniform float uSoftLogFar;
  varying float vViewZ;
  varying float vSizeM;
  float softParticleFade() {
    if (uSoftOn < 0.5) return 1.0;
    float d = texture2D(tSceneDepth, gl_FragCoord.xy / uDepthRes).x;
    if (d >= 0.99999) return 1.0;
    float sceneZ = exp2(d * uSoftLogFar) - 1.0;
    return clamp((sceneZ - vViewZ) / max(0.3, vSizeM * 0.6), 0.0, 1.0);
  }
`;

const cloudVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float aBirth;
  attribute float aSeed;
  attribute vec3 aVel;
  attribute float aLife;
  attribute float aBuoy;
  attribute float aSize;
  uniform float uTime;
  uniform vec3 uWind;
  uniform float uScale;
  varying float vAlpha;
  varying float vHeat;
  varying float vSeed;
  varying float vViewZ;
  varying float vSizeM;
  ${SMOKE_GLSL_VERTEX}
  void main() {
    float age = uTime - aBirth;
    float life = aLife;
    float alive = step(0.0, age) * step(age, life);
    float a = max(age, 0.0);
    // Velocity decays (drag on the gas), buoyancy lifts, wind carries. Slice S5: per-particle life,
    // buoyancy and size, so the ground cloud spreads low and lingers while the blast rises and thins.
    vec3 p = position + aVel * (1.0 - exp(-a * 0.9)) / 0.9 + vec3(0.0, aBuoy * a, 0.0) + uWind * windScaleAt(position.y) * a;
    float size = (1.5 + 9.0 * sqrt(a / life)) * (0.7 + 0.6 * aSeed) * aSize;
    vec4 mv = frontFacingView(p, size * 0.5);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = alive * size * uScale / max(0.5, -mv.z);
    vViewZ = -mv.z;
    vSizeM = size;
    vSeed = aSeed;
    vAlpha = alive * pow(1.0 - clamp(a / life, 0.0, 1.0), 1.4) * 0.5;
    vHeat = 1.0 - smoothstep(0.0, 0.5, a);
    #include <logdepthbuf_vertex>
  }
`;

const cloudFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uSmoke;
  uniform float uDensity;
  uniform vec3 uSunView;
  uniform float uAmbient;
  uniform float uDetail;
  varying float vAlpha;
  varying float vHeat;
  varying float vSeed;
  ${SMOKE_GLSL_NOISE}
  ${SOFT_PARTICLE_GLSL}
  void main() {
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord - 0.5;
    // P2-1: billowing edges from seeded fractal noise. The former edge term, a 5-lobe sine of the
    // angle, drew five-pointed "snowflake" puffs at large sizes (audit P2-01).
    float ang = vSeed * 6.2831853;
    vec2 r = vec2(cos(ang) * c.x - sin(ang) * c.y, sin(ang) * c.x + cos(ang) * c.y);
    float nz = smokeFbm(r * 3.0 + vSeed * 23.0);
    // P2-19: large puffs drew as round soft discs (the rim moved by only a quarter of the radius).
    // A deeper billow on the rim and a finer, patchy density inside break them into lumps.
    // The finer octaves run in Cinematic and Ultra only (uDetail); Standard, the phone default,
    // keeps its former cost per smoke pixel.
    float nz2 = 0.5;
    if (uDetail > 0.5) {
      vec2 q2 = r * 6.0 + vSeed * 41.0;
      nz2 = 0.65 * smokeVn(q2) + 0.35 * smokeVn(q2 * 2.03);
    }
    float d = length(c) * (1.0 + 0.8 * (nz - 0.5) + 0.5 * (nz2 - 0.5));
    // The window keeps the billowed rim inside the sprite's square, which would otherwise cut it
    // with a straight edge.
    float soft = smoothstep(0.5, 0.3, d) * smoothstep(0.5, 0.4, length(c));
    if (soft < 0.01) discard;
    // Slice S5: light each puff as a soft sphere (point-sprite y runs down, so flip it): the sun
    // side is bright, the far side falls to the sky's ambient level.
    vec2 q = vec2(c.x, -c.y) * 2.0;
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    float lit = uAmbient + (1.0 - uAmbient) * smoothstep(-0.2, 1.0, dot(n, uSunView));
    vec3 col = mix(uSmoke * lit * (0.84 + 0.3 * nz), vec3(1.0, 0.68, 0.35), vHeat * 0.8);
    gl_FragColor = vec4(col, soft * vAlpha * uDensity * (0.6 + 0.55 * nz + 0.25 * (nz2 - 0.5)) * softParticleFade());
  }
`;

/* -------------------------------------------------------------------------------------------- */
/* Realism v2: billowing smoke trail (lit puffs along the powered path) and nozzle glare         */
/* -------------------------------------------------------------------------------------------- */

// Each puff is born at the nozzle when the motor passes that point, is pushed outwards by the
// exhaust and slowed by drag, rises a little, drifts with the wind and grows by turbulent
// diffusion (radius ~ sqrt(age)). Billowing is a fractal noise mask, so no two puffs look alike.
const trailVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float aBirth;
  attribute float aSeed;
  attribute vec3 aVel;
  attribute float aLife;
  attribute float aSize;
  attribute float aK;
  attribute vec3 aOut;
  uniform float uTime;
  uniform vec3 uWind;
  uniform float uScale;
  uniform float uMinPx;
  uniform vec3 uSunWorld;
  uniform float uEmitMax;
  varying float vAlpha;
  varying float vHeat;
  varying float vSeed;
  varying float vColumnShade;
  varying float vViewZ;
  varying float vSizeM;
  ${SMOKE_GLSL_VERTEX}
  void main() {
    float age = uTime - aBirth;
    float alive = step(0.0, age) * step(age, aLife) * step(aBirth, uEmitMax);
    float a = max(age, 0.0);
    vec3 p = position + aVel * (1.0 - exp(-a * 1.6)) / 1.6 + vec3(0.0, 0.12 * a, 0.0) + uWind * windScaleAt(position.y) * a;
    float size = aSize * (0.8 + 0.5 * aSeed) * (1.0 + 3.6 * sqrt(a) + 0.1 * a);
    vec4 mv = frontFacingView(p, size * 0.5);
    gl_Position = projectionMatrix * mv;
    // P2-1: column self-shadowing. A puff pushed out on the sun side of the trail is lit; one on the
    // far side sits in the column's shadow (light crossing the smoke is attenuated).
    float side = dot(aOut, normalize(uSunWorld));
    vColumnShade = mix(0.62, 1.0, smoothstep(-0.8, 0.8, side));
    float px = size * uScale / max(0.5, -mv.z);
    // Far away a puff would shrink below a pixel and the trail would vanish; real trails stay
    // visible as a thin white line for kilometres, so keep a minimum size and thin it instead.
    float minPx = uMinPx;
    gl_PointSize = alive * max(px, minPx);
    vViewZ = -mv.z;
    vSizeM = size;
    // Many tiny puffs overlap along a distant trail, so each keeps most of its opacity.
    float farThin = px < minPx ? 1.15 : 1.0;
    // Thin air at altitude carries less visible smoke; old smoke thins out.
    float altFade = clamp(1.0 - (position.y - 9000.0) / 20000.0, 0.15, 1.0);
    // Overlapping soft puffs at modest opacity merge into one continuous, lumpy column.
    vAlpha = alive * aK * altFade * farThin * pow(1.0 - clamp(a / aLife, 0.0, 1.0), 1.3) * (0.42 - 0.17 * smoothstep(0.0, 60.0, a));
    vHeat = 1.0 - smoothstep(0.0, 0.1, a);
    vSeed = aSeed;
    #include <logdepthbuf_vertex>
  }
`;

const trailFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uSmoke;
  uniform float uDensity;
  uniform vec3 uSunView;
  uniform float uAmbient;
  varying float vAlpha;
  varying float vHeat;
  varying float vSeed;
  varying float vColumnShade;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * vn(p); p *= 2.03; a *= 0.5; } return v; }
  ${SOFT_PARTICLE_GLSL}
  void main() {
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord - 0.5;
    // Rotate each puff by its seed so the noise pattern differs.
    float ang = vSeed * 6.2831853;
    vec2 r = vec2(cos(ang) * c.x - sin(ang) * c.y, sin(ang) * c.x + cos(ang) * c.y);
    float n = fbm(r * 3.2 + vSeed * 17.0);
    float d = length(c) * (1.0 + 0.55 * (n - 0.5));
    float soft = smoothstep(0.5, 0.12, d);
    if (soft < 0.01) discard;
    // Light the puff as a lumpy sphere: sun side bright, far side at the sky's ambient level.
    vec2 q = vec2(c.x, -c.y) * 2.0;
    vec3 nrm = normalize(vec3(q + 0.35 * (vec2(vn(r * 6.0), vn(r * 6.0 + 3.1)) - 0.5), sqrt(max(0.0, 1.0 - dot(q, q))) + 0.15));
    float lit = uAmbient + (1.0 - uAmbient) * smoothstep(-0.3, 1.0, dot(nrm, uSunView));
    float shade = (0.82 + 0.3 * n) * vColumnShade;
    vec3 col = mix(uSmoke * lit * shade, vec3(1.0, 0.62, 0.3), vHeat * 0.85);
    gl_FragColor = vec4(col, soft * vAlpha * uDensity * (0.7 + 0.45 * n) * softParticleFade());
  }
`;

function makeTrailMaterial() {
  return linkSoftUniforms(new THREE.ShaderMaterial({
    vertexShader: trailVertex,
    fragmentShader: trailFragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: -1e6 },
      uWind: { value: new THREE.Vector3() },
      uScale: { value: 800 },
      uMinPx: { value: 3 },
      uSunWorld: { value: new THREE.Vector3(0, 1, 0) },
      uEmitMax: { value: 1e9 },
      uSmoke: { value: new THREE.Color("#eef0f1") },
      uDensity: { value: 1 },
      uSunView: { value: new THREE.Vector3(0, 1, 0) },
      uAmbient: { value: 0.55 },
    },
  }));
}

// The motor seen from afar: a hot point with a soft halo and faint horizontal streak. Its size
// never drops below a few pixels, so the burning motor stays visible at any range, as it does
// to a tracking camera; its strength follows thrust.
const glareVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uScale;
  uniform float uWorld;
  uniform float uMinPx;
  uniform float uThrust;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uThrust > 0.0 ? max(uMinPx, uWorld * uScale / max(0.5, -mv.z)) : 0.0;
    #include <logdepthbuf_vertex>
  }
`;

const glareFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float uThrust;
  uniform vec3 uColor;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    float core = exp(-r * r * 40.0);
    float halo = exp(-r * 5.0) * 0.55;
    float streak = exp(-abs(c.y) * 90.0) * exp(-abs(c.x) * 5.0) * 0.35;
    float a = (core * 2.4 + halo + streak) * uThrust;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core) * a, 1.0);
  }
`;

function makeGlareMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: glareVertex,
    fragmentShader: glareFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uScale: { value: 800 },
      uWorld: { value: 4 },
      uMinPx: { value: 10 },
      uThrust: { value: 0 },
      uColor: { value: new THREE.Color("#ffb066") },
    },
  });
}

/* -------------------------------------------------------------------------------------------- */
/* Ground, sea, hills, sky lighting and bloom                                                    */
/* -------------------------------------------------------------------------------------------- */

const ENV_GROUND_PALETTE: Record<Exclude<LaunchEnvironment, "naval_deck">, { base: string; speckles: string[]; ridgeColor: string; ridgeAmp: number; ridgeBase: number; hazeBias: string }> = {
  proving_ground: {
    base: "#b99c72",
    speckles: ["#a7895f", "#c9ae84", "#987c54", "#d1b78f", "#8d7452"],
    ridgeColor: "#9c8360",
    ridgeAmp: 920,
    ridgeBase: 140,
    hazeBias: "#9a8263",
  },
  coastal_range: {
    base: "#a69778",
    speckles: ["#968768", "#b5a687", "#7f795f", "#c0b294", "#707058"],
    ridgeColor: "#636b5e",
    ridgeAmp: 620,
    ridgeBase: 110,
    hazeBias: "#7d887d",
  },
  scrubland: {
    base: "#857f63",
    speckles: ["#77714f", "#918a6c", "#6f6a4c", "#9a9478", "#5f6448"],
    ridgeColor: "#6d6b57",
    ridgeAmp: 1050,
    ridgeBase: 220,
    hazeBias: "#6b6150",
  },
  highland: {
    base: "#6b7075",
    speckles: ["#595e64", "#7c8288", "#4d5258", "#94999f", "#3e4349"],
    ridgeColor: "#4f5661",
    ridgeAmp: 2200,
    ridgeBase: 520,
    hazeBias: "#59636e",
  },
  exhibition_apron: {
    base: "#7a7e82",
    speckles: ["#6d7175", "#868a8e", "#606468", "#8f9397", "#53575b"],
    ridgeColor: "#54585f",
    ridgeAmp: 340,
    ridgeBase: 80,
    hazeBias: "#5a6068",
  },
};

/** A seamless biome-matched ground texture drawn once per scenery choice (illustrative generic scenery). */
function makeGroundTexture(env: Exclude<LaunchEnvironment, "naval_deck">): THREE.CanvasTexture {
  const palette = ENV_GROUND_PALETTE[env];
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = palette.base;
  g.fillRect(0, 0, size, size);
  const tones = palette.speckles;
  for (let i = 0; i < 1400; i++) {
    const x = hash(i) * size;
    const y = hash(i + 7) * size;
    const r = env === "exhibition_apron" ? 1.5 + hash(i + 13) ** 2 * 12 : 2 + hash(i + 13) ** 3 * 38;
    g.globalAlpha = 0.06 + 0.12 * hash(i + 19);
    g.fillStyle = tones[i % tones.length]!;
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  if (env === "exhibition_apron") {
    g.globalAlpha = 0.16;
    g.strokeStyle = "#484c52";
    g.lineWidth = 2;
    for (let step = 0; step <= size; step += 128) {
      g.beginPath();
      g.moveTo(step, 0);
      g.lineTo(step, size);
      g.stroke();
      g.beginPath();
      g.moveTo(0, step);
      g.lineTo(size, step);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.repeat.set(env === "exhibition_apron" ? 9000 : 4000, env === "exhibition_apron" ? 9000 : 4000);
  return tex;
}

/** A tileable wave normal map built from periodic sine waves. */
function makeWaterNormals(): THREE.CanvasTexture {
  const size = 256;
  // Integer wave numbers keep the tile seamless; many directions and falling amplitudes avoid stripes.
  const waves = Array.from({ length: 18 }, (_, k) => ({
    kx: Math.round((hash(k + 50) - 0.5) * (8 + k * 2.2)) || 1,
    ky: Math.round((hash(k + 60) - 0.5) * (8 + k * 2.2)) || 2,
    a: 0.55 / (1 + k * 0.45),
    ph: hash(k + 70) * Math.PI * 2,
  }));
  const h = (x: number, y: number) => waves.reduce((acc, w) => acc + w.a * Math.sin(((w.kx * x + w.ky * y) / size) * Math.PI * 2 + w.ph), 0);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = -(h(x + 1, y) - h(x - 1, y)) * 1.4;
      const ny = -(h(x, y + 1) - h(x, y - 1)) * 1.4;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.repeat.set(6000, 6000);
  return tex;
}

/**
 * The far horizon (R-05): three ranges of hills at increasing distance, matched to the biome. Each
 * range has an irregular, sharp-crested profile (ridged harmonics with seeded phases, periodic
 * around the circle so there is no seam), rises from a foothill to its crest over four rows, and is
 * coloured from the ground at its foot to rock at its crest; the scene's fog then lays the ranges
 * back in depth. The former single smooth sine ring in one grey read as a band.
 */
function ridgeProfile(th: number, seed: number): number {
  const hash = (n: number) => {
    const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const harmonics = [3, 5, 9, 14, 23, 37, 61, 97];
  let h = 0;
  let norm = 0;
  harmonics.forEach((n, k) => {
    const amp = Math.pow(0.62, k);
    const ph = hash(k + 1) * Math.PI * 2;
    // Ridged term: sharp crests, rounded valleys.
    const r = 1 - Math.abs(Math.sin(n * th * 0.5 + ph));
    h += amp * r * r;
    norm += amp;
  });
  return h / norm;
}

function Hills({ radius, env, haze }: { radius: number; env: Exclude<LaunchEnvironment, "naval_deck">; haze: THREE.ColorRepresentation }) {
  const palette = ENV_GROUND_PALETTE[env];
  const geo = useMemo(() => {
    const seg = 720;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    // The foot matches the lit far ground it rises from (steep faces catch less sky light than the
    // flat ground, so they are lifted), otherwise a dark strip separates ground and hills.
    const foot = new THREE.Color(palette.base).multiplyScalar(1.35);
    const crest = new THREE.Color(palette.ridgeColor);
    const c = new THREE.Color();
    const hazeC = new THREE.Color(haze);
    // Rows across a range: distance fraction and height fraction (foothill to crest).
    const rows: Array<[number, number]> = [
      [0, 0],
      [0.35, 0.22],
      [0.7, 0.72],
      [1, 1],
    ];
    const ranges = [
      { r: radius, depth: 4200, scale: 0.55, seed: 1, dark: 1.0, hazeK: 0.25 },
      { r: radius * 1.45, depth: 6500, scale: 1.0, seed: 2, dark: 0.92, hazeK: 0.4 },
      { r: radius * 2.1, depth: 9000, scale: 1.55, seed: 3, dark: 0.85, hazeK: 0.55 },
    ];
    for (const rg of ranges) {
      const base = pos.length / 3;
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        // Coastal ranges drop away seawards (+X) so the sea horizon reads clear.
        const seaGap = env === "coastal_range" ? THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(th), Math.cos(th))), 0.65, 1.35) : 1;
        const p = ridgeProfile(th, rg.seed);
        const h = (palette.ridgeBase + palette.ridgeAmp * Math.pow(p, 1.35)) * rg.scale * seaGap;
        for (const [fr, fh] of rows) {
          const rr = rg.r + rg.depth * fr + h * 1.2 * fr;
          pos.push(Math.cos(th) * rr, h * fh, Math.sin(th) * rr);
          // Foot to crest, with a little seeded variation so slopes are not uniform.
          const v = 0.9 + 0.2 * ridgeProfile(th * 3.0, rg.seed + 7);
          // Aerial perspective by range (the scene fog is off for the hills; it flattened them grey).
          c.copy(foot).lerp(crest, Math.min(1, fh * 1.15)).multiplyScalar(rg.dark * v).lerp(hazeC, rg.hazeK + 0.12 * fh);
          col.push(c.r, c.g, c.b);
        }
        if (i < seg) {
          const a = base + i * rows.length;
          const n = rows.length;
          for (let k = 0; k < n - 1; k++) idx.push(a + k, a + k + 1, a + n + k, a + k + 1, a + n + k + 1, a + n + k);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [radius, env, haze, palette.ridgeAmp, palette.ridgeBase, palette.base, palette.ridgeColor]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} fog={false} />
    </mesh>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Realism slice S4: near-field launch-site scenery (generic, illustrative, never a real site)   */
/* -------------------------------------------------------------------------------------------- */

type LandEnv = Exclude<LaunchEnvironment, "naval_deck">;

/**
 * The near-field ground: a rolling patch around the pad whose texture lines up with the far ground
 * plane (`plane` gives that plane's centre x, width and texture repeat), so there is no seam.
 */
/**
 * Realism pass 3: scanned ground (CC0, Poly Haven) on the near patch. Loads the colour, normal
 * and roughness maps for the biome, works out the scan's average colour so it can be tinted
 * towards the far ground and fade into it without a seam.
 */
function usePhotoGround(env: LandEnv, res: PhotoResolution, enabled = true) {
  const { gl } = useThree();
  const [maps, setMaps] = React.useState<{ env: LandEnv; res: PhotoResolution; diff: THREE.Texture; nor: THREE.Texture; rough: THREE.Texture; mean: THREE.Color } | null>(null);
  useEffect(() => {
    if (!isPhotoBiome(env) || !enabled) return;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const aniso = gl.capabilities.getMaxAnisotropy();
    const prep = (t: THREE.Texture, srgb: boolean) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      t.channel = 1;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    };
    // P2-15: fetch the 2K scans first and show them, then the 4K scans when the quality wants them.
    const load = async () => {
      for (const step of photoLoadLadder(res)) {
        const urls = groundUrls(env, step);
        let set: THREE.Texture[];
        try {
          set = await Promise.all([loader.loadAsync(urls.diff), loader.loadAsync(urls.nor), loader.loadAsync(urls.rough)]);
        } catch {
          // Keep what is shown (the procedural ground, or the smaller scans) if a set cannot load.
          return;
        }
        if (cancelled) {
          for (const t of set) t.dispose();
          return;
        }
        const [diff, nor, rough] = set as [THREE.Texture, THREE.Texture, THREE.Texture];
        // Average colour of the scan (in linear light), from a small copy of the image.
        const c = document.createElement("canvas");
        c.width = c.height = 32;
        const ctx = c.getContext("2d");
        const mean = new THREE.Color(0.5, 0.45, 0.4);
        if (ctx && diff.image) {
          ctx.drawImage(diff.image as CanvasImageSource, 0, 0, 32, 32);
          const px = ctx.getImageData(0, 0, 32, 32).data;
          let r = 0;
          let g = 0;
          let b = 0;
          for (let i = 0; i < px.length; i += 4) {
            r += px[i]!;
            g += px[i + 1]!;
            b += px[i + 2]!;
          }
          const n = px.length / 4;
          mean.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
        }
        setMaps({ env, res: step, diff: prep(diff, true), nor: prep(nor, false), rough: prep(rough, false), mean });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [env, res, gl, enabled]);
  // A replaced set is freed after the render that swapped it out; the last one when unmounting.
  useEffect(
    () => () => {
      if (!maps) return;
      maps.diff.dispose();
      maps.nor.dispose();
      maps.rough.dispose();
    },
    [maps]
  );
  return maps && maps.env === env && enabled ? maps : null;
}

function NearTerrain({ env, tex, plane, maxX, quality = "standard", photoGround = true, onPhotoMean, farTint }: { env: LandEnv; tex: THREE.Texture | null; plane: { cx: number; w: number; d: number; repX: number; repZ: number }; maxX: number; quality?: GraphicsQuality; photoGround?: boolean; onPhotoMean?: (mean: THREE.Color | null) => void; farTint?: THREE.Color }) {
  // Keyed on the plane's numbers, not the object: the parent passes a fresh object on every render,
  // and rebuilding this 12k-vertex patch (noise + normals) each render cost a third of the CPU in a launch.
  const { cx, w, d, repX, repZ } = plane;
  const tileM = isPhotoBiome(env) ? PHOTO_GROUND[env].tileM : 4;
  const { size: canvasSize } = useThree();
  const photo = usePhotoGround(env, photoResolutionFor(quality, canvasSize.width), photoGround);
  // P2-11: report the scan's average colour so the far ground can be tinted to meet it.
  const photoMean = photo?.mean ?? null;
  useEffect(() => {
    onPhotoMean?.(photoMean);
  }, [onPhotoMean, photoMean]);
  const geo = useMemo(() => {
    const x0 = -PATCH_HALF;
    const x1 = Math.min(PATCH_HALF, maxX);
    const seg = 110;
    const g = new THREE.PlaneGeometry(x1 - x0, PATCH_HALF * 2, seg, seg);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    // Second UV set in world metres over the scan's tile size, for the scanned ground maps.
    const uv1 = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    g.setAttribute("uv1", uv1);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeight(env, x, z) + 0.03);
      // Same texture coordinates as the far plane at this world point (rotated plane: v follows -z).
      uv.setXY(i, ((x - cx + w / 2) / w) * repX, ((-z + d / 2) / d) * repZ);
      uv1.setXY(i, x / tileM, z / tileM);
    }
    g.computeVertexNormals();
    return g;
  }, [env, cx, w, d, repX, repZ, maxX, tileM]);
  const map = useMemo(() => {
    if (!tex) return null;
    const t = tex.clone();
    t.repeat.set(1, 1);
    t.needsUpdate = true;
    return t;
  }, [tex]);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => map?.dispose(), [map]);
  return (
    <mesh geometry={geo} receiveShadow>
      {photo ? (
        <PhotoGroundMaterial key={`${photo.env}:${photo.res}`} map={map} photo={photo} tileM={tileM} farTint={farTint} />
      ) : (
        // P2-18: the stand-in takes the far ground's tint, so both have the scan's colour before it loads.
        <meshStandardMaterial map={map} color={farTint} roughness={1} metalness={0} />
      )}
    </mesh>
  );
}

/**
 * P2-4: texture sampling without a visible repeat (after Inigo Quilez, "texture repetition",
 * technique 3). A smooth noise field picks one of eight offsets for each region and blends two
 * of them, so the scan's tile never lines up into a grid. Gradients are taken from the original
 * coordinates, so mipmapping stays seamless.
 */
const NO_TILE_GLSL = /* glsl */ `
  float ntHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ntNoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(ntHash(i), ntHash(i + vec2(1.0, 0.0)), f.x), mix(ntHash(i + vec2(0.0, 1.0)), ntHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec4 noTile(sampler2D s, vec2 uv) {
    float k = ntNoise(uv * 0.35);
    vec2 dx = dFdx(uv);
    vec2 dy = dFdy(uv);
    float l = k * 8.0;
    float f = fract(l);
    float ia = floor(l);
    float ib = ia + 1.0;
    vec2 oa = sin(vec2(3.0, 7.0) * ia);
    vec2 ob = sin(vec2(3.0, 7.0) * ib);
    vec4 ca = textureGrad(s, uv + oa, dx, dy);
    vec4 cb = textureGrad(s, uv + ob, dx, dy);
    return mix(ca, cb, smoothstep(0.2, 0.8, f - 0.1 * dot(ca.rgb - cb.rgb, vec3(1.0))));
  }
`;

/** The far ground's colour near the patch edge, so the scan can be tinted towards it. */
function textureMean(tex: THREE.Texture | null): THREE.Color {
  const img = tex?.image as HTMLCanvasElement | undefined;
  const mean = new THREE.Color(0.45, 0.4, 0.33);
  const ctx = img && "getContext" in img ? img.getContext("2d") : null;
  if (!ctx || !img) return mean;
  const px = ctx.getImageData(0, 0, img.width, img.height).data;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < px.length; i += 16) {
    r += px[i]!;
    g += px[i + 1]!;
    b += px[i + 2]!;
  }
  const n = px.length / 16;
  return mean.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
}

/**
 * Standard material with the scan's normal and roughness maps (second UV set) and its colour
 * mixed in at two scales to hide tiling; the scan fades into the far ground's own texture
 * between 350 m and 600 m so the near patch meets the far plane without a seam.
 */
function PhotoGroundMaterial({ map, photo, tileM, farTint }: { map: THREE.Texture | null; photo: { diff: THREE.Texture; nor: THREE.Texture; rough: THREE.Texture; mean: THREE.Color }; tileM: number; farTint?: THREE.Color }) {
  const mat = useMemo(() => {
    // P2-11: the far texture this patch fades into carries the same tint as the far plane.
    const m = new THREE.MeshStandardMaterial({ map, color: farTint ?? 0xffffff, normalMap: photo.nor, roughnessMap: photo.rough, roughness: 1, metalness: 0 });
    m.normalScale.set(1, 1);
    const far = textureMean(map);
    // Tint the scan halfway towards the far ground's colour so the two read as one surface.
    const tint = new THREE.Vector3(
      Math.sqrt(far.r / Math.max(0.02, photo.mean.r)),
      Math.sqrt(far.g / Math.max(0.02, photo.mean.g)),
      Math.sqrt(far.b / Math.max(0.02, photo.mean.b))
    );
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uPhotoDiff = { value: photo.diff };
      shader.uniforms.uTint = { value: tint };
      shader.uniforms.uTileM = { value: tileM };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uPhotoDiff;\nuniform vec3 uTint;\nuniform float uTileM;\n" + NO_TILE_GLSL)
        // P2-4: the scan's normal and roughness maps use the same per-cell offsets as its colour.
        .replace("texture2D( normalMap, vNormalMapUv )", "noTile( normalMap, vNormalMapUv )")
        .replace("texture2D( roughnessMap, vRoughnessMapUv )", "noTile( roughnessMap, vRoughnessMapUv )")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          {
            vec3 photoA = noTile(uPhotoDiff, vNormalMapUv).rgb;
            vec3 photoB = texture2D(uPhotoDiff, vNormalMapUv * 0.137 + vec2(0.37, 0.71)).rgb;
            float macro = dot(photoB, vec3(0.3333));
            vec3 photo = photoA * (0.78 + 0.44 * smoothstep(0.1, 0.6, macro)) * uTint;
            float distM = length(vNormalMapUv) * uTileM;
            float fade = smoothstep(350.0, 600.0, distM);
            diffuseColor.rgb = mix(photo, diffuseColor.rgb, fade);
          }`
        );
    };
    m.customProgramCacheKey = () => "photo-ground-v2-notile";
    return m;
  }, [map, photo, tileM, farTint]);
  useEffect(() => () => mat.dispose(), [mat]);
  return <primitive object={mat} attach="material" />;
}

/** P2-4: the battery site's footprint, kept clear of vegetation and rocks. */
const SITE_CLEAR = { x0: -16, x1: 44, z0: -64, z1: -24 };

/**
 * Seeded instanced vegetation and rocks outside the pad clearing and the battery site; same layout
 * on every visit. P2-4: three or more distinct plant and rock models per biome (site-flora.ts).
 */
function Flora({ env, quality, maxX }: { env: LandEnv; quality: GraphicsQuality; maxX: number }) {
  const sets = useMemo(() => {
    if (env === "exhibition_apron") return [];
    const spec = BIOME_FLORA[env];
    const factor = TIERS[quality].floraFactor;
    return spec.set.map((entry, k) => {
      const geo = buildFloraModel(entry.model, spec.palette, k + 1);
      const tree = entry.model.startsWith("tree");
      const count = Math.round(entry.count * factor);
      const mats: THREE.Matrix4[] = [];
      const cols: THREE.Color[] = [];
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 0, tries = 0; mats.length < count && tries < count * 8; tries++, i++) {
        const seed = k * 10_000 + i;
        const r = PAD_FLAT_R * 0.8 + hash(seed) ** 1.5 * (PATCH_HALF * 0.95 - PAD_FLAT_R * 0.8);
        const th = hash(seed + 0.5) * Math.PI * 2;
        const x = Math.cos(th) * r;
        const z = Math.sin(th) * r;
        if (x > maxX - 25) continue;
        if (x > SITE_CLEAR.x0 && x < SITE_CLEAR.x1 && z > SITE_CLEAR.z0 && z < SITE_CLEAR.z1) continue;
        // Trees stand back from the pad so they never block the launch.
        if (tree && r < PAD_FLAT_R * 2.2) continue;
        const sz = entry.size[0] + hash(seed + 0.25) * (entry.size[1] - entry.size[0]);
        const unit = tree ? sz / 3 : sz;
        const y = terrainHeight(env, x, z) - (entry.model.startsWith("rock") ? 0.05 * unit : 0);
        q.setFromAxisAngle(up, hash(seed + 0.75) * Math.PI * 2);
        const sy = unit * (0.85 + hash(seed + 0.9) * 0.3);
        m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(unit, sy, unit));
        mats.push(m.clone());
        const tint = 0.88 + hash(seed + 0.6) * 0.24;
        cols.push(new THREE.Color(tint, tint * (0.97 + 0.06 * hash(seed + 0.3)), tint));
      }
      return { model: entry.model, geo, mats, cols, rock: entry.model.startsWith("rock") };
    });
  }, [env, quality, maxX]);
  useEffect(() => () => sets.forEach((s) => s.geo.dispose()), [sets]);
  const shadows = TIERS[quality].effects;
  return (
    <group>
      {sets.map((s) => (
        <instancedMesh
          key={s.model}
          args={[s.geo, undefined, s.mats.length]}
          castShadow={shadows}
          receiveShadow
          ref={(mesh) => {
            if (!mesh) return;
            s.mats.forEach((mat, i) => {
              mesh.setMatrixAt(i, mat);
              mesh.setColorAt(i, s.cols[i]!);
            });
            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            mesh.computeBoundingSphere();
          }}
        >
          <meshStandardMaterial vertexColors roughness={s.rock ? 0.92 : 0.88} metalness={0} flatShading={s.rock} side={s.model === "treePalm" || s.model === "grassTuft" ? THREE.DoubleSide : THREE.FrontSide} />
        </instancedMesh>
      ))}
    </group>
  );
}

/**
 * Generic support structures near the launcher (two shelters, a generator, a lighting mast and a
 * low berm). Representative only: no layout of any real site or unit is depicted.
 */
// The sky renders bright in HDR, so its reflections are scaled well down.
/**
 * Sky environment light. Realism slice S4: at 0.35 the sky's diffuse light outweighed the sun and
 * bleached every biome and ship hull to a pale blue-grey (measured: proving-ground pixel 223,217,201
 * against a tan texture averaging 181,153,111); at about 0.1 by day the ground keeps its colour. Low-sun times keep more sky light so the
 * launcher stays visible.
 */
const ENV_INTENSITY: Record<TimeOfDay, number> = { dawn: 0.16, day: 0.1, dusk: 0.15, night: 0.08 };

/** Lights metal and water with the current sky: renders the sky once into a filtered environment map. */
function SkyEnvironment({ sun, turbidity, rayleigh, intensity }: { sun: THREE.Vector3; turbidity: number; rayleigh: number; intensity: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const sky = new SkyObject();
    sky.scale.setScalar(1000);
    const u = sky.material.uniforms;
    u.turbidity!.value = turbidity;
    u.rayleigh!.value = rayleigh;
    u.mieCoefficient!.value = 0.005;
    u.mieDirectionalG!.value = 0.86;
    (u.sunPosition!.value as THREE.Vector3).copy(sun);
    const envScene = new THREE.Scene();
    envScene.add(sky);
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(envScene, 0, 0.1, 5000);
    const previous = scene.environment;
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => {
      // Only undo our own setting: a photographed sky may have replaced it meanwhile.
      if (scene.environment === target.texture) scene.environment = previous;
      target.dispose();
      pmrem.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
    };
  }, [gl, scene, sun, turbidity, rayleigh, intensity]);
  return null;
}

/**
 * Realism pass 3: a photographed sky (CC0 HDRI, Poly Haven) as background and image-based light.
 * Its brightness is normalised per time of day so exposure and bloom keep working, the haze
 * colour at its horizon becomes the fog colour, and the direction of its sun (measured from the
 * image) becomes the scene's sun, so shadows and smoke light agree with the sky you see.
 */
const PHOTO_SKY_TARGET: Record<TimeOfDay, number> = { dawn: 0.6, day: 1.05, dusk: 0.5, night: 0.016 };
/** Image-based light relative to the sky's brightness; night needs more to keep the launcher readable. */
// P2-4: the night sky is drawn darker (target 0.016) with a matching gain, so the image-based light
// on the ground is unchanged while the sky reads as night.
// P2-12: with the sun a few degrees up, dawn and dusk ground got almost no direct light and read
// darker than the moonlit night; a stronger sky fill keeps them between night and day.
const PHOTO_ENV_GAIN: Record<TimeOfDay, number> = { dawn: 2.0, day: 1.4, dusk: 2.2, night: 16.9 };
/** Brightest value the sun disc may keep after scaling: the directional light already carries the sun. */
const PHOTO_SUN_CAP = 14;

interface PhotoSkyInfo {
  sunDir: THREE.Vector3;
  fog: THREE.Color;
}

function PhotoSky({ time, res, onReady }: { time: TimeOfDay; res: PhotoResolution; onReady: (info: PhotoSkyInfo | null) => void }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    let cancelled = false;
    let cur: { tex: THREE.DataTexture; target: THREE.WebGLRenderTarget } | null = null;
    const prevBg = scene.background;
    const prevEnv = scene.environment;
    const prevEnvI = scene.environmentIntensity;
    // P2-16: a sky that is no longer wanted (another time of day, another quality) is aborted, so
    // its 4-21 MB download does not hold up the one that replaced it.
    const manager = new THREE.LoadingManager();
    const loader = new HDRLoader(manager);
    loader.setDataType(THREE.FloatType);
    const apply = (t: THREE.DataTexture) => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      const img = t.image as { data: Float32Array; width: number; height: number };
      const sun = brightestDirection(img.data, img.width, img.height, 4);
      const lum = skyLuminance(img.data, img.width, img.height, 4);
      const k = PHOTO_SKY_TARGET[time] / Math.max(1e-4, lum.upper);
      // Clamp the sun disc so bloom does not wash the whole frame white when the camera looks
      // towards it; the measured direction above was taken before clamping.
      const cap = PHOTO_SUN_CAP / k;
      for (let i = 0; i < img.data.length; i++) if (img.data[i]! > cap) img.data[i] = cap;
      t.needsUpdate = true;
      const pmrem = new THREE.PMREMGenerator(gl);
      const target = pmrem.fromEquirectangular(t);
      pmrem.dispose();
      // Turn the sky so its sun sits on this time of day's design bearing, which the camera
      // framings were composed around; the sun keeps the photograph's own height. Three samples
      // the background at (world bearing + rotation), hence photo bearing minus design bearing.
      const night = time === "night";
      const theta = night ? 0 : ((sun.azimuthDeg - SKY[time].azimuth) * Math.PI) / 180;
      scene.backgroundRotation.set(0, theta, 0);
      scene.environmentRotation.set(0, theta, 0);
      scene.background = t;
      scene.backgroundIntensity = k;
      scene.environment = target.texture;
      scene.environmentIntensity = ENV_INTENSITY[time] * k * PHOTO_ENV_GAIN[time];
      const fog = new THREE.Color().setRGB(
        Math.min(1, lum.horizon[0] * k),
        Math.min(1, lum.horizon[1] * k),
        Math.min(1, lum.horizon[2] * k),
        THREE.LinearSRGBColorSpace
      );
      const old = cur;
      cur = { tex: t, target };
      // P2-15: the smaller sky shown first is freed once the larger one has replaced it.
      old?.tex.dispose();
      old?.target.dispose();
      onReady({ sunDir: dirFrom(Math.max(1, sun.elevationDeg), night ? sun.azimuthDeg : SKY[time].azimuth), fog });
    };
    // P2-15: the 2K sky first, then the 4K sky when the quality wants it.
    const ladder = photoLoadLadder(res);
    const step = (i: number) => {
      loader.load(
        skyUrl(time, ladder[i]!),
        (t) => {
          if (cancelled) {
            t.dispose();
            return;
          }
          apply(t);
          if (i + 1 < ladder.length) step(i + 1);
        },
        undefined,
        () => {
          // The procedural sky stays if the photograph cannot load (offline, blocked); a larger
          // sky that fails leaves the smaller one in place.
          if (!cancelled && !cur) onReady(null);
        }
      );
    };
    step(0);
    return () => {
      cancelled = true;
      manager.abort();
      if (cur && scene.background === cur.tex) {
        scene.background = prevBg;
        scene.backgroundIntensity = 1;
        scene.backgroundRotation.set(0, 0, 0);
        scene.environmentRotation.set(0, 0, 0);
      }
      if (cur && scene.environment === cur.target.texture) {
        scene.environment = prevEnv;
        scene.environmentIntensity = prevEnvI;
      }
      cur?.tex.dispose();
      cur?.target.dispose();
      cur = null;
    };
  }, [gl, scene, time, res, onReady]);
  return null;
}

// The daytime sky renders at roughly 1.5 to 2.5 in linear HDR, so bloom thresholds sit above it
// and only the exhaust core and the sun glow.
const BLOOM: Record<TimeOfDay, { threshold: number; strength: number; radius: number }> = {
  dawn: { threshold: 2.4, strength: 0.7, radius: 0.5 },
  day: { threshold: 3.6, strength: 0.55, radius: 0.5 },
  dusk: { threshold: 2.4, strength: 0.75, radius: 0.5 },
  // P2-12: above the stars' and labels' brightness, so only the exhaust blooms at night (0.85 made
  // stars into soft blobs and labels into a glare).
  night: { threshold: 1.2, strength: 0.85, radius: 0.42 },
};

/** P2-6: longest missile motion-blur streak drawn, px. */
const MAX_BLUR_PX = 120;

/** P2-6: what the depth-of-field pass needs from the camera each frame. */
interface LensState {
  /** Motion blur on the missile: on, streak over the shutter (UV), the UV rectangle it can reach and its depth range (m). */
  blurOn: boolean;
  blurUv: THREE.Vector2;
  blurRect: THREE.Vector4;
  blurDepth: THREE.Vector2;
  enabled: boolean;
  /** Distance the lens is focused at, m. */
  focusM: number;
  /** Focal length, mm (35 mm equivalent). */
  focalMm: number;
  /**
   * P6: heat shimmer behind the nozzle. The exhaust axis on screen from the nozzle (hazeA, UV) to a
   * point several body lengths back (hazeB, UV), its half-width (UV) and strength (0..1, from thrust).
   */
  hazeK: number;
  hazeA: THREE.Vector2;
  hazeB: THREE.Vector2;
  hazeW: number;
}

/**
 * P6: the last lens pass, in display space. Heat shimmer bends the image along the exhaust behind a
 * burning motor (hot gas refracts the background; strongest at the nozzle and fading downstream),
 * then a lens vignette and faint sensor grain. Shimmer amplitude is a few pixels at most.
 */
class LensFinishPass extends Pass {
  material: THREE.ShaderMaterial;
  quad: FullScreenQuad;
  constructor() {
    super();
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0 },
        uA: { value: new THREE.Vector2() },
        uB: { value: new THREE.Vector2() },
        uW: { value: 0 },
        uK: { value: 0 },
        uAspect: { value: 1 },
        uVig: { value: 0.5 },
        uGrain: { value: 0.035 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float uTime, uW, uK, uAspect, uVig, uGrain; uniform vec2 uA, uB;
        varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec2 uv = vUv;
          if (uK > 0.001) {
            vec2 a = uA * vec2(uAspect, 1.0), b = uB * vec2(uAspect, 1.0), p = uv * vec2(uAspect, 1.0);
            vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
            float d = length(p - (a + ab * t));
            float w = uW * (1.0 + 1.6 * t);
            float m = smoothstep(w, 0.0, d) * (1.0 - 0.75 * t) * uK;
            vec2 q = uv * vec2(uAspect, 1.0) * 140.0;
            vec2 off = vec2(sin(q.y * 1.7 + uTime * 31.0 + sin(q.x * 0.9 + uTime * 7.0)), cos(q.x * 1.3 - uTime * 27.0)) * 0.0016 * m;
            uv += off;
          }
          vec4 c = texture2D(tDiffuse, uv);
          vec2 v = vUv - 0.5; float vig = 1.0 - uVig * smoothstep(0.32, 0.86, length(v * vec2(uAspect * 0.85, 1.0)));
          c.rgb *= vig;
          c.rgb += (h(vUv * 991.0 + fract(uTime)) - 0.5) * uGrain;
          gl_FragColor = c;
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  override dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}

/**
 * P2-6: thin-lens depth of field from the scene's own (logarithmic) depth buffer. The blur of each
 * pixel is its circle of confusion at f/2.8, gathered over a 24-tap disc; samples nearer the lens
 * than the pixel count only as far as their own blur reaches, so sharp edges do not bleed.
 */
class DepthOfFieldPass extends Pass {
  readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;
  scenePass: DepthRenderPass | null = null;
  constructor() {
    super();
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        logFar: { value: 1 },
        focusM: { value: 50 },
        focalM: { value: 0.05 },
        fNumber: { value: CLOSE_F_NUMBER },
        sensorM: { value: SENSOR_HEIGHT_MM / 1000 },
        maxFrac: { value: MAX_COC_FRACTION },
        resolution: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float logFar, focusM, focalM, fNumber, sensorM, maxFrac;
        uniform vec2 resolution;
        varying vec2 vUv;
        // Logarithmic depth buffer: d = log2(1 + z) / log2(far + 1).
        float depthAt(vec2 uv) { return exp2(texture2D(tDepth, uv).x * logFar) - 1.0; }
        float cocPx(float z) {
          float c = (focalM * focalM / (fNumber * max(focusM - focalM, 1e-3))) * abs(z - focusM) / max(z, 1e-3);
          return min(c / sensorM * resolution.y, maxFrac * resolution.y);
        }
        void main() {
          float z0 = depthAt(vUv);
          float c0 = cocPx(z0);
          vec4 base = texture2D(tDiffuse, vUv);
          if (c0 < 0.5) { gl_FragColor = base; return; }
          vec3 acc = base.rgb;
          float wsum = 1.0;
          const float GA = 2.39996323;
          for (int i = 0; i < 24; i++) {
            float fi = float(i) + 0.5;
            float r = sqrt(fi / 24.0) * c0;
            vec2 off = vec2(cos(fi * GA), sin(fi * GA)) * r / resolution;
            vec2 uv = vUv + off;
            float zi = depthAt(uv);
            float ci = cocPx(zi);
            // A sample behind the pixel contributes over the pixel's own blur; one in front only
            // as far as its own blur spreads.
            float reach = zi < z0 ? ci : c0;
            float w = smoothstep(r - 1.0, r + 1.0, reach);
            acc += texture2D(tDiffuse, uv).rgb * w;
            wsum += w;
          }
          gl_FragColor = vec4(acc / wsum, base.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  override setSize(width: number, height: number) {
    this.material.uniforms.resolution!.value.set(width, height);
  }
  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    this.material.uniforms.tDepth!.value = this.scenePass?.depth ?? readBuffer.depthTexture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  override dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}

/** The scene render, remembering the depth texture it drew into for the passes after it (P2-6). */
class DepthRenderPass extends RenderPass {
  depth: THREE.DepthTexture | null = null;
  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget, deltaTime: number, maskActive: boolean) {
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    this.depth = readBuffer.depthTexture;
  }
}

/**
 * P2-6: motion blur on the missile. A pixel shows the missile for the fraction of the shutter the
 * missile covered it: samples along the streak that land on the missile (by depth) give that
 * fraction and colour; the rest give the background. Only pixels near the missile are touched.
 */
class MissileBlurPass extends Pass {
  readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;
  constructor(private readonly scenePass: DepthRenderPass) {
    super();
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        logFar: { value: 1 },
        blur: { value: new THREE.Vector2() },
        rect: { value: new THREE.Vector4() },
        zRange: { value: new THREE.Vector2() },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float logFar;
        uniform vec2 blur;
        uniform vec4 rect;
        uniform vec2 zRange;
        varying vec2 vUv;
        float depthAt(vec2 uv) { return exp2(texture2D(tDepth, uv).x * logFar) - 1.0; }
        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          if (vUv.x < rect.x || vUv.y < rect.y || vUv.x > rect.z || vUv.y > rect.w) { gl_FragColor = base; return; }
          vec3 hit = vec3(0.0);
          vec3 miss = vec3(0.0);
          float nh = 0.0;
          const int N = 16;
          for (int i = 0; i < N; i++) {
            vec2 uv = vUv + blur * ((float(i) + 0.5) / float(N));
            float z = depthAt(uv);
            vec3 c = texture2D(tDiffuse, uv).rgb;
            if (z > zRange.x && z < zRange.y) { hit += c; nh += 1.0; } else { miss += c; }
          }
          float nm = float(N) - nh;
          vec3 bg = nm > 0.0 ? miss / nm : base.rgb;
          vec3 fg = nh > 0.0 ? hit / nh : base.rgb;
          gl_FragColor = vec4(mix(bg, fg, nh / float(N)), base.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    this.material.uniforms.tDepth!.value = this.scenePass.depth;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  override dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}

/** Bloom on the hot exhaust (HDR render, then tone mapping in the output pass); P2-6 depth of field and missile motion blur. */
function CinematicEffects({ timeOfDay, lens, msaa = 4 }: { timeOfDay: TimeOfDay; lens: React.MutableRefObject<LensState>; msaa?: number }) {
  const { gl, scene, camera, size } = useThree();
  const fx = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Math.min(msaa, gl.capabilities.maxSamples) });
    target.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
    const composer = new EffectComposer(gl, target);
    const scenePass = new DepthRenderPass(scene, camera);
    composer.addPass(scenePass);
    const mblur = new MissileBlurPass(scenePass);
    mblur.enabled = false;
    composer.addPass(mblur);
    const dof = new DepthOfFieldPass();
    dof.scenePass = scenePass;
    dof.enabled = false;
    composer.addPass(dof);
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.55, 1.1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const finish = new LensFinishPass();
    composer.addPass(finish);
    return { composer, bloom, dof, mblur, finish };
  }, [gl, scene, camera, msaa]);
  useEffect(() => {
    fx.composer.setPixelRatio(gl.getPixelRatio());
    fx.composer.setSize(size.width, size.height);
  }, [fx, gl, size.width, size.height]);
  useEffect(() => {
    const b = BLOOM[timeOfDay];
    fx.bloom.strength = b.strength;
    fx.bloom.radius = b.radius;
    fx.bloom.threshold = b.threshold;
  }, [fx, timeOfDay]);
  useEffect(
    () => () => {
      fx.bloom.dispose();
      fx.dof.dispose();
      fx.mblur.dispose();
      fx.finish.dispose();
      fx.composer.dispose();
    },
    [fx]
  );
  // P2-11: the depth pre-pass for soft smoke (solid geometry only, half resolution).
  const soft = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
    rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
    const mat = new THREE.MeshBasicMaterial({ colorWrite: false });
    return { rt, mat, hidden: [] as THREE.Object3D[] };
  }, []);
  useEffect(() => {
    const pr = gl.getPixelRatio();
    soft.rt.setSize(Math.max(1, Math.round((size.width * pr) / 2)), Math.max(1, Math.round((size.height * pr) / 2)));
  }, [soft, gl, size.width, size.height]);
  useEffect(
    () => () => {
      SOFT_UNIFORMS.uSoftOn.value = 0;
      SOFT_UNIFORMS.tSceneDepth.value = null;
      soft.rt.depthTexture?.dispose();
      soft.rt.dispose();
      soft.mat.dispose();
    },
    [soft]
  );
  useFrame((_, delta) => {
    const l = lens.current;
    const cam = camera as THREE.PerspectiveCamera;
    {
      // Hide everything that does not write depth (smoke, glare, labels, lines, plume, foam), render
      // the rest depth-only, then restore. Shadows are not re-rendered for this pass.
      const hidden = soft.hidden;
      hidden.length = 0;
      scene.traverseVisible((o) => {
        const any = o as THREE.Object3D & { isPoints?: boolean; isSprite?: boolean; isLine?: boolean; isLine2?: boolean; isLineSegments2?: boolean; material?: THREE.Material | THREE.Material[] };
        const m = any.material;
        const noDepth = Array.isArray(m) ? m.every((x) => !x.depthWrite) : m ? !m.depthWrite : false;
        if (any.isPoints || any.isSprite || any.isLine || any.isLine2 || any.isLineSegments2 || noDepth) hidden.push(o);
      });
      for (const o of hidden) o.visible = false;
      const prevOverride = scene.overrideMaterial;
      const prevBg = scene.background;
      const prevShadow = gl.shadowMap.autoUpdate;
      scene.overrideMaterial = soft.mat;
      scene.background = null;
      gl.shadowMap.autoUpdate = false;
      gl.setRenderTarget(soft.rt);
      gl.clear(true, true, false);
      gl.render(scene, cam);
      gl.setRenderTarget(null);
      gl.shadowMap.autoUpdate = prevShadow;
      scene.background = prevBg;
      scene.overrideMaterial = prevOverride;
      for (const o of hidden) o.visible = true;
      SOFT_UNIFORMS.tSceneDepth.value = soft.rt.depthTexture;
      SOFT_UNIFORMS.uDepthRes.value.set(size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
      SOFT_UNIFORMS.uSoftLogFar.value = Math.log2(cam.far + 1);
      SOFT_UNIFORMS.uSoftOn.value = 1;
    }
    fx.dof.enabled = l.enabled;
    const u = fx.dof.material.uniforms;
    u.focusM!.value = l.focusM;
    u.focalM!.value = l.focalMm / 1000;
    u.logFar!.value = Math.log2(cam.far + 1);
    fx.mblur.enabled = l.blurOn;
    const b = fx.mblur.material.uniforms;
    b.blur!.value.copy(l.blurUv);
    b.rect!.value.copy(l.blurRect);
    b.zRange!.value.copy(l.blurDepth);
    b.logFar!.value = u.logFar!.value;
    const f = fx.finish.material.uniforms;
    f.uTime!.value += delta;
    f.uAspect!.value = size.width / Math.max(1, size.height);
    f.uK!.value = l.hazeK;
    f.uA!.value.copy(l.hazeA);
    f.uB!.value.copy(l.hazeB);
    f.uW!.value = l.hazeW;
    f.uVig!.value = timeOfDay === "night" ? 0.42 : 0.5;
    fx.composer.render(delta);
  }, 1);
  return null;
}

interface Prepared {
  launchH: number;
  ribbon: THREE.BufferGeometry;
  cloud: THREE.BufferGeometry;
  /** Realism v2: billowing trail puffs along the powered path. */
  trail: THREE.BufferGeometry;
  /** End of powered flight (s) and the centre and radius of the powered path, for the wide trail shot. */
  burnEnd: number;
  trailCenter: THREE.Vector3;
  trailRadius: number;
  path: THREE.Vector3[];
  apogee: THREE.Vector3;
  end: THREE.Vector3;
  ignitionT: number;
  separationT: number | null;
  maxThrust: number;
  extent: number;
  apogeeM: number;
}

/**
 * Trail puff spacing by quality: at most `spacingD` body diameters apart along the path (so a fast
 * sustainer leaves as dense a column as a slow boost), at least `perS` puffs per second (dense
 * smoke near the pad while the missile is still slow), capped at `max` puffs per flight.
 */
const TRAIL_RATE: Record<GraphicsQuality, { perS: number; spacingD: number; minSpacingM: number; max: number }> = {
  ultra: TIERS.ultra.trail,
  cinematic: TIERS.cinematic.trail,
  standard: TIERS.standard.trail,
};

function buildTrail(flight: FlightSolution, launchH: number, dims: MissileDims, ignitionT: number, burnEnd: number, maxThrust: number, quality: GraphicsQuality, sig: LaunchSignature | null = null): THREE.BufferGeometry {
  const rate = TRAIL_RATE[quality];
  // Emission times: a puff whenever the missile has moved `ds` metres or `1/perS` seconds passed.
  const posAt = (t: number) => {
    const s = sampleFlight(flight, t);
    return [s.s, s.h] as const;
  };
  let pathLen = 0;
  {
    let [x0, y0] = posAt(ignitionT);
    for (let t = ignitionT + 0.05; t <= burnEnd; t += 0.05) {
      const [x, y] = posAt(t);
      pathLen += Math.hypot(x - x0, y - y0);
      x0 = x;
      y0 = y;
    }
  }
  const span = Math.max(0.1, burnEnd - ignitionT);
  let ds = Math.max(rate.minSpacingM, dims.d * rate.spacingD);
  let minDt = 1 / rate.perS;
  const estimate = pathLen / ds + span * rate.perS * 0.3;
  if (estimate > rate.max) {
    ds *= estimate / rate.max;
    minDt *= estimate / rate.max;
  }
  const times: number[] = [];
  {
    let lastT = ignitionT;
    let [lx, ly] = posAt(ignitionT);
    times.push(ignitionT);
    for (let t = ignitionT + 0.002; t <= burnEnd && times.length < rate.max; t += 0.002) {
      const [x, y] = posAt(t);
      if (Math.hypot(x - lx, y - ly) >= ds || t - lastT >= minDt) {
        times.push(t);
        lastT = t;
        lx = x;
        ly = y;
      }
    }
  }
  const n = Math.max(2, times.length);
  const cp = new Float32Array(n * 3);
  const cb = new Float32Array(n);
  const cs = new Float32Array(n);
  const cv = new Float32Array(n * 3);
  const cl = new Float32Array(n);
  const cz = new Float32Array(n);
  const ck = new Float32Array(n);
  const co = new Float32Array(n * 3);
  const base0 = Math.max(0.9, dims.d * 4.2);
  for (let i = 0; i < n; i++) {
    const t = times[Math.min(i, times.length - 1)]!;
    const s = sampleFlight(flight, t);
    const g = (s.gammaDeg * Math.PI) / 180;
    const dx = Math.cos(g);
    const dy = Math.sin(g);
    // Born just behind the nozzle; the exhaust pushes it back along the path and out sideways.
    const back = dims.L * 0.3 + dims.d * 3;
    cp.set([s.s - dx * back, s.h + launchH - dy * back, 0], i * 3);
    const ang = hash(i + 1300) * Math.PI * 2;
    const out = (1.2 + 3.5 * hash(i + 1700)) * Math.max(1, dims.d * 4);
    // A unit vector perpendicular to the path in the vertical plane, plus the z axis.
    const px = -dy;
    const py = dx;
    cv.set([px * Math.cos(ang) * out - dx * 6, py * Math.cos(ang) * out - dy * 6, Math.sin(ang) * out], i * 3);
    // Unit direction the puff is pushed out from the trail axis (for column self-shadowing).
    co.set([px * Math.cos(ang), py * Math.cos(ang), Math.sin(ang)], i * 3);
    cb[i] = t;
    cs[i] = hash(i + 2100);
    cl[i] = 140 + 80 * hash(i + 2500);
    const k = s.thrust > 0 ? 0.62 + 0.38 * Math.min(1, s.thrust / maxThrust) : 0;
    // P3: the sustain phase's smoke relative to the boost (a ramjet's faint haze, an upper stage).
    ck[i] = k * (sig ? smokeRatio(sig, s.phase, "trailK") : 1);
    cz[i] = base0 * (0.7 + 0.6 * k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  g.setAttribute("aBirth", new THREE.BufferAttribute(cb, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
  g.setAttribute("aVel", new THREE.BufferAttribute(cv, 3));
  g.setAttribute("aLife", new THREE.BufferAttribute(cl, 1));
  g.setAttribute("aSize", new THREE.BufferAttribute(cz, 1));
  g.setAttribute("aK", new THREE.BufferAttribute(ck, 1));
  g.setAttribute("aOut", new THREE.BufferAttribute(co, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2e6);
  return g;
}

function prepare(flight: FlightSolution, platform: LaunchPlatform, dims: MissileDims, quality: GraphicsQuality = "standard", sig: LaunchSignature | null = null): Prepared {
  const samples = flight.samples;
  // The flight model starts 2 m above its launch point. Other launchers are built around that; the
  // shoulder operator's tube is not, so the round would float 2 m above it (P2-6, seen in the new
  // close shot). Lower the shoulder frame so the round starts in the tube.
  const launchH = LAUNCH_HEIGHT[platform] - (platform === "shoulder" ? samples[0]?.h ?? 0 : 0);
  const ignitionT = flight.events.find((e) => e.key === "ignition")?.t ?? 0;
  const separationT = flight.events.find((e) => e.key === "separation")?.t ?? null;
  const maxThrust = Math.max(1, ...samples.map((s) => s.thrust));
  const pos = (s: { s: number; h: number }) => new THREE.Vector3(s.s, s.h + launchH, 0);

  // Ribbon points every 0.02 s in powered flight.
  const pts: Array<{ p: THREE.Vector3; t: number; k: number }> = [];
  const burnEnd = samples.reduce((m, s) => (s.thrust > 0 ? s.t : m), 0);
  for (let t = ignitionT; t <= burnEnd + 0.4; t += 0.02) {
    const s = sampleFlight(flight, t);
    const k = (s.thrust > 0 ? 0.55 + 0.45 * Math.min(1, s.thrust / maxThrust) : 0) * (sig ? smokeRatio(sig, s.phase, "ribbonK") : 1);
    pts.push({ p: pos(s), t, k });
  }
  const n = Math.max(2, pts.length);
  const position = new Float32Array(n * 2 * 3);
  const tangent = new Float32Array(n * 2 * 3);
  const side = new Float32Array(n * 2);
  const birth = new Float32Array(n * 2);
  const intensity = new Float32Array(n * 2);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!.p;
    const b = pts[Math.min(pts.length - 1, i + 1)]!.p;
    const tg = new THREE.Vector3().subVectors(b, a);
    if (tg.lengthSq() < 1e-8) tg.set(0, 1, 0);
    tg.normalize();
    for (let j = 0; j < 2; j++) {
      const v = i * 2 + j;
      position.set([pts[i]!.p.x, pts[i]!.p.y, pts[i]!.p.z], v * 3);
      tangent.set([tg.x, tg.y, tg.z], v * 3);
      side[v] = j === 0 ? -1 : 1;
      birth[v] = pts[i]!.t;
      intensity[v] = pts[i]!.k;
    }
  }
  const index: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute("position", new THREE.BufferAttribute(position, 3));
  ribbon.setAttribute("aTangent", new THREE.BufferAttribute(tangent, 3));
  ribbon.setAttribute("aSide", new THREE.BufferAttribute(side, 1));
  ribbon.setAttribute("aBirth", new THREE.BufferAttribute(birth, 1));
  ribbon.setAttribute("aIntensity", new THREE.BufferAttribute(intensity, 1));
  ribbon.setIndex(index);
  ribbon.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2e6);

  // Launch cloud: ejection puff (cold/soft), ignition blast, trailing puffs and (Slice S5) a
  // ground-hugging cloud where the exhaust meets the ground. All deterministic in time.
  const ignitionHeight = sampleFlight(flight, ignitionT).h + launchH;
  // Exhaust reaches the ground when the motor lights within ~30 m of it (land launches only).
  const groundCloud = groundCloudApplies(platform, ignitionHeight) ? GROUND_CLOUD_COUNT : 0;
  // P2-2: gas vented through a ship cell's uptake while the motor burns.
  const uptake = platform === "vertical_naval" ? 160 : 0;
  const N = 1100 + groundCloud + uptake;
  // Direction of flight on the launcher, for the shoulder-launch backblast.
  const g0 = (sampleFlight(flight, 0).gammaDeg * Math.PI) / 180;
  const fdx = Math.cos(g0);
  const fdy = Math.sin(g0);
  const shoulder = platform === "shoulder";
  const blastT = flight.vehicle.launchMode === "hot" ? ignitionT : 0;
  const cp = new Float32Array(N * 3);
  const cb = new Float32Array(N);
  const cs = new Float32Array(N);
  const cv = new Float32Array(N * 3);
  const cl = new Float32Array(N);
  const cu = new Float32Array(N);
  const cz = new Float32Array(N);
  const scale = Math.max(1, dims.L / 4);
  for (let i = 0; i < N; i++) {
    const r1 = hash(i);
    const r2 = hash(i + 101);
    const r3 = hash(i + 202);
    cs[i] = hash(i + 303);
    let t: number;
    let base: THREE.Vector3;
    let vx: number;
    let vy: number;
    let vz: number;
    cl[i] = 22 * (0.6 + 0.8 * cs[i]!);
    cu[i] = 0.35;
    cz[i] = 1;
    if (i >= 1100 + groundCloud) {
      // Uptake efflux: a column of motor gas rising beside the cell, from ignition for about a second.
      t = ignitionT + r1 * 1.1;
      base = new THREE.Vector3((r2 - 0.5) * 0.9, launchH - 0.2, 0.95 + (r3 - 0.5) * 0.3);
      vx = (hash(i + 505) - 0.5) * 4;
      vy = 14 + 14 * r3;
      vz = 2 + (hash(i + 606) - 0.5) * 4;
      cl[i] = 7 + 6 * cs[i]!;
      cu[i] = 0.6;
      cz[i] = 1.2;
    } else if (shoulder && i < 700) {
      // Shoulder launch: the ejection charge's small puff at the muzzle (first 90) and the backblast
      // cone thrown out of the rear of the tube (the rest), instead of one round cloud.
      const tubeL = Math.max(1.2, dims.L * 1.05);
      if (i < 90) {
        t = blastT + r1 * 0.12;
        base = new THREE.Vector3(fdx * 0.3, launchH + fdy * 0.3, 0);
        vx = fdx * (3 + 5 * r3) + (r2 - 0.5) * 2;
        vy = fdy * (3 + 5 * r3) + (hash(i + 707) - 0.5) * 2;
        vz = (hash(i + 808) - 0.5) * 2;
        cl[i] = 3 + 3 * cs[i]!;
        cz[i] = 0.6;
      } else {
        t = blastT + r1 * 0.25;
        base = new THREE.Vector3(-fdx * tubeL, launchH - fdy * tubeL, 0);
        const cone = 0.35 * (r2 - 0.5) * 2;
        // A backblast leaves the tube as a fast jet (tens of metres in a fraction of a second).
        const sp = 40 + 70 * r3;
        const bx = -fdx * Math.cos(cone) + fdy * Math.sin(cone);
        const by = -fdy * Math.cos(cone) - fdx * Math.sin(cone);
        vx = bx * sp;
        // The tube points up, so its backblast aims into the ground: there it spreads along the
        // ground and lifts slightly, instead of passing through it.
        vy = by >= 0 ? by * sp : -by * sp * 0.12;
        vz = (hash(i + 909) - 0.5) * sp * (by >= 0 ? 0.6 : 1.1);
        cl[i] = 2.5 + 3 * cs[i]!;
        cu[i] = 0.25;
        cz[i] = 0.9;
      }
    } else if (i >= 1100) {
      // Ground cloud: born under the launcher as the motor lights, pushed outwards along the
      // ground, little lift, and it lingers. Closer ignition throws a thicker cloud.
      const near = 1 - Math.min(1, Math.max(0, ignitionHeight - 2) / 28);
      t = ignitionT + r1 * 1.4;
      const ang = r2 * Math.PI * 2;
      base = new THREE.Vector3(Math.cos(ang) * 1.5, 0.7 + r3 * 0.8, Math.sin(ang) * 1.5);
      const sp = (8 + 20 * r3) * scale * (0.5 + 0.5 * near);
      vx = Math.cos(ang) * sp;
      vy = 0.2 + 0.9 * r1;
      vz = Math.sin(ang) * sp;
      cl[i] = (30 + 25 * cs[i]!) * (0.6 + 0.4 * near);
      cu[i] = 0.1;
      cz[i] = 1.7;
    } else if (i < 260 && flight.vehicle.launchMode !== "hot") {
      t = r1 * 0.35;
      base = new THREE.Vector3(0, launchH + 0.5, 0);
      const ang = r2 * Math.PI * 2;
      vx = Math.cos(ang) * (2 + 5 * r3) * scale;
      vy = (4 + 8 * r1) * scale;
      vz = Math.sin(ang) * (2 + 5 * r3) * scale;
    } else if (i < 700) {
      t = ignitionT + r1 * 0.9;
      const s = sampleFlight(flight, t);
      base = pos(s);
      const ang = r2 * Math.PI * 2;
      const ground = platform === "vertical_naval" || platform === "inclined_naval" ? 0.4 : 1;
      vx = Math.cos(ang) * (6 + 16 * r3) * scale * ground;
      vy = (0.5 + 3 * r1) * scale;
      vz = Math.sin(ang) * (6 + 16 * r3) * scale * ground;
      // Realism v2: larger blast puffs overlap into one billowing cloud instead of separate balls.
      cz[i] = 1.9;
    } else {
      t = ignitionT + 0.3 + r1 * 4.2;
      const s = sampleFlight(flight, t);
      base = pos(s);
      vx = (r2 - 0.5) * 3;
      vy = (r3 - 0.3) * 2;
      vz = (hash(i + 404) - 0.5) * 3;
      cz[i] = 1.5;
    }
    cp.set([base.x, base.y, base.z], i * 3);
    cv.set([vx, vy, vz], i * 3);
    cb[i] = t;
  }
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  cloud.setAttribute("aBirth", new THREE.BufferAttribute(cb, 1));
  cloud.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
  cloud.setAttribute("aVel", new THREE.BufferAttribute(cv, 3));
  cloud.setAttribute("aLife", new THREE.BufferAttribute(cl, 1));
  cloud.setAttribute("aBuoy", new THREE.BufferAttribute(cu, 1));
  cloud.setAttribute("aSize", new THREE.BufferAttribute(cz, 1));
  cloud.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2e6);

  const step = Math.max(1, Math.floor(samples.length / 600));
  const path = samples.filter((_, i) => i % step === 0).map(pos);
  const apogeeSample = samples.reduce((m, s) => (s.h > m.h ? s : m), samples[0]!);
  return {
    launchH,
    ribbon,
    cloud,
    trail: buildTrail(flight, launchH, dims, ignitionT, burnEnd, maxThrust, quality, sig),
    burnEnd,
    ...(() => {
      const box = new THREE.Box3();
      for (const p of pts) box.expandByPoint(p.p);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      return { trailCenter: sphere.center, trailRadius: Math.max(50, sphere.radius) };
    })(),
    path,
    apogee: pos(apogeeSample),
    end: pos(samples[samples.length - 1]!),
    ignitionT,
    separationT,
    maxThrust,
    extent: Math.max(1, flight.endRangeM),
    apogeeM: Math.max(1, flight.apogeeM),
  };
}

/* -------------------------------------------------------------------------------------------- */
/* P2-10: illustrative intercept effects                                                          */
/* -------------------------------------------------------------------------------------------- */

// Hot fragments thrown out by the burst: fast, slowed by drag, falling, cooling from white to
// orange and gone within a second. A visual effect, not a fragment pattern.
const sparkVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aVel;
  attribute float aSeed;
  uniform float uTau;
  uniform float uScale;
  uniform float uMinPx;
  varying float vA;
  varying float vHot;
  void main() {
    float a = max(uTau, 0.0);
    float life = 0.35 + 0.65 * aSeed;
    float alive = step(0.0, uTau) * step(a, life);
    vec3 p = position + aVel * (1.0 - exp(-a * 2.2)) / 2.2 + vec3(0.0, -4.9 * a * a, 0.0);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = (0.5 + 0.9 * aSeed) * uScale / max(0.5, -mv.z);
    gl_PointSize = alive * max(px, uMinPx);
    vA = alive * (1.0 - a / life);
    vHot = 1.0 - smoothstep(0.0, 0.3, a);
    #include <logdepthbuf_vertex>
  }
`;

const sparkFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying float vA;
  varying float vHot;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    float core = exp(-r * r * 5.0);
    vec3 col = mix(vec3(1.0, 0.5, 0.15), vec3(1.0, 0.95, 0.82), vHot);
    gl_FragColor = vec4(col * core * vA * 2.2, 1.0);
  }
`;

interface InterceptFx {
  /** Burst smoke: dark puffs born at the meeting point (cloud shader; young puffs glow orange). */
  burst: THREE.BufferGeometry;
  /** Smoke and fire behind each falling airframe piece (trail shader). */
  debrisSmoke: THREE.BufferGeometry;
  sparks: THREE.BufferGeometry;
  pieces: ReturnType<typeof debrisPieces>;
  /** Burst size scale from the round's diameter (visual only). */
  scale: number;
}

function sphereUnit(a: number, b: number): THREE.Vector3 {
  const z = 2 * a - 1;
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  return new THREE.Vector3(r * Math.cos(2 * Math.PI * b), z, r * Math.sin(2 * Math.PI * b));
}

function buildInterceptFx(plan: InterceptPlan, dims: MissileDims): InterceptFx {
  const sc = THREE.MathUtils.clamp(dims.d * 5, 0.7, 2.4);
  const hit = new THREE.Vector3(...plan.hit);
  const tv = new THREE.Vector3(...plan.targetDir).multiplyScalar(plan.targetSpeed);
  const pieces = debrisPieces(plan, TARGET_PIECES.length, 90);

  // Burst smoke.
  const N = 240;
  const cp = new Float32Array(N * 3);
  const cb = new Float32Array(N);
  const cs = new Float32Array(N);
  const cv = new Float32Array(N * 3);
  const cl = new Float32Array(N);
  const cu = new Float32Array(N);
  const cz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const d = sphereUnit(hash(i + 3100), hash(i + 3200));
    const r = hash(i + 3300);
    // A dense ball: puffs packed close and large enough to overlap into one billowing mass, with
    // a few faster ones that push lumps out of its edge.
    const late = i >= 200;
    // Puffs 130-199 push out along six lobes, so the ball has an irregular, billowing outline.
    if (i >= 130 && !late) {
      const lobe = Math.floor(hash(i + 3600) * 6);
      d.copy(sphereUnit(hash(lobe + 3700), hash(lobe + 3800))).add(sphereUnit(hash(i + 3900), hash(i + 4000)).multiplyScalar(0.35)).normalize();
    }
    cb[i] = plan.tHit + (late ? 0.1 + r * 0.6 : r * 0.05);
    const p = hit.clone().addScaledVector(d, (late ? 4 : 1.2) * sc * Math.cbrt(hash(i + 3400)));
    cp.set([p.x, p.y, p.z], i * 3);
    const sp = (late ? 14 + 16 * r : i >= 130 ? 16 + 12 * r : 4 + 14 * Math.cbrt(r)) * sc;
    const v = d.multiplyScalar(sp).addScaledVector(tv, 0.12);
    cv.set([v.x, v.y, v.z], i * 3);
    cs[i] = hash(i + 3500);
    cl[i] = 26 + 24 * cs[i]!;
    cu[i] = 0.4;
    cz[i] = (late ? 3.2 : 4.2 + 2.2 * r) * sc;
  }
  const burst = new THREE.BufferGeometry();
  burst.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  burst.setAttribute("aBirth", new THREE.BufferAttribute(cb, 1));
  burst.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
  burst.setAttribute("aVel", new THREE.BufferAttribute(cv, 3));
  burst.setAttribute("aLife", new THREE.BufferAttribute(cl, 1));
  burst.setAttribute("aBuoy", new THREE.BufferAttribute(cu, 1));
  burst.setAttribute("aSize", new THREE.BufferAttribute(cz, 1));
  burst.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e6);

  // Smoke behind each burning airframe piece, emitted along its fall (14 puffs a second, 11 s).
  const rows: number[][] = [];
  const pos: [number, number, number] = [0, 0, 0];
  pieces.big.forEach((piece, j) => {
    for (let k = 0; k < 11 * 14; k++) {
      const tau = k / 14;
      debrisPosition(plan, piece, tau, pos);
      if (pos[1] <= 0.4) break;
      const seed = hash(j * 1000 + k + 4100);
      const burn = Math.max(0.15, 1 - tau / 9);
      const o = sphereUnit(hash(j * 1000 + k + 4200), hash(j * 1000 + k + 4300));
      rows.push([pos[0], pos[1], pos[2], plan.tHit + tau, seed, o.x * 1.5, o.y * 1.5 + 0.5, o.z * 1.5, 16 + 12 * seed, (0.7 + 0.9 * burn) * (j < 2 ? 1.2 : 0.8), 0.9 * burn, o.x, o.y, o.z]);
    }
  });
  const m = Math.max(1, rows.length);
  const dp = new Float32Array(m * 3);
  const db = new Float32Array(m);
  const ds = new Float32Array(m);
  const dv = new Float32Array(m * 3);
  const dl = new Float32Array(m);
  const dz = new Float32Array(m);
  const dk = new Float32Array(m);
  const dO = new Float32Array(m * 3);
  rows.forEach((r, i) => {
    dp.set([r[0]!, r[1]!, r[2]!], i * 3);
    db[i] = r[3]!;
    ds[i] = r[4]!;
    dv.set([r[5]!, r[6]!, r[7]!], i * 3);
    dl[i] = r[8]!;
    dz[i] = r[9]!;
    dk[i] = r[10]!;
    dO.set([r[11]!, r[12]!, r[13]!], i * 3);
  });
  if (rows.length === 0) db[0] = 1e9;
  const debrisSmoke = new THREE.BufferGeometry();
  debrisSmoke.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  debrisSmoke.setAttribute("aBirth", new THREE.BufferAttribute(db, 1));
  debrisSmoke.setAttribute("aSeed", new THREE.BufferAttribute(ds, 1));
  debrisSmoke.setAttribute("aVel", new THREE.BufferAttribute(dv, 3));
  debrisSmoke.setAttribute("aLife", new THREE.BufferAttribute(dl, 1));
  debrisSmoke.setAttribute("aSize", new THREE.BufferAttribute(dz, 1));
  debrisSmoke.setAttribute("aK", new THREE.BufferAttribute(dk, 1));
  debrisSmoke.setAttribute("aOut", new THREE.BufferAttribute(dO, 3));
  debrisSmoke.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e6);

  // Sparks.
  const S = 240;
  const sp = new Float32Array(S * 3);
  const sv = new Float32Array(S * 3);
  const ss = new Float32Array(S);
  for (let i = 0; i < S; i++) {
    sp.set([hit.x, hit.y, hit.z], i * 3);
    const d = sphereUnit(hash(i + 5100), hash(i + 5200));
    const v = d.multiplyScalar((90 + 260 * hash(i + 5300)) * sc).addScaledVector(tv, 0.3);
    sv.set([v.x, v.y, v.z], i * 3);
    ss[i] = hash(i + 5400);
  }
  const sparks = new THREE.BufferGeometry();
  sparks.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sparks.setAttribute("aVel", new THREE.BufferAttribute(sv, 3));
  sparks.setAttribute("aSeed", new THREE.BufferAttribute(ss, 1));
  sparks.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e6);

  return { burst, debrisSmoke, sparks, pieces, scale: sc };
}

/* -------------------------------------------------------------------------------------------- */
/* P2-4: site effects (scorch, dust, heat haze), ship wake and spray, water without visible tiles  */
/* -------------------------------------------------------------------------------------------- */

/** A scorched patch with a ragged edge and radial streaks (alpha texture), drawn once. */
function makeScorchTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - size / 2) / (size / 2);
      const dy = (y - size / 2) / (size / 2);
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      // Ragged edge from a few angular harmonics, streaks thrown out radially.
      const edge = 0.72 + 0.1 * Math.sin(a * 5 + 1.3) + 0.06 * Math.sin(a * 11 + 0.4) + 0.04 * Math.sin(a * 23);
      const streak = 0.5 + 0.5 * Math.sin(a * 37 + Math.sin(a * 7) * 3);
      const body = 1 - THREE.MathUtils.smoothstep(r, edge * 0.55, edge);
      const rays = (1 - THREE.MathUtils.smoothstep(r, edge, edge * 1.35)) * streak * 0.5;
      const alpha = Math.min(1, body + rays) * (0.85 + 0.15 * hash(x * 7.1 + y * 3.3));
      const o = (y * size + x) * 4;
      const tone = 18 + 22 * r;
      img.data[o] = tone;
      img.data[o + 1] = tone * 0.92;
      img.data[o + 2] = tone * 0.85;
      img.data[o + 3] = alpha * 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The wake of a ship under way: a turbulent white wash behind the stern, the two Kelvin arms at
// about 19.5 degrees, and foam that streams aft (time-animated, illustrative).
const wakeVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vW;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
    #include <logdepthbuf_vertex>
  }
`;
const wakeFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float uTime;
  uniform float uStern;
  uniform float uBeam;
  uniform float uSpeed;
  uniform float uNight;
  varying vec2 vW;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * vn(p); p *= 2.07; a *= 0.5; } return v; }
  void main() {
    #include <logdepthbuf_fragment>
    float along = uStern - vW.x;          // metres aft of the stern
    if (along < 0.0) discard;
    float across = abs(vW.y);
    float flow = along + uTime * uSpeed;  // foam streams aft
    float wash = exp(-pow(across / (uBeam * 0.45 + along * 0.035), 2.0));
    float arm = along * 0.354;            // tan(19.5 deg)
    float kelvin = exp(-pow((across - arm - uBeam * 0.5) / (2.0 + along * 0.02), 2.0));
    float foam = fbm(vec2(flow * 0.06, vW.y * 0.25)) * 0.7 + fbm(vec2(flow * 0.21, vW.y * 0.9)) * 0.5;
    float fade = exp(-along / 420.0);
    float a = (wash * 0.85 + kelvin * 0.45) * smoothstep(0.35, 0.85, foam) * fade;
    vec3 col = mix(vec3(0.93, 0.96, 0.98), vec3(0.35, 0.42, 0.5), uNight);
    gl_FragColor = vec4(col, a * 0.8);
  }
`;

/** Broken foam for the bow wave: noise, densest along v = 0 (the hull), fading outwards. */
function makeFoamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const img = g.createImageData(w, h);
  const vn = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const r = (i: number, j: number) => hash(((i % 32) + 32) % 32 + (((j % 32) + 32) % 32) * 57.3);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return (r(xi, yi) * (1 - sx) + r(xi + 1, yi) * sx) * (1 - sy) + (r(xi, yi + 1) * (1 - sx) + r(xi + 1, yi + 1) * sx) * sy;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = vn((x / w) * 32, (y / h) * 8) * 0.6 + vn((x / w) * 96 % 32, (y / h) * 24 % 32) * 0.4;
      const fall = Math.pow(1 - y / (h - 1), 1.6);
      const a = THREE.MathUtils.smoothstep(n, 0.42, 0.78) * fall;
      const o = (y * w + x) * 4;
      // An alpha map is read from the green channel.
      img.data[o] = img.data[o + 1] = img.data[o + 2] = a * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function ShipWake({ arch, nightK, reducedMotion }: { arch: ShipArchetype; nightK: number; reducedMotion: boolean }) {
  const form = useMemo(() => hullForm(arch), [arch]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: wakeVertex,
        fragmentShader: wakeFragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uStern: { value: form.sternX }, uBeam: { value: form.beam }, uSpeed: { value: 7 }, uNight: { value: nightK } },
      }),
    [form, nightK]
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    mat.uniforms.uTime!.value = reducedMotion ? 0 : state.clock.elapsedTime;
  });
  // Bow wave: two foam strips hugging the hull forward of midships.
  const bow = useMemo(() => {
    const pts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const n = 24;
    for (const side of [1, -1]) {
      const base = pts.length / 3;
      for (let i = 0; i <= n; i++) {
        const x = form.bowX - (i / n) * form.length * 0.45;
        const hb = form.halfBeam(x) * (1 - 0.32 * Math.min(1, Math.max(0, ((x - form.sternX) / form.length - 0.55) / 0.45)));
        const w = 1.2 + 1.8 * (i / n);
        pts.push(x, 0.08, side * (hb + 0.05), x, 0.08, side * (hb + w));
        uvs.push((i / n) * 4, 0, (i / n) * 4, 1);
        if (i < n) {
          const a = base + i * 2;
          idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  }, [form]);
  useEffect(() => () => bow.dispose(), [bow]);
  const foam = useMemo(() => makeFoamTexture(), []);
  useEffect(() => () => foam.dispose(), [foam]);
  useFrame((state) => {
    foam.offset.x = reducedMotion ? 0 : -state.clock.elapsedTime * 0.35;
  });
  return (
    <group>
      <mesh position={[form.sternX - 400, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={1} frustumCulled={false}>
        <planeGeometry args={[800, 420]} />
      </mesh>
      <mesh geometry={bow} renderOrder={1}>
        <meshBasicMaterial color={nightK > 0.5 ? "#5b6b7a" : "#eef3f6"} alphaMap={foam} transparent opacity={0.7} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <BowSpray arch={arch} reducedMotion={reducedMotion} />
    </group>
  );
}

// Spray thrown up at the bow: particles cycle on the clock, rise, drift aft and fall back.
const sprayVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aVel;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vA;
  void main() {
    float period = 1.6 + aSeed;
    float a = mod(uTime + aSeed * 7.0, period);
    vec3 p = position + aVel * a + vec3(-7.0 * a, -4.9 * a * a, 0.0);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (0.18 + 0.7 * a) * uScale / max(0.5, -mv.z);
    vA = (1.0 - a / period) * step(0.0, p.y);
    #include <logdepthbuf_vertex>
  }
`;
const sprayFragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying float vA;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 c = gl_PointCoord - 0.5;
    float d = smoothstep(0.5, 0.0, length(c));
    gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), d * vA * 0.16);
  }
`;

function BowSpray({ arch, reducedMotion }: { arch: ShipArchetype; reducedMotion: boolean }) {
  const form = useMemo(() => hullForm(arch), [arch]);
  const { size, camera } = useThree();
  const geo = useMemo(() => {
    const n = 160;
    const p = new Float32Array(n * 3);
    const v = new Float32Array(n * 3);
    const sd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const x = form.bowX - 4 - 10 * hash(i + 8100);
      p.set([x, 0.3, side * (form.halfBeam(x) * 0.8 + 0.4)], i * 3);
      v.set([-2 + 4 * hash(i + 8200), 3 + 5 * hash(i + 8300), side * (2 + 4 * hash(i + 8400))], i * 3);
      sd[i] = hash(i + 8500);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aVel", new THREE.BufferAttribute(v, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e6);
    return g;
  }, [form]);
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: sprayVertex, fragmentShader: sprayFragment, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uScale: { value: 800 } } }),
    []
  );
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame((state) => {
    mat.uniforms.uTime!.value = reducedMotion ? 0.8 : state.clock.elapsedTime;
    // Point sizes are in drawing-buffer pixels: scale by the pixel ratio (P2-7).
    mat.uniforms.uScale!.value = (size.height * state.gl.getPixelRatio()) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
  });
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />;
}

/**
 * P2-4: sea surface whose normal map is sampled twice at different scales and rotations, so the
 * texture's repeat no longer shows as a grid on open water.
 */
function useWaterMaterial(colour: string, roughness: number, normals: THREE.Texture | null, noTile = true): THREE.MeshStandardMaterial {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: colour, roughness, metalness: 0, normalMap: normals, normalScale: new THREE.Vector2(0.3, 0.3) });
    if (!noTile) return m;
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "texture2D( normalMap, vNormalMapUv )",
        "mix(texture2D( normalMap, vNormalMapUv ), texture2D( normalMap, mat2(0.8, -0.6, 0.6, 0.8) * vNormalMapUv * 0.37 + vec2(0.31, 0.17) ), 0.5)"
      );
    };
    m.customProgramCacheKey = () => "water-notile-v1";
    return m;
  }, [colour, roughness, normals, noTile]);
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

/* -------------------------------------------------------------------------------------------- */
/* Labels and ground grid                                                                        */
/* -------------------------------------------------------------------------------------------- */

/** P2-6: labels register here so the scene can keep them out of the action each frame. */
interface LabelEntry {
  sprite: THREE.Sprite;
  aspect: number;
  text: string;
}
const LabelRegistry = React.createContext<Set<LabelEntry> | null>(null);
const LABEL_H = 0.045;
/** On-screen label height in normalised device units: constant, the sprite is scaled with the lens. */
const LABEL_NDC_H = LABEL_H / Math.tan((21 * Math.PI) / 180);

function isShown(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function LabelSprite({ text, position }: { text: string; position: THREE.Vector3 }) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const fontPx = 40;
    ctx.font = `600 ${fontPx}px ui-sans-serif, system-ui, sans-serif`;
    const w = Math.ceil(ctx.measureText(text).width) + 44;
    const h = fontPx + 30;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "rgba(7,26,43,0.84)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f5a04b";
    ctx.fillRect(0, 0, 6, h);
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${fontPx}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 24, h / 2 + 1);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: w / h };
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  const hgt = LABEL_H;
  // A non-attenuated sprite still scales with the lens: under a long lens (narrow field of view)
  // it would fill the frame. Keep it the same size on screen as at the 42 degree default.
  const ref = useRef<THREE.Sprite>(null);
  const registry = React.useContext(LabelRegistry);
  useEffect(() => {
    const sp = ref.current;
    if (!registry || !sp) return;
    const entry: LabelEntry = { sprite: sp, aspect, text };
    registry.add(entry);
    return () => {
      registry.delete(entry);
    };
  }, [registry, aspect, text]);
  useFrame(({ camera }) => {
    // With a registry the scene sizes and places the label after the camera moves (P2-6).
    if (registry) return;
    const sp = ref.current;
    const cam = camera as THREE.PerspectiveCamera;
    if (!sp || !cam.isPerspectiveCamera) return;
    const k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((42 * Math.PI) / 360);
    sp.scale.set(hgt * aspect * k, hgt * k, 1);
  });
  return (
    <sprite ref={ref} position={position} scale={[hgt * aspect, hgt, 1]} center={new THREE.Vector2(0, -0.6)}>
      <spriteMaterial map={texture} transparent depthTest={false} sizeAttenuation={false} opacity={registry ? 0 : 1} />
    </sprite>
  );
}

function GroundGrid({ extent, color }: { extent: number; color: string }) {
  const geo = useMemo(() => {
    const span = Math.min(600_000, Math.max(30_000, extent * 1.6));
    const verts: number[] = [];
    const add = (step: number, reach: number) => {
      for (let v = -reach; v <= reach + span; v += step) verts.push(v, 0.05, -reach, v, 0.05, reach);
      for (let v = -reach; v <= reach; v += step) verts.push(-reach, 0.05, v, span + reach, 0.05, v);
    };
    add(10_000, Math.min(200_000, span * 0.6));
    add(1_000, 8_000);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    return g;
  }, [extent]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={0.35} />
    </lineSegments>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Scene                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/**
 * P2-6: the director's opening shot for each launch method, before it cuts to the missile.
 * Camera position and the height of the frame it holds on the launch point, m.
 */
function launcherShot(platform: LaunchPlatform, L: number, launchH: number, ground: (x: number, z: number) => number, out: THREE.Vector3): number {
  switch (platform) {
    case "shoulder":
      // From the operator's side and a little ahead, clear of the backblast behind the tube.
      out.set(3, launchH + 1.8, 11);
      return 5;
    case "vertical_naval":
      // Off the ship's beam, a little above the deck, holding the cell and the column above it.
      out.set(-70, launchH + 9, 150);
      return 75;
    case "inclined_naval":
      // As for a vertical cell: off the beam, holding the launcher and the ship around it.
      out.set(-55, launchH + 7, 115);
      return 45;
    case "vertical_land":
      // Low on the ground near the launcher, looking up the column.
      out.set(-18, ground(-18, 15) + 1.5, 15);
      return L * 3 + 10;
    case "test_rig":
      // Square to the rail from the side.
      out.set(-4, launchH + 1.5, 26);
      return L * 3 + 8;
    default: {
      // NP-20: a three-quarter rear view through a 50 mm lens, close enough that the launcher and
      // its load fill the frame (a wide shot made the detailed vehicles read as small boxes).
      const frame = Math.max(12, L * 2 + 7);
      const dist = frame / (2 * Math.tan((fovForFocalLength(50) * Math.PI) / 360));
      out.set(-0.72, 0.2, 0.66).normalize().multiplyScalar(dist);
      out.y += launchH;
      out.y = Math.max(out.y, ground(out.x, out.z) + 1.6);
      return frame;
    }
  }
}

/** Screen rectangle (NDC) of a world-space segment, padded; null when part of it is behind the camera. */
function segmentRect(a: THREE.Vector3, b: THREE.Vector3, radiusM: number, cam: THREE.PerspectiveCamera, minPad: number, va: THREE.Vector3, vb: THREE.Vector3): Rect | null {
  va.copy(a).applyMatrix4(cam.matrixWorldInverse);
  vb.copy(b).applyMatrix4(cam.matrixWorldInverse);
  if (va.z > -cam.near && vb.z > -cam.near) return null;
  // Clip a segment that crosses the camera plane to its visible part.
  if (va.z > -cam.near) va.lerp(vb, (va.z + cam.near) / (va.z - vb.z));
  if (vb.z > -cam.near) vb.lerp(va, (vb.z + cam.near) / (vb.z - va.z));
  const nearZ = Math.max(va.z, vb.z);
  const p = cam.projectionMatrix.elements;
  const padR = (radiusM / -nearZ) * p[5]!;
  const ax = va.applyMatrix4(cam.projectionMatrix).x;
  const ay = va.y;
  const bx = vb.applyMatrix4(cam.projectionMatrix).x;
  const by = vb.y;
  const pad = Math.max(minPad, padR);
  const padX = pad / Math.max(0.2, cam.aspect);
  return { x0: Math.min(ax, bx) - padX, x1: Math.max(ax, bx) + padX, y0: Math.min(ay, by) - pad, y1: Math.max(ay, by) + pad };
}

function SceneContent(props: SceneProps) {
  const { flight, platform, sim, hud, cameraMode, showTrace, showSmoke, showLabels, timeOfDay, wind, reducedMotion, documentedLabels, onTick, listener, quality } = props;
  const soft = props.softwareRenderer === true;
  const { camera, gl, size, controls } = useThree();
  const dims: MissileDims = useMemo(
    () => ({ L: flight.vehicle.lengthM, d: flight.vehicle.diameterM, stages: flight.vehicle.boosterSeparates ? 2 : 1 }),
    [flight]
  );
  const signature = props.signature ?? null;
  const forceRig = useForceRig();
  const forceNose = useMemo(() => new THREE.Vector3(), []);
  const prepared = useMemo(() => prepare(flight, platform, dims, quality, signature), [flight, platform, dims, quality, signature]);
  // Slice F11: the round's own exterior. A researched spec without a booster cannot shed one, so a
  // separating round with such a spec falls back to the class-typical two-stage airframe.
  const air = useMemo(() => {
    const own = props.airframe ?? null;
    const usable = own && (dims.stages === 2) === Boolean(own.booster) ? [own] : [];
    return resolveAirframe(specFor(own?.missile_id ?? "flight", fallbackSilhouette(platform, dims.stages), usable), dims.L, dims.d);
  }, [props.airframe, dims, platform]);
  // Slice S1: the launcher painted in the selected service finish (neutral without one).
  const platformPaint = usePlatformPaint(props.finish);
  // P2-2: what happens around this launch, by platform and launch method.
  const choreo: LaunchChoreography = useMemo(
    () =>
      launchChoreography({
        platform,
        method: (air.spec.launch.method as Parameters<typeof launchChoreography>[0]["method"]) ?? null,
        chassis: (props.launcher?.chassis as Parameters<typeof launchChoreography>[0]["chassis"]) ?? null,
        reducedMotion,
      }),
    [platform, air.spec.launch.method, props.launcher?.chassis, reducedMotion]
  );
  const railRef = useRef<THREE.Group>(null);
  const packRef = useRef<THREE.Group>(null);
  const hatchRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const anim = useMemo(() => ({ rail: railRef, pack: packRef, hatch: hatchRef, arm: armRef }), []);
  // Slice F12: a cover pops off the firing canister (canister launches from land launchers).
  const coverRef = useRef<THREE.Mesh>(null);
  // Illustrative dust where the cover lands: a short, deterministic puff driven by simulation time.
  const coverDustRef = useRef<THREE.Mesh>(null);
  const cover = useMemo(() => {
    // P3: every round launched from a closed container blows its cover: canisters on land and at
    // sea, vertical canisters and shoulder tubes (a deck cell's hatch opens instead).
    const method = air.spec.launch.method;
    const show = (method === "canister" || method === "tube" || method === "vertical") && platform !== "test_rig";
    const container = air.spec.launch.container ?? { length: 1.08, diameter: 1.9 };
    const r = Math.max((air.d * container.diameter) / 2, air.maxRadius * 1.15) * 1.02;
    const el = (flight.controls.vertical ? 90 : flight.controls.elevationDeg) * (Math.PI / 180);
    const reach = air.L * container.length - air.nozzle.len - air.L * 0.15;
    const mouth = new THREE.Vector3(Math.cos(el) * reach, PLATFORM_LAUNCH_HEIGHT_M[platform] + Math.sin(el) * reach, 0);
    return { show, r, mouth };
  }, [air, platform, flight]);
  useEffect(
    () => () => {
      prepared.ribbon.dispose();
      prepared.cloud.dispose();
      prepared.trail.dispose();
    },
    [prepared]
  );
  const elevationRad = (flight.controls.vertical ? 90 : flight.controls.elevationDeg) * (Math.PI / 180);
  const naval = platform === "inclined_naval" || platform === "vertical_naval";
  const env: LaunchEnvironment = props.environment ?? (naval ? "naval_deck" : "scrubland");
  const openSea = env === "naval_deck";
  const hasWater = openSea || env === "coastal_range";
  const landEnv: Exclude<LaunchEnvironment, "naval_deck"> = env === "naval_deck" ? "scrubland" : env;
  // Realism slice S4: the coastline lies downrange of a land launcher and behind a ship (R-13: a
  // ship was drawn standing on the sand), and the near-field scenery is drawn for land launches only.
  const shore = naval ? -900 : 250;
  const nearField = !openSea && !naval;
  const sky = SKY[timeOfDay];
  // Realism pass 3: the photographed sky, once loaded, supplies the sun direction and fog colour.
  const { size: canvasSize } = useThree();
  const photoRes: PhotoResolution = photoResolutionFor(quality, canvasSize.width);
  const [photo, setPhoto] = React.useState<{ key: string; info: PhotoSkyInfo | null } | null>(null);
  const photoKey = `${timeOfDay}:${photoRes}`;
  const onPhoto = React.useCallback((info: PhotoSkyInfo | null) => setPhoto({ key: photoKey, info }), [photoKey]);
  const photoInfo = photo && photo.key === photoKey ? photo.info : null;
  const sunDir = useMemo(() => (photoInfo && timeOfDay !== "night" ? photoInfo.sunDir : sunDirection(timeOfDay)), [timeOfDay, photoInfo]);
  const keyDir = useMemo(() => (SKY[timeOfDay].key ? keyDirection(timeOfDay) : sunDir), [timeOfDay, sunDir]);
  const fogColor = photoInfo ? photoInfo.fog : sky.fog;
  const windVec = useMemo(() => new THREE.Vector3(0.6, 0, -0.8).normalize().multiplyScalar(WIND_MS[wind]), [wind]);
  const plumeOuter = useMemo(() => makePlumeMaterial("#fff3d6", "#ff9a3c", "#e0521a"), []);
  const plumeCore = useMemo(() => makePlumeMaterial("#ffffff", "#fff0c8", "#ffb35c"), []);
  // P3: the round's launch signature as colours for its boost and sustain looks, and the moment
  // its flight enters the sustain phase (where a ramjet lights or a second pulse fires).
  const sigFx = useMemo(() => {
    const boost = signature?.boost.plume;
    const sus = signature?.sustain?.plume ?? boost;
    const pair = (a: string | undefined, b: string | undefined, fallback: string): [THREE.Color, THREE.Color] => [new THREE.Color(a ?? fallback), new THREE.Color(b ?? a ?? fallback)];
    return {
      outer: [0, 1, 2].map((i) => pair(boost?.outer[i], sus?.outer[i], DEFAULT_OUTER[i]!)),
      core: [0, 1, 2].map((i) => pair(boost?.core[i], sus?.core[i], DEFAULT_CORE[i]!)),
      light: pair(boost?.light, sus?.light, DEFAULT_EXHAUST_LIGHT),
      sustainT: signature?.sustain ? (flight.samples.find((x) => x.phase === "sustain")?.t ?? null) : null,
      smokeTint: new THREE.Color(signature?.boost.smoke.tint ?? "#ffffff"),
      tintW: signature?.boost.smoke.tintWeight ?? 0,
    };
  }, [signature, flight]);
  const groundTex = useMemo(() => (openSea ? null : makeGroundTexture(landEnv)), [openSea, landEnv]);
  // P2-11: the near scan is tinted halfway towards the far ground; tint the far ground the other
  // half towards the scan (geometric mean) so they meet without the darker strip below the hills.
  const [photoMean, setPhotoMean] = React.useState<THREE.Color | null>(null);
  // P2-18: until the scans arrive, use the scan's recorded average colour, so the stand-in ground
  // already has the photograph's colour instead of a pale grey.
  const expectedMean = useMemo(() => (!soft && !openSea && isPhotoBiome(landEnv) ? new THREE.Color(PHOTO_GROUND[landEnv].mean) : null), [soft, openSea, landEnv]);
  const meanNow = photoMean ?? expectedMean;
  const farTint = useMemo(() => {
    if (!meanNow || !groundTex) return new THREE.Color(1, 1, 1);
    const far = textureMean(groundTex);
    return new THREE.Color(Math.sqrt(meanNow.r / Math.max(0.02, far.r)), Math.sqrt(meanNow.g / Math.max(0.02, far.g)), Math.sqrt(meanNow.b / Math.max(0.02, far.b)));
  }, [meanNow, groundTex]);
  const waterNormals = useMemo(() => (hasWater ? makeWaterNormals() : null), [hasWater]);
  useEffect(
    () => () => {
      plumeOuter.dispose();
      plumeCore.dispose();
    },
    [plumeOuter, plumeCore]
  );
  useEffect(() => () => groundTex?.dispose(), [groundTex]);
  useEffect(() => () => waterNormals?.dispose(), [waterNormals]);

  // Realism v2: billowing trail and nozzle glare.
  const trailMat = useMemo(() => makeTrailMaterial(), []);
  const glareMat = useMemo(() => makeGlareMaterial(), []);
  const glareGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    return g;
  }, []);
  useEffect(
    () => () => {
      trailMat.dispose();
      glareMat.dispose();
      glareGeo.dispose();
    },
    [trailMat, glareMat, glareGeo]
  );
  const ribbonMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ribbonVertex,
        fragmentShader: ribbonFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uWind: { value: new THREE.Vector3() }, uW0: { value: 1 }, uSmoke: { value: new THREE.Color() }, uHead: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uDensity: { value: 1 }, uEmitMax: { value: 1e9 } },
      }),
    []
  );
  const cloudMat = useMemo(
    () =>
      linkSoftUniforms(
        new THREE.ShaderMaterial({
          vertexShader: cloudVertex,
          fragmentShader: cloudFragment,
          transparent: true,
          depthWrite: false,
          uniforms: { uTime: { value: 0 }, uWind: { value: new THREE.Vector3() }, uScale: { value: 1 }, uSmoke: { value: new THREE.Color() }, uDensity: { value: 1 }, uSunView: { value: new THREE.Vector3(0, 1, 0) }, uAmbient: { value: 0.6 }, uDetail: { value: 1 } },
        })
      ),
    []
  );
  useEffect(() => () => {
    ribbonMat.dispose();
    cloudMat.dispose();
  }, [ribbonMat, cloudMat]);
  // P2-17 (audit R-06): the launch-cloud puffs are drawn farthest first through an index buffer
  // re-sorted every frame, and only the live ones are drawn.
  const cloudSort = useMemo(() => {
    const g = prepared.cloud;
    const pos = g.getAttribute("position");
    const n = pos.count;
    const idx = new THREE.BufferAttribute(n < 65535 ? new Uint16Array(n) : new Uint32Array(n), 1);
    idx.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    return {
      n,
      idx,
      scratch: makeSortScratch(n),
      puffs: {
        position: pos.array,
        vel: g.getAttribute("aVel").array,
        birth: g.getAttribute("aBirth").array,
        life: g.getAttribute("aLife").array,
        buoy: g.getAttribute("aBuoy").array,
      },
      wind: [0, 0, 0] as [number, number, number],
      cam: [0, 0, 0] as [number, number, number],
    };
  }, [prepared.cloud]);

  const missileRef = useRef<THREE.Group>(null);
  const boosterRef = useRef<THREE.Group>(null);
  const spentRef = useRef<THREE.Group>(null);
  const plumeRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const lastHud = useRef(-1);
  const look = useRef(new THREE.Vector3(0, 5, 0));
  // P2-20: the chase and onboard cameras ease towards their place in the missile's own frame, so a
  // fast round does not leave them behind; `rel` is the camera's offset from the missile.
  const chaseCam = useRef({ rel: new THREE.Vector3(), active: false });
  // P2-6: labels, the lens for depth of field, motion-blur ghosts and the shake log.
  const labelSet = useMemo(() => new Set<LabelEntry>(), []);
  // P2-6: compile the shaders of everything still hidden (plume, burst, dust, cover...) once the
  // stage is up, so the first frames after ignition do not stall: the shake and the cuts are timed
  // to sim time and a long frame would land them late.
  const { gl: glr, scene: sceneR, camera: camR } = useThree();
  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (cancelled) return;
      const hidden: THREE.Object3D[] = [];
      sceneR.traverse((o) => {
        if (!o.visible) hidden.push(o);
      });
      for (const o of hidden) o.visible = true;
      try {
        glr.compile(sceneR, camR);
      } finally {
        for (const o of hidden) o.visible = false;
      }
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [glr, sceneR, camR, flight, platform]);
  const lensRef = useRef<LensState>({ enabled: false, focusM: 50, focalMm: 50, blurOn: false, blurUv: new THREE.Vector2(), blurRect: new THREE.Vector4(), blurDepth: new THREE.Vector2(), hazeK: 0, hazeA: new THREE.Vector2(), hazeB: new THREE.Vector2(), hazeW: 0 });
  const cine = useMemo(
    () => ({
      va: new THREE.Vector3(),
      vb: new THREE.Vector3(),
      vc: new THREE.Vector3(),
      nose: new THREE.Vector3(),
      tail: new THREE.Vector3(),
      blockers: [] as Rect[],
      truth: [] as Rect[],
      prevNdc: new THREE.Vector3(),
      prevValid: false,
      prevT: 0,
      shakeSeen: new Set<string>(),
      hud: null as Rect | null,
    }),
    []
  );
  // P2-14: the HTML readout panel sits over the canvas, so labels keep clear of it as well. Its
  // rectangle is measured when either element resizes, never inside the frame loop.
  useEffect(() => {
    const canvas = glr.domElement;
    const hud = canvas.closest("section")?.querySelector<HTMLElement>("[data-sim-hud]");
    if (!hud || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const c = canvas.getBoundingClientRect();
      const h = hud.getBoundingClientRect();
      if (c.width < 1 || c.height < 1 || h.width < 1) {
        cine.hud = null;
        return;
      }
      cine.hud = {
        x0: ((h.left - c.left) / c.width) * 2 - 1,
        x1: ((h.right - c.left) / c.width) * 2 - 1,
        y0: 1 - ((h.bottom - c.top) / c.height) * 2,
        y1: 1 - ((h.top - c.top) / c.height) * 2,
      };
    };
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    ro.observe(hud);
    measure();
    return () => {
      ro.disconnect();
      cine.hud = null;
    };
  }, [glr, cine]);
  const tmp = useMemo(() => ({ dir: new THREE.Vector3(), pos: new THREE.Vector3(), cam: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion() }), []);

  // P2-10: illustrative intercept. The target, burst and debris are visual effects scripted onto
  // the modelled fly-out (domain/intercept-demo.ts); no guidance or engagement is modelled.
  const plan = props.intercept ?? null;
  const fx = useMemo(() => (plan ? buildInterceptFx(plan, dims) : null), [plan, dims]);
  useEffect(
    () => () => {
      fx?.burst.dispose();
      fx?.debrisSmoke.dispose();
      fx?.sparks.dispose();
    },
    [fx]
  );
  const burstMat = useMemo(() => {
    const mat = cloudMat.clone();
    mat.uniforms = THREE.UniformsUtils.clone(cloudMat.uniforms);
    linkSoftUniforms(mat);
    (mat.uniforms.uSmoke!.value as THREE.Color).set("#4a4642");
    return mat;
  }, [cloudMat]);
  const debrisSmokeMat = useMemo(() => {
    const mat = makeTrailMaterial();
    (mat.uniforms.uSmoke!.value as THREE.Color).set("#57524c");
    return mat;
  }, []);
  const sparkMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: sparkVertex,
        fragmentShader: sparkFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTau: { value: -1 }, uScale: { value: 800 }, uMinPx: { value: 2 } },
      }),
    []
  );
  const flashMat = useMemo(() => {
    const mat = makeGlareMaterial();
    (mat.uniforms.uColor!.value as THREE.Color).set("#ffcf8a");
    return mat;
  }, []);
  const targetGlowMat = useMemo(() => {
    const mat = makeGlareMaterial();
    (mat.uniforms.uColor!.value as THREE.Color).set("#ff9a4a");
    return mat;
  }, []);
  useEffect(
    () => () => {
      burstMat.dispose();
      debrisSmokeMat.dispose();
      sparkMat.dispose();
      flashMat.dispose();
      targetGlowMat.dispose();
    },
    [burstMat, debrisSmokeMat, sparkMat, flashMat, targetGlowMat]
  );
  const flashGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(plan ? plan.hit : [0, 0, 0]), 3));
    return g;
  }, [plan]);
  useEffect(() => () => flashGeo.dispose(), [flashGeo]);
  const targetRoot = useRef<THREE.Group>(null);
  const piece0 = useRef<THREE.Group>(null);
  const piece1 = useRef<THREE.Group>(null);
  const piece2 = useRef<THREE.Group>(null);
  const piece3 = useRef<THREE.Group>(null);
  const piece4 = useRef<THREE.Group>(null);
  const pieceRefs = useMemo(() => [piece0, piece1, piece2, piece3, piece4], []);
  const strobeRef = useRef<THREE.Mesh>(null);
  const targetLabelRef = useRef<THREE.Group>(null);
  const fragRef = useRef<THREE.InstancedMesh>(null);
  const burstLightRef = useRef<THREE.PointLight>(null);
  const fragGeo = useMemo(() => new THREE.TetrahedronGeometry(0.16), []);
  const fragMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, metalness: 0.4 }), []);
  useEffect(
    () => () => {
      fragGeo.dispose();
      fragMat.dispose();
    },
    [fragGeo, fragMat]
  );
  const ix = useMemo(
    () => ({
      qT: new THREE.Quaternion(),
      e: new THREE.Euler(),
      q: new THREE.Quaternion(),
      p: [0, 0, 0] as [number, number, number],
      v: new THREE.Vector3(),
      m4: new THREE.Matrix4(),
      sc: new THREE.Vector3(),
      x: new THREE.Vector3(1, 0, 0),
      off: new THREE.Vector3(),
      mid: new THREE.Vector3(),
    }),
    []
  );
  // Colours of the small fragments: mostly bare metal, some painted skin.
  useEffect(() => {
    const mesh = fragRef.current;
    if (!mesh || !fx) return;
    const c = new THREE.Color();
    for (let i = 0; i < fx.pieces.small.length; i++) {
      const r = hash(i + 6100);
      mesh.setColorAt(i, c.set(r < 0.6 ? "#3b3e41" : r < 0.85 ? "#d6511f" : "#e7e5df"));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [fx]);
  // P2-4: ship motion, scorch, dust and heat haze.
  const shipRef = useRef<THREE.Group>(null);
  const scorchRef = useRef<THREE.Mesh>(null);
  const hazeRef = useRef<THREE.Mesh>(null);
  const shipAmp = reducedMotion ? 0 : wind === "calm" ? 0.5 : wind === "strong" ? 1.8 : 1;
  const padFx = useMemo(() => {
    const ignitionH = sampleFlight(flight, prepared.ignitionT).h + prepared.launchH;
    const land = platform !== "vertical_naval" && platform !== "inclined_naval";
    const on = land && (groundCloudApplies(platform, ignitionH) || platform === "shoulder");
    // Where the exhaust (or a shoulder backblast) meets the ground.
    const x = platform === "vertical_land" || platform === "test_rig" ? 0 : -THREE.MathUtils.clamp(prepared.launchH / Math.tan(Math.max(0.2, elevationRad)), 0, 10);
    const radius = platform === "shoulder" ? 2.2 : Math.max(4, dims.d * 14);
    // P3: every land launch raises dust: the exhaust's blast, or for a cold or eject start the
    // ejection's (scorch and heat haze stay with a motor that lights near the ground).
    return { on, dust: land, x, radius };
  }, [flight, prepared, platform, elevationRad, dims.d]);
  const scorchTex = useMemo(() => (padFx.on ? makeScorchTexture() : null), [padFx.on]);
  useEffect(() => () => scorchTex?.dispose(), [scorchTex]);
  const dustMat = useMemo(() => {
    const mat = cloudMat.clone();
    mat.uniforms = THREE.UniformsUtils.clone(cloudMat.uniforms);
    linkSoftUniforms(mat);
    return mat;
  }, [cloudMat]);
  useEffect(() => () => dustMat.dispose(), [dustMat]);
  const dustGeo = useMemo(() => {
    if (!padFx.dust) return null;
    const n = 340;
    const t0 = flight.vehicle.launchMode === "hot" ? prepared.ignitionT : 0;
    const cp = new Float32Array(n * 3);
    const cb = new Float32Array(n);
    const cs = new Float32Array(n);
    const cv = new Float32Array(n * 3);
    const cl = new Float32Array(n);
    const cu = new Float32Array(n);
    const cz = new Float32Array(n);
    const sc = platform === "shoulder" ? 0.5 : Math.max(1, dims.L / 5);
    for (let i = 0; i < n; i++) {
      const a = hash(i + 9100) * Math.PI * 2;
      const r = padFx.radius * (0.3 + 0.7 * hash(i + 9200));
      cp.set([padFx.x + Math.cos(a) * r, 0.4, Math.sin(a) * r], i * 3);
      cb[i] = t0 + hash(i + 9300) * 1.2;
      // One in four is grit and pebbles thrown up and falling back; the rest is billowing dust.
      const grit = i % 4 === 0;
      const sp = (grit ? 9 + 12 * hash(i + 9400) : 6 + 14 * hash(i + 9400)) * sc;
      cv.set([Math.cos(a) * sp, grit ? 5 + 7 * hash(i + 9500) : 0.8 + 2.2 * hash(i + 9500), Math.sin(a) * sp], i * 3);
      cs[i] = hash(i + 9600);
      cl[i] = grit ? 3 + 2 * cs[i]! : 14 + 12 * cs[i]!;
      cu[i] = grit ? -2.4 : 0.15;
      cz[i] = (grit ? 0.35 + 0.3 * hash(i + 9700) : 1.4 + 1.2 * hash(i + 9700)) * sc;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(cp, 3));
    g.setAttribute("aBirth", new THREE.BufferAttribute(cb, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
    g.setAttribute("aVel", new THREE.BufferAttribute(cv, 3));
    g.setAttribute("aLife", new THREE.BufferAttribute(cl, 1));
    g.setAttribute("aBuoy", new THREE.BufferAttribute(cu, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(cz, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e6);
    return g;
  }, [padFx, prepared.ignitionT, platform, dims.L, flight.vehicle.launchMode]);
  useEffect(() => () => dustGeo?.dispose(), [dustGeo]);
  const hazeMat = useMemo(() => {
    if (!padFx.on || !TIERS[quality].effects) return null;
    const nm = getDetailNormal()?.clone() ?? null;
    if (nm) {
      nm.repeat.set(3, 2);
      nm.needsUpdate = true;
    }
    return new THREE.MeshPhysicalMaterial({ color: "#ffffff", transmission: 1, roughness: 0.03, thickness: 1.6, ior: 1.1, normalMap: nm, normalScale: new THREE.Vector2(1.3, 1.3), side: THREE.DoubleSide, depthWrite: false });
  }, [padFx.on, quality]);
  useEffect(() => () => {
    hazeMat?.normalMap?.dispose();
    hazeMat?.dispose();
  }, [hazeMat]);
  const hazeGeo = useMemo(() => new THREE.CylinderGeometry(padFx.radius * 0.7, padFx.radius * 0.9, 9, 24, 1, true).translate(0, 4.5, 0), [padFx.radius]);
  useEffect(() => () => hazeGeo.dispose(), [hazeGeo]);
  const seaMat = useWaterMaterial("#143042", 0.3, waterNormals, !soft);
  const coastSeaMat = useWaterMaterial("#163549", 0.28, waterNormals, !soft);

  // A fixed ground observer for the engagement shot, off to the side of both tracks.
  const observer = useMemo(() => {
    if (!plan) return null;
    const v = Math.hypot(...plan.missileVel);
    const D = THREE.MathUtils.clamp(v * 7 * 0.9, 350, 2600);
    return new THREE.Vector3(plan.hit[0] - 0.45 * D, Math.max(4, plan.hit[1] - 0.3 * D), plan.hit[2] + 0.85 * D);
  }, [plan]);

  // Free orbit: centre the controls on the missile when the mode is chosen.
  useEffect(() => {
    if (cameraMode !== "free" || !controls) return;
    const c = controls as unknown as { target: THREE.Vector3; update: () => void };
    const s = sampleFlight(flight, sim.current.time);
    c.target.set(s.s, s.h + prepared.launchH, 0);
    camera.position.set(s.s - Math.max(30, dims.L * 10), s.h + prepared.launchH + Math.max(10, dims.L * 3), Math.max(40, dims.L * 12));
    c.update();
  }, [cameraMode, controls, flight, camera, dims.L, prepared.launchH, sim]);

  useEffect(() => {
    gl.toneMappingExposure = sky.exposure;
  }, [gl, sky.exposure]);

  // Snap camera & look target cleanly back on explicit reset when paused.
  useEffect(() => {
    if (cameraMode === "free") return;
    look.current.set(0, prepared.launchH, 0);
    camera.position.set(-Math.max(28, dims.L * 6), prepared.launchH + 6, Math.max(26, dims.L * 5));
    camera.lookAt(look.current);
  }, [props.resetSignal, cameraMode, camera, dims.L, prepared.launchH]);

  useFrame((state, delta) => {
    const st = sim.current;
    const dur = plan ? plan.endT : flight.durationS;
    // P2-2: before the flight clock starts, play the pre-launch motion (hatch, training, raising).
    if (!st.playing && st.time <= 0) st.pre = 0;
    const preActive = st.playing && st.time <= 0 && (st.pre ?? 0) < choreo.preLaunchS;
    if (preActive) st.pre = Math.min(choreo.preLaunchS, (st.pre ?? 0) + Math.min(delta, 0.1));
    else if (st.playing) st.time = Math.min(dur, st.time + Math.min(delta, 0.1) * playbackRate(st.speed, st.time, prepared.ignitionT, Boolean(st.rampLaunch)));
    const t = st.time;
    const launched = t > 0;
    const preK = launched ? 1 : prelaunchProgress(st.pre ?? 0, choreo.preLaunchS);
    // P2-10: with an intercept, the missile stops at the meeting point.
    const hitDone = plan !== null && t >= plan.tHit;
    const s = sampleFlight(flight, plan ? Math.min(t, plan.tHit) : t);
    const powered = launched && s.thrust > 0 && t < dur && !hitDone;
    const thrustK = powered ? Math.min(1, s.thrust / prepared.maxThrust) : 0;

    // Missile pose along the velocity (flight-path angle); on the launcher before launch.
    const gamma = launched ? (s.gammaDeg * Math.PI) / 180 : elevationRad;
    tmp.dir.set(Math.cos(gamma), Math.sin(gamma), 0).normalize();
    tmp.pos.set(s.s, s.h + prepared.launchH, 0);
    const m = missileRef.current;
    if (m) {
      // Place the tail at the flight point, nose forward.
      m.position.copy(tmp.pos).addScaledVector(tmp.dir, -dims.L * 0.15);
      tmp.q.setFromUnitVectors(tmp.up, tmp.dir);
      m.quaternion.copy(tmp.q);
      // P2-2: on a trainable ship launcher the round rides the arm as it swings and elevates.
      if (!launched && choreo.steps.includes("train_launcher") && preK < 1) {
        const pivot = TRAIN_PIVOT;
        const rot = trainRotation(preK, elevationRad, tmpTrain.q);
        m.position.sub(pivot).applyQuaternion(rot).add(pivot);
        m.quaternion.premultiply(rot);
      }
      // P2-4: on a ship the round rides the deck's motion until it leaves the launcher.
      if (!launched && naval && shipRef.current) {
        shipRef.current.updateMatrix();
        m.position.applyMatrix4(shipRef.current.matrix);
        m.quaternion.premultiply(shipRef.current.quaternion);
      }
      // Inside a vertical cell or a closed canister until launch.
      const hiddenInCell = !launched && (platform === "vertical_naval" || platform === "vertical_land" || air.spec.launch.method === "canister");
      m.visible = !hiddenInCell && t < dur && !hitDone;
    }

    // P3: the forces on the round, from the flight model, while it flies.
    if (props.showForces && m && launched && !hitDone && t < dur) {
      forceNose.copy(m.position).addScaledVector(tmp.dir, air.L);
      updateForceRig(forceRig, { centre: tmp.pos, body: tmp.dir, velocity: tmp.dir, nose: forceNose, forces: forcesAt(s, dims.d), baseLength: air.L * 0.6, width: Math.max(0.07, air.d * 0.32), visibility: 1 });
    } else forceRig.group.visible = false;

    // Folding surfaces stay stowed until the round has cleared its canister or tube, then open.
    if (m && air.spec.launch.folding) {
      const cleared = Math.hypot(s.s, s.h);
      const stowedFor = air.L * (air.spec.launch.container?.length ?? 1.05);
      const open = launched ? THREE.MathUtils.smoothstep(cleared, stowedFor, stowedFor + air.L * 0.8) : 0;
      m.traverse((o) => {
        if (o.userData.foldable) o.scale.x = 0.12 + 0.88 * open;
      });
    }

    // Booster separation: the attached booster hides; the spent stage follows a drag-damped arc.
    if (prepared.separationT !== null && boosterRef.current && spentRef.current) {
      const sep = t >= prepared.separationT;
      boosterRef.current.visible = !sep;
      spentRef.current.visible = sep && t - prepared.separationT < 40;
      if (sep) {
        const s0 = sampleFlight(flight, prepared.separationT);
        const tau = t - prepared.separationT;
        const kd = 0.12;
        const g0 = (s0.gammaDeg * Math.PI) / 180;
        const vx0 = s0.v * Math.cos(g0);
        const vy0 = s0.v * Math.sin(g0);
        const e = (1 - Math.exp(-kd * tau)) / kd;
        const x = s0.s + vx0 * e;
        const y = Math.max(0, s0.h + prepared.launchH + (vy0 + 9.81 / kd) * e - (9.81 / kd) * tau);
        spentRef.current.position.set(x - dims.L * 0.15 * Math.cos(g0), y, 3 * Math.sin(tau * 0.7) * Math.min(1, tau));
        spentRef.current.rotation.set(0.6 * tau, 0, g0 - Math.PI / 2 - 1.1 * tau);
      }
    }

    // Plume: length and width grow with thrust; it expands as ambient pressure falls.
    if (plumeRef.current && flameRef.current && coreRef.current && lightRef.current) {
      plumeRef.current.visible = powered;
      const p = standardAtmosphere(s.h).pressurePa;
      const expand = 1 + 2.6 * Math.pow(1 - Math.min(1, p / 101325), 1.5);
      const clock = state.clock.elapsedTime;
      // P3: this round's own flicker, flame size and colour, blended into its sustain look (a
      // ramjet lighting, a second pulse, the upper stage) and flared where its records say so.
      // The blend and flares are functions of simulation time, so pausing or scrubbing holds them.
      const fk = signature?.flicker;
      const flicker = fk ? 1 - fk.depth + fk.depth * 1.2 * Math.sin(clock * fk.fastHz) * Math.sin(clock * fk.slowHz) : 0.9 + 0.12 * Math.sin(clock * 53) * Math.sin(clock * 17.3);
      const mix = sigFx.sustainT !== null ? THREE.MathUtils.smoothstep(t, sigFx.sustainT, sigFx.sustainT + 0.25) : 0;
      const bLook = signature?.boost.plume;
      const sLook = signature?.sustain?.plume ?? bLook;
      const lookK = (key: "lengthK" | "widthK" | "diamondsK" | "intensityK") => (bLook && sLook ? bLook[key] + (sLook[key] - bLook[key]) * mix : 1);
      const decayFrom = (t0: number | null, tau: number) => (t0 !== null && tau > 0 && t >= t0 ? Math.exp(-(t - t0) / tau) : 0);
      const flare = decayFrom(sigFx.sustainT, signature?.transitionFlashS ?? 0) + decayFrom(prepared.ignitionT, signature?.ignitionFlashS ?? 0);
      const widthK = lookK("widthK");
      const lenK = (0.7 + 1.5 * thrustK) * flicker * lookK("lengthK") * (1 + 0.35 * flare);
      flameRef.current.scale.set(expand * widthK, lenK * (1 + 0.6 * (expand - 1)), expand * widthK);
      coreRef.current.scale.set(widthK, lenK, widthK);
      // Shock diamonds show while ambient pressure is high (low altitude).
      const diamonds = Math.min(1.6, THREE.MathUtils.smoothstep(p, 20_000, 60_000) * lookK("diamondsK"));
      const glow = lookK("intensityK") * (1 + 2.2 * flare);
      const uKeys = ["uHot", "uMid", "uCool"] as const;
      for (let i = 0; i < 3; i++) {
        (plumeOuter.uniforms[uKeys[i]!]!.value as THREE.Color).lerpColors(sigFx.outer[i]![0], sigFx.outer[i]![1], mix);
        (plumeCore.uniforms[uKeys[i]!]!.value as THREE.Color).lerpColors(sigFx.core[i]![0], sigFx.core[i]![1], mix);
      }
      plumeOuter.uniforms.uTime!.value = clock;
      plumeOuter.uniforms.uIntensity!.value = (1.2 + 1.8 * thrustK) * flicker * glow;
      plumeOuter.uniforms.uCore!.value = 0.35;
      plumeCore.uniforms.uTime!.value = clock;
      plumeCore.uniforms.uIntensity!.value = (3.0 + 4.2 * thrustK) * flicker * glow;
      plumeCore.uniforms.uDiamonds!.value = diamonds;
      lightRef.current.color.lerpColors(sigFx.light[0], sigFx.light[1], mix);
      lightRef.current.intensity = powered ? (timeOfDay === "night" ? 9000 : 2600) * thrustK * flicker * glow * Math.max(1, dims.d * 3) : 0;
      const sigAudit = simAudit();
      if (sigAudit && signature) {
        sigAudit.signature = signature.family;
        sigAudit.sustainMix = mix;
      }
      // P2-6: the light lives outside the plume group so the scene's light count never changes
      // (a change recompiles every shader, a long frame at ignition); follow the nozzle instead.
      if (powered && m) {
        m.updateMatrixWorld();
        plumeRef.current.localToWorld(lightRef.current.position.set(0, -nozzleR * 4, 0));
      }
    }

    // Smoke and launch cloud uniforms (pure functions of simulation time).
    const vis = showSmoke ? 1 : 0;
    ribbonMat.uniforms.uTime!.value = vis ? t : -1e6;
    ribbonMat.uniforms.uWind!.value.copy(windVec);
    ribbonMat.uniforms.uW0!.value = Math.max(0.6, dims.d * 2.2);
    if (m) (ribbonMat.uniforms.uHead!.value as THREE.Vector3).copy(m.position);
    // P3: the smoke takes the round's signature tint over its sky-lit colour.
    (ribbonMat.uniforms.uSmoke!.value as THREE.Color).set(sky.smoke).lerp(sigFx.smokeTint, sigFx.tintW);
    // Slice F12 / P3: densities follow the round's launch signature (reduced-smoke propellant, a
    // heavy booster, a ramjet's thin trail); without one, a reduced-smoke record still thins them.
    const fallbackDensity = air.spec.launch.smoke === "reduced" ? 0.35 : 1;
    const smokeLook = signature?.boost.smoke;
    ribbonMat.uniforms.uDensity!.value = (smokeLook ? smokeLook.ribbonK : fallbackDensity) * 0.55;
    cloudMat.uniforms.uDensity!.value = smokeLook ? smokeLook.cloudK : fallbackDensity;
    trailMat.uniforms.uDensity!.value = smokeLook ? smokeLook.trailK : fallbackDensity;
    trailMat.uniforms.uTime!.value = vis ? t : -1e6;
    trailMat.uniforms.uEmitMax!.value = plan ? plan.tHit : 1e9;
    ribbonMat.uniforms.uEmitMax!.value = plan ? plan.tHit : 1e9;
    trailMat.uniforms.uWind!.value.copy(windVec);
    (trailMat.uniforms.uSmoke!.value as THREE.Color).set(sky.smoke).lerp(sigFx.smokeTint, sigFx.tintW);

    // P2-2: pre-launch motion and launch reactions.
    if (packRef.current) {
      // Lowered along the vehicle for travel (canister axis forward), raised to vertical to fire.
      const raise = choreo.steps.includes("erect_canisters") ? preK : 1;
      packRef.current.rotation.set(0, 0, -(1 - raise) * (Math.PI / 2) * 0.97);
    }
    if (hatchRef.current) {
      // The cell hatch swings up and over on its aft hinge.
      hatchRef.current.rotation.set(0, 0, preK * 1.95);
    }
    if (armRef.current) {
      const rot = trainRotation(preK, elevationRad, tmpTrain.q);
      armRef.current.quaternion.copy(rot).multiply(tmpTrain.base.setFromAxisAngle(tmpTrain.z, elevationRad));
    }
    if (railRef.current) {
      // Rail launch: the launcher kicks back along the rails as the round leaves, then settles.
      const since = t - prepared.ignitionT;
      const kick = !reducedMotion && launched && since >= 0 ? 0.16 * Math.exp(-since / 0.14) * Math.cos(since * 22) : 0;
      railRef.current.position.set(-2.5 - Math.cos(elevationRad) * kick, 2.2 - Math.sin(elevationRad) * kick, 0);
      railRef.current.rotation.set(0, 0, elevationRad + kick * 0.05);
    }

    // Slice F12 / F14: firing canister's cover pops at ignition, tumbles along a ballistic arc,
    // and remains visibly settled on the range apron through pause, scrub, and replay.
    if (coverRef.current) {
      const c = coverRef.current;
      const tau = launched ? t : 0;
      const vy0 = Math.sin(elevationRad) * 11;
      const vx0 = Math.cos(elevationRad) * 11 + 1.4;
      const restY = 0.04;
      const tImpact = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 19.6 * Math.max(0.01, cover.mouth.y - restY)))) / 9.8;
      const flightTau = Math.min(tau, tImpact);
      c.visible = cover.show && (!choreo.steps.includes("erect_canisters") || preK >= 1);
      c.position.set(
        cover.mouth.x + vx0 * flightTau,
        tau >= tImpact ? restY : Math.max(restY, cover.mouth.y + vy0 * flightTau - 4.9 * flightTau * flightTau),
        cover.mouth.z + 2.2 * flightTau,
      );
      if (tau >= tImpact) {
        // P2-2: one small bounce after landing, then it settles flat.
        const after = tau - tImpact;
        const hop = after < 0.45 ? Math.sin((after / 0.45) * Math.PI) * 0.35 : 0;
        c.position.y = restY + hop;
        c.rotation.set(Math.PI / 2 + Math.min(after, 0.45) * 3, 0, elevationRad - Math.PI / 2 + tImpact * 4);
      } else {
        // Tumbling about two axes as it flies.
        c.rotation.set(tau * 7, tau * 3.1, elevationRad - Math.PI / 2 + tau * 4);
      }
      // A low dust puff grows and fades over 2.2 s of simulation time after impact, so pause,
      // scrub and replay show the same frame for the same time.
      const dust = coverDustRef.current;
      if (dust) {
        const since = tau - tImpact;
        const on = cover.show && launched && since >= 0 && since < 2.2;
        dust.visible = on;
        if (on) {
          const k = since / 2.2;
          const s = Math.max(0.6, cover.r * 2.2) * (1 + 3.2 * (1 - (1 - k) * (1 - k)));
          dust.position.set(c.position.x, restY * 0.5, c.position.z);
          dust.scale.set(s, s * 0.36, s);
          (dust.material as THREE.MeshBasicMaterial).opacity = 0.58 * Math.pow(1 - k, 1.4);
        }
      }
    }
    (ribbonMat.uniforms.uSunDir!.value as THREE.Vector3).copy(keyDir);
    if (waterNormals) waterNormals.offset.set(state.clock.elapsedTime * 0.0021, state.clock.elapsedTime * 0.0013);
    cloudMat.uniforms.uTime!.value = vis ? t : -1e6;
    cloudMat.uniforms.uWind!.value.copy(windVec);
    cloudMat.uniforms.uDetail!.value = quality === "standard" ? 0 : 1;
    {
      const cs = cloudSort;
      let live = 0;
      if (vis) {
        cs.wind[0] = windVec.x;
        cs.wind[1] = windVec.y;
        cs.wind[2] = windVec.z;
        cs.cam[0] = camera.position.x;
        cs.cam[1] = camera.position.y;
        cs.cam[2] = camera.position.z;
        live = sortPuffsBackToFront(cs.idx.array as Uint16Array | Uint32Array, cs.puffs, cs.n, t, cs.wind, cs.cam, cs.scratch);
        cs.idx.clearUpdateRanges();
        cs.idx.addUpdateRange(0, live);
        cs.idx.needsUpdate = true;
      }
      prepared.cloud.setDrawRange(0, live);
    }
    // P2-7: point sizes are in drawing-buffer pixels, so scale by the pixel ratio; without it smoke
    // drew at half size on high-density screens and at two-thirds in Ultra (1.5x supersampling).
    cloudMat.uniforms.uScale!.value = (size.height * state.gl.getPixelRatio()) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    (cloudMat.uniforms.uSmoke!.value as THREE.Color).set(sky.smoke).lerp(sigFx.smokeTint, sigFx.tintW);
    // Slice S5: the sun direction in view space lights each puff; at night the sun is below the
    // horizon, so puffs are lit evenly by the sky.
    (cloudMat.uniforms.uSunView!.value as THREE.Vector3).copy(keyDir).transformDirection(camera.matrixWorldInverse);
    cloudMat.uniforms.uAmbient!.value = sunDir.y > 0.02 ? 0.55 : 1.0;
    trailMat.uniforms.uScale!.value = cloudMat.uniforms.uScale!.value;
    (trailMat.uniforms.uSunWorld!.value as THREE.Vector3).copy(keyDir);
    trailMat.uniforms.uMinPx!.value = 5 * (state.gl.getPixelRatio?.() ?? 1);
    (trailMat.uniforms.uSunView!.value as THREE.Vector3).copy(keyDir).transformDirection(camera.matrixWorldInverse);
    // The shaded side of a smoke column is clearly darker than the sky behind it.
    trailMat.uniforms.uAmbient!.value = sunDir.y > 0.02 ? 0.42 : 0.85;
    glareMat.uniforms.uScale!.value = cloudMat.uniforms.uScale!.value;
    glareMat.uniforms.uWorld!.value = Math.max(2, dims.d * 9);
    glareMat.uniforms.uMinPx!.value = 9 * (state.gl.getPixelRatio?.() ?? 1);
    glareMat.uniforms.uThrust!.value = powered ? (timeOfDay === "night" ? 1.4 : 0.9) * (0.55 + 0.45 * thrustK) : 0;
    if (plan) {
      for (const key of ["uTime", "uScale", "uAmbient", "uDensity"] as const) burstMat.uniforms[key]!.value = cloudMat.uniforms[key]!.value;
      burstMat.uniforms.uDensity!.value = vis ? 1 : 0;
      (burstMat.uniforms.uWind!.value as THREE.Vector3).copy(windVec);
      (burstMat.uniforms.uSunView!.value as THREE.Vector3).copy(cloudMat.uniforms.uSunView!.value as THREE.Vector3);
      for (const key of ["uTime", "uScale", "uAmbient", "uMinPx"] as const) debrisSmokeMat.uniforms[key]!.value = trailMat.uniforms[key]!.value;
      debrisSmokeMat.uniforms.uDensity!.value = vis ? 1 : 0;
      (debrisSmokeMat.uniforms.uWind!.value as THREE.Vector3).copy(windVec);
      (debrisSmokeMat.uniforms.uSunWorld!.value as THREE.Vector3).copy(keyDir);
      (debrisSmokeMat.uniforms.uSunView!.value as THREE.Vector3).copy(trailMat.uniforms.uSunView!.value as THREE.Vector3);
    }

    // P2-4: ship motion (roll, pitch, heave on the clock, scaled by the wind), scorch, haze, dust.
    if (shipRef.current) {
      const w = state.clock.elapsedTime;
      shipRef.current.rotation.set(shipAmp * 0.022 * Math.sin((w * 2 * Math.PI) / 9.5), 0, shipAmp * 0.009 * Math.sin((w * 2 * Math.PI) / 6.8 + 1.1));
      shipRef.current.position.set(0, shipAmp * 0.28 * Math.sin((w * 2 * Math.PI) / 7.6 + 0.4), 0);
    }
    if (scorchRef.current) {
      const k = launched ? THREE.MathUtils.smoothstep(t, prepared.ignitionT, prepared.ignitionT + 1.5) : 0;
      scorchRef.current.visible = k > 0;
      (scorchRef.current.material as THREE.MeshStandardMaterial).opacity = 0.78 * k;
    }
    if (hazeRef.current && hazeMat) {
      const since = t - prepared.ignitionT;
      const on = launched && since >= 0 && since < 6;
      hazeRef.current.visible = on;
      if (on) {
        const k = since < 0.4 ? since / 0.4 : 1 - THREE.MathUtils.smoothstep(since, 3.5, 6);
        hazeRef.current.scale.set(1, Math.max(0.05, k), 1);
        if (hazeMat.normalMap) hazeMat.normalMap.offset.set(state.clock.elapsedTime * 0.05, -state.clock.elapsedTime * 0.6);
      }
    }
    if (dustGeo) {
      for (const key of ["uTime", "uScale", "uAmbient"] as const) dustMat.uniforms[key]!.value = cloudMat.uniforms[key]!.value;
      dustMat.uniforms.uDensity!.value = vis ? 0.9 : 0;
      (dustMat.uniforms.uWind!.value as THREE.Vector3).copy(windVec);
      (dustMat.uniforms.uSunView!.value as THREE.Vector3).copy(cloudMat.uniforms.uSunView!.value as THREE.Vector3);
      // P3: raised dust is lighter than the soil it comes from (sun-bleached, airborne fines).
      (dustMat.uniforms.uSmoke!.value as THREE.Color).set(ENV_GROUND_PALETTE[landEnv].speckles[0] ?? "#8f8063").lerp(DUST_LIGHT, 0.5);
    }

    // P2-10: the target drone, the burst and the debris.
    const tau = plan ? t - plan.tHit : -1;
    if (plan && fx) {
      const root = targetRoot.current;
      ix.qT.setFromUnitVectors(ix.x, ix.v.set(...plan.targetDir));
      if (root) {
        if (!hitDone) {
          // Before launch the target is already inbound; during the countdown it keeps flying.
          const tT = launched ? t : -(choreo.preLaunchS - (st.pre ?? 0));
          targetPosition(plan, tT, ix.p);
          root.position.set(...ix.p);
          root.quaternion.copy(ix.qT);
          for (let i = 0; i < pieceRefs.length; i++) {
            const g = pieceRefs[i]!.current;
            if (!g) continue;
            g.position.set(...TARGET_PIECES[i]!.offset);
            g.quaternion.identity();
          }
        } else {
          root.position.set(0, 0, 0);
          root.quaternion.identity();
          for (let i = 0; i < pieceRefs.length; i++) {
            const g = pieceRefs[i]!.current;
            const piece = fx.pieces.big[i];
            if (!g || !piece) continue;
            debrisPosition(plan, piece, tau, ix.p);
            ix.off.set(...TARGET_PIECES[i]!.offset).applyQuaternion(ix.qT);
            g.position.set(ix.p[0] + ix.off.x, ix.p[1] + ix.off.y, ix.p[2] + ix.off.z);
            const spin = Math.min(tau, 30);
            ix.e.set(piece.spin[0] * spin, piece.spin[1] * spin, piece.spin[2] * spin);
            g.quaternion.copy(ix.qT).multiply(ix.q.setFromEuler(ix.e));
          }
        }
      }
      if (strobeRef.current) strobeRef.current.visible = !hitDone && (state.clock.elapsedTime % 1.1) < 0.07;
      if (targetLabelRef.current) targetLabelRef.current.visible = showLabels && !hitDone;
      targetGlowMat.uniforms.uThrust!.value = hitDone ? 0 : timeOfDay === "night" ? 1.0 : 1.4;
      targetGlowMat.uniforms.uScale!.value = cloudMat.uniforms.uScale!.value;
      targetGlowMat.uniforms.uWorld!.value = 1.2;
      targetGlowMat.uniforms.uMinPx!.value = 7 * (state.gl.getPixelRatio?.() ?? 1);
      // Small fragments.
      const frag = fragRef.current;
      if (frag) {
        frag.visible = hitDone && tau < 14;
        if (frag.visible) {
          for (let i = 0; i < fx.pieces.small.length; i++) {
            const piece = fx.pieces.small[i]!;
            debrisPosition(plan, piece, tau, ix.p);
            ix.e.set(piece.spin[0] * tau, piece.spin[1] * tau, piece.spin[2] * tau);
            const k = 0.6 + 1.1 * hash(i + 6200);
            ix.m4.compose(ix.v.set(...ix.p), ix.q.setFromEuler(ix.e), ix.sc.set(k, k * 0.6, k));
            frag.setMatrixAt(i, ix.m4);
          }
          frag.instanceMatrix.needsUpdate = true;
        }
      }
      // Flash, light, sparks, burst smoke and debris smoke.
      const flash = flashIntensity(tau);
      flashMat.uniforms.uThrust!.value = flash * 0.9;
      flashMat.uniforms.uScale!.value = cloudMat.uniforms.uScale!.value;
      flashMat.uniforms.uWorld!.value = 34 * fx.scale;
      flashMat.uniforms.uMinPx!.value = 14 * (state.gl.getPixelRatio?.() ?? 1);
      if (burstLightRef.current) burstLightRef.current.intensity = flash * 4e5 * fx.scale;
      sparkMat.uniforms.uTau!.value = tau;
      sparkMat.uniforms.uScale!.value = cloudMat.uniforms.uScale!.value;
      sparkMat.uniforms.uMinPx!.value = 2 * (state.gl.getPixelRatio?.() ?? 1);
    }

    // Cameras.
    const cam = camera as THREE.PerspectiveCamera;
    // "trail_wide" is a director-only shot (realism v2), not offered as a camera button.
    let mode: CameraMode | "trail_wide" | "engage" = cameraMode;
    if (mode === "director") {
      const sepEnd = prepared.ignitionT + 4.5;
      // Realism v2: after burnout the director cuts to a wide shot of the lingering trail, as
      // launch footage does once the motor stops, instead of tracking an unlit missile in empty sky.
      const wideFrom = Math.max(sepEnd + 7, prepared.burnEnd + 1.5);
      if (plan) {
        const engageFrom = Math.max(sepEnd + 3, plan.tHit - 7);
        mode = t < sepEnd ? "launcher" : t < engageFrom ? "chase" : "engage";
      } else if (dur < SHORT_FLIGHT_S) {
        // P2-20: a short flight (MANPADS, short-range rounds) stays on the chase until the closing
        // side view; its thin trail is invisible in the wide trail shot, which only showed open ground or sea.
        mode = t < sepEnd ? "launcher" : t < dur * 0.86 ? "chase" : "side";
      } else mode = t < sepEnd ? "launcher" : t < sepEnd + 7 ? "chase" : t < wideFrom ? "tracking" : t < dur * 0.86 ? "trail_wide" : "side";
    }
    {
      const a = simAudit();
      if (a && cameraMode === "director" && launched) {
        a.shots ??= [];
        if (a.shots[a.shots.length - 1]?.mode !== mode) a.shots.push({ t, mode });
      }
    }
    const L = dims.L;
    let fov = 42;
    if (mode !== "free") {
      if (mode === "launcher") {
        // P2-6: each launch method has its own opening shot.
        const frameM = launcherShot(platform, L, prepared.launchH, (x, z) => (naval ? 0 : terrainHeight(landEnv, x, z)), tmp.cam);
        const startH = prepared.launchH + (flight.samples[0]?.h ?? 0);
        tmp.target.copy(launched ? tmp.pos : new THREE.Vector3(0, startH, 0));
        const dist = tmp.cam.distanceTo(tmp.target);
        // Slice F12: framed on the launcher and its load, not the surrounding ground. P2-6: as the
        // round climbs away the frame widens to keep the launch point in it, as a fixed camera
        // operator pans and pulls back rather than zooming into the smoke.
        const away = launched ? Math.hypot(tmp.pos.x, tmp.pos.y - startH, tmp.pos.z) : 0;
        fov = THREE.MathUtils.clamp((2 * Math.atan(Math.max(frameM, away * 1.8 + frameM * 0.5) / (2 * dist)) * 180) / Math.PI, 4, 55);
      } else if (mode === "tracking") {
        tmp.cam.set(-1500, 4, 2600);
        tmp.target.copy(tmp.pos);
        const dist = tmp.cam.distanceTo(tmp.target);
        // Realism v2: frame the missile with its plume and the young trail behind it, as a
        // long-lens tracking camera does, rather than a bare dot.
        const span = hitDone && fx ? Math.max(L * 30, 90 * fx.scale + 15 * Math.min(tau, 10)) : L * 30;
        fov = THREE.MathUtils.clamp((2 * Math.atan(span / (2 * dist)) * 180) / Math.PI, 0.35, 40);
      } else if (mode === "chase") {
        // Three-quarter view from behind, beside and above so the body and fins read.
        tmp.cam.copy(tmp.pos).addScaledVector(tmp.dir, -L * 2.4).add(new THREE.Vector3(0, L * 0.9, L * 2.2));
        tmp.target.copy(tmp.pos).addScaledVector(tmp.dir, L * 0.6);
        fov = 46;
      } else if (mode === "onboard") {
        tmp.cam.copy(tmp.pos).addScaledVector(tmp.dir, L * 0.7).add(new THREE.Vector3(0, dims.d * 1.2, dims.d * 1.6));
        tmp.target.copy(tmp.pos).addScaledVector(tmp.dir, -L * 30);
        fov = 62;
      } else if (mode === "engage" && plan && observer && fx) {
        // P2-10: a ground observer watching missile and target converge, then the burst and the
        // debris falling away; the frame widens as the smoke grows.
        tmp.cam.copy(observer);
        if (!hitDone && targetRoot.current) {
          // Hold the target in a tight frame; as the missile closes in, widen to take in both.
          const sep = tmp.pos.distanceTo(targetRoot.current.position);
          const w = THREE.MathUtils.smoothstep(sep, 900, 150);
          ix.off.copy(tmp.pos).add(targetRoot.current.position).multiplyScalar(0.5);
          ix.mid.copy(targetRoot.current.position).lerp(ix.off, w);
          tmp.target.copy(ix.mid);
          const dist = observer.distanceTo(ix.mid);
          const frame = THREE.MathUtils.lerp(60, Math.max(sep * 1.35, 70 * fx.scale), w);
          fov = THREE.MathUtils.clamp((2 * Math.atan(frame / (2 * dist)) * 180) / Math.PI, 0.6, 50);
        } else {
          const fall = Math.min(tau, 10);
          tmp.target.set(plan.hit[0], plan.hit[1] - 1.1 * fall * fall, plan.hit[2]);
          const dist = observer.distanceTo(tmp.target);
          const frame = 80 * fx.scale + 16 * fall + 2.4 * fall * fall;
          fov = THREE.MathUtils.clamp((2 * Math.atan(frame / (2 * dist)) * 180) / Math.PI, 0.6, 50);
        }
      } else if (mode === "trail_wide") {
        // From the same ground observer as the tracking camera, framed on the whole smoke trail.
        tmp.cam.set(-1500, 4, 2600);
        tmp.target.copy(prepared.trailCenter).lerp(tmp.pos, 0.25);
        const dist = tmp.cam.distanceTo(prepared.trailCenter);
        fov = THREE.MathUtils.clamp((2 * Math.atan((prepared.trailRadius * 2.6) / (2 * dist)) * 180) / Math.PI, 2, 55);
      } else if (mode === "side") {
        const span = Math.max(prepared.extent, prepared.apogeeM * 1.6);
        tmp.cam.set(prepared.extent / 2, prepared.apogeeM * 0.45 + prepared.launchH, span * 1.05);
        tmp.target.set(prepared.extent / 2, prepared.apogeeM * 0.42, 0);
        fov = 38;
      }
      // P2-6: the director keeps to real lenses, 35-600 mm (35 mm equivalent).
      if (cameraMode === "director") fov = clampToLensRange(fov);
      const follow = mode === "tracking" || mode === "chase" || mode === "onboard" || (mode === "engage" && !hitDone);
      const k = follow ? 1 - Math.pow(0.000001, delta) : 1 - Math.pow(0.002, delta);
      const cc = chaseCam.current;
      if (mode === "chase" || mode === "onboard") {
        if (!cc.active) {
          cc.rel.copy(cam.position).sub(tmp.pos);
          cc.active = true;
        }
        // Ease the offset, not the position: the glide in takes about a second, then the framing holds.
        cc.rel.lerp(tmp.cam.sub(tmp.pos), 1 - Math.pow(0.001, delta));
        tmp.cam.copy(tmp.pos).add(cc.rel);
        cam.position.copy(tmp.cam);
      } else {
        cc.active = false;
        cam.position.lerp(tmp.cam, k);
      }
      look.current.lerp(tmp.target, follow ? 1 : k);
      cam.lookAt(look.current);
      // P2-6: the camera shakes when the sound of ignition (and of the burst) reaches it: emission
      // time plus distance over the speed of sound, as the sound model hears it. Off with reduced motion.
      if (!reducedMotion && mode !== "onboard" && launched) {
        const camPt = { x: cam.position.x, y: cam.position.y, z: cam.position.z, attached: mode === "chase" };
        const sources: Array<[string, ShakeSource]> = [["ignition", { t: prepared.ignitionT, x: 0, y: prepared.launchH, z: 0, strength: THREE.MathUtils.clamp(0.12 * Math.sqrt(prepared.maxThrust / 1e4), 0.05, 0.6) }]];
        if (plan) sources.push(["burst", { t: plan.tHit, x: plan.hit[0], y: plan.hit[1], z: plan.hit[2], strength: 0.9 }]);
        let amp = 0;
        for (const [kind, src] of sources) {
          const a = shakeAmplitudeRad(t, src, camPt);
          if (a > 0 && !cine.shakeSeen.has(kind)) {
            cine.shakeSeen.add(kind);
            simAudit()?.shakes.push({ kind, t, arrival: soundArrivalTime(src, camPt), emission: src.t, distM: Math.hypot(src.x - camPt.x, src.y - camPt.y, src.z - camPt.z), step: t - cine.prevT });
          }
          amp += a;
        }
        if (amp > 0) {
          const [pitch, yaw] = shakeAngles(t, amp);
          cam.rotateX(pitch);
          cam.rotateY(yaw);
        }
      }
      if (!launched) cine.shakeSeen.clear();
      const newFov = THREE.MathUtils.lerp(cam.fov, fov, mode === "tracking" || (mode === "engage" && !hitDone) ? 1 : Math.min(1, delta * 4));
      if (Math.abs(newFov - cam.fov) > 1e-3) {
        cam.fov = newFov;
        cam.updateProjectionMatrix();
      }
    } else if (Math.abs(cam.fov - 45) > 0.01) {
      cam.fov = 45;
      cam.updateProjectionMatrix();
    }

    cam.updateMatrixWorld();
    if (mode !== "free" || cameraMode === "free") {
      // P2-6: lens readout and depth of field on the close shots (Cinematic draws it).
      const lens = lensRef.current;
      lens.focalMm = focalLengthMm(cam.fov);
      lens.focusM = Math.max(1, cam.position.distanceTo(look.current));
      lens.enabled = !soft && cameraMode !== "free" && (mode === "launcher" || mode === "chase");
    }

    // P2-6: keep labels out of the action. The missile and its plume (and the launch cloud while it
    // is young) are blockers; each label takes the first placement around its anchor that is clear,
    // or is hidden rather than drawn over them.
    {
      const blockers = cine.blockers;
      const truth = cine.truth;
      blockers.length = 0;
      truth.length = 0;
      if (cine.hud) blockers.push(cine.hud);
      const minPad = 0.035;
      if (m && m.visible) {
        cine.nose.copy(tmp.pos).addScaledVector(tmp.dir, dims.L * 0.9);
        cine.tail.copy(tmp.pos).addScaledVector(tmp.dir, -dims.L * 0.15 - (powered ? plumeLen * 2.6 : 0));
        const r = segmentRect(cine.nose, cine.tail, dims.d * 1.5 + (powered ? dims.d * 2 : 0), cam, minPad, cine.va, cine.vb);
        if (r) blockers.push(r);
        const r0 = segmentRect(cine.nose, cine.tail, dims.d * 0.5, cam, 0, cine.va, cine.vb);
        if (r0) truth.push(r0);
      }
      const age = t - prepared.ignitionT;
      if (launched && age > 0 && age < 8) {
        const rad = Math.max(6, dims.L * 1.5) * (1 + age * 1.4);
        cine.nose.set(0, prepared.launchH + rad * 0.6, 0);
        cine.tail.set(0, prepared.launchH, 0);
        const r = segmentRect(cine.nose, cine.tail, rad, cam, minPad, cine.va, cine.vb);
        if (r) blockers.push(r);
      }
      const audit = simAudit();
      let shown = 0;
      let overlapped = false;
      for (const entry of labelSet) {
        const sp = entry.sprite;
        const mat = sp.material;
        const kScale = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((42 * Math.PI) / 360);
        sp.scale.set(LABEL_H * entry.aspect * kScale, LABEL_H * kScale, 1);
        sp.getWorldPosition(cine.vc).applyMatrix4(cam.matrixWorldInverse);
        if (!isShown(sp) || cine.vc.z > -cam.near) {
          mat.opacity = 0;
          continue;
        }
        cine.vc.applyMatrix4(cam.projectionMatrix);
        const h = LABEL_NDC_H;
        const w = (h * entry.aspect) / cam.aspect;
        const place = showLabels ? placeLabel(cine.vc.x, cine.vc.y, w, h, blockers) : null;
        if (!place) {
          mat.opacity = 0;
          continue;
        }
        sp.center.set(place[0], place[1]);
        // Later labels keep clear of this one too.
        blockers.push(labelRect(cine.vc.x, cine.vc.y, w, h, place));
        mat.opacity = Math.min(1, mat.opacity + Math.min(1, delta * 6));
        if (mat.opacity > 0.05) {
          shown++;
          if (audit) {
            const rect = labelRect(cine.vc.x, cine.vc.y, w, h, place);
            if (truth.some((b) => rectsOverlap(rect, b))) {
              overlapped = true;
              audit.overlaps.push({ t, label: entry.text });
            }
          }
        }
      }
      if (audit) {
        audit.frames++;
        if (shown > 0) audit.labelFrames++;
        if (overlapped) audit.overlapFrames++;
        if (cameraMode === "director" && launched) audit.lensMm.push(focalLengthMm(cam.fov));
      }
    }

    // P2-6: motion blur on the missile, drawn by the Cinematic depth-masked blur pass: the
    // missile's motion relative to the camera over a 180-degree shutter (1/48 s), so a tracking
    // shot keeps it sharp and a fixed camera sees it streak. A cut is not blurred.
    // P6: heat shimmer along the exhaust while the motor burns: the nozzle and a point six body
    // lengths downstream, projected to the screen; strength follows thrust and fades with distance.
    {
      const lens = lensRef.current;
      lens.hazeK = 0;
      if (m && m.visible && powered && !soft && !reducedMotion && cameraMode !== "onboard") {
        const nA = cine.va.copy(tmp.pos).addScaledVector(tmp.dir, -dims.L * 0.1).project(cam);
        const ax = nA.x, ay = nA.y, az = nA.z;
        const nB = cine.vb.copy(tmp.pos).addScaledVector(tmp.dir, -dims.L * 6).project(cam);
        if (az < 1 && Math.abs(ax) < 1.3 && Math.abs(ay) < 1.3) {
          const dist = cam.position.distanceTo(tmp.pos);
          const pxPerM = size.height / (2 * dist * Math.tan(((cam.fov * Math.PI) / 180) / 2));
          lens.hazeA.set(ax * 0.5 + 0.5, ay * 0.5 + 0.5);
          lens.hazeB.set(nB.x * 0.5 + 0.5, nB.y * 0.5 + 0.5);
          lens.hazeW = Math.min(0.08, Math.max(0.006, (dims.d * 3 * pxPerM) / size.height));
          lens.hazeK = thrustK * Math.min(1, (dims.d * 40 * pxPerM) / size.height);
        }
      }
    }
    {
      const lens = lensRef.current;
      lens.blurOn = false;
      if (m && m.visible && launched && !soft && cameraMode !== "onboard") {
        const ndcNow = cine.vc.copy(tmp.pos).project(cam);
        const frameS = Math.max(delta, 1 / 240);
        if (cine.prevValid && ndcNow.z < 1) {
          const dx = ndcNow.x - cine.prevNdc.x;
          const dy = ndcNow.y - cine.prevNdc.y;
          const shift = Math.hypot(dx, dy);
          const k = SHUTTER_S / frameS;
          let bx = dx * k * 0.5;
          let by = dy * k * 0.5;
          // Cap the streak at 120 px: past that 16 samples break it into dots.
          const px = Math.hypot(bx * size.width, by * size.height);
          if (px > MAX_BLUR_PX) {
            bx *= MAX_BLUR_PX / px;
            by *= MAX_BLUR_PX / px;
          }
          if (shift < 0.5 && Math.hypot(bx, by * (size.height / Math.max(1, size.width))) * size.width > 1.5) {
            cine.nose.copy(tmp.pos).addScaledVector(tmp.dir, dims.L * 0.9);
            cine.tail.copy(tmp.pos).addScaledVector(tmp.dir, -dims.L * 0.2);
            const r = segmentRect(cine.nose, cine.tail, dims.d * 1.2, cam, 0.01, cine.va, cine.vb);
            if (r) {
              lens.blurOn = true;
              lens.blurUv.set(bx, by);
              // Rectangle (UV) the streak can reach: the body now, and where it was at the shutter's start.
              lens.blurRect.set(Math.min(r.x0, r.x0 - bx * 2) * 0.5 + 0.5, Math.min(r.y0, r.y0 - by * 2) * 0.5 + 0.5, Math.max(r.x1, r.x1 - bx * 2) * 0.5 + 0.5, Math.max(r.y1, r.y1 - by * 2) * 0.5 + 0.5);
              const dist = cam.position.distanceTo(tmp.pos);
              lens.blurDepth.set(Math.max(0.1, dist - dims.L * 1.2), dist + dims.L * 1.2);
              const au = simAudit();
              if (au) {
                au.blurFrames = (au.blurFrames ?? 0) + 1;
                au.blurMaxPx = Math.max(au.blurMaxPx ?? 0, Math.hypot(bx * size.width, by * size.height));
              }
            }
          }
        }
        cine.prevNdc.copy(ndcNow);
        cine.prevValid = true;
      } else cine.prevValid = false;
    }
    cine.prevT = t;

    // Publish the camera as the sound model's listener (position and right-hand vector).
    if (listener) {
      const l = listener.current ?? (listener.current = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, attached: false, onboard: false });
      const e = cam.matrixWorld.elements;
      l.x = cam.position.x;
      l.y = cam.position.y;
      l.z = cam.position.z;
      l.rx = e[0]!;
      l.ry = e[1]!;
      l.rz = e[2]!;
      l.attached = mode === "chase" || mode === "onboard";
      l.onboard = mode === "onboard";
    }

    // HUD and shell sync at ~10 Hz (no React state inside the frame loop).
    const now = state.clock.elapsedTime;
    if (now - lastHud.current > 0.1) {
      lastHud.current = now;
      const km = flight.units === "km";
      const rel = (v: number, ref: number) => `${Math.round((v / ref) * 100)}%`;
      const inPre = !launched && st.playing && choreo.preLaunchS > 0 && (st.pre ?? 0) < choreo.preLaunchS;
      if (hud.time.current) hud.time.current.textContent = inPre ? `T−${(choreo.preLaunchS - (st.pre ?? 0)).toFixed(1)} s` : `T+${t.toFixed(1)} s`;
      if (hud.phase.current) hud.phase.current.textContent = inPre ? choreo.preLabel ?? "Preparing" : !launched ? (plan ? "Target inbound" : "On launcher") : t >= dur ? "Segment complete" : hitDone ? "Intercept (illustrative)" : PHASE_LABEL[s.phase] ?? s.phase;
      if (hud.altitude.current) hud.altitude.current.textContent = km ? `${(s.h / 1000).toFixed(s.h < 10_000 ? 2 : 1)} km` : rel(s.h, prepared.apogeeM);
      if (hud.downrange.current) hud.downrange.current.textContent = km ? `${(s.s / 1000).toFixed(s.s < 10_000 ? 2 : 1)} km` : rel(s.s, prepared.extent);
      if (hud.speed.current) hud.speed.current.textContent = km ? `M ${s.mach.toFixed(2)} · ${Math.round(s.v)} m/s` : "Not calibrated";
      if (hud.q.current) hud.q.current.textContent = km ? `${(s.q / 1000).toFixed(0)} kPa` : "Not calibrated";
      if (hud.lens?.current) hud.lens.current.textContent = `${Math.round(lensRef.current.focalMm)} mm`;
      onTick(t, t >= dur, inPre);
      if (t >= dur) st.playing = false;
    }
  });

  // P2-10: with an intercept the drawn path ends at the meeting point; the target's track is drawn too.
  const pathPoints = useMemo(() => {
    if (!plan) return prepared.path;
    const step = Math.max(1, Math.floor(flight.samples.length / 600));
    const pts = flight.samples.filter((p, i) => i % step === 0 && p.t <= plan.tHit).map((p) => new THREE.Vector3(p.s, p.h + prepared.launchH, 0));
    pts.push(new THREE.Vector3(...plan.hit));
    return pts;
  }, [plan, prepared, flight]);
  // P3: the trace is coloured by flight phase in the round's signature colours (boost, sustain,
  // coast), toned down against bright skies so it stays readable.
  const pathColors = useMemo(() => {
    if (!signature) return null;
    const step = Math.max(1, Math.floor(flight.samples.length / 600));
    const picked = flight.samples.filter((x, i) => i % step === 0 && (!plan || x.t <= plan.tHit));
    const k = timeOfDay === "night" ? 1 : timeOfDay === "day" ? 0.55 : 0.75;
    const tone = (hex: string): [number, number, number] => {
      const c = new THREE.Color(hex).multiplyScalar(k);
      return [c.r, c.g, c.b];
    };
    const boost = tone(signature.trace.boost);
    const sustain = tone(signature.trace.sustain);
    const coast = tone(signature.trace.coast);
    const cols = picked.map((x) => (x.thrust > 0 ? (x.phase === "sustain" ? sustain : boost) : coast));
    if (plan) cols.push(cols[cols.length - 1] ?? coast);
    return cols.length === pathPoints.length ? cols : null;
  }, [signature, flight, plan, timeOfDay, pathPoints.length]);
  const targetTrack = useMemo(() => (plan ? [new THREE.Vector3(...targetPosition(plan, -choreo.preLaunchS - 4)), new THREE.Vector3(...plan.hit)] : null), [plan, choreo.preLaunchS]);
  const targetGlowGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-2.75, -0.38, 0]), 3));
    return g;
  }, []);
  useEffect(() => () => targetGlowGeo.dispose(), [targetGlowGeo]);

  const nozzleR = dims.d / 2;
  const plumeLen = Math.max(dims.L * 0.9, dims.d * 8);
  const sun = useMemo(() => sunDir.clone().multiplyScalar(400_000), [sunDir]);

  return (
    <LabelRegistry.Provider value={labelSet}>
      {/* P2-4: sampling the photographed HDR sky is the heaviest pass under a software renderer
          (measured 2.3 against 12.9 fps), so there the procedural sky is used. */}
      {!soft && <PhotoSky time={timeOfDay} res={photoRes} onReady={onPhoto} />}
      {!photoInfo && <Sky distance={450_000} sunPosition={[sun.x, sun.y, sun.z]} turbidity={sky.turbidity} rayleigh={sky.rayleigh} mieCoefficient={0.005} mieDirectionalG={0.86} />}
      {timeOfDay === "night" && <Stars radius={300_000} depth={50_000} count={4000} factor={6000} saturation={0} fade />}
      <fog attach="fog" args={[fogColor, 6_000, Math.max(160_000, prepared.extent * 1.4)]} />
      <hemisphereLight args={[sky.hemiSky, openSea ? "#1d3a50" : ENV_GROUND_PALETTE[landEnv].hazeBias, sky.hemiI]} />
      <directionalLight
        position={[keyDir.x * 200, Math.max(20, keyDir.y * 200), keyDir.z * 200]}
        intensity={sky.sunI}
        color={sky.sun}
        castShadow
        shadow-mapSize={[TIERS[quality].shadowMapPx, TIERS[quality].shadowMapPx]}
        shadow-radius={TIERS[quality].shadowRadius}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-camera-near={1}
        shadow-camera-far={600}
      />

      {openSea ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[prepared.extent / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1_600_000, 1_600_000]} />
          <primitive object={seaMat} attach="material" />
        </mesh>
      ) : env === "coastal_range" ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-400_000 + shore, 0, 0]} receiveShadow>
            <planeGeometry args={[800_000, 1_600_000]} />
            <meshStandardMaterial map={groundTex} color={farTint} roughness={1} metalness={0} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[400_000 + shore, -0.02, 0]} receiveShadow>
            <planeGeometry args={[800_000, 1_600_000]} />
            <primitive object={coastSeaMat} attach="material" />
          </mesh>
        </>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[prepared.extent / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1_600_000, 1_600_000]} />
          <meshStandardMaterial map={groundTex} color={farTint} roughness={1} metalness={0} />
        </mesh>
      )}
      {!openSea && <Hills radius={Math.max(40_000, prepared.extent * 1.25)} env={landEnv} haze={fogColor} />}
      {nearField && (
        <>
          <NearTerrain
            env={landEnv}
            tex={groundTex}
            quality={quality}
            photoGround={!soft}
            onPhotoMean={setPhotoMean}
            farTint={farTint}
            maxX={env === "coastal_range" ? shore : Infinity}
            plane={
              env === "coastal_range"
                ? { cx: -400_000 + shore, w: 800_000, d: 1_600_000, repX: groundTex?.repeat.x ?? 4000, repZ: groundTex?.repeat.y ?? 4000 }
                : { cx: prepared.extent / 2, w: 1_600_000, d: 1_600_000, repX: groundTex?.repeat.x ?? 4000, repZ: groundTex?.repeat.y ?? 4000 }
            }
          />
          {!soft && <Flora env={landEnv} quality={quality} maxX={env === "coastal_range" ? shore : Infinity} />}
          {/* P2-3: generic battery site furniture (not this system's equipment, not a real site). */}
          <BatterySite paint={platformPaint} at={(x, z) => terrainHeight(landEnv, x, z)} crew={false} />
          {/* P3: live crew who flinch at ignition and follow the round, a viewing stand of observers,
              a camouflage net over the post and a tracking camera (fewer figures at Standard). */}
          {!soft && (
            <LaunchSiteLife at={(x, z) => terrainHeight(landEnv, x, z)} sim={sim} missile={missileRef} ignitionT={prepared.ignitionT} reducedMotion={reducedMotion} dense={quality !== "standard"} />
          )}
        </>
      )}
      <GroundGrid extent={prepared.extent} color={openSea ? "#4f7a96" : ENV_GROUND_PALETTE[landEnv].ridgeColor} />
      {!openSea && <ContactShadows position={[0, 0.06, 0]} scale={60} opacity={0.45} blur={2.4} far={14} frames={1} />}

      {naval ? (
        <>
          <group ref={shipRef}>
            <Platform platform={platform} elevationRad={elevationRad} air={air} paint={platformPaint} launcher={props.launcher ?? null} anim={anim} ship={shipArchetypeFor(props.platformRecord)} />
          </group>
          {!soft && <ShipWake arch={shipArchetypeFor(props.platformRecord)} nightK={timeOfDay === "night" ? 1 : 0} reducedMotion={reducedMotion} />}
        </>
      ) : (
        <Platform platform={platform} elevationRad={elevationRad} air={air} paint={platformPaint} launcher={props.launcher ?? null} anim={anim} ship={shipArchetypeFor(props.platformRecord)} />
      )}
      {padFx.on && scorchTex && (
        <mesh ref={scorchRef} visible={false} position={[padFx.x, terrainHeight(landEnv, padFx.x, 0) + 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[padFx.radius * 1.4, 40]} />
          <meshStandardMaterial map={scorchTex} transparent opacity={0} depthWrite={false} roughness={1} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
      {dustGeo && !soft && <points geometry={dustGeo} material={dustMat} frustumCulled={false} renderOrder={3} />}
      {hazeMat && (
        <mesh ref={hazeRef} visible={false} material={hazeMat} position={[padFx.x, terrainHeight(landEnv, padFx.x, 0), 0]} renderOrder={4}>
          <primitive object={hazeGeo} attach="geometry" />
        </mesh>
      )}

      <group ref={missileRef}>
        <AirframeModel a={air} part="upper" segments={28} />
        <group ref={boosterRef}>
          <AirframeModel a={air} part="booster" segments={28} />
        </group>
        {/* The plume starts at the nozzle exit, just aft of the tail. */}
        <group ref={plumeRef} visible={false} position={[0, -air.nozzle.len, 0]}>
          {/* Cones hang from the nozzle (y = 0) so scaling stretches them away from it. */}
          <group ref={flameRef}>
            {/* Flares from the nozzle (top, y = 0) towards the tail. */}
            <mesh position={[0, -plumeLen / 2, 0]} material={plumeOuter}>
              <cylinderGeometry args={[nozzleR * 1.0, nozzleR * 2.5, plumeLen, 28, 1, true]} />
            </mesh>
          </group>
          <group ref={coreRef}>
            <mesh position={[0, -plumeLen * 0.25, 0]} material={plumeCore}>
              <cylinderGeometry args={[nozzleR * 0.82, nozzleR * 0.3, plumeLen * 0.5, 20, 1, true]} />
            </mesh>
          </group>
          <points geometry={glareGeo} material={glareMat} frustumCulled={false} renderOrder={5} />
        </group>
      </group>
      <pointLight ref={lightRef} color="#ff9b45" intensity={0} distance={Math.max(120, dims.L * 40)} decay={2} />
      <ForceRigObject rig={forceRig} />
      {cover.show && (
        <mesh ref={coverRef} position={cover.mouth} castShadow>
          <cylinderGeometry args={[cover.r, cover.r * 0.96, 0.12, 28]} />
          <meshStandardMaterial color={platformPaint.frame} roughness={0.7} metalness={0.25} />
        </mesh>
      )}
      {cover.show && (
        <mesh ref={coverDustRef} visible={false} renderOrder={4}>
          <sphereGeometry args={[1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshBasicMaterial color={naval ? "#e9eef2" : "#8f8063"} transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {air.boosterEnd !== null && (
        <group ref={spentRef} visible={false}>
          <AirframeModel a={air} part="booster" segments={24} />
        </group>
      )}

      <mesh geometry={prepared.ribbon} material={ribbonMat} frustumCulled={false} renderOrder={2} />
      <points geometry={prepared.cloud} material={cloudMat} frustumCulled={false} renderOrder={3} />
      <points geometry={prepared.trail} material={trailMat} frustumCulled={false} renderOrder={3} />

      {showTrace && pathPoints.length > 1 && (
        <Line
          key={pathColors ? "phase-trace" : "plain-trace"}
          points={pathPoints}
          color={pathColors ? "#ffffff" : timeOfDay === "night" ? "#9fc1e6" : "#12283b"}
          vertexColors={pathColors ?? undefined}
          lineWidth={pathColors ? 1.8 : 1.4}
          dashed
          dashSize={Math.max(50, prepared.extent / 120)}
          gapSize={Math.max(30, prepared.extent / 200)}
          transparent
          opacity={0.7}
        />
      )}
      {showTrace && targetTrack && (
        <Line points={targetTrack} color="#c2410c" lineWidth={1.2} dashed dashSize={40} gapSize={30} transparent opacity={0.6} />
      )}
      {showLabels && (
        <>
          {plan ? (
            <LabelSprite text="Intercept point (illustrative)" position={new THREE.Vector3(...plan.hit)} />
          ) : (
            <>
              <LabelSprite text={documentedLabels.altitude ?? `Apogee ${flight.units === "km" ? `${(flight.apogeeM / 1000).toFixed(1)} km (model)` : "(relative)"}`} position={prepared.apogee} />
              <LabelSprite text={documentedLabels.range ?? "End of modelled segment"} position={prepared.end} />
            </>
          )}
          <LabelSprite text="Launch point" position={new THREE.Vector3(0, prepared.launchH + 4, 0)} />
        </>
      )}
      {plan && fx && (
        <>
          <TargetModel root={targetRoot} pieces={pieceRefs} strobe={strobeRef}>
            <points geometry={targetGlowGeo} material={targetGlowMat} frustumCulled={false} renderOrder={5} />
            <group ref={targetLabelRef}>
              <LabelSprite text="Target drone (illustrative)" position={new THREE.Vector3(0, 1.4, 0)} />
            </group>
          </TargetModel>
          <instancedMesh ref={fragRef} args={[fragGeo, fragMat, fx.pieces.small.length]} visible={false} castShadow frustumCulled={false} />
          <points geometry={fx.burst} material={burstMat} frustumCulled={false} renderOrder={3} />
          <points geometry={fx.debrisSmoke} material={debrisSmokeMat} frustumCulled={false} renderOrder={3} />
          <points geometry={fx.sparks} material={sparkMat} frustumCulled={false} renderOrder={6} />
          <points geometry={flashGeo} material={flashMat} frustumCulled={false} renderOrder={7} />
          <pointLight ref={burstLightRef} position={plan.hit} color="#ffb070" intensity={0} distance={0} decay={2} />
        </>
      )}
      {cameraMode === "free" && <OrbitControls makeDefault enableDamping minDistance={3} maxDistance={900_000} maxPolarAngle={Math.PI / 2.02} />}
      {!photoInfo && <SkyEnvironment sun={sun} turbidity={sky.turbidity} rayleigh={sky.rayleigh} intensity={ENV_INTENSITY[timeOfDay]} />}
      {TIERS[quality].effects && <CinematicEffects timeOfDay={timeOfDay} lens={lensRef} msaa={TIERS[quality].msaa} />}
    </LabelRegistry.Provider>
  );
}

/** P2-4: true when WebGL is drawn on the CPU (SwiftShader, llvmpipe, Microsoft Basic Render). */
function isSoftwareRenderer(gl: THREE.WebGLRenderer): boolean {
  try {
    const ctx = gl.getContext();
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

export default function LaunchSimulatorScene(props: SceneProps) {
  const [soft, setSoft] = React.useState(false);
  const { onSoftwareRenderer } = props;
  return (
    <Canvas
      shadows={TIERS[props.quality].effects && !soft ? "percentage" : false}
      dpr={soft ? 0.6 : TIERS[props.quality].dpr}
      camera={{ position: [-40, 12, 36], fov: 42, near: 0.3, far: 3_000_000 }}
      gl={{ antialias: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        if (isSoftwareRenderer(gl)) {
          setSoft(true);
          onSoftwareRenderer?.();
        }
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          props.onFail();
        });
      }}
    >
      <PerformanceMonitor onDecline={() => props.onPerformanceDrop?.()} />
      <SceneContent {...props} softwareRenderer={soft} />
    </Canvas>
  );
}
