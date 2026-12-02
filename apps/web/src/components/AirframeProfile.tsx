"use client";

import React from "react";
import { sideProfile, type ResolvedAirframe } from "@/domain/airframe-spec";

/**
 * Slice F11: a scaled side-view drawing of one round, built from its airframe spec: body outline,
 * every surface as seen from the side, booster joint, intakes, and dimension lines. Nose to the
 * left, as in the 3D exhibit. Colours are drawing inks, a documented exception in
 * tests/unit/colour-literal-guard.test.ts.
 */
export function AirframeProfile({
  a,
  name,
  lengthLabel,
  diameterLabel,
  selectedZone,
  onSelectZone,
}: {
  a: ResolvedAirframe;
  name: string;
  lengthLabel: string;
  diameterLabel: string;
  selectedZone: string;
  onSelectZone: (zone: string) => void;
}) {
  const W = 820;
  const H = 250;
  const x0 = 70;
  const span = W - 2 * x0;
  const side = sideProfile(a);
  const maxY = Math.max(...side.body.map(([, y]) => Math.abs(y)), ...side.surfaces.flatMap((s) => s.points.map(([, y]) => Math.abs(y))));
  const s = Math.min(span / a.L, 72 / maxY);
  const cx = W / 2;
  const cy = 140;
  // Station x (m from the tail) to pixels, nose on the left; the drawing is centred.
  const px = (x: number) => cx + (a.L / 2 - x) * s;
  const py = (y: number) => cy - y * s;
  const poly = (pts: Array<[number, number]>) => pts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ");

  const noseX = px(a.L);
  const tailX = px(0);
  const dimY = cy - maxY * s - 22;
  const midX = px((a.zones.midbody[0] + a.zones.midbody[1]) / 2);
  const rTop = py(a.d / 2);
  const rBot = py(-a.d / 2);

  const pins: Array<{ id: string; x: number; y: number; n: string }> = [
    { id: "guidance", x: px((a.zones.guidance[0] + a.zones.guidance[1]) / 2), y: cy, n: "1" },
    { id: "midbody", x: px((a.zones.midbody[0] * 0.35 + a.zones.midbody[1] * 0.65)), y: cy, n: "2" },
    { id: "propulsion", x: px((a.zones.propulsion[0] + a.zones.propulsion[1]) / 2), y: cy, n: "3" },
  ];
  const tail = side.surfaces.find((sf) => sf.kind === "tail" || sf.kind === "booster_fin");
  if (tail) {
    const tip = tail.points.reduce((best, p) => (Math.abs(p[1]) > Math.abs(best[1]) ? p : best), tail.points[0]!);
    pins.push({ id: "fins", x: px(tip[0]), y: py(tip[1] * 0.7), n: "4" });
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Illustrative 2D exterior profile of the ${name}, drawn to scale from its documented proportions, with four exterior zones`}
      className="mx-auto h-auto w-full max-w-[780px]"
    >
      {/* Overall length */}
      <line x1={noseX} y1={dimY} x2={tailX} y2={dimY} stroke="#F3AE5C" strokeWidth="1.25" />
      <line x1={noseX} y1={dimY - 7} x2={noseX} y2={dimY + 7} stroke="#F3AE5C" strokeWidth="1.25" />
      <line x1={tailX} y1={dimY - 7} x2={tailX} y2={dimY + 7} stroke="#F3AE5C" strokeWidth="1.25" />
      <text x={(noseX + tailX) / 2} y={dimY - 8} textAnchor="middle" fill="#F3AE5C" fontSize="12" fontFamily="monospace">
        {lengthLabel}
      </text>

      {/* Surfaces behind the body, then the body */}
      {side.surfaces.map((sf, i) => (
        <polygon key={i} points={poly(sf.points)} fill={sf.kind === "booster_fin" ? "#3F4A3C" : "#334155"} stroke="#94A3B8" strokeWidth="1" />
      ))}
      <polygon points={poly(side.body)} fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.25" />
      {a.intakes && (
        <rect
          x={px(a.intakes.x1)}
          y={py(a.d / 2 + a.intakes.h * 0.7)}
          width={(a.intakes.x1 - a.intakes.x0) * s}
          height={a.intakes.h * 0.7 * s}
          fill="#273449"
          stroke="#94A3B8"
          strokeWidth="1"
        />
      )}
      {a.boosterEnd !== null && (
        <line x1={px(a.boosterEnd)} y1={py(a.maxRadius) - 4} x2={px(a.boosterEnd)} y2={py(-a.maxRadius) + 4} stroke="#F3AE5C" strokeDasharray="3 3" strokeWidth="1" />
      )}
      <line x1={px(a.noseBase)} y1={py(a.d / 2)} x2={px(a.noseBase)} y2={py(-a.d / 2)} stroke="#64748B" strokeWidth="1" />
      <polygon points={`${tailX},${py(a.nozzle.exitR)} ${tailX + a.nozzle.len * s},${py(a.nozzle.exitR)} ${tailX + a.nozzle.len * s},${py(-a.nozzle.exitR)} ${tailX},${py(-a.nozzle.exitR)}`} fill="#0F172A" stroke="#64748B" strokeWidth="1" />

      {/* Body diameter */}
      <line x1={midX} y1={rTop} x2={midX} y2={rBot} stroke="#94A3B8" strokeWidth="1" />
      <text x={midX} y={Math.max(rBot + 16, cy + 18)} textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="monospace">
        {diameterLabel}
      </text>

      {pins.map((pin) => {
        const active = selectedZone === pin.id;
        return (
          <g key={pin.id} className="cursor-pointer" onClick={() => onSelectZone(pin.id)}>
            <circle cx={pin.x} cy={pin.y} r="10" fill={active ? "#E08E36" : "#0B1016"} stroke="#F3AE5C" strokeWidth="1.5" />
            <text x={pin.x} y={pin.y + 4} textAnchor="middle" fill={active ? "#0B1016" : "#F3AE5C"} fontSize="11" fontWeight="bold" fontFamily="monospace">
              {pin.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
