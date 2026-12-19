"use client";

import { isPhotoBiome, PHOTO_GROUND, PHOTO_SKY, PHOTO_SOURCE } from "@/domain/photo-environment";
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowsClockwise, ArrowsOut, Crosshair, FilmStrip, Pause, Play, RocketLaunch, SpeakerSlash, Waveform } from "@phosphor-icons/react";
import { sampleFlight, type FlightSolution as SimFlight } from "@/domain/flight-dynamics";
import { firstLaunchEventTime, isRoundSpecificRecording, recordingsForMissile, type ListenerState } from "@/domain/launch-acoustics";
import { buildFlight, flightInputsFor, LAUNCH_MODE_LABEL, PLATFORM_LABEL, PLATFORM_LAUNCH_HEIGHT_M, WIND_SPEED_MS } from "@/domain/launch-simulation";
import type { LaunchAudioKind, LaunchRecordingView, MissileTypeView, VariantRecord } from "@/domain/types";
import { sanitizeExternalUrl } from "@/domain/invariants";
import { useMotionPreference } from "./MotionProvider";
import { mediaPlayback } from "@/application/media-playback";
import { useExclusivePlayback } from "./useExclusivePlayback";
import { FlightTelemetry } from "./FlightTelemetry";
import { LaunchRecordingPlayer } from "./LaunchRecordingPlayer";
import { useLaunchSound, type SoundMode } from "./useLaunchSound";
import type { CameraMode, GraphicsQuality, HudRefs, LaunchEnvironment, SimState, TimeOfDay, WindSetting } from "./LaunchSimulatorScene";
import { describeLauncher, type LauncherView } from "@/domain/launcher-spec";
import { platformLabel, type PlatformRecord } from "@/domain/platform-archetype";
import { aerialTargetTests, interceptPlan, TARGET_SPEED_MS } from "@/domain/intercept-demo";
import { biomeFromEvidence } from "@/domain/site-biome";
import { launchChoreography } from "@/domain/launch-choreography";
import { lowerQuality, QUALITY_ORDER, ultraAvailable } from "@/domain/quality-tier";
import { buildAcousticTrack } from "@/domain/launch-acoustics";
import { fingerprintDistance, FINGERPRINT_THRESHOLD, soundFingerprint, voiceForRound, type MotorVoice } from "@/domain/motor-voice";
import { signatureForFlight } from "@/domain/launch-signature";
import type { MissileTypeView as MissileView } from "@/domain/types";

/** P2-5: the motor voice of a round from its own records (airframe notes, propulsion fact) and flight. */
function voiceOf(m: MissileView | null, flight: SimFlight, fallbackId: string): MotorVoice {
  return voiceForRound(m, flight, fallbackId);
}
import { applyMissileFinish, describeFinish, finishFitsPlatform, NEUTRAL_FINISH_NOTE, SERVICE_LABEL, type ServiceFinishView } from "@/domain/service-finish";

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
const ENVIRONMENTS: Array<{ id: LaunchEnvironment; label: string }> = [
  { id: "proving_ground", label: "Proving ground" },
  { id: "coastal_range", label: "Coastal range" },
  { id: "scrubland", label: "Scrubland" },
  { id: "highland", label: "Highland" },
  { id: "naval_deck", label: "Naval deck" },
  { id: "exhibition_apron", label: "Exhibition apron" },
];
const ENVIRONMENT_SUMMARY: Record<LaunchEnvironment, string> = {
  proving_ground: "proving ground",
  coastal_range: "coastal range",
  scrubland: "scrubland",
  highland: "highland plateau",
  naval_deck: "naval deck",
  exhibition_apron: "exhibition tarmac",
};

/** Realism slice S4: ships launch at sea or off the coast, never from an inland biome (R-13). */
const NAVAL_ENVIRONMENTS: LaunchEnvironment[] = ["naval_deck", "coastal_range"];
const isNavalPlatform = (platform: string) => platform === "inclined_naval" || platform === "vertical_naval";

