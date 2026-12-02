"use client";

import React, { useMemo, useState } from "react";
import { sampleFlight, type FlightEvent, type FlightSample, type FlightSolution } from "@/domain/flight-dynamics";

/** Rounds an SVG coordinate to 0.01 px. */
const px2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Live telemetry for the launch simulator: a side profile (altitude against ground distance, with
 * its vertical exaggeration stated and a true-scale option) and small multiples against time.
 * One measure per chart, one axis each. Hover shows a crosshair and values; click seeks.
 */

function niceStep(range: number, target: number) {
  const raw = range / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
function ticks(max: number, target = 4) {
  if (!(max > 0)) return [0];
  const step = niceStep(max, target);
  const out: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(+v.toFixed(6));
  return out;
}
const fmt = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.0+$|(\.\d*?)0+$/, "$1");

function thin(samples: FlightSample[], max = 420) {
  const step = Math.max(1, Math.ceil(samples.length / max));
  return samples.filter((_, i) => i % step === 0 || i === samples.length - 1);
}

interface ProfileProps {
  flight: FlightSolution;
  time: number;
  onSeek: (t: number) => void;
  documentedAltitudeKm: number | null;
  documentedRangeKm: number | null;
}

function ProfileChart({ flight, time, onSeek, documentedAltitudeKm, documentedRangeKm }: ProfileProps) {
  const [trueScale, setTrueScale] = useState(false);
  const [hover, setHover] = useState<FlightSample | null>(null);
  const km = flight.units === "km";
  const W = 640;
  const H = 260;
  const L = 44;
  const R = 16;
  const T = 18;
  const B = 34;
  const pw = W - L - R;
  const ph = H - T - B;
  const xMax = Math.max(flight.endRangeM, 1) / 1000;
  const yMaxData = Math.max(flight.apogeeM, 1) / 1000;
  // Vertical exaggeration: the factor by which the vertical scale is stretched relative to the horizontal.
  const kmPerPxX = xMax / pw;
  const yMax = trueScale ? Math.max(yMaxData, kmPerPxX * ph) : yMaxData * 1.12;
  const kmPerPxY = yMax / ph;
  const ve = kmPerPxX / kmPerPxY;
  // Rounded so server and browser render identical SVG attributes (no hydration mismatch).
  const sx = (v: number) => px2(L + (v / xMax) * pw);
  const sy = (v: number) => px2(T + ph - (v / yMax) * ph);
  const pts = thin(flight.samples)
    .map((s) => `${sx(s.s / 1000).toFixed(1)},${sy(s.h / 1000).toFixed(1)}`)
    .join(" ");
  const cur = sampleFlight(flight, time);
  const xt = ticks(xMax, 5);
  const yt = ticks(yMax, 3);
  const scaleKm = niceStep(xMax, 4);
  // Rounded so server and browser render identical attributes (their last floating-point digits can differ).
  const scaleW = Math.round((scaleKm / xMax) * pw * 100) / 100;
  const label = (v: number, total: number) => (km ? fmt(v) : `${Math.round((v / total) * 100)}%`);

  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const xKm = ((e.clientX - r.left) / r.width) * xMax;
    // Nearest sample by ground distance (first crossing).
    const s = flight.samples.find((p) => p.s / 1000 >= xKm) ?? flight.samples[flight.samples.length - 1]!;
    setHover(s);
  };

  return (
    <figure className="bg-canvas p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <figcaption className="text-sm font-semibold text-ink">Flight profile: altitude against ground distance</figcaption>
        <button type="button" aria-pressed={trueScale} onClick={() => setTrueScale((v) => !v)} className="border border-line-strong bg-surface px-2.5 py-1 font-mono text-[11px] text-ink hover:bg-ink hover:text-canvas aria-pressed:border-accent-edge aria-pressed:bg-accent aria-pressed:text-on-accent">
          True scale
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full touch-none" role="img" aria-label={`Flight profile. ${km ? `Apogee ${fmt(yMaxData)} km, segment ends at ${fmt(xMax)} km ground distance.` : "Relative units."} Vertical exaggeration ${ve.toFixed(1)} times.`}>
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--t-line)" strokeWidth="1" />
            <text x={L - 6} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--t-ink-3)">{label(v, yMaxData)}</text>
          </g>
        ))}
        {xt.map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - B + 16} textAnchor="middle" fontSize="11" fill="var(--t-ink-3)">{label(v, xMax)}</text>
        ))}
        <line x1={L} x2={W - R} y1={sy(0)} y2={sy(0)} stroke="var(--t-ink-3)" strokeWidth="1" />
        {documentedAltitudeKm && km && (
          <g>
            <line x1={L} x2={W - R} y1={sy(documentedAltitudeKm)} y2={sy(documentedAltitudeKm)} stroke="var(--t-accent-line)" strokeDasharray="5 4" />
            <text x={L + 6} y={sy(documentedAltitudeKm) - 5} textAnchor="start" fontSize="11" fill="var(--t-ink-2)">Documented max. altitude {fmt(documentedAltitudeKm)} km</text>
          </g>
        )}
        {documentedRangeKm && km && documentedRangeKm <= xMax * 1.02 && (
          <g>
            <line x1={sx(documentedRangeKm)} x2={sx(documentedRangeKm)} y1={T} y2={sy(0)} stroke="var(--t-accent-line)" strokeDasharray="5 4" />
            <text x={sx(documentedRangeKm) - 5} y={sy(0) - 7} textAnchor="end" fontSize="11" fill="var(--t-ink-2)">Documented max. range {fmt(documentedRangeKm)} km</text>
          </g>
        )}
        <polyline points={pts} fill="none" stroke="var(--t-ink)" strokeWidth="2" strokeLinejoin="round" />
        {/* Scale bar (horizontal) */}
        {km && (
          <g transform={`translate(${L + pw * 0.42},${sy(0) - 28})`}>
            <rect x={-4} y={-4} width={scaleW + 8} height={22} fill="var(--t-canvas)" opacity="0.85" />
            <line x1={0} x2={scaleW} y1={6} y2={6} stroke="var(--t-ink)" strokeWidth="2" />
            <line x1={0} x2={0} y1={2} y2={10} stroke="var(--t-ink)" strokeWidth="2" />
            <line x1={scaleW} x2={scaleW} y1={2} y2={10} stroke="var(--t-ink)" strokeWidth="2" />
            <text x={0} y={17} fontSize="10" fill="var(--t-ink-2)">{fmt(scaleKm)} km</text>
          </g>
        )}
        <circle cx={sx(cur.s / 1000)} cy={sy(cur.h / 1000)} r="6" fill="var(--t-accent)" stroke="var(--t-canvas)" strokeWidth="2" />
        {hover && (
          <g pointerEvents="none">
            <line x1={sx(hover.s / 1000)} x2={sx(hover.s / 1000)} y1={T} y2={sy(0)} stroke="var(--t-ink-3)" strokeDasharray="2 3" />
            <circle cx={sx(hover.s / 1000)} cy={sy(hover.h / 1000)} r="5" fill="var(--t-canvas)" stroke="var(--t-ink)" strokeWidth="2" />
            <g transform={`translate(${Math.min(W - R - 168, sx(hover.s / 1000) + 10)},${T + 24})`}>
              <rect width="164" height="50" fill="var(--t-surface)" stroke="var(--t-line-strong)" />
              <text x="8" y="18" fontSize="11" fill="var(--t-ink)">T+{hover.t.toFixed(1)} s · click to jump</text>
              <text x="8" y="36" fontSize="11" fill="var(--t-ink-2)">
                {km ? `${fmt(hover.h / 1000)} km up, ${fmt(hover.s / 1000)} km out` : `${Math.round((hover.h / Math.max(1, flight.apogeeM)) * 100)}% up`}
              </text>
            </g>
          </g>
        )}
        <rect x={L} y={T} width={pw} height={ph} fill="transparent" className="cursor-crosshair" onPointerMove={pick} onPointerLeave={() => setHover(null)} onClick={() => hover && onSeek(hover.t)} />
      </svg>
      <p className="mt-1 text-xs text-ink-3">
        {km ? "Kilometres" : "Relative units"} · vertical exaggeration ×{ve.toFixed(ve < 10 ? 1 : 0)}
        {trueScale ? " (true scale)" : ""} · ground distance is measured along the Earth&apos;s surface
      </p>
    </figure>
  );
}

