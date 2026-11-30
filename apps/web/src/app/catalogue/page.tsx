import React from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, Question, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { formatSpecValue } from "@/domain/invariants";

export const dynamic = "force-dynamic";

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

  const verifiedIds = new Set(catalog.systems.map((s) => s.system_id));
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
        className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="flex flex-col gap-2 sm:col-span-4">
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

        <div className="flex gap-2 sm:col-span-3">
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
              Release 2 contains verified dossiers for Akash, S-75 Dvina, S-125 Pechora, Sea Cat,
              and M-1 Volna across IAF, Indian Army, and Indian Navy service. Try clearing filters
              or inspect the queued candidate register below.
            </p>
            <Link
              href="/catalogue"
              className="mt-4 inline-flex rounded-[4px] border border-line-strong px-4 py-2 text-xs font-medium text-accent-ink hover:border-accent-line"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {catalog.systems.map((sys) => {
              const variants = catalog.variants.filter((v) => v.system_id === sys.system_id);
              return (
                <article
                  key={sys.system_id}
                  className="rounded-[4px] border border-line bg-surface p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {sys.atlas_scope === "global_comparator" ? (
                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-amber-500/40 bg-accent-tint-3 px-2 py-0.5 font-mono text-xs text-accent-ink">
                            <span>Global Comparator · Not in Indian Service ({sys.country_of_origin ?? "Global"})</span>
                          </span>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 font-mono text-xs text-emerald-300">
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
                      <h3 className="font-display text-2xl font-bold text-ink">
                        <Link href={`/systems/${sys.slug}`} className="hover:text-accent-ink">
                          {sys.name}
                        </Link>
                      </h3>
                      <p className="font-mono text-xs text-ink-3">
                        Aliases: {sys.aliases.join(" · ")}
                      </p>
                    </div>

                    <Link
                      href={`/systems/${sys.slug}`}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
                    >
                      <span>Open Full Dossier</span>
                      <ArrowRight size={15} weight="bold" aria-hidden="true" />
                    </Link>
                  </div>

                  <p className="mt-4 max-w-[75ch] text-sm leading-relaxed text-ink-2">
                    {sys.summary}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    {variants.map((v) => {
                      const rangeMin = formatSpecValue(v.specs.range_km_min);
                      const rangeMax = formatSpecValue(v.specs.range_km_max);
                      return (
                        <div
                          key={v.variant_id}
                          className="rounded-[4px] border border-line bg-canvas p-3.5"
                        >
                          <p className="font-display text-sm font-semibold text-ink">
                            {v.name}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-ink-3">
                            {v.guidance_type}
                          </p>
                          <p className="mt-2 font-mono text-xs text-accent-ink">
                            Range:{" "}
                            {rangeMin.verified && rangeMax.verified
                              ? `${v.specs.range_km_min?.value} to ${v.specs.range_km_max?.value} km`
                              : rangeMax.display}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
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
                  <td colSpan={5} className="px-4 py-5 text-center font-mono text-xs text-emerald-300">
                    All 22 / 22 India candidate families in SYSTEM_CANDIDATES.md are verified &amp; published — 0 unverified SAM families remain.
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
                      <span className="inline-flex rounded-[4px] border border-line-strong bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-2">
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
