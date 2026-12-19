"use client";
/* eslint-disable react-hooks/immutability -- three.js transforms are set in useFrame by design (as in LaunchSimulatorScene). */

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/**
 * P3: the people and furniture around a land launch, alive. Generic crew stand at a safe distance
 * (40 m or more from the launcher, as in P2-4), breathe and shift their weight while they wait,
 * flinch at ignition, then turn to follow the round: observers raise binoculars, a spotter points,
 * an operator keeps a hand on a headset. A viewing stand holds more observers further back; a
 * camouflage net covers the command post and a tripod tracking camera follows the flight.
 *
 * Nothing here depicts a real person, unit or site. Colours are stage artwork, a documented
 * exception in tests/unit/colour-literal-guard.test.ts.
 */

export type CrewRole = "observer" | "spotter" | "operator" | "guard";

export interface CrewSpot {
  x: number;
  z: number;
  /** Heading (radians) the figure faces before launch; 0 faces +x (downrange). */
  yaw: number;
  role: CrewRole;
  /** Extra height (e.g. standing on the viewing stand). */
  lift?: number;
}

/** Ground crew near the battery and observers on the stand, all well clear of the launcher. */
export const LIVE_CREW: CrewSpot[] = [
  { x: 2, z: -45, yaw: 1.2, role: "guard" },
  { x: 4, z: -46, yaw: 1.4, role: "spotter" },
  { x: 13, z: -46, yaw: 1.9, role: "observer" },
  { x: 18, z: -48, yaw: 2.2, role: "operator" },
  { x: -3, z: -46, yaw: 0.9, role: "guard" },
  { x: 30, z: -43, yaw: 2.3, role: "observer" },
  { x: 9, z: -37, yaw: 1.6, role: "operator" },
  { x: -10, z: -40, yaw: 0.7, role: "spotter" },
];

const STAND = { x: -26, z: -74, yaw: 1.05, h: 1.25 };
export const STAND_CREW: CrewSpot[] = [-3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.4].map((dz, i) => ({
  x: STAND.x + Math.sin(STAND.yaw) * dz * 0.2,
  z: STAND.z + dz,
  yaw: STAND.yaw + (i % 3 - 1) * 0.08,
  role: i % 3 === 0 ? "spotter" : "observer",
  lift: STAND.h,
}));

const UNIFORM = "#59613f";
const UNIFORM_DARK = "#3a3f2c";
const SKIN = "#9a7357";
const BOOT = "#1d1e1a";
const METAL = "#2b2e30";

interface CrewMats {
  uniform: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  boot: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
}

interface CrewGeos {
  leg: THREE.BufferGeometry;
  boot: THREE.BufferGeometry;
  torso: THREE.BufferGeometry;
  vest: THREE.BufferGeometry;
  arm: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  helmet: THREE.BufferGeometry;
  binos: THREE.BufferGeometry;
}

function useCrewKit(): { mats: CrewMats; geos: CrewGeos } {
  const kit = useMemo(() => {
    const mats: CrewMats = {
      uniform: new THREE.MeshStandardMaterial({ color: UNIFORM, roughness: 0.9 }),
      dark: new THREE.MeshStandardMaterial({ color: UNIFORM_DARK, roughness: 0.85 }),
      skin: new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.7 }),
      boot: new THREE.MeshStandardMaterial({ color: BOOT, roughness: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: METAL, roughness: 0.5, metalness: 0.4 }),
    };
    // Arms hang from the shoulder (y = 0) downwards, so rotating the group swings them.
    const arm = new THREE.CapsuleGeometry(0.05, 0.5, 4, 8).translate(0, -0.3, 0);
    const geos: CrewGeos = {
      leg: new THREE.CapsuleGeometry(0.07, 0.72, 4, 8).translate(0, 0.43, 0),
      boot: new THREE.BoxGeometry(0.28, 0.11, 0.12).translate(0.05, 0.055, 0),
      torso: new THREE.CapsuleGeometry(0.17, 0.34, 6, 12).translate(0, 0.27, 0),
      vest: new THREE.BoxGeometry(0.3, 0.32, 0.4).translate(0.02, 0.3, 0),
      arm,
      hand: new THREE.SphereGeometry(0.05, 10, 8).translate(0, -0.6, 0),
      head: new THREE.SphereGeometry(0.1, 16, 12).translate(0.01, 0.12, 0),
      helmet: new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.14, 0),
      binos: new THREE.BoxGeometry(0.16, 0.06, 0.15).translate(0.16, 0.11, 0),
    };
    return { mats, geos };
  }, []);
  useEffect(
    () => () => {
      Object.values(kit.mats).forEach((m) => m.dispose());
      Object.values(kit.geos).forEach((g) => g.dispose());
    },
    [kit]
  );
  return kit;
}

