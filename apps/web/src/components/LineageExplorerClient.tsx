"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  CheckCircle,
  GitBranch,
  Info,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  formatEvidenceStatusLabel,
  formatLineageRelationLabel,
  isVerifiedLineageEdge,
  KNOWN_CONFLICTS,
} from "@/domain/invariants";
import type {
  LineageRelationshipRecord,
  SamSystemRecord,
  SourceRecord,
} from "@/domain/types";

type LineageViewMode = "diagram" | "chronology" | "table";

function getSystemSlugForEntity(
  entityId: string,
  systems: SamSystemRecord[]
): string | null {
  const direct = systems.find((s) => s.system_id === entityId);
  if (direct) return direct.slug;
  if (entityId.startsWith("var_akash_")) return "akash";
  if (entityId.startsWith("var_s125_")) return "s125-pechora";
  if (entityId.startsWith("var_osa_")) return "9k33-osa";
  if (entityId.startsWith("var_s75_")) return "s75-dvina";
  if (entityId.startsWith("var_volna_")) return "m1-volna";
  if (entityId.startsWith("var_seacat_")) return "sea-cat";
  if (entityId.startsWith("var_trishul_")) return "trishul";
  if (entityId.startsWith("var_vlsrsam_")) return "vlsrsam";
  return null;
}

