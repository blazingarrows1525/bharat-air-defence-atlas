import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, FilmSlate, MagnifyingGlass, Question, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { formatSpecValue, sanitizeExternalUrl } from "@/domain/invariants";
import { formatMediaDateLine } from "@/domain/media-presentation";
import { ArchiveImage } from "@/components/ArchiveImage";
import { PhoneFirstSet } from "@/components/PhoneFirstSet";
import { phoneExtra } from "@/components/phone-first-set";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";

/** Dossiers listed on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 6;
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.catalogue);

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; service?: string; scope?: string }>;
}) {
  const params = await searchParams;
  const q = params.q ?? "";
  const serviceFilter = params.service ?? "";
  const scopeFilter =
    params.scope === "india_focus" || params.scope === "global_comparator" ? params.scope : "all";

  const atlas = getAtlasService();
  const catalog = atlas.listSystemsCatalog({
    q,
    service: serviceFilter,
    scope: scopeFilter,
    page: 1,
    pageSize: 50,
  });

  const indiaVerifiedCount = catalog.systems.filter(
    (s) => (s.atlas_scope ?? "india_focus") === "india_focus"
  ).length;
  const comparatorVerifiedCount = catalog.systems.filter(
    (s) => s.atlas_scope === "global_comparator"
  ).length;

  const stills = atlas.listSystemStills();
  const verifiedIds = new Set(catalog.systems.map((s) => s.system_id));
  const { indiaInventoried } = atlas.getCoverageSummary();
  const unverifiedCandidates = catalog.candidates.filter(
    (c) => !c.status.startsWith("verified_published") && !verifiedIds.has(c.candidateId) && c.candidateId !== "ctx_iadws"
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            System Catalogue &amp; Discovery Scope Register
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Verified SAM Dossiers &amp; Candidate Pipeline
          </h1>
          <p className="text-sm leading-relaxed text-ink-2">
            Only fully audited, evidence-linked systems enter the verified catalogue. Remaining
            candidate families are transparently listed below in unverified status with zero guessed
            specifications until their research batches pass review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-2 font-mono text-xs text-ink hover:border-accent-line"
          >
            <MagnifyingGlass size={13} weight="bold" aria-hidden="true" />
            <span>Search the whole atlas</span>
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-2 font-mono text-xs text-accent-ink hover:border-accent-line"
          >
            <span>Compare Side-by-Side</span>
            <ArrowRight size={13} weight="bold" aria-hidden="true" />
          </Link>
          <Link
            href="/media"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-2 font-mono text-xs text-ink hover:border-accent-line"
          >
            <span>Media Archive</span>
            <ArrowRight size={13} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Filter Bar (URL searchParams preserved) */}
      <form
        method="GET"
        action="/catalogue"
        className="grid grid-cols-2 items-end gap-3 rounded-[4px] border border-line bg-surface p-4 sm:grid-cols-12 sm:gap-4"
      >
        <div className="col-span-2 flex flex-col gap-2 sm:col-span-4">
          <label htmlFor="cat-search" className="text-xs font-medium text-ink">
            Search verified systems or variant aliases
          </label>
          <div className="relative">
            <input
              id="cat-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search name, alias, variant..."
              className="w-full rounded-[4px] border border-line-strong bg-canvas py-2 pl-3 pr-9 text-sm text-ink placeholder:text-ink-3"
            />
            <MagnifyingGlass
              size={16}
              className="pointer-events-none absolute right-3 top-2.5 text-ink-3"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:col-span-3">
          <label htmlFor="cat-service" className="text-xs font-medium text-ink">
            Filter by Armed Service
          </label>
          <select
            id="cat-service"
            name="service"
            defaultValue={serviceFilter}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="">All Services</option>
            <option value="svc_iaf">Indian Air Force (IAF)</option>
            <option value="svc_army">Indian Army</option>
            <option value="svc_navy">Indian Navy</option>
          </select>
        </div>

        <div className="flex flex-col gap-2 sm:col-span-2">
          <label htmlFor="cat-scope" className="text-xs font-medium text-ink">
            Atlas Scope
          </label>
          <select
            id="cat-scope"
            name="scope"
            defaultValue={scopeFilter}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Verified</option>
            <option value="india_focus">India Focus Only</option>
            <option value="global_comparator">Global Comparators Only</option>
          </select>
        </div>

        <div className="col-span-2 flex gap-2 sm:col-span-3">
          <button
            type="submit"
            className="flex-1 rounded-[4px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
          >
            Apply Filters
          </button>
          {(q || serviceFilter || scopeFilter !== "all") && (
            <Link
              href="/catalogue"
              className="inline-flex items-center justify-center rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-xs text-ink-2 hover:text-ink"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      {/* Verified Systems Section */}
      <section aria-labelledby="verified-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="verified-heading" className="font-display text-xl font-bold text-ink">
            Verified Published Dossiers ({catalog.systems.length} total: {indiaVerifiedCount} India Focus + {comparatorVerifiedCount} Global Comparators)
          </h2>
          <span className="font-mono text-xs text-ink-3">
            Dataset {catalog.datasetVersion}
          </span>
        </div>

        {catalog.systems.length === 0 ? (
          <div
            role="status"
            className="rounded-[4px] border border-line bg-surface p-8 text-center"
          >
            <Question size={28} className="mx-auto text-ink-3" aria-hidden="true" />
            <h3 className="mt-3 font-display text-base font-semibold text-ink">
              No verified dossiers match your current filters
            </h3>
            <p className="mt-1 text-xs text-ink-2">
              No published dossier matches this search or service filter. Clear the filters to see
              every verified system, or inspect the candidate register below.
            </p>
            <Link
              href="/catalogue"
              className="mt-4 inline-flex rounded-[4px] border border-line-strong px-4 py-2 text-xs font-medium text-accent-ink hover:border-accent-line"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <PhoneFirstSet
            className="space-y-4"
            total={catalog.systems.length}
            firstSet={PHONE_FIRST_SET}
            noun="verified dossiers"
          >
            {catalog.systems.map((sys, index) => {
              const variants = catalog.variants.filter((v) => v.system_id === sys.system_id);
              const media = stills.get(sys.system_id) ?? { still: null, photos: 0, videos: 0 };
              const still = media.still;
              const stillUrl = still?.thumbnail_url ? sanitizeExternalUrl(still.thumbnail_url) : null;
              return (
                <article
                  key={sys.system_id}
                  {...phoneExtra(index, PHONE_FIRST_SET)}
                  className="atlas-hover-card grid grid-cols-1 overflow-hidden rounded-[4px] border border-line bg-surface md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
                >
                  <figure className="flex flex-col border-b border-line bg-canvas md:border-b-0 md:border-r">
                    <Link
                      href={`/systems/${sys.slug}`}
                      className="group relative block aspect-[4/3] w-full overflow-hidden bg-surface-2"
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      {still && stillUrl ? (
                        <ArchiveImage
                          src={stillUrl}
                          alt=""
                          width={still.image_width}
                          height={still.image_height}
                          loading={index < 2 ? "eager" : "lazy"}
                          sizes="(max-width: 768px) 100vw, 42vw"
                          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <span className="atlas-grid-bg flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                          <Camera size={24} weight="bold" className="text-ink-3" />
                          <span className="max-w-[32ch] text-xs leading-relaxed text-ink-2">
                            No rights-cleared photograph of this system is in the archive yet. The dossier has its
                            schematic and sources.
                          </span>
                        </span>
                      )}
                    </Link>
                    {still ? (
                      <figcaption className="space-y-0.5 px-4 py-3 text-xs leading-relaxed text-ink-3">
                        <span className="block font-medium text-ink-2">{still.title}</span>
                        <span className="block">
                          {still.publisher} · {formatMediaDateLine(still)} · {still.licence_label}
                        </span>
                      </figcaption>
                    ) : null}
                  </figure>

                  <div className="flex flex-col p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      {sys.atlas_scope === "global_comparator" ? (
                        <span className="inline-flex items-center gap-1 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 px-2 py-0.5 font-mono text-xs text-accent-ink">
                          <span>Global Comparator · Not in Indian Service ({sys.country_of_origin ?? "Global"})</span>
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-ok-line/40 bg-ok-tint px-2 py-0.5 font-mono text-xs text-ok-ink">
                            <ShieldCheck size={14} weight="bold" aria-hidden="true" />
                            <span>Verified Published Dossier</span>
                          </span>
                          {sys.lead_services.length > 0 && (
                            <span className="rounded-[4px] border border-line-strong px-2 py-0.5 font-mono text-xs text-ink-2">
                              {sys.lead_services.map((s) => s.replace("svc_", "").toUpperCase()).join(" · ")}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-bold text-ink">
                      <Link href={`/systems/${sys.slug}`} className="hover:text-accent-ink">
                        {sys.name}
                      </Link>
                    </h3>
                    <p className="mt-1 font-mono text-xs text-ink-3">Aliases: {sys.aliases.join(" · ")}</p>

                    <p className="mt-4 max-w-[70ch] text-sm leading-relaxed text-ink-2">{sys.summary}</p>

                    {variants.length > 0 && (
                      <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2 border-t border-line pt-4 sm:grid-cols-2">
                        {variants.map((v) => {
                          const rangeMin = formatSpecValue(v.specs.range_km_min);
                          const rangeMax = formatSpecValue(v.specs.range_km_max);
                          return (
                            <li key={v.variant_id} className="text-sm leading-relaxed">
                              <span className="font-semibold text-ink">{v.name}</span>
                              <span className="block font-mono text-xs text-ink-3">
                                {v.guidance_type} · Range{" "}
                                {rangeMin.verified && rangeMax.verified
                                  ? `${v.specs.range_km_min?.value} to ${v.specs.range_km_max?.value} km`
                                  : rangeMax.display}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                      <span className="inline-flex items-center gap-3 font-mono text-xs text-ink-3">
                        <span className="inline-flex items-center gap-1">
                          <Camera size={13} weight="bold" aria-hidden="true" />
                          {media.photos} {media.photos === 1 ? "photo" : "photos"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FilmSlate size={13} weight="bold" aria-hidden="true" />
                          {media.videos} {media.videos === 1 ? "clip" : "clips"}
                        </span>
                      </span>
                      <Link
                        href={`/systems/${sys.slug}`}
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
                      >
                        <span>Open Full Dossier</span>
                        <ArrowRight size={15} weight="bold" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </PhoneFirstSet>
        )}
      </section>

      {/* Queued Unverified Candidate Table */}
      <section aria-labelledby="candidates-heading" className="space-y-4">
        <div>
          <h2 id="candidates-heading" className="font-display text-xl font-bold text-ink">
            Queued Discovery Candidates ({unverifiedCandidates.length} Unverified Families)
          </h2>
          <p className="mt-1 text-xs text-ink-2">
            Tracked in <code className="font-mono text-accent-ink">SYSTEM_CANDIDATES.md</code>.
            Whenever an unverified candidate remains queued, specifications and induction claims
            are intentionally omitted until source verification completes.
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Queued discovery candidate SAM families table"
          className="overflow-x-auto rounded-[4px] border border-line bg-surface focus:outline-none focus:ring-2 focus:ring-accent-edge"
        >
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-line bg-canvas font-mono uppercase tracking-wider text-ink-3">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Proposed Role</th>
                <th className="px-4 py-3">Lead Service(s)</th>
                <th className="px-4 py-3">Initial Research Lead</th>
                <th className="px-4 py-3">Register Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {unverifiedCandidates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-5 text-center font-mono text-xs text-ok-ink">
                    All {indiaInventoried} inventoried India candidate families are verified and published. No unverified family remains in the register.
                  </td>
                </tr>
              ) : (
                unverifiedCandidates.map((cand) => (
                  <tr key={cand.candidateId} className="hover:bg-surface-2/60">
                    <td className="px-4 py-3 font-medium text-ink">{cand.name}</td>
                    <td className="px-4 py-3 font-mono text-ink-2">{cand.taxonomy}</td>
                    <td className="px-4 py-3 text-ink-2">{cand.services}</td>
                    <td className="px-4 py-3 text-ink-3">{cand.initialLead}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-[4px] border border-line-strong bg-canvas px-2 py-0.5 font-mono text-xs text-ink-2">
                        {cand.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
