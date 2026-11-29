"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, PauseCircle, PlayCircle, ShieldCheck, X } from "@phosphor-icons/react";
import { useMotionPreference } from "./MotionProvider";

const NAV_LINKS = [
  { href: "/catalogue", label: "Catalogue" },
  { href: "/countries", label: "Countries" },
  { href: "/research-gaps", label: "Gaps" },
  { href: "/lineage", label: "Lineage" },
  { href: "/industry", label: "Industry" },
  { href: "/procurement", label: "Procurement" },
  { href: "/conflicts", label: "Conflicts" },
  { href: "/evidence/coverage", label: "Coverage" },
  { href: "/museum", label: "Museum" },
  { href: "/glossary", label: "Glossary" },
  { href: "/research-lab", label: "ML Lab" },
  { href: "/datasets", label: "Datasets" },
  { href: "/sources", label: "Sources" },
  { href: "/assistant", label: "Assistant" },
];

const MOBILE_EXTRA_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/technology", label: "Technology" },
  { href: "/operational-history", label: "Op History" },
  { href: "/media", label: "Media Archive" },
  { href: "/compare", label: "Compare Systems" },
  { href: "/contribute", label: "Contribute" },
  { href: "/timeline", label: "Timeline" },
  { href: "/methodology", label: "Methodology" },
  { href: "/editorial", label: "Editorial" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { reducedMotion, toggleReducedMotion } = useMotionPreference();

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#263244] bg-[#0B1016]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[#F1F5F9]"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#E08E36]/60 bg-[#172130] text-[#F3AE5C]">
            <ShieldCheck size={16} weight="bold" aria-hidden="true" />
          </span>
          <span className="font-display whitespace-nowrap">Bharat Air Defence Atlas</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-[4px] px-1.5 py-1.5 text-xs transition 2xl:px-2 2xl:text-[13px] ${
                  active
                    ? "bg-[#172130] font-medium text-[#F3AE5C]"
                    : "text-[#B0BEC5] hover:bg-[#121923] hover:text-[#F1F5F9]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-1.5 font-mono text-xs text-[#B0BEC5] transition hover:border-[#3B4C66] hover:text-[#F1F5F9] sm:inline-flex"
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
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#263244] bg-[#121923] text-[#F1F5F9] xl:hidden"
          >
            {mobileOpen ? (
              <X size={18} weight="bold" aria-hidden="true" />
            ) : (
              <List size={18} weight="bold" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-[#263244] bg-[#0B1016] px-4 py-4 xl:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {[...NAV_LINKS, ...MOBILE_EXTRA_LINKS].map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-[4px] px-3 py-2 text-sm ${
                    active
                      ? "bg-[#172130] font-medium text-[#F3AE5C]"
                      : "text-[#B0BEC5] hover:bg-[#121923]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={toggleReducedMotion}
              className="mt-2 inline-flex items-center gap-2 rounded-[4px] border border-[#263244] bg-[#121923] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
            >
              {reducedMotion ? "Switch to Interactive Mode" : "Switch to Static 2D Mode"}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
