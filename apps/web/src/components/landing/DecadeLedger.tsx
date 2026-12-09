"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { ledgerHash, ledgerIndexFromHash } from "@/domain/landing-effects";

export interface LedgerDecade {
  decade: number;
  eventCount: number;
  eventId: string;
  date: string;
  title: string;
}

/**
 * P2-8: the decades as a ledger with page turns (desktop, motion allowed; the page's plain list
 * is shown instead on phones and under reduced motion, by CSS, so nothing shifts).
 * Arrow keys and the buttons turn pages; each turn is a history entry in the URL, so the
 * browser's back and forward buttons leaf back through it (see ledgerHash).
 */
export function DecadeLedger({ decades }: { decades: LedgerDecade[] }) {
  const years = decades.map((d) => d.decade);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<"next" | "prev" | null>(null);

  useEffect(() => {
    const sync = () => setIndex(ledgerIndexFromHash(window.location.hash, years));
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
    // years is derived from props and stable for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= decades.length || to === index) return;
      setDir(to > index ? "next" : "prev");
      setIndex(to);
      window.history.pushState(null, "", ledgerHash(decades[to]!.decade));
    },
    [decades, index]
  );

  const d = decades[index];
  if (!d) return null;
  return (
    <div
      className="p28-ledger mt-8"
      role="group"
      aria-roledescription="ledger"
      aria-label="Decades ledger"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(index + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(index - 1);
        }
      }}
    >
      <div className="grid h-[300px] grid-cols-2 overflow-hidden rounded-[6px] border border-line bg-surface [perspective:1600px]">
        <div className="flex flex-col justify-between border-r border-line bg-surface-3/60 p-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-3">Ledger · page {index + 1} of {decades.length}</p>
            <p className="mt-3 font-display text-6xl font-bold tracking-tight text-ink">{d.decade}s</p>
          </div>
          <p className="font-mono text-sm text-ink-2">{d.eventCount} dated events in the archive</p>
        </div>
        <div key={d.decade} className={`flex origin-left flex-col justify-between p-8 ${dir === "next" ? "p28-turn-next" : dir === "prev" ? "p28-turn-prev" : ""}`}>
          <div>
            <p className="font-mono text-xs text-accent-ink">{d.date}</p>
            <p className="mt-2 max-w-[44ch] text-lg font-semibold leading-snug text-ink">{d.title}</p>
          </div>
          <Link href={`/timeline?highlight=${d.eventId}`} className="font-mono text-xs text-accent-ink underline-offset-4 hover:underline">
            Read event record →
          </Link>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="inline-flex items-center gap-1.5 rounded-[4px] border border-line px-3 py-1.5 text-sm text-ink-2 hover:border-accent-line disabled:opacity-40">
          <ArrowLeft size={14} aria-hidden="true" />
          {index > 0 ? `${decades[index - 1]!.decade}s` : "Start"}
        </button>
        <ol className="flex gap-1.5" aria-label="Ledger pages">
          {decades.map((x, i) => (
            <li key={x.decade}>
              <button type="button" onClick={() => go(i)} aria-label={`${x.decade}s`} aria-current={i === index ? "page" : undefined} className={`h-2.5 w-6 rounded-full ${i === index ? "bg-accent" : "bg-line-strong hover:bg-ink-3"}`} />
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => go(index + 1)} disabled={index === decades.length - 1} className="inline-flex items-center gap-1.5 rounded-[4px] border border-line px-3 py-1.5 text-sm text-ink-2 hover:border-accent-line disabled:opacity-40">
          {index < decades.length - 1 ? `${decades[index + 1]!.decade}s` : "End"}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {d.decade}s, page {index + 1} of {decades.length}
      </p>
    </div>
  );
}
