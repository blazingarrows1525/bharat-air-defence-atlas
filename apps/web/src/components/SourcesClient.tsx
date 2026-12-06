"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpenText, DownloadSimple } from "@phosphor-icons/react";
import { sanitizeExternalUrl } from "@/domain/invariants";
import type { AtomicClaimRecord, SourceRecord } from "@/domain/types";
import { CitationDrawer } from "./CitationDrawer";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

/** The methodology's six-tier hierarchy (Methodology page). */
const TIERS: Record<number, { name: string; about: string }> = {
  1: { name: "Primary official", about: "PIB, Ministry of Defence, Parliament replies, CAG reports and DRDO." },
  2: { name: "Primary industrial", about: "BDL, BEL, HAL and audited manufacturer filings." },
  3: { name: "Secondary specialist", about: "Named defence reporters, specialist publications and documentary references." },
  4: { name: "Academic and archival", about: "Peer-reviewed research and historical archives." },
  5: { name: "Reference databases", about: "SIPRI, IISS and CSIS Missile Threat, methodology-checked." },
  6: { name: "Community and OSINT", about: "Leads only; never the sole proof of a fact." },
};

const CLAIMS_SHOWN = 3;
/** Sources shown per tier on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 6;

/**
 * Slice F10: sources as a bibliography grouped by evidence tier. Each title opens its source
 * record page; up to three citing claims open in the citation drawer.
 */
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

  const claimsBySource = new Map<string, AtomicClaimRecord[]>();
  for (const c of claims) {
    for (const sid of new Set(c.evidence.map((e) => e.source_id))) {
      const list = claimsBySource.get(sid) ?? [];
      list.push(c);
      claimsBySource.set(sid, list);
    }
  }

  const tiers = [...new Set(sources.map((s) => s.tier))].sort((a, b) => a - b);
  const groups = tiers
    .map((tier) => ({ tier, list: filtered.filter((s) => s.tier === tier) }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid min-w-0 flex-[1_1_18rem] grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-4xl">
          <div className="flex flex-col gap-2">
            <label htmlFor="src-search" className="text-sm font-medium text-ink">
              Publisher, title or source ID
            </label>
            <input
              id="src-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="For example PIB, CAG, BDL or NavWeaps"
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-[15px] text-ink placeholder:text-ink-3"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="src-tier" className="text-sm font-medium text-ink">
              Evidence tier
            </label>
            <select
              id="src-tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-[15px] text-ink"
            >
              <option value="all">All tiers</option>
              {tiers.map((t) => (
                <option key={t} value={String(t)}>
                  Tier {t}: {TIERS[t]?.name ?? "Other"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/v1/exports/sources?format=csv"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink hover:border-accent-line"
          >
            <DownloadSimple size={15} weight="bold" aria-hidden="true" />
            <span>Download CSV</span>
          </a>
          <a
            href="/api/v1/exports/sources?format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink hover:border-accent-line"
          >
            <DownloadSimple size={15} weight="bold" aria-hidden="true" />
            <span>Download JSON</span>
          </a>
        </div>
      </div>

      <p role="status" className="text-sm text-ink-3">
        {filtered.length === sources.length
          ? `${sources.length} sources`
          : `${filtered.length} of ${sources.length} sources match`}
      </p>

      {groups.length > 1 && (
        <nav aria-label="Source evidence tiers" className="flex flex-wrap gap-2">
          {groups.map(({ tier, list }) => (
            <a
              key={tier}
              href={`#tier-${tier}`}
              className="rounded-[4px] border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink-2 transition hover:border-accent-line hover:text-accent-ink"
            >
              Tier {tier} ({list.length})
            </a>
          ))}
        </nav>
      )}

      {groups.length === 0 ? (
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-ink-2">
          No source matches. Try a publisher abbreviation such as PIB or CAG, or choose &ldquo;All tiers&rdquo;.
        </p>
      ) : (
        <div className="space-y-8">
          {groups.map(({ tier, list }) => (
            <details
              key={tier}
              open={tier <= 2 || Boolean(query.trim()) || tierFilter !== "all"}
              className="group"
            >
              <summary className="cursor-pointer list-none border-b-2 border-ink pb-2">
                <h2 id={`tier-${tier}`} className="inline scroll-mt-28 font-display text-2xl font-bold text-ink">
                  Tier {tier}: {TIERS[tier]?.name ?? "Other"}{" "}
                  <span className="font-sans text-sm font-normal text-ink-3">({list.length})</span>
                </h2>
                <span className="ml-3 font-mono text-xs text-accent-ink group-open:hidden">
                  Expand Tier {tier} →
                </span>
                {TIERS[tier] && <p className="mt-1 text-sm text-ink-2">{TIERS[tier].about}</p>}
              </summary>
              <PhoneFirstSet
                as="ul"
                className="divide-y divide-line"
                total={list.length}
                firstSet={PHONE_FIRST_SET}
                noun={`tier ${tier} sources`}
              >
                {list.map((src, index) => {
                  const safeUrl = sanitizeExternalUrl(src.canonical_url);
                  const linked = claimsBySource.get(src.source_id) ?? [];
                  return (
                    <li key={src.source_id} {...phoneExtra(index, PHONE_FIRST_SET)} className="grid grid-cols-1 gap-x-8 gap-y-2 py-3.5 lg:grid-cols-[minmax(0,1fr)_16rem]">
                      <div className="min-w-0 max-w-[75ch] space-y-1.5">
                        <Link
                          href={`/sources/${src.source_id}`}
                          className="break-words font-display text-base font-semibold leading-snug text-ink underline-offset-4 hover:text-accent-ink hover:underline"
                        >
                          {src.title}
                        </Link>
                        <p className="text-sm text-ink-2">
                          {src.publisher}
                          {src.publication_date ? `, published ${src.publication_date}` : ", undated"}
                        </p>
                        {src.notes && <p className="line-clamp-2 text-sm leading-relaxed text-ink-3">{src.notes}</p>}
                        {linked.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[13px]">
                            <span className="text-ink-3">
                              Cited by {linked.length} {linked.length === 1 ? "claim" : "claims"}:
                            </span>
                            {linked.slice(0, CLAIMS_SHOWN).map((clm) => (
                              <button
                                key={clm.claim_id}
                                type="button"
                                onClick={() => setActiveClaim(clm)}
                                className="inline-flex items-center gap-1 font-mono text-accent-ink underline underline-offset-4 hover:decoration-2"
                              >
                                <BookOpenText size={13} weight="bold" aria-hidden="true" />
                                <span>{clm.claim_id}</span>
                              </button>
                            ))}
                            {linked.length > CLAIMS_SHOWN && (
                              <Link href={`/sources/${src.source_id}`} className="text-accent-ink underline underline-offset-4">
                                and {linked.length - CLAIMS_SHOWN} more
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="space-y-1 text-[13px] text-ink-3 lg:text-right">
                        <p className="font-mono">{src.source_id}</p>
                        <p>Accessed {src.accessed_date}</p>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-accent-ink underline underline-offset-4"
                          >
                            <span>Original document</span>
                            <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </PhoneFirstSet>
            </details>
          ))}
        </div>
      )}

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
