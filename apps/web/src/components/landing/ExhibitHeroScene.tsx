"use client";
/* eslint-disable react-hooks/immutability -- three.js lights, planes and materials are mutated in useFrame by design (as in LaunchSimulatorScene). */

import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { AirframeModel } from "../airframe-model";
import { bodyRadiusAt, resolveAirframe, sideProfile, specFor, type AirframeSpec, type ResolvedAirframe } from "@/domain/airframe-spec";
import { SKY_ORDER, skyMixAt, type SkyTime } from "@/domain/landing-effects";
import type { SilhouetteType } from "@/domain/types";

/**
 * P3 exhibit hero: one researched round standing on a plinth at true scale beside a 1.8 m figure,
 * the whole set fitted to the frame. On arrival (and whenever the reader picks another round) a
 * scan plane rises from the plinth and turns the drawing's linework into lit metal: the record
 * becoming the object. That reveal is the page's one orchestrated motion; with reduced motion the
 * exhibit simply stands finished. Light follows the photographed sky behind the canvas (dawn to
 * night as the hero scrolls). Scene colours are stage artwork, a documented exception in
 * tests/unit/colour-literal-guard.test.ts.
 */

export interface HeroExhibit {
  missileId: string;
  lengthM: number;
  diameterM: number;
  airframe: AirframeSpec | null;
  silhouette: SilhouetteType;
}

/** Written by the wrapper's pointer and scroll handlers, read every frame. */
export interface HeroControls {
  /** Pointer over the stage, -1..1 on each axis (0 when away). */
  pointer: { x: number; y: number };
  /** Turn added by dragging or the arrow keys (radians) and its velocity (rad/s). */
  yaw: number;
  yawVel: number;
  /** Hero scroll progress 0..1, the same measure as the photographed sky. */
  sky: number;
  /** Set by the scene: asks for a redraw (needed when frames are drawn on demand). */
  invalidate?: () => void;
}

export interface ExhibitHeroSceneProps {
  exhibit: HeroExhibit;
  /** Changes when the reader picks another exhibit: the reveal plays again. */
  revealKey: number;
  reducedMotion: boolean;
  /** False while the hero is off screen: no frames are drawn. */
  visible: boolean;
  controls: React.MutableRefObject<HeroControls>;
  /** Called once the reveal has finished (or at once with reduced motion). */
  onRevealed?: () => void;
  /** Called when the canvas exists, so the 2D stand-in drawing can step aside. */
  onReady?: () => void;
}

/** Plinth plus round, in scene units: every exhibit fills the same frame. */
const DISPLAY_H = 4.2;
/** True-scale set pieces, metres. */
const PLINTH_H_M = 0.55;
const REVEAL_S = 2.6;
const REVEAL_DELAY_S = 0.35;

const CAMERA_BASE = new THREE.Vector3(0.4, DISPLAY_H * 0.56, 10.2);
const LOOK_AT = new THREE.Vector3(0, DISPLAY_H * 0.47, 0);

const LINE_INK = "#8f9cff";
const SCAN_INK = "#ffb547";
const PLINTH = "#1a1e3a";
const FIGURE = "#2b3154";

/** Light per sky time, blended by the same weights as the photographed sky. */
const LIGHT: Record<SkyTime, { key: string; keyI: number; keyDir: [number, number, number]; rim: string; rimI: number; sky: string; ground: string; hemiI: number }> = {
  dawn: { key: "#ffc796", keyI: 2.8, keyDir: [4.5, 2.4, 3.2], rim: "#8f9cff", rimI: 1.4, sky: "#6d72a8", ground: "#2a2230", hemiI: 0.7 },
  day: { key: "#fff3e4", keyI: 3.2, keyDir: [2.6, 6, 3.6], rim: "#c3ccff", rimI: 0.9, sky: "#8fa3c8", ground: "#3a3a42", hemiI: 0.85 },
  dusk: { key: "#ff9a5c", keyI: 2.6, keyDir: [-4.6, 1.8, 3.2], rim: "#7d8cf0", rimI: 1.7, sky: "#4c3f72", ground: "#2a1d26", hemiI: 0.6 },
  night: { key: "#9fb2e0", keyI: 1.4, keyDir: [-2.6, 4.4, 2.8], rim: "#7d8cf0", rimI: 2.2, sky: "#1f2550", ground: "#0c0e1c", hemiI: 0.5 },
};

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function halfSpanOf(a: ResolvedAirframe): number {
  const side = sideProfile(a);
  return Math.max(a.d / 2, ...side.body.map(([, y]) => Math.abs(y)), ...side.surfaces.flatMap((s) => s.points.map(([, y]) => Math.abs(y))));
}

