"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "./site-navigation";

export interface Crumb {
  label: string;
  href?: string;
}

/** Accessible breadcrumb trail. The last crumb is the current page (aria-current, not a link). */
export function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`font-mono text-xs text-ink-3 ${className}`}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {item.href && !last ? (
                <Link href={item.href} className="text-accent-ink underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "text-ink-2" : undefined}>
                  {item.label}
                </span>
              )}
              {!last && <span aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Parent mapping for detail routes whose list page lives under a differently named nav item. */
const PARENT_ALIASES: Record<string, string> = {
  "/systems": "/catalogue",
  "/organisations": "/industry",
};

/** Detail routes that render their own breadcrumb with the record's human-readable name. */
const SELF_CRUMBED = [/^\/systems\/[^/]+$/, /^\/sources\/[^/]+$/];

export function crumbsForPath(pathname: string): Crumb[] | null {
  if (pathname === "/" || SELF_CRUMBED.some((re) => re.test(pathname))) return null;
  const segments = pathname.split("/").filter(Boolean);
  const items = NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));

  // Longest nav href that prefixes the path (after alias mapping of the first segment).
  const firstSeg = `/${segments[0] ?? ""}`;
  const aliased = PARENT_ALIASES[firstSeg] ? pathname.replace(firstSeg, PARENT_ALIASES[firstSeg]) : pathname;
  const match = items
    .filter((i) => aliased === i.href || aliased.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!match) return null;

  const crumbs: Crumb[] = [{ label: "Home", href: "/" }, { label: match.group }];
  if (aliased === match.href) {
    crumbs.push({ label: match.label });
    return crumbs;
  }
  crumbs.push({ label: match.label, href: match.href });
  const rest = aliased.slice(match.href.length).split("/").filter(Boolean);
  rest.forEach((seg, i) => {
    const label = decodeURIComponent(seg).replace(/[-_]/g, " ");
    crumbs.push(i === rest.length - 1 ? { label } : { label, href: `${match.href}/${rest.slice(0, i + 1).join("/")}` });
  });
  return crumbs;
}

/** Layout-level breadcrumb derived from the single navigation config. */
export function RouteBreadcrumbs() {
  const pathname = usePathname();
  const crumbs = crumbsForPath(pathname);
  if (!crumbs) return null;
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6">
      <Breadcrumbs items={crumbs} />
    </div>
  );
}
