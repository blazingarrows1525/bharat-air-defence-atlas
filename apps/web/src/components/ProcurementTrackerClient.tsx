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
    return "border-[#EF4444]/60 bg-[#2B1418] text-[#FCA5A5]";
  }
  if (status === "delayed" || status === "planned" || status === "approved") {
    return "border-[#E08E36]/60 bg-[#2A1F12] text-[#F3AE5C]";
  }
  if (status === "contracted") {
    return "border-[#38BDF8]/50 bg-[#0F2430] text-[#7DD3FC]";
  }
  return "border-[#10B981]/50 bg-[#12261F] text-[#6EE7B7]";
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
      <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#B0BEC5]">
            <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F1F5F9]">
                Single-Source Projection Over Canonical Chronology · No Stage Summation (Section 17.2A)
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
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E08E36] bg-[#2A1F12] px-3 py-2 font-mono text-xs text-[#F3AE5C] transition hover:bg-[#E08E36] hover:text-[#0B1016]"
          >
            <Question size={15} weight="bold" aria-hidden="true" />
            <span>{definitionsOpen ? "Hide Event Definitions" : "Event Definitions"}</span>
          </button>
        </div>

        {definitionsOpen && (
          <div
            role="region"
            aria-label="Procurement Stage Definitions"
            className="mt-4 grid grid-cols-1 gap-3 border-t border-[#263244] pt-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {PROCUREMENT_STAGE_DEFINITIONS.map((def) => (
              <div
                key={def.term}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-xs"
              >
                <p className="font-mono font-semibold text-[#F3AE5C]">{def.term}</p>
                <p className="mt-1 leading-relaxed text-[#B0BEC5]">{def.meaning}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters & View Switcher */}
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="proc-search"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Search Milestones or Agencies
          </label>
          <input
            id="proc-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="BEL, ADTL, Trishul, squadron..."
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] placeholder:text-[#8FA1B3]"
          />
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="proc-system-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            SAM System
          </label>
          <select
            id="proc-system-select"
            value={systemFilter}
            onChange={(e) => setSystemFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Swimlane
          </label>
          <select
            id="proc-swimlane-select"
            value={swimlaneFilter}
            onChange={(e) => setSwimlaneFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Milestone Status
          </label>
          <select
            id="proc-status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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
              className={`rounded-[4px] border px-3 py-2 font-mono text-xs ${
                viewMode === mode.id
                  ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                  : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Swimlanes vs Accessible Ledger Table */}
      {filteredMilestones.length === 0 ? (
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
          No milestones match the active procurement filters.
        </div>
      ) : viewMode === "swimlanes" ? (
        <div className="space-y-8">
          {SWIMLANES.map((lane) => {
            const items = filteredMilestones.filter((m) => m.swimlane === lane);
            if (items.length === 0) return null;
            return (
              <section key={lane} aria-labelledby={`lane-${lane}`} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-[#263244] pb-2">
                  <h2 id={`lane-${lane}`} className="font-display text-lg font-bold text-[#F1F5F9]">
                    {formatSwimlaneLabel(lane)}
                  </h2>
                  <span className="font-mono text-xs text-[#F3AE5C]">
                    {items.length} milestone(s)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {items.map((m) => (
                    <article
                      key={m.event_id}
                      className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className={`rounded-[4px] border px-2 py-0.5 ${statusToneClasses(m.milestone_status)}`}>
                          {formatProcurementStatusLabel(m.milestone_status)}
                        </span>
                        <span className="text-[#8FA1B3]">
                          Event: {m.event_date} ({m.date_precision})
                          {m.publication_date ? ` · Disclosed: ${m.publication_date}` : ""}
                        </span>
                      </div>

                      <div>
                        <Link
                          href={`/systems/${m.system_slug}`}
                          className="font-mono text-xs text-[#F3AE5C] hover:underline"
                        >
                          {m.system_name}
                        </Link>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-[#F1F5F9]">
                          {m.title}
                        </h3>
                      </div>

                      <p className="text-xs leading-relaxed text-[#B0BEC5]">{m.summary}</p>

                      {(m.quantity || m.cost) && (
                        <div className="space-y-1 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-xs">
                          {m.quantity && (
                            <p className="text-[#F1F5F9]">
                              <span className="font-mono text-[#8FA1B3]">Quantity: </span>
                              {formatProcurementQuantityLabel(m.quantity)}
                            </p>
                          )}
                          {m.cost && (
                            <p className="text-[#F1F5F9]">
                              <span className="font-mono text-[#8FA1B3]">Nominal Cost: </span>
                              {formatProcurementCostLabel(m.cost)}
                              <span className="mt-0.5 block text-[11px] text-[#8FA1B3]">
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
                              className="flex items-start gap-1.5 rounded-[4px] border border-[#E08E36]/40 bg-[#2A1F12]/40 px-2.5 py-1.5 text-[11px] text-[#F3AE5C]"
                            >
                              <WarningCircle size={14} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                              <span>
                                {cid}: {KNOWN_CONFLICTS[cid]?.title ?? "Documented discrepancy"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263244] pt-2.5 font-mono text-[11px]">
                        <div className="flex flex-wrap gap-2">
                          {m.supplier_orgs.map((org) => (
                            <Link
                              key={org.org_id}
                              href={`/organisations/${org.slug}`}
                              className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5] hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
                            >
                              {org.name}
                            </Link>
                          ))}
                        </div>
                        <Link
                          href={`/timeline?highlight=${m.event_id}`}
                          className="text-[#F3AE5C] hover:underline"
                        >
                          Timeline Record -&gt;
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Procurement milestones chronological table"
          className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#121923] focus:outline-2 focus:outline-[#F3AE5C]"
        >
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#263244] font-mono text-[11px] uppercase text-[#8FA1B3]">
                <th className="p-3">Date</th>
                <th className="p-3">System</th>
                <th className="p-3">Swimlane</th>
                <th className="p-3">Status</th>
                <th className="p-3">Milestone</th>
                <th className="p-3">Qualified Quantity / Nominal Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263244]">
              {filteredMilestones.map((m) => (
                <tr key={m.event_id} className="hover:bg-[#172130]/70">
                  <td className="p-3 font-mono text-[#F3AE5C]">{m.event_date}</td>
                  <td className="p-3">
                    <Link href={`/systems/${m.system_slug}`} className="text-[#F1F5F9] hover:text-[#F3AE5C]">
                      {m.system_name}
                    </Link>
                  </td>
                  <td className="p-3 text-[#B0BEC5]">{formatSwimlaneLabel(m.swimlane)}</td>
                  <td className="p-3 font-mono">{formatProcurementStatusLabel(m.milestone_status)}</td>
                  <td className="p-3 text-[#F1F5F9]">{m.title}</td>
                  <td className="p-3 text-[#B0BEC5]">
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
