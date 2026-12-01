import React from "react";

/**
 * Slice F10: one header for the research pages. A plain title and a short lede, an optional line
 * of related links, and actions such as downloads on the right. No eyebrow label: the breadcrumb
 * above already says where the page sits.
 */
export function ResearchPageHeader({
  title,
  lede,
  related,
  actions,
}: {
  title: string;
  lede: React.ReactNode;
  related?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-8">
      <div className="max-w-[65ch] space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="text-base leading-relaxed text-ink-2">{lede}</p>
        {related && <p className="text-sm leading-relaxed text-ink-3">{related}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** A download link styled for the header's action slot. */
export function HeaderDownload({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      download
      className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-2 text-sm text-ink hover:border-accent-line"
    >
      {children}
    </a>
  );
}