interface FigureRefs {
  root: THREE.Group | null;
  torso: THREE.Group | null;
  head: THREE.Group | null;
  armR: THREE.Group | null;
  armL: THREE.Group | null;
  binos: THREE.Mesh | null;
}

function Figure({ kit, refs, role }: { kit: { mats: CrewMats; geos: CrewGeos }; refs: FigureRefs; role: CrewRole }) {
  const { mats, geos } = kit;
  return (
    <group ref={(g) => (refs.root = g)}>
      {[-0.1, 0.1].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh geometry={geos.leg} material={mats.uniform} castShadow />
          <mesh geometry={geos.boot} material={mats.boot} />
        </group>
      ))}
      {/* The torso pivots at the hips, carrying the head and both arms. */}
      <group ref={(g) => (refs.torso = g)} position={[0, 0.9, 0]}>
        <mesh geometry={geos.torso} material={mats.uniform} castShadow />
        <mesh geometry={geos.vest} material={mats.dark} />
        <group ref={(g) => (refs.head = g)} position={[0, 0.55, 0]}>
          <mesh geometry={geos.head} material={mats.skin} />
          <mesh geometry={geos.helmet} material={mats.dark} />
          {role === "observer" && <mesh ref={(m) => (refs.binos = m)} geometry={geos.binos} material={mats.metal} visible={false} />}
        </group>
        <group ref={(g) => (refs.armR = g)} position={[0.02, 0.5, -0.21]}>
          <mesh geometry={geos.arm} material={mats.uniform} />
          <mesh geometry={geos.hand} material={mats.skin} />
        </group>
        <group ref={(g) => (refs.armL = g)} position={[0.02, 0.5, 0.21]}>
          <mesh geometry={geos.arm} material={mats.uniform} />
          <mesh geometry={geos.hand} material={mats.skin} />
        </group>
      </group>
    </group>
  );
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export interface LiveCrewProps {
  spots: CrewSpot[];
  at: (x: number, z: number) => number;
  sim: React.MutableRefObject<{ time: number }>;
  missile: React.RefObject<THREE.Group | null>;
  /** Simulation time the motor lights. */
  ignitionT: number;
  reducedMotion: boolean;
}

