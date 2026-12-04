import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService, mergeResearchLabGovernance } from "@/application/atlas-service";
import { ResearchLabClient } from "@/components/ResearchLabClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.researchLab);

export default async function ResearchLabPage() {
  const service = getAtlasService();
  let payload = service.getResearchLabPayload();
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  if (pgRepo) {
    const [corrections, contributions] = await Promise.all([
      pgRepo.listCorrections(),
      pgRepo.listArchiveContributions(),
    ]);
    payload = mergeResearchLabGovernance(payload, corrections, contributions);
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Research Tools · Reproducible ML research lab
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/api/v1/research-lab"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              JSON Artifact API
            </Link>
            <Link
              href="/datasets"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              Dataset Releases
            </Link>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          ML Research Lab, Model Cards &amp; Release Diffs
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Inspect reproducible offline PyTorch CUDA/CPU experiments trained exclusively on synthetic
          procedural silhouettes alongside deterministic timeline audits, source URL health status,
          dataset release deltas, and a PII-sanitized public correction transparency log.
        </p>
      </header>

      <ResearchLabClient payload={payload} />
    </div>
  );
}
