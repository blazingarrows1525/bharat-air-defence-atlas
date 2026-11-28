"use client";

import React, { useState } from "react";
import { ArrowUpRight, BookOpenText, DownloadSimple } from "@phosphor-icons/react";
import { sanitizeExternalUrl } from "@/domain/invariants";
import type { AtomicClaimRecord, SourceRecord } from "@/domain/types";
import { CitationDrawer } from "./CitationDrawer";

export function SourcesClient({
  sources,
  claims,
}: {
  sources: SourceRecord[];
  claims: AtomicClaimRecord[];
}) {
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [activeClaim, setActiveClaim] = useState<AtomicClaimRecord | null>(null);

  const filtered = sources.filter((s) => {
    if (tierFilter !== "all" && s.tier !== Number(tierFilter)) return false;
    if (query.trim()) {
      const hay = `${s.title} ${s.publisher} ${s.notes} ${s.source_id}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const claimsForSource = (sourceId: string) =>
    claims.filter((c) => c.evidence.some((e) => e.source_id === sourceId));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4">
        <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="src-search" className="text-xs font-medium text-[#F1F5F9]">
              Filter by publisher, title, or source ID
            </label>
            <input
              id="src-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., PIB, CAG, BDL, ADTL, NavWeaps"
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9] placeholder:text-[#8FA1B3]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="src-tier" className="text-xs font-medium text-[#F1F5F9]">
              Evidence Tier
            </label>
            <select
              id="src-tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
            >
              <option value="all">All Evidence Tiers</option>
              <option value="1">Tier 1: Primary Official (PIB, DDPMoD, CAG)</option>
              <option value="2">Tier 2: Primary Industrial (BDL)</option>
              <option value="3">Tier 3: Secondary Specialist &amp; Technical Monograph</option>
              <option value="4">Tier 4: Historical Archive &amp; Technical Reference</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/v1/exports/sources?format=csv"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            <DownloadSimple size={14} weight="bold" aria-hidden="true" />
            <span>CSV Export</span>
          </a>
          <a
            href="/api/v1/exports/sources?format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            <DownloadSimple size={14} weight="bold" aria-hidden="true" />
            <span>JSON Export</span>
          </a>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((src) => {
          const safeUrl = sanitizeExternalUrl(src.canonical_url);
          const linked = claimsForSource(src.source_id);
          return (
            <article
              key={src.source_id}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#F3AE5C]">{src.source_id}</span>
                  <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 text-[#F1F5F9]">
                    Tier {src.tier} · {src.source_type.replace(/_/g, " ")}
                  </span>
                  <span className="text-[#8FA1B3]">
                    Published: {src.publication_date ?? "Not dated"} · Accessed: {src.accessed_date}
                  </span>
                </div>

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#F3AE5C] hover:underline"
                  >
                    <span>Canonical Source</span>
                    <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>

              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{src.title}</h2>
              <p className="text-xs text-[#B0BEC5]">
                Publisher: {src.publisher} · Rights: {src.rights_status}
              </p>
              <p className="text-xs leading-relaxed text-[#8FA1B3]">{src.notes}</p>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#263244] pt-3">
                <span className="font-mono text-[11px] text-[#8FA1B3]">
                  Cited by {linked.length} claim(s):
                </span>
                {linked.map((clm) => (
                  <button
                    key={clm.claim_id}
                    type="button"
                    onClick={() => setActiveClaim(clm)}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 font-mono text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C]"
                  >
                    <BookOpenText size={12} weight="bold" aria-hidden="true" />
                    <span>{clm.claim_id}</span>
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
