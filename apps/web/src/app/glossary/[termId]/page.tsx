import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";

export const dynamic = "force-dynamic";

export default async function GlossaryTermDetailPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const service = getAtlasService();
  const term = service.getGlossaryTerm(termId);
  if (!term) {
    notFound();
  }

  const allTerms = service.listGlossary({});
  const relatedTerms = allTerms.filter((t) => term.related_term_ids.includes(t.term_id));
  const systems = service
    .listSystemsCatalog({ page: 1, pageSize: 50 })
    .systems.filter((s) => term.related_system_ids.includes(s.system_id));
  const sources = service
    .listSources({})
    .sources.filter((s) => term.source_evidence_ids.includes(s.source_id));

  const approvedTranslations = term.translations.filter(
    (tr) => tr.status === "approved" || tr.status === "human_reviewed"
  );
  const pendingDrafts = term.translations.filter((tr) => tr.status === "machine_draft");

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/glossary"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C] hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to Multilingual Glossary</span>
        </Link>
        <a
          href={`/api/v1/glossary/${term.term_id}`}
          className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
        >
          Term JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-semibold text-[#F3AE5C]">
            {term.term_id} · Canonical {term.language_tag.toUpperCase()}
          </span>
          {term.acronym && (
            <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#F1F5F9]">
              Acronym: {term.acronym}
            </span>
          )}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          {term.canonical_term}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">{term.definition}</p>
        {term.source_language_term && (
          <p className="font-mono text-xs text-[#8FA1B3]">
            Original Source-Language Designation: {term.source_language_term}
          </p>
        )}
      </header>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Aliases & Transliterations */}
        <div className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
            Aliases &amp; Transliteration Index
          </h2>
          <div className="space-y-2 text-xs">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Searchable Transliterations
            </p>
            <p className="text-[#B0BEC5]">{term.transliterations.join(" · ") || "None recorded"}</p>
            <p className="pt-2 font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
              Recognised Aliases
            </p>
            <p className="text-[#B0BEC5]">{term.aliases.join(" · ") || "None recorded"}</p>
          </div>
        </div>

        {/* Authoritative vs Draft Translations */}
        <div className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
            Language Translations &amp; Review State
          </h2>
          {approvedTranslations.length === 0 ? (
            <p className="text-xs text-[#F3AE5C]">
              No approved secondary-language translation published yet; displays canonical English
              to avoid unreviewed translation errors.
            </p>
          ) : (
            <div className="space-y-3">
              {approvedTranslations.map((tr) => (
                <div
                  key={tr.language_tag}
                  className="space-y-1 rounded-[4px] border border-emerald-500/30 bg-[#0B1016] p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-semibold text-emerald-300">
                      [{tr.language_tag.toUpperCase()}] {tr.status} · Reviewed by{" "}
                      {tr.translator_or_reviewer} ({tr.reviewed_at})
                    </span>
                  </div>
                  <p className="font-display text-sm font-semibold text-[#F1F5F9]">{tr.term}</p>
                  <p className="font-mono text-[11px] text-[#8FA1B3]">
                    Transliteration: {tr.transliteration}
                  </p>
                  <p className="text-[#B0BEC5]">{tr.definition}</p>
                </div>
              ))}
            </div>
          )}

          {pendingDrafts.length > 0 && (
            <div className="rounded-[4px] border border-amber-500/40 bg-amber-950/40 p-3 text-[11px] text-amber-200">
              Pending <code className="font-mono">machine_draft</code> candidate exists for{" "}
              {pendingDrafts.map((d) => d.language_tag.toUpperCase()).join(", ")} (held outside
              authoritative copy awaiting qualified human review).
            </div>
          )}
        </div>
      </section>

      {/* Linked Verified Dossiers & Primary Sources */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
            Linked Verified SAM Dossiers ({systems.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {systems.map((sys) => (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
              >
                {sys.name} →
              </Link>
            ))}
          </div>
          {relatedTerms.length > 0 && (
            <div className="pt-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                Related Glossary Concepts
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {relatedTerms.map((rt) => (
                  <Link
                    key={rt.term_id}
                    href={`/glossary/${rt.term_id}`}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-xs text-[#B0BEC5] hover:border-[#F3AE5C]"
                  >
                    {rt.canonical_term}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
            Supporting Source Provenance ({sources.length})
          </h2>
          <ul className="space-y-2 text-xs">
            {sources.map((src) => (
              <li
                key={src.source_id}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
              >
                <p className="font-mono text-[11px] text-[#F3AE5C]">
                  {src.source_id} · Tier {src.tier} · {src.publisher}
                </p>
                <a
                  href={src.canonical_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[#F1F5F9] hover:text-[#F3AE5C] hover:underline"
                >
                  <span>{src.title}</span>
                  <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
