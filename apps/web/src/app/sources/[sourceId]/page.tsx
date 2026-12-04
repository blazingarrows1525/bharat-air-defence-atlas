import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { JsonLdScript } from "@/components/JsonLdScript";
import { NOT_PUBLICLY_VERIFIED, sanitizeExternalUrl } from "@/domain/invariants";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  creativeWorkJsonLd,
  sourceSummaryForSeo,
} from "@/services/seo";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ sourceId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sourceId } = await params;
  const detail = getAtlasService().getSourceDetail(sourceId);
  if (!detail) {
    return buildMetadata({
      path: `/sources/${sourceId}`,
      title: "Source Record Not Found",
      description: "The requested audited source record was not found.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/sources/${detail.source.source_id}`,
    title: `${detail.source.title} (${detail.source.source_id})`,
    description: sourceSummaryForSeo(detail.source),
    ogType: "article",
  });
}

/**
 * Canonical source record page. Resolves the `/sources/<sourceId>` links emitted by the lineage,
 * industry and organisation views (previously 404, audit 2026-11-30). Data comes only from
 * `getSourceDetail`, the same service behind `GET /api/v1/sources/{sourceId}`.
 */
export default async function SourceRecordPage({ params }: Params) {
  const { sourceId } = await params;
  const service = getAtlasService();
  const detail = service.getSourceDetail(sourceId);
  if (!detail) notFound();

  const { source, citingClaims } = detail;
  const recordUrl = sanitizeExternalUrl(source.canonical_url);
  const systems = service.listSystemsCatalog({ page: 1, pageSize: 200, scope: "all" }).systems;
  const systemById = new Map(systems.map((s) => [s.system_id, s]));

  const facts: Array<{ label: string; value: string }> = [
    { label: "Publisher", value: source.publisher },
    { label: "Author", value: source.author ?? NOT_PUBLICLY_VERIFIED },
    { label: "Source type", value: source.source_type.replace(/_/g, " ") },
    { label: "Evidence tier", value: `Tier ${source.tier}` },
    { label: "Published", value: source.publication_date ?? NOT_PUBLICLY_VERIFIED },
    { label: "Accessed", value: source.accessed_date },
    { label: "Rights", value: source.rights_status },
    { label: "Syndication group", value: source.syndication_group },
  ];

  const pageUrl = canonicalUrl(`/sources/${source.source_id}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          creativeWorkJsonLd({
            url: pageUrl,
            name: source.title,
            description: sourceSummaryForSeo(source),
            dateModified: source.publication_date ?? source.accessed_date,
          }),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Source Library", url: canonicalUrl("/sources") },
            { name: source.source_id, url: pageUrl },
          ]),
        ]}
      />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Evidence & Data" },
          { label: "Source Library", href: "/sources" },
          { label: source.source_id },
        ]}
      />

      <header className="grid grid-cols-1 gap-8 border-b border-line pb-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Source record · Tier {source.tier}
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
            {source.title}
          </h1>
          {source.notes && (
            <p className="max-w-[70ch] text-base leading-relaxed text-ink-2">{source.notes}</p>
          )}
          {recordUrl && (
            <a
              href={recordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[4px] border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent-line hover:text-accent-ink"
            >
              <span>Open original record ({source.publisher})</span>
              <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
            </a>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 self-start rounded-[4px] border border-line bg-surface p-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-3">{f.label}</dt>
              <dd className="mt-0.5 text-sm text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section aria-labelledby="citing-claims-heading" className="space-y-5">
        <h2 id="citing-claims-heading" className="font-display text-2xl font-bold text-ink">
          Approved claims citing this source ({citingClaims.length})
        </h2>
        {citingClaims.length === 0 ? (
          <p className="rounded-[4px] border border-line bg-surface p-5 text-sm text-ink-2">
            No approved atomic claim currently cites this source. It may support lineage, industry
            or media records instead.
          </p>
        ) : (
          <ul className="space-y-3">
            {citingClaims.map((claim) => {
              const system = systemById.get(claim.subject_id);
              const evidence = claim.evidence.find((e) => e.source_id === source.source_id);
              return (
                <li key={claim.claim_id} className="rounded-[4px] border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="font-semibold text-accent-ink">{claim.claim_id}</span>
                    {system && (
                      <Link
                        href={`/systems/${system.slug}`}
                        className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2 hover:border-accent-line hover:text-accent-ink"
                      >
                        {system.name}
                      </Link>
                    )}
                    {claim.event_date && (
                      <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2">
                        {claim.event_date}
                      </span>
                    )}
                    <EvidenceBadge status={claim.evidence_status} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink">{claim.object_value}</p>
                  {evidence && (
                    <p className="mt-2 font-mono text-xs text-ink-3">Locator: {evidence.locator}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
