"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Cpu, Broadcast, ShieldWarning, RocketLaunch, Network } from "@phosphor-icons/react";
import type { SamSystemRecord, GlossaryTermRecord } from "@/domain/types";

type ConceptStepId = "detect" | "track_c2" | "launch" | "terminal";

const CONCEPT_STAGES: Array<{
  id: ConceptStepId;
  step: string;
  title: string;
  summary: string;
  archNote: string;
}> = [
  {
    id: "detect",
    step: "Phase 01 · Surveillance",
    title: "Long-Range Air Picture & Identification",
    summary:
      "Surveillance radars feed tracks into automated reporting hubs (such as IAF IACCS or Army Akashteer), which operate as command networks rather than missile frames.",
    archNote: "Sensor / C2 Layer — distinct from interceptors.",
  },
  {
    id: "track_c2",
    step: "Phase 02 · Fire Control",
    title: "Engagement Radar & Weapon Assignment",
    summary:
      "Multi-function phased-array directors (Rajendra, MF-STAR, AN/MPQ, Arabel, Fan Song) assign an effector battery and generate mid-course or command guidance cues.",
    archNote: "Zero weapon ranges or radar blind-zones plotted here.",
  },
  {
    id: "launch",
    step: "Phase 03 · Launch Posture",
    title: "Vertical VLS, Canister Rail, TELAR, or Portable Tube",
    summary:
      "Effectors leave inclined rail launchers (S-75, S-125, Akash Mk-1), hot/cold vertical canisters (Barak-8, VL-SRSAM, S-400, Aster 30, HQ-9), or portable gripstocks (Igla, VSHORADS).",
    archNote: "Cold VLS ejects via gas before main motor ignition; hot VLS vents exhaust downward.",
  },
  {
    id: "terminal",
    step: "Phase 04 · Terminal Seeker",
    title: "Command, SARH, Active RF, or Passive IR Homing",
    summary:
      "Legacy interceptors ride radar/radio commands (S-75, Sea Cat, Akash Mk-1) or reflected illumination (SARH: Pechora/2K12), while modern families switch to onboard Active RF (Akash-NG, Barak-8) or passive IR seekers (Strela-10, VSHORADS).",
    archNote: "Educational schematic only; excludes seeker ECCM algorithms.",
  },
];

const GUIDANCE_TAXONOMY = [
  {
    family: "Radio-Command / CLOS",
    howItWorks: "Ground radar tracks both target and interceptor beacon, transmitting steering corrections via datalink or optical/radio line-of-sight.",
    examples: ["s75-dvina", "sea-cat", "akash"],
    exampleLabels: "S-75 Dvina, Sea Cat GWS-22, Akash Mk-1, 9K33 Osa-AK",
    c2Role: "Dependent on battery fire-control channel capacity (e.g. RSN-75, Rajendra).",
  },
  {
    family: "Semi-Active Radar Homing (SARH)",
    howItWorks: "Ground engagement radar illuminates the target; passive nose receiver homes on reflected RF energy.",
    examples: ["s125-pechora", "2k12-kub-kvadrat"],
    exampleLabels: "2K12 Kub / Kvadrat, S-125 / Volna family illumination links",
    c2Role: "Requires sustained target illumination until terminal intercept.",
  },
  {
    family: "Active RF Terminal / Command-Inertial",
    howItWorks: "Mid-course inertial/datalink updates followed by autonomous onboard Ku/Ka/X-band radar seeker activation near target.",
    examples: ["barak-8", "vl-srsam", "qrsam", "sampt-aster-30"],
    exampleLabels: "Akash-1S/Prime/NG, Barak-8 (LR/MR-SAM), QRSAM, VL-SRSAM, Aster 30",
    c2Role: "Enables multi-target fire-and-forget terminal channels via MF-STAR / MFR.",
  },
  {
    family: "Passive Infrared / Imaging IR (IIR)",
    howItWorks: "Passive cryogenic or uncooled electro-optical/IR seeker locks on thermal contrast without emitting RF signals.",
    examples: ["vshorads", "strela-igla-manpads", "9k35-strela-10", "samar"],
    exampleLabels: "Strela/Igla MANPADS, 9K35 Strela-10, DRDO VSHORADS, SAMAR",
    c2Role: "Passive signature avoidance suited for short-range low-altitude layers.",
  },
];

