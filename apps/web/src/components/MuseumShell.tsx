"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowCounterClockwise,
  ArrowsOut,
  ArrowsIn,
  BookOpen,
  Pause,
  Play,
  ShieldWarning,
  WifiSlash,
  YoutubeLogo,
} from "@phosphor-icons/react";
import { getAuthoritativeTranslation } from "@/domain/glossary-and-museum";
import type {
  AtomicClaimRecord,
  GlossaryTermRecord,
  MediaAssetRecord,
  MuseumTrailRecord,
  SamSystemRecord,
  SourceConflictRecord,
  TimelineEventRecord,
  VariantRecord,
} from "@/domain/types";
import { System2DSchematic } from "./System2DSchematic";
import { System3DViewerShell } from "./System3DViewerShell";
import { ClassroomExercisesPanel } from "./ClassroomExercisesPanel";

export interface MuseumResolvedBundle {
  trails: MuseumTrailRecord[];
  systemsById: Record<string, SamSystemRecord>;
  variantsBySystemId: Record<string, VariantRecord[]>;
  claimsById: Record<string, AtomicClaimRecord>;
  eventsById: Record<string, TimelineEventRecord>;
  mediaById: Record<string, MediaAssetRecord>;
  conflictsById: Record<string, SourceConflictRecord>;
  glossaryById: Record<string, GlossaryTermRecord>;
  threeDAssetsBySystemId: Record<
    string,
    import("@/domain/types").ThreeDAssetMetadata[]
  >;
}

