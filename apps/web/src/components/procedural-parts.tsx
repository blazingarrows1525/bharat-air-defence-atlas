"use client";

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Tangent-ogive nose: radius r at its base (h = 0), a point at the tip (h = len). */
export function useOgiveNose(r: number, len: number, segments = 32): THREE.LatheGeometry {
  const geo = useMemo(() => {
    const rho = (r * r + len * len) / (2 * r);
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const h = (len * i) / 20;
      const radius = Math.sqrt(Math.max(0, rho * rho - h * h)) + r - rho;
      pts.push(new THREE.Vector2(Math.max(0.0005, radius), h));
    }
    return new THREE.LatheGeometry(pts, segments);
  }, [r, len, segments]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/** A short convergent-divergent nozzle bell below y = 0, exit radius `exit`. */
export function useNozzleBell(throat: number, exit: number, len: number): THREE.LatheGeometry {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector2(throat + (exit - throat) * Math.sqrt(t), -len * t));
    }
    return new THREE.LatheGeometry(pts, 28);
  }, [throat, exit, len]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/**
 * A trapezoidal, swept fin planform, extruded to a thin plate. Root along the local y axis from
 * y = 0 (trailing edge) to y = root; the tip at x = span, swept back by `sweep`.
 */
export function useFinGeometry(span: number, root: number, tip: number, sweep: number, thickness: number): THREE.ExtrudeGeometry {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0, root);
    shape.lineTo(span, root - sweep);
    shape.lineTo(span, Math.max(root - sweep - tip, -root * 0.15));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    g.translate(0, 0, -thickness / 2);
    return g;
  }, [span, root, tip, sweep, thickness]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/** `count` identical fins around a body of radius `r`, roots at axial position `y`. */
export function FinRing({
  geometry,
  count = 4,
  r,
  y,
  roll = Math.PI / 4,
  children,
  onClick,
}: {
  geometry: THREE.BufferGeometry;
  count?: number;
  r: number;
  y: number;
  roll?: number;
  /** The fin material. */
  children: React.ReactNode;
  onClick?: (e: { stopPropagation: () => void }) => void;
}) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <group key={i} position={[0, y, 0]} rotation={[0, (i * Math.PI * 2) / count + roll, 0]}>
          <mesh geometry={geometry} position={[r * 0.98, 0, 0]} castShadow onClick={onClick}>
            {children}
          </mesh>
        </group>
      ))}
    </>
  );
}
