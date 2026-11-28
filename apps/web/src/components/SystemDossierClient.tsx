"use client";

import React, { useState } from "react";
import { DownloadSimple, GitBranch, Info, WarningCircle } from "@phosphor-icons/react";
import { formatSpecValue, KNOWN_CONFLICTS } from "@/domain/invariants";
import type {
  AtomicClaimRecord,
  ConflictDetail,
  EvidenceStatus,
  SamSystemRecord,
} from "@/domain/types";
import type { SystemDetailPayload } from "@/infrastructure/sqlite/atlas-repository";
import { AkashViewerShell } from "./AkashViewerShell";
import { CitationDrawer } from "./CitationDrawer";
import { CorrectionForm } from "./CorrectionFormModal";
import { EvidenceBadge } from "./EvidenceBadge";
import { System2DSchematic } from "./System2DSchematic";

interface KnownUnknownProfile {
  knownBullets: string[];
  unknownBullets: string[];
}

function getKnownUnknownProfile(dossier: SystemDetailPayload): KnownUnknownProfile {
  const id = dossier.system.system_id;
  if (id === "sys_akash") {
    return {
      knownBullets: [
        "1983 IGMDP initiation & INR 604 crore development cost (Lok Sabha relid=124003).",
        "Baseline Mk-1 dimensions: 5,870 mm length, 710 kg weight, 4.5-25 km range, 100 m-20 km altitude.",
        "2008 & 2010 IAF squadron orders (2 + 6 sqns); 2015 Army & IAF formal induction dates.",
        "May 2019 Akash-1S, Jul 2025 Akash Prime (>4,500 m), & Dec 2025 Akash-NG UET milestones.",
      ],
      unknownBullets: [
        "Exact numerical range, speed, warhead kg, and length of Akash-NG / Akash Prime / Mk-1S remain undisclosed in GoI PIB releases.",
        "Armenia export contract value remains disputed in secondary reporting (CNF-AKASH-03).",
        "Live squadron site coordinates and radar ECCM parameters are deliberately excluded.",
      ],
    };
  }
  if (id === "sys_s75_dvina") {
    return {
      knownBullets: [
        "Post-1962 USSR procurement agreement (17 firing, 4 tech, 1 trg bn); 144 SA-2 missiles delivered by Oct 1965 and 1968-1972 follow-on expansion.",
        "Design engagement range 7 to 40 km with radio-command V-750 interceptor, RSN-75 Fan Song (and Fan Song E from 1971), and SM-90 launcher.",
        "1965-10-10 salvo damaged PAF RB-57F; 1971-12-05 Halwara and Agra firings missed B-57 bombers; 24 & 31 Wings disbanded in 1992.",
      ],
      unknownBullets: [
        "Exact launch weight in kg in IAF configuration and total lifetime missile expenditure across 1965-1992+ remain Not publicly verified.",
        "1965-09-08 Delhi firing C-130 shootdown claim rejected against self-destruct debris analysis (CNF-S75-01).",
        "Exact final decommission date of the last post-1992 active SA-2 unit lacks an official Tier 1 circular.",
      ],
    };
  }
  if (id === "sys_s125_pechora") {
    return {
      knownBullets: [
        "Inducted in the 1970s (including 2204 Sqn raised 1975-10-03 at Bhatinda) with two-stage solid-sustainer 5V24/5V27 rounds and SNR-125 Low Blow.",
        "Official PIB confirms 10-year refurbishment with indigenous Ordnance Factory propellants (2017) and Sep 2020 Firing Unit digitisation contract.",
        "Alpha Design Technologies Ltd (ADTL) upgraded 16 firing units and completed user trials at Pokhran from 6 Nov to 26 Dec 2025.",
      ],
      unknownBullets: [
        "Updated post-digitisation slant range and kinematic envelopes for the ADTL configuration remain Not publicly verified.",
        "Secondary reports cite INR 591, 591.3, and 591.34 crore contract totals (rounding variance tracked in CNF-PECHORA-01).",
        "Total IAF squadron inventory across all decades is outside public Tier 1 disclosure.",
      ],
    };
  }
  if (id === "sys_sea_cat") {
    return {
      knownBullets: [
        "Short Brothers point-defence SAM deployed aboard Indian Navy UK-licensed MDL Nilgiri-class frigates (1972 to 2013).",
        "Baseline GWS-22 MRS-3 director paired with trainable quad launcher; metric baseline 1,490 mm length, 68 kg mass, Mach 0.9 speed, 5,000 m range.",
        "Official PIB dates verify Leander retirements: Nilgiri (1996), Himgiri (2005), Dunagiri (2010), Vindhyagiri (2012), and Taragiri (2013).",
      ],
      unknownBullets: [
        "Exact explosive charge mass of the proximity/impact warhead is Not publicly verified in cited archival records.",
        "Erroneous imperial dimension string printed by NavWeaps is isolated and excluded (CNF-SEACAT-01).",
        "Exact round-by-round naval magazine expenditure totals during service remain undisclosed.",
      ],
    };
  }
  return {
    knownBullets: [
      "Navalised M-1 Volna / SA-N-1 Goa derived from S-125 aboard 5 Project 61ME Rajput-class destroyers led by INS Rajput (1980-05-04 to 2021-05-21).",
      "Dual-arm ZIF-101 (16 reloads) / ZIF-102 (32 reloads) launchers cued by 4R90 Yatagan (Peel Group) radar; V-600 (4-15 km) & V-601 (>20 km) envelopes.",
      "Official PIB decommissioning milestones verified for INS Ranjit (2019-05-06) and INS Rajput (2021-05-21).",
    ],
    unknownBullets: [
      "Exact missile mass and warhead kg breakdowns for V-600/V-601 in Indian naval service are Not publicly verified.",
      "Final two Rajput-class hulls replaced the aft M-1 Volna launcher with BrahMos VLS and Barak-1 (CNF-VOLNA-01).",
      "Per-hull magazine stock transitions over 40+ years of Fleet refits lack Tier 1 itemised records.",
    ],
  };
}