export function MuseumShell({
  bundle,
  initialTrailSlug,
  initialKiosk = false,
}: {
  bundle: MuseumResolvedBundle;
  initialTrailSlug?: string;
  initialKiosk?: boolean;
}) {
  const defaultTrail =
    bundle.trails.find(
      (t) => t.slug === initialTrailSlug || t.trail_id === initialTrailSlug
    ) ?? bundle.trails[0];

  const [selectedTrailId, setSelectedTrailId] = useState<string>(
    defaultTrail?.trail_id ?? ""
  );
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [kioskMode, setKioskMode] = useState<boolean>(initialKiosk);
  const [lowBandwidthNoWebgl, setLowBandwidthNoWebgl] = useState<boolean>(false);
  const [paused, setPaused] = useState<boolean>(false);
  const [glossaryLang, setGlossaryLang] = useState<"en" | "hi">("en");
  const [mountedMediaStepId, setMountedMediaStepId] = useState<string | null>(null);
  const [sessionResetNotice, setSessionResetNotice] = useState<string | null>(null);

  const activeTrail = useMemo(
    () =>
      bundle.trails.find((t) => t.trail_id === selectedTrailId) ?? bundle.trails[0],
    [bundle.trails, selectedTrailId]
  );

  const steps = activeTrail?.steps ?? [];
  const currentStep = steps[Math.min(stepIndex, Math.max(0, steps.length - 1))];

  const goPrev = useCallback(() => {
    setMountedMediaStepId(null);
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setMountedMediaStepId(null);
    setStepIndex((i) => Math.min(Math.max(0, steps.length - 1), i + 1));
  }, [steps.length]);

  const handleTrailSelect = (trailId: string) => {
    setSelectedTrailId(trailId);
    setStepIndex(0);
    setMountedMediaStepId(null);
    setSessionResetNotice(null);
  };

  /**
   * Kiosk session reset clears ONLY transient exhibit navigation state (step,
   * language, caption/embed state, low-bandwidth mode) — never touches server records.
   */
  const handleResetExhibitSession = () => {
    setStepIndex(0);
    setGlossaryLang("en");
    setPaused(false);
    setMountedMediaStepId(null);
    setSessionResetNotice("Exhibit session reset to Step 1 (canonical server data untouched).");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "Escape" && kioskMode) setKioskMode(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, kioskMode]);

  if (!activeTrail || !currentStep) {
    return (
      <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
        No curated museum trails are currently published.
      </div>
    );
  }

  const system = bundle.systemsById[currentStep.system_id];
  const variants = system ? bundle.variantsBySystemId[system.system_id] ?? [] : [];
  const threeDAssets = system ? bundle.threeDAssetsBySystemId[system.system_id] ?? [] : [];
  const stepClaims = currentStep.claim_ids
    .map((id) => bundle.claimsById[id])
    .filter((c): c is AtomicClaimRecord => Boolean(c));
  const stepEvent = currentStep.event_id ? bundle.eventsById[currentStep.event_id] : undefined;
  const stepMedia = currentStep.media_id ? bundle.mediaById[currentStep.media_id] : undefined;
  const stepConflict = currentStep.conflict_id
    ? bundle.conflictsById[currentStep.conflict_id]
    : undefined;
  const stepTerms = currentStep.glossary_term_ids
    .map((id) => bundle.glossaryById[id])
    .filter((t): t is GlossaryTermRecord => Boolean(t));

  const shellContainerClass = kioskMode
    ? "fixed inset-0 z-50 overflow-y-auto bg-[#0B1016] px-4 py-6 sm:px-8"
    : "space-y-6";

  return (
    <div
      className={shellContainerClass}
      role={kioskMode ? "dialog" : undefined}
      aria-modal={kioskMode ? true : undefined}
      aria-label={kioskMode ? `Kiosk Museum Exhibit: ${activeTrail.title}` : undefined}
    >
      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Kiosk & Accessibility Control Strip */}
        <section
          aria-label="Museum trail selector and accessibility controls"
          className="space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Curated exhibition trails" className="flex flex-wrap gap-2">
              {bundle.trails.map((trail) => {
                const selected = trail.trail_id === activeTrail.trail_id;
                return (
                  <button
                    key={trail.trail_id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleTrailSelect(trail.trail_id)}
                    className={`min-h-[44px] rounded-[4px] border px-3.5 py-2 text-left font-mono text-xs ${
                      selected
                        ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                        : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
                    }`}
                  >
                    {trail.title} (~{trail.estimated_minutes} min)
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={lowBandwidthNoWebgl}
                onClick={() => setLowBandwidthNoWebgl((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border px-3 py-2 font-mono text-xs ${
                  lowBandwidthNoWebgl
                    ? "border-sky-400 bg-sky-950/70 text-sky-200"
                    : "border-[#3B4C66] bg-[#0B1016] text-[#F1F5F9] hover:border-[#F3AE5C]"
                }`}
              >
                <WifiSlash size={15} weight="bold" aria-hidden="true" />
                <span>{lowBandwidthNoWebgl ? "Low-Bandwidth / No-WebGL ON" : "No-WebGL Mode"}</span>
              </button>

              <button
                type="button"
                aria-pressed={glossaryLang === "hi"}
                onClick={() => setGlossaryLang((l) => (l === "en" ? "hi" : "en"))}
                className="min-h-[44px] rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
              >
                Glossary Lang: {glossaryLang === "en" ? "EN (Switch HI)" : "HI हिन्दी (Switch EN)"}
              </button>

              <button
                type="button"
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
              >
                {paused ? (
                  <>
                    <Play size={14} weight="bold" aria-hidden="true" />
                    <span>Resume Exhibit</span>
                  </>
                ) : (
                  <>
                    <Pause size={14} weight="bold" aria-hidden="true" />
                    <span>Pause Exhibit</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetExhibitSession}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
              >
                <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
                <span>Reset Session</span>
              </button>

              <button
                type="button"
                aria-pressed={kioskMode}
                onClick={() => setKioskMode((k) => !k)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border px-3 py-2 font-mono text-xs font-semibold ${
                  kioskMode
                    ? "border-[#E08E36] bg-[#E08E36] text-[#0B1016]"
                    : "border-[#E08E36] bg-transparent text-[#F3AE5C] hover:bg-[#E08E36] hover:text-[#0B1016]"
                }`}
              >
                {kioskMode ? (
                  <>
                    <ArrowsIn size={15} weight="bold" aria-hidden="true" />
                    <span>Exit Kiosk</span>
                  </>
                ) : (
                  <>
                    <ArrowsOut size={15} weight="bold" aria-hidden="true" />
                    <span>Kiosk Display</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Trail Integrity & Flagged Correction Notice */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="text-[#F3AE5C]">
                Step {stepIndex + 1} of {steps.length}
              </span>
              <span
                className={`rounded-[4px] border px-2 py-0.5 text-[11px] ${
                  activeTrail.review_health === "verified_clean"
                    ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-200"
                    : "border-amber-400/50 bg-amber-950/60 text-amber-200"
                }`}
              >
                {activeTrail.review_health === "verified_clean"
                  ? "Canonical Integrity: Verified Clean"
                  : (() => {
                      const refs = activeTrail.flagged_correction_ids ?? [];
                      if (refs.length === 0) return "Review Needed (Audit Flag)";
                      const preview = refs.slice(0, 2).join(", ");
                      const extra = refs.length > 2 ? ` +${refs.length - 2} more` : "";
                      return `Review Needed (${refs.length} pending: ${preview}${extra})`;
                    })()}
              </span>
              {paused && (
                <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 text-[11px] text-[#B0BEC5]">
                  Exhibit Paused (Zero Autoplay)
                </span>
              )}
            </div>

            {sessionResetNotice && (
              <span role="status" className="font-mono text-[11px] text-emerald-300">
                {sessionResetNotice}
              </span>
            )}
          </div>

          {/* Clickable Step Index Pills (TrailNavigator) */}
          <nav aria-label="Trail steps index" className="flex flex-wrap gap-2">
            {steps.map((s, idx) => {
              const active = idx === stepIndex;
              return (
                <button
                  key={s.step_id}
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    setMountedMediaStepId(null);
                    setStepIndex(idx);
                  }}
                  className={`min-h-[44px] rounded-[4px] border px-3 py-1.5 font-mono text-xs ${
                    active
                      ? "border-[#E08E36] bg-[#2A1F12] font-semibold text-[#F3AE5C]"
                      : "border-[#263244] bg-[#0B1016] text-[#8FA1B3] hover:text-[#F1F5F9]"
                  }`}
                >
                  {idx + 1}. {s.title}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Active ExhibitStep Layout */}
        <article className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Narrative + Visual / 2D / Optional 3D */}
          <div className="space-y-5 rounded-[4px] border border-[#263244] bg-[#121923] p-6 lg:col-span-7">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
                {activeTrail.title} · Exhibit Step {stepIndex + 1}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#F1F5F9] sm:text-3xl">
                {currentStep.title}
              </h2>
              <p className="rounded-[4px] border border-[#E08E36]/40 bg-[#17120B] p-3 text-xs font-medium text-[#F3AE5C]">
                Key Takeaway: {currentStep.learning_takeaway}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#F1F5F9]">{currentStep.narrative}</p>

            {/* Caption + Evidence Caveat (Always visible regardless of bandwidth/reduced motion) */}
            <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 text-xs">
              <p className="text-[#F1F5F9]">
                <strong className="font-mono text-[#F3AE5C]">Exhibit Caption: </strong>
                {currentStep.caption_text}
              </p>
              <p className="text-[#B0BEC5]">
                <strong className="font-mono text-[#F3AE5C]">Evidence Caveat: </strong>
                {currentStep.evidence_caveat}
              </p>
            </div>

            {/* System Visual: Strict Low-Bandwidth 2D SVG Fallback or Interactive 2D/3D Shell */}
            {system && (
              <div className="space-y-2">
                {lowBandwidthNoWebgl ? (
                  <System2DSchematic system={system} variants={variants} />
                ) : (
                  <System3DViewerShell
                    system={system}
                    variants={variants}
                    threeDAssets={threeDAssets}
                    defaultMode="2d"
                  />
                )}
              </div>
            )}

            {/* Documentary Media Step with Zero Autoplay */}
            {stepMedia && (
              <div className="space-y-3 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#F3AE5C]">
                    Documentary Footage: {stepMedia.title}
                  </span>
                  <span className="font-mono text-[#8FA1B3]">
                    {stepMedia.publisher} ({stepMedia.publication_date ?? "undated"})
                  </span>
                </div>
                <p className="text-[#B0BEC5]">
                  <strong className="text-[#F1F5F9]">What it shows: </strong>
                  {stepMedia.what_it_shows}
                </p>
                <p className="text-[#B0BEC5]">
                  <strong className="text-[#F1F5F9]">What it does not prove: </strong>
                  {stepMedia.what_it_does_not_prove}
                </p>

                {!lowBandwidthNoWebgl &&
                  stepMedia.embed_url &&
                  (mountedMediaStepId === currentStep.step_id ? (
                    <div className="space-y-2">
                      <iframe
                        src={stepMedia.embed_url}
                        title={stepMedia.title}
                        className="aspect-video w-full rounded-[4px] border border-[#263244]"
                        allow="encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                      <button
                        type="button"
                        onClick={() => setMountedMediaStepId(null)}
                        className="min-h-[44px] rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9]"
                      >
                        Unload Clip
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMountedMediaStepId(currentStep.step_id)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#E08E36] px-4 py-2 font-mono text-xs font-semibold text-[#0B1016]"
                    >
                      <YoutubeLogo size={16} weight="bold" aria-hidden="true" />
                      <span>Load Official Clip (No Autoplay)</span>
                    </button>
                  ))}
              </div>
            )}

            {/* Step Prev / Next Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] pt-4">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={goPrev}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-4 py-2 font-mono text-xs text-[#F1F5F9] disabled:opacity-40"
              >
                <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                <span>Previous Step</span>
              </button>
              <button
                type="button"
                disabled={stepIndex >= steps.length - 1}
                onClick={goNext}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#E08E36] px-4 py-2 font-mono text-xs font-semibold text-[#0B1016] disabled:opacity-40"
              >
                <span>Next Step</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right SourcePanel, Conflict Notice & Glossary Context */}
          <aside
            aria-label="Exhibit source provenance and glossary context"
            className="space-y-5 lg:col-span-5"
          >
            {/* Source Provenance Claims */}
            <section className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                  Verified Source Panel ({stepClaims.length} Claim{stepClaims.length === 1 ? "" : "s"})
                </h3>
                {system && !kioskMode && (
                  <Link
                    href={`/systems/${system.slug}`}
                    className="font-mono text-xs text-[#F3AE5C] hover:underline"
                  >
                    Open Full Dossier →
                  </Link>
                )}
              </div>

              {stepEvent && (
                <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-xs">
                  <p className="font-mono text-[11px] text-[#F3AE5C]">
                    Anchor Event: {stepEvent.event_date} ({stepEvent.date_precision})
                  </p>
                  <p className="mt-1 font-semibold text-[#F1F5F9]">{stepEvent.title}</p>
                  <p className="mt-0.5 text-[#B0BEC5]">{stepEvent.summary}</p>
                </div>
              )}

              <ul className="space-y-2.5 text-xs">
                {stepClaims.map((clm) => (
                  <li
                    key={clm.claim_id}
                    className="space-y-1.5 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                  >
                    <p className="font-mono text-[11px] text-[#F3AE5C]">
                      {clm.claim_id} · {clm.evidence_status.replace(/_/g, " ")}
                    </p>
                    <p className="text-[#F1F5F9]">{clm.object_value}</p>
                    {clm.evidence[0] && (
                      <p className="text-[11px] text-[#8FA1B3]">
                        Source: {clm.evidence[0].source_title ?? clm.evidence[0].source_id} (
                        {clm.evidence[0].locator})
                      </p>
                    )}
                  </li>
                ))}
              </ul>

              {stepConflict && (
                <div className="rounded-[4px] border border-amber-400/40 bg-amber-950/30 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-amber-200">
                    <ShieldWarning size={14} weight="bold" aria-hidden="true" />
                    <span>Preserved Discrepancy · {stepConflict.conflict_id}</span>
                  </div>
                  <p className="mt-1 font-semibold text-[#F1F5F9]">{stepConflict.topic}</p>
                  <p className="mt-1 text-[#B0BEC5]">{stepConflict.editorial_disposition}</p>
                </div>
              )}
            </section>

            {/* Glossary Context Terms */}
            <section className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#F1F5F9]">
                  <BookOpen size={16} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
                  <span>Exhibition Glossary Terms</span>
                </h3>
                {!kioskMode && (
                  <Link href="/glossary" className="font-mono text-xs text-[#F3AE5C] hover:underline">
                    Full Lexicon →
                  </Link>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                {stepTerms.map((term) => {
                  const tr = getAuthoritativeTranslation(term, glossaryLang);
                  const displayTitle =
                    glossaryLang === "hi" && tr.translation
                      ? tr.translation.term
                      : term.canonical_term;
                  const displayDef =
                    glossaryLang === "hi" && tr.translation
                      ? tr.translation.definition
                      : term.definition;
                  return (
                    <div
                      key={term.term_id}
                      className="space-y-1 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[11px]">
                        <span className="font-semibold text-[#F3AE5C]">{displayTitle}</span>
                        {glossaryLang === "hi" && !tr.translation && (
                          <span className="text-amber-300">Canonical EN Fallback</span>
                        )}
                      </div>
                      <p className="text-[#B0BEC5]">{displayDef}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </article>

        {!kioskMode && <ClassroomExercisesPanel />}
      </div>
    </div>
  );
}
