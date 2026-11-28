"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { SilhouetteType } from "@/domain/types";

interface System3DSceneProps {
  systemId: string;
  silhouetteType: SilhouetteType;
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
  reducedMotion: boolean;
  explodedExterior: boolean;
  resetSignal: number;
}

function SystemProceduralMesh({
  systemId,
  silhouetteType,
  selectedZone,
  onSelectZone,
  reducedMotion,
  explodedExterior,
}: Omit<System3DSceneProps, "resetSignal">) {
  const groupRef = useRef<THREE.Group>(null);
  const explodeOffset = explodedExterior ? 0.52 : 0;

  const isCompactNaval = silhouetteType === "naval_short";
  const isVlsNaval = silhouetteType === "vertical_launch_naval";
  const isManpads = silhouetteType === "manpads_tube";
  const isTwinStage = silhouetteType === "two_stage_command" || silhouetteType === "naval_twinstage";
  const isAkash = systemId === "sys_akash";
  const isLongS75 = systemId === "sys_s75_dvina";
  const isOsaCanister = systemId === "sys_9k33_osa";

  // Clean GPU BufferGeometry synthesis per airframe layout with deterministic unmount cleanup
  const geometries = useMemo(() => {
    const noseRadius = isManpads ? 0.16 : isVlsNaval ? 0.19 : isCompactNaval ? 0.22 : isAkash ? 0.24 : 0.2;
    const bodyRadius = noseRadius;
    const aftRadius = isManpads ? 0.17 : isTwinStage && !isAkash ? bodyRadius * 1.18 : bodyRadius * 0.94;

    const nose = new THREE.ConeGeometry(noseRadius, isCompactNaval || isManpads ? 0.85 : 1.12, 24);
    const body = new THREE.CylinderGeometry(
      bodyRadius,
      bodyRadius,
      isCompactNaval ? 1.45 : isManpads ? 2.1 : isLongS75 ? 2.8 : 2.25,
      24
    );
    const aft = new THREE.CylinderGeometry(
      aftRadius,
      aftRadius,
      isCompactNaval || isManpads ? 1.05 : isLongS75 ? 1.95 : 1.7,
      24
    );
    const nozzle = new THREE.CylinderGeometry(aftRadius * 0.72, aftRadius * 0.9, 0.26, 20);
    const wing = new THREE.BoxGeometry(
      0.03,
      isManpads ? 0.36 : isCompactNaval ? 1.08 : isVlsNaval ? 0.62 : 0.92,
      isManpads ? 0.3 : isCompactNaval ? 0.65 : 0.7
    );
    const tail = new THREE.BoxGeometry(
      0.03,
      isManpads ? 0.36 : isTwinStage && !isAkash ? 0.98 : 0.72,
      isManpads ? 0.28 : isCompactNaval ? 0.45 : 0.48
    );
    const canisterFrame = new THREE.CylinderGeometry(bodyRadius * 1.42, bodyRadius * 1.42, 2.2, 18, 1, true);
    return { nose, body, aft, nozzle, wing, tail, canisterFrame };
  }, [isCompactNaval, isVlsNaval, isManpads, isTwinStage, isAkash, isLongS75]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame((_state, delta) => {
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.16;
    }
  });

  const activeColor = "#e08e36";
  const hullColor = "#94a3b8";
  const aftColor = "#64748b";
  const finColor = "#475569";

  const bodyLen = isCompactNaval ? 1.45 : isLongS75 ? 2.8 : 2.25;
  const noseOffset = bodyLen * 0.5 + 0.55 + explodeOffset;
  const midOffset = isCompactNaval ? 0.25 : 0.45;
  const aftOffset = -(bodyLen * 0.5) - 0.5 - explodeOffset;
  const tailOffset = aftOffset - 0.58 - explodeOffset * 0.35;

  return (
    <group ref={groupRef} rotation={[0.14, -0.55, Math.PI / 2]}>
      {/* 1. Outer Guidance / Nosecone Envelope (non-operational exterior) */}
      <mesh
        geometry={geometries.nose}
        position={[0, noseOffset, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone("guidance");
        }}
      >
        <meshStandardMaterial
          color={selectedZone === "guidance" ? activeColor : "#cbd5e1"}
          metalness={0.45}
          roughness={0.35}
        />
      </mesh>

      {/* 2. Mid-body Sustainer & Wing Envelope */}
      <mesh
        geometry={geometries.body}
        position={[0, midOffset, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone("midbody");
        }}
      >
        <meshStandardMaterial
          color={selectedZone === "midbody" ? activeColor : hullColor}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>

      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => {
        const wingPosY = silhouetteType === "two_stage_command" && !isAkash ? midOffset + 0.72 : midOffset - 0.15;
        return (
          <mesh
            key={`wing-${idx}`}
            geometry={geometries.wing}
            position={[Math.cos(angle) * 0.35, wingPosY, Math.sin(angle) * 0.35]}
            rotation={[0, -angle, Math.PI / 2]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectZone("midbody");
            }}
          >
            <meshStandardMaterial
              color={selectedZone === "midbody" ? activeColor : finColor}
              metalness={0.4}
              roughness={0.5}
            />
          </mesh>
        );
      })}

      {/* 3. Propulsion / Canister Interface Envelope */}
      <mesh
        geometry={geometries.aft}
        position={[0, aftOffset, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectZone("propulsion");
        }}
      >
        <meshStandardMaterial
          color={selectedZone === "propulsion" ? activeColor : aftColor}
          metalness={0.55}
          roughness={0.42}
        />
      </mesh>

      {(isVlsNaval || isOsaCanister) && (
        <mesh
          geometry={geometries.canisterFrame}
          position={[0, aftOffset + 0.15, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone("propulsion");
          }}
        >
          <meshStandardMaterial
            color="#334155"
            transparent
            opacity={0.35}
            wireframe
          />
        </mesh>
      )}

      <mesh geometry={geometries.nozzle} position={[0, aftOffset - 0.92, 0]}>
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* 4. Aft Stabiliser & Control Fin Assembly */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
        <mesh
          key={`tail-${idx}`}
          geometry={geometries.tail}
          position={[Math.cos(angle) * 0.35, tailOffset, Math.sin(angle) * 0.35]}
          rotation={[0, -angle, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone("fins");
          }}
        >
          <meshStandardMaterial
            color={selectedZone === "fins" ? activeColor : finColor}
            metalness={0.45}
            roughness={0.48}
          />
        </mesh>
      ))}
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
    <div className="h-[340px] w-full rounded-[4px] border border-[#263244] bg-[#0B1016] sm:h-[380px]">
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
