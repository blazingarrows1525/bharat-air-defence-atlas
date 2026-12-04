"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Cpu,
  Flask,
  Graph,
  LinkBreak,
  ShieldWarning,
  WarningCircle,
} from "@phosphor-icons/react";
import type { ResearchLabPayload } from "@/domain/types";

interface ResearchLabClientProps {
  payload: ResearchLabPayload;
}

type LabTab = "ml_eval" | "dedupe_layers" | "anomalies" | "governance";

export function ResearchLabClient({ payload }: ResearchLabClientProps) {
  const [activeTab, setActiveTab] = useState<LabTab>("ml_eval");
  const {
    mlLabReport,
    timelineAnomalies,
    releaseDiffs,
    linkHealth,
    publicCorrectionLog,
    correctionCounts,
    contributionSummary,
  } = payload;

  const cls = mlLabReport?.classifier_experiment;
  const dedupe = mlLabReport?.dedupe_experiment;

  return (
    <div className="space-y-8">
      {/* Section 12.4 Persistent Non-Operational Safety Banner */}
      <div
        role="region"
        aria-label="Non-operational boundary disclaimer"
        className="flex items-start gap-3 rounded-[4px] border border-amber-500/40 bg-accent-tint-3 p-4 text-sm text-amber-100"
      >
        <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink">
            Educational schematic only. Not a physical, aerodynamic, guidance, targeting or operational simulation.
          </p>
          <p className="leading-relaxed text-amber-100/90">
            All ML prototypes operate offline on synthetic procedural geometry and curated scholarly metadata.
            Outputs serve strictly as advisory research aids and never auto-approve claims or infer operational parameters.
          </p>
        </div>
      </div>

      {/* Tab Selector */}
      <div
        role="tablist"
        aria-label="Research Lab analytical workspaces"
        className="flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {(
          [
            { id: "ml_eval", label: "Model Card & Classifier" },
            { id: "dedupe_layers", label: "Dedupe & Air-Defence Tiers" },
            { id: "anomalies", label: `Timeline Audits (${timelineAnomalies.length})` },
            { id: "governance", label: "Link Health & Correction Log" },
          ] as const
        ).map((t) => {
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[44px] rounded-[4px] border px-4 py-2 font-mono text-xs ${
                selected
                  ? "border-accent-edge bg-accent font-semibold text-on-accent"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Panel 1: Model Card & Reproducible Classification Benchmark */}
      {activeTab === "ml_eval" && mlLabReport && cls && (
        <section aria-labelledby="model-card-heading" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-[4px] border border-line bg-surface p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="model-card-heading" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  <Flask size={20} weight="bold" className="text-accent-ink" aria-hidden="true" />
                  <span>{mlLabReport.model_card.model_id}</span>
                </h2>
                <span className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-0.5 font-mono text-[11px] text-emerald-200">
                  Advisory Prototype · Human Review Required
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                {mlLabReport.model_card.intended_use}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[4px] border border-line bg-canvas p-3">
                  <p className="font-mono text-[10px] uppercase text-ink-3">Device Detected</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-accent-ink">
                    {cls.runtime.cuda_available ? "CUDA GPU" : "CPU Fallback"}
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-canvas p-3">
                  <p className="font-mono text-[10px] uppercase text-ink-3">Eval Accuracy</p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    {Math.round(cls.eval_accuracy * 100)}% ({cls.eval_samples} split)
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-canvas p-3">
                  <p className="font-mono text-[10px] uppercase text-ink-3">Deterministic Seed</p>
                  <p className="mt-1 font-mono text-sm font-bold text-ink">
                    seed={cls.random_seed}
                  </p>
                </div>
                <div className="rounded-[4px] border border-line bg-canvas p-3">
                  <p className="font-mono text-[10px] uppercase text-ink-3">Revision Hash</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-ink">
                    {mlLabReport.model_card.revision_hash}
                  </p>
                </div>
              </div>
              <p className="mt-3 font-mono text-[11px] text-ink-3">
                Environment: {cls.runtime.device_label} · Python {cls.runtime.python_version} · PyTorch{" "}
                {cls.runtime.torch_version} · NumPy {cls.runtime.numpy_version} · Generated {mlLabReport.generated_at}
              </p>
            </div>

            <div className="space-y-3 rounded-[4px] border border-line bg-surface p-5 text-sm">
              <h3 className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink">
                <Cpu size={16} weight="bold" aria-hidden="true" />
                <span>Rights &amp; Red Lines</span>
              </h3>
              <p className="leading-relaxed text-ink-2">
                <strong>Training Data Policy:</strong> {mlLabReport.model_card.training_data_policy}
              </p>
              <ul className="list-disc space-y-1 pl-4 text-ink-2">
                {mlLabReport.model_card.prohibited_uses.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              <p className="rounded-[4px] border border-line bg-canvas p-2.5 text-xs leading-relaxed text-ink-3">
                <strong>Limitation:</strong> {mlLabReport.model_card.known_limitations[0]}
              </p>
            </div>
          </div>

          {/* 5x5 Confusion Matrix & Per-Class Metrics */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              tabIndex={0}
              role="region"
              aria-label="Documentary silhouette classifier confusion matrix"
              className="overflow-x-auto rounded-[4px] border border-line bg-surface p-5"
            >
              <h3 className="font-display text-base font-semibold text-ink">
                Held-Out Evaluation Confusion Matrix ({cls.eval_samples} Synthetic Samples)
              </h3>
              <table className="mt-3 w-full border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-line text-[10px] uppercase text-ink-3">
                    <th className="py-2 pr-3">Actual \ Pred</th>
                    {cls.classes.map((c) => (
                      <th key={c} className="px-2 py-2">
                        {c.split("_")[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cls.confusion_matrix.map((row, rIdx) => (
                    <tr key={cls.classes[rIdx]} className="border-b border-line-soft">
                      <td className="py-2 pr-3 font-semibold text-accent-ink">{cls.classes[rIdx]}</td>
                      {row.map((val, cIdx) => (
                        <td
                          key={`${rIdx}-${cIdx}`}
                          className={`px-2 py-2 ${
                            rIdx === cIdx && val > 0 ? "font-bold text-emerald-300" : "text-ink-3"
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-[4px] border border-line bg-surface p-5">
              <h3 className="font-display text-base font-semibold text-ink">
                Per-Class Precision &amp; Recall ({cls.train_samples} Train / {cls.eval_samples} Eval)
              </h3>
              <div className="mt-3 space-y-2">
                {cls.per_class_metrics.map((m) => (
                  <div
                    key={m.class_name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-line bg-canvas px-3 py-2 font-mono text-xs"
                  >
                    <span className="text-ink">{m.class_name}</span>
                    <span className="text-ink-2">
                      Support {m.support} · P={m.precision.toFixed(2)} · R={m.recall.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{cls.human_review_boundary}</p>
            </div>
          </div>
        </section>
      )}

      {/* Panel 2: Perceptual dHash Media Dedupe + Section 12.4 Conceptual Air-Defence Layers Diagram */}
      {activeTab === "dedupe_layers" && (
        <section aria-labelledby="layers-heading" className="space-y-6">
          <div className="rounded-[4px] border border-line bg-surface p-5">
            <h2 id="layers-heading" className="font-display text-xl font-bold text-ink">
              Conceptual Non-Operational Air-Defence Taxonomy Diagram
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Illustrative historical classification diagram explaining taxonomic tiers verified across
              the atlas catalogue. Zero radar detection envelopes, kill probabilities, trajectories, or active battery locations are modeled.
            </p>

            <figure data-theme="stage" className="mt-4 rounded-[4px] border border-line bg-canvas p-4 text-ink">
              <svg
                viewBox="0 0 800 220"
                role="img"
                aria-label="Conceptual taxonomy layers separating MANPADS, Short-Range Point/QRSAM, Medium-Range Area, and Long-Range Area defence concepts"
                className="h-auto w-full"
              >
                <rect x="20" y="160" width="760" height="44" rx="4" fill="#172130" stroke="#3B4C66" />
                <text x="36" y="187" fill="#F3AE5C" fontSize="13" fontFamily="monospace">
                  TIER 1 · MANPADS / VSHORADS &amp; Hybrid SPAAGM (e.g., VSHORADS, 2K22 Tunguska)
                </text>
                <rect x="60" y="110" width="680" height="44" rx="4" fill="#172130" stroke="#3B4C66" />
                <text x="76" y="137" fill="#F1F5F9" fontSize="13" fontFamily="monospace">
                  TIER 2 · Short-Range Point &amp; Naval VLS (e.g., QRSAM, VL-SRSAM, SPYDER, Sea Cat, Barak-1)
                </text>
                <rect x="110" y="60" width="580" height="44" rx="4" fill="#172130" stroke="#3B4C66" />
                <text x="126" y="87" fill="#F1F5F9" fontSize="13" fontFamily="monospace">
                  TIER 3 · Medium-Range Area &amp; Naval Area (e.g., Akash, Barak-8 MR-SAM, S-125 Pechora, VL-Shtil)
                </text>
                <rect x="170" y="12" width="460" height="42" rx="4" fill="#23190F" stroke="#E08E36" />
                <text x="186" y="38" fill="#F3AE5C" fontSize="13" fontFamily="monospace">
                  TIER 4 · Long-Range Area Shield (e.g., S-400 Triumf, Project Kusha LRSAM)
                </text>
              </svg>
              <figcaption className="mt-2 font-mono text-[11px] text-ink-3">
                Educational schematic only. Conceptual layers represent archival catalogue taxonomy rather than physical radar/missile geometry.
              </figcaption>
            </figure>
          </div>

          {dedupe && (
            <div className="rounded-[4px] border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-ink">{dedupe.title}</h3>
                <span className="font-mono text-xs text-accent-ink">
                  dHash Precision {Math.round(dedupe.precision * 100)}% · Recall {Math.round(dedupe.recall * 100)}%
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{dedupe.human_review_boundary}</p>

              <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Perceptual dHash media deduplication pairs">
                <table className="w-full min-w-[640px] text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase text-ink-3">
                      <th className="py-2 pr-3">Procedural Anchor</th>
                      <th className="py-2 pr-3">Class</th>
                      <th className="py-2 pr-3">Near-Dup dHash (bits)</th>
                      <th className="py-2 pr-3">Distinct dHash (bits)</th>
                      <th className="py-2 pr-3">Advisory Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dedupe.sample_results.map((r) => (
                      <tr key={r.anchor_id} className="border-b border-line-soft">
                        <td className="py-2 pr-3 text-accent-ink">{r.anchor_id}</td>
                        <td className="py-2 pr-3 text-ink">{r.documentary_class}</td>
                        <td className="py-2 pr-3 text-emerald-300">{r.near_duplicate_dhash_distance} bits</td>
                        <td className="py-2 pr-3 text-ink-2">{r.distinct_class_dhash_distance} bits</td>
                        <td className="py-2 pr-3 text-ink-2">{r.triage_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Panel 3: Deterministic Timeline Anomaly & Evidence Coverage Analytics */}
      {activeTab === "anomalies" && (
        <section aria-labelledby="anomalies-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="anomalies-heading" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
              <Graph size={20} weight="bold" className="text-accent-ink" aria-hidden="true" />
              <span>Deterministic Timeline &amp; Procurement Consistency Audit ({timelineAnomalies.length})</span>
            </h2>
            {mlLabReport && (
              <span className="font-mono text-xs text-ink-3">
                {mlLabReport.corpus_snapshot.approved_claims} claims · {mlLabReport.corpus_snapshot.verified_systems} verified systems
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {timelineAnomalies.slice(0, 18).map((a) => (
              <article
                key={a.anomaly_id}
                className="space-y-1.5 rounded-[4px] border border-line bg-surface p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span
                    className={`rounded-[4px] border px-2 py-0.5 ${
                      a.severity === "warning"
                        ? "border-amber-400/50 bg-amber-950/60 text-amber-200"
                        : "border-line-strong bg-canvas text-ink-2"
                    }`}
                  >
                    {a.category.replace(/_/g, " ")}
                  </span>
                  <span className="text-ink-3">{a.system_id}</span>
                </div>
                <p className="font-semibold text-ink">{a.title}</p>
                <p className="leading-relaxed text-ink-2">{a.explanation}</p>
                {a.source_conflict_id && (
                  <Link href={`/conflicts/${a.source_conflict_id}`} className="inline-block font-mono text-[11px] text-accent-ink hover:underline">
                    Inspect {a.source_conflict_id} →
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Panel 4: Link Health Dashboard, Release Changelog Diff & Public Sanitized Correction Log */}
      {activeTab === "governance" && (
        <section aria-labelledby="gov-heading" className="space-y-6">
          <h2 id="gov-heading" className="sr-only">
            Source link health, release changes, and public correction log
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[4px] border border-line bg-surface p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <LinkBreak size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
                <span>Conservative Source Link-Health Report</span>
              </h3>
              {linkHealth ? (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="leading-relaxed text-ink-2">{linkHealth.policy}</p>
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    <div className="rounded-[4px] border border-line bg-canvas p-3">
                      <p className="text-[10px] text-ink-3">Checked / OK</p>
                      <p className="mt-1 text-base font-bold text-emerald-300">
                        {linkHealth.counts.ok} / {linkHealth.counts.total_checked}
                      </p>
                    </div>
                    <div className="rounded-[4px] border border-line bg-canvas p-3">
                      <p className="text-[10px] text-ink-3">Blocked / 429</p>
                      <p className="mt-1 text-base font-bold text-ink">
                        {linkHealth.counts.rate_limited_or_blocked}
                      </p>
                    </div>
                    <div className="rounded-[4px] border border-line bg-canvas p-3">
                      <p className="text-[10px] text-ink-3">404/410 Review</p>
                      <p className="mt-1 text-base font-bold text-accent-ink">
                        {linkHealth.counts.broken_404_410}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-[11px] text-ink-3">
                    Snapshot: {linkHealth.generated_at} · Mode: {linkHealth.mode}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-ink-3">No link health report snapshot present.</p>
              )}
            </div>

            <div className="rounded-[4px] border border-line bg-surface p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <WarningCircle size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
                <span>PII-Sanitized Public Correction Log</span>
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                Total: {correctionCounts.total} · Pending Review: {correctionCounts.pending} · Approved/Noted:{" "}
                {correctionCounts.approved_noted} · Rejected: {correctionCounts.rejected} (personal notes and emails omitted).
              </p>
              {contributionSummary && (
                <p className="mt-2 rounded-[4px] border border-line bg-canvas px-3 py-2 font-mono text-[11px] text-ink-2">
                  Quarantined Oral-History / Archive Leads: {contributionSummary.total} total (
                  {contributionSummary.quarantined_pending} pending,{" "}
                  {contributionSummary.approved_for_research} research-approved,{" "}
                  {contributionSummary.declined} declined — zero PII exposed).
                </p>
              )}
              {publicCorrectionLog.length === 0 ? (
                <p className="mt-3 rounded-[4px] border border-line bg-canvas p-3 text-sm text-ink-3">
                  Zero correction tickets currently queued on this ephemeral instance.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {publicCorrectionLog.slice(0, 6).map((c) => (
                    <li
                      key={c.correction_id}
                      className="flex items-center justify-between rounded-[4px] border border-line bg-canvas px-3 py-2 font-mono text-[11px]"
                    >
                      <span className="text-ink">
                        {c.correction_id} ({c.target_type}:{c.target_id})
                      </span>
                      <span className="text-accent-ink">{c.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* What Changed Between Releases? */}
          <div className="rounded-[4px] border border-line bg-surface p-5">
            <h3 className="font-display text-lg font-bold text-ink">
              What Changed Between Dataset Releases?
            </h3>
            <div className="mt-3 space-y-3 text-xs">
              {releaseDiffs.map((diff) => (
                <div
                  key={`${diff.from_release_id}-${diff.to_release_id}`}
                  className="rounded-[4px] border border-line bg-canvas p-3.5"
                >
                  <p className="font-mono font-semibold text-accent-ink">
                    v{diff.from_version} → v{diff.to_version} ({diff.to_release_id})
                  </p>
                  <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink-2">
                    {diff.deltas.map((d) => `${d.metric}: ${d.before} → ${d.after} (+${d.delta})`).join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
