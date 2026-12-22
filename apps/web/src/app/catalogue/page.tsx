import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, Question } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { catalogueOrder } from "@/domain/catalogue-order";
import { sanitizeExternalUrl } from "@/domain/invariants";
import { formatProgrammeStatus, formatTaxonomyLabel } from "@/domain/system-labels";
import { ArchiveImage } from "@/components/ArchiveImage";
import { PhoneFirstSet } from "@/components/PhoneFirstSet";
import { phoneExtra } from "@/components/phone-first-set";
import type { MissileFactKey } from "@/domain/types";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";

/** Dossiers listed on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 6;
/** Missile facts shown on a catalogue row. */
const CARD_FACTS: MissileFactKey[] = ["length_mm", "mass_kg", "range_km_max"];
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

  const systems = catalogueOrder(catalog.systems);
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
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">Every system in the atlas</h1>
          <p className="max-w-[62ch] text-base leading-relaxed text-ink-2">
            A system is listed once its record has been checked against its sources. Where nobody has published a figure, the
            atlas says so instead of guessing.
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
            Name or designation
          </label>
          <div className="relative">
            <input
              id="cat-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Akash, SA-3, 48N6"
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
            Service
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
            Show
          </label>
          <select
            id="cat-scope"
            name="scope"
            defaultValue={scopeFilter}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">Every system</option>
            <option value="india_focus">India only</option>
            <option value="global_comparator">Comparison systems only</option>
          </select>
        </div>

        <div className="col-span-2 flex gap-2 sm:col-span-3">
          <button
            type="submit"
            className="flex-1 rounded-[4px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
          >
            Apply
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
            {catalog.systems.length} {catalog.systems.length === 1 ? "system" : "systems"}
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
              No system matches those filters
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
            className="space-y-3"
            total={catalog.systems.length}
            firstSet={PHONE_FIRST_SET}
            noun="verified dossiers"
          >
            {systems.map((sys, index) => {
              const media = stills.get(sys.system_id) ?? { still: null, photos: 0, videos: 0 };
              const still = media.still;
              const stillUrl = still?.thumbnail_url ? sanitizeExternalUrl(still.thumbnail_url) : null;
              const comparator = sys.atlas_scope === "global_comparator";
              const first = index === 0 || (systems[index - 1]?.atlas_scope === "global_comparator") !== comparator;
              // The same cited facts as the dossier, all from one missile so they describe one thing.
              const missiles = atlas.listMissileTypes(sys.system_id);
              const round = missiles.find((m) => m.facts.some((f) => f.value !== null && CARD_FACTS.includes(f.key))) ?? missiles[0];
              const figure = (key: MissileFactKey) => round?.facts.find((f) => f.key === key && f.value !== null)?.value ?? null;
              const length = figure("length_mm");
              const weight = figure("mass_kg");
              const range = figure("range_km_max");
              return (
                <React.Fragment key={sys.system_id}>
                  {first && (
                    <h3 {...phoneExtra(index, PHONE_FIRST_SET)} className="pb-1 pt-8 font-display text-2xl font-bold text-ink first:pt-0">
                      {comparator ? `For comparison, not in Indian service (${comparatorVerifiedCount})` : `India (${indiaVerifiedCount})`}
                    </h3>
                  )}
                  <article
                    {...phoneExtra(index, PHONE_FIRST_SET)}
                    className="atlas-hover-card grid gap-x-6 gap-y-3 border border-line bg-surface p-3 sm:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_19rem]"
                  >
                    <figure>
                      <Link href={`/systems/${sys.slug}`} className="block aspect-[16/9] overflow-hidden bg-surface-2 sm:aspect-[3/2]" tabIndex={-1} aria-hidden="true">
                        {still && stillUrl ? (
                          <ArchiveImage
                            src={stillUrl}
                            alt=""
                            width={still.image_width}
                            height={still.image_height}
                            loading={index < 4 ? "eager" : "lazy"}
                            sizes="(max-width: 640px) 100vw, 13rem"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="atlas-grid-bg flex h-full items-center p-3 text-xs leading-snug text-ink-2">
                            No rights-cleared photograph of this system is in the archive yet.
                          </span>
                        )}
                      </Link>
                      {still && (
                        <figcaption className="mt-1.5 text-xs leading-snug text-ink-3">
                          {still.publisher}, {still.licence_label}
                        </figcaption>
                      )}
                    </figure>

                    <div className="min-w-0">
                      <h4 className="font-display text-2xl font-bold leading-tight text-ink">
                        <Link href={`/systems/${sys.slug}`} className="hover:text-accent-ink">
                          {sys.name}
                        </Link>
                      </h4>
                      <p className="mt-1 text-sm text-accent-ink">
                        {formatTaxonomyLabel(sys.taxonomy_category)}
                        {comparator ? `, ${sys.country_of_origin ?? "other countries"}` : `. ${formatProgrammeStatus(sys.programme_status)}`}
                      </p>
                      <p className="mt-2 line-clamp-3 max-w-[70ch] text-sm leading-relaxed text-ink-2">{sys.summary}</p>
                    </div>

                    <div className="text-sm sm:col-start-2 lg:col-start-3 lg:border-l lg:border-line lg:pl-6">
                      {round && <p className="mb-2 text-ink-2">{round.name}</p>}
                      <dl className="atlas-figures grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 lg:grid-cols-2">
                      {(
                        [
                          ["Length", length ? `${(length / 1000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} m` : null],
                          ["Weight", weight ? `${weight.toLocaleString("en-IN")} kg` : null],
                          ["Range", range ? `${range} km` : null],
                          ["Photos and film", `${media.photos + media.videos}`],
                        ] as const
                      ).map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-ink-3">{label}</dt>
                          <dd className={value ? "font-display text-lg font-semibold text-ink" : "text-ink-3"}>{value ?? "Not published"}</dd>
                        </div>
                      ))}
                      </dl>
                    </div>
                  </article>
                </React.Fragment>
              );
            })}
          </PhoneFirstSet>
        )}
      </section>

      {/* Families known but not yet checked. */}
      <section aria-labelledby="candidates-heading" className="space-y-4">
        <div>
          <h2 id="candidates-heading" className="font-display text-2xl font-bold text-ink">
            Waiting to be checked
          </h2>
          <p className="mt-1 max-w-[62ch] text-base leading-relaxed text-ink-2">
            {unverifiedCandidates.length === 0
              ? `Nothing is waiting. All ${indiaInventoried} India families the atlas knows of are published.`
              : `${unverifiedCandidates.length} more families are known but not yet checked, so no figures are shown for them.`}
          </p>
        </div>

        {unverifiedCandidates.length > 0 && (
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
              {unverifiedCandidates.map((cand) => (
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
                ))}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </div>
  );
}