interface SeriesProps {
  flight: FlightSolution;
  time: number;
  onSeek: (t: number) => void;
  title: string;
  unit: string;
  value: (s: FlightSample) => number;
  events: FlightEvent[];
}

function SeriesChart({ flight, time, onSeek, title, unit, value, events }: SeriesProps) {
  const [hover, setHover] = useState<FlightSample | null>(null);
  const W = 320;
  const H = 128;
  const L = 36;
  const R = 10;
  const T = 10;
  const B = 22;
  const pw = W - L - R;
  const ph = H - T - B;
  const dur = Math.max(flight.durationS, 0.1);
  const data = useMemo(() => thin(flight.samples, 260), [flight]);
  const yMax = Math.max(1e-6, ...data.map(value)) * 1.1;
  const sx = (t: number) => px2(L + (t / dur) * pw);
  const sy = (v: number) => px2(T + ph - (v / yMax) * ph);
  const pts = data.map((s) => `${sx(s.t).toFixed(1)},${sy(value(s)).toFixed(1)}`).join(" ");
  const yt = ticks(yMax, 2);
  const xt = ticks(dur, 4);
  const cur = sampleFlight(flight, time);
  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(sampleFlight(flight, ((e.clientX - r.left) / r.width) * dur));
  };
  return (
    <figure className="bg-canvas p-3">
      <figcaption className="text-xs font-semibold text-ink">
        {title} <span className="font-normal text-ink-3">({unit})</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-auto w-full touch-none" role="img" aria-label={`${title} against time; peak ${fmt(Math.max(...data.map(value)))} ${unit}.`}>
        {yt.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--t-line)" />
            <text x={L - 5} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--t-ink-3)">{fmt(v)}</text>
          </g>
        ))}
        {xt.map((v) => (
          <text key={v} x={sx(v)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--t-ink-3)">{fmt(v)} s</text>
        ))}
        {events
          .filter((e) => e.key !== "launch" && e.key !== "end")
          .map((e) => (
            <line key={e.key + e.t} x1={sx(e.t)} x2={sx(e.t)} y1={T} y2={T + ph} stroke="var(--t-line-strong)" strokeDasharray="2 3" />
          ))}
        <polyline points={pts} fill="none" stroke="var(--t-ink)" strokeWidth="2" strokeLinejoin="round" />
        <line x1={sx(Math.min(time, dur))} x2={sx(Math.min(time, dur))} y1={T} y2={T + ph} stroke="var(--t-accent)" strokeWidth="2" />
        <circle cx={sx(Math.min(time, dur))} cy={sy(value(cur))} r="4.5" fill="var(--t-accent)" stroke="var(--t-canvas)" strokeWidth="2" />
        {hover && (
          <g pointerEvents="none">
            <line x1={sx(hover.t)} x2={sx(hover.t)} y1={T} y2={T + ph} stroke="var(--t-ink-3)" strokeDasharray="2 3" />
            <g transform={`translate(${Math.min(W - R - 104, sx(hover.t) + 6)},${T + 2})`}>
              <rect width="100" height="30" fill="var(--t-surface)" stroke="var(--t-line-strong)" />
              <text x="6" y="13" fontSize="10" fill="var(--t-ink-2)">T+{hover.t.toFixed(1)} s</text>
              <text x="6" y="25" fontSize="10" fill="var(--t-ink)">{fmt(value(hover))} {unit}</text>
            </g>
          </g>
        )}
        <rect x={L} y={T} width={pw} height={ph} fill="transparent" className="cursor-crosshair" onPointerMove={pick} onPointerLeave={() => setHover(null)} onClick={() => hover && onSeek(hover.t)} />
      </svg>
    </figure>
  );
}

