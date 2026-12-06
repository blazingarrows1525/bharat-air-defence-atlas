"use client";

/*
 * Slice F11 / F14: renders a resolved airframe spec (domain/airframe-spec.ts) in metres. The
 * missile axis is local +Y with the tail at y = 0 and the nose tip at y = L, so the launch
 * simulator can fly it as is and the exhibit can scale and lay it down. Shared procedural
 * geometries are reference-counted on a module cache so static launcher racks reuse GPU buffers
 * and dispose cleanly on unmount. Colours are scene materials (paint names from the spec), a
 * documented exception in tests/unit/colour-literal-guard.test.ts.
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
const OPTICAL_GLASS = "#9bc4db";

type CachedEntry = { geo: THREE.BufferGeometry; refs: number };
const GEO_CACHE = new Map<string, CachedEntry>();

function useCachedGeometry<T extends THREE.BufferGeometry>(key: string, create: () => T): T {
  const geo = useMemo(() => {
    let entry = GEO_CACHE.get(key);
    if (!entry) {
      entry = { geo: create(), refs: 0 };
      GEO_CACHE.set(key, entry);
    }
    entry.refs += 1;
    return entry.geo as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    return () => {
      const entry = GEO_CACHE.get(key);
      if (!entry) return;
      entry.refs -= 1;
      if (entry.refs <= 0) {
        entry.geo.dispose();
        GEO_CACHE.delete(key);
      }
    };
  }, [key]);

  return geo;
}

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
  const key = `lathe:${JSON.stringify(points)}:${segments}:${scaleR}`;
  return useCachedGeometry(key, () => {
    const g = new THREE.LatheGeometry(
      points.map(([x, r]) => new THREE.Vector2(Math.max(0.0004, r * scaleR), x)),
      segments,
    );
    g.computeVertexNormals();
    return g;
  });
}

function useSurfaceGeometry(s: ResolvedSurface): THREE.ExtrudeGeometry {
  const key = `surf:${JSON.stringify(s.planform)}:${s.thickness.toFixed(4)}`;
  return useCachedGeometry(key, () => {
    const shape = new THREE.Shape();
    const [first, ...rest] = s.planform;
    shape.moveTo(first![1], first![0]);
    for (const [ax, rad] of rest) shape.lineTo(rad, ax);
    shape.closePath();
    const bevel = Math.min(s.thickness * 0.36, 0.005);
    const coreDepth = Math.max(0.001, s.thickness - bevel * 2);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: Math.max(0.001, bevel * 1.45),
      bevelSegments: 2,
      curveSegments: 8,
    });
    g.translate(0, 0, -coreDepth / 2);
    g.computeVertexNormals();
    return g;
  });
}

function useIntakeGeometry(h: number, len: number, w: number): THREE.ExtrudeGeometry {
  const key = `intake:${h.toFixed(4)}:${len.toFixed(4)}:${w.toFixed(4)}`;
  return useCachedGeometry(key, () => {
    // Contoured side-profile fairing: slanted forward supersonic lip transitioning smoothly aft.
    const shape = new THREE.Shape();
    const aftTaper = Math.min(h * 1.45, len * 0.28);
    const lipCutback = Math.min(h * 0.9, len * 0.16);
    shape.moveTo(-0.015, 0);
    shape.lineTo(-0.015, len);
    shape.lineTo(h * 0.92, len - lipCutback);
    shape.lineTo(h, len * 0.62);
    shape.lineTo(h * 0.96, aftTaper);
    shape.lineTo(0, 0);
    shape.closePath();
    const bevel = Math.min(w * 0.14, 0.008);
    const coreWidth = Math.max(0.006, w - bevel * 2);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: coreWidth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    g.translate(0, 0, -coreWidth / 2);
    g.computeVertexNormals();
    return g;
  });
}

function useRacewayGeometry(len: number, depth: number, width: number): THREE.ExtrudeGeometry {
  const key = `raceway:${len.toFixed(4)}:${depth.toFixed(4)}:${width.toFixed(4)}`;
  return useCachedGeometry(key, () => {
    const taper = Math.min(depth * 2.2, len * 0.08);
    const shape = new THREE.Shape();
    shape.moveTo(-0.004, 0);
    shape.lineTo(depth, taper);
    shape.lineTo(depth, Math.max(taper, len - taper));
    shape.lineTo(-0.004, len);
    shape.closePath();
    const bevel = Math.min(width * 0.2, 0.004);
    const core = Math.max(0.004, width - bevel * 2);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: core,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    g.translate(0, 0, -core / 2);
    g.computeVertexNormals();
    return g;
  });
}

interface Look {
  /** "exhibit" uses clear-coated paint; "flight" uses lighter standard materials. */
  finish: "exhibit" | "flight";
  selectedZone?: string;
  onPick?: (zone: ExteriorZone) => void;
}