const LAUNCH_MODES = [
  {
    mode: "Cold Vertical Launch (VLS / TEL)",
    mechanism: "Gas generator / catapult ejects interceptor clear of canister before main rocket ignition above hull or vehicle.",
    systems: "S-400 Triumf, Barak-1 (VLS refits), VL-Shtil, HQ-9 Comparator",
  },
  {
    mode: "Hot Vertical Launch (VLS / Canister)",
    mechanism: "Booster ignites inside vertical cell/canister with efflux directed via flame plenum / gas management duct.",
    systems: "Barak-8 (LR-SAM & MR-SAM), VL-SRSAM, SAMP/T Aster 30 Comparator",
  },
  {
    mode: "Canisterized / Inclined Slant Mobile TEL",
    mechanism: "Sealed transport-launch canisters or stabilised rails on tracked/wheeled chassis elevate cleanly before ignition.",
    systems: "Akash-NG, QRSAM, SPYDER, 2K12E Kvadrat, MIM-104 Patriot Comparator",
  },
  {
    mode: "Integrated TELAR / Hybrid Turret",
    mechanism: "Combines surveillance/tracking radar and 4-8 launch containers/guns on one self-propelled chassis.",
    systems: "9K33 Osa-AK / Osa-AK-M (6-canister 6x6 TELAR), 2K22 Tunguska (SAM + 30mm guns), 9K35 Strela-10",
  },
  {
    mode: "Man-Portable Gripstock Tube (MANPADS)",
    mechanism: "Single-operator launch tube with battery coolant unit (BCU) and optional night-vision thermal mount (e.g. ARHMD).",
    systems: "Strela / Igla Family (Igla-1M / Igla / Igla-S), DRDO 4th-Gen VSHORADS",
  },
];

const ADJACENT_OUT_OF_SCOPE = [
  {
    category: "Exoatmospheric ABM / Ballistic Missile Defence",
    examples: "Prithvi Air Defence (PAD), AAD, AD-1 / AD-2",
    reason: "Excluded from tactical/theatre SAM Atlas baseline; governed by separate ballistic interceptor taxonomy (Section 3.1).",
  },
  {
    category: "Counter-UAS Soft-Kill & RF Jammers",
    examples: "Integrated Anti-Drone Soft-Kill Systems, EW Spoofers",
    reason: "Soft-kill/electronic disruption assets lack guided surface-to-air missile airframes; only kinetic SAM layers inside C-UAS grids enter the catalogue.",
  },
  {
    category: "Directed Energy Weapons (DEW)",
    examples: "30 kW / High-Power Laser Systems (contextual in Aug 2025 IADWS trial PRID=2160257)",
    reason: "Non-missile photon effectors; noted solely where cited in unified tri-layer C2 trial releases.",
  },
  {
    category: "Air-to-Air Interceptors (Unmodified)",
    examples: "Astra Mk-1/Mk-2, R-73 / R-27 Airborne Configuration",
    reason: "Out of scope unless formally converted to ground launch (as verified for IAF 7 BRD SAMAR).",
  },
  {
    category: "Gun-Only AAA & Maritime CIWS",
    examples: "40mm L/70, ZU-23-2, AK-630 CIWS",
    reason: "Purely ballistic artillery falls outside guided SAM scope (hybrid missile-gun units like 2K22 Tunguska remain included via SAM channels).",
  },
  {
    category: "Command & Control Software Networks",
    examples: "IAF IACCS, Indian Army Akashteer, IADWS Architecture",
    reason: "Digital sensor-to-shooter fabrics; documented here and in Glossary so they are never double-counted as single missiles.",
  },
];

