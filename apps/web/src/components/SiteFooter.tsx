import React from "react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#263244] bg-[#0B1016] py-10 text-xs text-[#8FA1B3]">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl space-y-2">
          <p className="font-display text-sm font-semibold text-[#F1F5F9]">
            Bharat Air Defence Atlas
          </p>
          <p className="leading-relaxed text-[#B0BEC5]">
            Independent public-history and source-audited reference project. Not affiliated with,
            endorsed by, or speaking on behalf of the Ministry of Defence, DRDO, the Indian Armed
            Forces, BDL, or BEL.
          </p>
          <p className="font-mono text-[11px] text-[#8FA1B3]">
            Baseline verified cut-off: 29 November 2026 · Compilation CC BY 4.0 · Public non-operational scope only
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <div className="space-y-1.5">
            <p className="font-mono uppercase tracking-wider text-[#F1F5F9]">Research</p>
            <ul className="space-y-1">
              <li><Link href="/catalogue" className="hover:text-[#F3AE5C]">Verified Catalogue (22 India + 3 Comparators)</Link></li>
              <li><Link href="/technology" className="hover:text-[#F3AE5C]">Guidance, Sensors &amp; C2 Guide</Link></li>
              <li><Link href="/operational-history" className="hover:text-[#F3AE5C]">Operational History Story</Link></li>
              <li><Link href="/media" className="hover:text-[#F3AE5C]">Documentary Media Archive</Link></li>
              <li><Link href="/compare" className="hover:text-[#F3AE5C]">Side-by-Side Compare</Link></li>
              <li><Link href="/museum" className="hover:text-[#F3AE5C]">Museum &amp; Classroom Exercises</Link></li>
              <li><Link href="/contribute" className="hover:text-[#F3AE5C]">Oral History &amp; Archive Contribute</Link></li>
              <li><Link href="/museum/trails" className="hover:text-[#F3AE5C]">Curated Museum Trails</Link></li>
              <li><Link href="/glossary" className="hover:text-[#F3AE5C]">Multilingual Glossary (EN/HI)</Link></li>
              <li><Link href="/research-lab" className="hover:text-[#F3AE5C]">ML Research Lab &amp; Model Card</Link></li>
              <li><Link href="/countries" className="hover:text-[#F3AE5C]">Global Countries &amp; Map</Link></li>
              <li><Link href="/research-gaps" className="hover:text-[#F3AE5C]">Research Gap Heatmap</Link></li>
              <li><Link href="/lineage" className="hover:text-[#F3AE5C]">Lineage &amp; Families</Link></li>
              <li><Link href="/industry" className="hover:text-[#F3AE5C]">Defence Industry Graph</Link></li>
              <li><Link href="/procurement" className="hover:text-[#F3AE5C]">Procurement Swimlanes</Link></li>
              <li><Link href="/conflicts" className="hover:text-[#F3AE5C]">Source Conflicts Explorer</Link></li>
              <li><Link href="/evidence/coverage" className="hover:text-[#F3AE5C]">Evidence Coverage Rubric</Link></li>
              <li><Link href="/timeline" className="hover:text-[#F3AE5C]">Chronology</Link></li>
              <li><Link href="/sources" className="hover:text-[#F3AE5C]">Source Library</Link></li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <p className="font-mono uppercase tracking-wider text-[#F1F5F9]">Standards &amp; Exports</p>
            <ul className="space-y-1">
              <li><Link href="/datasets" className="hover:text-[#F3AE5C]">Public Dataset Releases</Link></li>
              <li><Link href="/methodology" className="hover:text-[#F3AE5C]">Methodology &amp; Ethics</Link></li>
              <li><Link href="/assistant" className="hover:text-[#F3AE5C]">Grounded Assistant</Link></li>
              <li><Link href="/editorial" className="hover:text-[#F3AE5C]">Editorial Governance (RBAC)</Link></li>
              <li><a href="/api/v1/exports/glossary?format=json" download className="hover:text-[#F3AE5C]">Glossary Open Data (JSON)</a></li>
              <li><a href="/api/v1/exports/claims?format=jsonl" download className="hover:text-[#F3AE5C]">Claims Open Data (JSONL)</a></li>
              <li><a href="/api/v1/exports/countries?format=csv" download className="hover:text-[#F3AE5C]">Country Profiles (CSV)</a></li>
              <li><a href="/api/v1/exports/research_gaps?format=csv" download className="hover:text-[#F3AE5C]">Research Gaps (CSV)</a></li>
              <li><a href="/api/v1/exports/conflicts?format=csv" download className="hover:text-[#F3AE5C]">Source Conflicts (CSV)</a></li>
              <li><a href="/api/v1/exports/coverage?format=json" download className="hover:text-[#F3AE5C]">Evidence Coverage (JSON)</a></li>
              <li><a href="/api/v1/exports/lineage?format=json" download className="hover:text-[#F3AE5C]">Lineage Edges (JSON)</a></li>
              <li><a href="/api/v1/exports/sources?format=csv" download className="hover:text-[#F3AE5C]">Sources (CSV)</a></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