export function LineageExplorerClient({
  allEdges,
  systems,
  sourcesById,
  initialEntity = "",
  initialIncludeDisputed = false,
}: {
  allEdges: LineageRelationshipRecord[];
  systems: SamSystemRecord[];
  sourcesById: Record<string, SourceRecord>;
  initialEntity?: string;
  initialIncludeDisputed?: boolean;
}) {
  const [entityFilter, setEntityFilter] = useState<string>(initialEntity);
  const [relationFilter, setRelationFilter] = useState<string>("all");
  const [includeDisputed, setIncludeDisputed] = useState<boolean>(initialIncludeDisputed);
  const [viewMode, setViewMode] = useState<LineageViewMode>("diagram");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string>(
    allEdges.find((e) => isVerifiedLineageEdge(e))?.relationship_id ??
      allEdges[0]?.relationship_id ??
      ""
  );

  const entityOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of systems) map.set(s.system_id, s.name);
    for (const edge of allEdges) {
      if (!includeDisputed && !isVerifiedLineageEdge(edge)) continue;
      if (!map.has(edge.from_entity_id)) map.set(edge.from_entity_id, edge.from_label);
      if (!map.has(edge.to_entity_id)) map.set(edge.to_entity_id, edge.to_label);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [allEdges, systems, includeDisputed]);

  const relationOptions = useMemo(
    () => Array.from(new Set(allEdges.map((e) => e.relation_type))).sort(),
    [allEdges]
  );

  const hiddenDisputedCount = useMemo(
    () => allEdges.filter((e) => !isVerifiedLineageEdge(e)).length,
    [allEdges]
  );

  const filteredEdges = useMemo(() => {
    return allEdges.filter((edge) => {
      if (!includeDisputed && !isVerifiedLineageEdge(edge)) return false;
      if (
        entityFilter &&
        edge.from_entity_id !== entityFilter &&
        edge.to_entity_id !== entityFilter
      ) {
        return false;
      }
      if (relationFilter !== "all" && edge.relation_type !== relationFilter) return false;
      return true;
    });
  }, [allEdges, includeDisputed, entityFilter, relationFilter]);

  const activeEdge =
    filteredEdges.find((e) => e.relationship_id === selectedEdgeId) ??
    filteredEdges[0] ??
    null;

  const svgHeight = Math.max(180, filteredEdges.length * 76 + 44);

  return (
    <div className="space-y-8">
      {/* Non-Inference Guard Notice */}
      <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-2.5 text-sm text-[#B0BEC5]">
            <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-[#F1F5F9]">
                Strict Non-Inference Lineage Standard (Section 17.2A)
              </p>
              <p className="text-xs leading-relaxed">
                Every directed edge represents an explicitly source-cited engineering, variant,
                naval-adaptation, expertise-transfer, or procurement replacement link. Verified
                A to B and B to C relationships never auto-infer an undocumented A to C derivation.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-xs text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={includeDisputed}
              onChange={(e) => setIncludeDisputed(e.target.checked)}
              className="h-4 w-4 accent-[#E08E36]"
            />
            <span>
              Include disputed / under-review edges ({hiddenDisputedCount} held)
            </span>
          </label>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-1.5 lg:col-span-4">
          <label
            htmlFor="lineage-entity-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Filter by System / Variant Entity
          </label>
          <select
            id="lineage-entity-select"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="">All Systems &amp; Variant Entities</option>
            {entityOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 lg:col-span-4">
          <label
            htmlFor="lineage-relation-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Relationship Type
          </label>
          <select
            id="lineage-relation-select"
            value={relationFilter}
            onChange={(e) => setRelationFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="all">All Relationship Types</option>
            {relationOptions.map((rt) => (
              <option key={rt} value={rt}>
                {formatLineageRelationLabel(rt)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 lg:col-span-4 lg:justify-end" role="tablist" aria-label="Lineage display mode">
          {(
            [
              { id: "diagram", label: "Directional Graph" },
              { id: "chronology", label: "Chronology" },
              { id: "table", label: "Accessible Table" },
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

      {/* Main Content + Provenance Inspector Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          {filteredEdges.length === 0 ? (
            <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
              No lineage relationships match the active filters. Reset entity/type filters or toggle
              disputed edges above.
            </div>
          ) : viewMode === "diagram" ? (
            <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA1B3]">
                <span className="font-mono">
                  Showing {filteredEdges.length} explicit directed edge(s) (WebGL-free SVG map)
                </span>
                <span className="font-mono">Select any edge row to inspect provenance</span>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="Interactive directed missile lineage diagram"
                className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#0B1016] p-2 focus:outline-2 focus:outline-[#F3AE5C]"
              >
                <svg
                  viewBox={`0 0 920 ${svgHeight}`}
                  role="img"
                  aria-label="Directed SVG diagram mapping documented Indian SAM variant and programme lineage relationships"
                  className="h-auto w-full min-w-[700px]"
                >
                  <defs>
                    <marker
                      id="arrow-verified"
                      markerWidth="8"
                      markerHeight="8"
                      refX="6"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#F3AE5C" />
                    </marker>
                    <marker
                      id="arrow-disputed"
                      markerWidth="8"
                      markerHeight="8"
                      refX="6"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#EF4444" />
                    </marker>
                  </defs>

                  {filteredEdges.map((edge, idx) => {
                    const y = 30 + idx * 76;
                    const verified = isVerifiedLineageEdge(edge);
                    const selected = activeEdge?.relationship_id === edge.relationship_id;
                    const strokeColor = !verified ? "#EF4444" : selected ? "#F3AE5C" : "#64748B";
                    const relationText = formatLineageRelationLabel(edge.relation_type);

                    return (
                      <g
                        key={edge.relationship_id}
                        className="cursor-pointer"
                        onClick={() => setSelectedEdgeId(edge.relationship_id)}
                      >
                        {selected && (
                          <rect
                            x="6"
                            y={y - 10}
                            width="908"
                            height="64"
                            rx="4"
                            fill="#172130"
                            stroke="#E08E36"
                            strokeWidth="1"
                          />
                        )}
                        <rect
                          x="16"
                          y={y}
                          width="255"
                          height="44"
                          rx="4"
                          fill="#121923"
                          stroke={selected ? "#F3AE5C" : "#263244"}
                          strokeWidth="1.2"
                        />
                        <text
                          x="28"
                          y={y + 26}
                          fill="#F1F5F9"
                          fontSize="11.5"
                          fontFamily="sans-serif"
                        >
                          <title>{edge.from_label}</title>
                          {edge.from_label.length > 36
                            ? `${edge.from_label.slice(0, 33)}...`
                            : edge.from_label}
                        </text>

                        <line
                          x1="276"
                          y1={y + 22}
                          x2="634"
                          y2={y + 22}
                          stroke={strokeColor}
                          strokeWidth={selected ? "2.4" : "1.8"}
                          strokeDasharray={!verified ? "5 4" : undefined}
                          markerEnd={!verified ? "url(#arrow-disputed)" : "url(#arrow-verified)"}
                        />
                        <rect
                          x="345"
                          y={y + 5}
                          width="225"
                          height="18"
                          rx="3"
                          fill={!verified ? "#2B1418" : "#0B1016"}
                        />
                        <text
                          x="457"
                          y={y + 17}
                          textAnchor="middle"
                          fill={!verified ? "#FCA5A5" : "#F3AE5C"}
                          fontSize="10.5"
                          fontFamily="monospace"
                        >
                          {relationText}
                        </text>
                        <text
                          x="457"
                          y={y + 39}
                          textAnchor="middle"
                          fill="#8FA1B3"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {edge.valid_from ?? "Date unverified"} · {edge.confidence_label.toUpperCase()}
                        </text>

                        <rect
                          x="644"
                          y={y}
                          width="258"
                          height="44"
                          rx="4"
                          fill="#121923"
                          stroke={selected ? "#F3AE5C" : "#263244"}
                          strokeWidth="1.2"
                        />
                        <text
                          x="656"
                          y={y + 26}
                          fill="#F1F5F9"
                          fontSize="12"
                          fontFamily="sans-serif"
                        >
                          {edge.to_label.length > 32
                            ? `${edge.to_label.slice(0, 30)}...`
                            : edge.to_label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          ) : viewMode === "chronology" ? (
            <div className="space-y-3">
              {filteredEdges.map((edge) => {
                const verified = isVerifiedLineageEdge(edge);
                const selected = activeEdge?.relationship_id === edge.relationship_id;
                return (
                  <button
                    key={edge.relationship_id}
                    type="button"
                    onClick={() => setSelectedEdgeId(edge.relationship_id)}
                    className={`w-full rounded-[4px] border p-4 text-left transition ${
                      selected
                        ? "border-[#E08E36] bg-[#172130]"
                        : "border-[#263244] bg-[#121923] hover:border-[#3B4C66]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <span className="text-[#F3AE5C]">
                        {edge.valid_from ?? "Date unverified"} ·{" "}
                        {formatLineageRelationLabel(edge.relation_type)}
                      </span>
                      <span
                        className={`rounded-[4px] px-2 py-0.5 ${
                          verified
                            ? "bg-[#12261F] text-[#6EE7B7]"
                            : "bg-[#2B1418] text-[#FCA5A5]"
                        }`}
                      >
                        {verified ? "Verified Approved Edge" : "Disputed / Under Review"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-base font-semibold text-[#F1F5F9]">
                      {edge.from_label} -&gt; {edge.to_label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                      {edge.relationship_note}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Verified missile lineage provenance table"
              className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#121923] focus:outline-2 focus:outline-[#F3AE5C]"
            >
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#263244] font-mono text-[11px] uppercase text-[#8FA1B3]">
                    <th className="p-3">From Entity</th>
                    <th className="p-3">Relationship</th>
                    <th className="p-3">To Entity</th>
                    <th className="p-3">Valid From</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263244]">
                  {filteredEdges.map((edge) => {
                    const verified = isVerifiedLineageEdge(edge);
                    return (
                      <tr key={edge.relationship_id} className="hover:bg-[#172130]/70">
                        <td className="p-3 font-medium text-[#F1F5F9]">{edge.from_label}</td>
                        <td className="p-3 font-mono text-[#F3AE5C]">
                          {formatLineageRelationLabel(edge.relation_type)}
                        </td>
                        <td className="p-3 font-medium text-[#F1F5F9]">{edge.to_label}</td>
                        <td className="p-3 font-mono text-[#B0BEC5]">
                          {edge.valid_from ?? "Unknown"}
                        </td>
                        <td className="p-3">
                          <span
                            className={`rounded-[4px] px-2 py-0.5 font-mono text-[11px] ${
                              verified
                                ? "bg-[#12261F] text-[#6EE7B7]"
                                : "bg-[#2B1418] text-[#FCA5A5]"
                            }`}
                          >
                            {formatEvidenceStatusLabel(edge.evidence_status)}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => setSelectedEdgeId(edge.relationship_id)}
                            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C]"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Edge Provenance Panel */}
        <aside className="xl:col-span-4">
          {activeEdge ? (
            <div className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-[#F3AE5C]">
                  <GitBranch size={15} weight="bold" aria-hidden="true" />
                  <span>{formatLineageRelationLabel(activeEdge.relation_type)}</span>
                </span>
                <span className="font-mono text-[11px] text-[#8FA1B3]">
                  Confidence: {activeEdge.confidence_label}
                </span>
              </div>

              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                {activeEdge.from_label} -&gt; {activeEdge.to_label}
              </h2>

              <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                  {isVerifiedLineageEdge(activeEdge) ? (
                    <CheckCircle size={13} weight="bold" className="text-[#6EE7B7]" aria-hidden="true" />
                  ) : (
                    <WarningCircle size={13} weight="bold" className="text-[#FCA5A5]" aria-hidden="true" />
                  )}
                  <span>{formatEvidenceStatusLabel(activeEdge.evidence_status)}</span>
                </span>
                <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#8FA1B3]">
                  Review: {activeEdge.review_status}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[#B0BEC5]">
                {activeEdge.relationship_note}
              </p>

              {/* System Deep Links */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { id: activeEdge.from_entity_id, label: activeEdge.from_label },
                  { id: activeEdge.to_entity_id, label: activeEdge.to_label },
                ].map((node) => {
                  const slug = getSystemSlugForEntity(node.id, systems);
                  if (!slug) {
                    return (
                      <span
                        key={node.id}
                        className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#8FA1B3]"
                      >
                        {node.label} (Candidate Register)
                      </span>
                    );
                  }
                  return (
                    <Link
                      key={node.id}
                      href={`/systems/${slug}`}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C]"
                    >
                      <span>Open {slug} dossier</span>
                      <ArrowSquareOut size={12} aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>

              {/* Supporting Sources */}
              <div className="space-y-2 border-t border-[#263244] pt-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]">
                  Grounded Claims ({activeEdge.claim_ids.join(", ")})
                </p>
                {activeEdge.source_ids.map((sid) => {
                  const src = sourcesById[sid];
                  return (
                    <div
                      key={sid}
                      className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5 text-xs"
                    >
                      <Link
                        href={`/sources/${sid}`}
                        className="font-medium text-[#F3AE5C] hover:underline"
                      >
                        {src ? `[Tier ${src.tier}] ${src.title}` : sid}
                      </Link>
                      {src?.publication_date && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#8FA1B3]">
                          Published: {src.publication_date}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Conflict Reconciliation Notes */}
              {activeEdge.conflict_ids.length > 0 && (
                <div className="space-y-2 border-t border-[#263244] pt-3">
                  {activeEdge.conflict_ids.map((cid) => {
                    const conf = KNOWN_CONFLICTS[cid];
                    if (!conf) return null;
                    return (
                      <div
                        key={cid}
                        className="rounded-[4px] border border-[#E08E36]/40 bg-[#2A1F12]/40 p-3 text-xs"
                      >
                        <p className="font-mono font-semibold text-[#F3AE5C]">
                          {conf.conflictId}: {conf.title}
                        </p>
                        <p className="mt-1 text-[#B0BEC5]">{conf.resolution}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
