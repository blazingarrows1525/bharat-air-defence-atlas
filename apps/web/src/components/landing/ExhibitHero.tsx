"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useMotionPreference } from "../MotionProvider";
import { RoundSilhouette } from "../ScaleLineup";
import { resolveAirframe, sideProfile, specFor } from "@/domain/airframe-spec";
import { CONFIDENCE_LABEL, formatMetres, type LineupRound } from "@/domain/exhibit-lineup";
import type { HeroControls } from "./ExhibitHeroScene";

const ExhibitHeroScene = dynamic(() => import("./ExhibitHeroScene"), { ssr: false, loading: () => null });

const emptySubscribe = () => () => {};
let webglCache: boolean | null = null;
function webglAvailable(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    webglCache = Boolean(gl);
    (gl as WebGLRenderingContext | null)?.getExtension?.("WEBGL_lose_context")?.loseContext();
  } catch {
    webglCache = false;
  }
  return webglCache;
}

const STATUS_SENTENCE: Record<string, string> = {
  in_indian_service: "In Indian service",
  reported_indian_service: "Reported in Indian service",
  contracted: "Contracted for India",
  indian_trials: "In Indian trials",
  planned: "Planned",
  retired_from_indian_service: "Retired from Indian service",
  cancelled: "Programme cancelled",
  family_round_unconfirmed: "Family round not confirmed for India",
};

/** The 2D drawing shown before the 3D stage is ready, or instead of it without WebGL. */
function StillDrawing({ round }: { round: LineupRound }) {
  const d = useMemo(() => {
    const spec = specFor(round.missileId, round.silhouette, round.airframe ? [round.airframe] : []);
    const a = resolveAirframe(spec, round.lengthM, round.diameterM);
    const side = sideProfile(a);
    const halfSpanM = Math.max(a.d / 2, ...side.body.map(([, y]) => Math.abs(y)), ...side.surfaces.flatMap((s) => s.points.map(([, y]) => Math.abs(y))));
    return { round, a, side, halfSpanM };
  }, [round]);
  const H = 400;
  const scale = (H - 40) / d.a.L;
  return (
    <svg viewBox={`0 0 240 ${H}`} className="h-full w-auto" aria-hidden="true">
      <RoundSilhouette d={d} cx={120} baseY={H - 20} scale={scale} />
    </svg>
  );
}

