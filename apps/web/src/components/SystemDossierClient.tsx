"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DownloadSimple, GitBranch, Info, WarningCircle } from "@phosphor-icons/react";
import {
  formatCompletenessBandLabel,
  formatConflictStatusLabel,
  formatSpecValue,
} from "@/domain/invariants";
import type {
  AtomicClaimRecord,
  EvidenceStatus,
  SamSystemRecord,
} from "@/domain/types";
import type { SystemDetailPayload } from "@/infrastructure/sqlite/atlas-repository";
import { CitationDrawer } from "./CitationDrawer";
import { CorrectionForm } from "./CorrectionFormModal";
import { selectHeroStill } from "@/domain/media-presentation";
import { DocumentaryFigure } from "./DocumentaryFigure";
import { DocumentaryMediaGallery } from "./DocumentaryMediaGallery";
import { EvidenceBadge } from "./EvidenceBadge";
import { System3DViewerShell } from "./System3DViewerShell";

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

  const referencedConflicts = dossier.conflicts;
  const coverage = dossier.coverageSnapshot;
  const coveragePct = Math.round(coverage.numeric_ratio * 100);

  const knownBullets = dossier.system.known_highlights ?? [];
  const unknownBullets = dossier.system.evidence_gaps ?? [];
  const serviceOptions = getServicePillLabels(dossier.system, dossier.services);
  const heroStill = selectHeroStill(dossier.media);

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

        <div className="grid grid-cols-1 items-start gap-8 pt-2 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-7">
            <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-[#F1F5F9] sm:text-6xl xl:text-7xl">
              {dossier.system.name}
            </h1>
            <p className="max-w-[62ch] text-lg leading-relaxed text-[#B0BEC5]">
              {dossier.system.summary}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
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
          </div>

          <div className="lg:col-span-5">
            {heroStill ? (
              <DocumentaryFigure item={heroStill} priority />
            ) : (
              <div
                role="note"
                aria-label="No verified documentary photograph"
                className="atlas-grid-bg flex aspect-[4/3] w-full flex-col justify-end gap-2 rounded-[4px] border border-dashed border-[#3B4C66] bg-[#0B1016] p-6"
              >
                <p className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
                  No verified photograph in this release
                </p>
                <p className="max-w-[46ch] text-sm leading-relaxed text-[#B0BEC5]">
                  No rights-cleared documentary still of {dossier.system.name} has passed provenance
                  review yet. The exterior profile below is an illustrative schematic, not a
                  photograph.
                </p>
                <a
                  href="#visual-heading"
                  className="font-mono text-xs text-[#F3AE5C] underline-offset-4 hover:underline"
                >
                  View illustrative exterior profile
                </a>
              </div>
            )}
          </div>
        </div>

        <nav aria-label="Related research views" className="flex flex-wrap gap-2 pt-2">
          <Link
            href={`/lineage?entity=${dossier.system.system_id}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] transition hover:border-[#F3AE5C]"
          >
            <GitBranch size={14} weight="bold" aria-hidden="true" />
            <span>Lineage Connections ({dossier.lineage.length})</span>
          </Link>
          <Link
            href={`/industry?system=${dossier.system.system_id}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] transition hover:border-[#F3AE5C]"
          >
            <span>Industry &amp; Supply Chain ({dossier.organisations.length} orgs)</span>
          </Link>
          <Link
            href={`/procurement?system=${dossier.system.system_id}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] transition hover:border-[#F3AE5C]"
          >
            <span>Procurement Swimlanes ({dossier.events.length} milestones)</span>
          </Link>
          <Link
            href={`/evidence/coverage?system=${dossier.system.system_id}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] transition hover:border-[#F3AE5C]"
          >
            <span>
              Coverage: {formatCompletenessBandLabel(coverage.completeness_band)} ({coveragePct}%)
            </span>
          </Link>
          <Link
            href={`/conflicts?subject=${dossier.system.system_id}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] transition hover:border-[#F3AE5C]"
          >
            <span>Source Conflicts ({referencedConflicts.length})</span>
          </Link>
          <Link
            href={`/compare?systems=${dossier.system.slug}`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] transition hover:border-[#F3AE5C]"
          >
            <span>Compare Variants &amp; Envelopes</span>
          </Link>
        </nav>

        {/* Compact Non-Conflated Evidence Coverage Summary */}
        {dossier.system.atlas_scope === "global_comparator" && (
          <div
            role="note"
            className="rounded-[4px] border border-amber-500/40 bg-[#23190F] px-4 py-3 text-xs text-amber-100"
          >
            <strong className="font-mono uppercase tracking-wider text-[#F3AE5C]">
              Global Comparative Benchmark Only (NOT in Indian Service):
            </strong>{" "}
            Profiled from CSIS / official origin references strictly for cross-architecture comparison
            under <code className="text-[#F3AE5C]">{dossier.system.country_of_origin ?? "Global"}</code>. Excluded
            from India&apos;s verified armed forces inventory denominator.
          </div>
        )}
        <div
          role="region"
          aria-label="Evidence coverage rubric summary"
          className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Completeness ({coverage.rubric_version})
            </p>
            <p className="mt-1 font-display text-sm font-semibold text-[#F1F5F9]">
              {formatCompletenessBandLabel(coverage.completeness_band)} ({coveragePct}%)
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Tier-1 Primary Share
            </p>
            <p className="mt-1 font-display text-sm font-semibold text-[#F1F5F9]">
              {coverage.source_quality.primary_source_share_pct}% ({coverage.source_quality.tier_1_sources} Tier-1)
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Dedup Approved Claims
            </p>
            <p className="mt-1 font-display text-sm font-semibold text-[#F1F5F9]">
              {coverage.evidence_confidence.total_dedup_claims} ({coverage.evidence_confidence.officially_documented} Official)
            </p>
          </div>
          <div className="flex flex-col justify-between">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Hard-Stops &amp; Audit
            </p>
            <Link
              href={`/evidence/coverage?system=${dossier.system.system_id}`}
              className="mt-1 font-mono text-xs text-[#F3AE5C] hover:underline"
            >
              {coverage.hard_stops.length} warning(s) · Inspect 14 dimensions →
            </Link>
          </div>
        </div>
      </header>

      {/* Primary Visual Showcase (Multi-System 2D Default + Interactive 3D Exterior + Provenance) */}
      <section aria-labelledby="visual-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="visual-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            Illustrative Exterior Profile &amp; Spatial Inspection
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

        <System3DViewerShell
          system={dossier.system}
          variants={dossier.variants}
          threeDAssets={dossier.threeDAssets}
          defaultMode="2d"
        />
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
                className={`rounded-[4px] border px-4 py-2 font-mono text-xs font-medium ${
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
                      className={`mt-1.5 font-mono text-base font-semibold ${formatted.verified ? "text-[#F1F5F9]" : "text-[#F3AE5C]"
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

      {/* Launch, Test & Documentary Media Gallery */}
      <DocumentaryMediaGallery
        systemName={dossier.system.name}
        media={dossier.media}
        claims={dossier.claims}
        onInspectClaim={setActiveClaim}
      />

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
                  <Link
                    href={`/organisations/${org.slug}`}
                    className="font-semibold text-sm text-[#F3AE5C] hover:underline"
                  >
                    {org.name}
                  </Link>
                  <span className="font-mono text-[11px] uppercase text-[#8FA1B3]">
                    {org.org_type.replace(/_/g, " ")} · {org.country}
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
              className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${serviceFilter === "all"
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
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${serviceFilter === svc.service_id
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="conflicts-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
              Source Discrepancy &amp; Conflict Register ({referencedConflicts.length})
            </h2>
            <Link
              href={`/conflicts?subject=${dossier.system.system_id}`}
              className="font-mono text-xs text-[#F3AE5C] hover:underline"
            >
              Open Full Conflict Explorer →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {referencedConflicts.map((cnf) => (
              <div
                key={cnf.conflict_id}
                className="space-y-2 rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#F3AE5C]">{cnf.conflict_id}</span>
                  <span className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-2 py-0.5 text-[#F1F5F9]">
                    {formatConflictStatusLabel(cnf.status)}
                  </span>
                </div>
                <p className="font-display text-sm font-semibold text-[#F1F5F9]">
                  <Link href={`/conflicts/${cnf.conflict_id}`} className="hover:text-[#F3AE5C]">
                    {cnf.topic}
                  </Link>
                </p>
                <p className="text-xs leading-relaxed text-[#B0BEC5]">{cnf.summary}</p>
                <p className="text-xs leading-relaxed text-[#F1F5F9]">
                  <span className="font-semibold text-[#F3AE5C]">Editorial Disposition:</span>{" "}
                  {cnf.editorial_disposition}
                </p>
                <Link
                  href={`/conflicts/${cnf.conflict_id}`}
                  className="inline-block font-mono text-xs text-[#F3AE5C] hover:underline"
                >
                  Inspect Competing Sides &amp; History →
                </Link>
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