/** Crew that wait, flinch at ignition and follow the round. */
export function LiveCrew({ spots, at, sim, missile, ignitionT, reducedMotion }: LiveCrewProps) {
  const kit = useCrewKit();
  const refs = useMemo(() => spots.map<FigureRefs>(() => ({ root: null, torso: null, head: null, armR: null, armL: null, binos: null })), [spots]);
  const look = useMemo(() => spots.map(() => ({ yaw: 0, pitch: 0, lean: 0 })), [spots]);
  const tmp = useMemo(() => ({ m: new THREE.Vector3(), head: new THREE.Vector3() }), []);

  useFrame((state, dt) => {
    const t = sim.current.time;
    const clock = state.clock.elapsedTime;
    const lit = t >= ignitionT && t > 0;
    const since = t - ignitionT;
    const m = missile.current;
    if (m) m.getWorldPosition(tmp.m);
    for (let i = 0; i < spots.length; i++) {
      const r = refs[i]!;
      const spot = spots[i]!;
      const l = look[i]!;
      if (!r.root || !r.torso || !r.head || !r.armR || !r.armL) continue;
      const phase = i * 1.37;
      // Where the round is, relative to this figure's own heading.
      let yawT = Math.sin(clock * 0.35 + phase) * 0.35 * (reducedMotion ? 0 : 1);
      let pitchT = 0;
      if (lit && m) {
        r.head.getWorldPosition(tmp.head);
        const dx = tmp.m.x - tmp.head.x;
        const dz = tmp.m.z - tmp.head.z;
        const dy = tmp.m.y - tmp.head.y;
        const bearing = Math.atan2(-dz, dx);
        yawT = THREE.MathUtils.clamp(wrapAngle(bearing - spot.yaw), -1.5, 1.5);
        pitchT = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.2, 1.35);
      }
      const rate = lit ? 5 : 1.5;
      l.yaw = damp(l.yaw, yawT, rate, dt);
      l.pitch = damp(l.pitch, pitchT, rate, dt);
      // A flinch at ignition (the crack and the light), recovering over about a second.
      const flinch = lit && !reducedMotion && since < 2 ? Math.exp(-since / 0.35) : 0;
      l.lean = damp(l.lean, -0.16 * flinch - 0.12 * Math.max(0, l.pitch - 0.6), 9, dt);
      const breathe = reducedMotion ? 0 : Math.sin(clock * 1.6 + phase) * 0.012;
      // The torso takes part of the turn and leans back to look up; the head does the rest.
      r.torso.rotation.set(0, l.yaw * 0.4, l.lean + breathe);
      r.head.rotation.set(0, l.yaw * 0.6, Math.min(1.1, l.pitch * 0.85));
      r.root.rotation.x = reducedMotion ? 0 : Math.sin(clock * 0.5 + phase) * 0.012;

      // Arms by role: at ease, pointing at the round, binoculars to the eyes, a hand on the headset.
      let rz = 0.05;
      let lz = 0.05;
      let rx = 0;
      let lx = 0;
      if (spot.role === "spotter" && lit) {
        rz = THREE.MathUtils.clamp(Math.PI / 2 + l.pitch, 0.4, 2.9);
        rx = 0.35;
      } else if (spot.role === "observer") {
        const up = lit && since > 0.6 ? Math.min(1, (since - 0.6) / 0.6) : 0;
        rz = 0.05 + up * 1.75;
        lz = 0.05 + up * 1.75;
        rx = up * 0.55;
        lx = -up * 0.55;
        if (r.binos) r.binos.visible = up > 0.6;
      } else if (spot.role === "operator") {
        rz = 2.4;
        rx = -0.25;
        lz = lit && flinch > 0.2 ? 1.6 : 0.15;
      } else if (lit && flinch > 0.3) {
        lz = 1.3;
        lx = -0.3;
      }
      r.armR.rotation.set(rx, 0, damp(r.armR.rotation.z, rz, 7, dt));
      r.armL.rotation.set(lx, 0, damp(r.armL.rotation.z, lz, 7, dt));
    }
  });

  return (
    <group>
      {spots.map((s, i) => (
        <group key={i} position={[s.x, at(s.x, s.z) + (s.lift ?? 0), s.z]} rotation={[0, s.yaw, 0]}>
          <Figure kit={kit} refs={refs[i]!} role={s.role} />
        </group>
      ))}
    </group>
  );
}

/** A leaf-pattern canvas for camouflage netting (alpha-tested, so the gaps show through). */
function makeNetTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, 256, 256);
  const leaves = ["#4c5634", "#5f6a3d", "#3d4429", "#6e6a45", "#525c37"];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 520; i++) {
    g.fillStyle = leaves[i % leaves.length]!;
    g.save();
    g.translate(rnd() * 256, rnd() * 256);
    g.rotate(rnd() * Math.PI);
    g.beginPath();
    g.ellipse(0, 0, 4 + rnd() * 7, 2 + rnd() * 3, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A camouflage net draped over poles, sagging between them. */
function CamoNet({ position, rotation, size }: { position: [number, number, number]; rotation: number; size: [number, number] }) {
  const tex = useMemo(() => makeNetTexture(), []);
  const geo = useMemo(() => {
    const [w, d] = size;
    const g = new THREE.PlaneGeometry(w, d, 28, 22);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2);
      const z = p.getZ(i) / (d / 2);
      const edge = Math.max(Math.abs(x), Math.abs(z));
      // High over the middle on poles, dropping to the ground at the edges, with a lumpy sag.
      const sag = 0.25 * Math.sin(x * 5.1) * Math.sin(z * 4.3);
      p.setY(i, 3.6 * (1 - Math.pow(edge, 3)) + sag - 0.2);
    }
    g.computeVertexNormals();
    return g;
  }, [size]);
  useEffect(() => () => {
    tex?.dispose();
    geo.dispose();
  }, [tex, geo]);
  return (
    <mesh geometry={geo} position={position} rotation={[0, rotation, 0]} castShadow receiveShadow>
      <meshStandardMaterial map={tex ?? undefined} alphaTest={0.5} transparent={false} side={THREE.DoubleSide} roughness={0.95} />
    </mesh>
  );
}

