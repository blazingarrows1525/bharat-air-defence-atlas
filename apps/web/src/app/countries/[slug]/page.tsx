import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { formatResearchGapTypeLabel } from "@/domain/invariants";

export const dynamic = "force-dynamic";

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

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/countries"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C] hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to Global Country Index</span>
        </Link>
        <a
          href={`/api/v1/countries/${country.slug}`}
          className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
        >
          Country JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-semibold text-[#F3AE5C]">
            {country.iso_alpha3} · {country.country_id}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#B0BEC5]">
            {country.region_band}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#8FA1B3]">
            Universe: {coverageUniverse.version}
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          {country.name}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          {country.relationship_summary}
        </p>
        <p className="rounded-[4px] border border-[#263244] bg-[#121923] p-3.5 text-xs text-[#F1F5F9]">
          <strong className="font-mono text-[#F3AE5C]">Verification Note: </strong>
          {country.notes}
        </p>
      </header>

      {/* Linked Verified SAM Dossiers */}
      <section aria-labelledby="country-systems-heading" className="space-y-4">
        <h2 id="country-systems-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
          Verified Systems in Atlas ({verifiedSystems.length})
        </h2>
        {verifiedSystems.length === 0 ? (
          <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 text-sm text-[#B0BEC5]">
            Zero verified SAM dossiers are published under <strong className="text-[#F1F5F9]">{country.name}</strong> in the current baseline ({coverageUniverse.data_cutoff}). Missing coverage reflects current research batch sequencing, not an assertion that air-defence systems do not exist.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {verifiedSystems.map((sys) => (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-4 hover:border-[#F3AE5C]"
              >
                <div>
                  <p className="font-mono text-xs text-[#F3AE5C]">
                    {sys.programme_status.replace(/_/g, " ")}
                  </p>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#F1F5F9]">
                    {sys.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#B0BEC5]">{sys.summary}</p>
                </div>
                <span className="mt-3 font-mono text-xs text-[#F3AE5C]">Open Verified Dossier →</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Linked Organisations */}
      {relatedOrganisations.length > 0 && (
        <section aria-labelledby="country-orgs-heading" className="space-y-4">
          <h2 id="country-orgs-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            Documented Organisations &amp; Agencies ({relatedOrganisations.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {relatedOrganisations.map((org) => (
              <Link
                key={org.org_id}
                href={`/organisations/${org.slug}`}
                className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 hover:border-[#F3AE5C]"
              >
                <p className="font-mono text-[11px] uppercase text-[#F3AE5C]">
                  {org.org_type.replace(/_/g, " ")}
                </p>
                <p className="mt-1 font-display text-sm font-semibold text-[#F1F5F9]">{org.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Safe Public Historic Test & Industrial References */}
      {country.safe_public_sites.length > 0 && (
        <section aria-labelledby="safe-sites-heading" className="space-y-4">
          <h2 id="safe-sites-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            Public Test Ranges &amp; Industrial References ({country.safe_public_sites.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {country.safe_public_sites.map((site) => (
              <article
                key={site.site_name}
                className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
              >
                <p className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#F1F5F9]">
                  <MapPin size={15} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
                  <span>{site.site_name}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs text-[#F3AE5C]">{site.region}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#B0BEC5]">{site.note}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Explicit Research Gaps */}
      <section aria-labelledby="country-gaps-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="country-gaps-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            Logged Research Gaps ({researchGaps.length})
          </h2>
          <Link href="/research-gaps" className="font-mono text-xs text-[#F3AE5C] hover:underline">
            Inspect Full Gap Heatmap →
          </Link>
        </div>
        {researchGaps.length === 0 ? (
          <p className="text-xs text-[#8FA1B3]">No standalone gaps logged for this country.</p>
        ) : (
          <div className="space-y-3">
            {researchGaps.map((g) => (
              <article
                key={g.gap_id}
                className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-[#F3AE5C]">{g.gap_id}</span>
                  <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#F1F5F9]">
                    {formatResearchGapTypeLabel(g.gap_type)}
                  </span>
                  <span className="text-[#8FA1B3]">Priority: {g.priority_tier}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#F1F5F9]">{g.domain}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">{g.description}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
