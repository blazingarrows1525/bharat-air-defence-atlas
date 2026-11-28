"use client";

import React, { useState } from "react";
import type { SamSystemRecord, VariantRecord } from "@/domain/types";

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

function getSystemProfileMeta(system: SamSystemRecord, variants: VariantRecord[]): {
  silhouetteType: "two_stage_command" | "naval_short" | "naval_twinstage" | "vertical_launch_naval";
  dimensionCallout: string;
  zones: ProfileZone[];
  guidanceLabel: string;
  propulsionLabel: string;
} {
  if (system.system_id === "sys_s75_dvina") {
    return {
      silhouetteType: "two_stage_command",
      dimensionCallout: "V-750 Family Band: 10,600 to 11,200 mm (AusAirPower)",
      guidanceLabel: "Nosecone & Radio-Command Guidance",
      propulsionLabel: "Hypergolic Liquid Sustainer + Solid Booster Stage",
      zones: [
        {
          id: "guidance",
          label: "1. Nosecone & Radio Proximity Bay",
          summary:
            "Radio-command guided airframe directed via RSN-75 Fan Song (and Fan Song E from 1971) with proximity-fuzed 195 kg HE fragmentation warhead.",
          sourceRef: "src_iafhist_ads_1965_71 · src_ausair_rus_sam_configs",
        },
        {
          id: "midbody",
          label: "2. Swept Cruciform Wing & Tank Section",
          summary:
            "Hypergolic liquid fuel/oxidiser sustainer airframe (V-750 length band 10.6 to 11.2 m). Mass in IAF service: Not publicly verified.",
          sourceRef: "src_ausair_rus_sam_configs",
        },
        {
          id: "propulsion",
          label: "3. Detachable Solid Booster Stage",
          summary:
            "Kartukov-series tandem solid rocket booster accelerates the V-750 off single-rail SM-90 launchers across 7 to 40 km design range.",
          sourceRef: "src_iafhist_ads_1965_71 · src_ausair_rus_sam_configs",
        },
        {
          id: "fins",
          label: "4. Booster Stabiliser Assembly",
          summary:
            "Large cruciform rear stabilisers on the first-stage booster stage illustrated in standard two-stage configuration.",
          sourceRef: "src_ausair_rus_sam_configs",
        },
      ],
    };
  }

  if (system.system_id === "sys_s125_pechora") {
    return {
      silhouetteType: "two_stage_command",
      dimensionCallout: "5V27 Reference Length: 6,090 mm (5V24: 5,890 mm · AusAirPower)",
      guidanceLabel: "Canard & Command-Link Receiver Bay",
      propulsionLabel: "Solid Sustainer + Tandem PRD-36 Solid Booster",
      zones: [
        {
          id: "guidance",
          label: "1. Proximity Fuse & Cruciform Canards",
          summary:
            "Controlled via four forward cruciform canards steered by SNR-125 Low Blow command uplink (upgraded to digital tracking in ADTL modernisation).",
          sourceRef: "src_ausair_s125_neva · src_toi_pechora_2026",
        },
        {
          id: "midbody",
          label: "2. Warhead & Solid Sustainer Body",
          summary:
            "Compact solid-propellant sustainer airframe carrying 60 kg (5V24) or 70 kg (5V27) HE fragmentation warhead; Indian Ordnance Factories indigenised propellant replacement.",
          sourceRef: "src_ausair_rus_sam_configs · src_pib_1513066",
        },
        {
          id: "propulsion",
          label: "3. Detachable Solid Booster Stage",
          summary:
            "Larger-diameter tandem solid booster launched from 5P71 dual-rail or 5P73 quad-rail mounts covering 4 to 25 km (5V27 baseline).",
          sourceRef: "src_ausair_s125_neva · src_ausair_rus_sam_configs",
        },
        {
          id: "fins",
          label: "4. Booster Folding Stabilisers",
          summary:
            "Four broad aft booster stabiliser fins shown illustratively for launch acceleration before sustainer ignition.",
          sourceRef: "src_ausair_s125_neva",
        },
      ],
    };
  }

  if (system.system_id === "sys_sea_cat") {
    return {
      silhouetteType: "naval_short",
      dimensionCallout: "Metric Reference Length: 1,490 mm · Mass 68 kg (NavWeaps)",
      guidanceLabel: "Visual/Radar Director Flare-Tracked Tail",
      propulsionLabel: "Dual-Thrust Solid Fuel Motor",
      zones: [
        {
          id: "guidance",
          label: "1. Ogive Nose & Dual-Fuzed Warhead",
          summary:
            "Compact naval point-defence airframe fitted with proximity and impact fuzing (exact explosive charge mass not publicly verified in cited sources).",
          sourceRef: "src_navweaps_seacat",
        },
        {
          id: "midbody",
          label: "2. Cruciform Swept Wings (GWS-22)",
          summary:
            "Single-stage airframe measuring 1,490 mm (149 cm) length and 68 kg total mass; erroneous imperial conversion string flagged in CNF-SEACAT-01.",
          sourceRef: "src_navweaps_seacat · CNF-SEACAT-01",
        },
        {
          id: "propulsion",
          label: "3. Dual-Thrust Solid Propulsion",
          summary:
            "Boost-sustain solid rocket motor launched from hand-reloaded quad trainable mounts to Mach 0.9 out to 5,000 m (5 km) maximum range.",
          sourceRef: "src_navweaps_seacat",
        },
        {
          id: "fins",
          label: "4. Rear Stabilisers & MRS-3 Guidance Link",
          summary:
            "Guided from port and starboard MRS-3/GWS-22 directors aboard Indian Navy Nilgiri-class frigates (1972 to 2013).",
          sourceRef: "src_ra_nilgiri_2019 · src_pib_2196229",
        },
      ],
    };
  }

  if (system.system_id === "sys_vlsrsam") {
    return {
      silhouetteType: "vertical_launch_naval",
      dimensionCallout: "Reference Length & Weight: Not publicly verified (Tier 1 PIB)",
      guidanceLabel: "Indigenous Active RF Seeker & Proximity Fuse",
      propulsionLabel: "Vertical-Launch Solid Rocket Motor + Pitch-Over Control",
      zones: [
        {
          id: "guidance",
          label: "1. Nosecone & Indigenous RF Seeker Bay",
          summary:
            "Houses an indigenously developed active Radio Frequency (RF) seeker and updated proximity fuse validated against low-altitude sea-skimming targets (2024 to 2025 PIB).",
          sourceRef: "src_pib_2054307 · src_pib_2115509",
        },
        {
          id: "midbody",
          label: "2. High-Agility Interceptor Airframe",
          summary:
            "Built for high turn-rate manoeuvrability during close-range Near-Boundary-Low Altitude shipborne defence; numerical dimensions omitted from primary PIB releases.",
          sourceRef: "src_pib_2115509",
        },
        {
          id: "propulsion",
          label: "3. Shipborne / Static Vertical Canister Interface",
          summary:
            "Vertically launched from static land test rigs and Indian Naval Ship VLS modules across ITR Chandipur flight-trial campaigns (2021 to 2025).",
          sourceRef: "src_pib_1700039 · src_pib_1836721",
        },
        {
          id: "fins",
          label: "4. Aft Thrust-Vector / Tail Stabiliser Bay",
          summary:
            "Controls rapid post-launch pitch-over toward incoming close-range aerial and sea-skimming threats following vertical egress.",
          sourceRef: "src_pib_2115509 · src_yt_mod_qLJ9uD3umWk",
        },
      ],
    };
  }

  return {
    silhouetteType: "naval_twinstage",
    dimensionCallout: formatDimensionsHeader(variants),
    guidanceLabel: "4R90 Yatagan Command Receiver & Proximity Nose",
    propulsionLabel: "Solid Sustainer + Navalised Booster Stage (ZIF-101/102)",
    zones: [
      {
        id: "guidance",
        label: "1. Proximity Nose & Canard Actuators",
        summary:
          "Navalised V-600/V-601 interceptor directed by 4R90 Yatagan (Peel Group) RF command radar (supplemented by 9Sh33 optronic director on Volna-P).",
        sourceRef: "src_ws_m1_volna",
      },
      {
        id: "midbody",
        label: "2. Navalised Sustainer Airframe",
        summary:
          "Derived from S-125 architecture for twin-rail ZIF-101 (16 reloads) / ZIF-102 (32 reloads) below-deck shipboard magazines aboard Project 61ME Rajput destroyers.",
        sourceRef: "src_ws_m1_volna · src_pib_1720758",
      },
      {
        id: "propulsion",
        label: "3. Boost-Sustainer Stage Interface",
        summary:
          "V-600 engages across 4 to 15 km (0.1 to 10 km altitude); upgraded V-601 extends range beyond 20 km against lower-altitude targets.",
        sourceRef: "src_ws_m1_volna",
      },
      {
        id: "fins",
        label: "4. Aft Booster Assembly & Stabilisers",
        summary:
          "Stabilised twin-rail naval launch configuration; aft launcher removed on final two Rajput-class ships in favour of BrahMos VLS and Barak-1.",
        sourceRef: "src_ws_rajput_class · CNF-VOLNA-01",
      },
    ],
  };
}

