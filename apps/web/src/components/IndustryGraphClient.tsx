"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Buildings,
  Info,
  ShieldWarning,
} from "@phosphor-icons/react";
import {
  formatAgreementStatusLabel,
  formatOrgRoleLabel,
  isEarlyStagePartnershipStatus,
  KNOWN_CONFLICTS,
} from "@/domain/invariants";
import type {
  OrganisationRecord,
  OrganisationRelationshipRecord,
  SamSystemRecord,
} from "@/domain/types";

type IndustryTab = "relationships" | "organisations";

export function IndustryGraphClient({
  organisations,
  relationships,
  systems,
  initialSystemId = "",
}: {
  organisations: OrganisationRecord[];
  relationships: OrganisationRelationshipRecord[];
  systems: SamSystemRecord[];
  initialSystemId?: string;
}) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [systemFilter, setSystemFilter] = useState<string>(initialSystemId);
  const [orgTypeFilter, setOrgTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<IndustryTab>("relationships");

  const orgTypes = useMemo(
    () => Array.from(new Set(organisations.map((o) => o.org_type))).sort(),
    [organisations]
  );

  const statusOptions = useMemo(
    () => Array.from(new Set(relationships.map((r) => r.status))).sort(),
    [relationships]
  );

  const filteredRelationships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return relationships.filter((rel) => {
      if (systemFilter && rel.system_id !== systemFilter) return false;
      if (statusFilter !== "all" && rel.status !== statusFilter) return false;
      if (orgTypeFilter !== "all") {
        const fromMatch = organisations.find((o) => o.org_id === rel.from_organisation_id)?.org_type === orgTypeFilter;
        const toMatch = organisations.find((o) => o.org_id === rel.to_organisation_id)?.org_type === orgTypeFilter;
        if (!fromMatch && !toMatch) return false;
      }
      if (q) {
        const hay = [
          rel.from_organisation_name ?? "",
          rel.to_organisation_name ?? "",
          rel.system_name ?? "",
          rel.agreement_type,
          rel.summary,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [relationships, organisations, searchQuery, systemFilter, statusFilter, orgTypeFilter]);

  const filteredOrganisations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return organisations.filter((org) => {
      if (orgTypeFilter !== "all" && org.org_type !== orgTypeFilter) return false;
      if (systemFilter) {
        const linkedViaRel = filteredRelationships.some(
          (r) => r.from_organisation_id === org.org_id || r.to_organisation_id === org.org_id
        );
        const linkedViaRole = org.roles.some((r) => r.system_id === systemFilter);
        if (!linkedViaRel && !linkedViaRole) return false;
      }
      if (q) {
        const hay = `${org.name} ${org.country} ${org.org_type} ${org.summary ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [organisations, filteredRelationships, searchQuery, orgTypeFilter, systemFilter]);

  return (
    <div className="space-y-8">
      {/* Section 17.2A Separation Notices */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 text-xs leading-relaxed text-[#B0BEC5]">
          <div className="flex items-start gap-2.5">
            <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F1F5F9]">
                Exploratory Talks &amp; MoUs Never Equal Completed ToT (Section 17.2A)
              </p>
              <p className="mt-1">
                Pre-contract discussions (e.g., Oct 2009 BDL-Tetraedr OSA-AK talks) remain pinned
                under <span className="font-mono text-[#F3AE5C]">Exploratory Talks / MoU Only</span>{" "}
                until a signed agreement and executed refurbishment or production delivery appear
                in separate verified claims.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 text-xs leading-relaxed text-[#B0BEC5]">
          <div className="flex items-start gap-2.5">
            <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F1F5F9]">
                Prime Integrators vs Subsystem Supply-Chain Separation
              </p>
              <p className="mt-1">
                Every relationship labels exact <span className="font-mono text-[#F1F5F9]">from_role</span>{" "}
                and <span className="font-mono text-[#F1F5F9]">to_role</span> so Tier-2/3 subsystem
                ecosystems (265+ private firms, 5 OFs) are never equated with nodal prime integrators
                (BDL, BEL, MDL, ADTL).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Tabs */}
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="industry-search"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Search Organisations or Agreements
          </label>
          <input
            id="industry-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search DRDO, BDL, ADTL, Belarus..."
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] placeholder:text-[#8FA1B3]"
          />
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="industry-system-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            SAM System
          </label>
          <select
            id="industry-system-select"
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

        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="industry-orgtype-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Organisation Type
          </label>
          <select
            id="industry-orgtype-select"
            value={orgTypeFilter}
            onChange={(e) => setOrgTypeFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="all">All Entity Types</option>
            {orgTypes.map((ot) => (
              <option key={ot} value={ot}>
                {ot.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 lg:col-span-3">
          <label
            htmlFor="industry-status-select"
            className="block font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]"
          >
            Agreement Status
          </label>
          <select
            id="industry-status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-[4px] border border-[#263244] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="all">All Statuses</option>
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {formatAgreementStatusLabel(st)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Industry views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "relationships"}
          onClick={() => setActiveTab("relationships")}
          className={`rounded-[4px] border px-4 py-2 font-mono text-xs ${
            activeTab === "relationships"
              ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
              : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
          }`}
        >
          Typed Relationships ({filteredRelationships.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "organisations"}
          onClick={() => setActiveTab("organisations")}
          className={`rounded-[4px] border px-4 py-2 font-mono text-xs ${
            activeTab === "organisations"
              ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
              : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
          }`}
        >
          Organisation Directory ({filteredOrganisations.length})
        </button>
      </div>

      {activeTab === "relationships" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredRelationships.length === 0 ? (
            <div className="col-span-full rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
              No organisational relationships match the active filters.
            </div>
          ) : (
            filteredRelationships.map((rel) => {
              const earlyStage = isEarlyStagePartnershipStatus(rel.status);
              return (
                <article
                  key={rel.relationship_id}
                  className={`flex flex-col justify-between space-y-4 rounded-[4px] border p-5 ${
                    earlyStage
                      ? "border-dashed border-[#E08E36]/70 bg-[#17181E]"
                      : "border-[#263244] bg-[#121923]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span
                        className={`rounded-[4px] px-2 py-0.5 ${
                          earlyStage
                            ? "border border-[#E08E36]/60 bg-[#2A1F12] text-[#F3AE5C]"
                            : "bg-[#12261F] text-[#6EE7B7]"
                        }`}
                      >
                        {formatAgreementStatusLabel(rel.status)}
                      </span>
                      <span className="text-[#8FA1B3]">
                        {rel.agreement_type.replace(/_/g, " ")} · {rel.start_date ?? "Date N/A"}
                        {rel.end_date ? ` to ${rel.end_date}` : ""}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                      <Link
                        href={`/organisations/${rel.from_organisation_slug}`}
                        className="text-[#F3AE5C] hover:underline"
                      >
                        {rel.from_organisation_name}
                      </Link>
                      <span className="font-mono text-xs text-[#8FA1B3]">
                        [{formatOrgRoleLabel(rel.from_role)} -&gt; {formatOrgRoleLabel(rel.to_role)}]
                      </span>
                      <Link
                        href={`/organisations/${rel.to_organisation_slug}`}
                        className="text-[#F3AE5C] hover:underline"
                      >
                        {rel.to_organisation_name}
                      </Link>
                    </div>

                    <p className="text-xs leading-relaxed text-[#B0BEC5]">{rel.summary}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263244] pt-3 text-xs">
                    <div className="flex flex-wrap gap-2">
                      {rel.system_slug ? (
                        <Link
                          href={`/systems/${rel.system_slug}`}
                          className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F1F5F9] hover:border-[#F3AE5C]"
                        >
                          System: {rel.system_name}
                        </Link>
                      ) : (
                        <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#8FA1B3]">
                          Programme / Candidate Context
                        </span>
                      )}
                      {rel.source_ids.map((sid) => (
                        <Link
                          key={sid}
                          href={`/sources/${sid}`}
                          className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] hover:underline"
                        >
                          {sid}
                        </Link>
                      ))}
                    </div>

                    {rel.conflict_ids.length > 0 && (
                      <span className="font-mono text-[11px] text-[#F3AE5C]">
                        {rel.conflict_ids
                          .map((cid) => KNOWN_CONFLICTS[cid]?.conflictId ?? cid)
                          .join(", ")}
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrganisations.map((org) => (
            <Link
              key={org.org_id}
              href={`/organisations/${org.slug}`}
              className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-5 transition hover:border-[#F3AE5C]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase text-[#8FA1B3]">
                  <span className="inline-flex items-center gap-1 text-[#F3AE5C]">
                    <Buildings size={14} weight="bold" aria-hidden="true" />
                    <span>{org.org_type.replace(/_/g, " ")}</span>
                  </span>
                  <span>{org.country}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#F1F5F9]">{org.name}</h2>
                {org.summary && (
                  <p className="text-xs leading-relaxed text-[#B0BEC5]">{org.summary}</p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#263244] pt-3 font-mono text-xs text-[#F3AE5C]">
                <span>{org.roles.length} direct role link(s)</span>
                <span className="inline-flex items-center gap-1">
                  <span>Open Profile</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