export function ExhibitHero({ rounds }: { rounds: LineupRound[] }) {
  const { reducedMotion } = useMotionPreference();
  const hasWebgl = useSyncExternalStore(emptySubscribe, webglAvailable, () => true);
  const [index, setIndex] = useState(0);
  const [revealKey, setRevealKey] = useState(0);
  // P4: no canvas until the stage is near the viewport; drawing stops when it leaves.
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const controls = useRef<HeroControls>({ pointer: { x: 0, y: 0 }, yaw: 0, yawVel: 0, sky: 0 });
  const drag = useRef<{ id: number; x: number; t: number } | null>(null);
  const round = rounds[index] ?? rounds[0];
  // The 3D scene registers its redraw here (three.js stays out of the page's first bundle).
  const invalidate = useCallback(() => controls.current.invalidate?.(), []);

  // Draw nothing while the hero is off screen.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        const on = Boolean(e?.isIntersecting);
        setVisible(on);
        if (on) setSeen(true);
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll progress through the hero, measured as the photographed sky measures it.
  useEffect(() => {
    if (reducedMotion) {
      controls.current.sky = 1 / 3; // the sky holds "day"
      invalidate();
      return;
    }
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const section = stageRef.current?.closest("section");
        const span = Math.max(1, (section?.offsetHeight ?? window.innerHeight) * 0.6);
        controls.current.sky = Math.min(1, Math.max(0, window.scrollY / span));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reducedMotion, invalidate]);

  const pick = useCallback(
    (i: number) => {
      const n = rounds.length;
      setIndex(((i % n) + n) % n);
      setRevealKey((k) => k + 1);
      setRevealed(false);
    },
    [rounds.length]
  );

  const turn = useCallback(
    (radians: number) => {
      if (reducedMotion) controls.current.yaw += radians;
      else controls.current.yawVel += radians * 3.2;
      invalidate();
    },
    [reducedMotion, invalidate]
  );

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    controls.current.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    controls.current.pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      const dx = e.clientX - d.x;
      const dt = Math.max(1, e.timeStamp - d.t) / 1000;
      const radians = (dx / r.width) * Math.PI * 1.4;
      if (reducedMotion) {
        controls.current.yaw += radians;
        invalidate();
      } else {
        controls.current.yaw += radians;
        controls.current.yawVel = radians / dt;
      }
      drag.current = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    }
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    controls.current.yawVel = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };
  const onPointerLeave = () => {
    controls.current.pointer.x = 0;
    controls.current.pointer.y = 0;
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      turn(-0.35);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      turn(0.35);
    }
  };

  if (!round) return null;
  const use3d = hasWebgl;
  const ref = round.lengthRef;

  return (
    <div className="flex h-full flex-col gap-4">
      <div
        ref={stageRef}
        role="group"
        tabIndex={0}
        aria-roledescription="3D exhibit"
        aria-label={`${round.name}, ${formatMetres(round.lengthM)} long, on a plinth beside a 1.8 metre figure for scale. Drag, or use the left and right arrow keys, to turn it.`}
        data-exhibit-stage={use3d ? "3d" : "2d"}
        data-exhibit={round.missileId}
        data-reveal={revealed ? "done" : "playing"}
        className="relative h-[56vh] min-h-[380px] cursor-grab touch-pan-y select-none overflow-hidden rounded-[14px] outline-offset-4 active:cursor-grabbing lg:h-[72vh] lg:max-h-[760px]"
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={onPointerLeave}
        onKeyDown={onKeyDown}
      >
        {/* Until the 3D stage draws its first frame the drawing stands in, at the same place. */}
        <div className={`absolute inset-0 flex items-end justify-center pb-10 transition-opacity duration-700 ${use3d && sceneReady ? "opacity-0" : "opacity-60"}`} aria-hidden="true">
          <StillDrawing round={round} />
        </div>
        {use3d && seen && (
          <div className="absolute inset-0">
            <ExhibitHeroScene
              exhibit={round}
              revealKey={revealKey}
              reducedMotion={reducedMotion}
              visible={visible}
              controls={controls}
              onRevealed={() => setRevealed(true)}
              onReady={() => setSceneReady(true)}
            />
          </div>
        )}
      </div>

      <div className="atlas-glass flex flex-col gap-4 rounded-[14px] border border-line p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div key={round.missileId} className="p3-caption-in min-w-0">
          <p className="text-sm text-ink-3">
            Exhibit {index + 1} of {rounds.length}
          </p>
          <h3 className="mt-0.5 font-display text-3xl font-bold leading-none text-ink sm:text-4xl">{round.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            From the{" "}
            <Link href={`/systems/${round.systemSlug}`} className="text-accent-ink underline underline-offset-4">
              {round.systemName}
            </Link>{" "}
            dossier. {STATUS_SENTENCE[round.status] ?? ""}. {CONFIDENCE_LABEL[round.confidence]}.
          </p>
          <dl className="atlas-figures mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-ink-3">Length</dt>
              <dd className="font-semibold text-ink">{formatMetres(round.lengthM)}</dd>
              {ref?.claimId && (
                <dd>
                  <Link href={`/systems/${round.systemSlug}#claims-heading`} className="font-mono text-xs text-accent-ink underline underline-offset-2">
                    {ref.claimId}
                  </Link>
                </dd>
              )}
              {!ref?.claimId && ref?.sourceId && (
                <dd>
                  <Link href={`/sources/${ref.sourceId}`} className="font-mono text-xs text-accent-ink underline underline-offset-2">
                    {ref.sourceId}
                  </Link>
                </dd>
              )}
            </div>
            <div className="flex gap-2">
              <dt className="text-ink-3">Diameter</dt>
              <dd className="font-semibold text-ink">{round.diameterDocumented ? formatMetres(round.diameterM) : "Not publicly verified"}</dd>
            </div>
          </dl>
        </div>
        <div className="flex shrink-0 items-center gap-2" role="group" aria-label="Choose an exhibit">
          <button
            type="button"
            onClick={() => pick(index - 1)}
            aria-label="Previous exhibit"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-ink transition hover:border-accent-line hover:text-accent-ink"
          >
            <CaretLeft size={18} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => pick(index + 1)}
            aria-label="Next exhibit"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-ink transition hover:border-accent-line hover:text-accent-ink"
          >
            <CaretRight size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul aria-label="Exhibits" className="flex flex-wrap gap-2">
        {rounds.map((r, i) => (
          <li key={r.missileId}>
            <button
              type="button"
              aria-pressed={i === index}
              onClick={() => pick(i)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                i === index ? "border-accent-line bg-accent-tint text-ink" : "border-line text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {r.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
