"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMotionPreference } from "../MotionProvider";
import { SunsetSky } from "./SunsetSky";
import type { StoryConductor } from "./LaunchStoryScene";
import { sampleFlight } from "@/domain/flight-dynamics";
import { buildFlight, flightInputsFor } from "@/domain/launch-simulation";
import { signatureForFlight } from "@/domain/launch-signature";
import { voiceForRound } from "@/domain/motor-voice";
import { roundDims } from "@/domain/exhibit-airframe";
import { formatMetres } from "@/domain/exhibit-lineup";
import {
  STORY_CHAPTERS,
  chapterValue,
  clampStoryTime,
  copyOpacity,
  formatAltitude,
  formatForce,
  forcesAt,
  nearestChapter,
  storyTime,
} from "@/domain/launch-story";
import type { LauncherRecord } from "@/domain/launcher-spec";
import type { MissileTypeView, VariantRecord } from "@/domain/types";

const LaunchStoryScene = dynamic(() => import("./LaunchStoryScene"), { ssr: false, loading: () => null });

/**
 * P3: the home page opens on a scroll-driven launch story. One sticky 3D world (LaunchStoryScene)
 * and six chapters of real text above it: the page's headline first, then what the round is, how
 * ignition beats weight, why drag grows in the boost, what happens when the motor changes, and why
 * the sky darkens with height. Readouts are the atlas's flight model at the scrolled moment.
 * Native scroll is the only conductor; reduced motion snaps to whole chapters.
 */
export interface StoryData {
  slug: string;
  systemName: string;
  missile: MissileTypeView;
  variants: VariantRecord[];
  launcher: LauncherRecord | null;
}

