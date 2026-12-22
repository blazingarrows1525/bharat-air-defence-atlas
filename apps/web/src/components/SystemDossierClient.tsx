"use client";

import React, { useEffect, useMemo, useState } from "react";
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
import { Breadcrumbs } from "./Breadcrumbs";
import { LaunchSimulator } from "./LaunchSimulator";
import { MissileFamilyExhibit } from "./MissileFamilyExhibit";
import { PhoneFold, revealInPhoneFold } from "./PhoneFold";
import type { LaunchRecordingView, MissileTypeView } from "@/domain/types";
import { CitationDrawer } from "./CitationDrawer";
import { CorrectionForm } from "./CorrectionFormModal";
import { selectHeroStill } from "@/domain/media-presentation";
import { DocumentaryFigure } from "./DocumentaryFigure";
import { DocumentaryMediaGallery } from "./DocumentaryMediaGallery";
import { EvidenceBadge } from "./EvidenceBadge";
import { System3DViewerShell } from "./System3DViewerShell";
import { KeyFigures, SystemScale } from "./SystemFigures";
import { formatTaxonomyLabel, formatProgrammeStatus } from "@/domain/system-labels";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";
import type { ServiceFinishView } from "@/domain/service-finish";
import type { LauncherView } from "@/domain/launcher-spec";
import type { PlatformRecord } from "@/domain/platform-archetype";

/** Subsystems and organisations shown on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 3;
/** Conflicts shown on phones before "Show all" (NP-13). */
const PHONE_FIRST_CONFLICTS = 2;
/** Claims shown on phones before "Show all" (S9). */
const PHONE_FIRST_CLAIMS = 4;

function getServicePillLabels(system: SamSystemRecord, services: SystemDetailPayload["services"]) {
  const relevant = new Set(system.lead_services);
  const matchingServices = services.filter((s) => relevant.has(s.service_id));
  if (matchingServices.length === 0) return services;
  return matchingServices;
}

export interface SystemLink {
  slug: string;
  name: string;
}

const NO_RECORDINGS: LaunchRecordingView[] = [];
const NO_FINISHES: ServiceFinishView[] = [];

