import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { JsonLdScript } from "@/components/JsonLdScript";
import { formatResearchGapTypeLabel } from "@/domain/invariants";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  countrySummaryForSeo,
  creativeWorkJsonLd,
} from "@/services/seo";
import { formatProgrammeStatus } from "@/domain/system-labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = getAtlasService().getCountryDetail(slug);
  if (!detail) {
    return buildMetadata({
      path: `/countries/${slug}`,
      title: "Country Profile Not Found",
      description: "The requested country profile does not exist in the CoverageUniverse.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/countries/${detail.country.slug}`,
    title: `${detail.country.name} (${detail.country.iso_alpha3})`,
    description: countrySummaryForSeo(detail.country),
  });
}

export default async function CountryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = getAtlasService().getCountryDetail(slug);
  if (!detail) {
    notFound();
  }

  const { country, verifiedSystems, researchGaps, relatedOrganisations, coverageUniverse } = detail;

  const pageUrl = canonicalUrl(`/countries/${country.slug}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          creativeWorkJsonLd({
            url: pageUrl,
            name: `${country.name} (${country.iso_alpha3})`,
            description: countrySummaryForSeo(country),
            dateModified: country.last_reviewed_at,
          }),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Country Profiles", url: canonicalUrl("/countries") },
            { name: country.name, url: pageUrl },
          ]),
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/countries"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-ink hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to Global Country Index</span>
        </Link>
        <a
          href={`/api/v1/countries/${country.slug}`}
          className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
        >
          Country JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2.5 py-0.5 font-semibold text-accent-ink">
            {country.iso_alpha3} · {country.country_id}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink-2">
            {country.region_band}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink-3">
            Universe: {coverageUniverse.version}
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {country.name}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          {country.relationship_summary}
        </p>
        <p className="rounded-[4px] border border-line bg-surface p-3.5 text-xs text-ink">
          <strong className="font-mono text-accent-ink">Verification Note: </strong>
          {country.notes}
        </p>
      </header>

      {/* Linked Verified SAM Dossiers */}
      <section aria-labelledby="country-systems-heading" className="space-y-4">
        <h2 id="country-systems-heading" className="font-display text-2xl font-bold text-ink">
          Verified Systems in Atlas ({verifiedSystems.length})
        </h2>
        {verifiedSystems.length === 0 ? (
          <div className="rounded-[4px] border border-line bg-surface p-5 text-sm text-ink-2">
            Zero verified SAM dossiers are published under <strong className="text-ink">{country.name}</strong> in the current baseline ({coverageUniverse.data_cutoff}). Missing coverage reflects current research batch sequencing, not an assertion that air-defence systems do not exist.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {verifiedSystems.map((sys) => (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="flex flex-col justify-between rounded-[4px] border border-line bg-surface p-4 hover:border-accent-line"
              >
                <div>
                  <p className="font-mono text-xs text-accent-ink">
                    {formatProgrammeStatus(sys.programme_status)}
                  </p>
                  <h3 className="mt-1 font-display text-base font-semibold text-ink">
                    {sys.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{sys.summary}</p>
                </div>
                <span className="mt-3 font-mono text-xs text-accent-ink">Open Verified Dossier →</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Linked Organisations */}
      {relatedOrganisations.length > 0 && (
        <section aria-labelledby="country-orgs-heading" className="space-y-4">
          <h2 id="country-orgs-heading" className="font-display text-xl font-bold text-ink">
            Documented Organisations &amp; Agencies ({relatedOrganisations.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {relatedOrganisations.map((org) => (
              <Link
                key={org.org_id}
                href={`/organisations/${org.slug}`}
                className="rounded-[4px] border border-line bg-surface p-4 hover:border-accent-line"
              >
                <p className="font-mono text-xs uppercase text-accent-ink">
                  {org.org_type.replace(/_/g, " ")}
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-ink">{org.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Safe Public Historic Test & Industrial References */}
      {country.safe_public_sites.length > 0 && (
        <section aria-labelledby="safe-sites-heading" className="space-y-4">
          <h2 id="safe-sites-heading" className="font-display text-xl font-bold text-ink">
            Public Test Ranges &amp; Industrial References ({country.safe_public_sites.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {country.safe_public_sites.map((site) => (
              <article
                key={site.site_name}
                className="rounded-[4px] border border-line bg-surface p-4"
              >
                <p className="flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
                  <MapPin size={15} weight="bold" className="text-accent-ink" aria-hidden="true" />
                  <span>{site.site_name}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs text-accent-ink">{site.region}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{site.note}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Explicit Research Gaps */}
      <section aria-labelledby="country-gaps-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="country-gaps-heading" className="font-display text-xl font-bold text-ink">
            Logged Research Gaps ({researchGaps.length})
          </h2>
          <Link href="/research-gaps" className="font-mono text-xs text-accent-ink hover:underline">
            Inspect Full Gap Heatmap →
          </Link>
        </div>
        {researchGaps.length === 0 ? (
          <p className="text-xs text-ink-3">No standalone gaps logged for this country.</p>
        ) : (
          <div className="space-y-3">
            {researchGaps.map((g) => (
              <article
                key={g.gap_id}
                className="rounded-[4px] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-accent-ink">{g.gap_id}</span>
                  <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink">
                    {formatResearchGapTypeLabel(g.gap_type)}
                  </span>
                  <span className="text-ink-3">Priority: {g.priority_tier}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-ink">{g.domain}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">{g.description}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
