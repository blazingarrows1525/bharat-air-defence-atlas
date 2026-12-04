"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowsClockwise, ArrowsOut, FilmStrip, Pause, Play, RocketLaunch, SpeakerSlash, Waveform } from "@phosphor-icons/react";
import { sampleFlight } from "@/domain/flight-dynamics";
import { firstLaunchEventTime, recordingsForMissile, type ListenerState } from "@/domain/launch-acoustics";
import { buildFlight, flightInputsFor, LAUNCH_MODE_LABEL, PLATFORM_LABEL, PLATFORM_LAUNCH_HEIGHT_M, WIND_SPEED_MS } from "@/domain/launch-simulation";
import type { LaunchAudioKind, LaunchRecordingView, MissileTypeView, VariantRecord } from "@/domain/types";
import { useMotionPreference } from "./MotionProvider";
import { FlightTelemetry } from "./FlightTelemetry";
import { LaunchRecordingPlayer } from "./LaunchRecordingPlayer";
import { useLaunchSound, type SoundMode } from "./useLaunchSound";
import type { CameraMode, GraphicsQuality, HudRefs, SimState, TimeOfDay, WindSetting } from "./LaunchSimulatorScene";

const LaunchSimulatorScene = dynamic(() => import("./LaunchSimulatorScene"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-busy="true"
      className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-sm text-ink-3"
    >
      <div className="h-14 w-60 animate-pulse rounded-[4px] border border-dashed border-line-strong bg-surface/60 motion-reduce:animate-none" />
      <span>Loading the 3D launch stage…</span>
    </div>
  ),
});

const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16] as const;
const CAMERAS: Array<{ id: CameraMode; label: string }> = [
  { id: "director", label: "Director" },
  { id: "launcher", label: "Launcher" },
  { id: "tracking", label: "Tracking" },
  { id: "chase", label: "Chase" },
  { id: "onboard", label: "On-board" },
  { id: "side", label: "Side" },
  { id: "free", label: "Free orbit" },
];
const TIMES: TimeOfDay[] = ["dawn", "day", "dusk", "night"];
const WINDS: WindSetting[] = ["calm", "light", "strong"];
const PHASE_LABEL: Record<string, string> = { pad: "On launcher", eject: "Ejection", boost: "Boost", sustain: "Sustain", coast: "Coast", glide: "Programmed glide" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NO_RECORDINGS: LaunchRecordingView[] = [];
const AUDIO_VERDICT: Record<LaunchAudioKind, string> = {
  natural: "Natural sound of the launch",
  music: "Music soundtrack, not the launch sound",
  unverified: "Soundtrack not verified as launch sound",
};

const emptySubscribe = () => () => {};
let cachedWebgl: boolean | null = null;
/** Probes WebGL once per page and releases the probe context (browsers cap live contexts). */
function webglAvailable(): boolean {
  if (cachedWebgl !== null) return cachedWebgl;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    cachedWebgl = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cachedWebgl = false;
  }
  return cachedWebgl;
}

/** Cinematic graphics by default on desktop-class devices; Standard on touch or low-core devices. */
function detectQuality(): GraphicsQuality {
  try {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    return coarse || cores <= 4 ? "standard" : "cinematic";
  } catch {
    return "standard";
  }
}
const serverQuality = (): GraphicsQuality => "cinematic";
const QUALITIES: GraphicsQuality[] = ["cinematic", "standard"];

/** One readout cell. In 3D mode the scene writes its text through spanRef; React renders nothing inside it. */
function Readout({ label, spanRef, fallback }: { label: string; spanRef: React.RefObject<HTMLSpanElement | null> | null; fallback: string }) {
  return (
    <div className="bg-canvas/90 px-2.5 py-1.5">
      <div className="text-[10px] text-ink-3">{label}</div>
      {spanRef ? <span key="3d" ref={spanRef} className="tabular-nums text-ink" /> : <span key="2d" className="tabular-nums text-ink">{fallback}</span>}
    </div>
  );
}

export interface LaunchSimulatorProps {
  systemName: string;
  variants: VariantRecord[];
  missiles?: MissileTypeView[];
  /** Launch clips of the system with their measured audio verdicts (data/seed/launch_audio.json). */
  recordings?: LaunchRecordingView[];
  /** Controlled selection (e.g. from the missile-type exhibit). */
  selectedMissileId?: string | null;
  onSelectMissile?: (missileId: string) => void;
  headingId?: string;
}

