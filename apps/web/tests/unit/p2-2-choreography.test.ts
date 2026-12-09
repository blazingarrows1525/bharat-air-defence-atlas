import { describe, expect, it } from "vitest";
import { launchChoreography, prelaunchProgress, type ChoreographyStep } from "../../src/domain/launch-choreography";

/** P2-2: each launch method and platform has its own sequence. */
describe("P2-2 launch choreography", () => {
  const cases: Array<[string, Parameters<typeof launchChoreography>[0], ChoreographyStep[], number]> = [
    ["ship vertical cell (Barak-8, Shtil)", { platform: "vertical_naval", method: "canister" }, ["open_cell_hatch", "uptake_efflux"], 1.2],
    ["ship twin-arm launcher (M-1 Volna, Osa-M)", { platform: "inclined_naval", method: "twin_arm" }, ["train_launcher"], 2.5],
    ["land TEL with canisters (S-400)", { platform: "vertical_land", method: "canister", chassis: "semi_trailer" }, ["erect_canisters", "cover_off"], 3.0],
    ["fixed vertical pedestal", { platform: "vertical_land", method: "canister", chassis: "fixed" }, ["cover_off"], 0],
    ["inclined rail (Akash)", { platform: "inclined_land", method: "rail" }, ["rail_recoil"], 0],
    ["inclined canister (SPYDER)", { platform: "inclined_land", method: "canister" }, ["rail_recoil", "cover_off"], 0],
    ["shoulder tube (VSHORADS, Igla)", { platform: "shoulder", method: "tube" }, ["backblast"], 0],
  ];

  it.each(cases)("%s", (_name, input, steps, pre) => {
    const c = launchChoreography(input);
    expect(c.steps).toEqual(steps);
    expect(c.preLaunchS).toBe(pre);
    expect(c.preLabel === null).toBe(pre === 0);
  });

  it("the six launch methods produce six distinct sequences", () => {
    const keys = new Set(
      [
        { platform: "vertical_naval", method: "vls_cell" },
        { platform: "inclined_naval", method: "twin_arm" },
        { platform: "vertical_land", method: "vertical", chassis: "wheeled" },
        { platform: "inclined_land", method: "rail" },
        { platform: "inclined_land", method: "canister" },
        { platform: "shoulder", method: "tube" },
      ].map((i) => launchChoreography(i as Parameters<typeof launchChoreography>[0]).steps.join("+"))
    );
    expect(keys.size).toBe(6);
  });

  it("reduced motion removes the pre-launch phase but keeps the launch events", () => {
    const c = launchChoreography({ platform: "vertical_naval", method: "canister", reducedMotion: true });
    expect(c.preLaunchS).toBe(0);
    expect(c.preLabel).toBeNull();
    expect(c.steps).toContain("uptake_efflux");
  });

  it("pre-launch progress eases from 0 to 1", () => {
    expect(prelaunchProgress(0, 2)).toBe(0);
    expect(prelaunchProgress(1, 2)).toBeCloseTo(0.5, 6);
    expect(prelaunchProgress(5, 2)).toBe(1);
    expect(prelaunchProgress(0, 0)).toBe(1);
  });
});
