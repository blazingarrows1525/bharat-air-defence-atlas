"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react";
import { useMotionPreference } from "../MotionProvider";
import type { HudRefs, LaunchEnvironment, SimState, TimeOfDay } from "../LaunchSimulatorScene";
import { buildFlight, flightInputsFor } from "@/domain/launch-simulation";
import { signatureForFlight } from "@/domain/launch-signature";
import { voiceForRound } from "@/domain/motor-voice";
import type { GraphicsQuality } from "@/domain/quality-tier";
import type { LauncherRecord } from "@/domain/launcher-spec";
import type { PlatformRecord } from "@/domain/platform-archetype";
import type { MissileTypeView, VariantRecord } from "@/domain/types";

const LaunchSimulatorScene = dynamic(() => import("../LaunchSimulatorScene"), { ssr: false, loading: () => null });

/**
 * P3: the home page opens on the launch simulator itself. A short, silent loop of real simulator
 * launches plays behind the headline, each a different launch signature (ramjet, separating
 * booster, cold start, shoulder launch, reduced smoke), in the simulator's photographed skies.
 * It autoplays from tablet width up (640 px) without reduced motion; phones and reduced-motion readers
 * start it with a button. It pauses when scrolled away and has its own pause control (WCAG 2.2.2).
 * The scenery is generic and illustrative, as in the simulator.
 */
export interface LaunchShowcase {
  slug: string;
  systemName: string;
  missileId: string;
  environment: LaunchEnvironment;
  timeOfDay: TimeOfDay;
  variants: VariantRecord[];
  missiles: MissileTypeView[];
  launcher: LauncherRecord | null;
  platformRecord: PlatformRecord | null;
}

