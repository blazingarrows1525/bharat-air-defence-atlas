"use client";

import React, { useEffect, useMemo, useRef } from "react";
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
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
  reducedMotion: boolean;
  explodedExterior: boolean;
  showScale: boolean;
  showContainer: boolean;
  resetSignal: number;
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

/** A plain 1.8 m human figure for scale (museum convention), standing on the floor. */
function ScaleFigure({ scale, x }: { scale: number; x: number }) {
  const h = FIGURE_HEIGHT_M * scale;
  const u = h / 1.8;
  return (
    <group position={[x, FLOOR_Y, 0.9]}>
      <mesh position={[0, 0.47 * u, 0]} castShadow>
        <capsuleGeometry args={[0.12 * u, 0.62 * u, 4, 12]} />
        <meshStandardMaterial color="#5b6670" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.2 * u, 0]} castShadow>
        <capsuleGeometry args={[0.17 * u, 0.42 * u, 4, 12]} />
        <meshStandardMaterial color="#5b6670" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.65 * u, 0]} castShadow>
        <sphereGeometry args={[0.11 * u, 16, 12]} />
        <meshStandardMaterial color="#5b6670" roughness={0.85} />
      </mesh>
      <TextLabel text="1.8 m figure" position={[0, h + 0.18, 0]} tone="muted" />
    </group>
  );
}

/** Overall length along the floor, and body diameter beside the mid-body. `cy` is the axis height. */
function DimensionLines({ a, scale, cy, lengthLabel, diameterLabel }: { a: ResolvedAirframe; scale: number; cy: number; lengthLabel: string; diameterLabel: string }) {
  const half = (a.L * scale) / 2;
  const y = FLOOR_Y + 0.04;
  const z = a.maxRadius * scale + 0.55;
  const dr = (a.d / 2) * scale;
  // The round lies nose-left: station s (m from the tail) sits at world x = half - s × scale.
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
    </group>
  );
}

function Exhibit(props: System3DSceneProps) {
  const { airframe: a, reducedMotion, explodedExterior, showScale, showContainer } = props;
  const turntable = useRef<THREE.Group>(null);
  // Fit the missile, or the scale figure when the missile is shorter than a person.
  const scale = STAGE_LENGTH / Math.max(a.L, FIGURE_HEIGHT_M * 2.4);
  const lift = Math.max(a.maxRadius * scale, 0.25) + 0.15;
  const explode = explodedExterior ? 0.09 * a.L : 0;

  // A slow sway keeps the side view (and its dimension lines) readable; orbit for any other angle.
  useFrame((state) => {
    if (!reducedMotion && turntable.current) turntable.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.42;
  });

  return (
    <>
      {/* The round lies along X (nose to the left), raised on the turntable with its scale references. */}
      <group ref={turntable}>
        <group position={[0, FLOOR_Y + lift, 0]} rotation={[0, 0, Math.PI / 2]} scale={scale}>
          <group position={[0, -a.L / 2, 0]}>
            <AirframeModel
              a={a}
              finish="exhibit"
              selectedZone={props.selectedZone}
              onPick={(z: ExteriorZone) => props.onSelectZone(z)}
              explode={explode}
              segments={48}
            />
            {showContainer && <ContainerModel a={a} opacity={0.28} color="#64748b" />}
          </group>
        </group>
        {/* Cradle stands */}
        {[-0.3, 0.3].map((f) => (
          <mesh key={f} position={[f * a.L * scale, FLOOR_Y + (lift - a.maxRadius * scale) / 2, 0]} castShadow>
            <boxGeometry args={[0.08, Math.max(lift - a.maxRadius * scale, 0.04), 0.5]} />
            <meshStandardMaterial color="#2a3138" roughness={0.6} metalness={0.4} />
          </mesh>
        ))}
        <DimensionLines a={a} scale={scale} cy={FLOOR_Y + lift} lengthLabel={props.lengthLabel} diameterLabel={props.diameterLabel} />
        {showScale && <ScaleFigure scale={scale} x={(a.L * scale) / 2 + 0.7} />}
      </group>
    </>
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

/** Studio lighting from emissive light panels (no image files are fetched). */
function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={2.4} position={[0, 5, -2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.4} position={[-6, 1, 1]} scale={[2, 6, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.1} position={[6, 1, -1]} scale={[2, 6, 1]} rotation-y={-Math.PI / 2} color="#ffd9b0" />
      <Lightformer form="ring" intensity={0.8} position={[0, 1, 6]} scale={3} />
    </Environment>
  );
}

export default function System3DScene(props: System3DSceneProps) {
  const exhibitKey = useMemo(() => props.airframe.spec.missile_id, [props.airframe]);
  return (
    <div className="h-[380px] w-full rounded-[4px] border border-line bg-canvas sm:h-[460px]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0.4, 1.1, 7.2], fov: 36 }}
        gl={{ antialias: true, powerPreference: "default", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={["#0d1218"]} />
        <fog attach="fog" args={["#0d1218", 11, 22]} />
        <hemisphereLight args={["#dfe7ee", "#20262c", 0.55]} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.6}
          color="#fff6ea"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />
        <directionalLight position={[-6, 2, -4]} intensity={0.7} color="#e08e36" />
        <StudioEnvironment />
        <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR_Y, 0]} receiveShadow>
          <circleGeometry args={[9, 64]} />
          <meshStandardMaterial color="#151b22" roughness={0.92} metalness={0.05} />
        </mesh>
        <gridHelper args={[14, 28, "#263244", "#19222d"]} position={[0, FLOOR_Y + 0.002, 0]} />
        <ContactShadows
          key={`${exhibitKey}:${props.explodedExterior}:${props.showContainer}:${props.showScale}`}
          position={[0, FLOOR_Y + 0.004, 0]}
          frames={1}
          opacity={0.55}
          scale={14}
          blur={2.4}
          far={4}
        />
        <Exhibit key={exhibitKey} {...props} />
        <CameraController reducedMotion={props.reducedMotion} resetSignal={props.resetSignal} />
      </Canvas>
    </div>
  );
}
