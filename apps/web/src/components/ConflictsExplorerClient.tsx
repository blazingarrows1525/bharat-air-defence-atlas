"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Scales, WarningCircle } from "@phosphor-icons/react";
import {
  formatConflictStatusLabel,
  formatConflictTypeLabel,
} from "@/domain/invariants";
import type {
  SamSystemRecord,
  SourceConflictRecord,
  SourceConflictStatus,
  SourceConflictType,
} from "@/domain/types";

function getStatusBadgeClasses(status: SourceConflictStatus): string {
  switch (status) {
    case "editorially_resolved":
      return "border-emerald-500/40 bg-emerald-950/60 text-emerald-300";
    case "partially_resolved":
      return "border-sky-400/40 bg-sky-950/60 text-sky-300";
    case "open":
      return "border-[#F3AE5C]/50 bg-[#2A1F12] text-[#F3AE5C]";
    case "unresolved":
      return "border-rose-400/50 bg-rose-950/60 text-rose-300";
    case "superseded":
    default:
      return "border-slate-500/40 bg-slate-900 text-slate-300";
  }
}

export function ConflictsExplorerClient({
  conflicts,
  systems,
  initialSubjectId = "",
  initialStatus = "",
  initialType = "",
}: {
  conflicts: SourceConflictRecord[];
  systems: SamSystemRecord[];
  initialSubjectId?: string;
  initialStatus?: string;
  initialType?: string;
}) {
  const [query, setQuery] = useState("");
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [conflictType, setConflictType] = useState(initialType);
  const [statusFilter, setStatusFilter] = useState(initialStatus);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const sys of systems) {
      map.set(sys.system_id, sys.name);
    }
    for (const cnf of conflicts) {
      if (!map.has(cnf.subject_id)) {
        map.set(cnf.subject_id, cnf.subject_name ?? cnf.subject_id);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [systems, conflicts]);

  const conflictTypes = useMemo(() => {
    return Array.from(new Set(conflicts.map((c) => c.conflict_type))) as SourceConflictType[];
  }, [conflicts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conflicts.filter((c) => {
      if (subjectId && c.subject_id !== subjectId) return false;
      if (conflictType && c.conflict_type !== conflictType) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (q) {
        const hay = [
          c.conflict_id,
          c.topic,
          c.summary,
          c.editorial_disposition,
          c.subject_name ?? "",
          c.competing_claims_side_a.statement,
          c.competing_claims_side_b.statement,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [conflicts, query, subjectId, conflictType, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: conflicts.length,
      editoriallyResolved: conflicts.filter((c) => c.status === "editorially_resolved").length,
      partiallyResolved: conflicts.filter((c) => c.status === "partially_resolved").length,
      unresolvedOrOpen: conflicts.filter((c) => c.status === "unresolved" || c.status === "open")
        .length,
    };
  }, [conflicts]);

  const hasFilters = Boolean(query || subjectId || conflictType || statusFilter);

  return (
    <div className="space-y-8">
      {/* Status Summary Row */}
      <section aria-label="Conflict register breakdown" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
          <p className="font-mono text-xs uppercase tracking-wider text-[#8FA1B3]">
            Registered Conflicts
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">{counts.total}</p>
        </div>
        <div className="rounded-[4px] border border-emerald-500/30 bg-[#121923] p-4">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-300">
            Editorially Resolved
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">
            {counts.editoriallyResolved}
          </p>
        </div>
        <div className="rounded-[4px] border border-sky-400/30 bg-[#121923] p-4">
          <p className="font-mono text-xs uppercase tracking-wider text-sky-300">
            Partially Resolved
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">
            {counts.partiallyResolved}
          </p>
        </div>
        <div className="rounded-[4px] border border-rose-400/30 bg-[#121923] p-4">
          <p className="font-mono text-xs uppercase tracking-wider text-rose-300">
            Open / Unresolved
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">
            {counts.unresolvedOrOpen}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section
        aria-label="Filter conflicts"
        className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="space-y-1">
          <label htmlFor="conflict-search" className="block font-mono text-xs text-[#B0BEC5]">
            Search Conflict Text
          </label>
          <input
            id="conflict-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Armenia, 200 cm, 9M33M3, Gwalior..."
            className="w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#8FA1B3] focus:border-[#F3AE5C] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="conflict-subject" className="block font-mono text-xs text-[#B0BEC5]">
            System
          </label>
          <select
            id="conflict-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#F3AE5C] focus:outline-none"
          >
            <option value="">All Systems</option>
            {subjectOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="conflict-type" className="block font-mono text-xs text-[#B0BEC5]">
            Discrepancy Type
          </label>
          <select
            id="conflict-type"
            value={conflictType}
            onChange={(e) => setConflictType(e.target.value)}
            className="w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#F3AE5C] focus:outline-none"
          >
            <option value="">All Types</option>
            {conflictTypes.map((ct) => (
              <option key={ct} value={ct}>
                {formatConflictTypeLabel(ct)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="conflict-status" className="block font-mono text-xs text-[#B0BEC5]">
            Disposition Status
          </label>
          <select
            id="conflict-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#F3AE5C] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="partially_resolved">Partially Resolved</option>
            <option value="editorially_resolved">Editorially Resolved</option>
            <option value="unresolved">Unresolved (Disputed)</option>
            <option value="superseded">Superseded</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4">
          <p className="font-mono text-xs text-[#8FA1B3]">
            Showing <span className="font-semibold text-[#F1F5F9]">{filtered.length}</span> of{" "}
            {conflicts.length} documented source conflicts. Competing claims are never silently averaged.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSubjectId("");
                setConflictType("");
                setStatusFilter("");
              }}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Conflict List */}
      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-8 text-center">
          <p className="font-display text-base font-semibold text-[#F1F5F9]">
            No documented conflicts match the current filters.
          </p>
          <p className="mt-1 text-xs text-[#8FA1B3]">
            Try clearing the search query or selecting All Systems and All Statuses.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((cnf) => (
            <article
              key={cnf.conflict_id}
              className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-semibold text-[#F3AE5C]">
                    {cnf.conflict_id}
                  </span>
                  <span
                    className={`rounded-[4px] border px-2.5 py-0.5 font-semibold ${getStatusBadgeClasses(cnf.status)}`}
                  >
                    {formatConflictStatusLabel(cnf.status)}
                  </span>
                  <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                    {formatConflictTypeLabel(cnf.conflict_type)}
                  </span>
                  {cnf.subject_slug && (
                    <Link
                      href={`/systems/${cnf.subject_slug}`}
                      className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 text-[#F1F5F9] hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
                    >
                      {cnf.subject_name ?? cnf.subject_id}
                    </Link>
                  )}
                </div>

                <Link
                  href={`/conflicts/${cnf.conflict_id}`}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E08E36] bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-[#F3AE5C] hover:bg-[#E08E36] hover:text-[#0B1016]"
                >
                  <span>Full Audit &amp; History</span>
                  <ArrowRight size={13} weight="bold" aria-hidden="true" />
                </Link>
              </div>

              <div>
                <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  <Link href={`/conflicts/${cnf.conflict_id}`} className="hover:text-[#F3AE5C]">
                    {cnf.topic}
                  </Link>
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#B0BEC5]">{cnf.summary}</p>
              </div>

              {/* Explicit Side-by-Side Competing Claims */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    <Scales size={13} weight="bold" aria-hidden="true" />
                    <span>Side A · {cnf.competing_claims_side_a.label}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F1F5F9]">
                    {cnf.competing_claims_side_a.statement}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-[#8FA1B3]">
                    Sources: {cnf.competing_claims_side_a.source_ids.join(", ")}
                  </p>
                </div>

                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    <WarningCircle size={13} weight="bold" aria-hidden="true" />
                    <span>Side B · {cnf.competing_claims_side_b.label}</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F1F5F9]">
                    {cnf.competing_claims_side_b.statement}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-[#8FA1B3]">
                    Sources: {cnf.competing_claims_side_b.source_ids.join(", ")}
                  </p>
                </div>
              </div>

              <div className="rounded-[4px] border border-[#263244] bg-[#0E141C] p-3.5 text-xs">
                <p className="leading-relaxed text-[#F1F5F9]">
                  <span className="font-mono font-semibold text-[#F3AE5C]">
                    Editorial Disposition:
                  </span>{" "}
                  {cnf.editorial_disposition}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-[#8FA1B3]">
                  Reviewed {cnf.reviewed_at} by {cnf.reviewer_id} · Audit transitions:{" "}
                  {cnf.disposition_history.length} · Linked claims:{" "}
                  {cnf.competing_claim_ids.join(", ") || "None"}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