/** Seconds of each launch shown before the next one (simulation time, about real time). */
const SHOW_S = 13;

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
  const mq = window.matchMedia("(min-width: 40rem)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const isWide = () => window.matchMedia("(min-width: 40rem)").matches;
function heroQuality(): GraphicsQuality {
  const cores = navigator.hardwareConcurrency ?? 4;
  return window.matchMedia("(min-width: 64rem)").matches && cores >= 8 ? "cinematic" : "standard";
}

export function LaunchHero({ showcases, layout = "hero" }: { showcases: LaunchShowcase[]; layout?: "hero" | "panel" }) {
  const { reducedMotion } = useMotionPreference();
  const hasWebgl = useSyncExternalStore(emptySubscribe, webglAvailable, () => false);
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false);
  const autoQuality = useSyncExternalStore(emptySubscribe, heroQuality, () => "standard" as GraphicsQuality);
  const [quality, setQuality] = useState<GraphicsQuality | null>(null);
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const sim = useRef<SimState>({ time: 0, playing: false, speed: 1.6, rampLaunch: true, pre: 0 });
  const advancing = useRef(false);
  const advanceTimer = useRef<number | null>(null);
  const hud = useMemo<HudRefs>(
    () => ({ time: { current: null }, phase: { current: null }, altitude: { current: null }, downrange: { current: null }, speed: { current: null }, q: { current: null }, lens: { current: null } }),
    []
  );

  const show = showcases[index] ?? showcases[0];
  const missile = useMemo(() => show?.missiles.find((m) => m.missile_id === show.missileId) ?? show?.missiles[0] ?? null, [show]);
  const variant = useMemo(() => show?.variants.find((v) => missile?.variant_ids.includes(v.variant_id)) ?? show?.variants[0] ?? null, [show, missile]);
  const inputs = useMemo(() => (variant ? flightInputsFor(variant, missile) : null), [variant, missile]);
  const flight = useMemo(() => (inputs ? buildFlight(inputs) : null), [inputs]);
  const signature = useMemo(
    () =>
      show && flight && inputs
        ? signatureForFlight({ missileId: missile?.missile_id ?? show.slug, voice: voiceForRound(missile, flight, show.slug), platform: inputs.platform, flight, airframe: missile?.airframe ?? null })
        : null,
    [show, flight, inputs, missile]
  );
  const naval = inputs?.platform === "vertical_naval" || inputs?.platform === "inclined_naval";
  const environment: LaunchEnvironment | undefined = show
    ? naval
      ? show.environment === "coastal_range" ? "coastal_range" : "naval_deck"
      : show.environment === "naval_deck" ? "scrubland" : show.environment
    : undefined;

  // P4: the photoreal launches are heavy (photographed skies and ground, tens of MB): they never
  // start on their own. The reader presses play, and the scene unmounts when scrolled away.
  const autoplay = false && wide && !reducedMotion;
  const running = hasWebgl && !failed && Boolean(flight) && (autoplay || requested) && visible;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    sim.current.playing = running && !paused && visible;
  }, [running, paused, visible]);
  useEffect(
    () => () => {
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
    },
    []
  );

  const goTo = useCallback(
    (i: number) => {
      const n = showcases.length;
      // A manual pick cancels a pending automatic advance, so no launch is skipped.
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
      sim.current.time = 0;
      sim.current.pre = 0;
      advancing.current = false;
      setIndex(((i % n) + n) % n);
      setResetSignal((r) => r + 1);
    },
    [showcases.length]
  );

  const onTick = useCallback(
    (t: number, finished: boolean) => {
      if (advancing.current || !(finished || t >= SHOW_S)) return;
      advancing.current = true;
      // A beat on the climbing trail, then the next launch.
      advanceTimer.current = window.setTimeout(() => goTo(index + 1), 900);
    },
    [goTo, index]
  );

  const onPerformanceDrop = useCallback(() => setQuality("standard"), []);
  const onFail = useCallback(() => setFailed(true), []);

  if (!show) return null;
  const sceneQuality = quality ?? autoQuality;

  return (
    <div ref={rootRef} className="absolute inset-0" data-launch-hero={running ? "running" : "poster"} data-showcase={show.slug}>
      {running && flight && inputs && (
        // On large screens the launch fills the right two-thirds (the director keeps the round
        // centred), its left edge fading into the photographed sky behind the headline.
        <div className={layout === "hero" ? "absolute inset-0 lg:left-[30%] lg:[mask-image:linear-gradient(to_right,transparent,black_24%)]" : "absolute inset-0"} aria-hidden="true">
          <LaunchSimulatorScene
            flight={flight}
            platform={inputs.platform}
            sim={sim}
            hud={hud}
            cameraMode="director"
            showTrace={false}
            showSmoke
            showLabels={false}
            timeOfDay={show.timeOfDay}
            wind="light"
            environment={environment}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            documentedLabels={{ altitude: null, range: null }}
            onTick={onTick}
            onFail={onFail}
            quality={sceneQuality}
            onPerformanceDrop={onPerformanceDrop}
            onSoftwareRenderer={onFail}
            airframe={missile?.airframe ?? null}
            finish={null}
            launcher={show.launcher}
            platformRecord={show.platformRecord}
            intercept={null}
            signature={signature}
          />
        </div>
      )}

      {/* The live-launch caption and its controls. */}
      {/* Phones: at the top of the hero, so the launch is offered in the first screen; large
          screens: bottom right, beside the headline. */}
      <div className={layout === "hero" ? "absolute inset-x-4 top-4 z-10 flex justify-end sm:inset-x-6 lg:bottom-8 lg:top-auto" : "absolute inset-x-3 bottom-3 z-10 flex justify-start sm:inset-x-4 sm:bottom-4"}>
        <div className="atlas-glass pointer-events-auto flex max-w-md flex-col gap-3 rounded-[14px] border border-line p-4">
          <div key={show.slug} className="p3-caption-in">
            <p className="text-sm text-ink-3">{running ? "Live simulation, silent" : "Live simulation"}</p>
            <p className="font-display text-2xl font-bold leading-tight text-ink">{show.systemName}</p>
            {signature && (
              <p className="text-sm leading-relaxed text-ink-2">
                {missile?.name ?? show.systemName}: {signature.label.toLowerCase()}.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!running && hasWebgl && !failed ? (
              <button
                type="button"
                onClick={() => setRequested(true)}
                className="inline-flex items-center gap-2 rounded-full border border-accent-edge bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover"
              >
                <Play size={15} weight="fill" aria-hidden="true" />
                Play the live launch
              </button>
            ) : running ? (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-accent-line"
              >
                {paused ? <Play size={15} weight="fill" aria-hidden="true" /> : <Pause size={15} weight="fill" aria-hidden="true" />}
                {paused ? "Resume" : "Pause"}
              </button>
            ) : null}
            <button type="button" onClick={() => goTo(index - 1)} aria-label="Previous launch" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line-strong text-ink hover:border-accent-line">
              <CaretLeft size={16} weight="bold" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => goTo(index + 1)} aria-label="Next launch" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line-strong text-ink hover:border-accent-line">
              <CaretRight size={16} weight="bold" aria-hidden="true" />
            </button>
            <Link href={`/systems/${show.slug}#launch-simulation`} className="ml-auto text-sm font-medium text-accent-ink underline-offset-4 hover:underline">
              Open this launch
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
