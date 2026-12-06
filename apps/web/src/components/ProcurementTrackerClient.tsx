"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Info,
  Question,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  formatProcurementCostLabel,
  formatProcurementQuantityLabel,
  formatProcurementStatusLabel,
  formatSwimlaneLabel,
  KNOWN_CONFLICTS,
  PROCUREMENT_STAGE_DEFINITIONS,
} from "@/domain/invariants";
import type {
  ProcurementMilestoneStatus,
  ProcurementMilestoneView,
  ProcurementSwimlane,
  SamSystemRecord,
} from "@/domain/types";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

/** Milestones shown per swimlane on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 3;

const SWIMLANES: ProcurementSwimlane[] = [
  "development",
  "testing",
  "procurement",
  "production_delivery",
  "service_lifecycle",
];

type ProcurementViewMode = "swimlanes" | "table";

function statusToneClasses(status: ProcurementMilestoneStatus): string {
  if (status === "cancelled" || status === "disputed") {
    return "border-danger-line/60 bg-danger-tint text-danger-ink";
  }
  if (status === "delayed" || status === "planned" || status === "approved") {
    return "border-accent-edge/60 bg-accent-tint text-accent-ink";
  }
  if (status === "contracted") {
    return "border-info-line/50 bg-info-tint text-info-ink";
  }
  return "border-ok-line/50 bg-ok-tint text-ok-ink";
}

export function ProcurementTrackerClient({
  milestones,
  systems,
  initialSystemId = "",
}: {
  milestones: ProcurementMilestoneView[];
  systems: SamSystemRecord[];
  initialSystemId?: string;
}) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [systemFilter, setSystemFilter] = useState<string>(initialSystemId);
  const [swimlaneFilter, setSwimlaneFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<ProcurementViewMode>("swimlanes");
  const [definitionsOpen, setDefinitionsOpen] = useState<boolean>(false);

  const statusOptions = useMemo(
    () => Array.from(new Set(milestones.map((m) => m.milestone_status))).sort(),
    [milestones]
  );

  const filteredMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return milestones.filter((m) => {
      if (systemFilter && m.system_id !== systemFilter) return false;
      if (swimlaneFilter !== "all" && m.swimlane !== swimlaneFilter) return false;
      if (statusFilter !== "all" && m.milestone_status !== statusFilter) return false;
      if (q) {
        const hay = [
          m.title,
          m.summary,
          m.system_name,
          m.authority_org_name ?? "",
          ...m.supplier_orgs.map((o) => o.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [milestones, searchQuery, systemFilter, swimlaneFilter, statusFilter]);

  return (
    <div className="space-y-8">
      {/* Integrity Notice & Definitions Toggle */}
      <div className="rounded-[4px] border border-line bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-2">
            <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">
                Single-Source Projection Over Canonical Chronology · No Stage Summation
              </p>
              <p className="mt-1">
                Projected directly from audited timeline records. Ordered vs delivered vs audited
                quantities and nominal rupee sums across distinct fiscal years are never collapsed
                into combined counts or inflation-converted totals.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={definitionsOpen}
            onClick={() => setDefinitionsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-edge bg-accent-tint px-3 py-2 font-mono text-[13px] text-accent-ink transition hover:bg-accent hover:text-on-accent"
          >
            <Question size={15} weight="bold" aria-hidden="true" />
            <span>{definitionsOpen ? "Hide Event Definitions" : "Event Definitions"}</span>
          </button>
        </div>

        {definitionsOpen && (
          <div
            role="region"
            aria-label="Procurement Stage Definitions"
            className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {PROCUREMENT_STAGE_DEFINITIONS.map((def) => (
              <div
                key={def.term}
                className="rounded-[4px] border border-line bg-canvas p-3 text-[13px]"
              >
                <p className="font-mono font-semibold text-accent-ink">{def.term}</p>
                <p className="mt-1 leading-relaxed text-ink-2">{def.meaning}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters & View Switcher */}
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="proc-search"
            className="block font-mono text-[13px] text-ink-3"
          >
            Search Milestones or Agencies
          </label>
          <input
            id="proc-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="BEL, ADTL, Trishul, squadron..."
            className="w-full rounded-[4px] border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
          />
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="proc-system-select"
            className="block font-mono text-[13px] text-ink-3"
          >
            SAM System
          </label>
          <select
            id="proc-system-select"
            value={systemFilter}
            onChange={(e) => setSystemFilter(e.target.value)}
            className="w-full rounded-[4px] border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="">All Systems</option>
            {systems.map((s) => (
              <option key={s.system_id} value={s.system_id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <label
            htmlFor="proc-swimlane-select"
            className="block font-mono text-[13px] text-ink-3"
          >
            Swimlane
          </label>
          <select
            id="proc-swimlane-select"
            value={swimlaneFilter}
            onChange={(e) => setSwimlaneFilter(e.target.value)}
            className="w-full rounded-[4px] border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Swimlanes</option>
            {SWIMLANES.map((sw) => (
              <option key={sw} value={sw}>
                {formatSwimlaneLabel(sw)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <label
            htmlFor="proc-status-select"
            className="block font-mono text-[13px] text-ink-3"
          >
            Milestone Status
          </label>
          <select
            id="proc-status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-[4px] border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Statuses</option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {formatProcurementStatusLabel(st)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 lg:col-span-2 lg:justify-end" role="tablist" aria-label="Procurement display mode">
          {(
            [
              { id: "swimlanes", label: "Swimlanes" },
              { id: "table", label: "Ledger Table" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={viewMode === mode.id}
              onClick={() => setViewMode(mode.id)}
              className={`rounded-[4px] border px-3 py-2 font-mono text-[13px] ${ viewMode === mode.id ? "border-accent-edge bg-accent font-semibold text-on-accent" : "border-line bg-canvas text-ink-2 hover:border-line-strong" }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Swimlanes vs Accessible Ledger Table */}
      {filteredMilestones.length === 0 ? (
        <div className="rounded-[4px] border border-line bg-surface p-6 text-sm text-ink-2">
          No milestones match the active procurement filters.
        </div>
      ) : viewMode === "swimlanes" ? (
        <div className="space-y-8">
          <nav aria-label="Jump to swimlane" className="flex flex-wrap gap-2">
            {SWIMLANES.map((lane) => {
              const count = filteredMilestones.filter((m) => m.swimlane === lane).length;
              if (count === 0) return null;
              return (
                <a
                  key={lane}
                  href={`#lane-${lane}`}
                  className="rounded-[4px] border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink-2 transition hover:border-accent-line hover:text-accent-ink"
                >
                  {formatSwimlaneLabel(lane)} ({count})
                </a>
              );
            })}
          </nav>
          {SWIMLANES.map((lane) => {
            const items = filteredMilestones.filter((m) => m.swimlane === lane);
            if (items.length === 0) return null;
            return (
              <section key={lane} aria-labelledby={`lane-${lane}`} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-line pb-2">
                  <h2 id={`lane-${lane}`} className="scroll-mt-28 font-display text-lg font-bold text-ink">
                    {formatSwimlaneLabel(lane)}
                  </h2>
                  <span className="font-mono text-[13px] text-accent-ink">
                    {items.length} milestone(s)
                  </span>
                </div>

                <PhoneFirstSet
                  className="grid grid-cols-1 gap-4 lg:grid-cols-2"
                  total={items.length}
                  firstSet={PHONE_FIRST_SET}
                  noun={`${formatSwimlaneLabel(lane).toLowerCase()} milestones`}
                >
                  {items.map((m, index) => (
                    <article
                      key={m.event_id}
                      {...phoneExtra(index, PHONE_FIRST_SET)}
                      className="atlas-hover-card space-y-3 rounded-[4px] border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[13px]">
                        <span className={`rounded-[4px] border px-2 py-0.5 ${statusToneClasses(m.milestone_status)}`}>
                          {formatProcurementStatusLabel(m.milestone_status)}
                        </span>
                        <span className="text-ink-3">
                          Event: {m.event_date} ({m.date_precision})
                          {m.publication_date ? ` · Disclosed: ${m.publication_date}` : ""}
                        </span>
                      </div>

                      <div>
                        <Link
                          href={`/systems/${m.system_slug}`}
                          className="font-mono text-[13px] text-accent-ink hover:underline"
                        >
                          {m.system_name}
                        </Link>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-ink">
                          {m.title}
                        </h3>
                      </div>

                      <p className="text-[13px] leading-relaxed text-ink-2">{m.summary}</p>

                      {(m.quantity || m.cost) && (
                        <div className="space-y-1 rounded-[4px] border border-line bg-canvas p-3 text-[13px]">
                          {m.quantity && (
                            <p className="text-ink">
                              <span className="font-mono text-ink-3">Quantity: </span>
                              {formatProcurementQuantityLabel(m.quantity)}
                            </p>
                          )}
                          {m.cost && (
                            <p className="text-ink">
                              <span className="font-mono text-ink-3">Nominal Cost: </span>
                              {formatProcurementCostLabel(m.cost)}
                              <span className="mt-0.5 block text-[13px] text-ink-3">
                                Scope: {m.cost.scope_note}
                              </span>
                            </p>
                          )}
                        </div>
                      )}

                      {m.conflict_ids && m.conflict_ids.length > 0 && (
                        <div className="space-y-1">
                          {m.conflict_ids.map((cid) => (
                            <div
                              key={cid}
                              className="flex items-start gap-1.5 rounded-[4px] border border-accent-edge/40 bg-accent-tint/40 px-2.5 py-1.5 text-[13px] text-accent-ink"
                            >
                              <WarningCircle size={14} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                              <span>
                                {cid}: {KNOWN_CONFLICTS[cid]?.title ?? "Documented discrepancy"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 font-mono text-[13px]">
                        <div className="flex flex-wrap gap-2">
                          {m.supplier_orgs.map((org) => (
                            <Link
                              key={org.org_id}
                              href={`/organisations/${org.slug}`}
                              className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2 hover:border-accent-line hover:text-accent-ink"
                            >
                              {org.name}
                            </Link>
                          ))}
                        </div>
                        <Link
                          href={`/timeline?highlight=${m.event_id}`}
                          className="text-accent-ink hover:underline"
                        >
                          Timeline Record -&gt;
                        </Link>
                      </div>
                    </article>
                  ))}
                </PhoneFirstSet>
              </section>
            );
          })}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Procurement milestones chronological table"
          className="overflow-x-auto rounded-[4px] border border-line bg-surface focus:outline-2 focus:outline-accent-line"
        >
          <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-line font-mono text-[13px] uppercase text-ink-3">
                <th className="p-3">Date</th>
                <th className="p-3">System</th>
                <th className="p-3">Swimlane</th>
                <th className="p-3">Status</th>
                <th className="p-3">Milestone</th>
                <th className="p-3">Qualified Quantity / Nominal Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredMilestones.map((m) => (
                <tr key={m.event_id} className="hover:bg-surface-2/70">
                  <td className="p-3 font-mono text-accent-ink">{m.event_date}</td>
                  <td className="p-3">
                    <Link href={`/systems/${m.system_slug}`} className="text-ink hover:text-accent-ink">
                      {m.system_name}
                    </Link>
                  </td>
                  <td className="p-3 text-ink-2">{formatSwimlaneLabel(m.swimlane)}</td>
                  <td className="p-3 font-mono">{formatProcurementStatusLabel(m.milestone_status)}</td>
                  <td className="p-3 text-ink">{m.title}</td>
                  <td className="p-3 text-ink-2">
                    {m.quantity ? formatProcurementQuantityLabel(m.quantity) : ""}
                    {m.quantity && m.cost ? " | " : ""}
                    {m.cost ? formatProcurementCostLabel(m.cost) : ""}
                    {!m.quantity && !m.cost ? "Qualitative milestone" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
