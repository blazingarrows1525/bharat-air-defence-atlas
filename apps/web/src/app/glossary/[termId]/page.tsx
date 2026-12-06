import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { JsonLdScript } from "@/components/JsonLdScript";
import { sanitizeExternalUrl } from "@/domain/invariants";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  glossaryTermJsonLd,
} from "@/services/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ termId: string }>;
}): Promise<Metadata> {
  const { termId } = await params;
  const term = getAtlasService().getGlossaryTerm(termId);
  if (!term) {
    return buildMetadata({
      path: `/glossary/${termId}`,
      title: "Glossary Term Not Found",
      description: "The requested terminology record was not found.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/glossary/${term.term_id}`,
    title: term.acronym ? `${term.canonical_term} (${term.acronym})` : term.canonical_term,
    description: term.definition,
    ogType: "article",
  });
}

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

  const pageUrl = canonicalUrl(`/glossary/${term.term_id}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          glossaryTermJsonLd(term, pageUrl),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Multilingual Glossary", url: canonicalUrl("/glossary") },
            { name: term.canonical_term, url: pageUrl },
          ]),
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/glossary"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-ink hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to Multilingual Glossary</span>
        </Link>
        <a
          href={`/api/v1/glossary/${term.term_id}`}
          className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
        >
          Term JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2.5 py-0.5 font-semibold text-accent-ink">
            {term.term_id} · Canonical {term.language_tag.toUpperCase()}
          </span>
          {term.acronym && (
            <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink">
              Acronym: {term.acronym}
            </span>
          )}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {term.canonical_term}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">{term.definition}</p>
        {term.source_language_term && (
          <p className="font-mono text-xs text-ink-3">
            Original Source-Language Designation: {term.source_language_term}
          </p>
        )}
      </header>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Aliases & Transliterations */}
        <div className="space-y-4 rounded-[4px] border border-line bg-surface p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            Aliases &amp; Transliteration Index
          </h2>
          <div className="space-y-2 text-xs">
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
              Searchable Transliterations
            </p>
            <p className="text-ink-2">{term.transliterations.join(" · ") || "None recorded"}</p>
            <p className="pt-2 font-mono text-[11px] uppercase tracking-wider text-accent-ink">
              Recognised Aliases
            </p>
            <p className="text-ink-2">{term.aliases.join(" · ") || "None recorded"}</p>
          </div>
        </div>

        {/* Authoritative vs Draft Translations */}
        <div className="space-y-4 rounded-[4px] border border-line bg-surface p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            Language Translations &amp; Review State
          </h2>
          {approvedTranslations.length === 0 ? (
            <p className="text-xs text-accent-ink">
              No approved secondary-language translation published yet; displays canonical English
              to avoid unreviewed translation errors.
            </p>
          ) : (
            <div className="space-y-3">
              {approvedTranslations.map((tr) => (
                <div
                  key={tr.language_tag}
                  className="space-y-1 rounded-[4px] border border-ok-line/40 bg-canvas p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold text-ok-ink">
                      [{tr.language_tag.toUpperCase()}] {tr.status} · Reviewed by{" "}
                      {tr.translator_or_reviewer} ({tr.reviewed_at})
                    </span>
                  </div>
                  <p className="font-display text-sm font-semibold text-ink">{tr.term}</p>
                  <p className="font-mono text-xs text-ink-3">
                    Transliteration: {tr.transliteration}
                  </p>
                  <p className="text-ink-2">{tr.definition}</p>
                </div>
              ))}
            </div>
          )}

          {pendingDrafts.length > 0 && (
            <div className="rounded-[4px] border border-accent-line/50 bg-accent-tint p-3 text-xs text-accent-ink">
              Pending <code className="font-mono">machine_draft</code> candidate exists for{" "}
              {pendingDrafts.map((d) => d.language_tag.toUpperCase()).join(", ")} (held outside
              authoritative copy awaiting qualified human review).
            </div>
          )}
        </div>
      </section>

      {/* Linked Verified Dossiers & Primary Sources */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-[4px] border border-line bg-surface p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            Linked Verified SAM Dossiers ({systems.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {systems.map((sys) => (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
              >
                {sys.name} →
              </Link>
            ))}
          </div>
          {relatedTerms.length > 0 && (
            <div className="pt-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
                Related Glossary Concepts
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {relatedTerms.map((rt) => (
                  <Link
                    key={rt.term_id}
                    href={`/glossary/${rt.term_id}`}
                    className="rounded-[4px] border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 hover:border-accent-line"
                  >
                    {rt.canonical_term}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-[4px] border border-line bg-surface p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            Supporting Source Provenance ({sources.length})
          </h2>
          <ul className="space-y-2 text-xs">
            {sources.map((src) => (
              <li
                key={src.source_id}
                className="rounded-[4px] border border-line bg-canvas p-3"
              >
                <p className="font-mono text-[11px] text-accent-ink">
                  {src.source_id} · Tier {src.tier} · {src.publisher}
                </p>
                {(() => {
                  const safeUrl = sanitizeExternalUrl(src.canonical_url);
                  return safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-ink hover:text-accent-ink hover:underline"
                    >
                      <span>{src.title}</span>
                      <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="mt-1 inline-block text-ink">{src.title}</span>
                  );
                })()}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
