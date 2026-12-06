import React from "react";
import Link from "next/link";
import { ArrowLeft, MagnifyingGlass, ShieldWarning } from "@phosphor-icons/react/dist/ssr";

export default function AtlasNotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="space-y-5 rounded-[4px] border border-line bg-surface p-8">
        <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          <ShieldWarning size={18} weight="bold" aria-hidden="true" />
          <span>Archival Record Not Found · HTTP 404</span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          This record is not present in the verified archive.
        </h1>

        <p className="text-base leading-relaxed text-ink-2">
          Only verified systems, sources, organisations, countries, conflicts, datasets, and
          reviewed glossary terms resolve to public archive pages. Unverified items stay excluded
          without substitution.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            <ArrowLeft size={15} weight="bold" aria-hidden="true" />
            <span>Browse Verified Catalogue</span>
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-ink hover:border-accent-line"
          >
            <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
            <span>Search the Atlas</span>
          </Link>
          <Link
            href="/methodology"
            className="inline-flex items-center rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-ink hover:border-accent-line"
          >
            <span>Verification Methodology</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