/** Paint keeps its true colour; a selected exhibit zone glows softly instead of being repainted. */
function Paint({
  color,
  look,
  zone,
  metal = 0.28,
  rough = 0.4,
}: {
  color: string;
  look: Look;
  zone?: ExteriorZone;
  metal?: number;
  rough?: number;
}) {
  const lit = Boolean(zone && look.selectedZone === zone);
  return look.finish === "exhibit" ? (
    <meshPhysicalMaterial
      color={color}
      metalness={metal}
      roughness={rough}
      clearcoat={0.62}
      clearcoatRoughness={0.3}
      emissive={lit ? HIGHLIGHT : "#000000"}
      emissiveIntensity={lit ? 0.18 : 0}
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

function BodySlice({
  a,
  x0,
  x1,
  color,
  zone,
  look,
  segments,
}: {
  a: ResolvedAirframe;
  x0: number;
  x1: number;
  color: string;
  zone: ExteriorZone;
  look: Look;
  segments: number;
}) {
  const pts = sliceOutline(a.outline, x0, x1);
  const geo = useLathe(pts, segments);
  if (x1 - x0 <= 1e-6) return null;
  return (
    <mesh geometry={geo} castShadow receiveShadow onClick={pick(look, zone)}>
      <Paint color={color} look={look} zone={zone} />
    </mesh>
  );
}

function GlassDomeNose({
  a,
  x0,
  x1,
  color,
  look,
  segments,
}: {
  a: ResolvedAirframe;
  x0: number;
  x1: number;
  color: string;
  look: Look;
  segments: number;
}) {
  const domeSplit = x0 + (x1 - x0) * 0.72;
  const collarPts = sliceOutline(a.outline, x0, domeSplit);
  const capPts = sliceOutline(a.outline, domeSplit, x1);
  const collarGeo = useLathe(collarPts, segments);
  const capGeo = useLathe(capPts, segments);
  const bezelRadius = collarPts[collarPts.length - 1]?.[1] ?? a.d * 0.35;
  const lit = look.selectedZone === "guidance";

  return (
    <group onClick={pick(look, "guidance")}>
      <mesh geometry={collarGeo} castShadow receiveShadow>
        <Paint color={color} look={look} zone="guidance" />
      </mesh>
      {/* Anodized bezel ring holding exterior seeker window */}
      <mesh position={[0, domeSplit, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[bezelRadius * 0.99, Math.max(0.002, a.d * 0.015), 10, segments]} />
        <meshStandardMaterial color={INLET} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh geometry={capGeo} castShadow>
        {look.finish === "exhibit" ? (
          <meshPhysicalMaterial
            color={OPTICAL_GLASS}
            roughness={0.08}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.06}
            transparent
            opacity={0.88}
            emissive={lit ? HIGHLIGHT : "#000000"}
            emissiveIntensity={lit ? 0.2 : 0}
          />
        ) : (
          <meshStandardMaterial color={OPTICAL_GLASS} roughness={0.14} metalness={0.1} transparent opacity={0.9} />
        )}
      </mesh>
    </group>
  );
}

function Band({ a, x, width, color, segments }: { a: ResolvedAirframe; x: number; width: number; color: string; segments: number }) {
  const geo = useLathe(sliceOutline(a.outline, x, x + width), segments, 1.007);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.18} />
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
            <mesh geometry={geo} position={[s.r * 0.95, 0, 0]} castShadow receiveShadow onClick={pick(look, "fins")} userData={{ foldable }}>
              <Paint color={color} look={look} zone="fins" metal={0.34} rough={0.44} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Intakes({ a, look }: { a: ResolvedAirframe; look: Look }) {
  const i = a.intakes;
  const len = i ? i.x1 - i.x0 : 0.1;
  const h = i ? i.h : 0.05;
  const w = i ? i.w : 0.05;
  const intakeGeo = useIntakeGeometry(h, len, w);
  if (!i) return null;
  const r = Math.max(...sliceOutline(a.outline, i.x0, i.x1).map(([, rr]) => rr));
  const color = PAINT[a.spec.paint.body];
  const lipCutback = Math.min(i.h * 0.9, len * 0.16);
  const lipAngle = Math.atan2(i.h * 0.92, Math.max(0.01, lipCutback));

  return (
    <>
      {Array.from({ length: i.count }).map((_, k) => {
        const roll = ((i.rollDeg + (k * 360) / i.count) * Math.PI) / 180;
        return (
          <group key={k} rotation={[0, roll, 0]}>
            <mesh geometry={intakeGeo} position={[r * 0.96, i.x0, 0]} castShadow receiveShadow onClick={pick(look, "propulsion")}>
              <Paint color={color} look={look} zone="propulsion" />
            </mesh>
            {/* Dark supersonic scoop aperture facing forward */}
            <mesh position={[r + i.h * 0.45, i.x1 - lipCutback * 0.48, 0]} rotation={[-Math.PI / 2, 0, -lipAngle * 0.35]}>
              <planeGeometry args={[i.h * 0.78, i.w * 0.78]} />
              <meshStandardMaterial color={INLET} roughness={0.92} metalness={0.2} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Raceways({ a, color, look }: { a: ResolvedAirframe; color: string; look: Look }) {
  const first = a.raceways[0];
  const depth = a.d * 0.055;
  const width = a.d * 0.085;
  const firstLen = first ? Math.max(0.05, first.x1 - first.x0) : 0.2;
  const geo = useRacewayGeometry(firstLen, depth, width);
  if (a.raceways.length === 0) return null;

  return (
    <>
      {a.raceways.map((rw, i) => {
        const len = Math.max(0.05, rw.x1 - rw.x0);
        const r = Math.max(...sliceOutline(a.outline, rw.x0, rw.x1).map(([, rr]) => rr));
        const yScale = len / firstLen;
        return (
          <group key={i} rotation={[0, (rw.rollDeg * Math.PI) / 180, 0]}>
            <mesh geometry={geo} position={[r * 0.97, rw.x0, 0]} scale={[1, yScale, 1]} castShadow onClick={pick(look, "midbody")}>
              <Paint color={color} look={look} zone="midbody" />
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
    () => Array.from({ length: 13 }, (_, i) => [-len * (i / 12), throatR + (exitR - throatR) * Math.sqrt(i / 12)]),
    [throatR, exitR, len],
  );
  const geo = useLathe(pts, 32);
  return (
    <group onClick={pick(look, "propulsion")}>
      <mesh geometry={geo}>
        <meshStandardMaterial color={NOZZLE} metalness={0.82} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -len, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[exitR * 0.98, Math.max(0.002, exitR * 0.045), 10, 32]} />
        <meshStandardMaterial color={INLET} metalness={0.75} roughness={0.35} />
      </mesh>
    </group>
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
  segments = 48,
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
  const isGlassDome = a.spec.nose.kind === "dome";

  return (
    <group>
      {showUpper && (
        <>
          <group position={[0, explode, 0]}>
            {isGlassDome ? (
              <GlassDomeNose a={a} x0={g0} x1={g1} color={PAINT[p.nose]} look={look} segments={segments} />
            ) : (
              <BodySlice a={a} x0={g0} x1={g1} color={PAINT[p.nose]} zone="guidance" look={look} segments={segments} />
            )}
          </group>
          <BodySlice a={a} x0={Math.max(m0, split)} x1={m1} color={body} zone="midbody" look={look} segments={segments} />
          {a.boosterEnd === null && (
            <group position={[0, -explode, 0]}>
              <BodySlice a={a} x0={p0} x1={p1} color={body} zone="propulsion" look={look} segments={segments} />
              <Nozzle a={a} look={look} />
            </group>
          )}
          <Intakes a={a} look={look} />
          <Raceways a={a} color={body} look={look} />
          {a.bands
            .filter((b) => b.x >= split)
            .map((b, i) => (
              <Band key={i} a={a} x={b.x} width={b.width} color={PAINT[b.paint]} segments={segments} />
            ))}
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
      <cylinderGeometry args={[radius, radius, len, 32, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.68} metalness={0.28} side={THREE.DoubleSide} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}
