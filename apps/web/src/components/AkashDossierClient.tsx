"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpenText, DownloadSimple, WarningCircle } from "@phosphor-icons/react";
import { formatSpecValue, KNOWN_CONFLICTS } from "@/domain/invariants";
import type { AtomicClaimRecord } from "@/domain/types";
import type { SystemDetailPayload } from "@/infrastructure/sqlite/atlas-repository";
import { AkashViewerShell } from "./AkashViewerShell";
import { CitationDrawer } from "./CitationDrawer";
import { CorrectionForm } from "./CorrectionFormModal";
import { EvidenceBadge } from "./EvidenceBadge";

export function AkashDossierClient({ dossier }: { dossier: SystemDetailPayload }) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    dossier.variants[0]?.variant_id ?? "var_akash_mk1"
  );
  const [activeClaim, setActiveClaim] = useState<AtomicClaimRecord | null>(null);
  const [serviceFilter, setServiceFilter] = useState<string>("all");

  const activeVariant =
    dossier.variants.find((v) => v.variant_id === selectedVariantId) ?? dossier.variants[0]!;

  const claimsById = new Map(dossier.claims.map((c) => [c.claim_id, c]));

  const filteredClaims = dossier.claims.filter((c) => {
    if (serviceFilter === "all") return true;
    return c.service_id === serviceFilter || c.service_id === null;
  });

  const specRows = [
    { key: "range_km_min", label: "Minimum Range" },
    { key: "range_km_max", label: "Maximum Range" },
    { key: "altitude_m_min", label: "Minimum Engagement Altitude" },
    { key: "altitude_km_max", label: "Maximum Engagement Altitude" },
    { key: "length_mm", label: "Missile Length" },
    { key: "weight_kg", label: "Missile Launch Mass" },
    { key: "warhead_kg", label: "Warhead Mass" },
    { key: "speed_mach", label: "Flight Speed" },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
      {/* Header & Summary */}
      <header className="space-y-4 border-b border-[#263244] pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
              Verified Published Dossier
            </span>
            <span className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-2.5 py-0.5 font-mono text-xs text-[#B0BEC5]">
              Last Reviewed {dossier.system.last_reviewed_at}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Claims CSV</span>
            </a>
            <a
              href="/api/v1/exports/sources?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Sources JSON</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl">
          {dossier.system.name}
        </h1>
        <p className="font-mono text-xs text-[#8FA1B3]">
          Aliases: {dossier.system.aliases.join(" · ")} · Taxonomy:{" "}
          {dossier.system.taxonomy_category} / {dossier.system.secondary_taxonomy}
        </p>
        <p className="max-w-[72ch] text-base leading-relaxed text-[#B0BEC5]">
          {dossier.system.summary}
        </p>
      </header>

      {/* Visual Stage + Variant Specifications Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <AkashViewerShell defaultMode="2d" />
        </div>

        <section
          aria-labelledby="variant-specs-heading"
          className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 lg:col-span-6"
        >
          <div>
            <h2 id="variant-specs-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
              Variant Lineage &amp; Verified Specifications
            </h2>
            <p className="mt-1 text-xs text-[#B0BEC5]">
              Select a variant below. Unverified specs on newer variants are never backfilled from
              Mk-1 and explicitly display &ldquo;Not publicly verified&rdquo;.
            </p>
          </div>

          <div role="tablist" aria-label="Akash variants" className="flex flex-wrap gap-2">
            {dossier.variants.map((v) => {
              const selected = v.variant_id === activeVariant.variant_id;
              return (
                <button
                  key={v.variant_id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedVariantId(v.variant_id)}
                  className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs transition ${
                    selected
                      ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                      : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66] hover:text-[#F1F5F9]"
                  }`}
                >
                  {v.name}
                </button>
              );
            })}
          </div>

          <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 space-y-2 text-xs">
            <p>
              <span className="font-mono text-[#8FA1B3]">Guidance Architecture: </span>
              <span className="text-[#F1F5F9]">{activeVariant.guidance_type}</span>
            </p>
            <p>
              <span className="font-mono text-[#8FA1B3]">Launcher / Mobility: </span>
              <span className="text-[#F1F5F9]">{activeVariant.launcher_type}</span>
            </p>
            <p>
              <span className="font-mono text-[#8FA1B3]">Service Context: </span>
              <span className="text-[#F1F5F9]">
                {activeVariant.services.map((s) => s.replace("svc_", "").toUpperCase()).join(", ")}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {specRows.map((row) => {
              const formatted = formatSpecValue(activeVariant.specs[row.key]);
              const linkedClaim = formatted.claimId ? claimsById.get(formatted.claimId) : undefined;
              return (
                <div
                  key={row.key}
                  className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                >
                  <p className="font-mono text-[11px] text-[#8FA1B3]">{row.label}</p>
                  <p
                    className={`mt-1 font-mono text-sm font-semibold ${
                      formatted.verified ? "text-[#F1F5F9]" : "text-[#8FA1B3]"
                    }`}
                  >
                    {formatted.display}
                  </p>
                  {linkedClaim ? (
                    <button
                      type="button"
                      onClick={() => setActiveClaim(linkedClaim)}
                      className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#F3AE5C] hover:underline"
                    >
                      <BookOpenText size={12} weight="bold" aria-hidden="true" />
                      <span>Cite {linkedClaim.claim_id}</span>
                    </button>
                  ) : formatted.note ? (
                    <p className="mt-1 text-[11px] text-[#8FA1B3]">{formatted.note}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Atomic Claims Ledger with Clickable Citation Drawer */}
      <section aria-labelledby="claims-ledger-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="claims-ledger-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
              Atomic Claims &amp; Evidence Ledger ({filteredClaims.length})
            </h2>
            <p className="mt-1 text-xs text-[#B0BEC5]">
              Click any citation chip to inspect canonical primary URLs, page/paragraph locators,
              verbatim excerpts, and source conflict reconciliations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Records" },
              { id: "svc_iaf", label: "IAF" },
              { id: "svc_army", label: "Indian Army" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setServiceFilter(opt.id)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs transition ${
                  serviceFilter === opt.id
                    ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                    : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredClaims.map((claim) => (
            <article
              key={claim.claim_id}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#F3AE5C]">
                    {claim.claim_id}
                  </span>
                  <EvidenceBadge status={claim.evidence_status} />
                  {claim.service_id && (
                    <span className="rounded-[4px] border border-[#3B4C66] px-2 py-0.5 font-mono text-[11px] text-[#B0BEC5]">
                      {claim.service_id.replace("svc_", "").toUpperCase()}
                    </span>
                  )}
                  {claim.event_date && (
                    <span className="font-mono text-xs text-[#8FA1B3]">
                      {claim.event_date} ({claim.date_precision})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveClaim(claim)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F3AE5C]/50 bg-[#0B1016] px-3 py-1.5 font-mono text-xs font-medium text-[#F3AE5C] transition hover:bg-[#E08E36] hover:text-[#0B1016]"
                >
                  <BookOpenText size={14} weight="bold" aria-hidden="true" />
                  <span>Inspect Evidence ({claim.evidence.length})</span>
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#F1F5F9]">{claim.object_value}</p>

              {claim.contradiction_ids.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#F3AE5C]">
                  <WarningCircle size={15} weight="bold" aria-hidden="true" />
                  <span>
                    Linked conflict note:{" "}
                    {claim.contradiction_ids
                      .map((id) => KNOWN_CONFLICTS[id]?.title ?? id)
                      .join("; ")}
                  </span>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Industrial Contributors + Known vs Unknown Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="industry-heading"
          className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 space-y-4"
        >
          <h2 id="industry-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            R&amp;D and Industrial Ecosystem Contributors
          </h2>
          <div className="space-y-3">
            {dossier.organisations.map((org) => (
              <div
                key={org.org_id}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">{org.name}</h3>
                  <span className="font-mono text-[11px] uppercase text-[#F3AE5C]">
                    {org.roles[0]?.edge_type.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#B0BEC5]">
                  {org.roles[0]?.notes}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="known-unknown-heading"
          className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 space-y-4"
        >
          <h2 id="known-unknown-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            What Is Known vs. Not Publicly Established
          </h2>
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="rounded-[4px] border border-emerald-500/30 bg-[#0B1016] p-4">
              <p className="font-mono font-semibold text-emerald-300">Verified in Public Records</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[#B0BEC5]">
                <li>1983 IGMDP origin and INR 604 crore development outlay (Lok Sabha reply).</li>
                <li>2008 &amp; 2010 IAF squadron orders; May &amp; July 2015 formal Army/IAF inductions.</li>
                <li>Baseline Mk-1 dimensions and envelope (4.5 to 25 km, 5,870 mm, 710 kg).</li>
                <li>CAG Report No. 24 of 2017 audit metrics and 2019–2025 1S/Prime/NG trials.</li>
              </ul>
            </div>
            <div className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] p-4">
              <p className="font-mono font-semibold text-[#F3AE5C]">Not Publicly Established</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[#B0BEC5]">
                <li>Exact warhead weight, speed, and maximum range of Akash-1S, Prime, and NG.</li>
                <li>Total missile inventory counts or unit/battery deployment locations.</li>
                <li>Post-2017 infrastructure remediation dates for CAG &apos;S&apos; Sector sites.</li>
                <li>Official Tier 1 financial value of the Armenia export order (CNF-AKASH-03).</li>
              </ul>
            </div>
            <p className="text-[#8FA1B3]">
              Need glossary definitions? Visit{" "}
              <Link
                href="/methodology"
                className="text-[#F3AE5C] underline underline-offset-4 hover:text-[#F1F5F9]"
              >
                Methodology &amp; Glossary
              </Link>{" "}
              or ask the{" "}
              <Link
                href="/assistant"
                className="text-[#F3AE5C] underline underline-offset-4 hover:text-[#F1F5F9]"
              >
                Research Assistant
              </Link>
              .
            </p>
          </div>
        </section>
      </div>

      {/* Correction Submission Queue */}
      <section aria-labelledby="correction-heading" className="space-y-2">
        <h2 id="correction-heading" className="sr-only">
          Submit a correction
        </h2>
        <CorrectionForm defaultTargetType="system" defaultTargetId={dossier.system.system_id} />
      </section>

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
