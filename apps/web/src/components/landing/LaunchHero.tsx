"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Pause, Play } from "@phosphor-icons/react";
import { useMotionPreference } from "../MotionProvider";
import { Person, RoundSilhouette, drawn } from "../ScaleLineup";
import { formatMetres, type LineupRound } from "@/domain/exhibit-lineup";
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
 * Six launches from the simulator, one per launch signature (ramjet, cold start, separating
 * booster, shoulder launch, reduced smoke, canister). The reader picks a missile, sees it at true
 * scale beside a person, and presses play; nothing heavy loads before that. The 3D scene unmounts
 * when it scrolls away and has its own pause control (WCAG 2.2.2). The scenery is generic.
 */
export interface LaunchShowcase {
  slug: string;
  systemName: string;
  missileId: string;
  environment: LaunchEnvironment;
  timeOfDay: TimeOfDay;
  variants: VariantRecord[];
  missiles: MissileTypeView[];
  /** The round as measured for the scale drawing; null when no length is published. */
  round: LineupRound | null;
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
function heroQuality(): GraphicsQuality {
  const cores = navigator.hardwareConcurrency ?? 4;
  return window.matchMedia("(min-width: 64rem)").matches && cores >= 8 ? "cinematic" : "standard";
}

export function LaunchHero({ showcases }: { showcases: LaunchShowcase[] }) {
  const { reducedMotion } = useMotionPreference();
  const hasWebgl = useSyncExternalStore(emptySubscribe, webglAvailable, () => false);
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

  // The photoreal launches are heavy (photographed skies and ground), so they never start alone.
  const running = hasWebgl && !failed && Boolean(flight) && requested && visible;
  const poster = useMemo(() => (show?.round ? drawn(show.round) : null), [show]);
  const tallest = Math.max(2, ...showcases.map((s) => s.round?.lengthM ?? 0));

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

  const posterScale = 430 / tallest;
  return (
    <div>
      <div role="group" aria-label="Choose a launch" className="mb-4 flex flex-wrap gap-2">
        {showcases.map((s, i) => (
          <button
            key={s.slug}
            type="button"
            aria-pressed={i === index}
            onClick={() => goTo(i)}
            className="min-h-11 rounded border border-line-strong px-3.5 text-sm font-semibold text-ink hover:border-accent-line aria-pressed:border-accent-line aria-pressed:bg-accent-tint aria-pressed:text-accent-ink"
          >
            {s.missiles[0]?.name ?? s.systemName}
          </button>
        ))}
      </div>
      <div ref={rootRef} className="relative h-[64svh] min-h-[420px] overflow-hidden border border-line bg-[url(/landing/sky/dusk.webp)] bg-cover bg-center" data-launch-hero={running ? "running" : "poster"} data-showcase={show.slug}>
        {!running && (
          <div className="absolute inset-0 bg-canvas/70">
            {poster && (
              <svg key={show.slug} viewBox="0 0 520 500" preserveAspectRatio="xMidYMax meet" role="img" aria-label={`${show.round!.name}, ${formatMetres(show.round!.lengthM)} long, beside a 1.8 metre person.`} className="p3-caption-in absolute inset-x-0 top-6 h-[calc(100%-13rem)] w-full sm:left-auto sm:right-[6%] sm:h-[calc(100%-3rem)] sm:w-1/2">
                <Person x={120} scale={posterScale} baseY={470} />
                <RoundSilhouette d={poster} cx={300} baseY={470} scale={posterScale} active />
                <line x1={40} x2={480} y1={470} y2={470} className="stroke-ink-3" />
                <text x={300} y={494} textAnchor="middle" fontSize={20} className="fill-ink">
                  {formatMetres(show.round!.lengthM)}
                </text>
                <text x={120} y={494} textAnchor="middle" fontSize={20} className="fill-ink-2">
                  1.8 m
                </text>
              </svg>
            )}
          </div>
        )}
        {running && flight && inputs && (
          <div className="absolute inset-0" aria-hidden="true">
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

        {/* The caption and its controls. */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex justify-start sm:inset-x-4 sm:bottom-4">
          <div className="atlas-glass pointer-events-auto flex max-w-md flex-col gap-3 border border-line p-4">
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
              <Link href={`/systems/${show.slug}#launch-simulation`} className="ml-auto text-sm font-medium text-accent-ink underline-offset-4 hover:underline">
                Open this launch
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
