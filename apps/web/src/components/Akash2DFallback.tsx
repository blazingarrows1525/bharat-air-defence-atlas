"use client";

import React from "react";

export interface ExteriorZoneAnnotation {
  id: string;
  label: string;
  summary: string;
  sourceRef: string;
}

export const AKASH_EXTERIOR_ZONES: ExteriorZoneAnnotation[] = [
  {
    id: "guidance",
    label: "1. Nosecone & Guidance Bay",
    summary:
      "Baseline Mk-1 uses command guidance; Akash-1S, Akash Prime, and Akash-NG integrate an indigenous active RF terminal seeker.",
    sourceRef: "src_bdl_akash · src_pib_1572701 · src_pib_2145517",
  },
  {
    id: "midbody",
    label: "2. Mid-Body Airframe & Strakes",
    summary:
      "Reference overall length 5,870 mm and baseline mass 710 kg (BDL verified). Exact cross-section and internal layout are deliberately omitted.",
    sourceRef: "src_bdl_akash",
  },
  {
    id: "propulsion",
    label: "3. Propulsion Section (Illustrative)",
    summary:
      "Baseline Akash delivers supersonic flight across 4.5 km to 25 km; Akash-NG transitions to a solid rocket motor and canisterized launcher.",
    sourceRef: "src_ddp_akash · src_pib_2207971",
  },
  {
    id: "fins",
    label: "4. Tail Fin Control Assembly",
    summary:
      "Four cruciform rear control surfaces shown illustratively from public parade and ITR Chandipur flight-test imagery.",
    sourceRef: "src_pib_1995445 (public release visual reference)",
  },
];

interface Akash2DFallbackProps {
  selectedZone: string;
  onSelectZone: (zoneId: string) => void;
}

/**
 * Accessible static 2D technical profile SVG diagram.
 * Serves as the primary fallback under prefers-reduced-motion, Static Mode,
 * or low-power / non-WebGL environments.
 */
export function Akash2DFallback({ selectedZone, onSelectZone }: Akash2DFallbackProps) {
  return (
    <div data-theme="stage" className="atlas-grid-bg flex h-full w-full flex-col justify-between rounded-[4px] border border-line bg-canvas p-4 text-ink sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
          2D Technical Profile · Reference Length 5,870 mm (src_bdl_akash)
        </span>
        <span className="font-mono text-[11px] text-ink-3">
          Illustrative Exterior Silhouette (Not Engineering CAD)
        </span>
      </div>

      <div className="my-4 w-full overflow-x-auto">
        <svg
          viewBox="0 0 820 230"
          role="img"
          aria-label="Illustrative 2D exterior profile of the Akash surface-to-air missile highlighting four non-sensitive external zones"
          className="mx-auto h-auto w-full max-w-[740px]"
        >
          {/* Reference dimension line */}
          <line x1="90" y1="36" x2="730" y2="36" stroke="#3B4C66" strokeWidth="1.5" />
          <line x1="90" y1="28" x2="90" y2="44" stroke="#F3AE5C" strokeWidth="1.5" />
          <line x1="730" y1="28" x2="730" y2="44" stroke="#F3AE5C" strokeWidth="1.5" />
          <text
            x="410"
            y="26"
            textAnchor="middle"
            fill="#F3AE5C"
            fontSize="12"
            fontFamily="monospace"
          >
            Overall Reference Length: 5,870 mm (Baseline Akash Mk-1 · BDL)
          </text>

          {/* Nosecone / Guidance Bay */}
          <polygon
            points="90,122 195,96 195,148"
            fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
            stroke="#F3AE5C"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("guidance")}
          />

          {/* Mid-body cylindrical fuselage */}
          <rect
            x="195"
            y="96"
            width="285"
            height="52"
            fill={selectedZone === "midbody" ? "#334155" : "#172130"}
            stroke="#94A3B8"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("midbody")}
          />

          {/* Mid-body strakes / wing planform (illustrative) */}
          <polygon
            points="270,96 355,60 415,60 435,96"
            fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
            stroke="#64748B"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("midbody")}
          />
          <polygon
            points="270,148 355,184 415,184 435,148"
            fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
            stroke="#64748B"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("midbody")}
          />

          {/* Aft propulsion bay */}
          <rect
            x="480"
            y="98"
            width="225"
            height="48"
            fill={selectedZone === "propulsion" ? "#334155" : "#121923"}
            stroke="#94A3B8"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("propulsion")}
          />

          {/* Tail fin assembly */}
          <polygon
            points="635,98 675,64 715,64 715,98"
            fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
            stroke="#94A3B8"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("fins")}
          />
          <polygon
            points="635,146 675,180 715,180 715,146"
            fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
            stroke="#94A3B8"
            strokeWidth="1.5"
            className="cursor-pointer transition"
            onClick={() => onSelectZone("fins")}
          />

          {/* Nozzle cone */}
          <polygon
            points="705,103 730,108 730,136 705,141"
            fill="#0F172A"
            stroke="#64748B"
            strokeWidth="1.5"
          />

          {/* Callout markers */}
          {[
            { id: "guidance", cx: 155, cy: 122, num: "1" },
            { id: "midbody", cx: 340, cy: 122, num: "2" },
            { id: "propulsion", cx: 575, cy: 122, num: "3" },
            { id: "fins", cx: 685, cy: 82, num: "4" },
          ].map((pin) => {
            const active = selectedZone === pin.id;
            return (
              <g
                key={pin.id}
                className="cursor-pointer"
                onClick={() => onSelectZone(pin.id)}
              >
                <circle
                  cx={pin.cx}
                  cy={pin.cy}
                  r="11"
                  fill={active ? "#E08E36" : "#0B1016"}
                  stroke="#F3AE5C"
                  strokeWidth="1.5"
                />
                <text
                  x={pin.cx}
                  y={pin.cy + 4}
                  textAnchor="middle"
                  fill={active ? "#0B1016" : "#F3AE5C"}
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {pin.num}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-2">
        {AKASH_EXTERIOR_ZONES.map((z) => {
          const active = selectedZone === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => onSelectZone(z.id)}
              className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs transition ${
                active
                  ? "border-accent-edge bg-accent font-semibold text-on-accent"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {z.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
