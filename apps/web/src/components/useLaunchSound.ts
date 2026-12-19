"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FlightSolution } from "@/domain/flight-dynamics";
import {
  buildAcousticTrack,
  defaultListener,
  eventArrivalTime,
  machWaveArrivals,
  machWaveGain,
  soundFrame,
  transientLevel,
  type Arrival,
  type ListenerState,
  type MachWaveArrival,
} from "@/domain/launch-acoustics";
import type { SimState } from "./LaunchSimulatorScene";
import { LaunchAudioEngine, type SiteAcoustics, type TransientKind } from "./launch-audio-engine";
import type { MotorVoice } from "@/domain/motor-voice";

/** P2-5: which engine sound plays for each heard event. */
const EVENT_SOUND: Record<string, TransientKind | null> = {
  eject_cold: "eject_cold",
  eject_soft: "eject_soft",
  ignition: "ignition",
  separation: "separation",
  intercept: "intercept",
  second_ignition: "second_ignition",
  rail_release: "rail",
  cover_pop: "cover",
  burnout: null,
};

export type SoundMode = "off" | "model" | "recording";

/** P2-5: generic rocket-motor recordings the model sound is built from (see docs/research/SIM_SOUND_SOURCES.csv). */
export const SOUND_RECORDINGS = {
  ground: "/simulator/sound/roar-ground-ksr3.wav",
  onboard: "/simulator/sound/roar-onboard-nasa.wav",
} as const;

