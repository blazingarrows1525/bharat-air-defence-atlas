import React from "react";
import Link from "next/link";
import { BrandLockup } from "./BrandMark";
import { NAV_GROUPS } from "./site-navigation";

const OPEN_DATA_EXPORTS = [
  { href: "/api/v1/exports/glossary?format=json", label: "Glossary (JSON)" },
  { href: "/api/v1/exports/claims?format=jsonl", label: "Claims (JSONL)" },
  { href: "/api/v1/exports/countries?format=csv", label: "Country Profiles (CSV)" },
  { href: "/api/v1/exports/research_gaps?format=csv", label: "Research Gaps (CSV)" },
  { href: "/api/v1/exports/conflicts?format=csv", label: "Source Conflicts (CSV)" },
  { href: "/api/v1/exports/coverage?format=json", label: "Evidence Coverage (JSON)" },
  { href: "/api/v1/exports/lineage?format=json", label: "Lineage Edges (JSON)" },
  { href: "/api/v1/exports/sources?format=csv", label: "Sources (CSV)" },
];

export function SiteFooter() {
  return (
    <footer data-theme="stage" className="border-t border-line bg-canvas py-14 text-sm text-ink-2">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Link href="/" className="inline-block">
            <BrandLockup />
          </Link>
          <p className="max-w-md leading-relaxed text-ink-2">
            Independent public-history and source-audited reference project. Not affiliated with,
            endorsed by, or speaking on behalf of the Ministry of Defence, DRDO, the Indian Armed
            Forces, BDL, or BEL.
          </p>
          <p className="font-mono text-xs text-ink-3">
            Baseline verified cut-off: 29 November 2026 · Compilation CC BY 4.0 · Public non-operational scope only
          </p>
        </div>

        <nav aria-label="Footer sitemap" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink">{group.label}</p>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="hover:text-accent-ink hover:underline underline-offset-4">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink">Open Data</p>
            <ul className="space-y-2">
              {OPEN_DATA_EXPORTS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} download className="hover:text-accent-ink hover:underline underline-offset-4">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/museum/trails" className="hover:text-accent-ink hover:underline underline-offset-4">
                  Curated Museum Trails
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </footer>
  );
}
