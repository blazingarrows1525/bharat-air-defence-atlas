import { describe, expect, it } from "vitest";
import { groundCloudApplies, GROUND_CLOUD_MAX_IGNITION_M } from "../../src/domain/launch-scenery";

/** Slice S5: only land launches whose motor lights near the ground throw a ground-hugging cloud. */
describe("Slice S5: ground cloud", () => {
  it("applies to hot land launches that ignite on or near the launcher", () => {
    expect(groundCloudApplies("inclined_land", 3)).toBe(true);
    expect(groundCloudApplies("vertical_land", 12)).toBe(true);
  });

  it("does not apply when a cold-launched round lights higher up", () => {
    expect(groundCloudApplies("vertical_land", GROUND_CLOUD_MAX_IGNITION_M + 10)).toBe(false);
  });

  it("never applies at sea or to a shoulder-fired tube", () => {
    expect(groundCloudApplies("vertical_naval", 2)).toBe(false);
    expect(groundCloudApplies("inclined_naval", 2)).toBe(false);
    expect(groundCloudApplies("shoulder", 1.5)).toBe(false);
  });
});
