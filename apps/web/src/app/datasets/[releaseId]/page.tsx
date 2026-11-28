import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";

export const dynamic = "force-dynamic";

export default async function DatasetReleaseDetailPage({
  params,
}: {
  params: Promise<{ releaseId: string }>;
}) {
  const { releaseId } = await params;
  const service = getAtlasService();
  const release = service.getDatasetReleaseDetail(releaseId);

  if (!release) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/datasets"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C] hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to All Dataset Releases</span>
        </Link>
        <a
          href={`/api/v1/datasets/${release.release_id}`}
          className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
        >
          Manifest JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-semibold text-[#F3AE5C]">
            {release.release_id}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#F1F5F9]">
            Version {release.version} · Schema {release.schema_version}
          </span>
          <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 text-emerald-300">
            Status: {release.approval_status}
          </span>
          <span className="text-[#8FA1B3]">Data Cut-Off: {release.data_cutoff}</span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Release Manifest · {release.version}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">{release.summary}</p>
      </header>

      {/* Licence, Exclusions & Citation */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-5 text-xs">
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
            Licensing &amp; Third-Party Rights Caveat
          </h2>
          <p className="leading-relaxed text-[#F1F5F9]">{release.licence_statement}</p>
          <p className="leading-relaxed text-[#B0BEC5]">{release.third_party_rights_caveat}</p>
        </div>

        <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-5 text-xs">
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
            Citation &amp; Sample Included Identifiers
          </h2>
          <p className="font-mono text-[11px] leading-relaxed text-[#F3AE5C]">
            {release.citation_text}
          </p>
          <p className="font-mono text-[11px] text-[#8FA1B3]">
            Sample IDs: {release.included_record_ids_sample.join(", ")}
          </p>
        </div>
      </section>

      {/* Checksums & Download Table */}
      <section aria-labelledby="files-heading" className="space-y-4">
        <h2 id="files-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
          Deterministic Export Artifacts &amp; SHA-256 Checksums
        </h2>
        {!release.files || release.files.length === 0 ? (
          <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-5 text-xs text-[#B0BEC5]">
            This historical release manifest is preserved for schema auditability. Current deterministic{" "}
            <strong className="text-[#F1F5F9]">JSON / CSV / JSONL</strong> SHA-256 checksum artifacts
            are generated live on{" "}
            <Link href="/datasets/rel_2026_11_v4_slice4" className="text-[#F3AE5C] hover:underline">
              rel_2026_11_v4_slice4
            </Link>
            .
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Dataset release file checksums and downloads"
            className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#121923]"
          >
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#263244] bg-[#141D29] font-mono text-[11px] uppercase tracking-wider text-[#B0BEC5]">
                  <th className="px-4 py-3">Dataset</th>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Records</th>
                  <th className="px-4 py-3">SHA-256 Digest</th>
                  <th className="px-4 py-3">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {release.files.map((f) => (
                  <tr key={`${f.dataset}-${f.format}`} className="hover:bg-[#0B1016]/60">
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#F1F5F9]">
                      {f.dataset}
                    </td>
                    <td className="px-4 py-2.5 font-mono uppercase text-[#F3AE5C]">{f.format}</td>
                    <td className="px-4 py-2.5 font-mono text-[#B0BEC5]">{f.record_count}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#8FA1B3]">
                      {f.sha256}
                    </td>
                    <td className="px-4 py-2.5">
                      <a
                        href={f.download_path}
                        download
                        className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[#F3AE5C] hover:underline"
                      >
                        <DownloadSimple size={13} weight="bold" aria-hidden="true" />
                        <span>Download .{f.format}</span>
                      </a>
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
