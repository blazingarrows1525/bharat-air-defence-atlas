"use client";

import { useCallback, useEffect, useId, useSyncExternalStore } from "react";
import { mediaPlayback, type PlaybackKind } from "@/application/media-playback";

const subscribe = (listener: () => void) => mediaPlayback.subscribe(listener);
const activeId = () => mediaPlayback.getActiveId();
const serverActiveId = () => null;

export interface ExclusivePlayback {
  /** This player's id in the playback coordinator. */
  id: string;
  /** True while this player holds the app-wide playback slot. */
  isActive: boolean;
  /** Take the slot; whichever player held it stops. */
  request: () => void;
  /** Give the slot back (no-op if another player already took it). */
  release: () => void;
}

/**
 * Joins a player to the app-wide playback focus. Render the live player only while `isActive`;
 * the slot is released automatically when the component unmounts (route change, card removed).
 */
export function useExclusivePlayback(kind: PlaybackKind): ExclusivePlayback {
  const id = `${kind}:${useId()}`;
  const active = useSyncExternalStore(subscribe, activeId, serverActiveId);
  const request = useCallback(() => {
    mediaPlayback.request(id, kind);
  }, [id, kind]);
  const release = useCallback(() => {
    mediaPlayback.release(id);
  }, [id]);
  useEffect(() => () => mediaPlayback.release(id), [id]);
  return { id, isActive: active === id, request, release };
}
