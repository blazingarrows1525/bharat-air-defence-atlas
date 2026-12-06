import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { JsonLdScript } from "@/components/JsonLdScript";
import {
  formatAgreementStatusLabel,
  formatOrgRoleLabel,
  isEarlyStagePartnershipStatus,
} from "@/domain/invariants";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  creativeWorkJsonLd,
  organisationSummaryForSeo,
} from "@/services/seo";
import { formatProgrammeStatus } from "@/domain/system-labels";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = getAtlasService().getOrganisationDetail(slug);
  if (!detail) {
    return buildMetadata({
      path: `/organisations/${slug}`,
      title: "Organisation Not Found",
      description: "The requested defence organisation profile was not found.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/organisations/${detail.organisation.slug}`,
    title: detail.organisation.name,
    description: organisationSummaryForSeo(detail.organisation),
  });
}

export default async function OrganisationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = getAtlasService().getOrganisationDetail(slug);
  if (!detail) {
    notFound();
  }

  const { organisation, relationships, relatedClaims, relatedSystems } = detail;

  const pageUrl = canonicalUrl(`/organisations/${organisation.slug}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          creativeWorkJsonLd({
            url: pageUrl,
            name: organisation.name,
            description: organisationSummaryForSeo(organisation),
          }),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Defence Industry", url: canonicalUrl("/industry") },
            { name: organisation.name, url: pageUrl },
          ]),
        ]}
      />
      <header className="space-y-4 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <Link href="/industry" className="text-accent-ink hover:underline">
            &lt;- Industry Graph
          </Link>
          <span className="text-ink-3">·</span>
          <span className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-ink">
            {organisation.org_type.replace(/_/g, " ")}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-ink-2">
            {organisation.country}
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {organisation.name}
        </h1>
        {organisation.summary && (
          <p className="max-w-3xl text-base leading-relaxed text-ink-2">
            {organisation.summary}
          </p>
        )}
      </header>

      {/* Linked SAM Systems & Roles */}
      <section aria-labelledby="org-systems-heading" className="space-y-4">
        <h2 id="org-systems-heading" className="font-display text-xl font-bold text-ink">
          Verified System Participations ({relatedSystems.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {relatedSystems.map((sys) => {
            const rolesForSys = organisation.roles.filter((r) => r.system_id === sys.system_id);
            return (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="rounded-[4px] border border-line bg-surface p-4 transition hover:border-accent-line"
              >
                <p className="font-mono text-xs uppercase text-accent-ink">
                  {formatProgrammeStatus(sys.programme_status)}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-ink">{sys.name}</h3>
                {rolesForSys.map((r) => (
                  <p key={`${r.claim_id}-${r.edge_type}`} className="mt-1.5 text-xs text-ink-2">
                    <span className="font-mono text-accent-ink">{r.edge_type}:</span> {r.notes}
                  </p>
                ))}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Typed Agreements & Partnerships */}
      <section aria-labelledby="org-rels-heading" className="space-y-4">
        <h2 id="org-rels-heading" className="font-display text-xl font-bold text-ink">
          Typed Industrial Agreements &amp; Bilateral Links ({relationships.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {relationships.map((rel) => {
            const earlyStage = isEarlyStagePartnershipStatus(rel.status);
            return (
              <div
                key={rel.relationship_id}
                className={`space-y-3 rounded-[4px] border p-4 ${
                  earlyStage
                    ? "border-dashed border-accent-edge/70 bg-surface-4"
                    : "border-line bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className={earlyStage ? "text-accent-ink" : "text-ok-ink"}>
                    {formatAgreementStatusLabel(rel.status)}
                  </span>
                  <span className="text-ink-3">
                    {rel.start_date ?? "Date N/A"}
                    {rel.end_date ? ` to ${rel.end_date}` : ""}
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink">
                  {rel.from_organisation_name} ({formatOrgRoleLabel(rel.from_role)}) -&gt;{" "}
                  {rel.to_organisation_name} ({formatOrgRoleLabel(rel.to_role)})
                </p>
                <p className="text-xs leading-relaxed text-ink-2">{rel.summary}</p>
                <div className="flex flex-wrap gap-2 font-mono text-xs">
                  {rel.source_ids.map((sid) => (
                    <Link
                      key={sid}
                      href={`/sources/${sid}`}
                      className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-accent-ink hover:underline"
                    >
                      Source: {sid}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backing Claims */}
      <section aria-labelledby="org-claims-heading" className="space-y-4">
        <h2 id="org-claims-heading" className="font-display text-xl font-bold text-ink">
          Supporting Atomic Claims ({relatedClaims.length})
        </h2>
        <div className="space-y-3">
          {relatedClaims.map((claim) => (
            <div
              key={claim.claim_id}
              className="space-y-2 rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <EvidenceBadge status={claim.evidence_status} />
                <span className="font-mono text-xs text-ink-3">
                  {claim.claim_id} · {claim.event_date ?? "Undated"}
                </span>
              </div>
              <p className="text-sm text-ink">{claim.object_value}</p>
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-xs">
                {claim.evidence.map((ev) => (
                  <Link
                    key={ev.evidence_id}
                    href={`/sources/${ev.source_id}`}
                    className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-accent-ink hover:underline"
                  >
                    {ev.source_id}: {ev.locator}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
