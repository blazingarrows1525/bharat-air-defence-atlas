"use client";

import React, { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useMotionPreference } from "../MotionProvider";
import { TRAIL_MAX, trailStep, type TrailState } from "@/domain/landing-effects";

export interface TrailPhoto {
  id: string;
  src: string;
  alt: string;
  /** "Photographer / publisher, licence" exactly as the media record states it. */
  credit: string;
  href: string;
  systemName: string;
}

interface Placed {
  key: number;
  photo: number;
  x: number;
  y: number;
  tilt: number;
}

/**
 * P2-8: "From the archive". Moving a mouse across the band lays a short trail of the archive's
 * own rights-cleared photographs (approved stills with attribution and licence, never outside
 * images). The trail is a visual echo of the list beneath it, so it is hidden from assistive
 * technology; the list is the real content, every photograph a link with its credit shown on
 * hover or focus. Phones and reduced motion get the list only.
 */
export function ArchivePhotoTrail({ photos }: { photos: TrailPhoto[] }) {
  const { reducedMotion } = useMotionPreference();
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [lastCredit, setLastCredit] = useState<string | null>(null);
  const state = useRef<TrailState>({ lastX: null, lastY: null, next: 0 });
  const seq = useRef(0);

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") return;
      const r = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const i = trailStep(state.current, x, y, photos.length);
      if (i === null) return;
      const key = ++seq.current;
      setPlaced((p) => [...p.slice(-(TRAIL_MAX - 1)), { key, photo: i, x, y, tilt: ((key * 37) % 9) - 4 }]);
      setLastCredit(photos[i]!.credit);
    },
    [photos]
  );

  if (photos.length === 0) return null;

  return (
    <div className="space-y-4">
      {!reducedMotion && (
        <div
          aria-hidden="true"
          data-photo-trail=""
          onPointerMove={onMove}
          onPointerLeave={() => {
            state.current.lastX = state.current.lastY = null;
          }}
          className="relative hidden h-[340px] overflow-hidden rounded-[6px] border border-line bg-surface-3/70 [@media(pointer:fine)]:block"
        >
          <p className="absolute left-4 top-3 z-10 rounded-[3px] bg-surface-3/90 px-2 py-0.5 font-mono text-xs text-ink-3">Move the pointer across to leaf through the archive. Every photograph is listed below with its credit.</p>
          {placed.map((p, n) => {
            const ph = photos[p.photo]!;
            const age = placed.length - 1 - n;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.key}
                src={ph.src}
                alt=""
                width={220}
                height={150}
                decoding="async"
                className="absolute h-[150px] w-[220px] rounded-[3px] border border-line object-cover shadow-lg shadow-black/20 transition-opacity duration-700"
                style={{ transform: `translate(${p.x - 110}px, ${p.y - 75}px) rotate(${p.tilt}deg)`, opacity: Math.max(0, 1 - age * 0.18) }}
              />
            );
          })}
          {lastCredit && <p className="absolute bottom-3 left-4 right-4 z-10 truncate rounded-[3px] bg-canvas/90 px-2 py-1 text-xs text-ink-2">{lastCredit}</p>}
        </div>
      )}
      <ul className="flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Photographs from the archive">
        {photos.map((ph) => (
          <li key={ph.id} className="snap-start">
            <Link href={ph.href} className="group relative block h-[120px] w-[176px] overflow-hidden rounded-[4px] border border-line bg-surface focus-visible:outline-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ph.src} alt={ph.alt} width={176} height={120} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 translate-y-full bg-canvas/92 px-2 py-1 text-xs leading-snug text-ink transition-transform group-hover:translate-y-0 group-focus-visible:translate-y-0">
                {ph.systemName}: {ph.credit}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