export interface FlightTelemetryProps {
  flight: FlightSolution;
  time: number;
  onSeek: (t: number) => void;
  documentedAltitudeKm: number | null;
  documentedRangeKm: number | null;
  fileName: string;
}

export function FlightTelemetry({ flight, time, onSeek, documentedAltitudeKm, documentedRangeKm, fileName }: FlightTelemetryProps) {
  const km = flight.units === "km";
  const download = () => {
    const header = "time_s,ground_distance_m,altitude_m,speed_m_s,mach,dynamic_pressure_pa,mass_kg,thrust_n,flight_path_angle_deg,phase,stage";
    const rows = flight.samples.map((s) =>
      [s.t.toFixed(3), s.s.toFixed(1), s.h.toFixed(1), s.v.toFixed(2), s.mach.toFixed(3), s.q.toFixed(0), s.mass.toFixed(2), s.thrust.toFixed(0), s.gammaDeg.toFixed(2), s.phase, s.stage].join(",")
    );
    const note = `# Illustrative model output (not published performance). Units: ${km ? "SI, calibrated to documented figures" : "SI, uncalibrated - read as relative"}.`;
    const blob = new Blob([[note, header, ...rows].join("\n") + "\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="grid grid-cols-1 gap-px bg-line lg:grid-cols-12">
      <div className="lg:col-span-7">
        <ProfileChart flight={flight} time={time} onSeek={onSeek} documentedAltitudeKm={documentedAltitudeKm} documentedRangeKm={documentedRangeKm} />
      </div>
      <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
        <SeriesChart flight={flight} time={time} onSeek={onSeek} title="Altitude" unit={km ? "km" : "model m"} value={(s) => (km ? s.h / 1000 : s.h)} events={flight.events} />
        {km ? (
          <>
            <SeriesChart flight={flight} time={time} onSeek={onSeek} title="Speed" unit="Mach" value={(s) => s.mach} events={flight.events} />
            <SeriesChart flight={flight} time={time} onSeek={onSeek} title="Dynamic pressure" unit="kPa" value={(s) => s.q / 1000} events={flight.events} />
          </>
        ) : (
          <p className="bg-canvas p-3 text-xs leading-relaxed text-ink-3">
            Speed and dynamic pressure are charted only for flights calibrated to a documented range or altitude.
          </p>
        )}
        <div className="bg-canvas p-3">
          <button type="button" onClick={download} className="w-full border border-line-strong bg-surface px-3 py-2 font-mono text-[11px] text-ink hover:bg-ink hover:text-canvas">
            Download flight data (CSV)
          </button>
        </div>
      </div>
    </div>
  );
}
