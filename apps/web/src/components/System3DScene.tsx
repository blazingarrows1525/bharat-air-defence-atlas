"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { SilhouetteType } from "@/domain/types";
import { layoutAirframe, type AirframeDims } from "@/domain/exhibit-airframe";
import { FinRing, useFinGeometry, useNozzleBell, useOgiveNose } from "./procedural-parts";

interface System3DSceneProps {
  systemId: string;
  silhouetteType: SilhouetteType;
  /** Documented (or class-typical) length, diameter and stages (Slice F10). */
  dims: AirframeDims;
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
  reducedMotion: boolean;
  explodedExterior: boolean;
  resetSignal: number;
}

const ACTIVE = "#e08e36";
const SKIN = "#d6d3c8";
const SKIN_AFT = "#a9a79b";
const BOOSTER = "#6b705c";
const FIN = "#8f8d82";
const RADOME = "#3b3f42";
const NOZZLE = "#1e2326";

/**
 * Slice F10: the procedural exterior built from the system's documented length and diameter
 * (exhibit-airframe.ts): tangent-ogive nose, sustainer body, booster for two-stage rounds, swept
 * fin planforms and a nozzle bell. Generic outline, true slenderness; labelled as procedural.
 */
function SystemProceduralMesh({
  systemId,
  silhouetteType,
  dims,
  selectedZone,
  onSelectZone,
  reducedMotion,
  explodedExterior,
}: Omit<System3DSceneProps, "resetSignal">) {
  const groupRef = useRef<THREE.Group>(null);
  const a = useMemo(() => layoutAirframe(dims), [dims]);
  const e = explodedExterior ? 0.45 : 0;
  const canister = silhouetteType === "vertical_launch_naval" || systemId === "sys_9k33_osa";

  // Single-stage rounds: the aft 38% of the body is the motor section (propulsion zone).
  const two = dims.stages === 2;
  const aftLen = two ? 0 : a.bodyLen * 0.38;
  const fwdLen = a.bodyLen - aftLen;
  const fwdStart = a.bodyStart + aftLen;

  const nose = useOgiveNose(a.r, a.noseLen);
  const bell = useNozzleBell(a.rBooster * 0.55, a.rBooster * 0.82, a.rBooster * 0.9);
  const thick = Math.max(0.012, a.r * 0.12);
  const wingGeo = useFinGeometry(a.wings.span, a.wings.root, a.wings.tip, a.wings.sweep, thick);
  const tailGeo = useFinGeometry(a.tailFins.span, a.tailFins.root, a.tailFins.tip, a.tailFins.sweep, thick);
  const bf = a.boosterFins;
  const boosterFinGeo = useFinGeometry(bf?.span ?? 0.1, bf?.root ?? 0.1, bf?.tip ?? 0.05, bf?.sweep ?? 0, thick * 1.3);

  useFrame((_state, delta) => {
    if (!reducedMotion && groupRef.current) groupRef.current.rotation.y += delta * 0.16;
  });

  const pick = (zone: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation();
    onSelectZone(zone);
  };
  const tint = (zone: string, base: string) => (selectedZone === zone ? ACTIVE : base);

  return (
    <group ref={groupRef} rotation={[0.14, -0.55, Math.PI / 2]}>
      {/* Guidance: tangent-ogive nose */}
      <mesh geometry={nose} position={[0, fwdStart + fwdLen + e, 0]} onClick={pick("guidance")}>
        <meshStandardMaterial color={tint("guidance", RADOME)} metalness={0.3} roughness={0.35} />
      </mesh>

      {/* Mid-body: forward sustainer body and wings */}
      <mesh position={[0, fwdStart + fwdLen / 2, 0]} onClick={pick("midbody")}>
        <cylinderGeometry args={[a.r, a.r, fwdLen, 40]} />
        <meshStandardMaterial color={tint("midbody", SKIN)} metalness={0.35} roughness={0.4} />
      </mesh>
      <FinRing geometry={wingGeo} r={a.r} y={a.wings.y} onClick={pick("midbody")}>
        <meshStandardMaterial color={tint("midbody", FIN)} metalness={0.3} roughness={0.5} />
      </FinRing>

      {/* Propulsion: motor section or booster, and the nozzle */}
      <group position={[0, -e, 0]}>
        {two ? (
          <mesh position={[0, a.tail + a.boosterLen / 2, 0]} onClick={pick("propulsion")}>
            <cylinderGeometry args={[a.r * 1.02, a.rBooster, a.boosterLen, 40]} />
            <meshStandardMaterial color={tint("propulsion", BOOSTER)} metalness={0.3} roughness={0.55} />
          </mesh>
        ) : (
          <mesh position={[0, a.bodyStart + aftLen / 2, 0]} onClick={pick("propulsion")}>
            <cylinderGeometry args={[a.r, a.r, aftLen, 40]} />
            <meshStandardMaterial color={tint("propulsion", SKIN_AFT)} metalness={0.4} roughness={0.45} />
          </mesh>
        )}
        <mesh geometry={bell} position={[0, a.tail, 0]}>
          <meshStandardMaterial color={NOZZLE} metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        {canister && (
          <mesh position={[0, a.tail + a.bodyLen * 0.35, 0]} onClick={pick("propulsion")}>
            <cylinderGeometry args={[a.rBooster * 1.6, a.rBooster * 1.6, a.bodyLen * 0.9, 18, 1, true]} />
            <meshStandardMaterial color="#334155" transparent opacity={0.35} wireframe />
          </mesh>
        )}
      </group>

      {/* Fins: tail control fins (and booster fins on two-stage rounds) */}
      <group position={[0, -e * 1.4, 0]}>
        <FinRing geometry={tailGeo} r={a.r} y={a.tailFins.y} onClick={pick("fins")}>
          <meshStandardMaterial color={tint("fins", FIN)} metalness={0.3} roughness={0.5} />
        </FinRing>
        {bf && (
          <FinRing geometry={boosterFinGeo} r={bf.r} y={bf.y} roll={0} onClick={pick("fins")}>
            <meshStandardMaterial color={tint("fins", BOOSTER)} metalness={0.25} roughness={0.6} />
          </FinRing>
        )}
      </group>
    </group>
  );
}

function CameraController({
  reducedMotion,
  resetSignal,
}: {
  reducedMotion: boolean;
  resetSignal: number;
}) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(0, 1.5, 6.4);
    controlsRef.current?.target.set(0, 0, 0);
    controlsRef.current?.update();
  }, [camera, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={4.0}
      maxDistance={11.0}
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
    />
  );
}

export default function System3DScene(props: System3DSceneProps) {
  return (
    <div className="h-[340px] w-full rounded-[4px] border border-line bg-canvas sm:h-[380px]">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.5, 6.4], fov: 38 }}
        gl={{ antialias: true, powerPreference: "default" }}
      >
        <color attach="background" args={["#0b1016"]} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[5, 6, 5]} intensity={1.5} color="#f8fafc" />
        <directionalLight position={[-5, -2, -3]} intensity={0.75} color="#e08e36" />
        <gridHelper args={[12, 18, "#263244", "#172130"]} position={[0, -1.3, 0]} />
        <SystemProceduralMesh
          systemId={props.systemId}
          silhouetteType={props.silhouetteType}
          dims={props.dims}
          selectedZone={props.selectedZone}
          onSelectZone={props.onSelectZone}
          reducedMotion={props.reducedMotion}
          explodedExterior={props.explodedExterior}
        />
        <CameraController
          reducedMotion={props.reducedMotion}
          resetSignal={props.resetSignal}
        />
      </Canvas>
    </div>
  );
}
