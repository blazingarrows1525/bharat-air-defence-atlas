/**
 * Application-wide playback focus (F14).
 *
 * Rule: at most one source of recorded or simulated sound is active anywhere in the app. A player
 * asks for the slot when the visitor starts it; whoever held the slot loses it at once. Players
 * render their live element (video, iframe, simulator sound) only while they hold the slot, so
 * losing it unmounts the old player and its playback stops. The latest request always wins.
 *
 * The store is a module singleton, so it survives client-side route changes; players release the
 * slot when they unmount.
 */

export type PlaybackKind = "native-video" | "youtube-iframe" | "museum-embed" | "simulator-sound";

export interface PlaybackSlot {
  /** Player instance id. */
  id: string;
  kind: PlaybackKind;
  /** Increases with every request, so rapid clicks resolve to the most recent one. */
  token: number;
}

type Listener = () => void;

export class MediaPlaybackCoordinator {
  private active: PlaybackSlot | null = null;
  private token = 0;
  private readonly listeners = new Set<Listener>();

  /** The player that holds the slot, if any. */
  getActive(): PlaybackSlot | null {
    return this.active;
  }

  getActiveId(): string | null {
    return this.active?.id ?? null;
  }

  isActive(id: string): boolean {
    return this.active?.id === id;
  }

  /** Give the slot to `id`. Any other holder loses it immediately. */
  request(id: string, kind: PlaybackKind): PlaybackSlot {
    this.token += 1;
    this.active = { id, kind, token: this.token };
    this.emit();
    return this.active;
  }

  /** Free the slot if `id` holds it. A stale release from a player that already lost it does nothing. */
  release(id: string): void {
    if (this.active?.id !== id) return;
    this.active = null;
    this.emit();
  }

  /** Free the slot whoever holds it (used by tests and route-level cleanup). */
  releaseAll(): void {
    if (!this.active) return;
    this.active = null;
    this.emit();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

export const mediaPlayback = new MediaPlaybackCoordinator();
