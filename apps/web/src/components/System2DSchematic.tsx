"use client";

import React, { useState } from "react";
import type { SamSystemRecord, SilhouetteType, VariantRecord } from "@/domain/types";
import type { ResolvedAirframe } from "@/domain/airframe-spec";
import { AirframeProfile } from "./AirframeProfile";

interface ProfileZone {
  id: string;
  label: string;
  summary: string;
  sourceRef: string;
}

function formatDimensionsHeader(variants: VariantRecord[]): string {
  const verifiedLengths = variants
    .map((v) => v.specs.length_mm)
    .filter((s) => s && s.value !== null);
  if (verifiedLengths.length === 0) {
    return "Reference Length: Not publicly verified";
  }
  const first = verifiedLengths[0]!;
  return `Reference Length: ${Number(first.value).toLocaleString("en-IN")} mm${
    verifiedLengths.length > 1 ? ` (${verifiedLengths.length} measured rounds)` : ""
  }`;
}

function resolveProfileMeta(system: SamSystemRecord, variants: VariantRecord[]): {
  silhouetteType: SilhouetteType;
  dimensionCallout: string;
  zones: ProfileZone[];
} {
  if (system.schematic_profile && system.schematic_profile.zones.length > 0) {
    return {
      silhouetteType: system.schematic_profile.silhouette_type,
      dimensionCallout: system.schematic_profile.dimension_callout,
      zones: system.schematic_profile.zones.map((z) => ({
        id: z.id,
        label: z.label,
        summary: z.summary,
        sourceRef: z.source_ref,
      })),
    };
  }

  return {
    silhouetteType: "two_stage_command",
    dimensionCallout: formatDimensionsHeader(variants),
    zones: [
      {
        id: "guidance",
        label: "1. Nosecone & Guidance Section",
        summary: "Guidance bay documented within canonical approved claim records.",
        sourceRef: system.system_id,
      },
      {
        id: "midbody",
        label: "2. Airframe & Warhead Section",
        summary: "Verified dimensional and structural envelope per isolated variant table.",
        sourceRef: system.system_id,
      },
      {
        id: "propulsion",
        label: "3. Propulsion Bay",
        summary: "Rocket propulsion architecture referenced in verified system sources.",
        sourceRef: system.system_id,
      },
      {
        id: "fins",
        label: "4. Tail Control & Stabiliser Assembly",
        summary: "Illustrative exterior fin configuration for non-operational display.",
        sourceRef: system.system_id,
      },
    ],
  };
}

export function getPinsForSilhouette(silhouetteType: SilhouetteType) {
  if (silhouetteType === "naval_short") {
    return [
      { id: "guidance", cx: 215, cy: 122, num: "1" },
      { id: "midbody", cx: 360, cy: 122, num: "2" },
      { id: "propulsion", cx: 545, cy: 122, num: "3" },
      { id: "fins", cx: 632, cy: 82, num: "4" },
    ];
  }
  if (silhouetteType === "vertical_launch_naval") {
    return [
      { id: "guidance", cx: 190, cy: 122, num: "1" },
      { id: "midbody", cx: 345, cy: 122, num: "2" },
      { id: "propulsion", cx: 530, cy: 122, num: "3" },
      { id: "fins", cx: 650, cy: 78, num: "4" },
    ];
  }
  if (silhouetteType === "manpads_tube") {
    return [
      { id: "guidance", cx: 155, cy: 112, num: "1" },
      { id: "midbody", cx: 375, cy: 112, num: "2" },
      { id: "propulsion", cx: 300, cy: 162, num: "3" },
      { id: "fins", cx: 660, cy: 112, num: "4" },
    ];
  }
  return [
    { id: "guidance", cx: 165, cy: 122, num: "1" },
    { id: "midbody", cx: 345, cy: 122, num: "2" },
    { id: "propulsion", cx: 560, cy: 122, num: "3" },
    { id: "fins", cx: 675, cy: 76, num: "4" },
  ];
}

