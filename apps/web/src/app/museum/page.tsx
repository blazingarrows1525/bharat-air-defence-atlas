import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListBullets } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { loadMissileCatalogue } from "@/infrastructure/seed/missile-catalogue";
import { MuseumShell, type MuseumResolvedBundle } from "@/components/MuseumShell";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.museum);

export default async function MuseumPage({
  searchParams,
}: {
  searchParams: Promise<{ trail?: string; kiosk?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const repo = getSharedAtlasRepository();

  const trails = service.listMuseumTrails({});
  const systems = service.listSystemsCatalog({ page: 1, pageSize: 50 }).systems;
  const variants = repo.listAllVariants();
  const claims = service.listAllApprovedClaims();
  const events = service.listTimeline({}).events;
  const media = service.listMedia({}).media;
  const conflicts = service.listConflicts({}).conflicts;
  const glossary = service.listGlossary({});

  const variantsBySystemId: MuseumResolvedBundle["variantsBySystemId"] = {};
  for (const v of variants) {
    const arr = variantsBySystemId[v.system_id] ?? [];
    arr.push(v);
    variantsBySystemId[v.system_id] = arr;
  }

  const threeDAssetsBySystemId: MuseumResolvedBundle["threeDAssetsBySystemId"] = {};
  for (const s of systems) {
    threeDAssetsBySystemId[s.system_id] = repo.listThreeDAssets(s.system_id);
  }
  const missilesBySystemId = Object.fromEntries(loadMissileCatalogue(repo.getRepoRoot()).entries());

  const bundle: MuseumResolvedBundle = {
    trails,
    systemsById: Object.fromEntries(systems.map((s) => [s.system_id, s])),
    variantsBySystemId,
    missilesBySystemId,
    claimsById: Object.fromEntries(claims.map((c) => [c.claim_id, c])),
    eventsById: Object.fromEntries(events.map((e) => [e.event_id, e])),
    mediaById: Object.fromEntries(media.map((m) => [m.media_id, m])),
    conflictsById: Object.fromEntries(conflicts.map((c) => [c.conflict_id, c])),
    glossaryById: Object.fromEntries(glossary.map((g) => [g.term_id, g])),
    threeDAssetsBySystemId,
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Explore · Guided digital exhibition
          </p>
          <Link
            href="/museum/trails"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
          >
            <ListBullets size={14} weight="bold" aria-hidden="true" />
            <span>View Trails Directory</span>
          </Link>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Interactive Museum &amp; Classroom Mode
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Explore curated narratives constructed exclusively from approved system dossiers, verified
          events, documentary clips, and reviewed EN/HI glossary terms—with keyboard navigation,
          zero autoplay, and offline/no-WebGL parity.
        </p>
      </header>

      <MuseumShell
        bundle={bundle}
        initialTrailSlug={sp.trail}
        initialKiosk={sp.kiosk === "1" || sp.kiosk === "true"}
      />
    </div>
  );
}
