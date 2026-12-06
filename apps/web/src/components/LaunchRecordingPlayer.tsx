"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LaunchRecordingView } from "@/domain/types";

export interface LaunchRecordingPlayerProps {
  recording: LaunchRecordingView;
  /** Simulation time, s. */
  time: number;
  playing: boolean;
  speed: number;
  volume: number;
  /** Simulation time of the first launch sound; the recording's launch is lined up with it. */
  alignAt: number;
  showPicture: boolean;
  /** False when the source names only the parent system rather than this specific missile round. */
  roundSpecific?: boolean;
  /** Called once when the clip cannot be loaded, so the simulator can give up the playback slot. */
  onFailed?: () => void;
}

/**
 * Plays an openly licensed launch clip with its own sound, lined up so the recorded launch is
 * heard when the simulated launch happens. Follows play, pause, scrubbing and speed (up to 4×).
 */
export function LaunchRecordingPlayer({ recording, time, playing, speed, volume, alignAt, showPicture, roundSpecific = true, onFailed }: LaunchRecordingPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const launchAt = recording.launch_at_s ?? 0;
  const tooFast = speed > 4;

  useEffect(() => {
    const v = ref.current;
    if (!v || failed) return;
    v.volume = Math.min(1, Math.max(0, volume));
    const rate = Math.min(4, Math.max(0.25, speed));
    if (v.playbackRate !== rate) v.playbackRate = rate;
    const duration = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : Number.POSITIVE_INFINITY;
    const target = launchAt + (time - alignAt);
    const inside = target >= 0 && target < duration - 0.05;
    if (!playing || !inside || tooFast) {
      if (!v.paused) v.pause();
      const park = Math.max(0, Math.min(target, Number.isFinite(duration) ? duration - 0.05 : target));
      if (v.readyState >= 1 && Math.abs(v.currentTime - park) > 0.3) v.currentTime = park;
      return;
    }
    if (Math.abs(v.currentTime - target) > 0.35) v.currentTime = target;
    if (v.paused) void v.play().catch(() => undefined);
  }, [time, playing, speed, volume, launchAt, alignAt, tooFast, failed]);

  useEffect(() => {
    const v = ref.current;
    return () => v?.pause();
  }, []);

  return (
    <figure className="absolute bottom-3 right-3 w-[48%] max-w-[22rem] border-2 border-ink bg-canvas text-ink sm:w-[36%]">
      <video
        ref={ref}
        src={recording.video_file_url}
        preload="auto"
        playsInline
        poster={recording.thumbnail_url ?? undefined}
        onError={() => {
          setFailed(true);
          onFailed?.();
        }}
        aria-label={`Original recording with sound: ${recording.title}`}
        className={showPicture ? "block aspect-video w-full bg-ink object-cover" : "sr-only"}
      />
      <figcaption className="space-y-0.5 px-2 py-1.5 text-xs leading-snug">
        <span className="block font-semibold">
          {roundSpecific
            ? "Original recording, natural sound · Exact round named"
            : "Original recording, natural sound · System-level clip"}
        </span>
        <span className="block text-ink-2">
          {recording.publisher} · {recording.licence_label}
        </span>
        {failed ? (
          <span className="block text-accent-ink">The clip could not be loaded from Wikimedia Commons.</span>
        ) : tooFast ? (
          <span className="block text-ink-3">Paused above 4× playback.</span>
        ) : (
          <span className="block text-ink-3">
            {roundSpecific
              ? "A different test of this round, lined up with this launch."
              : "Source does not name the exact round; lined up with launch onset."}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