/** A radial fade so the stage floor melts into the photographed sky instead of ending at an edge. */
function makeFloorAlpha(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.35, "#b0b0b0");
  grad.addColorStop(0.75, "#3a3a3a");
  grad.addColorStop(1, "#000000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** A standing figure 1.8 m tall: the scale reference beside every exhibit. */
function Figure({ x, z }: { x: number; z: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: FIGURE, roughness: 0.82, metalness: 0.05 }), []);
  return (
    <group position={[x, 0, z]} rotation={[0, -0.75, 0]}>
      <mesh position={[-0.095, 0.455, 0]} material={mat} castShadow>
        <capsuleGeometry args={[0.068, 0.78, 4, 10]} />
      </mesh>
      <mesh position={[0.095, 0.455, 0]} material={mat} castShadow>
        <capsuleGeometry args={[0.068, 0.78, 4, 10]} />
      </mesh>
      <mesh position={[0, 1.18, 0]} material={mat} castShadow>
        <capsuleGeometry args={[0.165, 0.42, 6, 14]} />
      </mesh>
      <mesh position={[-0.245, 1.11, 0.02]} rotation={[0.06, 0, 0.07]} material={mat} castShadow>
        <capsuleGeometry args={[0.048, 0.6, 4, 8]} />
      </mesh>
      <mesh position={[0.245, 1.11, 0.02]} rotation={[0.06, 0, -0.07]} material={mat} castShadow>
        <capsuleGeometry args={[0.048, 0.6, 4, 8]} />
      </mesh>
      <mesh position={[0, 1.645, 0]} material={mat} castShadow>
        <sphereGeometry args={[0.105, 18, 14]} />
      </mesh>
    </group>
  );
}

