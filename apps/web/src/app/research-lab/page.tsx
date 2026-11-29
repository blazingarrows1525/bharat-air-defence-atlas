import React from "react";
import Link from "next/link";
import { getAtlasService, mergeResearchLabGovernance } from "@/application/atlas-service";
import { ResearchLabClient } from "@/components/ResearchLabClient";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";

export const dynamic = "force-dynamic";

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
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 12 &amp; Section 23.12 · Reproducible ML Research Lab &amp; Provenance Analytics
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/api/v1/research-lab"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              JSON Artifact API
            </Link>
            <Link
              href="/datasets"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              Dataset Releases
            </Link>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          ML Research Lab, Model Cards &amp; Release Diffs
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Inspect reproducible offline PyTorch CUDA/CPU experiments trained exclusively on synthetic
          procedural silhouettes alongside deterministic timeline audits, source URL health status,
          dataset release deltas, and a PII-sanitized public correction transparency log.
        </p>
      </header>

      <ResearchLabClient payload={payload} />
    </div>
  );
}