export type SilhouetteType = "two_stage_command" | "naval_short" | "naval_twinstage" | "vertical_launch_naval";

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
}: {
  system: SamSystemRecord;
  variants: VariantRecord[];
}) {
  const [selectedZone, setSelectedZone] = useState<string>("guidance");
  const meta = getSystemProfileMeta(system, variants);
  const currentZone = meta.zones.find((z) => z.id === selectedZone) ?? meta.zones[0]!;

  return (
    <div className="atlas-grid-bg flex h-full w-full flex-col justify-between rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
          2D Exterior Technical Profile · {meta.dimensionCallout}
        </span>
        <span className="font-mono text-[11px] text-[#8FA1B3]">
          Illustrative Silhouette Only · Non-Operational · CC BY 4.0
        </span>
      </div>

      <div className="my-4 w-full overflow-x-auto">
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
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {meta.zones.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setSelectedZone(z.id)}
            className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
              selectedZone === z.id
                ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
            }`}
          >
            {z.label}
          </button>
        ))}
      </div>

      <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-3.5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-[#F1F5F9]">
            {currentZone.label}
          </span>
          <span className="font-mono text-[11px] text-[#8FA1B3]">Ref: {currentZone.sourceRef}</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#B0BEC5]">{currentZone.summary}</p>
      </div>
    </div>
  );
}
