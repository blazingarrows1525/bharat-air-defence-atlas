import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Compass, ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.museumTrails);

export default function MuseumTrailsIndexPage() {
  const service = getAtlasService();
  const trails = service.listMuseumTrails({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Explore · Curated educational trails
          </p>
          <Link
            href="/museum"
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-3.5 py-2 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover"
          >
            <Compass size={15} weight="bold" aria-hidden="true" />
            <span>Open Interactive Museum Mode</span>
          </Link>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Curated Museum Trails Directory
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Guided exhibition sequences authored strictly over verified SAM dossiers, timeline
          events, documentary media, canonical conflicts, and glossary definitions. Supports
          classroom kiosks, full keyboard/touch navigation, captions, and zero-WebGL rendering.
        </p>
      </header>

      <div
        role="note"
        className="flex flex-wrap items-start gap-3 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 p-4 text-xs text-ink"
      >
        <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
        <p className="leading-relaxed text-ink-2">
          <strong className="text-accent-ink">Canonical Reference Integrity Rule: </strong>
          Trails never duplicate facts or fabricate smooth bridges across missing evidence. If an
          underlying claim or record receives an active public correction, the affected trail flags
          a visible <code className="text-accent-ink">needs_review</code> state until audited.
        </p>
      </div>

      <section aria-label="Approved museum trails" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {trails.map((trail) => (
          <article
            key={trail.trail_id}
            className="flex flex-col justify-between space-y-5 rounded-[4px] border border-line bg-surface p-6"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2 py-0.5 text-accent-ink">
                  {trail.theme.replace(/_/g, " ")}
                </span>
                <span
                  className={`rounded-[4px] border px-2 py-0.5 ${
                    trail.review_health === "verified_clean"
                      ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-200"
                      : "border-amber-400/50 bg-amber-950/60 text-amber-200"
                  }`}
                >
                  {trail.review_health === "verified_clean"
                    ? "Verified Clean"
                    : "Review Needed (Flagged Ref)"}
                </span>
              </div>

              <h2 className="font-display text-xl font-bold text-ink">{trail.title}</h2>
              <p className="text-xs leading-relaxed text-ink-2">{trail.subtitle}</p>

              <div className="flex items-center gap-4 font-mono text-xs text-ink-3">
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} weight="bold" aria-hidden="true" />
                  <span>~{trail.estimated_minutes} min</span>
                </span>
                <span>{trail.steps.length} exhibit steps</span>
              </div>

              <div className="space-y-1.5 border-t border-line-soft pt-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
                  Learning Outcomes
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-2">
                  {trail.learning_outcomes.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                href={`/museum?trail=${trail.slug}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-accent px-4 py-2.5 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover"
              >
                <span>Start Exhibition Trail</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href={`/museum?trail=${trail.slug}&kiosk=1`}
                className="inline-flex items-center justify-center rounded-[4px] border border-line-strong bg-canvas px-3 py-2.5 font-mono text-xs text-ink hover:border-accent-line"
              >
                Kiosk Mode
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
