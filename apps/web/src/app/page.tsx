import React from "react";
import type { Metadata } from "next";
import { ArchiveImage } from "@/components/ArchiveImage";
import Link from "next/link";
import { ArrowRight, FilmSlate } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { JsonLdScript } from "@/components/JsonLdScript";
import { System3DViewerShell } from "@/components/System3DViewerShell";
import { DocumentaryFigure } from "@/components/DocumentaryFigure";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { LaunchSimulator } from "@/components/LaunchSimulator";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { selectDecadeHighlights, selectEraExhibits } from "@/domain/homepage-curation";
import { formatMediaDuration, formatMediaRoleLabel, sanitizeExternalUrl } from "@/domain/invariants";
import { formatMediaDateLine, selectHeroStill } from "@/domain/media-presentation";
import { buildMetadata, publisherJsonLd, websiteJsonLd } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.home);

/**
 * Public museum landing page (Frontend Slice F4). Every figure, exhibit, event and clip shown here
 * is derived from canonical services and deterministic domain selectors; no record IDs or corpus
 * counts are hardcoded.
 */
export default function HomePage() {
  const service = getAtlasService();
  const summary = service.getCoverageSummary();
  const allSystems = service.listSystemsCatalog({ page: 1, pageSize: 200, scope: "all" }).systems;
  const indiaSystems = allSystems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus");
  const systemById = new Map(allSystems.map((s) => [s.system_id, s]));
  const media = service.listMedia({}).media;
  const events = service.listTimeline({}).events;
  const conflictCount = service.listConflicts({}).conflicts.length;
  const gapCount = service.listResearchGaps({}).gaps.length;
  const releaseCount = service.listDatasetReleases().length;
  const glossaryCount = service.listGlossary({}).length;
  const trailCount = service.listMuseumTrails().length;

  const indiaIds = new Set(indiaSystems.map((s) => s.system_id));
  const featuredStill = selectHeroStill(media.filter((m) => indiaIds.has(m.system_id)));
  const featuredSystem = featuredStill ? systemById.get(featuredStill.system_id) ?? null : null;
  const exhibits = selectEraExhibits(indiaSystems, media, events, {
    limit: 4,
    excludeSystemIds: featuredSystem ? [featuredSystem.system_id] : [],
  });
  const decades = selectDecadeHighlights(events);
  const clips = media
    .filter((m) => m.media_type === "video" && m.review_status === "approved")
    .sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));
  const [leadExhibit, ...restExhibits] = exhibits;
  const showcase = service.getSystemDossier("akash");

  return (
    <div className="bg-canvas text-ink">
      <JsonLdScript data={[publisherJsonLd(), websiteJsonLd()]} />
      {/* 1. Editorial hero led by a credited canonical documentary still */}
      <section className="border-b border-line pt-10 pb-16 lg:pt-16 lg:pb-20">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-7 lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
              Independent Air-Defence Research Archive
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-tight text-ink sm:text-6xl xl:text-[5.25rem]">
              Indian SAM history, verified claim by claim.
            </h1>
            <p className="max-w-[54ch] text-lg leading-relaxed text-ink-2 sm:text-xl">
              Explore primary official records, parliamentary answers, and industrial history
              without unverified claims.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/catalogue"
                className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-5 py-3.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover active:scale-[0.98]"
              >
                <span>Browse Verified Catalogue ({summary.indiaVerified})</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/media"
                className="inline-flex items-center gap-2 rounded-[4px] border border-line-strong bg-surface px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-accent-line hover:text-accent-ink"
              >
                <span>Documentary Archive ({summary.mediaAssets})</span>
              </Link>
            </div>

            <nav aria-label="More ways in" className="border-t border-line pt-5">
              <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs">
                {[
                  { href: "/technology", label: "SAM Technology & C2" },
                  { href: "/operational-history", label: "Operational History" },
                  { href: "/compare", label: "Compare Systems" },
                  { href: "/timeline", label: "Chronology" },
                  { href: "/contribute", label: "Contribute a Lead" },
                ].map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-ink-2 underline-offset-4 transition hover:text-accent-ink hover:underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <dl className="grid max-w-xl grid-cols-3 gap-4 pt-1">
              {[
                { label: "India families verified", value: `${summary.indiaVerified} / ${summary.indiaInventoried}` },
                { label: "Approved claims", value: summary.approvedClaims },
                { label: "Cited sources", value: summary.sources },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-3">{s.label}</dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5">
            {featuredStill ? (
              <DocumentaryFigure
                item={featuredStill}
                priority
                systemLink={featuredSystem ? { name: featuredSystem.name, slug: featuredSystem.slug } : null}
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            ) : showcase ? (
              <System3DViewerShell
                system={showcase.system}
                variants={showcase.variants}
                threeDAssets={showcase.threeDAssets}
                missiles={showcase.missiles}
                defaultMode="2d"
              />
            ) : null}
          </div>
        </div>
      </section>

      {/* 2. Explore the systems: one large exhibit plus a stacked column, spread across eras */}
      {leadExhibit && (
        <section aria-labelledby="exhibits-heading" className="border-b border-line py-16 lg:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">Explore the systems</p>
                <h2 id="exhibits-heading" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                  Systems across the decades of the record
                </h2>
                <p className="text-base leading-relaxed text-ink-2">
                  A selection spread across the timeline, each opening on its own credited
                  documentary photograph. The photograph date is shown separately from the year a
                  system first appears in the record.
                </p>
              </div>
              <Link
                href="/catalogue"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent-ink underline-offset-4 hover:underline"
              >
                <span>All {summary.indiaVerified} India dossiers and {summary.comparators} comparators</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <ExhibitEntry exhibit={leadExhibit} large className="lg:col-span-7" />
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {restExhibits.map((x) => (
                  <ExhibitEntry key={x.system.system_id} exhibit={x} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Decades of development: horizontally scrollable strip derived from canonical events */}
      <section aria-labelledby="decades-heading" className="border-b border-line bg-surface py-16 lg:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">Chronology</p>
              <h2 id="decades-heading" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {decades.length} decades of the documented record
              </h2>
              <p className="text-base leading-relaxed text-ink-2">
                One event per decade, chosen by strength of evidence. Dates keep their published
                precision, and each event opens in the full chronology.
              </p>
            </div>
            <Link
              href="/timeline"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent-ink underline-offset-4 hover:underline"
            >
              <span>Open full chronology ({summary.timelineEvents} events)</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          <div
            role="region"
            aria-label="Decade highlights, scrollable"
            tabIndex={0}
            className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6"
          >
            <ol className="flex min-w-max gap-0 border-t-2 border-ink">
              {decades.map((d) => (
                <li key={d.decade} className="w-[17rem] shrink-0 border-r border-line pr-6 pt-5 pl-1 sm:w-[19rem]">
                  <p className="font-display text-4xl font-bold tracking-tight text-ink">{d.decade}s</p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-3">
                    {d.eventCount} recorded event{d.eventCount === 1 ? "" : "s"}
                  </p>
                  <Link
                    href={`/timeline?highlight=${d.highlight.event_id}`}
                    className="group mt-5 block space-y-2"
                  >
                    <span className="block font-mono text-xs text-accent-ink">{d.highlight.event_date}</span>
                    <span className="block font-display text-base font-semibold leading-snug text-ink group-hover:text-accent-ink group-hover:underline underline-offset-4">
                      {d.highlight.title}
                    </span>
                  </Link>
                  <div className="mt-3">
                    <EvidenceBadge status={d.highlight.evidence_status} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 4. Exhibit stage: illustrative exterior profile (behaviour unchanged) */}
      {featuredStill && (
        <section
          aria-labelledby="exhibit-heading"
          data-theme="stage"
          className="border-b border-line bg-canvas py-16 text-ink"
        >
          <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
                Exhibit · Illustrative, not a photograph
              </p>
              <h2 id="exhibit-heading" className="font-display text-3xl font-bold tracking-tight text-ink">
                Exterior profile, labelled for what it is
              </h2>
              <p className="text-base leading-relaxed text-ink-2">
                Profiles and 3D silhouettes are illustrative reconstructions from documented public
                references. Internal geometry is deliberately omitted, and every model carries its
                provenance and accuracy label.
              </p>
              <Link
                href="/systems/akash"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
              >
                <span>Open the Akash dossier</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>
            <div className="lg:col-span-8">
              {showcase && (
                <System3DViewerShell
                  system={showcase.system}
                  variants={showcase.variants}
                  threeDAssets={showcase.threeDAssets}
                missiles={showcase.missiles}
                  defaultMode="2d"
                />
              )}
            </div>
          </div>
          {showcase && (
            <div className="mx-auto mt-12 max-w-[1400px] px-4 sm:px-6">
              <LaunchSimulator
                systemName={showcase.system.name}
                variants={showcase.variants}
                missiles={showcase.missiles}
                recordings={showcase.recordings}
                headingId="home-launch-simulation"
              />
            </div>
          )}
        </section>
      )}

      {/* 5. Documentary clips: text records only, so no third-party request happens before a click */}
      {clips.length > 0 && (
        <section aria-labelledby="clips-heading" className="border-b border-line py-16 lg:py-20">
          <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">Documentary archive</p>
              <h2 id="clips-heading" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Official test and launch footage
              </h2>
              <p className="text-base leading-relaxed text-ink-2">
                Clips load only when you choose to play them inside a dossier. A test launch shows that
                a test took place; it does not establish performance or service status.
              </p>
              <Link
                href="/media"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent-ink underline-offset-4 hover:underline"
              >
                <span>Open the archive ({summary.mediaAssets} records)</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>
            <ul className="divide-y divide-line border-y border-line lg:col-span-8">
              {clips.map((clip) => {
                const system = systemById.get(clip.system_id);
                const duration = formatMediaDuration(clip.video_duration_seconds);
                return (
                  <li key={clip.media_id} className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12">
                    <div className="flex items-start gap-3 sm:col-span-8">
                      <FilmSlate size={22} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
                      <div className="space-y-1.5">
                        {system ? (
                          <Link
                            href={`/systems/${system.slug}#media-archive-heading`}
                            className="font-display text-lg font-semibold leading-snug text-ink underline-offset-4 hover:text-accent-ink hover:underline"
                          >
                            {clip.title}
                          </Link>
                        ) : (
                          <p className="font-display text-lg font-semibold leading-snug">{clip.title}</p>
                        )}
                        <p className="text-sm leading-relaxed text-ink-2">
                          <span className="font-semibold text-ink">Does not establish: </span>
                          {clip.what_it_does_not_prove}
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-xs leading-relaxed text-ink-3 sm:col-span-4 sm:text-right">
                      {formatMediaRoleLabel(clip.evidence_role)}
                      {duration ? ` · ${duration}` : ""}
                      <br />
                      {formatMediaDateLine(clip)}
                      <br />
                      {clip.publisher}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* 6. Research credibility: typographic index of live corpus figures */}
      <section aria-labelledby="method-heading" className="border-b border-line bg-surface py-16 lg:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">How the atlas earns trust</p>
            <h2 id="method-heading" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Every statement traces back to a source
            </h2>
          </div>
          <ul className="mt-10 grid grid-cols-1 border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                value: summary.approvedClaims,
                label: "Approved atomic claims",
                body: "Each one names its source, locator and evidence status.",
                href: "/sources",
                cta: "Source library",
              },
              {
                value: conflictCount,
                label: "Source conflicts preserved",
                body: "Disagreements are shown side by side, never averaged.",
                href: "/conflicts",
                cta: "Conflict explorer",
              },
              {
                value: gapCount,
                label: "Documented research gaps",
                body: "What is not publicly known stays unknown, not zero.",
                href: "/research-gaps",
                cta: "Research gaps",
              },
              {
                value: releaseCount,
                label: "Versioned dataset releases",
                body: "Open data with checksums for reuse and audit.",
                href: "/datasets",
                cta: "Datasets",
              },
            ].map((item) => (
              <li key={item.label} className="border-b border-line py-6 sm:border-r sm:pr-6 lg:border-b-0 [&:not(:first-child)]:lg:pl-6">
                <p className="font-display text-5xl font-bold tracking-tight text-ink">{item.value}</p>
                <p className="mt-2 font-display text-base font-semibold text-ink">{item.label}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{item.body}</p>
                <Link
                  href={item.href}
                  className="mt-3 inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent-ink underline-offset-4 hover:underline"
                >
                  <span>{item.cta}</span>
                  <ArrowRight size={12} weight="bold" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-ink-2">
            Read the full evidence protocol, source tiers and safety boundary in the{" "}
            <Link href="/methodology" className="font-semibold text-accent-ink underline underline-offset-4">
              methodology
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 7. Research tools: editorial two-column list */}
      <section aria-labelledby="tools-heading" className="py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">Research tools</p>
            <h2 id="tools-heading" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ask, learn and reuse
            </h2>
          </div>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8">
            {[
              {
                href: "/assistant",
                title: "Research assistant",
                body: "Answers only from approved sources, cites them, and says so when the record is silent.",
              },
              {
                href: "/museum",
                title: `Museum trails (${trailCount})`,
                body: "Guided, kiosk-safe exhibitions with classroom exercises and no autoplay.",
              },
              {
                href: "/glossary",
                title: `English and Hindi glossary (${glossaryCount})`,
                body: "Reviewed terminology, with machine-drafted translations clearly separated.",
              },
              {
                href: "/research-lab",
                title: "ML research lab",
                body: "A model card and reproducible results on public metadata, with stated limits.",
              },
            ].map((tool) => (
              <li key={tool.href} className="border-t border-line pt-5">
                <Link
                  href={tool.href}
                  className="group inline-flex items-center gap-2 font-display text-xl font-semibold text-ink"
                >
                  <span className="underline-offset-4 group-hover:text-accent-ink group-hover:underline">{tool.title}</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" className="text-accent-ink" />
                </Link>
                <p className="mt-2 text-base leading-relaxed text-ink-2">{tool.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function ExhibitEntry({
  exhibit,
  large = false,
  className = "",
}: {
  exhibit: ReturnType<typeof selectEraExhibits>[number];
  large?: boolean;
  className?: string;
}) {
  const { system, still, firstYear } = exhibit;
  const src = still.thumbnail_url ? sanitizeExternalUrl(still.thumbnail_url) : null;
  return (
    <article className={`flex flex-col ${className}`}>
      <Link href={`/systems/${system.slug}`} className="group block">
        <div
          className={`relative w-full overflow-hidden rounded-[4px] border border-line bg-surface-2 ${
            large ? "aspect-[4/3]" : "aspect-[16/10]"
          }`}
        >
          {src && (
            <ArchiveImage
              src={src}
              alt={still.title}
              width={still.image_width}
              height={still.image_height}
              sizes={large ? "(max-width: 1024px) 100vw, 56vw" : "(max-width: 1024px) 50vw, 38vw"}
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            />
          )}
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-wider text-accent-ink">
          First recorded {firstYear} · {formatMediaRoleLabel(still.evidence_role)}
        </p>
        <h3
          className={`mt-1 font-display font-bold leading-tight tracking-tight text-ink group-hover:text-accent-ink ${
            large ? "text-3xl" : "text-xl"
          }`}
        >
          {system.name}
        </h3>
      </Link>
      {large && <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-ink-2">{system.summary}</p>}
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-ink-3">
        Photo: {still.attribution} · {formatMediaDateLine(still)} · {still.licence_label} · Source{" "}
        {still.source_id}
      </p>
    </article>
  );
}
