"use client";

import React, { useEffect, useRef } from "react";
import { useMotionPreference } from "../MotionProvider";
import { followOffset } from "@/domain/landing-effects";

/**
 * P2-8: restrained follow text for the home h1 and section titles only. On a mouse, each word
 * leans at most 3 px toward the pointer when it is within 240 px; never body text or data. The
 * words stay in place for screen readers (one text run, split only into inline spans). Off on
 * touch and under reduced motion. Work happens only on pointer moves, inside one rAF.
 */
export function FollowText({ text, className }: { text: string; className?: string }) {
  const { reducedMotion } = useMotionPreference();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;
    const words = Array.from(root.querySelectorAll<HTMLSpanElement>("[data-w]"));
    let px = 0;
    let py = 0;
    let frame = 0;
    const render = () => {
      frame = 0;
      for (const w of words) {
        const r = w.getBoundingClientRect();
        const [dx, dy] = followOffset(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        w.style.transform = dx || dy ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)` : "";
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      if (!frame) frame = requestAnimationFrame(render);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
      for (const w of words) w.style.transform = "";
    };
  }, [reducedMotion]);

  const parts = text.split(/(\s+)/);
  return (
    <span ref={ref} className={className} data-follow-text="">
      {parts.map((p, i) =>
        /\s+/.test(p) ? (
          p
        ) : (
          <span key={i} data-w="" className="inline-block transition-transform duration-150 ease-out will-change-transform">
            {p}
          </span>
        )
      )}
    </span>
  );
}