export function TechnologyExplainerClient({
  systems,
  c2Terms,
}: {
  systems: SamSystemRecord[];
  c2Terms: GlossaryTermRecord[];
}) {
  const [activePhase, setActivePhase] = useState<ConceptStepId>("detect");
  const currentPhase = CONCEPT_STAGES.find((p) => p.id === activePhase) ?? CONCEPT_STAGES[0]!;
  const slugSet = new Set(systems.map((s) => s.slug));

  return (
    <div className="space-y-10">
      {/* Persistent Section 12.4 Non-Operational Disclaimer */}
      <div
        role="region"
        aria-label="Section 12.4 conceptual technology disclaimer"
        className="flex items-start gap-3 rounded-[4px] border border-amber-500/40 bg-[#23190F] p-4 text-xs text-amber-100"
      >
        <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-mono uppercase tracking-wider text-[#F3AE5C]">
            Educational schematic only. Not a physical, aerodynamic, guidance, targeting or operational simulation.
          </strong>{" "}
          This visual explainer abstracts sensor, command, launcher, and guidance taxonomy purely for
          civilian educational comparison — omitting radar waveform frequencies, seeker kinematics,
          jamming algorithms, and deployment geometry.
        </p>
      </div>

      {/* Interactive Conceptual Loop Schematic */}
      <section aria-labelledby="tech-schematic-heading" className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
              Non-Operational Architectural Flow
            </p>
            <h2 id="tech-schematic-heading" className="mt-1 font-display text-xl font-bold text-[#F1F5F9]">
              Interactive Four-Layer SAM Chain (Sensor → C2 → Launcher → Interceptor)
            </h2>
          </div>
          <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5]">
            No Live Coordinates · Abstract Educational Diagram
          </span>
        </div>

        <div role="tablist" aria-label="Conceptual air defence chain phases" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {CONCEPT_STAGES.map((stage) => {
            const active = stage.id === activePhase;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActivePhase(stage.id)}
                className={`min-h-[44px] rounded-[4px] border px-3 py-2.5 text-left ${
                  active
                    ? "border-[#E08E36] bg-[#E08E36] text-[#0B1016]"
                    : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66] hover:text-[#F1F5F9]"
                }`}
              >
                <p className={`font-mono text-[10px] font-semibold uppercase ${active ? "text-[#0B1016]" : "text-[#F3AE5C]"}`}>
                  {stage.step}
                </p>
                <p className="mt-0.5 font-display text-xs font-semibold sm:text-sm">
                  {stage.title}
                </p>
              </button>
            );
          })}
        </div>

        {/* Clean Accessible Inline Vector Schematic */}
        <div className="grid grid-cols-1 items-center gap-6 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <svg
              viewBox="0 0 680 210"
              role="img"
              aria-label={`Conceptual SAM engagement diagram highlighting ${currentPhase.title}`}
              className="w-full h-auto"
            >
              <rect x="0" y="0" width="680" height="210" fill="#0B1016" rx="4" />
              <g stroke="#1E293B" strokeWidth="1" opacity="0.5">
                <line x1="0" y1="52" x2="680" y2="52" />
                <line x1="0" y1="105" x2="680" y2="105" />
                <line x1="0" y1="158" x2="680" y2="158" />
              </g>

              {/* Dashed Conceptual Links */}
              <path d="M 135 125 L 245 125 L 365 125" stroke="#475569" strokeWidth="2" strokeDasharray="5 5" fill="none" />
              <path d="M 415 110 Q 515 45 595 55" stroke={activePhase === "terminal" ? "#E08E36" : "#475569"} strokeWidth="2" strokeDasharray="6 4" fill="none" />
              <path d="M 105 100 Q 320 20 595 55" stroke={activePhase === "detect" ? "#F3AE5C" : "#334155"} strokeWidth="1.5" strokeDasharray="3 4" fill="none" />

              {/* Node 1: Surveillance Radar */}
              <g
                transform="translate(45,95)"
                className="cursor-pointer"
                onClick={() => setActivePhase("detect")}
              >
                <rect
                  width="95"
                  height="64"
                  rx="4"
                  fill={activePhase === "detect" ? "#23190F" : "#121923"}
                  stroke={activePhase === "detect" ? "#E08E36" : "#3B4C66"}
                  strokeWidth={activePhase === "detect" ? "2" : "1.2"}
                />
                <text x="47" y="28" textAnchor="middle" fill="#F3AE5C" fontSize="10" fontFamily="monospace">SENSOR</text>
                <text x="47" y="46" textAnchor="middle" fill="#F1F5F9" fontSize="11" fontWeight="600">Radar Hub</text>
              </g>

              {/* Node 2: C2 Network */}
              <g
                transform="translate(200,95)"
                className="cursor-pointer"
                onClick={() => setActivePhase("track_c2")}
              >
                <rect
                  width="115"
                  height="64"
                  rx="4"
                  fill={activePhase === "track_c2" ? "#23190F" : "#121923"}
                  stroke={activePhase === "track_c2" ? "#E08E36" : "#3B4C66"}
                  strokeWidth={activePhase === "track_c2" ? "2" : "1.2"}
                />
                <text x="57" y="28" textAnchor="middle" fill="#F3AE5C" fontSize="10" fontFamily="monospace">C2 NETWORK</text>
                <text x="57" y="46" textAnchor="middle" fill="#F1F5F9" fontSize="11" fontWeight="600">Akashteer/IACCS</text>
              </g>

              {/* Node 3: Launcher */}
              <g
                transform="translate(365,95)"
                className="cursor-pointer"
                onClick={() => setActivePhase("launch")}
              >
                <rect
                  width="105"
                  height="64"
                  rx="4"
                  fill={activePhase === "launch" ? "#23190F" : "#121923"}
                  stroke={activePhase === "launch" ? "#E08E36" : "#3B4C66"}
                  strokeWidth={activePhase === "launch" ? "2" : "1.2"}
                />
                <text x="52" y="28" textAnchor="middle" fill="#F3AE5C" fontSize="10" fontFamily="monospace">LAUNCHER</text>
                <text x="52" y="46" textAnchor="middle" fill="#F1F5F9" fontSize="11" fontWeight="600">VLS / Rail / Tube</text>
              </g>

              {/* Node 4: Abstract Target Box */}
              <g
                transform="translate(550,28)"
                className="cursor-pointer"
                onClick={() => setActivePhase("terminal")}
              >
                <rect
                  width="102"
                  height="56"
                  rx="4"
                  fill={activePhase === "terminal" ? "#23190F" : "#121923"}
                  stroke={activePhase === "terminal" ? "#E08E36" : "#3B4C66"}
                  strokeWidth={activePhase === "terminal" ? "2" : "1.2"}
                />
                <text x="51" y="24" textAnchor="middle" fill="#F3AE5C" fontSize="10" fontFamily="monospace">INTERCEPT</text>
                <text x="51" y="42" textAnchor="middle" fill="#F1F5F9" fontSize="11" fontWeight="600">Seeker Mode</text>
              </g>

              <text x="16" y="192" fill="#8FA1B3" fontSize="10" fontFamily="monospace">
                Conceptual educational flow · Active phase: {currentPhase.step} · Zero aerodynamic simulation
              </text>
            </svg>
          </div>

          <div className="space-y-3 lg:col-span-5">
            <span className="inline-block rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-mono text-[11px] text-[#F3AE5C]">
              {currentPhase.step}
            </span>
            <h3 className="font-display text-lg font-bold text-[#F1F5F9]">{currentPhase.title}</h3>
            <p className="text-xs leading-relaxed text-[#B0BEC5]">{currentPhase.summary}</p>
            <p className="rounded-[4px] border border-[#263244] bg-[#121923] p-2.5 font-mono text-[11px] text-[#8FA1B3]">
              Boundary: {currentPhase.archNote}
            </p>
          </div>
        </div>
      </section>

      {/* Guidance Families Grid */}
      <section aria-labelledby="guidance-heading" className="space-y-4">
        <h2 id="guidance-heading" className="flex items-center gap-2 font-display text-2xl font-bold text-[#F1F5F9]">
          <Cpu size={20} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
          <span>Interceptor Guidance Taxonomy</span>
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {GUIDANCE_TAXONOMY.map((g) => (
            <article key={g.family} className="space-y-2.5 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
              <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">{g.family}</h3>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">{g.howItWorks}</p>
              <p className="font-mono text-[11px] text-[#F3AE5C]">Exemplars: {g.exampleLabels}</p>
              <p className="text-[11px] text-[#8FA1B3]">Sensor Coupling: {g.c2Role}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {g.examples
                  .filter((slug) => slugSet.has(slug))
                  .map((slug) => {
                    const sys = systems.find((s) => s.slug === slug);
                    return (
                      <Link
                        key={slug}
                        href={`/systems/${slug}`}
                        className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-1 font-mono text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C]"
                      >
                        {sys?.name.split(" (")[0] ?? slug}
                      </Link>
                    );
                  })}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Explicit C2 vs Single Missile Clarification (Akashteer & IADWS & IACCS) */}
      <section aria-labelledby="c2-distinction-heading" className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="c2-distinction-heading" className="flex items-center gap-2 font-display text-2xl font-bold text-[#F1F5F9]">
            <Network size={20} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
            <span>C2 Networks &amp; Multi-Layer Architectures vs Individual Missiles</span>
          </h2>
          <span className="font-mono text-xs text-[#8FA1B3]">Entity Disambiguation Rule</span>
        </div>
        <p className="max-w-3xl text-xs leading-relaxed text-[#B0BEC5]">
          Modern Indian air-defence releases cite control fabrics like{" "}
          <strong className="text-[#F1F5F9]">IACCS</strong>,{" "}
          <strong className="text-[#F1F5F9]">Akashteer</strong>, and the August 2025{" "}
          <strong className="text-[#F1F5F9]">IADWS</strong> multi-layer trial alongside interceptors.
          Bharat Air Defence Atlas models C2 networks and integration architectures separately so they
          are never falsely counted as standalone surface-to-air missiles.
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {c2Terms.map((term) => (
            <article key={term.term_id} className="space-y-2 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4">
              <p className="font-mono text-[11px] text-[#F3AE5C]">
                {term.acronym ?? term.term_id} · Non-Missile Architecture
              </p>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                {term.canonical_term}
              </h3>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">{term.definition}</p>
              {term.context_note && (
                <p className="text-[11px] text-[#8FA1B3]">{term.context_note}</p>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Launch Mechanisms */}
      <section aria-labelledby="launch-heading" className="space-y-4">
        <h2 id="launch-heading" className="flex items-center gap-2 font-display text-2xl font-bold text-[#F1F5F9]">
          <RocketLaunch size={20} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
          <span>Launcher &amp; Storage Configurations</span>
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {LAUNCH_MODES.map((m) => (
            <article key={m.mode} className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-4">
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">{m.mode}</h3>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">{m.mechanism}</p>
              <p className="font-mono text-[11px] text-[#F3AE5C]">{m.systems}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3.1 Out-of-Scope & Adjacent Categories Table */}
      <section aria-labelledby="scope-heading" className="space-y-4">
        <div>
          <h2 id="scope-heading" className="flex items-center gap-2 font-display text-2xl font-bold text-[#F1F5F9]">
            <Broadcast size={20} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
            <span>Section 3.1 Adjacent &amp; Excluded Air-Defence Categories</span>
          </h2>
          <p className="mt-1 text-xs text-[#B0BEC5]">
            Clear taxonomic scope prevents conflating SAM interceptors with ballistic BMD shields,
            RF drone jammers, artillery guns, or C2 software fabrics.
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Adjacent and excluded air defence categories table"
          className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#121923] focus:outline-none focus:ring-2 focus:ring-[#E08E36]"
        >
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#263244] bg-[#0B1016] font-mono uppercase tracking-wider text-[#8FA1B3]">
              <tr>
                <th className="px-4 py-3">Adjacent Category</th>
                <th className="px-4 py-3">Representative Examples</th>
                <th className="px-4 py-3">Atlas Boundary Policy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263244]">
              {ADJACENT_OUT_OF_SCOPE.map((row) => (
                <tr key={row.category}>
                  <td className="px-4 py-3 font-semibold text-[#F1F5F9]">{row.category}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#F3AE5C]">{row.examples}</td>
                  <td className="px-4 py-3 leading-relaxed text-[#B0BEC5]">{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
