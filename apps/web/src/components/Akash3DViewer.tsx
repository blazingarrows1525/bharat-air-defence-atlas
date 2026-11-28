"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

interface AkashSceneProps {
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
  reducedMotion: boolean;
  resetSignal: number;
}

function ProceduralAkashMesh({
  selectedZone,
  onSelectZone,
  reducedMotion,
}: Omit<AkashSceneProps, "resetSignal">) {
  const groupRef = useRef<THREE.Group>(null);

  // Clean GPU resource disposal on unmount (Section 7.5 compliance)
  const geometries = useMemo(() => {
    const nose = new THREE.ConeGeometry(0.24, 1.15, 24);
    const body = new THREE.CylinderGeometry(0.24, 0.24, 2.55, 24);
    const aft = new THREE.CylinderGeometry(0.22, 0.22, 1.9, 24);
    const nozzle = new THREE.CylinderGeometry(0.16, 0.21, 0.28, 20);
    const wing = new THREE.BoxGeometry(0.03, 0.95, 0.72);
    const tail = new THREE.BoxGeometry(0.03, 0.72, 0.42);
    return { nose, body, aft, nozzle, wing, tail };
  }, []);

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

  return (
    <group ref={groupRef} rotation={[0.14, -0.55, Math.PI / 2]}>
      {/* 1. Guidance Radome */}
      <mesh
        geometry={geometries.nose}
        position={[0, 2.35, 0]}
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

      {/* 2. Mid-body Airframe */}
      <mesh
        geometry={geometries.body}
        position={[0, 0.5, 0]}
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

      {/* 4 Cruciform Mid-body Wings/Strakes (Illustrative) */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
        <mesh
          key={`wing-${idx}`}
          geometry={geometries.wing}
          position={[Math.cos(angle) * 0.38, 0.25, Math.sin(angle) * 0.38]}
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
      ))}

      {/* 3. Propulsion Section */}
      <mesh
        geometry={geometries.aft}
        position={[0, -1.72, 0]}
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

      <mesh geometry={geometries.nozzle} position={[0, -2.8, 0]}>
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* 4. Cruciform Tail Fins (Illustrative) */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
        <mesh
          key={`tail-${idx}`}
          geometry={geometries.tail}
          position={[Math.cos(angle) * 0.34, -2.35, Math.sin(angle) * 0.34]}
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
    camera.position.set(0, 1.5, 6.2);
    controlsRef.current?.target.set(0, 0, 0);
    controlsRef.current?.update();
  }, [camera, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={4.2}
      maxDistance={10.5}
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
    />
  );
}

export default function Akash3DViewer(props: AkashSceneProps) {
  return (
    <div className="h-[340px] w-full rounded-[4px] border border-[#263244] bg-[#0B1016] sm:h-[380px]">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.5, 6.2], fov: 38 }}
        gl={{ antialias: true, powerPreference: "default" }}
      >
        <color attach="background" args={["#0b1016"]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 6, 5]} intensity={1.6} color="#f8fafc" />
        <directionalLight position={[-5, -2, -3]} intensity={0.7} color="#e08e36" />
        <gridHelper args={[12, 18, "#263244", "#172130"]} position={[0, -1.25, 0]} />
        <ProceduralAkashMesh
          selectedZone={props.selectedZone}
          onSelectZone={props.onSelectZone}
          reducedMotion={props.reducedMotion}
        />
        <CameraController
          reducedMotion={props.reducedMotion}
          resetSignal={props.resetSignal}
        />
      </Canvas>
    </div>
  );
}
