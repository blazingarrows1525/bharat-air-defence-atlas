import React from "react";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { GlossaryClient } from "@/components/GlossaryClient";

export const dynamic = "force-dynamic";

export default function GlossaryPage() {
  const service = getAtlasService();
  const terms = service.listGlossary({});
  const systems = service.listSystemsCatalog({ page: 1, pageSize: 50 }).systems;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.9 · Multilingual Canonical Terminology Lexicon
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/glossary?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Glossary (JSON)</span>
            </a>
            <a
              href="/api/v1/exports/glossary?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>CSV</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Multilingual Air-Defence Glossary (EN / HI Pilot)
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Source-grounded terminology connecting official English designations, human-reviewed
          Hindi translations, Devanagari script, and Latin transliterations across{" "}
          <Link href="/catalogue" className="text-[#F3AE5C] hover:underline">
            Verified SAM Dossiers
          </Link>{" "}
          and{" "}
          <Link href="/museum" className="text-[#F3AE5C] hover:underline">
            Museum Trails
          </Link>
          .
        </p>
      </header>

      <GlossaryClient terms={terms} systems={systems} />
    </div>
  );
}
