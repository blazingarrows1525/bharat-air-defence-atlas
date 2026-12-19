import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, FilmSlate, Scales } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { ArchiveImage } from "@/components/ArchiveImage";
import { HomeFilmRoomClient } from "@/components/HomeFilmRoomClient";
import { JsonLdScript } from "@/components/JsonLdScript";
import { PhoneFirstSet } from "@/components/PhoneFirstSet";
import { phoneExtra } from "@/components/phone-first-set";
import { ScaleLineup } from "@/components/ScaleLineup";
import { SITE_DESCRIPTION, SITE_TITLE_DEFAULT, STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildLineup, selectHeroRounds, type LineupEntry } from "@/domain/exhibit-lineup";
import {
  selectDecadeHighlights,
  selectEraExhibits,
  selectFeaturedDocumentaryClips,
  selectIndiaDevelopmentPathways,
} from "@/domain/homepage-curation";
import { sanitizeExternalUrl } from "@/domain/invariants";
import { isHeroEligibleStill } from "@/domain/media-presentation";
import { formatTaxonomyLabel } from "@/domain/system-labels";
import { wikimediaResponsive } from "@/domain/wikimedia-images";
import { loadLaunchRecordings } from "@/infrastructure/seed/launch-audio-catalogue";
import { buildMetadata, publisherJsonLd, websiteJsonLd } from "@/services/seo";
import { ArchivePhotoTrail, type TrailPhoto } from "@/components/landing/ArchivePhotoTrail";
import { DecadeLedger } from "@/components/landing/DecadeLedger";
import { ExhibitHero } from "@/components/landing/ExhibitHero";
import { LaunchHero, type LaunchShowcase } from "@/components/landing/LaunchHero";
import { LaunchStory, type StoryData } from "@/components/landing/LaunchStory";
import { PhoneFold } from "@/components/PhoneFold";
import type { LaunchEnvironment, TimeOfDay } from "@/components/LaunchSimulatorScene";
import { SunsetSky } from "@/components/landing/SunsetSky";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...buildMetadata(STATIC_ROUTE_METADATA.home),
  title: { absolute: SITE_TITLE_DEFAULT },
  description: SITE_DESCRIPTION,
};

const RESEARCH_TOOLS = [
  { href: "/compare", title: "Compare systems", note: "Variants side by side, each figure with its source" },
  { href: "/lineage", title: "System lineage", note: "Cited family trees with no unverified inheritance" },
  { href: "/procurement", title: "Procurement and service life", note: "Approvals, contracts and deliveries, never summed" },
  { href: "/industry", title: "Defence industry map", note: "DRDO laboratories, public-sector makers and suppliers" },
  { href: "/conflicts", title: "Where sources disagree", note: "Competing statements kept side by side" },
  { href: "/research-gaps", title: "What is not yet known", note: "Unverified items kept apart from false zeros" },
  { href: "/datasets", title: "Versioned public releases", note: "JSON, CSV and JSONL with frozen SHA-256 checksums" },
  { href: "/glossary", title: "Bilingual glossary", note: "English designations and reviewed Hindi terms" },
  { href: "/assistant", title: "Research assistant", note: "Answers only from approved sources" },
];

/**
 * P3: the launches the home page opens on, each a different launch signature (ramjet, cold start,
 * separating booster, shoulder launch, reduced smoke, canister), alternating dusk and night: the
 * twilight of the identity, and two photographed skies to download instead of four.
 */
const SHOWCASES: Array<{ slug: string; missileId: string; environment: LaunchEnvironment; timeOfDay: TimeOfDay }> = [
  { slug: "akash", missileId: "msl_akash_mk1", environment: "proving_ground", timeOfDay: "dusk" },
  { slug: "s400-triumf", missileId: "msl_48n6", environment: "scrubland", timeOfDay: "night" },
  { slug: "s75-dvina", missileId: "msl_v750", environment: "highland", timeOfDay: "dusk" },
  { slug: "strela-igla-manpads", missileId: "msl_9m39", environment: "highland", timeOfDay: "night" },
  { slug: "vlsrsam", missileId: "msl_vlsrsam", environment: "coastal_range", timeOfDay: "dusk" },
  { slug: "barak-8", missileId: "msl_barak8", environment: "proving_ground", timeOfDay: "night" },
];