/**
 * Interactive, user-operated launch fly-out (illustrative). Physics in domain/flight-dynamics.ts:
 * standard atmosphere, Mach-dependent drag, burning mass, staging, round-Earth gravity, calibrated
 * to documented figures. No target, guidance or intercept is modelled.
 */
export function LaunchSimulator({ systemName, variants, missiles = [], recordings = NO_RECORDINGS, selectedMissileId, onSelectMissile, headingId = "launch-simulation" }: LaunchSimulatorProps) {
  const { reducedMotion } = useMotionPreference();
  const hasWebgl = useSyncExternalStore(emptySubscribe, webglAvailable, () => true);
  const [ownMissileId, setOwnMissileId] = useState<string | null>(missiles[0]?.missile_id ?? null);
  const missileId = selectedMissileId !== undefined && selectedMissileId !== null ? selectedMissileId : ownMissileId;
  const missile = missiles.find((m) => m.missile_id === missileId) ?? null;
  const variantChoices = missile ? variants.filter((v) => missile.variant_ids.includes(v.variant_id)) : variants;
  const [variantPick, setVariantPick] = useState<string | null>(null);
  const variant = variantChoices.find((v) => v.variant_id === variantPick) ?? variantChoices[0] ?? variants[0];

  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [camera, setCamera] = useState<CameraMode>("director");
  const [showTrace, setShowTrace] = useState(true);
  const [showSmoke, setShowSmoke] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("day");
  const [wind, setWind] = useState<WindSetting>("light");
  const [time, setTime] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [soundMode, setSoundMode] = useState<SoundMode>("off");
  const [volume, setVolume] = useState(0.7);
  const [showRecordingPicture, setShowRecordingPicture] = useState(true);
  const [caption, setCaption] = useState<string | null>(null);
  const autoQuality = useSyncExternalStore(emptySubscribe, detectQuality, serverQuality);
  const [qualityPick, setQualityPick] = useState<GraphicsQuality | null>(null);
  const [downgraded, setDowngraded] = useState(false);
  const quality = qualityPick ?? autoQuality;
  const rootRef = useRef<HTMLDivElement>(null);
  const listenerRef = useRef<ListenerState | null>(null);
  const soundReadout = useRef<HTMLSpanElement>(null);
  const captionTimer = useRef<number | null>(null);

  const inputs = useMemo(() => (variant ? flightInputsFor(variant, missile) : null), [variant, missile]);
  const flight = useMemo(() => (inputs ? buildFlight(inputs) : null), [inputs]);
  const launchHeightM = inputs ? PLATFORM_LAUNCH_HEIGHT_M[inputs.platform] : 3;
  const missileRecordings = useMemo(() => recordingsForMissile(recordings, missile?.missile_id ?? null), [recordings, missile]);
  const recording = missileRecordings[0] ?? null;
  const sound: SoundMode = soundMode === "recording" && !recording ? "off" : soundMode;
  const defaultSpeed = flight ? (flight.durationS <= 60 ? 1 : flight.durationS <= 200 ? 4 : 8) : 1;
  const [speedPick, setSpeedPick] = useState<number | null>(null);
  const speed = speedPick ?? defaultSpeed;

  const simRef = useRef<SimState>({ time: 0, playing: false, speed: 1 });
  const hudTime = useRef<HTMLSpanElement>(null);
  const hudPhase = useRef<HTMLSpanElement>(null);
  const hudAltitude = useRef<HTMLSpanElement>(null);
  const hudDownrange = useRef<HTMLSpanElement>(null);
  const hudSpeed = useRef<HTMLSpanElement>(null);
  const hudQ = useRef<HTMLSpanElement>(null);
  const hud: HudRefs = { time: hudTime, phase: hudPhase, altitude: hudAltitude, downrange: hudDownrange, speed: hudSpeed, q: hudQ };

  useEffect(() => {
    simRef.current.speed = speed;
  }, [speed]);
  useEffect(() => {
    simRef.current.playing = playing;
  }, [playing]);

  const use3d = started && hasWebgl && !failed;
  const duration = flight?.durationS ?? 1;

  // 2D driver: advances the charts when the 3D stage is not running.
  useEffect(() => {
    if (use3d || !playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const next = Math.min(duration, simRef.current.time + dt * speed);
      simRef.current.time = next;
      setTime(next);
      if (next >= duration) setPlaying(false);
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [use3d, playing, speed, duration]);

  const showCaption = useCallback((text: string) => {
    setCaption(text);
    if (captionTimer.current !== null) window.clearTimeout(captionTimer.current);
    captionTimer.current = window.setTimeout(() => setCaption(null), 3200);
  }, []);
  useEffect(
    () => () => {
      if (captionTimer.current !== null) window.clearTimeout(captionTimer.current);
    },
    []
  );

  const audio = useLaunchSound({
    flight,
    launchHeightM,
    sim: simRef,
    listener: listenerRef,
    active: sound === "model",
    volume,
    windMs: WIND_SPEED_MS[wind],
    readout: soundReadout,
    onCaption: showCaption,
  });

  const onPerformanceDrop = useCallback(() => {
    setQualityPick((q) => {
      if (q !== "standard") setDowngraded(true);
      return "standard";
    });
  }, []);

  const chooseSound = (mode: SoundMode) => {
    if (mode === "model" && !audio.prepare()) {
      showCaption("Sound is not available in this browser.");
      return;
    }
    setSoundMode(mode);
  };

  const onTick = useCallback((t: number, finished: boolean) => {
    setTime(t);
    if (finished) setPlaying(false);
  }, []);

  const reset = useCallback(() => {
    simRef.current.time = 0;
    simRef.current.playing = false;
    setPlaying(false);
    setTime(0);
    setResetSignal((n) => n + 1);
  }, []);

  const launchOrPause = useCallback(() => {
    if (!started && hasWebgl) setStarted(true);
    if (simRef.current.time >= duration) {
      simRef.current.time = 0;
      setTime(0);
      setResetSignal((n) => n + 1);
    }
    setPlaying((p) => !p);
  }, [started, hasWebgl, duration]);

  const seek = useCallback((t: number) => {
    simRef.current.time = t;
    setTime(t);
  }, []);

  const chooseMissile = (id: string) => {
    if (onSelectMissile) onSelectMissile(id);
    else setOwnMissileId(id);
    setVariantPick(null);
    setSpeedPick(null);
    reset();
  };

  const toggleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await el.requestFullscreen?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "SELECT" || tag === "INPUT") return;
    if (e.key === " " || e.key.toLowerCase() === "k") {
      e.preventDefault();
      launchOrPause();
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      reset();
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      seek(Math.max(0, Math.min(duration, simRef.current.time + (e.key === "ArrowRight" ? 1 : -1) * Math.max(1, duration / 60))));
    }
  };

  if (!flight || !variant || !inputs) return null;

  const km = flight.units === "km";
  const cur = sampleFlight(flight, time);
  const documentedLabels = {
    altitude: inputs.altitudeKm ? `Documented max. altitude ${inputs.altitudeKm.value} km` : null,
    range: inputs.rangeKm ? `Documented max. range ${inputs.rangeKm.value} km` : null,
  };
  const btn =
    "inline-flex items-center justify-center gap-1.5 border px-2.5 py-2 font-mono text-[11px] font-semibold transition hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
  const ctlBtn = `${btn} border-line-strong bg-surface text-ink hover:bg-ink hover:text-canvas aria-pressed:border-accent-edge aria-pressed:bg-accent aria-pressed:text-on-accent`;
  const ctlPrimary = `${btn} border-accent-edge bg-accent px-4 text-on-accent hover:bg-accent-hover`;
  const name = missile?.name ?? variant.name;
  const cal = flight.calibration;
  const alignAt = audio.track ? Math.max(0, Math.min(duration, firstLaunchEventTime(audio.track))) : 0;
  const soundNote =
    sound === "model"
      ? "Model sound: synthesised from this flight (thrust, distance, sound travel time, air absorption, Doppler). It is not a recording."
      : sound === "recording" && recording
        ? `Original recording: ${recording.title}. ${recording.publisher}, ${recording.rights_status}. Its launch is lined up with this one; it is a different test seen from a different camera.`
        : recording
          ? `An original recording with the launch's own sound is available: ${recording.title}.`
          : "No openly licensed recording with this missile's own launch sound was located. Model sound works for every missile.";
  const rows: Array<{ k: string; doc: string; model: string }> = [
    { k: "Maximum range", doc: inputs.rangeKm ? `${inputs.rangeKm.value} km` : "Not publicly verified", model: km ? `${(flight.endRangeM / 1000).toFixed(1)} km at segment end` : "Relative" },
    { k: "Maximum altitude", doc: inputs.altitudeKm ? `${inputs.altitudeKm.value} km` : "Not publicly verified", model: km ? `${(flight.apogeeM / 1000).toFixed(1)} km apogee` : "Relative" },
    { k: "Speed", doc: inputs.speedMach ? `Mach ${inputs.speedMach.value}` : "Not publicly verified", model: km ? `Peak Mach ${flight.maxMach.toFixed(2)}` : "Not calibrated" },
    { k: "Length", doc: inputs.lengthM ? `${inputs.lengthM.value.toFixed(2)} m` : "Not publicly verified", model: `${flight.vehicle.lengthM.toFixed(2)} m${inputs.lengthM ? "" : " (class default)"}` },
    { k: "Launch mass", doc: inputs.launchMassKg ? `${inputs.launchMassKg.value} kg` : "Not publicly verified", model: `${Math.round(flight.vehicle.launchMassKg)} kg${inputs.launchMassKg ? "" : " (class default)"}` },
    { k: "Stages", doc: inputs.stagesDocumented ? String(inputs.stages) : "Not publicly verified", model: flight.vehicle.boosterSeparates ? "Booster separates" : "Single airframe, boost then sustain" },
  ];

  return (
    <section ref={rootRef} aria-labelledby={headingId} onKeyDown={onKeyDown} data-theme="stage" className="border-2 border-ink bg-canvas text-ink [&:fullscreen]:overflow-auto">
      <header className="grid grid-cols-1 gap-px border-b-2 border-ink bg-line lg:grid-cols-12">
        <div className="bg-canvas p-5 lg:col-span-7">
          <p className="text-sm text-accent-ink">Launch simulation</p>
          <h2 id={headingId} className="mt-1 font-display text-3xl font-bold leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl">
            Fly the {name}
          </h2>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-ink-2">
            A physics fly-out in real time: standard atmosphere, Mach-dependent drag, burning mass{flight.vehicle.boosterSeparates ? ", booster separation" : ""} and
            round-Earth gravity, {km ? "calibrated to the documented figures below." : "in relative units because no maximum range or altitude is publicly verified."}{" "}
            Speeds, times and pressures are model outputs, not published performance. No target, guidance or intercept is modelled.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px bg-line lg:col-span-5">
          {[
            { k: "System", v: systemName },
            { k: "Launcher", v: variant.launcher_type ?? "Not publicly verified" },
            { k: "Platform", v: PLATFORM_LABEL[inputs.platform] },
            { k: "Launch", v: LAUNCH_MODE_LABEL[inputs.launchMode] },
          ].map((d) => (
            <div key={d.k} className="bg-canvas p-3">
              <dt className="text-[11px] text-ink-3">{d.k}</dt>
              <dd className="mt-1 text-xs leading-snug text-ink">{d.v}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Primary controls: what to fly, launch, reset */}
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-3">
        {missiles.length > 0 && (
          <label className="flex flex-col gap-1 text-[11px] text-ink-3">
            Missile type
            <select value={missileId ?? ""} onChange={(e) => chooseMissile(e.target.value)} className="min-w-[14rem] border border-line-strong bg-surface px-2 py-2 text-sm text-ink">
              {missiles.map((m) => (
                <option key={m.missile_id} value={m.missile_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {variantChoices.length > 1 && (
          <label className="flex flex-col gap-1 text-[11px] text-ink-3">
            Launcher
            <select
              value={variant.variant_id}
              onChange={(e) => {
                setVariantPick(e.target.value);
                reset();
              }}
              className="min-w-[12rem] border border-line-strong bg-surface px-2 py-2 text-sm text-ink"
            >
              {variantChoices.map((v) => (
                <option key={v.variant_id} value={v.variant_id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" onClick={launchOrPause} className={ctlPrimary}>
          {playing ? <Pause size={14} weight="bold" aria-hidden="true" /> : time > 0 && time < duration ? <Play size={14} weight="bold" aria-hidden="true" /> : <RocketLaunch size={14} weight="bold" aria-hidden="true" />}
          {playing ? "Pause" : time > 0 && time < duration ? "Resume" : time >= duration ? "Launch again" : "Launch"}
        </button>
        <button type="button" onClick={reset} className={ctlBtn}>
          <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
          Reset
        </button>
        <button type="button" onClick={toggleFullscreen} className={ctlBtn}>
          <ArrowsOut size={14} weight="bold" aria-hidden="true" />
          Fullscreen
        </button>
        <div className="flex flex-col gap-1">
          <span id={`${headingId}-sound`} className="text-[11px] text-ink-3">
            Sound
          </span>
          <div role="group" aria-labelledby={`${headingId}-sound`} className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={sound === "off"} onClick={() => chooseSound("off")} className={ctlBtn}>
              <SpeakerSlash size={14} weight="bold" aria-hidden="true" />
              Off
            </button>
            <button type="button" aria-pressed={sound === "model"} onClick={() => chooseSound("model")} className={ctlBtn}>
              <Waveform size={14} weight="bold" aria-hidden="true" />
              Model sound
            </button>
            <button type="button" aria-pressed={sound === "recording"} disabled={!recording} onClick={() => chooseSound("recording")} className={ctlBtn}>
              <FilmStrip size={14} weight="bold" aria-hidden="true" />
              Original recording
            </button>
          </div>
        </div>
        {sound !== "off" && (
          <label className="flex flex-col gap-1 text-[11px] text-ink-3">
            Volume
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              aria-valuetext={`${Math.round(volume * 100)} percent`}
              className="h-2 w-28 cursor-pointer accent-[var(--t-accent)]"
            />
          </label>
        )}
        {sound === "recording" && (
          <button type="button" aria-pressed={showRecordingPicture} onClick={() => setShowRecordingPicture((v) => !v)} className={ctlBtn}>
            Show footage
          </button>
        )}
        <p className="w-full max-w-[90ch] text-[11px] leading-relaxed text-ink-3">{soundNote}</p>
      </div>

      {/* Stage */}
      <div className="relative aspect-[4/5] w-full bg-surface-5 sm:aspect-[16/9]">
        {use3d ? (
          <LaunchSimulatorScene
            flight={flight}
            platform={inputs.platform}
            sim={simRef}
            hud={hud}
            cameraMode={camera}
            showTrace={showTrace}
            showSmoke={showSmoke}
            showLabels={showLabels}
            timeOfDay={timeOfDay}
            wind={wind}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            documentedLabels={documentedLabels}
            onTick={onTick}
            onFail={() => setFailed(true)}
            listener={listenerRef}
            quality={quality}
            onPerformanceDrop={onPerformanceDrop}
            airframe={missile?.airframe ?? null}
            />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <p role={failed ? "status" : undefined} className="max-w-[46ch] text-sm leading-relaxed text-ink-2">
              {!hasWebgl
                ? "3D is unavailable in this browser, so the flight runs on the charts below."
                : failed
                  ? "The browser took back the 3D graphics context, so the flight continues on the charts below."
                  : "The 3D launch stage loads only when you open it, so the page stays light until you ask for it."}
            </p>
            {hasWebgl && failed && (
              <button type="button" onClick={() => setFailed(false)} className={`${ctlPrimary} px-5 py-3`}>
                <RocketLaunch size={16} weight="bold" aria-hidden="true" />
                Try 3D again
              </button>
            )}
            {hasWebgl && !failed && (
              <button type="button" onClick={() => setStarted(true)} className={`${ctlPrimary} px-5 py-3`}>
                <RocketLaunch size={16} weight="bold" aria-hidden="true" />
                Open 3D launch stage
              </button>
            )}
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 grid grid-cols-2 gap-px border border-line bg-line font-mono text-[12px] sm:grid-cols-3 xl:grid-cols-6" aria-live="off">
          <Readout label="Time" spanRef={use3d ? hudTime : null} fallback={`T+${time.toFixed(1)} s`} />
          <Readout label="Phase" spanRef={use3d ? hudPhase : null} fallback={time <= 0 ? "On launcher" : time >= duration ? "Segment complete" : PHASE_LABEL[cur.phase] ?? cur.phase} />
          <Readout label="Altitude" spanRef={use3d ? hudAltitude : null} fallback={km ? `${(cur.h / 1000).toFixed(2)} km` : `${Math.round((cur.h / Math.max(1, flight.apogeeM)) * 100)}%`} />
          <Readout label="Ground distance" spanRef={use3d ? hudDownrange : null} fallback={km ? `${(cur.s / 1000).toFixed(2)} km` : `${Math.round((cur.s / Math.max(1, flight.endRangeM)) * 100)}%`} />
          <Readout label="Speed" spanRef={use3d ? hudSpeed : null} fallback={km ? `M ${cur.mach.toFixed(2)} · ${Math.round(cur.v)} m/s` : "Not calibrated"} />
          <Readout label="Dynamic pressure" spanRef={use3d ? hudQ : null} fallback={km ? `${(cur.q / 1000).toFixed(0)} kPa` : "Not calibrated"} />
        </div>
        {sound === "model" && (
          <div className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] space-y-1">
            <p role="status" className={caption ? "w-fit border border-accent-edge bg-accent px-2.5 py-1 text-[12px] font-semibold text-on-accent" : "sr-only"}>
              {caption ?? ""}
            </p>
            <p className="w-fit border border-line bg-canvas/90 px-2.5 py-1 font-mono text-[11px] text-ink">
              <span className="text-ink-3">Model sound · </span>
              <span ref={soundReadout} />
            </p>
          </div>
        )}
        {sound === "recording" && recording && (
          <LaunchRecordingPlayer recording={recording} time={time} playing={playing} speed={speed} volume={volume} alignAt={alignAt} showPicture={showRecordingPicture} />
        )}
      </div>

      {/* Timeline */}
      <div className="flex flex-wrap items-center gap-3 border-y border-line p-3">
        <label htmlFor={`${headingId}-scrub`} className="text-[11px] text-ink-3">
          Flight time
        </label>
        <input
          id={`${headingId}-scrub`}
          type="range"
          min={0}
          max={Math.round(duration * 10)}
          value={Math.round(time * 10)}
          onChange={(e) => seek(Number(e.target.value) / 10)}
          className="h-2 min-w-[10rem] flex-1 cursor-pointer accent-[var(--t-accent)]"
          aria-valuetext={`T plus ${time.toFixed(1)} seconds of ${duration.toFixed(1)}`}
        />
        <span className="font-mono text-[11px] tabular-nums text-ink-2">
          {time.toFixed(1)} / {duration.toFixed(1)} s
        </span>
      </div>

      {/* Secondary controls: playback, view, scene */}
      <div className="grid grid-cols-1 gap-px border-b border-line bg-line md:grid-cols-3">
        <div role="group" aria-label="Playback speed" className="bg-canvas p-3">
          <p className="mb-2 text-[11px] text-ink-3">Playback (1× is real time)</p>
          <div className="flex flex-wrap gap-1">
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeedPick(s)} className={ctlBtn}>
                {s}×
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Camera" className="bg-canvas p-3">
          <p className="mb-2 text-[11px] text-ink-3">Camera{use3d ? "" : " (open the 3D stage to switch)"}</p>
          <div className="flex flex-wrap gap-1">
            {CAMERAS.map((c) => (
              <button key={c.id} type="button" aria-pressed={camera === c.id} disabled={!use3d} onClick={() => setCamera(c.id)} className={ctlBtn}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2 bg-canvas p-3">
          <div role="group" aria-label="Display" className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={showTrace} onClick={() => setShowTrace((v) => !v)} className={ctlBtn}>Path</button>
            <button type="button" aria-pressed={showSmoke} disabled={!use3d} onClick={() => setShowSmoke((v) => !v)} className={ctlBtn}>Smoke</button>
            <button type="button" aria-pressed={showLabels} disabled={!use3d} onClick={() => setShowLabels((v) => !v)} className={ctlBtn}>Labels</button>
          </div>
          <div role="group" aria-label="Time of day" className="flex flex-wrap gap-1">
            {TIMES.map((t) => (
              <button key={t} type="button" aria-pressed={timeOfDay === t} disabled={!use3d} onClick={() => setTimeOfDay(t)} className={ctlBtn}>
                {cap(t)}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Graphics quality" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] text-ink-3">Graphics</span>
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={quality === q}
                disabled={!use3d}
                onClick={() => {
                  setQualityPick(q);
                  setDowngraded(false);
                }}
                className={ctlBtn}
              >
                {cap(q)}
              </button>
            ))}
            {downgraded && <span className="text-[11px] text-ink-3">Switched to Standard to keep the frame rate up</span>}
          </div>
          <div role="group" aria-label="Wind on the smoke trail" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] text-ink-3">Wind</span>
            {WINDS.map((w) => (
              <button key={w} type="button" aria-pressed={wind === w} disabled={!use3d} onClick={() => setWind(w)} className={ctlBtn}>
                {cap(w)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <FlightTelemetry
        flight={flight}
        time={time}
        onSeek={seek}
        documentedAltitudeKm={inputs.altitudeKm?.value ?? null}
        documentedRangeKm={inputs.rangeKm?.value ?? null}
        fileName={`${(missile?.missile_id ?? variant.variant_id).replace(/[^a-z0-9_]/gi, "-")}-model-flight.csv`}
      />

      {/* Events and how the flight was built */}
      <div className="grid grid-cols-1 gap-px border-t border-line bg-line lg:grid-cols-12">
        <div className="bg-canvas p-4 lg:col-span-5">
          <h3 className="text-sm font-semibold text-ink">Flight events</h3>
          <ol className="mt-2 divide-y divide-line border-y border-line">
            {flight.events.map((ev) => {
              const s = sampleFlight(flight, ev.t);
              return (
                <li key={ev.key + ev.t} className="flex items-center justify-between gap-3 py-2">
                  <button type="button" onClick={() => seek(ev.t)} className="text-left text-sm text-ink underline-offset-4 hover:text-accent-ink hover:underline">
                    {ev.label}
                  </button>
                  <span className="shrink-0 text-right font-mono text-[11px] tabular-nums text-ink-3">
                    T+{ev.t.toFixed(1)} s{km ? ` · ${(s.h / 1000).toFixed(1)} km · M ${s.mach.toFixed(1)}` : ""}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-xs text-ink-3">Keys: Space launch or pause, R reset, arrow keys step through the flight.</p>
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink">How the sound is made</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-ink-2">
              <li>Loudness follows the motor: about 0.5 % of the jet&apos;s mechanical power becomes sound (NASA SP-8072), louder behind the missile than ahead of it.</li>
              <li>Pitch follows exhaust speed over nozzle size, so small motors hiss and large ones roar.</li>
              <li>Sound leaves the missile at the speed of sound: the camera hears each moment late, about 3 s per kilometre.</li>
              <li>Air absorbs high frequencies over distance (ISO 9613), so distant launches rumble. Doppler shifts the pitch, and supersonic flight towards the camera arrives as a sonic boom.</li>
              <li>Levels are compressed and limited for safe listening. Model sound is never presented as a recording.</li>
            </ul>
            {recordings.length > 0 && (
              <>
                <h4 className="mt-3 text-xs font-semibold text-ink">Launch clips of this system, checked for their sound</h4>
                <ul className="mt-1 divide-y divide-line border-y border-line">
                  {recordings.map((r) => (
                    <li key={r.recording_id} className="py-2 text-xs leading-relaxed">
                      <a href={r.canonical_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4 hover:text-accent-ink">
                        {r.title}
                      </a>
                      <span className="block text-ink-2">
                        {AUDIO_VERDICT[r.audio]}
                        {r.launch_at_s !== null ? `; launch heard at ${r.launch_at_s.toFixed(2)} s` : ""} · {r.publisher}, {r.rights_status}
                      </span>
                      <span className="block text-ink-3">{r.evidence}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </details>
        </div>
        <details className="group bg-canvas p-4 lg:col-span-7" open>
          <summary className="cursor-pointer text-sm font-semibold text-ink">How this flight was built</summary>
          <table className="mt-3 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line-strong text-ink-3">
                <th scope="col" className="py-1.5 pr-3 font-normal">Figure</th>
                <th scope="col" className="py-1.5 pr-3 font-normal">Documented</th>
                <th scope="col" className="py-1.5 font-normal">Model</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.k} className="border-b border-line">
                  <th scope="row" className="py-1.5 pr-3 font-normal text-ink-2">{r.k}</th>
                  <td className="py-1.5 pr-3 text-ink">{r.doc}</td>
                  <td className="py-1.5 tabular-nums text-ink">{r.model}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-ink-2">
            {cal.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
            <li>
              Model: {flight.controls.vertical ? `vertical launch, pitch-over to ${flight.controls.elevationDeg.toFixed(0)}°` : `launch at ${flight.controls.elevationDeg.toFixed(0)}°`}
              {typeof flight.controls.glideDeg === "number" ? `, programmed glide at ${flight.controls.glideDeg.toFixed(0)}° after apogee` : ", ballistic descent"}; motor
              phases {flight.vehicle.phases.map((p) => `${p.kind} ${p.burnTimeS.toFixed(1)} s`).join(", ")}; {Math.round(flight.vehicle.diameterM * 1000)} mm diameter{inputs.diameterM ? "" : " (scaled class default)"}.
            </li>
          </ul>
        </details>
      </div>
    </section>
  );
}
