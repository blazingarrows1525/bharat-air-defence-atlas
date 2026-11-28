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

function getBandClasses(band: EvidenceCoverageSnapshot["completeness_band"]): string {
  switch (band) {
    case "substantial":
      return "border-emerald-500/40 bg-emerald-950/60 text-emerald-300";
    case "moderate":
      return "border-sky-400/40 bg-sky-950/60 text-sky-300";
    case "limited":
      return "border-[#F3AE5C]/50 bg-[#2A1F12] text-[#F3AE5C]";
    case "insufficient":
    default:
      return "border-rose-400/50 bg-rose-950/60 text-rose-300";
  }
}

function getDimensionStatusClasses(status: CoverageDimensionStatus): string {
  switch (status) {
    case "covered":
      return "border-emerald-500/40 bg-emerald-950/50 text-emerald-300";
    case "partial":
      return "border-sky-400/40 bg-sky-950/50 text-sky-300";
    case "conflicted":
      return "border-rose-400/40 bg-rose-950/50 text-rose-300";
    case "missing":
      return "border-[#F3AE5C]/40 bg-[#2A1F12] text-[#F3AE5C]";
    case "not_applicable":
    default:
      return "border-slate-500/40 bg-slate-900 text-slate-300";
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
        className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="rubric-heading" className="font-display text-lg font-semibold text-[#F1F5F9]">
            Versioned Coverage Rubric · <span className="text-[#F3AE5C]">{rubric.rubric_version}</span>
          </h2>
          <span className="font-mono text-xs text-[#8FA1B3]">
            Reference cut-off: {rubric.data_cutoff} · {rubric.dimensions.length} Dimensions
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#B0BEC5]">
          <strong className="text-[#F1F5F9]">Formula: </strong>
          {rubric.formula_description}
        </p>
        <p className="rounded-[4px] border border-[#F3AE5C]/30 bg-[#17120B] p-3 text-xs leading-relaxed text-[#F1F5F9]">
          <strong className="text-[#F3AE5C]">Rubric Limitations &amp; Anti-Reductionism Rule: </strong>
          {rubric.limitations_note}
        </p>
      </section>

      {/* Filter Controls */}
      <section
        aria-label="Filter coverage snapshots"
        className="flex flex-wrap items-end justify-between gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4"
      >
        <div className="flex w-full flex-wrap items-end gap-4 lg:w-auto">
          <div className="w-full min-w-0 space-y-1 sm:w-auto">
            <label htmlFor="coverage-system" className="block font-mono text-xs text-[#B0BEC5]">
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
              className="w-full max-w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#F3AE5C] focus:outline-none sm:w-auto"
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
            <label htmlFor="coverage-band" className="block font-mono text-xs text-[#B0BEC5]">
              Completeness Band
            </label>
            <select
              id="coverage-band"
              value={bandFilter}
              onChange={(e) => setBandFilter(e.target.value)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#F3AE5C] focus:outline-none"
            >
              <option value="">All Bands</option>
              <option value="substantial">Substantial Coverage</option>
              <option value="moderate">Moderate Coverage</option>
              <option value="limited">Limited Coverage</option>
              <option value="insufficient">Insufficient Coverage</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pb-2 font-mono text-xs text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={onlyHardStops}
              onChange={(e) => setOnlyHardStops(e.target.checked)}
              className="h-4 w-4 accent-[#E08E36]"
            />
            <span>Only systems with active hard-stops</span>
          </label>
        </div>

        <p className="font-mono text-xs text-[#8FA1B3]">
          Showing <span className="font-semibold text-[#F1F5F9]">{filtered.length}</span> of{" "}
          {snapshots.length} snapshots
        </p>
      </section>

      {/* Snapshots Grid */}
      <div className="space-y-6">
        {filtered.map((snap) => {
          const isExpanded = Boolean(expandedSystems[snap.subject_id] || filtered.length === 1);
          const pct = Math.round(snap.numeric_ratio * 100);

          return (
            <article
              key={snap.snapshot_id}
              className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span
                      className={`rounded-[4px] border px-2.5 py-0.5 font-semibold ${getBandClasses(snap.completeness_band)}`}
                    >
                      {formatCompletenessBandLabel(snap.completeness_band)} ({pct}%)
                    </span>
                    <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#8FA1B3]">
                      {snap.programme_status.replace(/_/g, " ")}
                    </span>
                    <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#8FA1B3]">
                      {snap.snapshot_id}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                    <Link href={`/systems/${snap.subject_slug}`} className="hover:text-[#F3AE5C]">
                      {snap.subject_name}
                    </Link>
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/systems/${snap.subject_slug}`}
                    className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
                  >
                    Open Dossier
                  </Link>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(snap.subject_id)}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E08E36] bg-[#0B1016] px-3 py-1.5 font-mono text-xs font-medium text-[#F3AE5C] hover:bg-[#2A1F12]"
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
                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    1 · Completeness Band
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#F1F5F9]">
                    {pct}% ({snap.completeness_band})
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#8FA1B3]">
                    Denominator weight: {snap.applicable_denominator_weight} pts (N/A excluded)
                  </p>
                </div>

                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    2 · Evidence Confidence
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#F1F5F9]">
                    {snap.evidence_confidence.total_dedup_claims} dedup claims
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#B0BEC5]">
                    Official: {snap.evidence_confidence.officially_documented} · Corrob:{" "}
                    {snap.evidence_confidence.corroborated} · Rep: {snap.evidence_confidence.reported} ·
                    Disputed: {snap.evidence_confidence.claimed_disputed}
                  </p>
                </div>

                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    3 · Source Quality
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#F1F5F9]">
                    {snap.source_quality.primary_source_share_pct}% Tier-1 Share
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#B0BEC5]">
                    T1: {snap.source_quality.tier_1_sources} · T2–3: {snap.source_quality.tier_2_3_sources}{" "}
                    · T4+: {snap.source_quality.tier_4_plus_sources} ({snap.source_quality.unique_syndication_groups} groups)
                  </p>
                </div>

                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    4 · Audit Freshness
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#F1F5F9]">
                    {snap.freshness.last_reviewed_at} ({snap.freshness.status})
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#8FA1B3]">
                    Reviewer: {snap.freshness.reviewer} · {snap.freshness.days_since_cutoff}d vs cutoff
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#B0BEC5]">{snap.explanation}</p>

              {/* Explicit Hard-Stops */}
              {snap.hard_stops.length > 0 && (
                <div
                  role="note"
                  className="space-y-1.5 rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-3.5"
                >
                  <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#F3AE5C]">
                    <ShieldWarning size={15} weight="bold" aria-hidden="true" />
                    <span>Hard-Stop Audit Warnings ({snap.hard_stops.length})</span>
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-[#F1F5F9]">
                    {snap.hard_stops.map((hs, idx) => (
                      <li key={idx}>{hs}</li>
                    ))}
                  </ul>
                  <p className="pt-1 font-mono text-[11px]">
                    <Link
                      href={`/conflicts?subject=${snap.subject_id}`}
                      className="text-[#F3AE5C] hover:underline"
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
                  className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#0B1016]"
                >
                  <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#263244] bg-[#141D29] font-mono text-[11px] uppercase tracking-wider text-[#B0BEC5]">
                        <th className="px-3 py-2.5">Dimension</th>
                        <th className="px-3 py-2.5">Expected</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Dedup Claims</th>
                        <th className="px-3 py-2.5">Unique Sources</th>
                        <th className="px-3 py-2.5">Conflicts</th>
                        <th className="px-3 py-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E293B]">
                      {snap.dimension_results.map((dim) => (
                        <tr key={dim.dimension} className="align-top hover:bg-[#121923]/60">
                          <td className="px-3 py-2.5 font-semibold text-[#F1F5F9]">{dim.label}</td>
                          <td className="px-3 py-2.5 font-mono text-[#8FA1B3]">
                            {dim.expected.replace(/_/g, " ")}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-block whitespace-nowrap rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-medium ${getDimensionStatusClasses(dim.status)}`}
                            >
                              {dim.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[#F1F5F9]">
                            {dim.approved_claim_ids.length}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[#F1F5F9]">
                            {dim.source_ids.length}
                          </td>
                          <td className="px-3 py-2.5 font-mono">
                            {dim.conflict_ids.length === 0 ? (
                              <span className="text-[#8FA1B3]">0</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {dim.conflict_ids.map((cid) => (
                                  <Link
                                    key={cid}
                                    href={`/conflicts/${cid}`}
                                    className="whitespace-nowrap rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-1.5 py-0.5 text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C]"
                                  >
                                    {cid}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-[#B0BEC5]">{dim.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
