"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { ExteriorZone, ResolvedAirframe } from "@/domain/airframe-spec";
import { AirframeModel, ContainerModel } from "./airframe-model";

interface System3DSceneProps {
  /** Slice F11: the selected round's exterior, laid out in metres from its airframe spec. */
  airframe: ResolvedAirframe;
  /** Labels for the dimension lines, e.g. "5.87 m (cited)". */
  lengthLabel: string;
  diameterLabel: string;
  /** Slice S11: estimated tip-to-tip fin span and its label, when the round has opposed surfaces. */
  spanLabel?: string | null;
  spanM?: number | null;
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
  reducedMotion: boolean;
  explodedExterior: boolean;
  showScale: boolean;
  showContainer: boolean;
  resetSignal: number;
  expandedStage?: boolean;
}

/** The exhibit fits the longest thing on stage (missile or scale figure) into this many units. */
const STAGE_LENGTH = 5.6;
const FLOOR_Y = -1.35;
const FIGURE_HEIGHT_M = 1.8;

/** A screen-sized text label drawn into a canvas texture (no DOM overlay inside the WebGL scene). */
function TextLabel({ text, position, tone = "ink" }: { text: string; position: [number, number, number]; tone?: "ink" | "muted" }) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const fontPx = 36;
    const font = `500 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 36;
    const h = fontPx + 24;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = "rgba(13,18,24,0.88)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tone === "ink" ? "#f3ae5c" : "#cbd5e1";
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 18, h / 2 + 1);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: w / h };
  }, [text, tone]);
  useEffect(() => () => texture.dispose(), [texture]);
  const hgt = 0.04;
  return (
    <sprite position={position} scale={[hgt * aspect, hgt, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} sizeAttenuation={false} />
    </sprite>
  );
}

/** Circular numbered WebGL callout marker matching the 2D schematic zone pins (1–4). */
function PinBadge3D({
  num,
  position,
  active,
  onSelect,
}: {
  num: string;
  position: [number, number, number];
  active: boolean;
  onSelect: () => void;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(48, 48, 40, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#e08e36" : "#0b1016";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#f3ae5c";
    ctx.stroke();
    ctx.fillStyle = active ? "#0b1016" : "#f3ae5c";
    ctx.font = "bold 44px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(num, 48, 51);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [num, active]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite
      position={position}
      scale={[0.042, 0.042, 1]}
      renderOrder={12}
      onClick={(ev) => {
        ev.stopPropagation();
        onSelect();
      }}
      onPointerOver={() => {
        if (typeof document !== "undefined") document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (typeof document !== "undefined") document.body.style.cursor = "auto";
      }}
    >
      <spriteMaterial map={texture} transparent depthTest={false} sizeAttenuation={false} />
    </sprite>
  );
}

/** Anchored exterior zone markers mirroring the 2D profile pins (guidance=1, midbody=2, propulsion=3, fins=4). */
function ZonePins3D({
  a,
  scale,
  cy,
  explode,
  selectedZone,
  onSelectZone,
}: {
  a: ResolvedAirframe;
  scale: number;
  cy: number;
  explode: number;
  selectedZone: string;
  onSelectZone: (zone: ExteriorZone) => void;
}) {
  const half = (a.L * scale) / 2;
  const rScaled = a.maxRadius * scale;
  const toWorldX = (station: number) => half - station * scale;

  const gStation = (a.zones.guidance[0] + a.zones.guidance[1]) / 2 + explode;
  const mStation = a.zones.midbody[0] * 0.35 + a.zones.midbody[1] * 0.65;
  const pStation = (a.zones.propulsion[0] + a.zones.propulsion[1]) / 2 - explode * 0.5;
  const tailSurface = a.surfaces.find((sf) => sf.kind === "tail" || sf.kind === "booster_fin") ?? a.surfaces[a.surfaces.length - 1];

  const pins: Array<{ id: ExteriorZone; num: string; pos: [number, number, number] }> = [
    { id: "guidance", num: "1", pos: [toWorldX(gStation), cy + rScaled + 0.16, 0.18] },
    { id: "midbody", num: "2", pos: [toWorldX(mStation), cy + rScaled + 0.16, 0.18] },
    { id: "propulsion", num: "3", pos: [toWorldX(pStation), cy - rScaled - 0.14, 0.18] },
  ];

  if (tailSurface) {
    const finSpan = Math.max(...tailSurface.planform.map(([, r]) => r));
    pins.push({
      id: "fins",
      num: "4",
      pos: [toWorldX(tailSurface.x + tailSurface.planform[0]![0] * 0.4) - explode * scale * 0.3, cy + Math.min(finSpan * scale * 0.72, 0.85), 0.2],
    });
  }

  return (
    <group>
      {pins.map((p) => (
        <PinBadge3D
          key={p.id}
          num={p.num}
          position={p.pos}
          active={selectedZone === p.id}
          onSelect={() => onSelectZone(p.id)}
        />
      ))}
    </group>
  );
}

/** Articulated 1.8 m human figure for scale (museum architectural convention), standing on a base disc. */
function ScaleFigure({ scale, x }: { scale: number; x: number }) {
  const h = FIGURE_HEIGHT_M * scale;
  const u = h / 1.8;
  const tone = "#64748b";
  const darkSlate = "#334155";
  return (
    <group position={[x, FLOOR_Y, 0.9]}>
      {/* Base plinth */}
      <mesh position={[0, 0.015 * u, 0]} receiveShadow>
        <cylinderGeometry args={[0.26 * u, 0.28 * u, 0.03 * u, 24]} />
        <meshStandardMaterial color={darkSlate} roughness={0.85} metalness={0.18} />
      </mesh>
      {/* Parted legs */}
      {[-0.085 * u, 0.085 * u].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.45 * u, 0]} castShadow>
          <cylinderGeometry args={[0.068 * u, 0.052 * u, 0.84 * u, 14]} />
          <meshStandardMaterial color={tone} roughness={0.82} metalness={0.08} />
        </mesh>
      ))}
      {/* Torso jacket */}
      <mesh position={[0, 1.13 * u, 0]} castShadow>
        <cylinderGeometry args={[0.16 * u, 0.125 * u, 0.56 * u, 18]} />
        <meshStandardMaterial color={tone} roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Shoulder yoke */}
      <mesh position={[0, 1.39 * u, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.065 * u, 0.3 * u, 6, 12]} />
        <meshStandardMaterial color={tone} roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Relaxed arms */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.215 * u, 1.12 * u, 0]} rotation={[0, 0, side * 0.08]} castShadow>
          <capsuleGeometry args={[0.044 * u, 0.46 * u, 6, 10]} />
          <meshStandardMaterial color={tone} roughness={0.82} metalness={0.08} />
        </mesh>
      ))}
      {/* Neck & proportioned head */}
      <mesh position={[0, 1.48 * u, 0]} castShadow>
        <cylinderGeometry args={[0.046 * u, 0.054 * u, 0.1 * u, 12]} />
        <meshStandardMaterial color={tone} roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.63 * u, 0]} scale={[0.92, 1.14, 0.96]} castShadow>
        <sphereGeometry args={[0.105 * u, 18, 14]} />
        <meshStandardMaterial color={tone} roughness={0.78} />
      </mesh>
      <TextLabel text="1.8 m figure" position={[0, h + 0.18, 0]} tone="muted" />
    </group>
  );
}

/** Sculpted museum V-cradle stanchion resting on the floor turntable. */
function MuseumCradle({ x, cy, rScaled }: { x: number; cy: number; rScaled: number }) {
  const heightToAxis = cy - FLOOR_Y;
  const saddleY = Math.max(FLOOR_Y + 0.05, cy - rScaled * 0.92);
  const stemHeight = Math.max(0.06, saddleY - FLOOR_Y - 0.04);
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, FLOOR_Y + 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.14, 0.04, 0.56]} />
        <meshStandardMaterial color="#1f2937" roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh position={[0, FLOOR_Y + 0.04 + stemHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.05, stemHeight, 16]} />
        <meshStandardMaterial color="#27313d" roughness={0.5} metalness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, saddleY + Math.min(0.06, rScaled * 0.25), side * Math.max(0.06, Math.min(0.24, heightToAxis * 0.18))]}
          rotation={[side * 0.52, 0, 0]}
          castShadow
        >
          <boxGeometry args={[0.065, 0.025, Math.max(0.14, Math.min(0.32, rScaled * 1.15))]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/** Overall length along the floor, and body diameter beside the mid-body. `cy` is the axis height. */
function DimensionLines({ a, scale, cy, lengthLabel, diameterLabel, spanLabel = null, spanM = null }: { a: ResolvedAirframe; scale: number; cy: number; lengthLabel: string; diameterLabel: string; spanLabel?: string | null; spanM?: number | null }) {
  // Fin span is drawn across the widest opposed set, at that set's mid-chord station.
  const widest = a.surfaces
    .filter((s) => s.count >= 2 && s.count % 2 === 0)
    .reduce<ResolvedAirframe["surfaces"][number] | null>((best, s) => (!best || s.r + s.span > best.r + best.span ? s : best), null);
  const half = (a.L * scale) / 2;
  const y = FLOOR_Y + 0.04;
  const z = a.maxRadius * scale + 0.55;
  const dr = (a.d / 2) * scale;
  const dx = half - ((a.zones.midbody[0] + a.zones.midbody[1]) / 2) * scale;
  const dz = -(a.maxRadius * scale) - 0.3;
  return (
    <group>
      <Line points={[[-half, y, z], [half, y, z]]} color="#e08e36" lineWidth={1.5} />
      <Line points={[[-half, y, z - 0.12], [-half, y, z + 0.12]]} color="#e08e36" lineWidth={1.5} />
      <Line points={[[half, y, z - 0.12], [half, y, z + 0.12]]} color="#e08e36" lineWidth={1.5} />
      <TextLabel text={lengthLabel} position={[0, y + 0.06, z + 0.25]} />
      <Line points={[[dx, cy - dr, dz], [dx, cy + dr, dz]]} color="#94a3b8" lineWidth={1.25} />
      <Line points={[[dx - 0.08, cy - dr, dz], [dx + 0.08, cy - dr, dz]]} color="#94a3b8" lineWidth={1.25} />
      <Line points={[[dx - 0.08, cy + dr, dz], [dx + 0.08, cy + dr, dz]]} color="#94a3b8" lineWidth={1.25} />
      <TextLabel text={diameterLabel} position={[dx, cy + dr + 0.22, dz]} tone="muted" />
      {widest && spanM && spanLabel && (() => {
        const sx = half - (widest.x + widest.root / 2) * scale;
        const sh = (spanM * scale) / 2;
        const sz = a.maxRadius * scale + 0.35;
        return (
          <group>
            <Line points={[[sx, cy - sh, sz], [sx, cy + sh, sz]]} color="#94a3b8" lineWidth={1.25} dashed dashSize={0.05} gapSize={0.04} />
            <Line points={[[sx - 0.08, cy - sh, sz], [sx + 0.08, cy - sh, sz]]} color="#94a3b8" lineWidth={1.25} />
            <Line points={[[sx - 0.08, cy + sh, sz], [sx + 0.08, cy + sh, sz]]} color="#94a3b8" lineWidth={1.25} />
            <TextLabel text={spanLabel} position={[sx, cy + sh + 0.22, sz]} tone="muted" />
          </group>
        );
      })()}
    </group>
  );
}

function Exhibit(props: System3DSceneProps) {
  const { airframe: a, reducedMotion, explodedExterior, showScale, showContainer } = props;
  const turntable = useRef<THREE.Group>(null);
  const scale = STAGE_LENGTH / Math.max(a.L, FIGURE_HEIGHT_M * 2.4);
  const lift = Math.max(a.maxRadius * scale, 0.25) + 0.15;
  const explode = explodedExterior ? 0.09 * a.L : 0;

  useFrame((state) => {
    if (!reducedMotion && turntable.current) turntable.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.42;
  });

  return (
    <group ref={turntable}>
      <group position={[0, FLOOR_Y + lift, 0]} rotation={[0, 0, Math.PI / 2]} scale={scale}>
        <group position={[0, -a.L / 2, 0]}>
          <AirframeModel
            a={a}
            finish="exhibit"
            selectedZone={props.selectedZone}
            onPick={(z: ExteriorZone) => props.onSelectZone(z)}
            explode={explode}
            segments={64}
          />
          {showContainer && <ContainerModel a={a} opacity={0.28} color="#64748b" />}
        </group>
      </group>
      {[-0.28, 0.28].map((f) => (
        <MuseumCradle key={f} x={f * a.L * scale} cy={FLOOR_Y + lift} rScaled={(a.d / 2) * scale} />
      ))}
      <DimensionLines a={a} scale={scale} cy={FLOOR_Y + lift} lengthLabel={props.lengthLabel} diameterLabel={props.diameterLabel} spanLabel={props.spanLabel} spanM={props.spanM} />
      <ZonePins3D
        a={a}
        scale={scale}
        cy={FLOOR_Y + lift}
        explode={explode}
        selectedZone={props.selectedZone}
        onSelectZone={(z) => props.onSelectZone(z)}
      />
      {showScale && <ScaleFigure scale={scale} x={(a.L * scale) / 2 + 0.7} />}
    </group>
  );
}

function CameraController({ reducedMotion, resetSignal }: { reducedMotion: boolean; resetSignal: number }) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(0.4, 1.1, 7.2);
    controlsRef.current?.target.set(0, -0.6, 0);
    controlsRef.current?.update();
  }, [camera, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={2.2}
      maxDistance={12.0}
      maxPolarAngle={Math.PI * 0.53}
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
    />
  );
}

/** Studio key / fill / cool-rim light rig from procedural emissive light panels (no remote HDR fetch). */
function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={2.6} position={[0, 5.5, -1.5]} scale={[11, 2.4, 1]} rotation-x={Math.PI / 2} color="#f8fafc" />
      <Lightformer form="rect" intensity={1.55} position={[-6.5, 1.4, 1.8]} scale={[2.4, 6, 1]} rotation-y={Math.PI / 2} color="#fff2e0" />
      <Lightformer form="rect" intensity={1.25} position={[6.5, 1.4, -1.8]} scale={[2.4, 6, 1]} rotation-y={-Math.PI / 2} color="#93c5fd" />
      <Lightformer form="ring" intensity={0.95} position={[0, 1.2, 6.2]} scale={3.2} color="#ffffff" />
    </Environment>
  );
}

export default function System3DScene(props: System3DSceneProps) {
  const exhibitKey = useMemo(() => props.airframe.spec.missile_id, [props.airframe]);
  const heightClass = props.expandedStage ? "h-[560px] sm:h-[640px]" : "h-[380px] sm:h-[460px]";
  // Render only while the stage is on screen and the tab is visible; otherwise the GPU idles.
  const stageRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(Boolean(entry?.isIntersecting)), { rootMargin: "120px" });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={stageRef} className={`${heightClass} w-full rounded-[4px] border border-line bg-canvas transition-[height] duration-300`}>
      <Canvas
        frameloop={onScreen && tabVisible ? "always" : "never"}
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0.4, 1.1, 7.2], fov: 36 }}
        gl={{ antialias: true, powerPreference: "default", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
      >
        <color attach="background" args={["#0d1218"]} />
        <fog attach="fog" args={["#0d1218", 11.5, 23]} />
        <hemisphereLight args={["#dfe7ee", "#1a222c", 0.58]} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.65}
          color="#fff6ea"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />
        <directionalLight position={[-6, 2.5, -4]} intensity={0.8} color="#e08e36" />
        <directionalLight position={[1, 3, -6]} intensity={0.55} color="#7dd3fc" />
        <StudioEnvironment />
        <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR_Y, 0]} receiveShadow>
          <circleGeometry args={[9, 64]} />
          <meshStandardMaterial color="#151b22" roughness={0.9} metalness={0.08} />
        </mesh>
        {/* Subtle turntable perimeter ring */}
        <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR_Y + 0.001, 0]}>
          <ringGeometry args={[3.4, 3.45, 72]} />
          <meshBasicMaterial color="#334155" />
        </mesh>
        <gridHelper args={[14, 28, "#263244", "#19222d"]} position={[0, FLOOR_Y + 0.002, 0]} />
        <ContactShadows
          key={`${exhibitKey}:${props.explodedExterior}:${props.showContainer}:${props.showScale}`}
          position={[0, FLOOR_Y + 0.004, 0]}
          frames={1}
          opacity={0.58}
          scale={14}
          blur={2.2}
          far={4}
        />
        <Exhibit key={exhibitKey} {...props} />
        <CameraController reducedMotion={props.reducedMotion} resetSignal={props.resetSignal} />
      </Canvas>
    </div>
  );
}
