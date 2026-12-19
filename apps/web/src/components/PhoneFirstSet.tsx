"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { mediaPlayback } from "@/application/media-playback";

type ContainerTag = "div" | "ul" | "ol";

/**
 * Progressive disclosure for long lists on phones (NP-13). Below the `lg` breakpoint, items the
 * caller marks with `data-phone-extra` are hidden until the reader asks for them; at `lg` and up
 * nothing is hidden and no button is shown. Nothing is truncated: every item stays in the page,
 * a "Show all" button reveals it, and a link to a hidden item (#id) opens the set first.
 *
 * The caller marks extras itself (`phoneExtra()` from phone-first-set.ts on each child) so the
 * markup is the same on the server and the client: no viewport check, no hydration mismatch.
 */
export function PhoneFirstSet({
  as: Tag = "div",
  className,
  total,
  firstSet,
  noun,
  forceOpen = false,
  ariaLabel,
  children,
}: {
  as?: ContainerTag;
  className?: string;
  total: number;
  firstSet: number;
  /** Plural noun for the button, e.g. "events" -> "Show all 14 events". */
  noun: string;
  /** Open regardless of the reader's choice, e.g. when a highlighted item is inside. */
  forceOpen?: boolean;
  /** Accessible name for the list container (e.g. a <ul>'s aria-label). */
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const collapsible = total > firstSet && !forceOpen;
  const collapsed = collapsible && !open;

  // A link to an item that is hidden on phones opens the set, then lands on the item.
  const openForHash = useCallback(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const container = document.getElementById(id);
    if (!hash || !container) return;
    const target = document.getElementById(hash);
    if (target && container.contains(target) && target.closest("[data-phone-extra]")) {
      setOpen(true);
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
  }, [id]);

  useEffect(() => {
    // The first check runs after paint, once the list is in the document.
    const frame = requestAnimationFrame(openForHash);
    window.addEventListener("hashchange", openForHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openForHash);
    };
  }, [openForHash]);

  const toggle = () => {
    // Collapsing hides the extras on phones: a clip playing in one of them must not keep playing unseen.
    if (open && window.matchMedia("(width < 64rem)").matches) {
      const container = document.getElementById(id);
      if (container?.querySelector('[data-phone-extra] [data-playback-state="active"]')) mediaPlayback.releaseAll();
    }
    setOpen((prev) => !prev);
    // Closing removes content above the button; keep the button where the reader can see it.
    if (open) requestAnimationFrame(() => buttonRef.current?.scrollIntoView({ block: "nearest" }));
  };

  // One wrapper, so a hidden button never becomes a "last child" that shifts parent spacing.
  return (
    <div>
      {React.createElement(
        Tag,
        {
          id,
          className,
          "aria-label": ariaLabel,
          "data-phone-collapsed": collapsed ? "true" : undefined,
        },
        children
      )}
      {collapsible && (
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={!collapsed}
          aria-controls={id}
          onClick={toggle}
          className="mt-3 w-full rounded-[4px] border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-accent-ink hover:border-accent-line lg:hidden"
        >
          {collapsed ? `Show all ${total} ${noun}` : `Show only the first ${firstSet}`}
        </button>
      )}
    </div>
  );
}
