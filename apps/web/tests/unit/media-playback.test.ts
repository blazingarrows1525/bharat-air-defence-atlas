import { describe, expect, it } from "vitest";
import { MediaPlaybackCoordinator } from "../../src/application/media-playback";

describe("Slice F14: app-wide single-player playback", () => {
  it("gives the slot to the latest request and takes it from the previous holder", () => {
    const c = new MediaPlaybackCoordinator();
    c.request("a", "native-video");
    expect(c.isActive("a")).toBe(true);
    c.request("b", "youtube-iframe");
    expect(c.isActive("a")).toBe(false);
    expect(c.getActive()).toMatchObject({ id: "b", kind: "youtube-iframe" });
  });

  it("resolves rapid requests to the most recent one", () => {
    const c = new MediaPlaybackCoordinator();
    const tokens = ["a", "b", "c"].map((id) => c.request(id, "youtube-iframe").token);
    expect(tokens).toEqual([...tokens].sort((x, y) => x - y));
    expect(c.getActiveId()).toBe("c");
  });

  it("ignores a stale release from a player that already lost the slot", () => {
    const c = new MediaPlaybackCoordinator();
    c.request("a", "native-video");
    c.request("b", "native-video");
    c.release("a");
    expect(c.getActiveId()).toBe("b");
    c.release("b");
    expect(c.getActiveId()).toBeNull();
  });

  it("notifies subscribers on every change and stops after unsubscribe", () => {
    const c = new MediaPlaybackCoordinator();
    const seen: Array<string | null> = [];
    const stop = c.subscribe(() => seen.push(c.getActiveId()));
    c.request("a", "simulator-sound");
    c.request("b", "museum-embed");
    c.release("b");
    c.release("b");
    stop();
    c.request("c", "native-video");
    expect(seen).toEqual(["a", "b", null]);
  });

  it("lets simulator sound and a documentary video exclude each other", () => {
    const c = new MediaPlaybackCoordinator();
    c.request("sim", "simulator-sound");
    c.request("clip", "youtube-iframe");
    expect(c.isActive("sim")).toBe(false);
    c.request("sim", "simulator-sound");
    expect(c.isActive("clip")).toBe(false);
  });
});