/** A raised viewing stand with a rail, for the observers further back. */
function ViewingStand({ at }: { at: (x: number, z: number) => number }) {
  const y = at(STAND.x, STAND.z);
  return (
    <group position={[STAND.x, y, STAND.z]} rotation={[0, STAND.yaw - Math.PI / 2, 0]}>
      <mesh position={[0, STAND.h - 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.2, 2.4]} />
        <meshStandardMaterial color="#6d6a60" roughness={0.85} />
      </mesh>
      {[-3.9, 3.9].flatMap((x) => [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x, (STAND.h - 0.2) / 2, z]} castShadow>
          <boxGeometry args={[0.14, STAND.h - 0.2, 0.14]} />
          <meshStandardMaterial color="#4a4842" roughness={0.8} />
        </mesh>
      )))}
      <mesh position={[0, STAND.h + 0.5, 1.15]}>
        <boxGeometry args={[8.4, 0.05, 0.05]} />
        <meshStandardMaterial color="#3a3a36" roughness={0.6} metalness={0.3} />
      </mesh>
    </group>
  );
}

/** A tripod tracking camera with a long lens that follows the round. */
function TrackingCamera({ at, sim, missile, ignitionT }: { at: (x: number, z: number) => number; sim: LiveCrewProps["sim"]; missile: LiveCrewProps["missile"]; ignitionT: number }) {
  const pos = useMemo<[number, number, number]>(() => [-14, at(-14, -30), -30], [at]);
  const head = useRef<THREE.Group>(null);
  const tmp = useMemo(() => ({ m: new THREE.Vector3(), h: new THREE.Vector3() }), []);
  useFrame((_, dt) => {
    const h = head.current;
    const m = missile.current;
    if (!h || !m) return;
    const t = sim.current.time;
    let yaw = 0.6;
    let pitch = 0.08;
    if (t > 0 && t >= ignitionT - 0.5) {
      m.getWorldPosition(tmp.m);
      h.getWorldPosition(tmp.h);
      const dx = tmp.m.x - tmp.h.x;
      const dz = tmp.m.z - tmp.h.z;
      yaw = Math.atan2(-dz, dx);
      pitch = Math.atan2(tmp.m.y - tmp.h.y, Math.hypot(dx, dz));
    }
    h.rotation.y = damp(h.rotation.y, yaw, 6, dt);
    h.rotation.z = damp(h.rotation.z, pitch, 6, dt);
  });
  return (
    <group position={pos}>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.35, 0.65, Math.sin(a) * 0.35]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.4, 6]} />
          <meshStandardMaterial color="#2c2f31" roughness={0.6} metalness={0.4} />
        </mesh>
      ))}
      <group ref={head} position={[0, 1.35, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.26, 0.24]} />
          <meshStandardMaterial color="#d8d6cf" roughness={0.5} />
        </mesh>
        <mesh position={[0.45, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.6, 16]} />
          <meshStandardMaterial color="#1b1c1d" roughness={0.35} metalness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** The range's people and furniture around a land launch (live crew, stand, net, camera). */
export function LaunchSiteLife({
  at,
  sim,
  missile,
  ignitionT,
  reducedMotion,
  dense,
}: Omit<LiveCrewProps, "spots"> & { dense: boolean }) {
  const ground = useMemo(() => (dense ? LIVE_CREW : LIVE_CREW.slice(0, 5)), [dense]);
  return (
    <group>
      <LiveCrew spots={ground} at={at} sim={sim} missile={missile} ignitionT={ignitionT} reducedMotion={reducedMotion} />
      {dense && (
        <>
          <ViewingStand at={at} />
          <LiveCrew spots={STAND_CREW} at={at} sim={sim} missile={missile} ignitionT={ignitionT} reducedMotion={reducedMotion} />
          <TrackingCamera at={at} sim={sim} missile={missile} ignitionT={ignitionT} />
        </>
      )}
      <CamoNet position={[8, at(8, -40), -40]} rotation={0.25} size={[10, 8]} />
    </group>
  );
}