const CHAPTER_NAMES = ["Range", "Record", "Ignition", "Boost", "Sustain", "Altitude"] as const;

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
function subscribeWide(cb: () => void) {
  const mq = window.matchMedia("(min-width: 64rem)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const isWide = () => window.matchMedia("(min-width: 64rem)").matches;

export function LaunchStory({ data, children }: { data: StoryData; children: React.ReactNode }) {
  const { reducedMotion } = useMotionPreference();
  const hasWebgl = useSyncExternalStore(emptySubscribe, webglAvailable, () => false);
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false);
  const sectionRef = useRef<HTMLElement>(null);
  const chapterRefs = useRef<Array<HTMLElement | null>>([]);
  const readoutRef = useRef<HTMLDivElement>(null);
  const read = useRef<Record<string, HTMLElement | null>>({});
  const conductor = useRef<StoryConductor>({ target: 0, smooth: 0 });
  const [visible, setVisible] = useState(true);
  const [current, setCurrent] = useState(0);

  const variant = useMemo(() => data.variants.find((v) => data.missile.variant_ids.includes(v.variant_id)) ?? data.variants[0] ?? null, [data]);
  const inputs = useMemo(() => (variant ? flightInputsFor(variant, data.missile) : null), [variant, data.missile]);
  const flight = useMemo(() => (inputs ? buildFlight(inputs) : null), [inputs]);
  const signature = useMemo(
    () => (flight && inputs ? signatureForFlight({ missileId: data.missile.missile_id, voice: voiceForRound(data.missile, flight, data.slug), platform: inputs.platform, flight, airframe: data.missile.airframe ?? null }) : null),
    [flight, inputs, data]
  );
  const dims = useMemo(() => roundDims(data.missile, "two_stage_command", data.variants), [data]);
  const ramjet = signature?.family === "integral_rocket_ramjet";

  const update = useCallback(() => {
    const el = sectionRef.current;
    if (!el || !flight) return;
    const rect = el.getBoundingClientRect();
    const stickyTop = 64;
    const scrollable = Math.max(1, el.offsetHeight - (window.innerHeight - stickyTop));
    let c = chapterValue(Math.min(scrollable, Math.max(0, stickyTop - rect.top)), scrollable);
    if (reducedMotion) c = nearestChapter(c);
    conductor.current.target = c;
    conductor.current.invalidate?.();
    chapterRefs.current.forEach((node, i) => {
      if (!node) return;
      const o = copyOpacity(i, c);
      node.style.opacity = String(o);
      node.style.visibility = o > 0.01 ? "visible" : "hidden";
      node.style.transform = reducedMotion ? "" : `translateY(${(1 - o) * (c > i ? -16 : 16)}px)`;
    });
    setCurrent(nearestChapter(c));
    // The flight model at this moment, for the readouts.
    const t = clampStoryTime(storyTime(c), flight);
    const s = sampleFlight(flight, t);
    const f = forcesAt(s, dims.diameterM);
    const set = (k: string, v: string) => {
      const n = read.current[k];
      if (n && n.textContent !== v) n.textContent = v;
    };
    set("t", `T+${t.toFixed(1)} s`);
    set("alt", formatAltitude(s.h));
    set("speed", `${Math.round(s.v)} m/s, Mach ${s.mach.toFixed(2)}`);
    set("thrust", formatForce(f.thrustN));
    set("drag", formatForce(f.dragN));
    set("weight", formatForce(f.weightN));
    if (readoutRef.current) {
      const ro = c >= 1.6 ? Math.min(1, (c - 1.6) / 0.35) : 0;
      readoutRef.current.style.opacity = String(ro);
      readoutRef.current.style.visibility = ro > 0.01 ? "visible" : "hidden";
    }
  }, [flight, dims.diameterM, reducedMotion]);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [update]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const goTo = (i: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 64;
    const scrollable = Math.max(1, el.offsetHeight - (window.innerHeight - 64));
    window.scrollTo({ top: top + (scrollable * i) / (STORY_CHAPTERS.length - 1), behavior: reducedMotion ? "auto" : "smooth" });
  };

  const chapterCard = "pointer-events-auto max-w-xl space-y-4";
  const place = "absolute inset-x-4 bottom-6 sm:inset-x-6 lg:inset-x-auto lg:bottom-auto lg:left-[max(1.5rem,calc((100vw-1400px)/2+1.5rem))] lg:top-1/2 lg:-translate-y-1/2";

  return (
    <section ref={sectionRef} aria-labelledby="hero-heading" className="relative h-[250svh] sm:h-[420svh] lg:h-[600svh]" data-launch-story="">
      <div className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden">
        <SunsetSky />
        {hasWebgl && flight && inputs && (
          <div className="absolute inset-0" aria-hidden="true">
            <LaunchStoryScene
              flight={flight}
              platform={inputs.platform}
              missile={data.missile}
              variants={data.variants}
              launcher={data.launcher}
              signature={signature}
              conductor={conductor}
              reducedMotion={reducedMotion}
              visible={visible}
              dense={wide}
            />
          </div>
        )}
        {/* Scrims keep each chapter's text readable over any frame of the world. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-canvas/95 via-canvas/70 to-transparent lg:bg-gradient-to-r lg:from-canvas/90 lg:via-canvas/75 lg:via-35% lg:to-transparent lg:to-60%" />

        <div className="pointer-events-none absolute inset-0">
          {/* Chapter 1: the page's headline and the atlas in brief. */}
          <article ref={(n) => { chapterRefs.current[0] = n; }} className={`${place} ${chapterCard}`}>
            {children}
          </article>

          <article ref={(n) => { chapterRefs.current[1] = n; }} className={`${place} ${chapterCard}`} style={{ opacity: 0, visibility: "hidden" }}>
            <h2 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Built from the record</h2>
            <p className="text-lg leading-relaxed text-ink-2">
              {data.missile.name}, {formatMetres(dims.lengthM)} long and {formatMetres(dims.diameterM)} across, from the atlas&apos;s cited
              figures, on a three-round wheeled launcher read from photographs. The crew stand well back behind the battery. Scroll to
              launch it.
            </p>
          </article>

          <article ref={(n) => { chapterRefs.current[2] = n; }} className={`${place} ${chapterCard}`} style={{ opacity: 0, visibility: "hidden" }}>
            <h2 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Ignition</h2>
            <p className="text-lg leading-relaxed text-ink-2">
              The motor lights. Its thrust (amber arrow) is at once many times the round&apos;s weight (white arrow), so it leaves the
              rail. Hot gas pours from the nozzle and the launch cloud rolls out across the ground.
            </p>
          </article>

          <article ref={(n) => { chapterRefs.current[3] = n; }} className={`${place} ${chapterCard}`} style={{ opacity: 0, visibility: "hidden" }}>
            <h2 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Boost: speed against drag</h2>
            <p className="text-lg leading-relaxed text-ink-2">
              Thrust keeps accelerating the round. Air resistance (violet arrow) grows with the square of its speed and with the
              air&apos;s density, while the burning propellant makes the round lighter every second.
            </p>
          </article>

          <article ref={(n) => { chapterRefs.current[4] = n; }} className={`${place} ${chapterCard}`} style={{ opacity: 0, visibility: "hidden" }}>
            <h2 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">{ramjet ? "The ramjet takes over" : "Sustain and coast"}</h2>
            <p className="text-lg leading-relaxed text-ink-2">
              {ramjet
                ? "Its booster burns inside the ramjet's own combustion chamber, so nothing falls away. Once the booster is spent, air rams in through the intakes and the motor breathes it: a shorter, cooler flame and a much fainter trail."
                : "The motor settles to a lower thrust, then burns out; from there drag and gravity slow the round as it climbs on its momentum."}{" "}
              Faster than sound, a shock wave trails from the nose as a cone; the sine of its half-angle is one over the Mach number.
            </p>
          </article>

          <article ref={(n) => { chapterRefs.current[5] = n; }} className={`${place} ${chapterCard}`} style={{ opacity: 0, visibility: "hidden" }}>
            <h2 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Thinner air, darker sky</h2>
            <p className="text-lg leading-relaxed text-ink-2">
              Higher up the air thins: less drag, less air to scatter blue light, and the stars begin to show. Everything you watched is
              the atlas&apos;s flight model, calibrated to {data.missile.name}&apos;s documented figures.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={`/systems/${data.slug}#launch-simulation`} className="inline-flex items-center rounded-full border border-accent-edge bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover">
                Fly it in the simulator
              </Link>
              <Link href="/catalogue" className="inline-flex items-center rounded-full border border-line-strong px-5 py-3 text-sm font-medium text-ink hover:border-accent-line">
                Browse every system
              </Link>
            </div>
          </article>
        </div>

        {/* Live model readouts from ignition on. */}
        <div
          ref={readoutRef}
          aria-live="off"
          className="atlas-glass pointer-events-none absolute right-4 top-4 w-[15.5rem] rounded-[12px] border border-line p-3 text-sm sm:right-6 lg:right-24 lg:top-8"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <p className="font-display text-lg font-bold text-ink" ref={(n) => { read.current.t = n; }}>
            T+0.0 s
          </p>
          <dl className="atlas-figures mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
            <dt className="text-ink-3">Altitude</dt>
            <dd className="text-right text-ink" ref={(n) => { read.current.alt = n; }} />
            <dt className="text-ink-3">Speed</dt>
            <dd className="text-right text-ink" ref={(n) => { read.current.speed = n; }} />
            <dt className="text-accent-ink">Thrust</dt>
            <dd className="text-right text-ink" ref={(n) => { read.current.thrust = n; }} />
            <dt className="text-info-ink">Drag</dt>
            <dd className="text-right text-ink" ref={(n) => { read.current.drag = n; }} />
            <dt className="text-ink-2">Weight</dt>
            <dd className="text-right text-ink" ref={(n) => { read.current.weight = n; }} />
          </dl>
          <p className="mt-2 text-xs leading-snug text-ink-3">Model output, calibrated to documented figures.</p>
        </div>

        {/* Chapter navigation: every chapter is a real place on the page. */}
        <nav aria-label="Launch story chapters" className="absolute right-3 top-1/2 hidden -translate-y-1/2 lg:block">
          <ol className="space-y-1.5">
            {CHAPTER_NAMES.map((name, i) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={current === i ? "step" : undefined}
                  className={`group flex items-center justify-end gap-2 rounded-full px-2 py-1 text-sm transition ${current === i ? "text-ink" : "text-ink-3 hover:text-ink"}`}
                >
                  <span className={current === i ? "" : "sr-only group-hover:not-sr-only group-focus-visible:not-sr-only"}>{name}</span>
                  <span className={`block h-2.5 w-2.5 rounded-full border ${current === i ? "border-accent-line bg-accent" : "border-line-strong"}`} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
