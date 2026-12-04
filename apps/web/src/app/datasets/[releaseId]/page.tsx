import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { JsonLdScript } from "@/components/JsonLdScript";
import type { DatasetReleaseRecord } from "@/domain/types";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  datasetReleaseJsonLd,
} from "@/services/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ releaseId: string }>;
}): Promise<Metadata> {
  const { releaseId } = await params;
  const release = getAtlasService().getDatasetReleaseDetail(releaseId);
  if (!release) {
    return buildMetadata({
      path: `/datasets/${releaseId}`,
      title: "Dataset Release Not Found",
      description: "The requested dataset release manifest was not found.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/datasets/${release.release_id}`,
    title: `Dataset Release ${release.version} (${release.release_id})`,
    description: release.summary,
  });
}

/** Says where the digests below come from (Slice F9, B-08). */
function FreezeNotice({ release }: { release: DatasetReleaseRecord }) {
  if (release.freeze_status === "frozen") {
    const changed = (release.files ?? []).filter((f) => !f.matches_release).length;
    return (
      <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
        These SHA-256 digests were frozen on {release.frozen_at}, when the release was published, and never
        change. Downloads always serve the current data, so each file is checked against its published digest.{" "}
        {changed === 0
          ? "Every current download is still identical to the release."
          : `${changed} of ${release.files?.length ?? 0} current downloads have changed since the release.`}
      </p>
    );
  }
  if (release.freeze_status === "provisional") {
    return (
      <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
        These digests are computed from the current data because this release has not been frozen yet. They
        change whenever the data changes.
      </p>
    );
  }
  return (
    <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
      Checksums were not stored when this release was published (before Slice F9), so they cannot be
      reproduced now. The release record is kept for its scope, counts and citation.
    </p>
  );
}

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

  const pageUrl = canonicalUrl(`/datasets/${release.release_id}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          datasetReleaseJsonLd(release, pageUrl),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Open Datasets", url: canonicalUrl("/datasets") },
            { name: release.version, url: pageUrl },
          ]),
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/datasets"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-ink hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to All Dataset Releases</span>
        </Link>
        <a
          href={`/api/v1/datasets/${release.release_id}`}
          className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
        >
          Manifest JSON
        </a>
      </div>

      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2.5 py-0.5 font-semibold text-accent-ink">
            {release.release_id}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink">
            Version {release.version} · Schema {release.schema_version}
          </span>
          <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 text-emerald-300">
            Status: {release.approval_status}
          </span>
          <span className="text-ink-3">Data Cut-Off: {release.data_cutoff}</span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Release Manifest · {release.version}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">{release.summary}</p>
      </header>

      {/* Licence, Exclusions & Citation */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-[4px] border border-line bg-surface p-5 text-xs">
          <h2 className="font-display text-base font-semibold text-ink">
            Licensing &amp; Third-Party Rights Caveat
          </h2>
          <p className="leading-relaxed text-ink">{release.licence_statement}</p>
          <p className="leading-relaxed text-ink-2">{release.third_party_rights_caveat}</p>
        </div>

        <div className="space-y-2 rounded-[4px] border border-line bg-surface p-5 text-xs">
          <h2 className="font-display text-base font-semibold text-ink">
            Citation &amp; Sample Included Identifiers
          </h2>
          <p className="font-mono text-[11px] leading-relaxed text-accent-ink">
            {release.citation_text}
          </p>
          <p className="font-mono text-[11px] text-ink-3">
            Sample IDs: {release.included_record_ids_sample.join(", ")}
          </p>
        </div>
      </section>

      {/* Checksums & Download Table */}
      <section aria-labelledby="files-heading" className="space-y-4">
        <h2 id="files-heading" className="font-display text-2xl font-bold text-ink">
          Deterministic Export Artifacts &amp; SHA-256 Checksums
        </h2>
        <FreezeNotice release={release} />
        {!release.files || release.files.length === 0 ? null : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Dataset release file checksums and downloads"
            className="overflow-x-auto rounded-[4px] border border-line bg-surface"
          >
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-3 font-mono text-[11px] uppercase tracking-wider text-ink-2">
                  <th className="px-4 py-3">Dataset</th>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Records</th>
                  <th className="px-4 py-3">
                    {release.freeze_status === "frozen" ? "Published SHA-256" : "SHA-256 Digest"}
                  </th>
                  {release.freeze_status === "frozen" && <th className="px-4 py-3">Current download</th>}
                  <th className="px-4 py-3">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {release.files.map((f) => (
                  <tr key={`${f.dataset}-${f.format}`} className="hover:bg-canvas/60">
                    <td className="px-4 py-2.5 font-mono font-semibold text-ink">
                      {f.dataset}
                    </td>
                    <td className="px-4 py-2.5 font-mono uppercase text-accent-ink">{f.format}</td>
                    <td className="px-4 py-2.5 font-mono text-ink-2">{f.record_count}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-ink-3">
                      {f.sha256}
                    </td>
                    {release.freeze_status === "frozen" && (
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        {f.matches_release ? (
                          <span className="text-ink-2">Identical to the release</span>
                        ) : (
                          <span className="text-accent-ink" title={f.live_sha256 ?? undefined}>
                            Changed since the release
                          </span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-2.5">
                      <a
                        href={f.download_path}
                        download
                        className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-accent-ink hover:underline"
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
