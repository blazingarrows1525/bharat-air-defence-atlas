import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, FilmSlate, Scales } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { ArchiveImage } from "@/components/ArchiveImage";
import { DocumentaryFigure } from "@/components/DocumentaryFigure";
import { HomeFilmRoomClient } from "@/components/HomeFilmRoomClient";
import { JsonLdScript } from "@/components/JsonLdScript";
import { PhoneFold } from "@/components/PhoneFold";
import { PhoneFirstSet } from "@/components/PhoneFirstSet";
import { phoneExtra } from "@/components/phone-first-set";
import { System3DViewerShell } from "@/components/System3DViewerShell";
import {
  SITE_DESCRIPTION,
  SITE_TITLE_DEFAULT,
  STATIC_ROUTE_METADATA,
} from "@/constants/seo";
import {
  selectDecadeHighlights,
  selectEraExhibits,
  selectFeaturedDocumentaryClips,
  selectIndiaDevelopmentPathways,
} from "@/domain/homepage-curation";
import { sanitizeExternalUrl } from "@/domain/invariants";
import { selectHeroStill } from "@/domain/media-presentation";
import { loadLaunchRecordings } from "@/infrastructure/seed/launch-audio-catalogue";
import { buildMetadata, publisherJsonLd, websiteJsonLd } from "@/services/seo";
import { formatTaxonomyLabel } from "@/domain/system-labels";
import { isHeroEligibleStill } from "@/domain/media-presentation";
import { wikimediaResponsive } from "@/domain/wikimedia-images";
import { SunsetSky } from "@/components/landing/SunsetSky";
import { FollowText } from "@/components/landing/FollowText";
import { ArchivePhotoTrail, type TrailPhoto } from "@/components/landing/ArchivePhotoTrail";
import { DecadeLedger } from "@/components/landing/DecadeLedger";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...buildMetadata(STATIC_ROUTE_METADATA.home),
  title: { absolute: SITE_TITLE_DEFAULT },
  description: SITE_DESCRIPTION,
};

const RESEARCH_TOOLS = [
  { href: "/lineage", title: "System lineage graph", note: "Cited family trees with zero unverified inheritance" },
  { href: "/procurement", title: "Procurement & service life", note: "Approvals, contracts & deliveries kept strictly unsummed" },
  { href: "/industry", title: "Defence industry map", note: "DRDO labs, DPSUs, private tier suppliers & OEMs" },
  { href: "/evidence/coverage", title: "Evidence coverage rubric", note: "14 archival dimensions separating provenance from capability" },
  { href: "/conflicts", title: "Where sources disagree", note: "Competing assertions held side-by-side without silent averaging" },
  { href: "/research-gaps", title: "Research gap heatmap", note: "Unverified items separated explicitly from false zeros" },
  { href: "/datasets", title: "Versioned public releases", note: "JSON, CSV & JSONL downloads with frozen SHA-256 checksums" },
  { href: "/glossary", title: "Bilingual glossary (EN/HI)", note: "Canonical English designations & reviewed Hindi terms" },
  { href: "/museum", title: "Guided museum mode", note: "Curated multi-step exhibitions and classroom trails" },
  { href: "/assistant", title: "Citation research assistant", note: "Fail-closed retrieval constrained to verified sources" },
];

