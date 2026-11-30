"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ShieldWarning } from "@phosphor-icons/react";
import {
  formatHeatmapCellStateLabel,
  formatResearchGapTypeLabel,
} from "@/domain/invariants";
import type {
  CountryProfileRecord,
  CoverageHeatmapCell,
  CoverageUniverseRecord,
  HeatmapCellState,
  ResearchGapRecord,
} from "@/domain/types";

function getCellStyle(state: HeatmapCellState): string {
  switch (state) {
    case "verified":
      return "border-emerald-500/40 bg-emerald-950/60 text-emerald-200 hover:border-emerald-300";
    case "candidate_only":
      return "border-sky-400/40 bg-sky-950/60 text-sky-200 hover:border-sky-300";
    case "gap_documented":
      return "border-accent-line/50 bg-accent-tint text-accent-ink hover:border-accent-line";
    case "no_known_candidate":
    default:
      return "border-line bg-canvas text-ink-3 hover:border-line-strong";
  }
}

export function ResearchGapsClient({
  coverageUniverse,
  countries,
  gaps,
  countryByDecade,
  categoryByDecade,
}: {
  coverageUniverse: CoverageUniverseRecord;
  countries: CountryProfileRecord[];
  gaps: ResearchGapRecord[];
  countryByDecade: CoverageHeatmapCell[];
  categoryByDecade: CoverageHeatmapCell[];
}) {
  const [matrixMode, setMatrixMode] = useState<"country" | "category">("country");
  const [selectedCell, setSelectedCell] = useState<CoverageHeatmapCell | null>(
    () => countryByDecade.find((c) => c.verified_count > 0) ?? countryByDecade[0] ?? null
  );
  const [countryFilter, setCountryFilter] = useState("");
  const [gapTypeFilter, setGapTypeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const activeCells = matrixMode === "country" ? countryByDecade : categoryByDecade;
  const rows = useMemo(() => {
    const map = new Map<string, { key: string; label: string; cells: CoverageHeatmapCell[] }>();
    for (const c of activeCells) {
      const existing = map.get(c.row_key) ?? { key: c.row_key, label: c.row_label, cells: [] };
      existing.cells.push(c);
      map.set(c.row_key, existing);
    }
    return Array.from(map.values());
  }, [activeCells]);

  const filteredGaps = useMemo(() => {
    return gaps.filter((g) => {
      if (countryFilter && g.country_id !== countryFilter) return false;
      if (gapTypeFilter && g.gap_type !== gapTypeFilter) return false;
      if (priorityFilter && g.priority_tier !== priorityFilter) return false;
      return true;
    });
  }, [gaps, countryFilter, gapTypeFilter, priorityFilter]);

  const gapTypes = useMemo(() => Array.from(new Set(gaps.map((g) => g.gap_type))), [gaps]);

  return (
    <div className="space-y-8">
      {/* CoverageUniverse Denominator & Anti-Absence Disclaimer */}
      <section
        aria-labelledby="universe-heading"
        className="space-y-3 rounded-[4px] border border-line bg-surface p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="universe-heading" className="font-display text-lg font-semibold text-ink">
            CoverageUniverse Definition ·{" "}
            <span className="text-accent-ink">{coverageUniverse.version}</span>
          </h2>
          <span className="font-mono text-xs text-ink-3">
            ID: {coverageUniverse.coverage_universe_id} · Candidate Register v
            {coverageUniverse.candidate_register_version} · Cut-off {coverageUniverse.data_cutoff}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-ink-2">{coverageUniverse.scope_note}</p>
        <p className="flex items-start gap-2 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 p-3 text-xs leading-relaxed text-ink">
          <ShieldWarning size={16} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
          <span>
            <strong className="text-accent-ink">Semantic Rule (Unknown !== Zero): </strong>
            This heatmap measures atlas research coverage across planned batches only. Blank or
            unresearched slots explicitly signify incomplete documentation—never proof of absence or
            air-defence capability.
          </span>
        </p>
      </section>

      {/* Matrix Mode Switcher + Legend */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Heatmap axis selector" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={matrixMode === "country"}
              onClick={() => {
                setMatrixMode("country");
                setSelectedCell(countryByDecade.find((c) => c.verified_count > 0) ?? null);
              }}
              className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${
                matrixMode === "country"
                  ? "border-accent-edge bg-accent font-semibold text-on-accent"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong"
              }`}
            >
              Country × Decade Heatmap ({countries.length} × {coverageUniverse.decades.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={matrixMode === "category"}
              onClick={() => {
                setMatrixMode("category");
                setSelectedCell(categoryByDecade.find((c) => c.verified_count > 0) ?? null);
              }}
              className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs ${
                matrixMode === "category"
                  ? "border-accent-edge bg-accent font-semibold text-on-accent"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong"
              }`}
            >
              Category × Decade Heatmap ({coverageUniverse.categories.length} ×{" "}
              {coverageUniverse.decades.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/60 px-2 py-0.5 text-emerald-200">
              V = Verified
            </span>
            <span className="rounded-[4px] border border-sky-400/40 bg-sky-950/60 px-2 py-0.5 text-sky-200">
              C = Candidate Queued
            </span>
            <span className="rounded-[4px] border border-accent-line/50 bg-accent-tint px-2 py-0.5 text-accent-ink">
              G = Gap Logged
            </span>
            <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-3">
              — = No Known Record
            </span>
          </div>
        </div>

        {/* Accessible Scrollable Matrix Table */}
        <div
          tabIndex={0}
          role="region"
          aria-label={
            matrixMode === "country"
              ? "Country by decade research coverage matrix"
              : "Category by decade research coverage matrix"
          }
          className="relative overflow-x-auto rounded-[4px] border border-line bg-surface"
        >
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-3 font-mono text-[11px] uppercase tracking-wider text-ink-2">
                <th className="px-3 py-2.5">
                  {matrixMode === "country" ? "Country" : "SAM Taxonomy Category"}
                </th>
                {coverageUniverse.decades.map((dec) => (
                  <th key={dec} className="px-2 py-2.5 text-center">
                    {dec}s
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.map((row) => (
                <tr key={row.key}>
                  <td className="px-3 py-2.5 font-semibold text-ink">{row.label}</td>
                  {coverageUniverse.decades.map((dec) => {
                    const cell = row.cells.find((c) => c.decade === dec);
                    if (!cell) return <td key={dec} className="px-2 py-2" />;
                    const isActive =
                      selectedCell?.row_key === cell.row_key && selectedCell?.decade === cell.decade;
                    const badgeToken =
                      cell.verified_count > 0
                        ? `${cell.verified_count}V`
                        : cell.candidate_count > 0
                        ? `${cell.candidate_count}C`
                        : cell.gap_count > 0
                        ? `${cell.gap_count}G`
                        : null;
                    const srSummary = `${cell.row_label} ${cell.decade}s: ${cell.verified_count} verified, ${cell.candidate_count} candidates, ${cell.gap_count} gaps`;
                    return (
                      <td key={dec} className="px-1.5 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedCell(cell)}
                          aria-label={badgeToken ? `${badgeToken} (${srSummary})` : srSummary}
                          className={`relative w-full rounded-[4px] border px-2 py-1.5 font-mono text-[11px] ${getCellStyle(cell.cell_state)} ${
                            isActive ? "ring-2 ring-accent-line" : ""
                          }`}
                        >
                          {badgeToken ? badgeToken : <span aria-hidden="true">—</span>}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Cell Inspector */}
        {selectedCell && (
          <div
            role="region"
            aria-label="Selected heatmap cell provenance"
            className="space-y-2 rounded-[4px] border border-line bg-canvas p-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span className="font-semibold text-accent-ink">
                {selectedCell.row_label} · {selectedCell.decade}s ·{" "}
                {formatHeatmapCellStateLabel(selectedCell.cell_state)}
              </span>
              <span className="text-ink-3">{selectedCell.denominator_note}</span>
            </div>
            <p className="text-ink-2">
              Verified systems: <strong className="text-ink">{selectedCell.verified_count}</strong>{" "}
              · Unverified candidates queued:{" "}
              <strong className="text-ink">{selectedCell.candidate_count}</strong> · Logged gaps:{" "}
              <strong className="text-ink">{selectedCell.gap_count}</strong>
            </p>
            {selectedCell.verified_system_slugs.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {selectedCell.verified_system_slugs.map((slug) => (
                  <Link
                    key={slug}
                    href={`/systems/${slug}`}
                    className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-0.5 font-mono text-[11px] text-emerald-200 hover:border-emerald-300"
                  >
                    /systems/{slug}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Filterable ResearchGap Reason Code Register */}
      <section aria-labelledby="gap-register-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="gap-register-heading" className="font-display text-xl font-bold text-ink">
            Documented ResearchGap Register ({filteredGaps.length} of {gaps.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter gaps by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink"
            >
              <option value="">All Countries</option>
              {countries.map((c) => (
                <option key={c.country_id} value={c.country_id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter gaps by reason code"
              value={gapTypeFilter}
              onChange={(e) => setGapTypeFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink"
            >
              <option value="">All Reason Codes</option>
              {gapTypes.map((gt) => (
                <option key={gt} value={gt}>
                  {formatResearchGapTypeLabel(gt)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter gaps by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink"
            >
              <option value="">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredGaps.map((gap) => (
            <article
              key={gap.gap_id}
              className="space-y-2 rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-semibold text-accent-ink">{gap.gap_id}</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2 py-0.5 text-accent-ink">
                    {formatResearchGapTypeLabel(gap.gap_type)}
                  </span>
                  <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2">
                    {gap.priority_tier} priority
                  </span>
                </div>
              </div>
              <h3 className="font-display text-sm font-semibold text-ink">{gap.domain}</h3>
              <p className="text-xs leading-relaxed text-ink-2">{gap.description}</p>
              <p className="font-mono text-[11px] text-ink-3">
                Batch: {gap.batch_status} · Reviewed: {gap.last_reviewed_at}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
