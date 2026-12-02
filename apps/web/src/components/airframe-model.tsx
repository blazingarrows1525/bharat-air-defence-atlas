"use client";

/*
 * Slice F11: renders a resolved airframe spec (domain/airframe-spec.ts) in metres. The missile
 * axis is local +Y with the tail at y = 0 and the nose tip at y = L, so the launch simulator can
 * fly it as is and the exhibit can scale and lay it down. Colours are scene materials (paint
 * names from the spec), a documented exception in tests/unit/colour-literal-guard.test.ts.
 */

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { ExteriorZone, PaintName, ResolvedAirframe, ResolvedSurface } from "@/domain/airframe-spec";

export const PAINT: Record<PaintName, string> = {
  white: "#f1f0ec",
  offwhite: "#e3e0d6",
  light_grey: "#b9bdbf",
  grey: "#8d9396",
  olive: "#5f6648",
  green_grey: "#6f7663",
  sand: "#c9b48a",
  dark_grey: "#3a3e41",
  black: "#1b1d1f",
  terracotta: "#9a5a3c",
  red: "#a3322b",
  yellow: "#d1a73a",
  slate: "#3e4a5c",
  bronze: "#8c6a3e",
  metal: "#7d8186",
};
const HIGHLIGHT = "#e08e36";
const NOZZLE = "#22272a";
const INLET = "#121416";

/** The part of an outline between stations x0 and x1, with interpolated end points. */
function sliceOutline(outline: Array<[number, number]>, x0: number, x1: number): Array<[number, number]> {
  const at = (x: number) => {
    for (let i = 1; i < outline.length; i++) {
      const [a, ra] = outline[i - 1]!;
      const [b, rb] = outline[i]!;
      if (x <= b) return b === a ? rb : ra + ((x - a) / (b - a)) * (rb - ra);
    }
    return outline[outline.length - 1]![1];
  };
  const pts: Array<[number, number]> = [[x0, at(x0)]];
  for (const p of outline) if (p[0] > x0 && p[0] < x1) pts.push(p);
  pts.push([x1, at(x1)]);
  return pts;
}

function useLathe(points: Array<[number, number]>, segments: number, scaleR = 1): THREE.LatheGeometry {
  const key = JSON.stringify(points) + segments + scaleR;
  const geo = useMemo(
    () => new THREE.LatheGeometry(points.map(([x, r]) => new THREE.Vector2(Math.max(0.0004, r * scaleR), x)), segments),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

function useSurfaceGeometry(s: ResolvedSurface): THREE.ExtrudeGeometry {
  const key = JSON.stringify(s.planform) + s.thickness;
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    const [first, ...rest] = s.planform;
    shape.moveTo(first![1], first![0]);
    for (const [ax, rad] of rest) shape.lineTo(rad, ax);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: s.thickness, bevelEnabled: false });
    g.translate(0, 0, -s.thickness / 2);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

interface Look {
  /** "exhibit" uses clear-coated paint; "flight" uses lighter standard materials. */
  finish: "exhibit" | "flight";
  selectedZone?: string;
  onPick?: (zone: ExteriorZone) => void;
}

/** Paint keeps its true colour; a selected exhibit zone glows softly instead of being repainted. */
function Paint({ color, look, zone, metal = 0.25, rough = 0.42 }: { color: string; look: Look; zone?: ExteriorZone; metal?: number; rough?: number }) {
  const lit = Boolean(zone && look.selectedZone === zone);
  return look.finish === "exhibit" ? (
    <meshPhysicalMaterial
      color={color}
      metalness={metal}
      roughness={rough}
      clearcoat={0.55}
      clearcoatRoughness={0.35}
      emissive={lit ? HIGHLIGHT : "#000000"}
      emissiveIntensity={lit ? 0.16 : 0}
    />
  ) : (
    <meshStandardMaterial color={color} metalness={metal} roughness={rough + 0.05} />
  );
}

function pick(look: Look, zone: ExteriorZone) {
  if (!look.onPick) return undefined;
  return (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation();
    look.onPick!(zone);
  };
}

function BodySlice({ a, x0, x1, color, zone, look, segments }: { a: ResolvedAirframe; x0: number; x1: number; color: string; zone: ExteriorZone; look: Look; segments: number }) {
  const geo = useLathe(sliceOutline(a.outline, x0, x1), segments);
  if (x1 - x0 <= 1e-6) return null;
  return (
    <mesh geometry={geo} castShadow receiveShadow onClick={pick(look, zone)}>
      <Paint color={color} look={look} zone={zone} />
    </mesh>
  );
}

function Band({ a, x, width, color, segments }: { a: ResolvedAirframe; x: number; width: number; color: string; segments: number }) {
  const geo = useLathe(sliceOutline(a.outline, x, x + width), segments, 1.006);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.15} />
    </mesh>
  );
}

