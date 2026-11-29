import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ClockCounterClockwise,
  Database,
  Sparkle,
} from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { AkashViewerShell } from "@/components/AkashViewerShell";
import { EvidenceBadge } from "@/components/EvidenceBadge";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const service = getAtlasService();
  const indiaCatalog = service.listSystemsCatalog({ page: 1, pageSize: 50, scope: "india_focus" });
  const comparatorCatalog = service.listSystemsCatalog({
    page: 1,
    pageSize: 20,
    scope: "global_comparator",
  });
  const totalMedia = service.listMedia({}).media.length;
  const totalConflicts = service.listConflicts({}).conflicts.length;
  const totalReleases = service.listDatasetReleases().length;
  const totalGlossary = service.listGlossary({}).length;
  const { gaps } = service.listResearchGaps({});
  const allApprovedClaims = service.listAllApprovedClaims();
  const totalSources = service.listSources({}).sources.length;
  const allTimelineEvents = service.listTimeline({}).events;
  const verifiedCount = indiaCatalog.systems.length;
  const comparatorCount = comparatorCatalog.systems.length;
  const queuedCandidates = indiaCatalog.candidates.filter(
    (c) => !c.status.startsWith("verified_published") && c.candidateId !== "ctx_iadws"
  ).length;

  const teaserEvents = allTimelineEvents.filter((e) =>
    [
      "evt_s75_1965_10_rb57f",
      "evt_akash_2015_07_iaf",
      "evt_pechora_2020_09_adtl",
      "evt_vlsrsam_2025_03_near_boundary",
    ].includes(e.event_id)
  );

  return (
    <div className="bg-[#0B1016] text-[#F1F5F9]">
      {/* Section 1: Asymmetric Split Hero (60/40) */}
      <section className="border-b border-[#263244] pt-10 pb-14 lg:min-h-[calc(100dvh-4rem)] lg:pt-14">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
              Independent Air-Defence Research Archive
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F1F5F9] sm:text-5xl lg:text-[3.1rem]">
              Indian SAM history, verified claim by claim.
            </h1>
            <p className="max-w-[50ch] text-base leading-relaxed text-[#B0BEC5]">
              Explore primary official records, parliamentary answers, and industrial history
              without unverified claims.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/catalogue"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-[#E08E36] px-5 py-3 text-sm font-semibold text-[#0B1016] transition hover:bg-[#F3AE5C] active:scale-[0.98]"
              >
                <span>Browse Verified Catalogue ({verifiedCount})</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/systems/akash"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>Akash 3D &amp; Media</span>
              </Link>
              <Link
                href="/technology"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>SAM Technology &amp; C2</span>
              </Link>
              <Link
                href="/operational-history"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>Operational History</span>
              </Link>
              <Link
                href="/media"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>Media Archive ({totalMedia})</span>
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>Compare Systems</span>
              </Link>
              <Link
                href="/contribute"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[#3B4C66] bg-[#121923] px-4 py-3 text-sm font-semibold text-[#F1F5F9] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                <span>Contribute Lead</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AkashViewerShell defaultMode="2d" />
          </div>
        </div>
      </section>

      {/* Section 2: Release 3 (v1.0.0) Coverage, Media Archive, Glossary & ML Lab Strip */}
      <section className="border-b border-[#263244] bg-[#121923]/60 py-10">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F1F5F9]">
              Release 3 (v1.1.0) Full 22 / 22 India Verification, Global Comparators &amp; Open Research Lab
            </h2>
            <p className="font-mono text-xs text-[#8FA1B3]">
              Baseline verified as of 29 November 2026 · Independent non-government resource
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/catalogue"
              className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-5 transition hover:border-[#F3AE5C]"
            >
              <p className="font-mono text-xs text-[#F3AE5C]">Verified India Families (Batches 01–09)</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#F1F5F9]">
                {verifiedCount} / 22
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                {allApprovedClaims.length} claims across {totalSources} sources · +{comparatorCount} isolated global comparators ({queuedCandidates === 0 ? "100% India baseline verified" : `${queuedCandidates} candidate held`}).
              </p>
            </Link>

            <Link
              href="/museum"
              className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-5 transition hover:border-[#F3AE5C]"
            >
              <p className="font-mono text-xs text-[#F3AE5C]">Interactive Museum Mode</p>
              <p className="mt-2 font-display text-lg font-bold text-[#F1F5F9]">
                3 Guided Trails · Kiosk-Safe
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                Classroom &amp; public exhibitions over approved IDs with no-WebGL parity and zero autoplay.
              </p>
            </Link>

            <Link
              href="/glossary"
              className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-5 transition hover:border-[#F3AE5C]"
            >
              <p className="font-mono text-xs text-[#F3AE5C]">Multilingual Lexicon (EN / HI)</p>
              <p className="mt-2 font-display text-lg font-bold text-[#F1F5F9]">
                {totalGlossary} Canonical Concepts
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                Devanagari &amp; transliteration search separating human-reviewed Hindi from machine drafts.
              </p>
            </Link>

            <Link
              href="/research-lab"
              className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-5 transition hover:border-[#F3AE5C]"
            >
              <p className="font-mono text-xs text-[#F3AE5C]">ML Research Lab &amp; Datasets</p>
              <p className="mt-2 font-display text-lg font-bold text-[#F1F5F9]">
                Model Card · {gaps.length} Gaps · {totalReleases} Releases
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                Reproducible CUDA/CPU benchmarks, timeline audits, link health &amp; SHA-256 exports ({totalConflicts} conflicts, {totalMedia} media).
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3: Decade & Milestone Preview */}
      <section className="border-b border-[#263244] py-14">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
                Chronological Anchor: Six Decades of Air-Defence History
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B0BEC5]">
                Every milestone preserves exact date precision (year, month, or day) and
                distinguishes contract approval, testing, commissioning, and formal handover.
              </p>
            </div>
            <Link
              href="/timeline"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#F3AE5C] hover:underline"
            >
              <ClockCounterClockwise size={15} weight="bold" aria-hidden="true" />
              <span>Open Full Chronology ({allTimelineEvents.length} Events)</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {teaserEvents.map((ev) => (
              <Link
                key={ev.event_id}
                href={`/timeline?highlight=${ev.event_id}`}
                className="group flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-5 transition hover:border-[#F3AE5C]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#F3AE5C]">
                      {ev.event_date}
                    </span>
                    <span className="rounded-[4px] border border-[#3B4C66] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#8FA1B3]">
                      {ev.date_precision}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9] group-hover:text-[#F3AE5C]">
                    {ev.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#B0BEC5]">{ev.summary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#263244]">
                  <EvidenceBadge status={ev.evidence_status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Conceptual Air-Defence Architecture (Non-Operational Explainer) */}
      <section className="border-b border-[#263244] bg-[#121923]/40 py-14">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
              Conceptual · Not Operational Guidance
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
              How a Surface-to-Air Weapon System Separates Components
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B0BEC5]">
              Public histories often confuse missiles with launchers or radars. This platform models
              each architectural layer independently at an abstract educational level.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              {
                step: "Stage 01 · Surveillance & Tracking Sensor",
                title: "Multi-Function Phased Array Radar",
                body: "Detects aerial targets and provides track updates (e.g., BEL-produced Rajendra / Akash-NG MFR). Tracked as a Sensor entity.",
              },
              {
                step: "Stage 02 · Command & Control",
                title: "Battery / Group Control Centre",
                body: "Coordinates target assignment in autonomous or group mode and links via secure communications to wider air-defence networks.",
              },
              {
                step: "Stage 03 · Mobility & Launch Platform",
                title: "High-Mobility or Canisterized Launcher",
                body: "Carries and elevates missiles for Army or IAF batteries; Akash-NG introduces canisterized launchers for reduced footprint.",
              },
              {
                step: "Stage 04 · Interceptor Missile",
                title: "Guided Surface-to-Air Missile",
                body: "Variant-specific airframe and guidance (command guidance in Mk-1 vs indigenous active RF terminal seeker in 1S, Prime, and NG).",
              },
            ].map((stage) => (
              <div
                key={stage.step}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-5"
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                  {stage.step}
                </p>
                <h3 className="mt-2 font-display text-base font-semibold text-[#F1F5F9]">
                  {stage.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#B0BEC5]">{stage.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Research Pathways (Assistant, Sources & Exports) */}
      <section className="py-14">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3">
          <Link
            href="/assistant"
            className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-6 transition hover:border-[#F3AE5C]"
          >
            <div>
              <Sparkle size={22} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                Ask the Fail-Closed Research Assistant
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B0BEC5]">
                Answers strictly from retrieved approved sources with clickable locators, and
                explicitly abstains when public evidence is missing.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C]">
              <span>Open Assistant</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/sources"
            className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-6 transition hover:border-[#F3AE5C]"
          >
            <div>
              <BookOpenText size={22} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                Inspect Primary Sources &amp; Audits
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B0BEC5]">
                Browse all {totalSources} verified records across Tier 1 GoI/Parliament/CAG
                documents, DPSU pages, naval archives, and technical monographs.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C]">
              <span>Browse Source Library</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/methodology"
            className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-6 transition hover:border-[#F3AE5C]"
          >
            <div>
              <Database size={22} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                Methodology, Conflicts &amp; Open Data
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B0BEC5]">
                Read our 6-tier evidence protocol, conflict reconciliation log, safety boundaries,
                and download CC BY 4.0 CSV/JSON snapshots.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C]">
              <span>View Methodology</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
