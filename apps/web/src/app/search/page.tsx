import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import {
  SEARCH_KIND_LABELS,
  SEARCH_KIND_ORDER,
  highlightParts,
  type SearchHit,
  type SearchKind,
} from "@/domain/atlas-search";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";

type Params = Promise<{ q?: string; kind?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const { q } = await searchParams;
  return buildMetadata({
    ...STATIC_ROUTE_METADATA.search,
    title: q ? `Search: ${q.slice(0, 60)}` : STATIC_ROUTE_METADATA.search.title,
    // Result pages are not indexed; the empty search page is.
    indexable: !q,
    followLinks: true,
  });
}

const EXAMPLES = ["Akash", "S-400", "cold launch", "Barak", "GODL-India", "Pechora", "1983"];

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {highlightParts(text, terms).map((part, i) =>
        part.match ? (
          <mark key={i} className="rounded-[2px] bg-accent-tint px-0.5 text-ink">
            {part.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        ),
      )}
    </>
  );
}

function HitRow({ hit, terms }: { hit: SearchHit; terms: string[] }) {
  return (
    <li className="py-4">
      <Link href={hit.href} className="group block max-w-[80ch]">
        <span className="font-display text-base font-semibold text-ink group-hover:text-accent-ink group-hover:underline">
          <Highlighted text={hit.title} terms={terms} />
        </span>
        {(hit.context || hit.date) && (
          <span className="mt-0.5 block text-xs text-ink-3">
            {[hit.context, hit.date].filter(Boolean).join(" · ")}
          </span>
        )}
        {hit.snippet && (
          <span className="mt-1.5 block text-sm leading-relaxed text-ink-2">
            <Highlighted text={hit.snippet} terms={terms} />
          </span>
        )}
      </Link>
    </li>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 120);
  const kind = SEARCH_KIND_ORDER.includes(params.kind as SearchKind) ? (params.kind as SearchKind) : null;
  const atlas = getAtlasService();
  const all = q ? atlas.searchAtlas(q) : null;
  const shown = q && kind ? atlas.searchAtlas(q, kind, 100) : all;
  const kindHref = (k: SearchKind | null) =>
    `/search?q=${encodeURIComponent(q)}${k ? `&kind=${k}` : ""}`;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Search the atlas</h1>
        <p className="text-sm leading-relaxed text-ink-2">
          Systems, missile types, claims, sources, photos and video, timeline events and glossary terms. Every word you
          type must appear in a result.
        </p>
      </header>

      <form role="search" method="GET" action="/search" className="mt-6 flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor="atlas-search" className="text-xs font-medium text-ink">
            Search terms
          </label>
          <input
            id="atlas-search"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={120}
            placeholder="A system, designation, year, publisher or term"
            className="w-full rounded-[4px] border border-line-strong bg-canvas px-3 py-2.5 text-base text-ink placeholder:text-ink-3"
          />
        </div>
        {kind && <input type="hidden" name="kind" value={kind} />}
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
        >
          <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
          <span>Search</span>
        </button>
      </form>

      {!q && (
        <section aria-labelledby="examples-heading" className="mt-10 max-w-3xl">
          <h2 id="examples-heading" className="text-sm font-semibold text-ink">
            Try
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <li key={ex}>
                <Link
                  href={`/search?q=${encodeURIComponent(ex)}`}
                  className="inline-flex rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-sm text-ink hover:border-accent-line hover:text-accent-ink"
                >
                  {ex}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {all && shown && (
        <div className="mt-8">
          <p role="status" className="text-sm text-ink-2">
            {all.total === 0
              ? `No results for “${q}”.`
              : `${all.total} ${all.total === 1 ? "result" : "results"} for “${q}”.`}
          </p>

          {all.total === 0 ? (
            <div className="mt-6 max-w-3xl space-y-2 text-sm leading-relaxed text-ink-2">
              <p>Every word has to appear in a result, matched at the start of a word. To widen the search:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>use fewer words, or a single designation such as “Akash” or “9M317M”;</li>
                <li>check the spelling of names transliterated from Hindi or Russian;</li>
                <li>
                  browse the <Link href="/catalogue" className="text-accent-ink underline">catalogue</Link> or the{" "}
                  <Link href="/glossary" className="text-accent-ink underline">glossary</Link>.
                </li>
              </ul>
            </div>
          ) : (
            <>
              <nav aria-label="Filter results by type" className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={kindHref(null)}
                  aria-current={kind === null ? "page" : undefined}
                  className={`rounded-[4px] border px-3 py-1.5 text-xs ${
                    kind === null ? "border-accent-edge bg-accent text-on-accent" : "border-line-strong bg-surface text-ink hover:border-accent-line"
                  }`}
                >
                  All ({all.total})
                </Link>
                {all.groups.map((g) => (
                  <Link
                    key={g.kind}
                    href={kindHref(g.kind)}
                    aria-current={kind === g.kind ? "page" : undefined}
                    className={`rounded-[4px] border px-3 py-1.5 text-xs ${
                      kind === g.kind ? "border-accent-edge bg-accent text-on-accent" : "border-line-strong bg-surface text-ink hover:border-accent-line"
                    }`}
                  >
                    {g.label} ({g.total})
                  </Link>
                ))}
              </nav>

              <div className="mt-8 space-y-10">
                {shown.groups.map((g) => (
                  <section key={g.kind} aria-labelledby={`results-${g.kind}`}>
                    <h2 id={`results-${g.kind}`} className="border-b border-line pb-2 font-display text-xl font-bold text-ink">
                      {SEARCH_KIND_LABELS[g.kind]} <span className="font-sans text-sm font-normal text-ink-3">({g.total})</span>
                    </h2>
                    <ul className="divide-y divide-line-soft">
                      {g.hits.map((hit) => (
                        <HitRow key={`${hit.kind}-${hit.id}`} hit={hit} terms={all.terms} />
                      ))}
                    </ul>
                    {g.total > g.hits.length && (
                      <Link href={kindHref(g.kind)} className="mt-2 inline-flex text-sm text-accent-ink underline">
                        Show all {g.total} {g.label.toLowerCase()}
                      </Link>
                    )}
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
