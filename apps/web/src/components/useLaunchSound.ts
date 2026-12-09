"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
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
import { LaunchAudioEngine, type TransientKind } from "./launch-audio-engine";

export type SoundMode = "off" | "model" | "recording";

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
}

/**
 * Drives the model sound: each animation frame it solves what the camera hears at the current
 * simulation time (domain/launch-acoustics.ts) and hands it to the Web Audio engine. The engine
 * exists only after prepare() runs inside a click, as browsers require.
 */
export function useLaunchSound({ flight, launchHeightM, sim, listener, active, volume, windMs, readout, onCaption, intercept = null }: LaunchSoundOptions) {
  const engineRef = useRef<LaunchAudioEngine | null>(null);
  const activeRef = useRef(active);
  const volumeRef = useRef(volume);
  const track = useMemo(() => (flight ? buildAcousticTrack(flight, launchHeightM, 0.05, intercept) : null), [flight, launchHeightM, intercept]);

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
    const scratch: Arrival[] = [];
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
      const frame = soundFrame(track, L, t, windMs, scratch);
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
            if (ev.kind !== "burnout") {
              const lv = transientLevel(ev, L);
              engine.trigger(ev.kind as TransientKind, lv.gain, lv.cutoffHz, lv.pan);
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
  }, [active, track, windMs, launchHeightM, sim, listener, readout, onCaption]);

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

  return { prepare, track };
}