const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10_000 ? 2 : 1)} km`);

export interface LaunchSoundOptions {
  flight: FlightSolution | null;
  launchHeightM: number;
  sim: React.MutableRefObject<SimState>;
  /** Camera position published by the 3D stage; the launcher viewpoint is used until it reports. */
  listener: React.MutableRefObject<ListenerState | null>;
  /** True while "Model sound" is selected. */
  active: boolean;
  volume: number;
  windMs: number;
  /** Receives the distance and delay readout as text, about ten times a second. */
  readout: React.RefObject<HTMLSpanElement | null>;
  /** Announces a heard event (ignition, separation, sonic boom). */
  onCaption: (text: string) => void;
  /** P2-10: an illustrative intercept; the motor falls silent there and the burst is heard. */
  intercept?: { tHit: number; hit: [number, number, number] } | null;
  /** P2-5: this round's motor voice (motor type, sustain character, noise seed). */
  voice?: MotorVoice | null;
  /** P2-5: the launch method's machinery (P2-2 choreography steps) and its pre-launch length. */
  machinery?: { steps: readonly string[]; preLaunchS: number } | null;
  /** P2-5: the site, for its reflections. */
  site?: SiteAcoustics;
}

/**
 * Drives the model sound: each animation frame it solves what the camera hears at the current
 * simulation time (domain/launch-acoustics.ts) and hands it to the Web Audio engine. The engine
 * exists only after prepare() runs inside a click, as browsers require.
 */
export function useLaunchSound({ flight, launchHeightM, sim, listener, active, volume, windMs, readout, onCaption, intercept = null, voice = null, machinery = null, site = "proving_ground" }: LaunchSoundOptions) {
  const engineRef = useRef<LaunchAudioEngine | null>(null);
  // P2-5: true once the generic motor recordings are loaded and the roar is built from them.
  const [recordingsInUse, setRecordingsInUse] = useState(false);
  const activeRef = useRef(active);
  const volumeRef = useRef(volume);
  const steps = machinery?.steps;
  const track = useMemo(() => (flight ? buildAcousticTrack(flight, launchHeightM, 0.05, intercept, voice, steps ?? []) : null), [flight, launchHeightM, intercept, voice, steps]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    volumeRef.current = volume;
    engineRef.current?.setVolume(volume);
  }, [volume]);

  /** Creates or wakes the audio engine. Call from a click handler; returns false when audio is unavailable. */
  const prepare = useCallback((): boolean => {
    try {
      engineRef.current ??= new LaunchAudioEngine();
      engineRef.current.setVolume(volumeRef.current);
      engineRef.current.resume();
      void engineRef.current.loadRecordings(SOUND_RECORDINGS.ground, SOUND_RECORDINGS.onboard).then((ok) => setRecordingsInUse(ok));
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!active || !engine || !track) {
      engine?.setActive(false);
      return;
    }
    engine.resume();
    if (voice) engine.setVoice(voice.seed);
    engine.setTimbre(voice?.timbre ?? null);
    engine.setSite(site);
    const scratch: Arrival[] = [];
    let prevPre = sim.current.pre ?? 0;
    const fallback = defaultListener(track.lengthM, launchHeightM);
    let prevT = sim.current.time;
    let raf = 0;
    let lastReadout = 0;
    let boomKey = "";
    let booms: MachWaveArrival[] = [];

    const step = (now: number) => {
      const st = sim.current;
      const t = st.time;
      const L = listener.current ?? fallback;
      const frame = soundFrame(track, L, t, windMs, scratch, voice);
      engine.update(frame);
      engine.setActive(st.playing);

      // Mach-wave arrival times depend only on where the camera is; recompute when it moves.
      const key = L.attached ? "attached" : `${Math.round(L.x / 10)}:${Math.round(L.y / 10)}:${Math.round(L.z / 10)}`;
      if (key !== boomKey) {
        boomKey = key;
        booms = L.attached ? [] : machWaveArrivals(track, L);
      }

      // One-shot sounds fire when their sound reaches the camera (not on large scrubs).
      if (st.playing && t > prevT && t - prevT < 0.75) {
        for (const ev of track.events) {
          const heardAt = eventArrivalTime(ev, L);
          if (prevT < heardAt && heardAt <= t) {
            const kind = EVENT_SOUND[ev.kind] ?? null;
            if (kind) {
              const lv = transientLevel(ev, L);
              engine.trigger(kind, lv.gain, lv.cutoffHz, lv.pan);
            }
            const late = heardAt - ev.t;
            onCaption(`${ev.label}${L.attached || late < 0.05 ? "" : `, heard ${late.toFixed(1)} s after it happened`}`);
          }
        }
        for (const b of booms) {
          if (prevT < b.t && b.t <= t) {
            engine.trigger("boom", machWaveGain(track, b), 18_000, 0);
            onCaption(`Sonic boom: the Mach wave from Mach ${b.mach.toFixed(1)} flight reaches the camera`);
          }
        }
      }
      prevT = t;

      // P2-5: the launcher's machinery as the pre-launch motion starts (hydraulics, a hatch).
      const pre = st.pre ?? 0;
      if (st.playing && machinery && prevPre <= 0 && pre > 0) {
        const hydraulic = machinery.steps.includes("erect_canisters") || machinery.steps.includes("train_launcher");
        const hatch = machinery.steps.includes("open_cell_hatch");
        const at = { kind: "ignition" as const, t: 0, x: 0, y: launchHeightM, powerLevelDb: 112, label: "" };
        const lv = transientLevel(at, L);
        if (hydraulic) {
          engine.trigger("hydraulic", lv.gain, lv.cutoffHz, lv.pan);
          onCaption(machinery.steps.includes("erect_canisters") ? "Hydraulics raise the canisters (illustrative)" : "The launcher trains onto the bearing (illustrative)");
        }
        if (hatch) {
          engine.trigger("hatch", lv.gain, lv.cutoffHz, lv.pan);
          onCaption("The cell hatch opens (illustrative)");
        }
      }
      prevPre = pre;

      if (now - lastReadout > 100 && readout.current) {
        lastReadout = now;
        readout.current.textContent =
          frame.distanceM === null
            ? t <= 0
              ? "Waiting for launch"
              : "No motor sound reaching the camera"
            : L.attached
              ? `Riding with the missile, ${fmtDistance(frame.distanceM)} from the nozzle`
              : `${fmtDistance(frame.distanceM)} away, heard ${Math.max(0, frame.delayS ?? 0).toFixed(1)} s late${frame.doppler !== null && Math.abs(frame.doppler - 1) > 0.03 ? `, pitch ×${frame.doppler.toFixed(2)}` : ""}`;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      engine.setActive(false);
    };
  }, [active, track, windMs, launchHeightM, sim, listener, readout, onCaption, voice, site, machinery]);

  // Stop the audio clock in background tabs.
  useEffect(() => {
    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden) engine.suspend();
      else if (activeRef.current) engine.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(
    () => () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    },
    []
  );

  return { prepare, track, recordingsInUse };
}
