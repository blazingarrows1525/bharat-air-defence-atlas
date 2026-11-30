"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown, List, MagnifyingGlass, PauseCircle, PlayCircle, X } from "@phosphor-icons/react";
import { BrandLockup } from "./BrandMark";
import { useMotionPreference } from "./MotionProvider";
import { NAV_GROUPS, isActiveHref } from "./site-navigation";

/**
 * Grouped site header (Frontend Slice F2). Midnight "stage" theme, four disclosure menus on
 * desktop (button + aria-expanded, Escape closes and returns focus, outside click closes),
 * and a complete grouped mobile drawer covering every route in NAV_GROUPS.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { reducedMotion, toggleReducedMotion } = useMotionPreference();
  const navRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  const closeMenus = useCallback((returnFocusTo?: string | "mobile") => {
    setOpenGroup(null);
    setMobileOpen(false);
    if (returnFocusTo === "mobile") mobileToggleRef.current?.focus();
    else if (returnFocusTo) triggerRefs.current[returnFocusTo]?.focus();
  }, []);

  // Close menus on route change
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenGroup(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!openGroup && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenus(mobileOpen ? "mobile" : openGroup ?? undefined);
    };
    const onPointer = (e: PointerEvent) => {
      if (openGroup && navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openGroup, mobileOpen, closeMenus]);

  return (
    <header data-theme="stage" className="sticky top-0 z-40 border-b border-line bg-canvas/95 text-ink backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <BrandLockup />
        </Link>

        <nav ref={navRef} aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_GROUPS.map((group) => {
            const expanded = openGroup === group.id;
            const groupActive = group.items.some((i) => isActiveHref(pathname, i.href));
            return (
              <div key={group.id} className="relative">
                <button
                  ref={(el) => {
                    triggerRefs.current[group.id] = el;
                  }}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`nav-menu-${group.id}`}
                  onClick={() => setOpenGroup(expanded ? null : group.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-sm font-medium transition ${
                    groupActive ? "text-accent-ink" : "text-ink-2 hover:text-ink"
                  } ${expanded ? "bg-surface" : "hover:bg-surface"}`}
                >
                  <span>{group.label}</span>
                  <CaretDown
                    size={13}
                    weight="bold"
                    aria-hidden="true"
                    className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
                {expanded && (
                  <div
                    id={`nav-menu-${group.id}`}
                    className="absolute left-0 top-full mt-2 w-[22rem] rounded-[6px] border border-line bg-surface-2 p-2 shadow-2xl shadow-black/40"
                  >
                    <ul className="space-y-0.5">
                      {group.items.map((item) => {
                        const active = isActiveHref(pathname, item.href);
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              aria-current={active ? "page" : undefined}
                              onClick={() => setOpenGroup(null)}
                              className={`block rounded-[4px] px-3 py-2.5 transition hover:bg-surface ${
                                active ? "bg-surface" : ""
                              }`}
                            >
                              <span className={`block text-sm font-semibold ${active ? "text-accent-ink" : "text-ink"}`}>
                                {item.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-ink-3">
                                {item.description}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/catalogue"
            className="hidden items-center gap-2 rounded-[4px] border border-line-strong px-3 py-1.5 text-sm text-ink-2 transition hover:border-accent-line hover:text-ink md:inline-flex"
          >
            <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
            <span>Search catalogue</span>
          </Link>
          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-ink-2 transition hover:border-line-strong hover:text-ink xl:inline-flex"
          >
            {reducedMotion ? (
              <>
                <PauseCircle size={15} weight="bold" aria-hidden="true" />
                <span>Static Mode</span>
              </>
            ) : (
              <>
                <PlayCircle size={15} weight="bold" aria-hidden="true" />
                <span>Interactive 3D</span>
              </>
            )}
          </button>

          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close menu" : "Open navigation menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-line bg-surface text-ink lg:hidden"
          >
            {mobileOpen ? <X size={18} weight="bold" aria-hidden="true" /> : <List size={18} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-canvas px-4 pb-6 pt-4 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="space-y-6">
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className="block rounded-[4px] px-3 py-2 text-sm font-semibold text-ink hover:bg-surface"
            >
              Home
            </Link>
            {NAV_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="px-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">{group.label}</p>
                <ul className="mt-1.5 grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                  {group.items.map((item) => {
                    const active = isActiveHref(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`block rounded-[4px] px-3 py-2.5 text-sm ${
                            active ? "bg-surface font-semibold text-accent-ink" : "text-ink-2 hover:bg-surface hover:text-ink"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={reducedMotion}
              className="inline-flex items-center gap-2 rounded-[4px] border border-line bg-surface px-3 py-2 font-mono text-xs text-ink"
            >
              {reducedMotion ? "Switch to Interactive Mode" : "Switch to Static 2D Mode"}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
