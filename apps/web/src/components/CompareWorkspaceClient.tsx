"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Scales, WarningCircle } from "@phosphor-icons/react";
import {
  formatCompletenessBandLabel,
  formatSpecValue,
} from "@/domain/invariants";
import type { CompareWorkspacePayload } from "@/domain/types";

const SPEC_FIELDS: Array<{ key: string; label: string }> = [
  { key: "range_km_min", label: "Minimum Range" },
  { key: "range_km_max", label: "Maximum Range" },
  { key: "altitude_m_min", label: "Minimum Altitude" },
  { key: "altitude_km_max", label: "Maximum Altitude" },
  { key: "length_mm", label: "Length" },
  { key: "weight_kg", label: "Launch Weight" },
  { key: "warhead_kg", label: "Warhead Class" },
  { key: "speed_mach", label: "Speed" },
];

export function CompareWorkspaceClient({ payload }: { payload: CompareWorkspacePayload }) {
  const router = useRouter();
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(payload.selectedSlugs);
  const [variantChoice, setVariantChoice] = useState<Record<string, string>>({});

  function toggleSlug(slug: string) {
    const exists = selectedSlugs.includes(slug);
    let next: string[];
    if (exists) {
      if (selectedSlugs.length <= 1) return;
      next = selectedSlugs.filter((s) => s !== slug);
    } else {
      next = [...selectedSlugs, slug].slice(-4);
    }
    setSelectedSlugs(next);
    router.push(`/compare?systems=${encodeURIComponent(next.join(","))}`);
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="max-w-4xl space-y-3 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          Side-by-Side Archival Comparison (Section 10.2 / 10.3)
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Qualified Specification &amp; Provenance Comparison
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          Compare up to four verified SAM families side-by-side by specific variant. Unknown fields stay{" "}
          <span className="font-mono text-accent-ink">Not publicly verified</span> and evidence bands reflect
          public documentary breadth rather than combat effectiveness.
        </p>
      </header>

      <div
        role="note"
        className="flex items-start gap-3 rounded-[4px] border border-accent-edge/40 bg-accent-tint/50 p-4 text-xs leading-relaxed text-ink"
      >
        <Scales size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
        <p>{payload.editorialNotice}</p>
      </div>

      {/* Multi-System Picker */}
      <section aria-labelledby="compare-picker-heading" className="space-y-3 rounded-[4px] border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="compare-picker-heading" className="font-mono text-xs uppercase tracking-wider text-accent-ink">
            Select Systems to Compare (1–4 · Currently {selectedSlugs.length})
          </h2>
          <span className="font-mono text-[11px] text-ink-3">
            Dataset: {payload.datasetVersion}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {payload.availableSystems.map((sys) => {
            const active = selectedSlugs.includes(sys.slug);
            return (
              <button
                key={sys.system_id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSlug(sys.slug)}
                className={`rounded-[4px] border px-3 py-1.5 font-mono text-xs transition ${
                  active
                    ? "border-accent-edge bg-accent font-semibold text-on-accent"
                    : "border-line-strong bg-canvas text-ink-2 hover:border-accent-line hover:text-ink"
                }`}
              >
                {sys.name}
                {sys.atlas_scope === "global_comparator" ? " [Comparator]" : ""}
              </button>
            );
          })}
        </div>
      </section>

      {/* Side-by-Side Comparison Columns */}
      <section aria-label="Comparison Matrix" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {payload.entries.map((entry) => {
          const activeVariant =
            entry.variants.find((v) => v.variant_id === variantChoice[entry.system.system_id]) ??
            entry.variants[0];

          return (
            <article
              key={entry.system.system_id}
              className="flex flex-col justify-between rounded-[4px] border border-line bg-surface p-5"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
                      {entry.system.taxonomy_category.replace(/_/g, " ")} ·{" "}
                      {entry.system.programme_status.replace(/_/g, " ")}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                      {entry.system.name}
                    </h2>
                  </div>
                  <Link
                    href={`/systems/${entry.system.slug}`}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs text-accent-ink hover:border-accent-line"
                  >
                    <span>Dossier</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </Link>
                </div>

                {/* Archival Completeness & Conflict Summary */}
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-[4px] border border-line bg-canvas p-2.5">
                    <p className="font-mono text-[10px] uppercase text-ink-3">Coverage Band</p>
                    <p className="mt-1 font-mono font-semibold text-emerald-300">
                      {formatCompletenessBandLabel(entry.completenessBand)}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-line bg-canvas p-2.5">
                    <p className="font-mono text-[10px] uppercase text-ink-3">Claims / Sources</p>
                    <p className="mt-1 font-mono font-semibold text-ink">
                      {entry.claimCount} / {entry.sourceCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-line bg-canvas p-2.5">
                    <p className="font-mono text-[10px] uppercase text-ink-3">Conflicts</p>
                    <p className="mt-1 font-mono font-semibold text-accent-ink">
                      {entry.conflictCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-line bg-canvas p-2.5">
                    <p className="font-mono text-[10px] uppercase text-ink-3">Media Assets</p>
                    <p className="mt-1 font-mono font-semibold text-ink">
                      {entry.mediaCount}
                    </p>
                  </div>
                </div>

                {/* Isolated Variant Selector */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`cmp-var-${entry.system.system_id}`}
                    className="font-mono text-[11px] uppercase tracking-wider text-ink-2"
                  >
                    Isolated Variant ({entry.variants.length} verified)
                  </label>
                  <select
                    id={`cmp-var-${entry.system.system_id}`}
                    value={activeVariant?.variant_id ?? ""}
                    onChange={(e) =>
                      setVariantChoice((prev) => ({
                        ...prev,
                        [entry.system.system_id]: e.target.value,
                      }))
                    }
                    className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-xs text-ink"
                  >
                    {entry.variants.map((v) => (
                      <option key={v.variant_id} value={v.variant_id}>
                        {v.name} ({v.status.replace(/_/g, " ")})
                      </option>
                    ))}
                  </select>
                </div>

                {activeVariant && (
                  <div className="space-y-2 rounded-[4px] border border-line bg-canvas p-3.5">
                    <p className="font-mono text-[11px] text-ink-3">
                      Guidance: <span className="text-ink">{activeVariant.guidance_type}</span>
                    </p>
                    <p className="font-mono text-[11px] text-ink-3">
                      Launcher: <span className="text-ink">{activeVariant.launcher_type}</span>
                    </p>

                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {SPEC_FIELDS.map((field) => {
                        const fmt = formatSpecValue(activeVariant.specs[field.key]);
                        return (
                          <div
                            key={field.key}
                            className="rounded-[4px] border border-line/80 bg-surface px-3 py-2"
                          >
                            <p className="font-mono text-[10px] uppercase text-ink-3">
                              {field.label}
                            </p>
                            <p
                              className={`mt-0.5 font-mono text-xs font-semibold ${
                                fmt.verified ? "text-ink" : "text-accent-ink"
                              }`}
                            >
                              {fmt.display}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {entry.conflictCount > 0 && (
                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-accent-ink">
                    <WarningCircle size={14} weight="bold" aria-hidden="true" />
                    <Link href="/conflicts" className="underline underline-offset-4">
                      Inspect {entry.conflictCount} documented source conflict(s) &rarr;
                    </Link>
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
