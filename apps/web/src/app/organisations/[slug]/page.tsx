import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import {
  formatAgreementStatusLabel,
  formatOrgRoleLabel,
  isEarlyStagePartnershipStatus,
} from "@/domain/invariants";

export const dynamic = "force-dynamic";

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

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <header className="space-y-4 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <Link href="/industry" className="text-[#F3AE5C] hover:underline">
            &lt;- Industry Graph
          </Link>
          <span className="text-[#8FA1B3]">·</span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2 py-0.5 text-[#F1F5F9]">
            {organisation.org_type.replace(/_/g, " ")}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2 py-0.5 text-[#B0BEC5]">
            {organisation.country}
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          {organisation.name}
        </h1>
        {organisation.summary && (
          <p className="max-w-3xl text-base leading-relaxed text-[#B0BEC5]">
            {organisation.summary}
          </p>
        )}
      </header>

      {/* Linked SAM Systems & Roles */}
      <section aria-labelledby="org-systems-heading" className="space-y-4">
        <h2 id="org-systems-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Verified System Participations ({relatedSystems.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {relatedSystems.map((sys) => {
            const rolesForSys = organisation.roles.filter((r) => r.system_id === sys.system_id);
            return (
              <Link
                key={sys.system_id}
                href={`/systems/${sys.slug}`}
                className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 transition hover:border-[#F3AE5C]"
              >
                <p className="font-mono text-[11px] uppercase text-[#F3AE5C]">
                  {sys.programme_status.replace(/_/g, " ")}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-[#F1F5F9]">{sys.name}</h3>
                {rolesForSys.map((r) => (
                  <p key={`${r.claim_id}-${r.edge_type}`} className="mt-1.5 text-xs text-[#B0BEC5]">
                    <span className="font-mono text-[#F3AE5C]">{r.edge_type}:</span> {r.notes}
                  </p>
                ))}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Typed Agreements & Partnerships */}
      <section aria-labelledby="org-rels-heading" className="space-y-4">
        <h2 id="org-rels-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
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
                    ? "border-dashed border-[#E08E36]/70 bg-[#17181E]"
                    : "border-[#263244] bg-[#121923]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className={earlyStage ? "text-[#F3AE5C]" : "text-[#6EE7B7]"}>
                    {formatAgreementStatusLabel(rel.status)}
                  </span>
                  <span className="text-[#8FA1B3]">
                    {rel.start_date ?? "Date N/A"}
                    {rel.end_date ? ` to ${rel.end_date}` : ""}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#F1F5F9]">
                  {rel.from_organisation_name} ({formatOrgRoleLabel(rel.from_role)}) -&gt;{" "}
                  {rel.to_organisation_name} ({formatOrgRoleLabel(rel.to_role)})
                </p>
                <p className="text-xs leading-relaxed text-[#B0BEC5]">{rel.summary}</p>
                <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                  {rel.source_ids.map((sid) => (
                    <Link
                      key={sid}
                      href={`/sources/${sid}`}
                      className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#F3AE5C] hover:underline"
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
        <h2 id="org-claims-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Supporting Atomic Claims ({relatedClaims.length})
        </h2>
        <div className="space-y-3">
          {relatedClaims.map((claim) => (
            <div
              key={claim.claim_id}
              className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <EvidenceBadge status={claim.evidence_status} />
                <span className="font-mono text-xs text-[#8FA1B3]">
                  {claim.claim_id} · {claim.event_date ?? "Undated"}
                </span>
              </div>
              <p className="text-sm text-[#F1F5F9]">{claim.object_value}</p>
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                {claim.evidence.map((ev) => (
                  <Link
                    key={ev.evidence_id}
                    href={`/sources/${ev.source_id}`}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#F3AE5C] hover:underline"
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