export function System2DSchematic({
  system,
  variants,
  profile,
}: {
  system: SamSystemRecord;
  variants: VariantRecord[];
  /** Slice F11: the selected round, drawn to scale from its airframe spec instead of a class silhouette. */
  profile?: { airframe: ResolvedAirframe; name: string; lengthLabel: string; diameterLabel: string };
}) {
  const [selectedZone, setSelectedZone] = useState<string>("guidance");
  const meta = resolveProfileMeta(system, variants);
  const currentZone = meta.zones.find((z) => z.id === selectedZone) ?? meta.zones[0]!;

  return (
    <div data-theme="stage" className="atlas-grid-bg flex h-full w-full flex-col justify-between rounded-[4px] border border-line bg-canvas p-4 text-ink sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
          2D Exterior Technical Profile · {profile ? profile.name : meta.dimensionCallout}
        </span>
        <span className="font-mono text-[11px] text-ink-3">
          {profile ? "Drawn to scale from documented proportions" : "Illustrative Silhouette Only"} · Non-Operational · CC BY 4.0
        </span>
      </div>

      <div className="my-4 w-full overflow-x-auto">
        {profile ? (
          <AirframeProfile
            a={profile.airframe}
            name={profile.name}
            lengthLabel={profile.lengthLabel}
            diameterLabel={profile.diameterLabel}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
          />
        ) : (
        <svg
          viewBox="0 0 820 230"
          role="img"
          aria-label={`Illustrative 2D exterior profile of ${system.name} highlighting four non-sensitive structural zones`}
          className="mx-auto h-auto w-full max-w-[740px]"
        >
          <line x1="90" y1="36" x2="730" y2="36" stroke="#3B4C66" strokeWidth="1.5" />
          <line x1="90" y1="28" x2="90" y2="44" stroke="#F3AE5C" strokeWidth="1.5" />
          <line x1="730" y1="28" x2="730" y2="44" stroke="#F3AE5C" strokeWidth="1.5" />
          <text
            x="410"
            y="24"
            textAnchor="middle"
            fill="#F3AE5C"
            fontSize="12"
            fontFamily="monospace"
          >
            {meta.dimensionCallout}
          </text>

          {meta.silhouetteType === "naval_short" ? (
            <>
              <polygon
                points="155,122 250,94 250,150"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#F3AE5C"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />
              <rect
                x="250"
                y="94"
                width="225"
                height="56"
                fill={selectedZone === "midbody" ? "#334155" : "#172130"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <polygon
                points="280,94 375,54 445,54 465,94"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <polygon
                points="280,150 375,190 445,190 465,150"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <rect
                x="475"
                y="96"
                width="175"
                height="52"
                fill={selectedZone === "propulsion" ? "#334155" : "#121923"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("propulsion")}
              />
              <polygon
                points="580,96 620,66 655,66 655,96"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
              <polygon
                points="580,148 620,178 655,178 655,148"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
            </>
          ) : meta.silhouetteType === "vertical_launch_naval" ? (
            <>
              <rect
                x="445"
                y="78"
                width="265"
                height="88"
                rx="4"
                fill="none"
                stroke="#3B4C66"
                strokeDasharray="6 4"
                strokeWidth="1.5"
              />
              <polygon
                points="120,122 225,99 225,145"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#F3AE5C"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />
              <rect
                x="225"
                y="99"
                width="245"
                height="46"
                fill={selectedZone === "midbody" ? "#334155" : "#172130"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <polygon
                points="320,99 360,72 425,72 440,99"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <polygon
                points="320,145 360,172 425,172 440,145"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <rect
                x="470"
                y="99"
                width="220"
                height="46"
                fill={selectedZone === "propulsion" ? "#334155" : "#121923"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("propulsion")}
              />
              <polygon
                points="605,99 640,64 688,64 688,99"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
              <polygon
                points="605,145 640,180 688,180 688,145"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
            </>
          ) : meta.silhouetteType === "manpads_tube" ? (
            <>
              {/* Shoulder-fired MANPADS front optical cap & flared seeker bezel */}
              <rect
                x="110"
                y="84"
                width="90"
                height="56"
                rx="6"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#F3AE5C"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />
              {/* Sealed portable tube cylinder */}
              <rect
                x="200"
                y="94"
                width="425"
                height="36"
                fill={selectedZone === "midbody" ? "#334155" : "#172130"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              {/* Gripstock & ARHMD optical sighting module */}
              <polygon
                points="245,130 355,130 342,188 265,188"
                fill={selectedZone === "propulsion" ? "#E08E36" : "#121923"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("propulsion")}
              />
              {/* Rear venturi protective ring */}
              <rect
                x="625"
                y="88"
                width="68"
                height="48"
                rx="4"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
            </>
          ) : (
            <>
              {/* Nose / guidance section */}
              <polygon
                points="90,122 185,100 185,144"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#F3AE5C"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />
              {/* Canard / forward control surfaces */}
              <polygon
                points="155,103 185,84 205,100"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.2"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />
              <polygon
                points="155,141 185,160 205,144"
                fill={selectedZone === "guidance" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.2"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("guidance")}
              />

              {/* Second-stage sustainer fuselage */}
              <rect
                x="185"
                y="100"
                width="265"
                height="44"
                fill={selectedZone === "midbody" ? "#334155" : "#172130"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              {/* Main fixed wings */}
              <polygon
                points="300,100 365,62 415,62 435,100"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />
              <polygon
                points="300,144 365,182 415,182 435,144"
                fill={selectedZone === "midbody" ? "#E08E36" : "#1E293B"}
                stroke="#64748B"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("midbody")}
              />

              {/* Larger-diameter first-stage solid booster */}
              <rect
                x="450"
                y="92"
                width="255"
                height="60"
                fill={selectedZone === "propulsion" ? "#334155" : "#121923"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("propulsion")}
              />
              {/* Booster stabiliser fins */}
              <polygon
                points="610,92 665,54 715,54 715,92"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
              <polygon
                points="610,152 665,190 715,190 715,152"
                fill={selectedZone === "fins" ? "#E08E36" : "#1E293B"}
                stroke="#94A3B8"
                strokeWidth="1.5"
                className="cursor-pointer transition"
                onClick={() => setSelectedZone("fins")}
              />
              <polygon
                points="705,100 730,106 730,138 705,144"
                fill="#0F172A"
                stroke="#64748B"
                strokeWidth="1.5"
              />
            </>
          )}

          {getPinsForSilhouette(meta.silhouetteType).map((pin) => {
            const active = selectedZone === pin.id;
            return (
              <g
                key={pin.id}
                className="cursor-pointer"
                onClick={() => setSelectedZone(pin.id)}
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
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {meta.zones.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setSelectedZone(z.id)}
            className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
              selectedZone === z.id
                ? "border-accent-edge bg-accent-tint font-semibold text-accent-ink"
                : "border-line bg-surface text-ink-2 hover:border-line-strong"
            }`}
          >
            {z.label}
          </button>
        ))}
      </div>

      <div className="rounded-[4px] border border-line bg-surface p-3.5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-ink">
            {currentZone.label}
          </span>
          <span className="font-mono text-[11px] text-ink-3">Ref: {currentZone.sourceRef}</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{currentZone.summary}</p>
      </div>
    </div>
  );
}
