import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { ArchiveContributionFormClient } from "@/components/ArchiveContributionFormClient";

export const dynamic = "force-dynamic";

export default function ContributePage() {
  const atlas = getAtlasService();
  const catalog = atlas.listSystemsCatalog({ page: 1, pageSize: 50, scope: "india_focus" });

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.12 #1 · Consent-Gated Archive &amp; Oral-History Programme
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/methodology"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Read Verification Protocol
            </Link>
            <Link
              href="/research-lab"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              Anonymized Queue Counts
            </Link>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Contribute Oral Histories or Archival Leads (Quarantined Review)
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Historians, librarians, veterans, and museum curators can submit non-sensitive historical
          leads or open-licensed photographs. Submissions remain strictly quarantined until verified
          independently and never enter public search or RAG indexing automatically.
        </p>
      </header>

      <ArchiveContributionFormClient systems={catalog.systems} />
    </div>
  );
}
