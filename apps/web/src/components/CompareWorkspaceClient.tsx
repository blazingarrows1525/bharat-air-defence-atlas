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
      <header className="max-w-4xl space-y-3 border-b border-[#263244] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Side-by-Side Archival Comparison (Section 10.2 / 10.3)
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Qualified Specification &amp; Provenance Comparison
        </h1>
        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Compare up to four verified SAM families side-by-side by specific variant. Unknown fields stay{" "}
          <span className="font-mono text-[#F3AE5C]">Not publicly verified</span> and evidence bands reflect
          public documentary breadth rather than combat effectiveness.
        </p>
      </header>

      <div
        role="note"
        className="flex items-start gap-3 rounded-[4px] border border-[#E08E36]/40 bg-[#2A1F12]/50 p-4 text-xs leading-relaxed text-[#F1F5F9]"
      >
        <Scales size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
        <p>{payload.editorialNotice}</p>
      </div>

      {/* Multi-System Picker */}
      <section aria-labelledby="compare-picker-heading" className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="compare-picker-heading" className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
            Select Systems to Compare (1–4 · Currently {selectedSlugs.length})
          </h2>
          <span className="font-mono text-[11px] text-[#8FA1B3]">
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
                    ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                    : "border-[#3B4C66] bg-[#0B1016] text-[#B0BEC5] hover:border-[#F3AE5C] hover:text-[#F1F5F9]"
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
              className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-5"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#263244] pb-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                      {entry.system.taxonomy_category.replace(/_/g, " ")} ·{" "}
                      {entry.system.programme_status.replace(/_/g, " ")}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">
                      {entry.system.name}
                    </h2>
                  </div>
                  <Link
                    href={`/systems/${entry.system.slug}`}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
                  >
                    <span>Dossier</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </Link>
                </div>

                {/* Archival Completeness & Conflict Summary */}
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5">
                    <p className="font-mono text-[10px] uppercase text-[#8FA1B3]">Coverage Band</p>
                    <p className="mt-1 font-mono font-semibold text-emerald-300">
                      {formatCompletenessBandLabel(entry.completenessBand)}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5">
                    <p className="font-mono text-[10px] uppercase text-[#8FA1B3]">Claims / Sources</p>
                    <p className="mt-1 font-mono font-semibold text-[#F1F5F9]">
                      {entry.claimCount} / {entry.sourceCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5">
                    <p className="font-mono text-[10px] uppercase text-[#8FA1B3]">Conflicts</p>
                    <p className="mt-1 font-mono font-semibold text-[#F3AE5C]">
                      {entry.conflictCount}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2.5">
                    <p className="font-mono text-[10px] uppercase text-[#8FA1B3]">Media Assets</p>
                    <p className="mt-1 font-mono font-semibold text-[#F1F5F9]">
                      {entry.mediaCount}
                    </p>
                  </div>
                </div>

                {/* Isolated Variant Selector */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`cmp-var-${entry.system.system_id}`}
                    className="font-mono text-[11px] uppercase tracking-wider text-[#B0BEC5]"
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
                    className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-xs text-[#F1F5F9]"
                  >
                    {entry.variants.map((v) => (
                      <option key={v.variant_id} value={v.variant_id}>
                        {v.name} ({v.status.replace(/_/g, " ")})
                      </option>
                    ))}
                  </select>
                </div>

                {activeVariant && (
                  <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
                    <p className="font-mono text-[11px] text-[#8FA1B3]">
                      Guidance: <span className="text-[#F1F5F9]">{activeVariant.guidance_type}</span>
                    </p>
                    <p className="font-mono text-[11px] text-[#8FA1B3]">
                      Launcher: <span className="text-[#F1F5F9]">{activeVariant.launcher_type}</span>
                    </p>

                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {SPEC_FIELDS.map((field) => {
                        const fmt = formatSpecValue(activeVariant.specs[field.key]);
                        return (
                          <div
                            key={field.key}
                            className="rounded-[4px] border border-[#263244]/80 bg-[#121923] px-3 py-2"
                          >
                            <p className="font-mono text-[10px] uppercase text-[#8FA1B3]">
                              {field.label}
                            </p>
                            <p
                              className={`mt-0.5 font-mono text-xs font-semibold ${
                                fmt.verified ? "text-[#F1F5F9]" : "text-[#F3AE5C]"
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
                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-[#F3AE5C]">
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
