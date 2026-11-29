import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { TechnologyExplainerClient } from "@/components/TechnologyExplainerClient";

export const dynamic = "force-dynamic";

export default function TechnologyPage() {
  const atlas = getAtlasService();
  const catalog = atlas.listSystemsCatalog({ page: 1, pageSize: 50, scope: "all" });
  const glossary = atlas.listGlossary({});
  const c2Terms = glossary.filter((g) =>
    ["gls_iaccs", "gls_akashteer", "gls_iadws"].includes(g.term_id)
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 2.2, 3.1 &amp; 12.4 · Conceptual Air-Defence Technology Guide
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/compare"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
            >
              Side-by-Side Compare
            </Link>
            <Link
              href="/glossary"
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              Full Glossary (EN/HI)
            </Link>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          How SAM Guidance, Sensors, Launchers &amp; C2 Networks Differ
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Structured conceptual primer explaining surface-to-air missile guidance modes, launch
          architectures, C2 network separation (Akashteer, IACCS, IADWS), and strict out-of-scope
          exclusions without providing tactical or operational simulation data.
        </p>
      </header>

      <TechnologyExplainerClient systems={catalog.systems} c2Terms={c2Terms} />
    </div>
  );
}