function Exhibit({ exhibit, revealKey, reducedMotion, controls, onRevealed }: Omit<ExhibitHeroSceneProps, "visible" | "onReady">) {
  const invalidate = useThree((s) => s.invalidate);
  const a = useMemo(() => {
    const spec = specFor(exhibit.missileId, exhibit.silhouette, exhibit.airframe ? [exhibit.airframe] : []);
    return resolveAirframe(spec, exhibit.lengthM, exhibit.diameterM);
  }, [exhibit]);
  const s = DISPLAY_H / (PLINTH_H_M + a.L);
  const halfSpan = useMemo(() => halfSpanOf(a), [a]);
  const plinthR = Math.max(0.55, halfSpan + 0.28, a.d * 1.8);

  const turnRef = useRef<THREE.Group>(null);
  const solidRef = useRef<THREE.Group>(null);
  const wireRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const solidPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  const wirePlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const wireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: LINE_INK,
        wireframe: true,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        toneMapped: false,
        clippingPlanes: [wirePlane],
      }),
    [wirePlane]
  );
  const clock = useRef<{ start: number | null; done: boolean }>({ start: null, done: false });
  useLayoutEffect(() => {
    const c = controls.current;
    c.invalidate = invalidate;
    return () => {
      if (c.invalidate === invalidate) c.invalidate = undefined;
    };
  }, [controls, invalidate]);

  useLayoutEffect(() => {
    solidRef.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        mat.clippingPlanes = [solidPlane];
        mat.clipShadows = true;
        mat.needsUpdate = true;
      }
    });
    wireRef.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = wireMat;
    });
    clock.current = { start: null, done: false };
    invalidate();
  }, [a, revealKey, solidPlane, wireMat, invalidate]);

  useLayoutEffect(() => () => wireMat.dispose(), [wireMat]);

  useFrame((state, dt) => {
    const c = controls.current;
    const now = state.clock.elapsedTime;
    if (clock.current.start === null) clock.current.start = now;
    const baseW = PLINTH_H_M * s;
    const topW = (PLINTH_H_M + a.L) * s;
    const k = reducedMotion ? 1 : smoothstep((now - clock.current.start - REVEAL_DELAY_S) / REVEAL_S);
    const h = baseW + k * (topW - baseW + 0.08);
    solidPlane.constant = k >= 1 ? 1e4 : h;
    wirePlane.constant = -h;

    // The scan ring hugs the body where the plane is, then fades once the nose is reached.
    const station = Math.min(a.L, Math.max(0, h / s - PLINTH_H_M));
    const r = (bodyRadiusAt(a.spec, a.L, a.d, station) + 0.04) * s * 1.35;
    const fade = k >= 1 ? 0 : Math.min(1, k * 8) * (1 - smoothstep((k - 0.9) / 0.1));
    if (ringRef.current) {
      ringRef.current.position.y = h;
      ringRef.current.scale.setScalar(Math.max(r, 0.02));
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.95 * fade;
      ringRef.current.visible = fade > 0.01;
    }
    if (haloRef.current) {
      haloRef.current.position.y = h;
      haloRef.current.scale.setScalar(Math.max(r * 2.4, 0.05));
      (haloRef.current.material as THREE.MeshBasicMaterial).opacity = 0.22 * fade;
      haloRef.current.visible = fade > 0.01;
    }
    if (k >= 1 && !clock.current.done) {
      clock.current.done = true;
      onRevealed?.();
    }

    // Dragging (or the arrow keys) turns the exhibit with a little inertia; scrolling turns it too.
    c.yaw += c.yawVel * dt;
    c.yawVel *= Math.exp(-dt * 3.2);
    if (Math.abs(c.yawVel) < 1e-3) c.yawVel = 0;
    if (turnRef.current) turnRef.current.rotation.y = 0.55 + c.yaw + (reducedMotion ? 0 : c.sky * 0.9);
  });

  return (
    <group scale={s}>
      <group ref={turnRef}>
        {/* Plinth: dark stone with a thin amber inlay at the top edge. */}
        <mesh position={[0, PLINTH_H_M / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[plinthR, plinthR * 1.06, PLINTH_H_M, 64]} />
          <meshPhysicalMaterial color={PLINTH} roughness={0.38} metalness={0.15} clearcoat={0.55} clearcoatRoughness={0.4} />
        </mesh>
        <mesh position={[0, PLINTH_H_M + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[plinthR * 0.955, plinthR * 0.985, 96]} />
          <meshBasicMaterial color={SCAN_INK} toneMapped={false} transparent opacity={0.85} />
        </mesh>
        <group position={[0, PLINTH_H_M, 0]}>
          <group ref={solidRef}>
            <AirframeModel a={a} finish="exhibit" />
          </group>
          <group ref={wireRef}>
            <AirframeModel a={a} finish="exhibit" segments={14} />
          </group>
        </group>
      </group>
      {/* The scan plane's ring and its soft halo (world height is set every frame). */}
      <group scale={1 / s}>
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.9, 1, 96]} />
          <meshBasicMaterial color={SCAN_INK} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <circleGeometry args={[1, 64]} />
          <meshBasicMaterial color={SCAN_INK} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <Figure x={-(plinthR + 0.7)} z={0.5} />
    </group>
  );
}

