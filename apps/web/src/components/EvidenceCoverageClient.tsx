"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CaretDown, CaretUp, ShieldWarning } from "@phosphor-icons/react";
import { formatCompletenessBandLabel } from "@/domain/invariants";
import type {
  CoverageDimensionStatus,
  EvidenceCoverageSnapshot,
  RubricDefinitionSummary,
} from "@/domain/types";
import { formatProgrammeStatus } from "@/domain/system-labels";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

function getBandClasses(band: EvidenceCoverageSnapshot["completeness_band"]): string {
  switch (band) {
    case "substantial":
      return "border-ok-line/50 bg-ok-tint text-ok-ink";
    case "moderate":
      return "border-info-line/50 bg-info-tint text-info-ink";
    case "limited":
      return "border-accent-line/50 bg-accent-tint text-accent-ink";
    case "insufficient":
    default:
      return "border-danger-line/50 bg-danger-tint text-danger-ink";
  }
}

/** Systems shown on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 5;

function getDimensionStatusClasses(status: CoverageDimensionStatus): string {
  switch (status) {
    case "covered":
      return "border-ok-line/50 bg-ok-tint text-ok-ink";
    case "partial":
      return "border-info-line/50 bg-info-tint text-info-ink";
    case "conflicted":
      return "border-danger-line/50 bg-danger-tint text-danger-ink";
    case "missing":
      return "border-accent-line/50 bg-accent-tint text-accent-ink";
    case "not_applicable":
    default:
      return "border-line-strong bg-surface-2 text-ink-3";
  }
}

export function EvidenceCoverageClient({
  rubric,
  snapshots,
  initialSystemId = "",
  initialBand = "",
}: {
  rubric: RubricDefinitionSummary;
  snapshots: EvidenceCoverageSnapshot[];
  initialSystemId?: string;
  initialBand?: string;
}) {
  const [systemFilter, setSystemFilter] = useState(initialSystemId);
  const [bandFilter, setBandFilter] = useState(initialBand);
  const [onlyHardStops, setOnlyHardStops] = useState(false);
  const [expandedSystems, setExpandedSystems] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (initialSystemId) {
      init[initialSystemId] = true;
    } else if (snapshots[0]) {
      init[snapshots[0].subject_id] = true;
    }
    return init;
  });

  const filtered = useMemo(() => {
    return snapshots.filter((snap) => {
      if (systemFilter && snap.subject_id !== systemFilter) return false;
      if (bandFilter && snap.completeness_band !== bandFilter) return false;
      if (onlyHardStops && snap.hard_stops.length === 0) return false;
      return true;
    });
  }, [snapshots, systemFilter, bandFilter, onlyHardStops]);

  const toggleExpanded = (systemId: string) => {
    setExpandedSystems((prev) => ({ ...prev, [systemId]: !prev[systemId] }));
  };

  return (
    <div className="space-y-8">
      {/* Rubric Definition & Non-Conflation Contract */}
      <section
        aria-labelledby="rubric-heading"
        className="space-y-3 rounded-[4px] border border-line bg-surface p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="rubric-heading" className="font-display text-lg font-semibold text-ink">
            Versioned Coverage Rubric · <span className="text-accent-ink">{rubric.rubric_version}</span>
          </h2>
          <span className="font-mono text-xs text-ink-3">
            Reference cut-off: {rubric.data_cutoff} · {rubric.dimensions.length} Dimensions
          </span>
        </div>
        <p className="text-sm leading-relaxed text-ink-2">
          <strong className="text-ink">Formula: </strong>
          {rubric.formula_description}
        </p>
        <p className="rounded-[4px] border border-accent-line/30 bg-accent-tint-2 p-3 text-sm leading-relaxed text-ink">
          <strong className="text-accent-ink">Rubric Limitations &amp; Anti-Reductionism Rule: </strong>
          {rubric.limitations_note}
        </p>
      </section>

      {/* Filter Controls */}
      <section
        aria-label="Filter coverage snapshots"
        className="flex flex-wrap items-end justify-between gap-4 rounded-[4px] border border-line bg-surface p-4"
      >
        <div className="flex w-full flex-wrap items-end gap-4 lg:w-auto">
          <div className="w-full min-w-0 space-y-1 sm:w-auto">
            <label htmlFor="coverage-system" className="block font-mono text-xs text-ink-2">
              Verified System
            </label>
            <select
              id="coverage-system"
              value={systemFilter}
              onChange={(e) => {
                const next = e.target.value;
                setSystemFilter(next);
                if (next) {
                  setExpandedSystems((prev) => ({ ...prev, [next]: true }));
                }
              }}
              className="w-full max-w-full rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent-line focus:outline-none sm:w-auto"
            >
              <option value="">All Systems ({snapshots.length})</option>
              {snapshots.map((s) => (
                <option key={s.subject_id} value={s.subject_id}>
                  {s.subject_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="coverage-band" className="block font-mono text-xs text-ink-2">
              Completeness Band
            </label>
            <select
              id="coverage-band"
              value={bandFilter}
              onChange={(e) => setBandFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink focus:border-accent-line focus:outline-none"
            >
              <option value="">All Bands</option>
              <option value="substantial">Substantial Coverage</option>
              <option value="moderate">Moderate Coverage</option>
              <option value="limited">Limited Coverage</option>
              <option value="insufficient">Insufficient Coverage</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pb-2 font-mono text-xs text-ink">
            <input
              type="checkbox"
              checked={onlyHardStops}
              onChange={(e) => setOnlyHardStops(e.target.checked)}
              className="h-4 w-4 accent-accent-edge"
            />
            <span>Only systems with active hard-stops</span>
          </label>
        </div>

        <p className="font-mono text-xs text-ink-3">
          Showing <span className="font-semibold text-ink">{filtered.length}</span> of{" "}
          {snapshots.length} snapshots
        </p>
      </section>

      {/* Snapshots Grid */}
      <PhoneFirstSet className="space-y-6" total={filtered.length} firstSet={PHONE_FIRST_SET} noun="systems">
        {filtered.map((snap, index) => {
          const isExpanded = Boolean(expandedSystems[snap.subject_id] || filtered.length === 1);
          const pct = Math.round(snap.numeric_ratio * 100);

          return (
            <article
              key={snap.snapshot_id}
              {...phoneExtra(index, PHONE_FIRST_SET)}
              className="space-y-4 rounded-[4px] border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span
                      className={`rounded-[4px] border px-2.5 py-0.5 font-semibold ${getBandClasses(snap.completeness_band)}`}
                    >
                      {formatCompletenessBandLabel(snap.completeness_band)} ({pct}%)
                    </span>
                    <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-3">
                      {formatProgrammeStatus(snap.programme_status)}
                    </span>
                    <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-3">
                      {snap.snapshot_id}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    <Link href={`/systems/${snap.subject_slug}`} className="hover:text-accent-ink">
                      {snap.subject_name}
                    </Link>
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/systems/${snap.subject_slug}`}
                    className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
                  >
                    Open Dossier
                  </Link>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(snap.subject_id)}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-edge bg-canvas px-3 py-1.5 font-mono text-xs font-medium text-accent-ink hover:bg-accent-tint"
                  >
                    <span>{isExpanded ? "Hide 14-Dimension Matrix" : "Show 14-Dimension Matrix"}</span>
                    {isExpanded ? (
                      <CaretUp size={13} weight="bold" aria-hidden="true" />
                    ) : (
                      <CaretDown size={13} weight="bold" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Four Separate Non-Conflated Dimensions */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[4px] border border-line bg-canvas p-3.5">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    1 · Completeness Band
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">
                    {pct}% ({snap.completeness_band})
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-3">
                    Denominator weight: {snap.applicable_denominator_weight} pts (N/A excluded)
                  </p>
                </div>

                <div className="rounded-[4px] border border-line bg-canvas p-3.5">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    2 · Evidence Confidence
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">
                    {snap.evidence_confidence.total_dedup_claims} dedup claims
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-2">
                    Official: {snap.evidence_confidence.officially_documented} · Corrob:{" "}
                    {snap.evidence_confidence.corroborated} · Rep: {snap.evidence_confidence.reported} ·
                    Disputed: {snap.evidence_confidence.claimed_disputed}
                  </p>
                </div>

                <div className="rounded-[4px] border border-line bg-canvas p-3.5">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    3 · Source Quality
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">
                    {snap.source_quality.primary_source_share_pct}% Tier-1 Share
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-2">
                    T1: {snap.source_quality.tier_1_sources} · T2–3: {snap.source_quality.tier_2_3_sources}{" "}
                    · T4+: {snap.source_quality.tier_4_plus_sources} ({snap.source_quality.unique_syndication_groups} groups)
                  </p>
                </div>

                <div className="rounded-[4px] border border-line bg-canvas p-3.5">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    4 · Audit Freshness
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">
                    {snap.freshness.last_reviewed_at} ({snap.freshness.status})
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-3">
                    Reviewer: {snap.freshness.reviewer} · {snap.freshness.days_since_cutoff}d vs cutoff
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-ink-2">{snap.explanation}</p>

              {/* Explicit Hard-Stops */}
              {snap.hard_stops.length > 0 && (
                <div
                  role="note"
                  className="space-y-1.5 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 p-3.5"
                >
                  <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-accent-ink">
                    <ShieldWarning size={15} weight="bold" aria-hidden="true" />
                    <span>Hard-Stop Audit Warnings ({snap.hard_stops.length})</span>
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink">
                    {snap.hard_stops.map((hs, idx) => (
                      <li key={idx}>{hs}</li>
                    ))}
                  </ul>
                  <p className="pt-1 font-mono text-xs">
                    <Link
                      href={`/conflicts?subject=${snap.subject_id}`}
                      className="text-accent-ink hover:underline"
                    >
                      Inspect linked conflicts for {snap.subject_name} →
                    </Link>
                  </p>
                </div>
              )}

              {/* Expandable 14-Dimension Matrix */}
              {isExpanded && (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`${snap.subject_name} 14-dimension coverage matrix`}
                  className="overflow-x-auto rounded-[4px] border border-line bg-canvas"
                >
                  <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface-3 font-mono text-xs uppercase tracking-wider text-ink-2">
                        <th className="px-3 py-2.5">Dimension</th>
                        <th className="px-3 py-2.5">Expected</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Dedup Claims</th>
                        <th className="px-3 py-2.5">Unique Sources</th>
                        <th className="px-3 py-2.5">Conflicts</th>
                        <th className="px-3 py-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {snap.dimension_results.map((dim) => (
                        <tr key={dim.dimension} className="align-top hover:bg-surface/60">
                          <td className="px-3 py-2.5 font-semibold text-ink">{dim.label}</td>
                          <td className="px-3 py-2.5 font-mono text-ink-3">
                            {dim.expected.replace(/_/g, " ")}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-block whitespace-nowrap rounded-[4px] border px-2 py-0.5 font-mono text-xs font-medium ${getDimensionStatusClasses(dim.status)}`}
                            >
                              {dim.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-ink">
                            {dim.approved_claim_ids.length}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-ink">
                            {dim.source_ids.length}
                          </td>
                          <td className="px-3 py-2.5 font-mono">
                            {dim.conflict_ids.length === 0 ? (
                              <span className="text-ink-3">0</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {dim.conflict_ids.map((cid) => (
                                  <Link
                                    key={cid}
                                    href={`/conflicts/${cid}`}
                                    className="whitespace-nowrap rounded-[4px] border border-accent-line/40 bg-accent-tint px-1.5 py-0.5 text-xs text-accent-ink hover:border-accent-line"
                                  >
                                    {cid}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-ink-2">{dim.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </PhoneFirstSet>
    </div>
  );
}
