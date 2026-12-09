import { describe, expect, it } from "vitest";
import { LAUNCH_RAMP_S, LAUNCH_REAL_TIME_S, playbackRate } from "../../src/domain/launch-playback";

/** Realism v2: the launch plays in real time, then eases up to the default speed. */
describe("Launch playback pacing", () => {
  const ign = 1.2;
  it("plays the first seconds after ignition in real time when the speed is the default", () => {
    expect(playbackRate(4, 0, ign, true)).toBe(1);
    expect(playbackRate(4, ign + LAUNCH_REAL_TIME_S - 0.01, ign, true)).toBe(1);
  });
  it("eases up to the default speed and stays there", () => {
    const mid = playbackRate(4, ign + LAUNCH_REAL_TIME_S + LAUNCH_RAMP_S / 2, ign, true);
    expect(mid).toBeGreaterThan(1);
    expect(mid).toBeLessThan(4);
    expect(playbackRate(4, ign + LAUNCH_REAL_TIME_S + LAUNCH_RAMP_S, ign, true)).toBe(4);
    expect(playbackRate(4, 120, ign, true)).toBe(4);
  });
  it("honours a speed the reader picked, and never speeds up slow motion", () => {
    expect(playbackRate(8, 0.5, ign, false)).toBe(8);
    expect(playbackRate(0.25, 0.5, ign, true)).toBe(0.25);
    expect(playbackRate(1, 0.5, ign, true)).toBe(1);
  });
});