/** Section heading with an optional context line; the type does the work, not ornaments. */
function SectionHead({ id, title, context, action }: { id: string; title: string; context?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line pb-5">
      <div className="max-w-3xl">
        <h2 id={id} className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          {title}
        </h2>
        {context && <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-ink-2">{context}</p>}
      </div>
      {action}
    </div>
  );
}

function ActionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-accent-ink underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

export default function HomePage() {
  const service = getAtlasService();
  const repo = getSharedAtlasRepository();
  const summary = service.getCoverageSummary();
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 100 });
  const { media } = service.listMedia({});
  const { events } = service.listTimeline({});
  const { relationships } = service.listIndustry({});
  const allClaims = service.listAllApprovedClaims();

  const recordings = Array.from(loadLaunchRecordings(repo.getRepoRoot()).values()).flat();
  const indiaSystems = systems.filter((s) => (s.atlas_scope ?? "india_focus") === "india_focus");
  const systemsById = new Map(systems.map((s) => [s.system_id, s]));

  // P3: every India round with a cited length, at true scale; the hero opens on researched exteriors.
  const lineupEntries: LineupEntry[] = indiaSystems.flatMap((s) => {
    const d = service.getSystemDossier(s.slug);
    return d ? [{ system: d.system, missiles: d.missiles ?? [], variants: d.variants }] : [];
  });
  const lineup = buildLineup(lineupEntries);
  const heroRounds = selectHeroRounds(lineup.rounds);
  // Only each showcase's own round and its variants travel to the browser.
  const showcases: LaunchShowcase[] = SHOWCASES.flatMap((sc) => {
    const d = service.getSystemDossier(sc.slug);
    const round = d?.missiles?.find((m) => m.missile_id === sc.missileId);
    if (!d || !round) return [];
    const variants = d.variants.filter((v) => round.variant_ids.includes(v.variant_id));
    return [
      {
        slug: d.system.slug,
        systemName: d.system.name,
        missileId: sc.missileId,
        environment: sc.environment,
        timeOfDay: sc.timeOfDay,
        variants: variants.length > 0 ? variants : d.variants,
        missiles: [round],
        launcher: d.launcher ?? null,
        platformRecord: d.platform ?? null,
      },
    ];
  });
  // The launch story flies Akash Mk-1: indigenous, rail-launched, and an integral rocket-ramjet.
  const storyShow = showcases.find((sc) => sc.slug === "akash") ?? showcases[0];
  const storyData: StoryData | null =
    storyShow && storyShow.missiles[0]
      ? { slug: storyShow.slug, systemName: storyShow.systemName, missile: storyShow.missiles[0], variants: storyShow.variants, launcher: storyShow.launcher }
      : null;

  const decades = selectDecadeHighlights(events);
  const exhibits = selectEraExhibits(indiaSystems, media, events, { limit: 4 });
  const pathways = selectIndiaDevelopmentPathways(indiaSystems, relationships, allClaims);
  const filmClips = selectFeaturedDocumentaryClips(media, systems, recordings, 4);

  const stillCount = media.filter((m) => m.media_type !== "video" && m.review_status === "approved").length;
  const clipCount = media.filter((m) => m.media_type === "video" && m.review_status === "approved").length;
  const dataCutoff = repo.listDatasetReleases()[0]?.data_cutoff ?? null;

  // P2-8: the photo trail uses only the archive's own approved, attributed and licensed stills.
  const trailPhotos: TrailPhoto[] = media
    .filter((m) => isHeroEligibleStill(m) && systemsById.get(m.system_id)?.atlas_scope !== "global_comparator")
    .slice(0, 24)
    .flatMap((m) => {
      const thumb = m.thumbnail_url ? sanitizeExternalUrl(m.thumbnail_url) : null;
      const sys = systemsById.get(m.system_id);
      if (!thumb || !sys) return [];
      const r = wikimediaResponsive(thumb, m.image_width ?? null);
      const entry = r.srcSet?.split(", ").map((e) => e.split(" ")).find(([, w]) => Number.parseInt(w ?? "", 10) >= 330);
      const src = entry?.[0] ?? r.src;
      return [{ id: m.media_id, src, alt: m.title, credit: m.attribution.includes(m.licence_label) ? m.attribution : `${m.attribution}, ${m.licence_label}`, href: `/systems/${sys.slug}`, systemName: sys.name }];
    });

  return (
    <div data-theme="twilight" className="bg-canvas text-ink">
      <JsonLdScript data={[publisherJsonLd(), websiteJsonLd()]} />

      {/* 1. The launch story: one sticky 3D world driven by scroll, six chapters of real text above
          it, the page's headline first. Without WebGL the photographed sky stands in. */}
      {storyData ? (
        <LaunchStory data={storyData}>
              <p className="text-sm text-ink-2">An independent public-history archive of India&apos;s surface-to-air missiles</p>
              <h1 id="hero-heading" className="text-balance font-display text-5xl font-bold leading-[0.95] tracking-tight text-ink sm:text-6xl xl:text-7xl">
                Indian air defence, drawn from the record.
              </h1>
              <p className="max-w-[52ch] text-lg leading-relaxed text-ink-2">
                {summary.indiaVerified} families of Indian surface-to-air missiles, each rebuilt here from cited figures and
                photographs. Turn the exhibits, set them side by side at true scale, and follow every number back to its
                source.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-2 rounded-full border border-accent-edge bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
                >
                  <span>Browse the {summary.indiaVerified} systems</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </Link>
                <Link
                  href="#scale-lineup-heading"
                  className="inline-flex items-center rounded-full border border-line-strong px-5 py-3 text-sm font-medium text-ink hover:border-accent-line"
                >
                  Compare them at true scale
                </Link>
              </div>
              <dl className="hidden grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid">
                <div>
                  <dt className="text-sm text-ink-3">India families verified</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">
                    {summary.indiaVerified} of {summary.indiaInventoried}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Approved claims</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">{summary.approvedClaims}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Audited sources</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">{summary.sources}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Photographs and clips</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">
                    {stillCount} and {clipCount}
                  </dd>
                </div>
              </dl>
              {dataCutoff && (
                <p className="hidden text-sm text-ink-3 sm:block">
                  Counted from the published dataset; research cut-off {dataCutoff}.{" "}
                  <Link href="/datasets" className="text-accent-ink underline underline-offset-4">
                    Releases and checksums
                  </Link>
                </p>
              )}
        </LaunchStory>
      ) : (
        <section aria-labelledby="hero-heading" className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden">
          <SunsetSky />
          <div className="relative mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
            <div className="max-w-xl space-y-6">
              <p className="text-sm text-ink-2">An independent public-history archive of India&apos;s surface-to-air missiles</p>
              <h1 id="hero-heading" className="text-balance font-display text-5xl font-bold leading-[0.95] tracking-tight text-ink sm:text-6xl xl:text-7xl">
                Indian air defence, drawn from the record.
              </h1>
              <p className="max-w-[52ch] text-lg leading-relaxed text-ink-2">
                {summary.indiaVerified} families of Indian surface-to-air missiles, each rebuilt here from cited figures and
                photographs. Turn the exhibits, set them side by side at true scale, and follow every number back to its
                source.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-2 rounded-full border border-accent-edge bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
                >
                  <span>Browse the {summary.indiaVerified} systems</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </Link>
                <Link
                  href="#scale-lineup-heading"
                  className="inline-flex items-center rounded-full border border-line-strong px-5 py-3 text-sm font-medium text-ink hover:border-accent-line"
                >
                  Compare them at true scale
                </Link>
              </div>
              <dl className="hidden grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid">
                <div>
                  <dt className="text-sm text-ink-3">India families verified</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">
                    {summary.indiaVerified} of {summary.indiaInventoried}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Approved claims</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">{summary.approvedClaims}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Audited sources</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">{summary.sources}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-3">Photographs and clips</dt>
                  <dd className="atlas-figures font-display text-3xl font-bold text-ink">
                    {stillCount} and {clipCount}
                  </dd>
                </div>
              </dl>
              {dataCutoff && (
                <p className="hidden text-sm text-ink-3 sm:block">
                  Counted from the published dataset; research cut-off {dataCutoff}.{" "}
                  <Link href="/datasets" className="text-accent-ink underline underline-offset-4">
                    Releases and checksums
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 2. Every measured round at true scale. */}
      <section aria-labelledby="scale-lineup-heading" className="atlas-night border-t border-line py-16">
        <div className="mx-auto max-w-[1400px] space-y-8 px-4 sm:px-6">
          <SectionHead
            id="scale-lineup-heading"
            title="Every measured round, at true scale"
            context={`${lineup.rounds.length} rounds whose length is on the record, from a shoulder-fired tube to a ten-metre two-stage missile. Rounds with no verified length are named, not guessed.`}
            action={<ActionLink href="/compare">Compare variants in detail</ActionLink>}
          />
          <ScaleLineup lineup={lineup} headingId="scale-lineup-heading" />
        </div>
      </section>

      {/* 2a. Six launches, six signatures: the photoreal simulator itself, looping silently. */}
      {showcases.length > 0 && (
        <section aria-labelledby="showcase-heading" className="border-t border-line py-16">
          <div className="mx-auto max-w-[1400px] space-y-8 px-4 sm:px-6">
            <SectionHead
              id="showcase-heading"
              title="Six launches, six signatures"
              context="The launch simulator itself, in its photographed skies: a ramjet, a cold start, a separating booster, a shoulder launch, a reduced-smoke vertical launch and a canister round, each looking and sounding like its own records."
              action={<ActionLink href="/catalogue">Open any system&apos;s simulator</ActionLink>}
            />
            <PhoneFold below="sm" title="Live launches" summary="Six real simulator launches, each a different launch signature, in the simulator's photographed skies." openLabel="Open the live launches">
              <div className="relative h-[64svh] min-h-[420px] overflow-hidden rounded-[14px] border border-line bg-[url(/landing/sky/dusk.webp)] bg-cover bg-center">
                <LaunchHero showcases={showcases} layout="panel" />
              </div>
            </PhoneFold>
          </div>
        </section>
      )}

      {/* 2b. Turn an exhibit: one researched round on a plinth, drawn from linework into metal. */}
      {heroRounds.length > 0 && (
        <section aria-labelledby="exhibit-heading" className="atlas-dusk border-t border-line py-16">
          <div className="mx-auto max-w-[1400px] space-y-8 px-4 sm:px-6">
            <SectionHead
              id="exhibit-heading"
              title="Turn an exhibit"
              context="Each round rebuilt from its cited figures and photographs, standing at true scale beside a 1.8 m figure. Drag or use the arrow keys to turn it; the drawing becomes metal as the scan passes."
            />
            <PhoneFold below="sm" title="Exhibit" summary="A researched round on a plinth beside a 1.8 m figure, with its cited length and diameter." openLabel="Open the exhibit">
              <div className="mx-auto max-w-5xl">
                <ExhibitHero rounds={heroRounds} />
              </div>
            </PhoneFold>
          </div>
        </section>
      )}

      {/* 3. Six decades on the record. */}
      <section id="chronology-rail" aria-labelledby="journey-heading" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <SectionHead
          id="journey-heading"
          title={`Six decades on the record, ${decades[0]?.decade ?? 1960}s to ${decades[decades.length - 1]?.decade ?? 2020}s`}
          action={<ActionLink href="/timeline">Open the chronology of {summary.timelineEvents} dated events</ActionLink>}
        />
        <DecadeLedger decades={decades.map((d) => ({ decade: d.decade, eventCount: d.eventCount, eventId: d.highlight.event_id, date: d.highlight.event_date, title: d.highlight.title }))} />
        <ol className="p28-ledger-list mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {decades.map((d) => (
            <li key={d.decade} className="flex flex-col justify-between border-t-2 border-accent-edge pt-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-bold text-ink">{d.decade}s</span>
                  <span className="atlas-figures text-sm text-ink-3">{d.eventCount} events</span>
                </div>
                <p className="mt-2 text-sm text-accent-ink">
                  <Link href={`/timeline?highlight=${d.highlight.event_id}`} className="hover:underline">
                    {d.highlight.event_date}
                  </Link>
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">{d.highlight.title}</p>
              </div>
              <Link href={`/timeline?highlight=${d.highlight.event_id}`} className="mt-3 inline-block text-sm text-ink-2 hover:text-accent-ink hover:underline">
                Read the event record
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. The archive's own credited photographs. */}
      {trailPhotos.length > 0 && (
        <section aria-labelledby="archive-trail-heading" className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
          <div className="mb-5">
            <SectionHead id="archive-trail-heading" title="Photographs on the record" action={<ActionLink href="/media">All {stillCount} rights-reviewed photographs</ActionLink>} />
          </div>
          <ArchivePhotoTrail photos={trailPhotos} />
        </section>
      )}

      {/* 5. Families across the eras. */}
      {exhibits.length > 0 && (
        <section aria-labelledby="exhibits-heading" className="atlas-night border-t border-line py-16">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
            <SectionHead
              id="exhibits-heading"
              title="Families across the eras"
              action={<ActionLink href="/catalogue">All {summary.indiaVerified} India dossiers and {summary.comparators} comparators</ActionLink>}
            />
            <PhoneFirstSet className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12" total={exhibits.length} firstSet={2} noun="exhibits">
              {exhibits.map(({ system, still, firstYear }, idx) => {
                const src = still.thumbnail_url ? sanitizeExternalUrl(still.thumbnail_url) : null;
                const lead = idx === 0;
                return (
                  <article
                    key={system.system_id}
                    {...phoneExtra(idx, 2)}
                    className={`flex flex-col justify-between border-b border-line pb-6 ${lead ? "lg:col-span-6 lg:border-b-0 lg:border-r lg:pr-8" : "lg:col-span-6"}`}
                  >
                    <div className={`grid grid-cols-1 gap-5 ${lead ? "" : "sm:grid-cols-12 sm:items-center"}`}>
                      <Link
                        href={`/systems/${system.slug}`}
                        className={`group block overflow-hidden rounded-[10px] border border-line bg-surface ${lead ? "aspect-[16/10]" : "aspect-[4/3] sm:col-span-5"}`}
                      >
                        {src && (
                          <ArchiveImage
                            src={src}
                            alt={still.title}
                            width={still.image_width}
                            height={still.image_height}
                            sizes={lead ? "(max-width: 1024px) 100vw, 48vw" : "(max-width: 640px) 100vw, 22vw"}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                          />
                        )}
                      </Link>
                      <div className={lead ? "space-y-2.5" : "space-y-2 sm:col-span-7"}>
                        <p className="text-sm text-accent-ink">
                          From {firstYear}. {formatTaxonomyLabel(system.taxonomy_category)}
                        </p>
                        <h3 className={`font-display font-bold text-ink ${lead ? "text-3xl" : "text-2xl"}`}>
                          <Link href={`/systems/${system.slug}`} className="hover:text-accent-ink">
                            {system.name}
                          </Link>
                        </h3>
                        <p className="text-sm leading-relaxed text-ink-2">{system.summary}</p>
                        <p className="text-sm text-ink-3">
                          Photograph: {still.attribution}, {still.licence_label}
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

      {/* 6. India's development story. */}
      <section id="development-story" aria-labelledby="development-heading" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <SectionHead
          id="development-heading"
          title="How India came by each system"
          context="Every verified system sits in its documented pathway. Turnkey imports, depot adaptations, joint development and indigenous design are never blended into one label."
          action={
            <div className="flex flex-wrap gap-5">
              <ActionLink href="/lineage">Lineage graph</ActionLink>
              <ActionLink href="/industry">Defence industry</ActionLink>
            </div>
          }
        />
        <PhoneFirstSet className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4" total={pathways.length} firstSet={2} noun="pathways">
          {pathways.map((track, idx) => (
            <div key={track.key} {...phoneExtra(idx, 2)} className="flex flex-col justify-between rounded-[12px] border border-line bg-surface/60 p-5">
              <div>
                <p className="atlas-figures text-sm text-ink-3">
                  {track.systems.length} systems, {track.claimCount} claims, {track.sourceCount} sources
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-ink">{track.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{track.subtitle}</p>
                <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
                  {track.systems.map((sys) => (
                    <li key={sys.system_id}>
                      <Link href={`/systems/${sys.slug}`} className="font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline">
                        {sys.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </PhoneFirstSet>
      </section>

      {/* 7. Documentary film room on the night stage. */}
      {filmClips.length > 0 && (
        <section id="film-room" data-theme="stage" aria-labelledby="film-room-heading" className="bg-canvas py-16 text-ink">
          <div className="mx-auto max-w-[1400px] space-y-8 px-4 sm:px-6">
            <SectionHead
              id="film-room-heading"
              title="Launch tests and flight trials on film"
              context="Official government clips and openly licensed films load only when you play them, and only one player runs anywhere in the atlas at a time."
              action={<ActionLink href="/media">All {summary.mediaAssets} media records</ActionLink>}
            />
            <p className="flex items-center gap-2 text-sm text-ink-3">
              <FilmSlate size={16} weight="bold" aria-hidden="true" />
              <span>Nothing plays until you press play.</span>
            </p>
            <PhoneFold below="sm" title="Film room" summary="Official clips and openly licensed launch films that load only when you play them." openLabel="Open the film room">
              <HomeFilmRoomClient clips={filmClips} />
            </PhoneFold>
          </div>
        </section>
      )}

      {/* 8. Research workspaces and the verification contract. */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">Research workspaces</h2>
            <p className="max-w-[64ch] text-base leading-relaxed text-ink-2">
              Tools built over the verified archive for comparison, history, terminology and open downloads.
            </p>
            <PhoneFirstSet as="ul" className="divide-y divide-line border-y border-line" total={RESEARCH_TOOLS.length} firstSet={5} noun="workspaces">
              {RESEARCH_TOOLS.map((tool, idx) => (
                <li key={tool.href} {...phoneExtra(idx, 5)}>
                  <Link href={tool.href} className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5">
                    <span className="font-display text-lg font-semibold text-ink group-hover:text-accent-ink">{tool.title}</span>
                    <span className="text-sm text-ink-2">{tool.note}</span>
                  </Link>
                </li>
              ))}
            </PhoneFirstSet>
          </div>

          <aside className="space-y-5 rounded-[14px] border border-line bg-surface p-6 lg:col-span-5">
            <div className="flex items-center gap-2 text-sm text-accent-ink">
              <Scales size={16} weight="bold" aria-hidden="true" />
              <span>The verification contract</span>
            </div>
            <h2 className="font-display text-3xl font-bold text-ink">What &ldquo;verified&rdquo; means here</h2>
            <ul className="space-y-3 text-sm leading-relaxed text-ink-2">
              <li className="flex gap-2.5">
                <BookOpenText size={18} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
                <span>
                  <strong className="text-ink">Primary records before secondary claims.</strong> A six-tier source hierarchy keeps
                  ministry, DRDO and audit documents apart from news estimates, and keeps conflicts side by side.
                </span>
              </li>
              <li>
                <strong className="text-ink">Unknown never becomes zero.</strong> Undisclosed dimensions stay labelled{" "}
                <em>Not publicly verified</em> rather than borrowed from another variant.
              </li>
              <li>
                <strong className="text-ink">Educational and non-operational.</strong> No battery locations, engagement envelopes,
                seeker or guidance laws, or tactical advice.
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <Link href="/methodology" className="rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-accent-line">
                Read the methodology
              </Link>
              <Link href="/contribute" className="rounded-full border border-accent-edge px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent hover:text-on-accent">
                Report an error
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
