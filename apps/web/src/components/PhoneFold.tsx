"use client";

import React, { useCallback, useEffect, useId, useState } from "react";
import { mediaPlayback } from "@/application/media-playback";

/** Event other parts of the page dispatch to open the fold that holds an element (detail: element id). */
export const PHONE_FOLD_OPEN_EVENT = "atlas:phone-fold-open";

/** Opens any phone fold holding `targetId`, then scrolls to it once it is laid out. */
export function revealInPhoneFold(targetId: string, scroll: ScrollIntoViewOptions = { block: "start" }) {
  window.dispatchEvent(new CustomEvent(PHONE_FOLD_OPEN_EVENT, { detail: targetId }));
  requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView(scroll));
}

/**
 * Slice S9: a whole dossier section folded behind one control on phones. Below the `lg`
 * breakpoint the section's body is hidden and a short card names it and offers "Open …";
 * at `lg` and up the card is hidden and the section shows as before. The markup is the same on
 * server and client (CSS decides, no viewport check), so nothing is removed from the page:
 * a link to anything inside (#id) or revealInPhoneFold() opens the fold first.
 */
export function PhoneFold({
  title,
  summary,
  openLabel,
  below = "lg",
  children,
}: {
  /** Section name shown on the folded card. */
  title: string;
  /** One or two sentences saying what is inside. */
  summary: string;
  /** Button text, e.g. "Open the launch simulator". */
  openLabel: string;
  /** P3: fold below the lg breakpoint (default) or only on true phones (below sm, 640 px). */
  below?: "lg" | "sm";
  children: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);

  const openIfInside = useCallback(
    (targetId: string) => {
      const body = document.getElementById(id);
      const target = targetId ? document.getElementById(targetId) : null;
      if (body && target && body.contains(target)) setOpen(true);
    },
    [id],
  );

  useEffect(() => {
    const onHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      openIfInside(hash);
      requestAnimationFrame(() => {
        const body = document.getElementById(id);
        const target = document.getElementById(hash);
        if (body && target && body.contains(target)) target.scrollIntoView({ block: "start" });
      });
    };
    const onEvent = (e: Event) => openIfInside(String((e as CustomEvent).detail ?? ""));
    const frame = requestAnimationFrame(onHash);
    window.addEventListener("hashchange", onHash);
    window.addEventListener(PHONE_FOLD_OPEN_EVENT, onEvent);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener(PHONE_FOLD_OPEN_EVENT, onEvent);
    };
  }, [id, openIfInside]);

  const close = () => {
    // Folding hides the section on phones: a clip or launch sound inside must not keep playing unseen.
    const body = document.getElementById(id);
    if (body?.querySelector('[data-playback-state="active"]')) mediaPlayback.releaseAll();
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(`${id}-card`)?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <div data-phone-fold-state={open ? "open" : "folded"} data-fold-below={below === "sm" ? "sm" : undefined}>
      {!open && (
        <div
          id={`${id}-card`}
          className={`space-y-3 rounded-[4px] border border-line bg-surface p-4 ${below === "sm" ? "sm:hidden" : "lg:hidden"}`}
        >
          <p className="font-display text-lg font-bold text-ink">{title}</p>
          <p className="text-sm leading-relaxed text-ink-2">{summary}</p>
          <button
            type="button"
            aria-expanded={false}
            aria-controls={id}
            onClick={() => setOpen(true)}
            className="w-full rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-accent-ink hover:border-accent-line"
          >
            {openLabel}
          </button>
        </div>
      )}
      <div id={id} data-phone-fold-body="">
        {children}
      </div>
      {open && (
        <button
          id={`${id}-card`}
          type="button"
          aria-expanded={true}
          aria-controls={id}
          onClick={close}
          className={`mt-3 w-full rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-accent-ink hover:border-accent-line ${below === "sm" ? "sm:hidden" : "lg:hidden"}`}
        >
          Fold {title.toLowerCase()} away
        </button>
      )}
    </div>
  );
}
