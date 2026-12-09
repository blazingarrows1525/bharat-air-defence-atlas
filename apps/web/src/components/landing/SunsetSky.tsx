"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "../MotionProvider";
import { skyMixAt, SKY_ORDER, type SkyTime } from "@/domain/landing-effects";

/**
 * P2-8: the home hero's backdrop is the launch simulator's own sky. Scrolling through the hero
 * runs dawn, day, dusk and night: the same four CC0 Poly Haven photographs the simulator lights
 * its stage with, tone-mapped once into small panoramas (public/landing/sky).
 *
 * It is decoration behind a solid reading panel, so it is hidden from assistive technology.
 * With reduced motion (system setting or the site's switch) it holds the day sky and never
 * listens to scrolling. Layers are absolutely positioned: no layout shift.
 */
const LABEL: Record<SkyTime, string> = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };

export function SunsetSky() {
  const { reducedMotion } = useMotionPreference();
  const rootRef = useRef<HTMLDivElement>(null);
  const layers = useRef<Array<HTMLImageElement | null>>([]);
  const [label, setLabel] = useState<SkyTime>("dawn");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const apply = (p: number) => {
      const mix = skyMixAt(p);
      SKY_ORDER.forEach((t, i) => {
        const el = layers.current[i];
        if (el) el.style.opacity = String(mix.weights[t]);
      });
      setLabel(mix.dominant);
    };
    if (reducedMotion) {
      apply(1 / 3); // day
      return;
    }
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const section = root.parentElement;
        // Night arrives by the time 60% of the hero has scrolled away, while the sky still shows.
        const span = Math.max(1, (section?.offsetHeight ?? window.innerHeight) * 0.6);
        apply(Math.min(1, Math.max(0, window.scrollY / span)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} aria-hidden="true" data-sunset-sky={reducedMotion ? "static" : "scroll"} data-sky-time={label} className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {SKY_ORDER.map((t, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={t}
          ref={(el) => {
            layers.current[i] = el;
          }}
          src={`/landing/sky/${t}.webp`}
          alt=""
          width={1600}
          height={614}
          decoding="async"
          fetchPriority="low"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: t === "dawn" ? 1 : 0 }}
        />
      ))}
      {/* Fade into the page below so the sky never ends in a hard edge. */}
      <div className="absolute inset-x-0 bottom-0 h-1/5 bg-gradient-to-b from-transparent to-canvas" />
      <p className="absolute right-6 top-3 hidden rounded-[3px] bg-canvas/85 px-2 py-1 font-mono text-xs text-ink-2 lg:block">
        {LABEL[label]} sky · Poly Haven CC0, as in the launch simulator
      </p>
    </div>
  );
}
