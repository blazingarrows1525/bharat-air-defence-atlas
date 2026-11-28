"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenText, MagnifyingGlass, ShieldWarning } from "@phosphor-icons/react";
import {
  getAuthoritativeTranslation,
  searchGlossaryTerms,
} from "@/domain/glossary-and-museum";
import type { GlossaryTermRecord, SamSystemRecord } from "@/domain/types";

export function GlossaryClient({
  terms,
  systems,
}: {
  terms: GlossaryTermRecord[];
  systems: SamSystemRecord[];
}) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [showMachineDraftNotice, setShowMachineDraftNotice] = useState(false);

  const systemById = useMemo(() => new Map(systems.map((s) => [s.system_id, s])), [systems]);

  const filtered = useMemo(
    () =>
      searchGlossaryTerms(terms, {
        query,
        languageTag: language,
        includeMachineDraftSearch: false,
      }),
    [terms, query, language]
  );

  return (
    <div className="space-y-8">
      {/* Scope & Machine-Draft Separation Banner (Section 23.9) */}
      <div
        role="note"
        className="flex flex-wrap items-start gap-3 rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-4 text-xs text-[#F1F5F9]"
      >
        <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-mono font-semibold text-[#F3AE5C]">
            Authoritative Source Terminology vs Human-Reviewed Hindi Pilot (Section 23.9)
          </p>
          <p className="leading-relaxed text-[#B0BEC5]">
            Glossary concepts preserve canonical technical designations without overwriting original
            acronyms. Only <strong className="text-[#F1F5F9]">approved</strong> or{" "}
            <strong className="text-[#F1F5F9]">human_reviewed</strong> Hindi definitions render as
            authoritative; any unreviewed <code className="text-[#F3AE5C]">machine_draft</code>{" "}
            falls back cleanly to canonical English. Glossary translation does not imply full UI
            localization across external historical sources.
          </p>
        </div>
      </div>

      {/* Language Switcher + Multi-Script Transliteration Search */}
      <section className="flex flex-col gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 md:flex-row md:items-end md:justify-between">
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="glossary-search"
            className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#F3AE5C]"
          >
            <MagnifyingGlass size={14} weight="bold" aria-hidden="true" />
            <span>Search Canonical Term, Acronym, Devanagari, or Transliteration</span>
          </label>
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., IGMDP, VLS, सक्रिय, satah se hawa, AoN..."
            className="w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Glossary display language" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={language === "en"}
              onClick={() => setLanguage("en")}
              className={`rounded-[4px] border px-3 py-2 font-mono text-xs ${
                language === "en"
                  ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                  : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
              }`}
            >
              English (Canonical)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={language === "hi"}
              onClick={() => setLanguage("hi")}
              className={`rounded-[4px] border px-3 py-2 font-mono text-xs ${
                language === "hi"
                  ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                  : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
              }`}
            >
              Hindi · हिन्दी Pilot
            </button>
          </div>

          <button
            type="button"
            aria-pressed={showMachineDraftNotice}
            onClick={() => setShowMachineDraftNotice((v) => !v)}
            className={`rounded-[4px] border px-3 py-2 font-mono text-xs ${
              showMachineDraftNotice
                ? "border-amber-400 bg-amber-950/70 text-amber-200"
                : "border-[#3B4C66] bg-[#0B1016] text-[#8FA1B3] hover:text-[#F1F5F9]"
            }`}
          >
            {showMachineDraftNotice ? "Hide Draft Candidates" : "Inspect Draft Status"}
          </button>
        </div>
      </section>

      {/* Concept Cards */}
      <section aria-labelledby="glossary-grid-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="glossary-grid-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            Canonical Lexicon Entries ({filtered.length} of {terms.length})
          </h2>
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="font-mono text-xs text-[#F3AE5C] hover:underline"
            >
              Clear Filter
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
            No approved glossary concepts match &ldquo;{query}&rdquo;. Unreviewed machine translations
            are excluded from authoritative definitions by policy.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((term) => {
              const resolved = getAuthoritativeTranslation(term, language);
              const draftEntries = term.translations.filter((tr) => tr.status === "machine_draft");
              const primaryHeading =
                language === "hi" && resolved.translation
                  ? resolved.translation.term
                  : term.canonical_term;
              const primaryBody =
                language === "hi" && resolved.translation
                  ? resolved.translation.definition
                  : term.definition;

              return (
                <article
                  key={term.term_id}
                  className="flex flex-col justify-between space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="text-[#F3AE5C]">{term.term_id}</span>
                      {language === "hi" ? (
                        resolved.translation ? (
                          <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/60 px-2 py-0.5 text-emerald-200">
                            HI {resolved.translation.status.replace("_", " ")} ·{" "}
                            {resolved.translation.translator_or_reviewer}
                          </span>
                        ) : (
                          <span className="rounded-[4px] border border-[#F3AE5C]/50 bg-[#2A1F12] px-2 py-0.5 text-[#F3AE5C]">
                            Canonical EN Fallback (HI Review Pending)
                          </span>
                        )
                      ) : (
                        <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                          EN Canonical{term.acronym ? ` · ${term.acronym}` : ""}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                      <Link href={`/glossary/${term.term_id}`} className="hover:text-[#F3AE5C]">
                        {primaryHeading}
                      </Link>
                    </h3>

                    {language === "hi" && resolved.translation && (
                      <p className="font-mono text-xs text-[#8FA1B3]">
                        Canonical: {term.canonical_term} · Transliteration:{" "}
                        {resolved.translation.transliteration}
                      </p>
                    )}

                    <p className="text-xs leading-relaxed text-[#B0BEC5]">{primaryBody}</p>

                    {term.context_note && (
                      <p className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5 text-[11px] leading-relaxed text-[#8FA1B3]">
                        <strong className="text-[#F1F5F9]">Source Caveat: </strong>
                        {term.context_note}
                      </p>
                    )}

                    {showMachineDraftNotice && draftEntries.length > 0 && (
                      <div className="rounded-[4px] border border-amber-500/40 bg-amber-950/40 p-2.5 text-[11px] text-amber-200">
                        <strong className="font-mono uppercase">
                          Unreviewed Machine Draft Candidate (Excluded from Authoritative Copy):
                        </strong>
                        {draftEntries.map((d) => (
                          <p key={d.language_tag} className="mt-1">
                            [{d.language_tag.toUpperCase()}] {d.term} — {d.definition}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[#1E293B] pt-3">
                    {term.related_system_ids.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {term.related_system_ids.map((sid) => {
                          const sys = systemById.get(sid);
                          if (!sys) return null;
                          return (
                            <Link
                              key={sid}
                              href={`/systems/${sys.slug}`}
                              className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 font-mono text-[11px] text-[#B0BEC5] hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
                            >
                              {sys.name}
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    <Link
                      href={`/glossary/${term.term_id}`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C] hover:underline"
                    >
                      <BookOpenText size={13} weight="bold" aria-hidden="true" />
                      <span>Inspect Sources &amp; Transliterations</span>
                      <ArrowRight size={12} weight="bold" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