function getServicePillLabels(system: SamSystemRecord, services: SystemDetailPayload["services"]) {
  const relevant = new Set(system.lead_services);
  const matchingServices = services.filter((s) => relevant.has(s.service_id));
  if (matchingServices.length === 0) return services;
  return matchingServices;
}

export function SystemDossierClient({ dossier }: { dossier: SystemDetailPayload }) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    dossier.variants[0]?.variant_id ?? ""
  );
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeClaim, setActiveClaim] = useState<AtomicClaimRecord | null>(null);

  const selectedVariant =
    dossier.variants.find((v) => v.variant_id === selectedVariantId) ?? dossier.variants[0];

  const filteredClaims = dossier.claims.filter((c) => {
    if (serviceFilter !== "all" && c.service_id !== serviceFilter) return false;
    if (statusFilter !== "all" && c.evidence_status !== statusFilter) return false;
    return true;
  });

  const referencedConflicts = Array.from(
    new Set(dossier.claims.flatMap((c) => c.contradiction_ids))
  )
    .map((id) => KNOWN_CONFLICTS[id])
    .filter((c): c is ConflictDetail => Boolean(c));

  const { knownBullets, unknownBullets } = getKnownUnknownProfile(dossier);
  const serviceOptions = getServicePillLabels(dossier.system, dossier.services);

  const specRows: Array<{ label: string; key: string }> = [
    { label: "Minimum Range", key: "range_km_min" },
    { label: "Maximum Range", key: "range_km_max" },
    { label: "Minimum Altitude", key: "altitude_m_min" },
    { label: "Maximum Altitude", key: "altitude_km_max" },
    { label: "Missile Length", key: "length_mm" },
    { label: "Launch Weight", key: "weight_kg" },
    { label: "Warhead Class", key: "warhead_kg" },
    { label: "Cruise / Max Speed", key: "speed_mach" },
  ];

  const isAkash = dossier.system.system_id === "sys_akash";

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
      {/* System Header */}
      <header className="space-y-4 border-b border-[#263244] pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <span className="rounded-[4px] border border-[#E08E36] bg-[#2A1F12] px-2.5 py-0.5 text-[#F3AE5C]">
            Verified Dossier · {dossier.system.system_id}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#B0BEC5]">
            {dossier.system.taxonomy_category.replace(/_/g, " ")}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#B0BEC5]">
            Status: {dossier.system.programme_status.replace(/_/g, " ")}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#8FA1B3]">
            Last Reviewed: {dossier.system.last_reviewed_at}
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl">
          {dossier.system.name}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[#B0BEC5]">
          {dossier.system.summary}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <span className="font-mono text-xs text-[#8FA1B3]">Also known as:</span>
          {dossier.system.aliases.map((a) => (
            <span
              key={a}
              className="rounded-[4px] border border-[#263244] bg-[#121923] px-2 py-0.5 font-mono text-xs text-[#F1F5F9]"
            >
              {a}
            </span>
          ))}
        </div>
      </header>

      {/* Primary Visual Showcase */}
      <section aria-labelledby="visual-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="visual-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            {isAkash
              ? "Illustrative Exterior Profile & Spatial Inspection"
              : "Illustrative 2D Technical Profile"}
          </h2>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export All Verified Claims (CSV)</span>
            </a>
            <a
              href={`/api/v1/systems/${dossier.system.slug}`}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>System JSON</span>
            </a>
          </div>
        </div>

        {isAkash ? (
          <AkashViewerShell defaultMode="2d" />
        ) : (
          <System2DSchematic system={dossier.system} variants={dossier.variants} />
        )}
      </section>

      {/* Variant Selector & Non-Fabrication Matrix */}
      <section aria-labelledby="variants-heading" className="space-y-5">
        <div>
          <h2 id="variants-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            Variant Separation &amp; Specification Matrix
          </h2>
          <p className="mt-1 text-sm text-[#B0BEC5]">
            Specifications are strictly isolated per verified variant. Undisclosed metrics remain{" "}
            <span className="font-mono text-[#F3AE5C]">Not publicly verified</span> rather than
            borrowing numbers across variants.
          </p>
        </div>

        <div
          role="tablist"
          aria-label={`${dossier.system.name} Variants`}
          className="flex flex-wrap gap-2 border-b border-[#263244] pb-3"
        >
          {dossier.variants.map((v) => {
            const active = selectedVariant?.variant_id === v.variant_id;
            return (
              <button
                key={v.variant_id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedVariantId(v.variant_id)}
                className={`rounded-[4px] border px-4 py-2 font-mono text-xs font-medium transition ${
                  active
                    ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                    : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66] hover:text-[#F1F5F9]"
                }`}
              >
                {v.name}
              </button>
            );
          })}
        </div>

        {selectedVariant && (
          <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F1F5F9]">
                  {selectedVariant.name}
                </h3>
                <p className="font-mono text-xs text-[#8FA1B3]">
                  Guidance: {selectedVariant.guidance_type.replace(/_/g, " ")} · Launcher:{" "}
                  {selectedVariant.launcher_type}
                </p>
              </div>
              <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-xs uppercase text-[#F3AE5C]">
                {selectedVariant.status.replace(/_/g, " ")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {specRows.map((row) => {
                const formatted = formatSpecValue(selectedVariant.specs[row.key]);
                return (
                  <div
                    key={row.key}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]">
                      {row.label}
                    </p>
                    <p
                      className={`mt-1.5 font-mono text-base font-semibold ${
                        formatted.verified ? "text-[#F1F5F9]" : "text-[#F3AE5C]"
                      }`}
                    >
                      {formatted.display}
                    </p>
                    {formatted.note && (
                      <p className="mt-1 text-[11px] text-[#8FA1B3]">{formatted.note}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* What Is Known vs Not Publicly Established */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <div className="flex items-center gap-2">
            <Info size={18} weight="bold" className="text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
              Verified &amp; Documented Baseline
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#B0BEC5]">
            {knownBullets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
              What Is Not Publicly Established / Excluded
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#B0BEC5]">
            {unknownBullets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Subsystems & Industrial/Service Graph */}
      <section aria-labelledby="graph-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <GitBranch size={18} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
            <h2 id="graph-heading" className="font-display text-lg font-bold text-[#F1F5F9]">
              Subsystems &amp; Sensor Separation
            </h2>
          </div>
          <div className="space-y-3">
            {dossier.subsystems.map((sub) => (
              <div
                key={sub.subsystem_id}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#F1F5F9]">{sub.name}</span>
                  <span className="font-mono text-[11px] uppercase text-[#F3AE5C]">
                    {sub.kind.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#B0BEC5]">{sub.notes}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
            Verified Institutional &amp; Industrial Contributions
          </h2>
          <div className="space-y-3">
            {dossier.organisations.map((org) => (
              <div
                key={org.org_id}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#F1F5F9]">{org.name}</span>
                  <span className="font-mono text-[11px] uppercase text-[#8FA1B3]">
                    {org.org_type} · {org.country}
                  </span>
                </div>
                {org.roles.map((r) => (
                  <p key={`${org.org_id}-${r.claim_id}-${r.edge_type}`} className="mt-1 text-xs text-[#B0BEC5]">
                    <span className="font-mono text-[#F3AE5C]">{r.edge_type}:</span> {r.notes}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Atomic Claims Evidence Register */}
      <section aria-labelledby="claims-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="claims-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
              Verified Atomic Claim Ledger ({filteredClaims.length} / {dossier.claims.length})
            </h2>
            <p className="mt-1 text-sm text-[#B0BEC5]">
              Every fact is backed by one or more verified sources. Click &quot;Inspect Evidence&quot;
              to open verbatim excerpts and canonical URLs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setServiceFilter("all")}
              className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${
                serviceFilter === "all"
                  ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                  : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
              }`}
            >
              All Services
            </button>
            {serviceOptions.map((svc) => (
              <button
                key={svc.service_id}
                type="button"
                onClick={() => setServiceFilter(svc.service_id)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${
                  serviceFilter === svc.service_id
                    ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                    : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
                }`}
              >
                {svc.short_name}
              </button>
            ))}

            <select
              aria-label="Filter claims by evidence status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9]"
            >
              <option value="all">All Evidence Statuses</option>
              <option value="officially_documented">Officially Documented</option>
              <option value="corroborated">Corroborated</option>
              <option value="reported">Reported</option>
              <option value="claimed_disputed">Claimed / Disputed</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {filteredClaims.map((claim) => (
            <article
              key={claim.claim_id}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#F3AE5C]">{claim.claim_id}</span>
                  <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#8FA1B3]">
                    {claim.category}
                  </span>
                  {claim.event_date && (
                    <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                      {claim.event_date}
                    </span>
                  )}
                  <EvidenceBadge status={claim.evidence_status as EvidenceStatus} />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveClaim(claim)}
                  className="rounded-[4px] border border-[#E08E36] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[#F3AE5C] transition hover:bg-[#E08E36] hover:text-[#0B1016]"
                >
                  Inspect Evidence ({claim.evidence.length})
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#F1F5F9]">{claim.object_value}</p>
              <p className="mt-1.5 text-xs text-[#8FA1B3]">{claim.confidence_rationale}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Conflict Reconciliation Log */}
      {referencedConflicts.length > 0 && (
        <section aria-labelledby="conflicts-heading" className="space-y-4">
          <h2 id="conflicts-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            Source Discrepancy &amp; Conflict Register
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {referencedConflicts.map((cnf) => (
              <div
                key={cnf.conflictId}
                className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-4 space-y-2"
              >
                <div className="font-mono text-xs font-semibold text-[#F3AE5C]">
                  {cnf.conflictId} · {cnf.title}
                </div>
                <p className="text-xs leading-relaxed text-[#B0BEC5]">{cnf.summary}</p>
                <p className="text-xs leading-relaxed text-[#F1F5F9]">
                  <span className="font-semibold text-[#F3AE5C]">Resolution:</span>{" "}
                  {cnf.resolution}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Public Correction Intake */}
      <section aria-labelledby="correction-heading" className="space-y-3">
        <CorrectionForm defaultTargetType="system" defaultTargetId={dossier.system.system_id} />
      </section>

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
