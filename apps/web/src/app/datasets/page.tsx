import React from "react";
import { PhoneFirstSet } from "@/components/PhoneFirstSet";
import { phoneExtra } from "@/components/phone-first-set";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Certificate, Database, DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildReleaseChangelogDiffs } from "@/domain/research-lab";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.datasets);

function formatMetricKey(k: string): string {
  return k.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

export default function DatasetsPage() {
  const service = getAtlasService();
  const releases = service.listDatasetReleases();
  const latest = releases[0];
  const diffs = buildReleaseChangelogDiffs(releases);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Evidence &amp; Data · Versioned public datasets
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/systems?format=jsonl"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Systems (JSONL)</span>
            </a>
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Claims (CSV)</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Versioned Public Dataset Releases &amp; Manifests
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Download reproducible open-research snapshots in JSON, CSV, or JSONL paired with live
          SHA-256 verification checksums, stable identifiers, citation templates, and explicit
          separation between compilation CC BY 4.0 licensing and underlying third-party rights.{" "}
          <Link href="/research-gaps" className="text-accent-ink hover:underline">
            View Research Gap Denominators
          </Link>{" "}
          or{" "}
          <Link href="/evidence/coverage" className="text-accent-ink hover:underline">
            Inspect Coverage Rubric
          </Link>
          .
        </p>
      </header>

      {/* Licensing & Exclusion Separation Notice */}
      {latest && (
        <section
          aria-labelledby="licensing-heading"
          className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-5 lg:grid-cols-2"
        >
          <div className="space-y-2">
            <h2
              id="licensing-heading"
              className="flex items-center gap-2 font-display text-base font-semibold text-ink"
            >
              <Certificate size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
              <span>Compilation Licence vs Underlying Publisher Rights</span>
            </h2>
            <p className="text-xs leading-relaxed text-ink">{latest.licence_statement}</p>
            <p className="text-xs leading-relaxed text-ink-2">
              {latest.third_party_rights_caveat}
            </p>
          </div>
          <div className="space-y-2 rounded-[4px] border border-line bg-canvas p-4">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              Recommended Citation ({latest.version})
            </p>
            <p className="font-mono text-xs leading-relaxed text-ink-2">
              {latest.citation_text}
            </p>
          </div>
        </section>
      )}

      {/* Release Ledger */}
      <section aria-labelledby="releases-heading" className="space-y-5">
        <h2 id="releases-heading" className="font-display text-2xl font-bold text-ink">
          Published Release Snapshots ({releases.length})
        </h2>

        <PhoneFirstSet className="space-y-5" total={releases.length} firstSet={3} noun="releases">
          {releases.map((rel, idx) => (
            <article
              key={rel.release_id}
              id={rel.release_id}
              {...phoneExtra(idx, 3)}
              className={`space-y-4 rounded-[4px] border p-5 ${
                idx === 0
                  ? "border-accent-edge bg-surface"
                  : "border-line bg-surface/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2.5 py-0.5 font-semibold text-accent-ink">
                    {rel.release_id}
                  </span>
                  <span className="rounded-[4px] border border-line bg-canvas px-2.5 py-0.5 text-ink">
                    v{rel.version} · Schema {rel.schema_version}
                  </span>
                  <span className="rounded-[4px] border border-ok-line/40 bg-ok-tint px-2 py-0.5 text-ok-ink">
                    {idx === 0 ? "Latest Public Release" : "Archived Manifest"}
                  </span>
                  <span className="text-ink-3">Cut-off: {rel.data_cutoff}</span>
                  <span className="text-ink-3">
                    {rel.freeze_status === "frozen"
                      ? `Checksums frozen ${rel.frozen_at}`
                      : rel.freeze_status === "provisional"
                        ? "Checksums provisional (not frozen)"
                        : "Checksums not stored at publication"}
                  </span>
                </div>

                <Link
                  href={`/datasets/${rel.release_id}`}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-edge bg-transparent px-3 py-1.5 font-mono text-xs font-medium text-accent-ink hover:bg-accent hover:text-on-accent"
                >
                  <Database size={14} weight="bold" aria-hidden="true" />
                  <span>Inspect Manifest &amp; SHA-256</span>
                  <ArrowRight size={13} weight="bold" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-sm leading-relaxed text-ink-2">{rel.summary}</p>

              {/* Record Counts & Explicitly Excluded Non-Public Counts */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-[4px] border border-line bg-canvas p-3.5 text-xs">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    Included Verified Record Counts
                  </p>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-ink">
                    {Object.entries(rel.record_counts)
                      .map(([k, v]) => `${formatMetricKey(k)}: ${v}`)
                      .join(" · ")}
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-canvas p-3.5 text-xs">
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    Excluded From Public Snapshots (Policy Guard)
                  </p>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-ink-2">
                    {Object.entries(rel.excluded_record_counts)
                      .map(([k, v]) => `${formatMetricKey(k)}: ${v}`)
                      .join(" · ")}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </PhoneFirstSet>
      </section>

      {/* Section 23.12 #2: "What Changed Between Releases?" Comparison */}
      {diffs.length > 0 && (
        <section aria-labelledby="release-diffs-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="release-diffs-heading" className="font-display text-2xl font-bold text-ink">
              What Changed Between Releases? (Cumulative Ledger Diffs)
            </h2>
            <Link href="/research-lab" className="font-mono text-xs text-accent-ink hover:underline">
              Open ML Research Lab &amp; Timeline Audits →
            </Link>
          </div>
          <PhoneFirstSet className="grid grid-cols-1 gap-3 md:grid-cols-2" total={diffs.length} firstSet={4} noun="release comparisons">
            {diffs.map((d, index) => (
              <div
                key={`${d.from_release_id}-${d.to_release_id}`}
                {...phoneExtra(index, 4)}
                className="rounded-[4px] border border-line bg-surface p-4 text-xs"
              >
                <p className="font-mono font-semibold text-accent-ink">
                  v{d.from_version} → v{d.to_version} ({d.to_release_id})
                </p>
                <p className="mt-1.5 font-mono text-xs leading-relaxed text-ink-2">
                  {d.deltas.map((item) => `${formatMetricKey(item.metric)}: ${item.before} → ${item.after} (+${item.delta})`).join(" · ")}
                </p>
              </div>
            ))}
          </PhoneFirstSet>
        </section>
      )}
    </div>
  );
}