export default function HomePage() {
  const service = getAtlasService();
  const repo = getSharedAtlasRepository();
  const summary = service.getCoverageSummary();
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });
  const { media } = service.listMedia({});
  const { events } = service.listTimeline({});
  const { relationships } = service.listIndustry({});
  const allClaims = service.listAllApprovedClaims();

  const recordings = Array.from(loadLaunchRecordings(repo.getRepoRoot()).values()).flat();
  const indiaSystems = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus");
  const systemsById = new Map(systems.map((s) => [s.system_id, s]));

  // Hero photograph selected dynamically from India-focus hero-eligible documentary stills
  const heroPool = media.filter((m) => systemsById.get(m.system_id)?.atlas_scope !== "global_comparator");
  const heroStill = selectHeroStill(heroPool);
  const heroSystem = heroStill ? systemsById.get(heroStill.system_id) ?? null : null;

  const decades = selectDecadeHighlights(events);
  const exhibits = selectEraExhibits(indiaSystems, media, events, {
    limit: 4,
    excludeSystemIds: heroSystem ? [heroSystem.system_id] : [],
  });
  const pathways = selectIndiaDevelopmentPathways(indiaSystems, relationships, allClaims);
  const filmClips = selectFeaturedDocumentaryClips(media, systems, recordings, 4);

  const stageSystem = indiaSystems.find((s) => s.slug === "akash") ?? indiaSystems[0];
  const stageDossier = stageSystem ? service.getSystemDossier(stageSystem.slug) : null;

  const stillCount = media.filter((m) => m.media_type !== "video" && m.review_status === "approved").length;
  const clipCount = media.filter((m) => m.media_type === "video" && m.review_status === "approved").length;
  // The evidence strip states its data cut-off, read from the current published release.
  const dataCutoff = repo.listDatasetReleases()[0]?.data_cutoff ?? null;

  // P2-8: the photo trail uses only the archive's own approved, attributed and licensed stills
  // (the same rule as a hero photograph), each linked to its system and credited.
  const trailPhotos: TrailPhoto[] = media
    .filter((m) => isHeroEligibleStill(m) && systemsById.get(m.system_id)?.atlas_scope !== "global_comparator")
    .slice(0, 24)
    .flatMap((m) => {
      const thumb = m.thumbnail_url ? sanitizeExternalUrl(m.thumbnail_url) : null;
      const sys = systemsById.get(m.system_id);
      if (!thumb || !sys) return [];
      const r = wikimediaResponsive(thumb, m.image_width ?? null);
      // The smallest archive thumbnail at least 330 px wide (trail cards are 220 px, 1.5x screens).
      const entry = r.srcSet?.split(", ").map((e) => e.split(" ")).find(([, w]) => Number.parseInt(w ?? "", 10) >= 330);
      const src = entry?.[0] ?? r.src;
      return [{ id: m.media_id, src, alt: m.title, credit: m.attribution.includes(m.licence_label) ? m.attribution : `${m.attribution}, ${m.licence_label}`, href: `/systems/${sys.slug}`, systemName: sys.name }];
    });

  return (
    <div data-theme="museum" className="bg-canvas text-ink">
      <JsonLdScript data={[publisherJsonLd(), websiteJsonLd()]} />

      {/* 1. DOCUMENTARY OPENING HERO: image-led spread without cramped KPI wall above the fold.
          P2-8: behind it, the launch simulator's own sky runs from dawn to night as you scroll. */}
      <section className="relative isolate">
      <SunsetSky />
      <div className="mx-auto max-w-[1400px] px-4 pb-12 pt-8 sm:px-6 lg:pb-16 lg:pt-12">
        {/* Phones: headline, then the photograph, then the lede and actions (object in the first
            screen). Desktop keeps the two-column spread. */}
        <div className="grid grid-cols-1 items-start gap-y-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-6">
          <div className="space-y-6 rounded-[6px] bg-canvas/90 p-5 lg:col-span-6 lg:row-start-1 lg:-m-5 lg:pt-7">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent-ink">
              Independent Indian Aerospace History Archive
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-ink sm:text-6xl xl:text-[4.5rem]">
              <FollowText text="Indian SAM history, verified claim by claim." />
            </h1>
          </div>

          <div className="rounded-[6px] bg-canvas/90 p-3 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:-m-3">
            {heroStill ? (
              <DocumentaryFigure
                item={heroStill}
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                systemLink={heroSystem ? { name: heroSystem.name, slug: heroSystem.slug } : null}
              />
            ) : (
              <div className="atlas-grid-bg flex aspect-[4/3] w-full flex-col justify-end gap-2 rounded-[4px] border border-dashed border-line-strong bg-surface p-6">
                <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                  Illustrative Archive Exhibition Plate
                </p>
                <p className="max-w-[46ch] text-sm leading-relaxed text-ink-2">
                  No cleared hero still matched the current snapshot filter; browse the verified
                  catalogue or timeline directly.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6 self-start rounded-[6px] bg-canvas/90 p-5 lg:col-span-6 lg:row-start-2 lg:-mx-5">
            <p className="max-w-[54ch] text-lg leading-relaxed text-ink-2">
              Explore six decades of primary official records, scaled exterior exhibits,
              educational launch simulations, and source conflicts—built as an independent digital
              museum archive.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/catalogue"
                className="inline-flex items-center gap-2 rounded-[4px] border border-accent-edge bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
              >
                <span>Browse Verified Catalogue ({summary.indiaVerified})</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/media"
                className="inline-flex items-center rounded-[4px] border border-line-strong bg-surface px-5 py-3 text-sm font-medium text-ink hover:border-accent-line"
              >
                Watch Documentary Archive ({summary.mediaAssets})
              </Link>
            </div>

            <nav aria-label="Curated pathways" className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-ink-2">
              <Link href="#development-story" className="hover:text-accent-ink hover:underline underline-offset-4">
                Development Story
              </Link>
              <Link href="#chronology-rail" className="hover:text-accent-ink hover:underline underline-offset-4">
                Decades Chronology
              </Link>
              <Link href="#film-room" className="hover:text-accent-ink hover:underline underline-offset-4">
                Documentary Film Room
              </Link>
              <Link href="/museum" className="hover:text-accent-ink hover:underline underline-offset-4">
                Guided Museum Trails
              </Link>
            </nav>
          </div>
        </div>
      </div>
      </section>

      {/* 2. COLLECTION OVERVIEW: Saab-style open typographic ledger strip */}
      <section aria-label="Archive scope summary" className="border-y border-line bg-surface-3">
        <dl className="mx-auto grid max-w-[1400px] grid-cols-2 gap-6 px-4 py-7 sm:px-6 lg:grid-cols-4 lg:gap-10">
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">
              India SAM Families
            </dt>
            <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              {summary.indiaVerified} / {summary.indiaInventoried}
            </dd>
            <dd className="mt-1 text-sm text-ink-2">
              Plus {summary.comparators} global benchmark systems kept strictly isolated
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">
              Approved Atomic Claims
            </dt>
            <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              {summary.approvedClaims}
            </dd>
            <dd className="mt-1 text-sm text-ink-2">
              Bound to page/paragraph locators with unknown fields left blank
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">
              Audited Source Library
            </dt>
            <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              {summary.sources}
            </dd>
            <dd className="mt-1 text-sm text-ink-2">
              Weighted across six tiers from primary official records outward
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">
              Documentary Visuals
            </dt>
            <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              {stillCount} stills · {clipCount} clips
            </dd>
            <dd className="mt-1 text-sm text-ink-2">
              Rights-reviewed photographs and zero-autoplay launch footage
            </dd>
          </div>
        </dl>
        {dataCutoff && (
          <p className="mx-auto max-w-[1400px] px-4 pb-6 text-sm text-ink-3 sm:px-6">
            Counts are computed from the published dataset; research data cut-off {dataCutoff}.{" "}
            <Link href="/datasets" className="text-accent-ink underline underline-offset-4">
              Releases and checksums
            </Link>
          </p>
        )}
      </section>

      {/* 3. HISTORICAL JOURNEY: canonical decade highlights strip */}
      <section id="chronology-rail" aria-labelledby="journey-heading" className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
              Historical Journey ({decades[0]?.decade ?? 1960}s–{(decades[decades.length - 1]?.decade ?? 2020)}s)
            </p>
            <h2 id="journey-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              <FollowText text="Six Decades of Indian Air-Defence Milestones" />
            </h2>
          </div>
          <Link href="/timeline" className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline">
            Explore Full Chronology ({summary.timelineEvents} Dated Events) →
          </Link>
        </div>

        {/* P2-8: a ledger with page turns on desktop; this plain list on phones and with reduced motion. */}
        <DecadeLedger decades={decades.map((d) => ({ decade: d.decade, eventCount: d.eventCount, eventId: d.highlight.event_id, date: d.highlight.event_date, title: d.highlight.title }))} />
        <ol className="p28-ledger-list mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {decades.map((d) => (
            <li key={d.decade} className="flex flex-col justify-between border-t-2 border-accent-edge pt-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-bold text-ink">{d.decade}s</span>
                  <span className="font-mono text-xs text-ink-3">{d.eventCount} events</span>
                </div>
                <p className="mt-2 font-mono text-xs text-accent-ink">
                  <Link href={`/timeline?highlight=${d.highlight.event_id}`} className="hover:underline">
                    {d.highlight.event_date}
                  </Link>
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">
                  {d.highlight.title}
                </p>
              </div>
              <Link
                href={`/timeline?highlight=${d.highlight.event_id}`}
                className="mt-3 inline-block font-mono text-xs text-ink-2 hover:text-accent-ink hover:underline"
              >
                Read event record →
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* P2-8: From the archive. A trail of the archive's own credited photographs. */}
      {trailPhotos.length > 0 && (
        <section aria-labelledby="archive-trail-heading" className="mx-auto max-w-[1400px] px-4 pb-14 sm:px-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">From the Archive</p>
              <h2 id="archive-trail-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                <FollowText text="Photographs on the Record" />
              </h2>
            </div>
            <Link href="/media" className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline">
              All {stillCount} rights-reviewed stills →
            </Link>
          </div>
          <ArchivePhotoTrail photos={trailPhotos} />
        </section>
      )}

      {/* 4. FEATURED EXHIBITS: asymmetric photographic family stories */}
      {exhibits.length > 0 && (
        <section aria-labelledby="exhibits-heading" className="border-t border-line bg-surface-3/60 py-14">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
                  Curated Gallery Dossiers
                </p>
                <h2 id="exhibits-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  <FollowText text="Selected Families Across Eras" />
                </h2>
              </div>
              <Link href="/catalogue" className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline">
                All {summary.indiaVerified} India dossiers &amp; {summary.comparators} comparators →
              </Link>
            </div>

            <PhoneFirstSet className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12" total={exhibits.length} firstSet={2} noun="exhibits">
              {exhibits.map(({ system, still, firstYear }, idx) => {
                const src = still.thumbnail_url ? sanitizeExternalUrl(still.thumbnail_url) : null;
                const lead = idx === 0;
                return (
                  <article
                    key={system.system_id}
                    {...phoneExtra(idx, 2)}
                    className={`flex flex-col justify-between border-b border-line pb-6 ${lead ? "lg:col-span-6 lg:border-b-0 lg:border-r lg:pr-8" : "lg:col-span-6"
                      }`}
                  >
                    <div className={`grid grid-cols-1 gap-5 ${lead ? "" : "sm:grid-cols-12 sm:items-center"}`}>
                      <Link
                        href={`/systems/${system.slug}`}
                        className={`group block overflow-hidden rounded-[4px] border border-line bg-surface ${lead ? "aspect-[16/10]" : "aspect-[4/3] sm:col-span-5"
                          }`}
                      >
                        {src && (
                          <ArchiveImage
                            src={src}
                            alt={still.title}
                            width={still.image_width}
                            height={still.image_height}
                            sizes={lead ? "(max-width: 1024px) 100vw, 48vw" : "(max-width: 640px) 100vw, 22vw"}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                          />
                        )}
                      </Link>
                      <div className={lead ? "space-y-2.5" : "space-y-2 sm:col-span-7"}>
                        <p className="font-mono text-xs uppercase tracking-[0.15em] text-accent-ink">
                          From {firstYear} · {formatTaxonomyLabel(system.taxonomy_category)}
                        </p>
                        <h3 className={`font-display font-bold text-ink ${lead ? "text-2xl sm:text-3xl" : "text-xl"}`}>
                          <Link href={`/systems/${system.slug}`} className="hover:text-accent-ink">
                            {system.name}
                          </Link>
                        </h3>
                        <p className="text-sm leading-relaxed text-ink-2">{system.summary}</p>
                        <p className="font-mono text-xs text-ink-3">
                          {still.attribution} · {still.licence_label}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </PhoneFirstSet>
          </div>
        </section>
      )}

      {/* 5. INDIA'S DEVELOPMENT STORY: Canonical capability & origin pathways */}
      <section id="development-story" aria-labelledby="development-heading" className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
              Industrial Provenance
            </p>
            <h2 id="development-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              India&apos;s Surface-to-Air Development Story
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink-2">
              Every verified India system sits transparently in its documented acquisition or R&amp;D
              pathway—never blending turnkey imports, depot adaptations, joint co-development, and
              indigenous design into one label.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 font-mono text-xs">
            <Link href="/lineage" className="text-accent-ink hover:underline">
              Lineage Graph →
            </Link>
            <Link href="/industry" className="text-accent-ink hover:underline">
              Defence Industry →
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {pathways.map((track) => (
            <div key={track.key} className="flex flex-col justify-between border-t-2 border-ink pt-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-accent-ink">
                    {track.systems.length} Systems
                  </span>
                  <span className="font-mono text-xs text-ink-3">
                    {track.claimCount} claims · {track.sourceCount} sources
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-ink">{track.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{track.subtitle}</p>
                <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
                  {track.systems.map((sys) => (
                    <li key={sys.system_id}>
                      <Link
                        href={`/systems/${sys.slug}`}
                        className="font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
                      >
                        {sys.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. MIDNIGHT EXHIBITION STAGE: Interactive Exterior Exhibit + Exclusive Documentary Film Room */}
      <section data-theme="stage" className="bg-canvas py-14 text-ink">
        <div className="mx-auto max-w-[1400px] space-y-14 px-4 sm:px-6">
          {stageDossier && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
                    Interactive 3D &amp; Scaled Exterior Exhibit
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                    Inspect Proportions &amp; Launch Configuration: {stageDossier.system.name}
                  </h2>
                </div>
                <Link
                  href={`/systems/${stageDossier.system.slug}`}
                  className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
                >
                  Open full {stageDossier.system.name} dossier &amp; launch simulator →
                </Link>
              </div>
              <PhoneFold
                title="Exhibit"
                summary={`The 2D profile and 3D exterior of the ${stageDossier.system.name}, with each measurement and its source.`}
                openLabel="Open the exhibit"
              >
                <System3DViewerShell
                  system={stageDossier.system}
                  variants={stageDossier.variants}
                  threeDAssets={stageDossier.threeDAssets}
                  missiles={stageDossier.missiles}
                  defaultMode="2d"
                />
              </PhoneFold>
            </div>
          )}

          {filmClips.length > 0 && (
            <div id="film-room" className="space-y-6 border-t border-line pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
                    <FilmSlate size={15} weight="bold" aria-hidden="true" />
                    <span>Documentary Film Room · Click-to-Load Exclusive Player</span>
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                    Selected Launch Tests &amp; Flight Trials
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-2">
                    Official government clips and openly licensed launch films load only when played.
                    Only one documentary player remains active across the atlas at any moment.
                  </p>
                </div>
                <Link href="/media" className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline">
                  Explore all {summary.mediaAssets} media records →
                </Link>
              </div>
              <HomeFilmRoomClient clips={filmClips} />
            </div>
          )}
        </div>
      </section>

      {/* 7. RESEARCH WORKSPACES & VERIFICATION METHODOLOGY */}
      <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Research &amp; Reference Workspaces
            </h2>
            <p className="text-base leading-relaxed text-ink-2">
              Specialized tools built directly over the verified archive for comparative study,
              historiography, bilingual terminology, and transparent open downloads.
            </p>
            <ul className="divide-y divide-line border-y border-line">
              {RESEARCH_TOOLS.map((tool) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5"
                  >
                    <span className="font-display text-base font-semibold text-ink group-hover:text-accent-ink">
                      {tool.title}
                    </span>
                    <span className="text-sm text-ink-2">{tool.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-5 rounded-[4px] border border-line bg-surface p-6 lg:col-span-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
              <Scales size={16} weight="bold" aria-hidden="true" />
              <span>Verification &amp; Trust Contract</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              What &ldquo;Verified&rdquo; Means Here
            </h2>
            <ul className="space-y-3 text-sm leading-relaxed text-ink-2">
              <li className="flex gap-2.5">
                <BookOpenText size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Primary records over secondary claims:</strong> Six-tier
                  source hierarchy separates MoD/PIB/DRDO/CAG documents from news estimates and keeps
                  conflicts side-by-side.
                </span>
              </li>
              <li>
                <strong className="text-ink">Unknown never becomes zero:</strong> Undisclosed variant
                dimensions remain labelled <em>Not publicly verified</em> rather than silently
                borrowed across family variants.
              </li>
              <li>
                <strong className="text-ink">Strictly educational, non-operational scope:</strong>{" "}
                Contains zero live battery locations, engagement envelopes, seeker/guidance laws, or
                tactical advice.
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <Link
                href="/methodology"
                className="rounded-[4px] border border-line-strong bg-canvas px-4 py-2 text-sm font-medium text-ink hover:border-accent-line"
              >
                Read Full Methodology
              </Link>
              <Link
                href="/contribute"
                className="rounded-[4px] border border-accent-edge bg-transparent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent hover:text-on-accent"
              >
                Report an Error / Contribute
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
