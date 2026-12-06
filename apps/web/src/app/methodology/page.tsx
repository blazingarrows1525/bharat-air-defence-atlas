import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { BrandLockup } from "@/components/BrandMark";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { formatConflictStatusLabel } from "@/domain/invariants";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.methodology);

export default function MethodologyPage() {
  const atlas = getAtlasService();
  const glossary = atlas.listGlossary();
  const conflicts = atlas.listConflicts({}).conflicts;

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          Editorial Policy, Evidence Standards &amp; Glossary
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          How Every Claim Is Verified and Published
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          Bharat Air Defence Atlas operates as an independent, non-governmental educational archive.
          No single AI agent may self-approve factual records, and missing data is never coerced to
          zero.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-[4px] border border-line bg-surface p-6">
          <h2 className="font-display text-xl font-bold text-ink">Six-Tier Source Hierarchy</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
            <li><strong className="text-ink">Primary Official:</strong> PIB, MoD/DDPMoD, Parliament replies, CAG reports, DRDO portals.</li>
            <li><strong className="text-ink">Primary Industrial:</strong> BDL, BEL, HAL, and audited OEM filings.</li>
            <li><strong className="text-ink">Secondary Specialist:</strong> Named defence reporters and specialist publications (checked for syndication/typos).</li>
            <li><strong className="text-ink">Academic &amp; Archival:</strong> Peer-reviewed research and historical archives.</li>
            <li><strong className="text-ink">Reference Databases:</strong> SIPRI, IISS, CSIS Missile Threat (methodology-checked).</li>
            <li><strong className="text-ink">Community / OSINT:</strong> Leads only; never sole proof of a factual assertion.</li>
          </ol>
        </div>

        <div className="space-y-4 rounded-[4px] border border-line bg-surface p-6">
          <h2 className="font-display text-xl font-bold text-ink">
            Safety, Privacy &amp; Licensing Boundaries
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
            <li>No live battery, radar, or launcher coordinates, radar coverage arcs, or tactical advice.</li>
            <li>No automatic ingestion of unreviewed user submissions into public search or AI indexes.</li>
            <li>Original structured compilation and procedural 2D/3D illustrations licensed CC BY 4.0; underlying official/media sources remain attributed to their publishers.</li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href="/api/v1/exports/systems?format=json"
              download
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Download Systems JSON
            </a>
            <a
              href="/api/v1/exports/claims?format=csv"
              download
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Download Claims CSV
            </a>
            <a
              href="/api/v1/exports/conflicts?format=csv"
              download
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Download Conflicts CSV
            </a>
            <a
              href="/api/v1/exports/coverage?format=json"
              download
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Download Coverage JSON
            </a>
            <a
              href="/api/v1/exports/timeline?format=csv"
              download
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Download Timeline CSV
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink">
            Documented Conflicts &amp; Reconciliations ({conflicts.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/conflicts"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Open Full Conflict Explorer →
            </Link>
            <Link
              href="/evidence/coverage"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              Evidence Coverage Rubric →
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {conflicts.map((cnf) => (
            <article
              key={cnf.conflict_id}
              className="space-y-2 rounded-[4px] border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="text-accent-ink">{cnf.conflict_id}</span>
                <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2">
                  {formatConflictStatusLabel(cnf.status)}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-ink">
                <Link href={`/conflicts/${cnf.conflict_id}`} className="hover:text-accent-ink">
                  {cnf.topic}
                </Link>
              </h3>
              <p className="text-xs leading-relaxed text-ink-2">{cnf.summary}</p>
              <p className="text-xs leading-relaxed text-ink">
                <strong>Editorial Disposition:</strong> {cnf.editorial_disposition}
              </p>
              <Link
                href={`/conflicts/${cnf.conflict_id}`}
                className="inline-block font-mono text-xs text-accent-ink hover:underline"
              >
                Inspect Competing Claims &amp; History →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink">Technical Glossary</h2>
          <Link
            href="/glossary"
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
          >
            Open Multilingual EN/HI Lexicon ({glossary.length}) →
          </Link>
        </div>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {glossary.map((term) => (
            <div
              key={term.term_id}
              className="rounded-[4px] border border-line bg-surface p-4"
            >
              <dt className="font-display text-sm font-semibold text-accent-ink">
                <Link href={`/glossary/${term.term_id}`} className="hover:underline">
                  {term.canonical_term}
                </Link>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-ink-2">{term.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="third-party-requests" className="max-w-3xl space-y-3">
        <h2 id="third-party-requests" className="font-display text-2xl font-bold text-ink">
          What loads from other sites
        </h2>
        <p className="text-sm leading-relaxed text-ink-2">
          Documentary photographs load with the page from Wikimedia Commons (upload.wikimedia.org) and the Press
          Information Bureau (static.pib.gov.in), the archives that publish them. Nothing else is requested from
          another site until you act.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
          <li>
            YouTube clips show a text poster. YouTube (youtube-nocookie.com) loads only when you press Play on YouTube,
            and no thumbnail is fetched from Google before that.
          </li>
          <li>Wikimedia Commons launch videos stream only after you press play.</li>
          <li>
            The site&apos;s Content Security Policy enforces this: images may come only from this site, Wikimedia
            Commons and the Press Information Bureau.
          </li>
        </ul>
      </section>

      <section id="brand-identity" aria-labelledby="brand-identity-heading" className="space-y-6 border-t border-line pt-10">
        <div className="max-w-3xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Visual Identity &amp; Brand System
          </p>
          <h2 id="brand-identity-heading" className="font-display text-2xl font-bold text-ink">
            Independent Open Folio Mark &amp; Usage Rules
          </h2>
          <p className="text-sm leading-relaxed text-ink-2">
            The Open Folio emblem represents an opened archival dossier leaf paired with an interceptor
            trajectory curve. It never imitates sovereign emblems, official service crests, rank badges,
            or the national flag, underscoring independent public-history stewardship.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div data-theme="stage" className="flex min-h-[140px] flex-col items-center justify-center rounded-[4px] bg-canvas p-6 text-ink">
            <BrandLockup variant="horizontal" tone="stage" />
            <span className="mt-4 font-mono text-xs text-ink-3">Horizontal · Dark Stage</span>
          </div>
          <div className="flex min-h-[140px] flex-col items-center justify-center rounded-[4px] border border-line bg-surface p-6 text-ink">
            <BrandLockup variant="stacked" tone="museum" />
            <span className="mt-4 font-mono text-xs text-ink-3">Stacked · Archival Paper</span>
          </div>
          <div className="flex min-h-[140px] flex-col items-center justify-center rounded-[4px] border border-line bg-surface-2 p-6 text-ink">
            <BrandLockup variant="symbol" tone="mono" />
            <span className="mt-4 font-mono text-xs text-ink-3">Symbol-Only · Monochrome Ink</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 text-sm leading-relaxed text-ink-2 md:grid-cols-2">
          <div className="border-t border-line pt-4">
            <h3 className="font-display text-base font-semibold text-ink">Clear-Space &amp; Minimum Size</h3>
            <p className="mt-1.5">
              Preserve clear space equal to at least the width of the folio spine around the emblem.
              Do not render the horizontal lockup narrower than 140 px; below 48 px use the standalone
              symbol favicon (available in 16 px, 32 px, 180 px, 192 px, 512 px PNG &amp; SVG).
            </p>
          </div>
          <div className="border-t border-line pt-4">
            <h3 className="font-display text-base font-semibold text-ink">Typography &amp; Contrast Tokens</h3>
            <p className="mt-1.5">
              Headings set in Space Grotesk, editorial reading copy in IBM Plex Sans (15–16 px base),
              and cited metrics/identifiers in IBM Plex Mono. Both Museum Light archival paper (
              <code className="font-mono text-xs">[data-theme=&quot;museum&quot;]</code>) and Midnight Stage dark surface (
              <code className="font-mono text-xs">[data-theme=&quot;stage&quot;]</code>) pairings maintain WCAG 2.2 AA contrast.
            </p>
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Semantic design token swatches">
              <span className="inline-flex items-center gap-1.5 rounded border border-line bg-canvas px-2 py-1 font-mono text-xs text-ink">
                <span className="h-2.5 w-2.5 rounded-full border border-line bg-canvas" aria-hidden="true" />
                canvas
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2 py-1 font-mono text-xs text-ink">
                <span className="h-2.5 w-2.5 rounded-full border border-line bg-surface" aria-hidden="true" />
                surface
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-line bg-accent px-2 py-1 font-mono text-xs font-semibold text-on-accent">
                accent
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-ok-line/40 bg-ok-tint px-2 py-1 font-mono text-xs text-ok-ink">
                ok
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-info-line/40 bg-info-tint px-2 py-1 font-mono text-xs text-info-ink">
                info
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
