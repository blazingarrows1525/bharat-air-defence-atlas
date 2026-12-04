import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { GlossaryClient } from "@/components/GlossaryClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.glossary);

export default function GlossaryPage() {
  const service = getAtlasService();
  const terms = service.listGlossary({});
  const systems = service.listSystemsCatalog({ page: 1, pageSize: 50 }).systems;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Evidence &amp; Data · English and Hindi lexicon
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/glossary?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Glossary (JSON)</span>
            </a>
            <a
              href="/api/v1/exports/glossary?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>CSV</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Multilingual Air-Defence Glossary (EN / HI Pilot)
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Source-grounded terminology connecting official English designations, human-reviewed
          Hindi translations, Devanagari script, and Latin transliterations across{" "}
          <Link href="/catalogue" className="text-accent-ink hover:underline">
            Verified SAM Dossiers
          </Link>{" "}
          and{" "}
          <Link href="/museum" className="text-accent-ink hover:underline">
            Museum Trails
          </Link>
          .
        </p>
      </header>

      <GlossaryClient terms={terms} systems={systems} />
    </div>
  );
}