function SurfaceSetMesh({ s, color, look, foldable = false }: { s: ResolvedSurface; color: string; look: Look; foldable?: boolean }) {
  const geo = useSurfaceGeometry(s);
  return (
    <>
      {Array.from({ length: s.count }).map((_, k) => {
        const roll = ((s.rollDeg + (k * 360) / s.count) * Math.PI) / 180;
        return (
          <group key={k} position={[0, s.x, 0]} rotation={[0, roll, 0]}>
            <mesh geometry={geo} position={[s.r * 0.97, 0, 0]} castShadow onClick={pick(look, "fins")} userData={{ foldable }}>
              <Paint color={color} look={look} zone="fins" metal={0.3} rough={0.48} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Intakes({ a, look }: { a: ResolvedAirframe; look: Look }) {
  const i = a.intakes;
  if (!i) return null;
  const len = i.x1 - i.x0;
  const r = Math.max(...sliceOutline(a.outline, i.x0, i.x1).map(([, rr]) => rr));
  const color = PAINT[a.spec.paint.body];
  return (
    <>
      {Array.from({ length: i.count }).map((_, k) => {
        const roll = ((i.rollDeg + (k * 360) / i.count) * Math.PI) / 180;
        return (
          <group key={k} rotation={[0, roll, 0]}>
            {/* Duct fairing */}
            <mesh position={[r + i.h * 0.45, i.x0 + len / 2, 0]} castShadow onClick={pick(look, "propulsion")}>
              <boxGeometry args={[i.h, len, i.w]} />
              <Paint color={color} look={look} zone="propulsion" />
            </mesh>
            {/* Inlet mouth, facing forward */}
            <mesh position={[r + i.h * 0.5, i.x1 + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[i.h * 0.8, i.w * 0.8]} />
              <meshStandardMaterial color={INLET} roughness={0.9} />
            </mesh>
            {/* Aft fairing ramp */}
            <mesh position={[r + i.h * 0.2, i.x0 - i.h * 0.6, 0]} rotation={[0, 0, -0.5]} castShadow>
              <boxGeometry args={[i.h * 0.45, i.h * 1.4, i.w * 0.92]} />
              <Paint color={color} look={look} zone="propulsion" />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Nozzle({ a, look }: { a: ResolvedAirframe; look: Look }) {
  const { throatR, exitR, len } = a.nozzle;
  const pts = useMemo<Array<[number, number]>>(
    () => Array.from({ length: 11 }, (_, i) => [-len * (i / 10), throatR + (exitR - throatR) * Math.sqrt(i / 10)]),
    [throatR, exitR, len],
  );
  const geo = useLathe(pts, 28);
  return (
    <mesh geometry={geo} onClick={pick(look, "propulsion")}>
      <meshStandardMaterial color={NOZZLE} metalness={0.75} roughness={0.32} side={THREE.DoubleSide} />
    </mesh>
  );
}

/**
 * The airframe in metres. `part` limits what is drawn: "upper" omits the separable booster (the
 * stage in flight after separation); "booster" draws only the booster (the spent stage).
 */
export function AirframeModel({
  a,
  part = "all",
  finish = "flight",
  selectedZone,
  onPick,
  explode = 0,
  segments = 36,
}: {
  a: ResolvedAirframe;
  part?: "all" | "upper" | "booster";
  finish?: "exhibit" | "flight";
  selectedZone?: string;
  onPick?: (zone: ExteriorZone) => void;
  /** Exploded-view separation in metres (exhibit only). */
  explode?: number;
  segments?: number;
}) {
  const look: Look = { finish, selectedZone, onPick };
  const p = a.spec.paint;
  const body = PAINT[p.body];
  const boosterColor = PAINT[p.booster ?? p.body];
  const surfColor = PAINT[p.surfaces ?? p.body];
  const split = a.boosterEnd ?? 0;
  const showUpper = part !== "booster";
  const showBooster = part !== "upper" && a.boosterEnd !== null;
  const [g0, g1] = a.zones.guidance;
  const [m0, m1] = a.zones.midbody;
  const [p0, p1] = a.zones.propulsion;

  return (
    <group>
      {showUpper && (
        <>
          <group position={[0, explode, 0]}>
            <BodySlice a={a} x0={g0} x1={g1} color={PAINT[p.nose]} zone="guidance" look={look} segments={segments} />
          </group>
          <BodySlice a={a} x0={Math.max(m0, split)} x1={m1} color={body} zone="midbody" look={look} segments={segments} />
          {a.boosterEnd === null && (
            <group position={[0, -explode, 0]}>
              <BodySlice a={a} x0={p0} x1={p1} color={body} zone="propulsion" look={look} segments={segments} />
              <Nozzle a={a} look={look} />
            </group>
          )}
          <Intakes a={a} look={look} />
          {a.bands
            .filter((b) => b.x >= split)
            .map((b, i) => (
              <Band key={i} a={a} x={b.x} width={b.width} color={PAINT[b.paint]} segments={segments} />
            ))}
          {a.raceways.map((rw, i) => {
            const r = Math.max(...sliceOutline(a.outline, rw.x0, rw.x1).map(([, rr]) => rr));
            return (
              <group key={i} rotation={[0, (rw.rollDeg * Math.PI) / 180, 0]}>
                <mesh position={[r + a.d * 0.025, (rw.x0 + rw.x1) / 2, 0]} castShadow>
                  <boxGeometry args={[a.d * 0.06, rw.x1 - rw.x0, a.d * 0.09]} />
                  <Paint color={body} look={look} />
                </mesh>
              </group>
            );
          })}
          <group position={[0, -explode * 1.4, 0]}>
            {a.surfaces
              .filter((s) => !s.onBooster)
              .map((s, i) => (
                <SurfaceSetMesh key={i} s={s} color={surfColor} look={look} foldable />
              ))}
          </group>
        </>
      )}
      {showBooster && (
        <group position={[0, -explode, 0]}>
          <BodySlice a={a} x0={0} x1={split} color={boosterColor} zone="propulsion" look={look} segments={segments} />
          <Nozzle a={a} look={look} />
          {a.bands
            .filter((b) => b.x < split)
            .map((b, i) => (
              <Band key={i} a={a} x={b.x} width={b.width} color={PAINT[b.paint]} segments={segments} />
            ))}
          <group position={[0, -explode * 0.4, 0]}>
            {a.surfaces
              .filter((s) => s.onBooster)
              .map((s, i) => (
                <SurfaceSetMesh key={i} s={s} color={PAINT[p.booster ?? p.surfaces ?? p.body]} look={look} />
              ))}
          </group>
        </group>
      )}
    </group>
  );
}

/** A transport-launch container (canister or tube) around the round, open at the top. */
export function ContainerModel({ a, opacity = 1, color = PAINT.olive }: { a: ResolvedAirframe; opacity?: number; color?: string }) {
  const c = a.spec.launch.container;
  if (!c) return null;
  const len = a.L * c.length;
  const radius = (a.d * c.diameter) / 2;
  return (
    <mesh position={[0, len / 2 - a.nozzle.len, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, len, 28, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.7} metalness={0.25} side={THREE.DoubleSide} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}