const PHASE_LABEL: Record<string, string> = { pad: "On launcher", eject: "Ejection", boost: "Boost", sustain: "Sustain", coast: "Coast", glide: "Programmed glide" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NO_RECORDINGS: LaunchRecordingView[] = [];
const NO_FINISHES: ServiceFinishView[] = [];
const NO_CLAIMS: Array<{ claim_id: string; object_value: unknown; review_status?: string }> = [];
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
/** P2-7: Ultra is offered only on desktop-class devices. */
function detectUltra(): boolean {
  try {
    return ultraAvailable({ coarsePointer: window.matchMedia("(pointer: coarse)").matches, cores: navigator.hardwareConcurrency ?? 8, viewportCssWidth: window.innerWidth });
  } catch {
    return false;
  }
}

/** One readout cell. In 3D mode the scene writes its text through spanRef; React renders nothing inside it. */
// P2-14: on a phone the seven readouts filled the top third of the stage; secondary ones are
// shown from the sm breakpoint up so the launcher and the flight stay in view.
function Readout({ label, spanRef, fallback, secondary = false }: { label: string; spanRef: React.RefObject<HTMLSpanElement | null> | null; fallback: string; secondary?: boolean }) {
  return (
    <div className={`${secondary ? "hidden sm:block " : ""}bg-canvas/90 px-2 py-1 sm:px-2.5 sm:py-1.5`}>
      <div className="text-xs text-ink-3">{label}</div>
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
  /** Slice S1: service finishes read from cited photographs of this system (data/seed/service_finishes.json). */
  finishes?: ServiceFinishView[];
  /** Realism slice S3: the system's land-launcher chassis (data/seed/launchers.json), if recorded. */
  launcher?: LauncherView | null;
  /** P2-3: the generic platform archetype where no land-launcher record exists (data/seed/platforms.json). */
  platformRecord?: PlatformRecord | null;
  /** P2-10: the system's claims, to cite recorded tests against aerial targets beside the intercept. */
  claims?: Array<{ claim_id: string; object_value: unknown; review_status?: string }>;
  /** Controlled selection (e.g. from the missile-type exhibit). */
  selectedMissileId?: string | null;
  onSelectMissile?: (missileId: string) => void;
  headingId?: string;
}

/**
 * Interactive, user-operated launch fly-out (illustrative). Physics in domain/flight-dynamics.ts:
 * standard atmosphere, Mach-dependent drag, burning mass, staging, round-Earth gravity, calibrated
 * to documented figures. No seeker, guidance law or engagement is modelled; the optional intercept
 * (P2-10) scripts a generic target onto the fly-out as an illustration.
 */
export function LaunchSimulator({ systemName, variants, missiles = [], recordings = NO_RECORDINGS, finishes = NO_FINISHES, launcher = null, platformRecord = null, claims = NO_CLAIMS, selectedMissileId, onSelectMissile, headingId = "launch-simulation" }: LaunchSimulatorProps) {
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
  // P2-10: fly the plain fly-out, or an illustrative intercept of a scripted target drone.
  const [intercept, setIntercept] = useState(false);
  // P2-4: the browser draws 3D without graphics acceleration; the stage simplifies its scenery.
  const [softwareGl, setSoftwareGl] = useState(false);
  const [showSmoke, setShowSmoke] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  // P3: live thrust, drag and weight arrows on the round, and its shock cone when supersonic.
  const [showForces, setShowForces] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("day");
  const [wind, setWind] = useState<WindSetting>("light");
  const [envPick, setEnvPick] = useState<LaunchEnvironment | null>(null);
  const [recordingPick, setRecordingPick] = useState<string | null>(null);
  // Slice S1: "neutral" or a finish_id; null follows the default (the first cited finish).
  const [finishPick, setFinishPick] = useState<string | null>(null);
  // P3: systems recorded with a fixed launcher can also be shown on an illustrative truck mount.
  const [mountPick, setMountPick] = useState<"recorded" | "vehicle">("recorded");
  const [expandedStage, setExpandedStage] = useState(false);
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
  const canUltra = useSyncExternalStore(emptySubscribe, detectUltra, () => false);
  const qualities = QUALITY_ORDER.filter((q) => q !== "ultra" || canUltra);
  const rootRef = useRef<HTMLDivElement>(null);
  const listenerRef = useRef<ListenerState | null>(null);
  const soundReadout = useRef<HTMLSpanElement>(null);
  const captionTimer = useRef<number | null>(null);

  const inputs = useMemo(() => (variant ? flightInputsFor(variant, missile) : null), [variant, missile]);
  const flight = useMemo(() => (inputs ? buildFlight(inputs) : null), [inputs]);
  const launchHeightM = inputs ? PLATFORM_LAUNCH_HEIGHT_M[inputs.platform] : 3;
  const navalLaunch = isNavalPlatform(inputs?.platform ?? "");
  const envChoices = navalLaunch ? ENVIRONMENTS.filter((e) => NAVAL_ENVIRONMENTS.includes(e.id)) : ENVIRONMENTS.filter((e) => e.id !== "naval_deck");
  // P2-4: the default scenery follows the archive's record of where the system was fired or serves.
  const biomeChoice = useMemo(() => biomeFromEvidence(claims, navalLaunch), [claims, navalLaunch]);
  const environment =
    envPick && envChoices.some((e) => e.id === envPick) ? envPick : biomeChoice.biome;
  const missileRecordings = useMemo(() => recordingsForMissile(recordings, missile?.missile_id ?? null), [recordings, missile]);
  const recording = missileRecordings.find((r) => r.recording_id === recordingPick) ?? missileRecordings[0] ?? null;
  const recordingIsRoundSpecific = recording ? isRoundSpecificRecording(recording, missile?.missile_id ?? null) : false;
  const hasPaintBasis = Boolean(missile?.airframe?.basis.some((b) => b.part === "paint"));
  // Finishes that fit this round and launcher: launcher-only finishes of the system, or ones whose
  // photograph shows this round, photographed on the same kind of platform (ship or land).
  const finishPlatform = inputs?.platform ?? null;
  const landLaunch = finishPlatform === "inclined_land" || finishPlatform === "vertical_land";
  const finishChoices = useMemo(
    () =>
      finishes.filter(
        (f) => (!f.missile || (missile !== null && f.missile_ids.includes(missile.missile_id))) && finishFitsPlatform(f, finishPlatform)
      ),
    [finishes, missile, finishPlatform]
  );
  const canVehicleMount = launcher?.chassis === "fixed";
  const sceneLauncher = useMemo(
    () => (launcher && canVehicleMount && mountPick === "vehicle" ? { ...launcher, chassis: "wheeled" as const, axles: 4, axles_documented: false } : launcher),
    [launcher, canVehicleMount, mountPick]
  );
  const finish = finishPick === "neutral" ? null : (finishChoices.find((f) => f.finish_id === finishPick) ?? finishChoices[0] ?? null);
  const finishedAirframe = useMemo(() => (missile?.airframe ? applyMissileFinish(missile.airframe, finish) : null), [missile, finish]);
  // Sound shares the app-wide playback slot with documentary videos: starting a video elsewhere
  // silences the simulator, and choosing a simulator sound stops any playing video.
  const soundFocus = useExclusivePlayback("simulator-sound");
  const sound: SoundMode = (soundMode === "recording" && !recording) || !soundFocus.isActive ? "off" : soundMode;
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
  const hudLens = useRef<HTMLSpanElement>(null);
  const hud: HudRefs = { time: hudTime, phase: hudPhase, altitude: hudAltitude, downrange: hudDownrange, speed: hudSpeed, q: hudQ, lens: hudLens };

  useEffect(() => {
    let wasMine = mediaPlayback.getActiveId() === soundFocus.id;
    return mediaPlayback.subscribe(() => {
      const isMine = mediaPlayback.getActiveId() === soundFocus.id;
      if (wasMine && !isMine) setSoundMode("off");
      wasMine = isMine;
    });
  }, [soundFocus.id]);

  useEffect(() => {
    simRef.current.speed = speed;
    // Realism v2: with the default speed, the launch itself plays in real time first.
    simRef.current.rampLaunch = speedPick === null;
  }, [speed, speedPick]);
  useEffect(() => {
    simRef.current.playing = playing;
  }, [playing]);

  const use3d = started && hasWebgl && !failed;
  const plan = useMemo(() => (intercept && flight ? interceptPlan(flight, launchHeightM) : null), [intercept, flight, launchHeightM]);
  const targetTests = useMemo(() => aerialTargetTests(claims), [claims]);
  const duration = plan ? plan.endT : flight?.durationS ?? 1;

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

  // P2-5: this round's motor voice, the launch method's machinery and the site's reflections.
  const choreo = useMemo(
    () =>
      inputs
        ? launchChoreography({
            platform: inputs.platform,
            method: (missile?.airframe?.launch.method as Parameters<typeof launchChoreography>[0]["method"]) ?? null,
            chassis: (sceneLauncher?.chassis as Parameters<typeof launchChoreography>[0]["chassis"]) ?? null,
            reducedMotion,
          })
        : null,
    [inputs, missile, sceneLauncher, reducedMotion]
  );
  const voice = useMemo(() => (flight ? voiceOf(missile, flight, systemName) : null), [flight, missile, systemName]);
  // P3: the round's launch signature (flame, smoke and trace look) from the same records.
  const signature = useMemo(
    () => (flight && voice && inputs ? signatureForFlight({ missileId: missile?.missile_id ?? systemName, voice, platform: inputs.platform, flight, airframe: missile?.airframe ?? null }) : null),
    [flight, voice, inputs, missile, systemName]
  );
  const machinery = useMemo(() => (choreo ? { steps: choreo.steps, preLaunchS: choreo.preLaunchS } : null), [choreo]);
  // Sibling rounds of this system whose model sound comes out the same (no documented difference).
  const soundAlikes = useMemo(() => {
    if (!flight || !voice || !missile || !inputs) return [] as string[];
    // P3: compared on what the records distinguish only (the illustrative character left out).
    const mine = soundFingerprint(buildAcousticTrack(flight, launchHeightM, 0.05, null, voice, choreo?.steps ?? []), voice, choreo?.steps ?? [], environment, { character: false });
    return missiles
      .filter((m) => m.missile_id !== missile.missile_id)
      .flatMap((m) => {
        const v = variants.find((x) => m.variant_ids.includes(x.variant_id));
        if (!v) return [];
        const inp = flightInputsFor(v, m);
        if (inp.platform !== inputs.platform) return [];
        const fl = buildFlight(inp);
        const vo = voiceOf(m, fl, m.missile_id);
        const fp = soundFingerprint(buildAcousticTrack(fl, PLATFORM_LAUNCH_HEIGHT_M[inp.platform], 0.05, null, vo, choreo?.steps ?? []), vo, choreo?.steps ?? [], environment, { character: false });
        return fingerprintDistance(mine, fp) < FINGERPRINT_THRESHOLD ? [m.name] : [];
      });
  }, [flight, voice, missile, inputs, missiles, variants, launchHeightM, choreo, environment]);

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
    intercept: plan,
    voice,
    machinery,
    site: environment,
  });

  // P2-7: when the frame rate falls, step down one tier at a time (Ultra, Cinematic, Standard).
  const onPerformanceDrop = useCallback(() => {
    setQualityPick((q) => {
      const cur = q ?? autoQuality;
      const next = lowerQuality(cur);
      if (!next) return cur;
      setDowngraded(true);
      return next;
    });
  }, [autoQuality]);
  // P2-7: a test hook. The frame-rate monitor's decline can be raised by dispatching this event, so
  // the step-down path is tested without a slow device.
  useEffect(() => {
    const on = () => onPerformanceDrop();
    window.addEventListener("atlas:sim-performance-decline", on);
    return () => window.removeEventListener("atlas:sim-performance-decline", on);
  }, [onPerformanceDrop]);

  /** A recording that fails to load gives the playback slot back, so the next request can succeed. */
  const releaseSound = soundFocus.release;
  const onRecordingFailed = useCallback(() => {
    releaseSound();
    setSoundMode("off");
    showCaption("The original recording could not be loaded. Choose it again to retry.");
  }, [releaseSound, showCaption]);

  const chooseSound = (mode: SoundMode) => {
    if (mode === "model" && !audio.prepare()) {
      showCaption("Sound is not available in this browser.");
      return;
    }
    if (mode === "off") soundFocus.release();
    else soundFocus.request();
    setSoundMode(mode);
  };

  // P2-2: true while the 3D stage plays its pre-launch motion; an original recording waits for it.
  const [preLaunch, setPreLaunch] = useState(false);
  const onTick = useCallback((t: number, finished: boolean, pre?: boolean) => {
    setTime(t);
    setPreLaunch(Boolean(pre));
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
    setRecordingPick(null);
    reset();
  };

  const toggleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (typeof el.requestFullscreen === "function") {
        await el.requestFullscreen();
        return;
      }
    } catch {
      // Fall back to fixed expanded layout when browser Fullscreen API is blocked or unavailable.
    }
    setExpandedStage((v) => !v);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "SELECT" || tag === "INPUT") return;
    if (e.key === "Escape" && expandedStage) {
      setExpandedStage(false);
      return;
    }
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
    "inline-flex items-center justify-center gap-1.5 border px-2.5 py-2 font-mono text-xs font-semibold transition hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
  const ctlBtn = `${btn} border-line-strong bg-surface text-ink hover:bg-ink hover:text-canvas aria-pressed:border-accent-edge aria-pressed:bg-accent aria-pressed:text-on-accent`;
  const ctlPrimary = `${btn} border-accent-edge bg-accent px-4 text-on-accent hover:bg-accent-hover`;
  const name = missile?.name ?? variant.name;
  const cal = flight.calibration;
  const alignAt = audio.track ? Math.max(0, Math.min(duration, firstLaunchEventTime(audio.track))) : 0;
  const attributionNote = recording
    ? recordingIsRoundSpecific
      ? "Exact missile round named in source."
      : "System-level clip — exact missile round is not named in source."
    : "";
  const soundNote =
    sound === "model"
      ? `Model sound: synthesised from this flight (thrust, exhaust speed, nozzle size, distance, sound travel time, air absorption, Doppler)${voice ? `, with ${voice.basis.note}` : ""}. Launcher machinery follows the launch method and the echoes follow the ${ENVIRONMENT_SUMMARY[environment]} setting; both are illustrative.${soundAlikes.length > 0 ? ` The records document no difference between this round and ${soundAlikes.join(" and ")}; what sets their sounds apart is an illustrative character (pitch and flutter), not evidence.` : " Its documented size, launch method and motor family give it a timbre of its own (a body ring, length mode and launcher resonance), with an illustrative character on top, so no two rounds sound alike."}${audio.recordingsInUse ? " The roar's texture is cut from two openly licensed recordings of other rockets, a KSR-III launch heard from the ground (KARI, CC BY 3.0) and on-board sounding-rocket footage (NASA Goddard, public domain), then shaped by this flight." : ""} It is not a recording of this missile.`
      : sound === "recording" && recording
        ? `Original recording: ${recording.title}. ${recording.publisher}, ${recording.rights_status}. ${attributionNote} Its launch is lined up with this one; it is a different test seen from a different camera.`
        : recording
          ? `An original recording with the launch's own sound is available: ${recording.title}. ${attributionNote}`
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
    <section
      ref={rootRef}
      aria-labelledby={headingId}
      onKeyDown={onKeyDown}
      data-theme="stage"
      className={`border-2 border-ink bg-canvas text-ink [&:fullscreen]:overflow-auto ${expandedStage ? "fixed inset-0 z-50 overflow-auto p-2" : ""}`}
    >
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
              <dt className="text-xs text-ink-3">{d.k}</dt>
              <dd className="mt-1 text-xs leading-snug text-ink">{d.v}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Primary controls: what to fly, launch, reset */}
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-3">
        {missiles.length > 0 && (
          <label className="flex flex-col gap-1 text-xs text-ink-3">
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
          <label className="flex flex-col gap-1 text-xs text-ink-3">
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
        <button
          type="button"
          aria-pressed={intercept}
          onClick={() => {
            reset();
            setIntercept((v) => !v);
          }}
          className={ctlBtn}
        >
          <Crosshair size={14} weight="bold" aria-hidden="true" />
          Intercept a target
        </button>
        <button type="button" onClick={toggleFullscreen} aria-pressed={expandedStage} className={ctlBtn}>
          <ArrowsOut size={14} weight="bold" aria-hidden="true" />
          {expandedStage ? "Exit expanded" : "Fullscreen"}
        </button>
        <div className="flex flex-col gap-1">
          <span id={`${headingId}-sound`} className="text-xs text-ink-3">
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
          <label className="flex flex-col gap-1 text-xs text-ink-3">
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
        {sound === "recording" && missileRecordings.length > 1 && (
          <label className="flex flex-col gap-1 text-xs text-ink-3">
            Clip
            <select
              value={recording?.recording_id ?? ""}
              onChange={(e) => setRecordingPick(e.target.value)}
              className="max-w-[16rem] border border-line-strong bg-surface px-2 py-2 text-xs text-ink"
            >
              {missileRecordings.map((r) => (
                <option key={r.recording_id} value={r.recording_id}>
                  {r.title} ({isRoundSpecificRecording(r, missile?.missile_id ?? null) ? "round named" : "system-level"})
                </option>
              ))}
            </select>
          </label>
        )}
        {sound === "recording" && (
          <button type="button" aria-pressed={showRecordingPicture} onClick={() => setShowRecordingPicture((v) => !v)} className={ctlBtn}>
            Show footage
          </button>
        )}
        <p className="w-full max-w-[90ch] text-xs leading-relaxed text-ink-3">{soundNote}</p>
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
            showForces={showForces}
            timeOfDay={timeOfDay}
            wind={wind}
            environment={environment}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            documentedLabels={documentedLabels}
            onTick={onTick}
            onFail={() => setFailed(true)}
            listener={listenerRef}
            quality={quality}
            onPerformanceDrop={onPerformanceDrop}
            airframe={finishedAirframe}
            finish={finish}
            launcher={sceneLauncher}
            platformRecord={platformRecord}
            intercept={plan}
            signature={signature}
            onSoftwareRenderer={() => setSoftwareGl(true)}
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
        <div data-sim-hud className="pointer-events-none absolute left-2 top-2 grid grid-cols-2 gap-px sm:left-3 sm:top-3 border border-line bg-line font-mono text-[12px] sm:grid-cols-4 xl:grid-cols-7" aria-live="off">
          <Readout label="Time" spanRef={use3d ? hudTime : null} fallback={`T+${time.toFixed(1)} s`} />
          <Readout label="Phase" spanRef={use3d ? hudPhase : null} fallback={time <= 0 ? "On launcher" : time >= duration ? "Segment complete" : PHASE_LABEL[cur.phase] ?? cur.phase} />
          <Readout label="Altitude" spanRef={use3d ? hudAltitude : null} fallback={km ? `${(cur.h / 1000).toFixed(2)} km` : `${Math.round((cur.h / Math.max(1, flight.apogeeM)) * 100)}%`} />
          <Readout secondary label="Ground distance" spanRef={use3d ? hudDownrange : null} fallback={km ? `${(cur.s / 1000).toFixed(2)} km` : `${Math.round((cur.s / Math.max(1, flight.endRangeM)) * 100)}%`} />
          <Readout label="Speed" spanRef={use3d ? hudSpeed : null} fallback={km ? `M ${cur.mach.toFixed(2)} · ${Math.round(cur.v)} m/s` : "Not calibrated"} />
          <Readout secondary label="Dynamic pressure" spanRef={use3d ? hudQ : null} fallback={km ? `${(cur.q / 1000).toFixed(0)} kPa` : "Not calibrated"} />
          {use3d && <Readout secondary label="Lens (35 mm equiv.)" spanRef={hudLens} fallback="" />}
        </div>
        {/* The status line is always mounted so every sound message is announced, including ones
            raised when the sound is (or has just gone) Off. */}
        <div className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] space-y-1">
          <p role="status" className={caption ? "w-fit border border-accent-edge bg-accent px-2.5 py-1 text-[12px] font-semibold text-on-accent" : "sr-only"}>
            {caption ?? ""}
          </p>
          {sound === "model" && (
            <p className="w-fit border border-line bg-canvas/90 px-2.5 py-1 font-mono text-xs text-ink">
              <span className="text-ink-3">Model sound · </span>
              <span ref={soundReadout} />
            </p>
          )}
        </div>
        {sound === "recording" && recording && (
          <LaunchRecordingPlayer
            recording={recording}
            time={time}
            playing={playing && !preLaunch}
            speed={speed}
            volume={volume}
            alignAt={alignAt}
            showPicture={showRecordingPicture}
            roundSpecific={recordingIsRoundSpecific}
            onFailed={onRecordingFailed}
          />
        )}
      </div>

      {/* Timeline */}
      <div className="flex flex-wrap items-center gap-3 border-y border-line p-3">
        <label htmlFor={`${headingId}-scrub`} className="text-xs text-ink-3">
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
        <span className="font-mono text-xs tabular-nums text-ink-2">
          {time.toFixed(1)} / {duration.toFixed(1)} s
        </span>
      </div>

      {/* Secondary controls: playback, view, scene */}
      <div className="grid grid-cols-1 gap-px border-b border-line bg-line md:grid-cols-3">
        <div role="group" aria-label="Playback speed" className="bg-canvas p-3">
          <p className="mb-2 text-xs text-ink-3">Playback (1× is real time)</p>
          <div className="flex flex-wrap gap-1">
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeedPick(s)} className={ctlBtn}>
                {s}×
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Camera" className="bg-canvas p-3">
          <p className="mb-2 text-xs text-ink-3">Camera{use3d ? "" : " (open the 3D stage to switch)"}</p>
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
            <button type="button" aria-pressed={showForces} disabled={!use3d} onClick={() => setShowForces((v) => !v)} className={ctlBtn} title="Thrust (amber), drag (violet) and weight (white) on the round, and its shock cone above Mach 1">Forces</button>
          </div>
          <div role="group" aria-label="Time of day" className="flex flex-wrap gap-1">
            {TIMES.map((t) => (
              <button key={t} type="button" aria-pressed={timeOfDay === t} disabled={!use3d} onClick={() => setTimeOfDay(t)} className={ctlBtn}>
                {cap(t)}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Graphics quality" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs text-ink-3">Graphics</span>
            {qualities.map((q) => (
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
            {downgraded && <span className="text-xs text-ink-3">Switched to {cap(quality)} to keep the frame rate up</span>}
            {softwareGl && (
              <span data-software-gl="" className="text-xs text-ink-3">
                This browser is drawing 3D without graphics acceleration, so the scenery is simplified (a computed sky instead of the photographed one; no vegetation, crew, wake or ground scans) and drawn at lower resolution.
              </span>
            )}
          </div>
          <div role="group" aria-label="Wind on the smoke trail" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs text-ink-3">Wind</span>
            {WINDS.map((w) => (
              <button key={w} type="button" aria-pressed={wind === w} disabled={!use3d} onClick={() => setWind(w)} className={ctlBtn}>
                {cap(w)}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Representative launch scenery" className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs text-ink-3">Scenery</span>
            {envChoices.map((env) => (
              <button key={env.id} type="button" aria-pressed={environment === env.id} disabled={!use3d} onClick={() => setEnvPick(env.id)} className={ctlBtn}>
                {env.label}
              </button>
            ))}
          </div>
          {finishChoices.length > 0 && (
            <div role="group" aria-label="Service finish" className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs text-ink-3">Finish</span>
              {finishChoices.map((f) => (
                <button key={f.finish_id} type="button" aria-pressed={finish?.finish_id === f.finish_id} disabled={!use3d} onClick={() => setFinishPick(f.finish_id)} className={ctlBtn}>
                  {SERVICE_LABEL[f.service_id]}
                </button>
              ))}
              <button type="button" aria-pressed={finish === null} disabled={!use3d} onClick={() => setFinishPick("neutral")} className={ctlBtn}>
                Neutral museum finish
              </button>
            </div>
          )}
          {canVehicleMount && (
            <div className="space-y-2">
              <div role="group" aria-label="Launcher mount" className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-ink-3">Launcher mount</span>
                <button type="button" aria-pressed={mountPick === "recorded"} disabled={!use3d} onClick={() => setMountPick("recorded")} className={ctlBtn}>
                  Fixed, as recorded
                </button>
                <button type="button" aria-pressed={mountPick === "vehicle"} disabled={!use3d} onClick={() => setMountPick("vehicle")} className={ctlBtn}>
                  Truck-mounted (illustrative)
                </button>
              </div>
              {mountPick === "vehicle" && (
                <p data-mount-note="" className="text-xs leading-relaxed text-ink-3">
                  An illustrative truck mount of the kind used by later mobile modernisations of this missile family. The archive
                  records only the fixed launcher for this system, so this view is not a record of an Indian configuration.
                </p>
              )}
            </div>
          )}
          {signature && (
            <div data-launch-signature={signature.family} className="rounded-[8px] border border-line bg-surface-3 p-3">
              <p className="text-sm font-semibold text-ink">Launch signature: {signature.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{signature.description}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-3">
                {signature.classDefault ? "No record names this round's motor type, so the class default is shown." : `Based on: ${signature.basis}.`} Flame colours, shapes
                and smoke density are an illustrative rendering of that difference, not measurements of this missile&apos;s exhaust. The
                flight-path trace is coloured by phase: boost, sustain, then coast.
              </p>
            </div>
          )}
          <p className="text-xs leading-relaxed text-ink-3">
            Representative {ENVIRONMENT_SUMMARY[environment]} setting (illustrative — not a real site). Exhaust smoke, the
            launch cloud and any ground cloud are modelled from the launch type, not taken from footage. Hatch
            opening, launcher training, canister raising, recoil and backblast follow the launch method; their
            timings are illustrative, not published figures for this system. The sky
            and the ground around the launcher are generic CC0 photographs from{" "}
            <a href={PHOTO_SOURCE.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {PHOTO_SOURCE.publisher}
            </a>
            {" "}(a {PHOTO_SKY[timeOfDay].name} sky
            {isPhotoBiome(environment) ? <>, {PHOTO_GROUND[environment].name} ground</> : null}), not of any launch site.{" "}
            {environment === biomeChoice.biome && !navalLaunch ? (
              <span data-biome-basis="">
                Default scenery chosen from {biomeChoice.claimIds.length > 0 ? <>the archive&apos;s record of {biomeChoice.why} (claim{biomeChoice.claimIds.length > 1 ? "s" : ""} {biomeChoice.claimIds.join(", ")}); the scene is generic, not that place.</> : <>{biomeChoice.why}.</>}{" "}
              </span>
            ) : null}
            {landLaunch ? "The command post, radar vehicle, generator, mast and crew are generic site furniture, not this system's equipment or people; the crew stand at least 40 m from the launcher. " : null}
            {finish ? (
              <>
                {describeFinish(finish)}, read from{" "}
                {finish.photos.map((p, i) => (
                  <React.Fragment key={p.media_id}>
                    {i > 0 ? " and " : ""}
                    {p.canonical_url ? (
                      <a href={p.canonical_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{p.title}</a>
                    ) : (
                      p.title
                    )}{" "}
                    ({p.licence_label})
                  </React.Fragment>
                ))}
                .{finish.launcher.pattern === "disruptive" ? " Pattern shapes are representative; the colours are read from the photograph." : ""}{" "}
                {finish.missile ? "Missile paint as seen in the photograph." : hasPaintBasis ? "Missile paint from its own cited photograph." : "Missile in a neutral exhibition finish."}{" "}
                {finish.not_shown}
              </>
            ) : (
              <>
                {hasPaintBasis ? "Exterior finish references documented photography." : "Neutral exhibition finish (missile paint scheme not individually cited)."}{" "}
                {finishChoices.length > 0 ? "Launcher in the neutral museum finish (the cited service finish is switched off)." : NEUTRAL_FINISH_NOTE}
              </>
            )}
            {landLaunch ? (
              launcher ? (
                <>
                  {" "}Launcher: {describeLauncher(launcher)},{" "}
                  {launcher.photos.length > 0 && finish && launcher.photos.every((p) => finish.photos.some((fp) => fp.media_id === p.media_id)) ? (
                    <>read from the same photograph{launcher.axles_documented === false ? " (axle count not documented)" : ""}; procedural shape.</>
                  ) : launcher.photos.length > 0 ? (
                    <>
                      read from{" "}
                      {launcher.photos.map((p, i) => (
                        <React.Fragment key={p.media_id}>
                          {i > 0 ? " and " : ""}
                          {p.canonical_url ? (
                            <a href={p.canonical_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{p.title}</a>
                          ) : (
                            p.title
                          )}
                        </React.Fragment>
                      ))}
                      {launcher.axles_documented === false ? " (axle count not documented)" : ""}; procedural shape.
                    </>
                  ) : (
                    <>as named by the launcher record{launcher.axles_documented === false ? " (axle count not documented)" : ""}; procedural shape.</>
                  )}
                </>
              ) : (
                " Launcher: generic vehicle (no photographed chassis recorded for this system)."
              )
            ) : inputs ? (
              <span data-platform-basis="">
                {" "}Platform: {platformLabel(inputs.platform, launcher, platformRecord).shape} ({platformLabel(inputs.platform, launcher, platformRecord).basis}).
              </span>
            ) : null}
            {plan ? (
              <span data-intercept-note="">
                {" "}Intercept (illustrative): a generic jet target drone, flown straight and level at a representative {TARGET_SPEED_MS} m/s, is scripted to meet the missile at a point on this fly-out (about 70% of the climb to its highest point). No seeker, guidance law, fuze, warhead, kill probability or engagement envelope is modelled; the burst, fragments and falling debris are visual effects, not a record of any test.{" "}
                {targetTests.length > 0
                  ? <>The archive records {targetTests.length > 1 ? "tests" : "a test"} of this system against aerial targets (claim{targetTests.length > 1 ? "s" : ""} {targetTests.map((c) => c.claim_id).join(", ")}).</>
                  : "The archive holds no record of a test of this system against an aerial target."}
              </span>
            ) : null}
            {missile?.airframe_unpublished ? ` The flying shape is class-typical, not the ${missile.name}'s: ${missile.airframe_unpublished.reason}` : ""}
            {missile?.airframe?.launch.method === "canister" && (inputs?.platform === "vertical_land" || inputs?.platform === "inclined_land")
              ? " The canister cover and its dust are a representative illustration: the cover is shown settling beside the launcher, not a documented fragment pattern."
              : ""}
          </p>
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
                  <span className="shrink-0 text-right font-mono text-xs tabular-nums text-ink-3">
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
                  {recordings.map((r) => {
                    const safeRecUrl = sanitizeExternalUrl(r.canonical_url);
                    return (
                    <li key={r.recording_id} className="py-2 text-xs leading-relaxed">
                      {safeRecUrl ? (
                        <a href={safeRecUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4 hover:text-accent-ink">
                          {r.title}
                        </a>
                      ) : (
                        <span className="font-semibold text-ink">{r.title}</span>
                      )}
                      <span className="block text-ink-2">
                        {AUDIO_VERDICT[r.audio]} ({r.missile_ids.length > 0 ? "exact round named" : "system-level clip"})
                        {r.launch_at_s !== null ? `; launch heard at ${r.launch_at_s.toFixed(2)} s` : ""} · {r.publisher}, {r.rights_status}
                      </span>
                      <span className="block text-ink-3">{r.evidence}</span>
                    </li>
                    );
                  })}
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