function Rig({ controls, reducedMotion }: { controls: React.MutableRefObject<HeroControls>; reducedMotion: boolean }) {
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const presets = useMemo(
    () =>
      Object.fromEntries(
        SKY_ORDER.map((t) => [t, { ...LIGHT[t], keyC: new THREE.Color(LIGHT[t].key), rimC: new THREE.Color(LIGHT[t].rim), skyC: new THREE.Color(LIGHT[t].sky), groundC: new THREE.Color(LIGHT[t].ground) }])
      ) as Record<SkyTime, (typeof LIGHT)[SkyTime] & { keyC: THREE.Color; rimC: THREE.Color; skyC: THREE.Color; groundC: THREE.Color }>,
    []
  );
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const c = controls.current;
    const { weights } = skyMixAt(c.sky);
    const key = keyRef.current;
    const rim = rimRef.current;
    const hemi = hemiRef.current;
    if (key && rim && hemi) {
      key.color.setRGB(0, 0, 0);
      rim.color.setRGB(0, 0, 0);
      hemi.color.setRGB(0, 0, 0);
      hemi.groundColor.setRGB(0, 0, 0);
      dir.set(0, 0, 0);
      let keyI = 0;
      let rimI = 0;
      let hemiI = 0;
      for (const t of SKY_ORDER) {
        const w = weights[t];
        if (w <= 0) continue;
        const p = presets[t];
        key.color.r += p.keyC.r * w;
        key.color.g += p.keyC.g * w;
        key.color.b += p.keyC.b * w;
        rim.color.r += p.rimC.r * w;
        rim.color.g += p.rimC.g * w;
        rim.color.b += p.rimC.b * w;
        hemi.color.r += p.skyC.r * w;
        hemi.color.g += p.skyC.g * w;
        hemi.color.b += p.skyC.b * w;
        hemi.groundColor.r += p.groundC.r * w;
        hemi.groundColor.g += p.groundC.g * w;
        hemi.groundColor.b += p.groundC.b * w;
        dir.x += p.keyDir[0] * w;
        dir.y += p.keyDir[1] * w;
        dir.z += p.keyDir[2] * w;
        keyI += p.keyI * w;
        rimI += p.rimI * w;
        hemiI += p.hemiI * w;
      }
      key.position.copy(dir);
      key.intensity = keyI;
      rim.intensity = rimI;
      hemi.intensity = hemiI;
    }
    const cam = state.camera;
    if (!reducedMotion) {
      const k = 1 - Math.exp(-dt * 2.6);
      cam.position.x += (CAMERA_BASE.x + c.pointer.x * 0.5 - cam.position.x) * k;
      cam.position.y += (CAMERA_BASE.y - c.pointer.y * 0.28 - cam.position.y) * k;
    }
    cam.lookAt(LOOK_AT);
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} intensity={0.7} />
      <directionalLight
        ref={keyRef}
        position={[4, 3, 3]}
        intensity={2.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={5}
        shadow-camera-bottom={-1}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
      />
      <directionalLight ref={rimRef} position={[-3, 4.5, -5]} intensity={1.4} />
    </>
  );
}

function Floor() {
  const alpha = useMemo(() => makeFloorAlpha(), []);
  useLayoutEffect(() => () => alpha?.dispose(), [alpha]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[6, 96]} />
      <meshStandardMaterial color="#090b1a" roughness={0.92} metalness={0} envMapIntensity={0.15} transparent alphaMap={alpha ?? undefined} opacity={0.88} depthWrite={false} />
    </mesh>
  );
}

export default function ExhibitHeroScene({ exhibit, revealKey, reducedMotion, visible, controls, onRevealed, onReady }: ExhibitHeroSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={!visible ? "never" : reducedMotion ? "demand" : "always"}
      camera={{ position: [CAMERA_BASE.x, CAMERA_BASE.y, CAMERA_BASE.z], fov: 30, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl, camera }) => {
        gl.localClippingEnabled = true;
        gl.setClearColor(0x000000, 0);
        camera.lookAt(LOOK_AT);
        onReady?.();
      }}
    >
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.4} color="#7d8cf0" scale={[14, 6, 1]} position={[0, 7, -5]} />
        <Lightformer form="rect" intensity={2.2} color="#ffb06a" scale={[16, 1.4, 1]} position={[0, 0.8, -7]} />
        <Lightformer form="rect" intensity={1.1} color="#d4dbff" scale={[3, 7, 1]} position={[7, 3, 2]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer form="circle" intensity={0.9} color="#ffffff" scale={2.4} position={[-6, 5, 4]} />
      </Environment>
      <Rig controls={controls} reducedMotion={reducedMotion} />
      <Exhibit key={exhibit.missileId} exhibit={exhibit} revealKey={revealKey} reducedMotion={reducedMotion} controls={controls} onRevealed={onRevealed} />
      <Floor />
      {/* The plinth is round and the figure stands still, so the floor's soft contact shadow is baked
          once per exhibit; the round's own shadow on the plinth comes from the key light. */}
      <ContactShadows key={`shadow-${exhibit.missileId}`} position={[0, 0.002, 0]} opacity={0.55} scale={9} blur={2.4} far={4.5} resolution={512} color="#05060f" frames={1} />
    </Canvas>
  );
}