export function SystemDossierClient({
  dossier,
  initialVariantId,
  neighbours,
}: {
  dossier: SystemDetailPayload & { missiles?: MissileTypeView[]; recordings?: LaunchRecordingView[]; finishes?: ServiceFinishView[]; launcher?: LauncherView | null; platform?: PlatformRecord | null };
  initialVariantId?: string;
  neighbours?: { previous: SystemLink | null; next: SystemLink | null };
}) {
  const missiles = dossier.missiles ?? [];
  const recordings = dossier.recordings ?? NO_RECORDINGS;
  const finishes = dossier.finishes ?? NO_FINISHES;
  const audioByMedia = useMemo(
    () =>
      new Map(
        recordings.map((r) => [
          r.media_id,
          { audio: r.audio, launch_at_s: r.launch_at_s, system_level: r.missile_ids.length === 0 },
        ])
      ),
    [recordings]
  );
  const [selectedMissileId, setSelectedMissileId] = useState<string | null>(missiles[0]?.missile_id ?? null);
  const flyMissile = (id: string) => {
    setSelectedMissileId(id);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // On phones the simulator is folded (S9): open it, then scroll once it is laid out.
    revealInPhoneFold("launch-simulation", { behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const validInitialVariant =
    initialVariantId && dossier.variants.some((v) => v.variant_id === initialVariantId)
      ? initialVariantId
      : dossier.variants[0]?.variant_id ?? "";
  const [selectedVariantId, setSelectedVariantId] = useState<string>(validInitialVariant);
  // A clicked variant is its own history entry (?variant=…), so Back/Forward step through them.
  // Arrow-key moves inside the tablist replace the entry instead of filling history.
  const selectVariant = (variantId: string, history: "push" | "replace" = "push") => {
    setSelectedVariantId(variantId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("variant") === variantId) return;
      url.searchParams.set("variant", variantId);
      if (history === "push") window.history.pushState(window.history.state, "", url.toString());
      else window.history.replaceState(window.history.state, "", url.toString());
    }
  };
  useEffect(() => {
    const onPop = () => {
      const fromUrl = new URL(window.location.href).searchParams.get("variant");
      const known = fromUrl && dossier.variants.some((v) => v.variant_id === fromUrl);
      setSelectedVariantId(known ? fromUrl : dossier.variants[0]?.variant_id ?? "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [dossier.variants]);
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showAllClaims, setShowAllClaims] = useState<boolean>(false);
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

  // WAI-ARIA tabs pattern: arrow keys move selection and focus; Home/End jump to the ends.
  const onVariantKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const ids = dossier.variants.map((v) => v.variant_id);
    const current = ids.indexOf(selectedVariant?.variant_id ?? "");
    let next = current;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % ids.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + ids.length) % ids.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ids.length - 1;
    else return;
    e.preventDefault();
    const nextId = ids[next];
    if (!nextId) return;
    selectVariant(nextId, "replace");
    document.getElementById(`variant-tab-${nextId}`)?.focus();
  };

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

  const chapters: Array<{ id: string; label: string }> = [
    { id: "at-a-glance", label: "At a glance" },
    { id: "visual-heading", label: "Exhibit" },
    ...(missiles.length > 0 ? [{ id: "missile-types-heading", label: "Missile types" }] : []),
    { id: "launch-simulation", label: "Launch simulation" },
    { id: "variants-heading", label: "Variants" },
    { id: "evidence-boundary", label: "Known and unknown" },
    { id: "media-archive-heading", label: "Documentary media" },
    { id: "graph-heading", label: "Industry" },
    { id: "claims-heading", label: "Claims" },
    ...(referencedConflicts.length > 0 ? [{ id: "conflicts-heading", label: "Conflicts" }] : []),
    { id: "correction-heading", label: "Report an error" },
  ];

  const relatedViews = [
    { href: `/lineage?entity=${dossier.system.system_id}`, label: "Lineage connections", value: dossier.lineage.length },
    { href: `/industry?system=${dossier.system.system_id}`, label: "Organisations involved", value: dossier.organisations.length },
    { href: `/procurement?system=${dossier.system.system_id}`, label: "Procurement milestones", value: dossier.events.length },
    { href: `/conflicts?subject=${dossier.system.system_id}`, label: "Source conflicts", value: referencedConflicts.length },
    { href: `/compare?systems=${dossier.system.slug}`, label: "Compare with other systems", value: null },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-12 pt-6 sm:px-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Explore" },
          { label: "Catalogue", href: "/catalogue" },
          { label: dossier.system.name },
        ]}
      />

      {/* Exhibit opening: object and story first, secondary metadata progressively disclosed */}
      <header className="mt-6 border-b border-line pb-10">
        {/* Phones: title, then the photograph, then the summary and actions, so the object is in the
            first screen. Desktop keeps text left and the photograph right (rows: auto, then 1fr). */}
        <div className="grid grid-cols-1 items-start gap-y-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-5">
          <div className="space-y-5 lg:col-span-6 lg:row-start-1">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent-ink">
              {formatTaxonomyLabel(dossier.system.taxonomy_category)}
              <span aria-hidden="true"> · </span>
              {formatProgrammeStatus(dossier.system.programme_status)}
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-ink sm:text-6xl xl:text-[4.25rem]">
              {dossier.system.name}
            </h1>
          </div>

          <div id="dossier-hero" className="lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
            {heroStill ? (
              <DocumentaryFigure item={heroStill} priority sizes="(max-width: 1024px) 100vw, 48vw" />
            ) : (
              <div
                role="note"
                aria-label="No verified documentary photograph"
                className="atlas-grid-bg flex aspect-[4/3] w-full flex-col justify-end gap-2 rounded-[4px] border border-dashed border-line-strong bg-canvas p-6"
              >
                <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                  No verified photograph in this release
                </p>
                <p className="max-w-[46ch] text-sm leading-relaxed text-ink-2">
                  No rights-cleared documentary still of {dossier.system.name} has passed provenance
                  review yet. The exterior profile below is an illustrative schematic, not a
                  photograph.
                </p>
                <a
                  href="#visual-heading"
                  className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
                >
                  View illustrative exterior profile
                </a>
              </div>
            )}
          </div>

          <div className="space-y-5 self-start lg:col-span-6 lg:row-start-2">
            <p className="max-w-[58ch] text-lg leading-relaxed text-ink-2">{dossier.system.summary}</p>

            {dossier.system.atlas_scope === "global_comparator" && (
              <p
                role="note"
                className="max-w-[58ch] border-l-2 border-accent-edge pl-4 text-sm leading-relaxed text-ink-2"
              >
                <strong className="font-semibold text-ink">Not in Indian service.</strong> This system ({dossier.system.country_of_origin ?? "Global"}) is
                here for comparison only and is not counted among India&apos;s systems.
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#visual-heading"
                className="inline-flex items-center rounded-[4px] border border-accent-edge bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
              >
                See it in 3D
              </a>
              <a
                href="#launch-simulation"
                className="inline-flex items-center rounded-[4px] border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:border-accent-line"
              >
                Fly the simulation
              </a>
              <Link
                href={`/compare?systems=${dossier.system.slug}`}
                className="inline-flex items-center rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-ink-2 hover:border-accent-line hover:text-ink"
              >
                Compare
              </Link>
            </div>

            <KeyFigures missiles={missiles} selectedId={selectedMissileId} onSelect={setSelectedMissileId} />

            {(dossier.system.aliases.length > 0 || dossier.system.system_id) && (
              <details className="border-t border-line pt-3 text-sm text-ink-2">
                <summary className="cursor-pointer font-mono text-xs text-ink-3 hover:text-accent-ink">
                  Other names and last review ({dossier.system.last_reviewed_at})
                </summary>
                <div className="mt-2 space-y-1 text-sm">
                  {dossier.system.aliases.length > 0 && (
                    <p>
                      <span className="font-semibold text-ink">Also known as: </span>
                      {dossier.system.aliases.join(", ")}
                    </p>
                  )}
                  <p className="font-mono text-xs text-ink-3">
                    Record {dossier.system.system_id} · Last reviewed {dossier.system.last_reviewed_at}
                  </p>
                </div>
              </details>
            )}
          </div>
        </div>
      </header>

      {/* Chapter navigator: sticky below the site header */}
      <nav
        aria-label="Dossier chapters"
        className="sticky top-16 z-30 -mx-4 border-b border-line bg-canvas/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6"
      >
        <ul className="flex gap-6 overflow-x-auto py-3 text-sm">
          {chapters.map((c) => (
            <li key={c.id} className="shrink-0">
              <a href={`#${c.id}`} className="font-medium text-ink-2 underline-offset-4 hover:text-accent-ink hover:underline">
                {c.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-14 pt-10">
      {/* At a glance: evidence completeness and related research, after the object */}
      <section aria-labelledby="at-a-glance" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="at-a-glance" className="font-display text-2xl font-bold text-ink">
            At a glance
          </h2>
          {missiles.length > 0 && (
            <div className="mt-5">
              <SystemScale system={dossier.system} missiles={missiles} variants={dossier.variants} />
            </div>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-5">
            <div>
              <dt className="text-sm text-ink-3">How complete the evidence is</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-ink">
                {formatCompletenessBandLabel(coverage.completeness_band)} ({coveragePct}%)
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-3">From primary sources</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-ink">
                {coverage.source_quality.primary_source_share_pct}% ({coverage.source_quality.tier_1_sources} sources)
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-3">Approved claims</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-ink">
                {coverage.evidence_confidence.total_dedup_claims} ({coverage.evidence_confidence.officially_documented} officially documented)
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-3">Gaps in the evidence</dt>
              <dd className="mt-1">
                <Link
                  href={`/evidence/coverage?system=${dossier.system.system_id}`}
                  className="font-display text-lg font-semibold text-accent-ink underline-offset-4 hover:underline"
                >
                  {coverage.hard_stops.length === 0 ? "None flagged" : `${coverage.hard_stops.length} flagged`}
                </Link>
              </dd>
            </div>
          </dl>
        </div>
        <nav aria-label="Related research views" className="lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-ink">Related research</h3>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {relatedViews.map((v) => (
              <li key={v.href}>
                <Link
                  href={v.href}
                  className="group flex items-center justify-between gap-4 py-3 text-sm text-ink"
                >
                  <span className="inline-flex items-center gap-2 group-hover:text-accent-ink">
                    {v.label === "Lineage connections" && (
                      <GitBranch size={15} weight="bold" aria-hidden="true" className="text-accent-ink" />
                    )}
                    {v.label}
                  </span>
                  {v.value !== null && <span className="font-mono text-xs text-ink-3">{v.value}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* Primary Visual Showcase (Multi-System 2D Default + Interactive 3D Exterior + Provenance) */}
      <PhoneFold
        title="Exhibit"
        summary="Illustrative 2D profile and 3D exterior of the system, with downloads of its verified claims."
        openLabel="Open the exhibit"
      >
      <section
        aria-labelledby="visual-heading"
        data-theme="stage"
        className="space-y-4 rounded-[6px] bg-canvas p-4 text-ink sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="visual-heading" className="font-display text-2xl font-bold text-ink">
            Look closer
          </h2>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export All Verified Claims (CSV)</span>
            </a>
            <a
              href={`/api/v1/systems/${dossier.system.slug}`}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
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
          missiles={dossier.missiles}
          defaultMode="2d"
        />
      </section>
      </PhoneFold>

      {/* Interactive launch fly-out (illustrative model, calibrated only to documented figures) */}
      {missiles.length > 0 && (
        <PhoneFold
          title="Missile types"
          summary={`${missiles.length} missile type${missiles.length === 1 ? "" : "s"} with cited dimensions, airframe profiles and a fly-out.`}
          openLabel="Open the missile types"
        >
        <MissileFamilyExhibit
          systemName={dossier.system.name}
          missiles={missiles}
          media={dossier.media}
          selectedId={selectedMissileId}
          onSelect={setSelectedMissileId}
          onFly={flyMissile}
          recordings={recordings}
        />
        </PhoneFold>
      )}
      <PhoneFold
        title="Launch simulation"
        summary="An illustrative launch model with scenery, smoke and sound, calibrated only to documented figures."
        openLabel="Open the launch simulator"
      >
      <LaunchSimulator
        systemName={dossier.system.name}
        variants={dossier.variants}
        missiles={missiles}
        recordings={recordings}
        finishes={finishes}
        launcher={dossier.launcher ?? null}
        platformRecord={dossier.platform ?? null}
        claims={dossier.claims}
        selectedMissileId={selectedMissileId}
        onSelectMissile={setSelectedMissileId}
      />
      </PhoneFold>

      {/* Variant Selector & Non-Fabrication Matrix */}
      <section aria-labelledby="variants-heading" className="space-y-5">
        <div>
          <h2 id="variants-heading" className="font-display text-2xl font-bold text-ink">
            Variants and specifications
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Specifications are strictly isolated per verified variant. Undisclosed metrics remain{" "}
            <span className="font-mono text-accent-ink">Not publicly verified</span> rather than
            borrowing numbers across variants.
          </p>
        </div>

        <div
          role="tablist"
          aria-label={`${dossier.system.name} Variants`}
          className="flex flex-wrap gap-2 border-b border-line pb-3"
        >
          {dossier.variants.map((v) => {
            const active = selectedVariant?.variant_id === v.variant_id;
            return (
              <button
                key={v.variant_id}
                id={`variant-tab-${v.variant_id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls="variant-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => selectVariant(v.variant_id)}
                onKeyDown={onVariantKeyDown}
                className={`rounded-[4px] border px-4 py-2 font-mono text-xs font-medium ${
                  active
                    ? "border-accent-edge bg-accent font-semibold text-on-accent"
                    : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
              >
                {v.name}
              </button>
            );
          })}
        </div>

        {selectedVariant && (
          <div
            id="variant-panel"
            role="tabpanel"
            aria-labelledby={`variant-tab-${selectedVariant.variant_id}`}
            tabIndex={0}
            className="rounded-[4px] border border-line bg-surface p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-ink">
                  {selectedVariant.name}
                </h3>
                <p className="font-mono text-xs text-ink-3">
                  Guidance: {selectedVariant.guidance_type.replace(/_/g, " ")} · Launcher:{" "}
                  {selectedVariant.launcher_type}
                </p>
              </div>
              <span className="rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs uppercase text-accent-ink">
                {selectedVariant.status.replace(/_/g, " ")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {specRows.map((row) => {
                const formatted = formatSpecValue(selectedVariant.specs[row.key]);
                return (
                  <div
                    key={row.key}
                    className="rounded-[4px] border border-line bg-canvas p-3.5"
                  >
                    <p className="font-mono text-xs uppercase tracking-wider text-ink-3">
                      {row.label}
                    </p>
                    <p
                      className={`mt-1.5 font-mono text-base font-semibold ${formatted.verified ? "text-ink" : "text-accent-ink"
                        }`}
                    >
                      {formatted.display}
                    </p>
                    {formatted.note && (
                      <p className="mt-1 text-xs text-ink-3">{formatted.note}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* What Is Known vs Not Publicly Established */}
      <section id="evidence-boundary" aria-label="What is known and what is not publicly established" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[4px] border border-line bg-surface p-5">
          <div className="flex items-center gap-2">
            <Info size={18} weight="bold" className="text-ok-ink" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              What is documented
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-2">
            {knownBullets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-[4px] border border-line bg-surface p-5">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              What is not known, or left out
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-2">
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
        heroMediaId={heroStill?.media_id ?? null}
        claims={dossier.claims}
        onInspectClaim={setActiveClaim}
        audioByMedia={audioByMedia}
      />

      {/* Subsystems & Industrial/Service Graph */}
      <PhoneFold
        title="Industry"
        summary={`${dossier.subsystems.length} subsystems and ${dossier.organisations.length} organisations linked to this system.`}
        openLabel="Open subsystems and industry"
      >
      <section aria-labelledby="graph-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[4px] border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <GitBranch size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
            <h2 id="graph-heading" className="font-display text-lg font-bold text-ink">
              Sensors and other subsystems
            </h2>
          </div>
          <PhoneFirstSet
            className="space-y-3"
            total={dossier.subsystems.length}
            firstSet={PHONE_FIRST_SET}
            noun="subsystems"
          >
            {dossier.subsystems.map((sub, index) => (
              <div
                key={sub.subsystem_id}
                {...phoneExtra(index, PHONE_FIRST_SET)}
                className="rounded-[4px] border border-line bg-canvas p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-ink">{sub.name}</span>
                  <span className="font-mono text-xs uppercase text-accent-ink">
                    {sub.kind.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{sub.notes}</p>
              </div>
            ))}
          </PhoneFirstSet>
        </div>

        <div className="rounded-[4px] border border-line bg-surface p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            Who built it
          </h2>
          <PhoneFirstSet
            className="space-y-3"
            total={dossier.organisations.length}
            firstSet={PHONE_FIRST_SET}
            noun="organisations"
          >
            {dossier.organisations.map((org, index) => (
              <div
                key={org.org_id}
                {...phoneExtra(index, PHONE_FIRST_SET)}
                className="rounded-[4px] border border-line bg-canvas p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/organisations/${org.slug}`}
                    className="font-semibold text-sm text-accent-ink hover:underline"
                  >
                    {org.name}
                  </Link>
                  <span className="font-mono text-xs uppercase text-ink-3">
                    {org.org_type.replace(/_/g, " ")} · {org.country}
                  </span>
                </div>
                {org.roles.map((r) => (
                  <p key={`${org.org_id}-${r.claim_id}-${r.edge_type}`} className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    <span className="font-mono text-xs text-accent-ink">{r.edge_type}:</span> {r.notes}
                  </p>
                ))}
              </div>
            ))}
          </PhoneFirstSet>
        </div>
      </section>
      </PhoneFold>

      {/* Atomic Claims Evidence Register */}
      <section aria-labelledby="claims-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="claims-heading" className="font-display text-2xl font-bold text-ink">
              Every claim and its source ({filteredClaims.length} of {dossier.claims.length})
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Every fact is backed by one or more verified sources. Click &quot;Inspect Evidence&quot;
              to open verbatim excerpts and canonical URLs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setServiceFilter("all")}
              className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${serviceFilter === "all"
                ? "border-accent-edge bg-accent font-semibold text-on-accent"
                : "border-line bg-surface text-ink-2 hover:border-line-strong"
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
                  ? "border-accent-edge bg-accent font-semibold text-on-accent"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong"
                  }`}
              >
                {svc.short_name}
              </button>
            ))}

            <select
              aria-label="Filter claims by evidence status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink"
            >
              <option value="all">All Evidence Statuses</option>
              <option value="officially_documented">Officially Documented</option>
              <option value="corroborated">Corroborated</option>
              <option value="reported">Reported</option>
              <option value="claimed_disputed">Claimed / Disputed</option>
            </select>
          </div>
        </div>

        {(() => {
          const isFiltered = serviceFilter !== "all" || statusFilter !== "all";
          const visibleClaims =
            showAllClaims || isFiltered || filteredClaims.length <= 8
              ? filteredClaims
              : filteredClaims.slice(0, 8);
          // Phones show the first four claims (S9); the same button opens the rest.
          const phoneCollapsed = !showAllClaims && !isFiltered && filteredClaims.length > PHONE_FIRST_CLAIMS;
          return (
            <>
              <div
                className="divide-y divide-line rounded-[4px] border border-line bg-surface"
                data-phone-collapsed={phoneCollapsed ? "true" : undefined}
              >
                {visibleClaims.map((claim, index) => (
                  <article
                    key={claim.claim_id}
                    {...(phoneCollapsed ? phoneExtra(index, PHONE_FIRST_CLAIMS) : {})}
                    className="px-4 py-3.5 sm:px-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="font-semibold text-accent-ink">{claim.claim_id}</span>
                        <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-3">
                          {claim.category}
                        </span>
                        {claim.event_date && (
                          <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2">
                            {claim.event_date}
                          </span>
                        )}
                        <EvidenceBadge status={claim.evidence_status as EvidenceStatus} />
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveClaim(claim)}
                        className="rounded-[4px] border border-accent-edge bg-transparent px-3 py-1 font-mono text-xs font-medium text-accent-ink transition hover:bg-accent hover:text-on-accent"
                      >
                        Inspect Evidence ({claim.evidence.length})
                      </button>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-ink">{claim.object_value}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-2">{claim.confidence_rationale}</p>
                  </article>
                ))}
              </div>
              {!isFiltered && filteredClaims.length > PHONE_FIRST_CLAIMS && (
                <div className={filteredClaims.length > 8 ? undefined : "lg:hidden"}>
                  <button
                    type="button"
                    onClick={() => setShowAllClaims((prev) => !prev)}
                    className="rounded-[4px] border border-line-strong bg-surface px-4 py-2 font-mono text-xs font-medium text-accent-ink transition hover:border-accent-line"
                  >
                    {showAllClaims
                      ? "Collapse claim ledger"
                      : `Show all ${filteredClaims.length} verified claims`}
                  </button>
                </div>
              )}
            </>
          );
        })()}
      </section>

      {/* Conflict Reconciliation Log */}
      {referencedConflicts.length > 0 && (
        <section aria-labelledby="conflicts-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="conflicts-heading" className="font-display text-2xl font-bold text-ink">
              Where sources disagree ({referencedConflicts.length})
            </h2>
            <Link
              href={`/conflicts?subject=${dossier.system.system_id}`}
              className="font-mono text-xs text-accent-ink hover:underline"
            >
              Open Full Conflict Explorer →
            </Link>
          </div>
          <PhoneFirstSet
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
            total={referencedConflicts.length}
            firstSet={PHONE_FIRST_CONFLICTS}
            noun="recorded conflicts"
          >
            {referencedConflicts.map((cnf, index) => (
              <div
                key={cnf.conflict_id}
                {...phoneExtra(index, PHONE_FIRST_CONFLICTS)}
                className="space-y-2 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="font-semibold text-accent-ink">{cnf.conflict_id}</span>
                  <span className="rounded-[4px] border border-line-strong bg-surface px-2 py-0.5 text-ink">
                    {formatConflictStatusLabel(cnf.status)}
                  </span>
                </div>
                <p className="font-display text-base font-semibold text-ink">
                  <Link href={`/conflicts/${cnf.conflict_id}`} className="hover:text-accent-ink">
                    {cnf.topic}
                  </Link>
                </p>
                <p className="text-sm leading-relaxed text-ink-2">{cnf.summary}</p>
                <p className="text-sm leading-relaxed text-ink">
                  <span className="font-semibold text-accent-ink">Editorial Disposition:</span>{" "}
                  {cnf.editorial_disposition}
                </p>
                <Link
                  href={`/conflicts/${cnf.conflict_id}`}
                  className="inline-block font-mono text-xs text-accent-ink hover:underline"
                >
                  Inspect Competing Sides &amp; History →
                </Link>
              </div>
            ))}
          </PhoneFirstSet>
        </section>
      )}

      {/* Public Correction Intake */}
      <PhoneFold
        title="Report an error"
        summary="Send a correction with a source; an editor reviews every report before anything changes."
        openLabel="Open the correction form"
      >
      {neighbours && (neighbours.previous || neighbours.next) && (
        <nav aria-label="Other systems" className="grid gap-px border-y border-line bg-line sm:grid-cols-2">
          {([["Previous system", neighbours.previous], ["Next system", neighbours.next]] as const).map(([label, link], i) =>
            link ? (
              <Link key={label} href={`/systems/${link.slug}`} className={`group bg-canvas py-6 ${i === 1 ? "sm:pl-6 sm:text-right" : "sm:pr-6"}`}>
                <span className="block text-sm text-ink-3">{label}</span>
                <span className="mt-1 block font-display text-2xl font-bold text-ink group-hover:text-accent-ink">{link.name}</span>
              </Link>
            ) : (
              <span key={label} className="hidden bg-canvas sm:block" />
            )
          )}
        </nav>
      )}

      <section id="correction-heading" aria-label="Report an error in this dossier" className="space-y-3">
        <CorrectionForm defaultTargetType="system" defaultTargetId={dossier.system.system_id} />
      </section>
      </PhoneFold>

      </div>

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
