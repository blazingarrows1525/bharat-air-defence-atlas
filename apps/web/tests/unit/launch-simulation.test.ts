import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFlight,
  classifyLaunchPlatform,
  flightInputsFor,
  launchModeFor,
  PLATFORM_LAUNCH_ELEVATION_DEG,
} from "@/domain/launch-simulation";
import type { MissileTypeView, VariantRecord } from "@/domain/types";

const seed = path.resolve(__dirname, "../../../../data/seed");
const catalog = JSON.parse(fs.readFileSync(path.join(seed, "systems.json"), "utf8")) as { variants: VariantRecord[] };
const missiles = (JSON.parse(fs.readFileSync(path.join(seed, "missiles.json"), "utf8")) as { missiles: MissileTypeView[] }).missiles.map(
  (m) => ({ ...m, facts: m.facts.map((f) => ({ ...f, source: null })) })
);
const variant = (id: string) => catalog.variants.find((v) => v.variant_id === id)!;
const missile = (id: string) => missiles.find((m) => m.missile_id === id)!;

describe("classifyLaunchPlatform", () => {
  it.each([
    ["Mobile Vertical Cold-Launch Transporter Erector Launcher", "vertical_land"],
    ["Shipborne / Static Vertical Launching System (VLS)", "vertical_naval"],
    ["Quad 4-Round Trainable Shipboard Launcher", "inclined_naval"],
    ["High-mobility wheeled/tracked mobile launcher", "inclined_land"],
    ["Shoulder-Launched VSHORAD Gripstock Assembly", "shoulder"],
    ["APJ Abdul Kalam Island Flight-Test Launcher Rig", "test_rig"],
  ])("%s -> %s", (text, expected) => {
    expect(classifyLaunchPlatform(text)).toBe(expected);
  });

  it("classifies every canonical variant and has an elevation for each platform", () => {
    for (const v of catalog.variants) {
      const p = classifyLaunchPlatform(v.launcher_type ?? "");
      expect(PLATFORM_LAUNCH_ELEVATION_DEG[p]).toBeGreaterThan(0);
    }
  });
});

describe("launchModeFor", () => {
  it("derives cold, soft and hot launches from the canonical launcher text", () => {
    expect(launchModeFor("Mobile Vertical Cold-Launch Transporter Erector Launcher", "vertical_land")).toBe("cold");
    expect(launchModeFor("Shoulder-Launched Portable Tube", "shoulder")).toBe("soft");
    expect(launchModeFor("High-mobility wheeled/tracked mobile launcher", "inclined_land")).toBe("hot");
  });
});

describe("flightInputsFor", () => {
  it("uses the variant's documented figures when no missile type is chosen", () => {
    const inputs = flightInputsFor(variant("var_akash_mk1"), null);
    expect(inputs.rangeKm?.value).toBe(25);
    expect(inputs.altitudeKm?.value).toBe(20);
    expect(inputs.lengthM?.value).toBeCloseTo(5.87, 3);
    expect(inputs.launchMassKg?.value).toBe(710);
  });

  it("prefers the missile type's cited facts and stage count", () => {
    const inputs = flightInputsFor(variant("var_s400_iaf"), missile("msl_48n6"));
    expect(inputs.rangeKm?.value).toBe(250);
    expect(inputs.launchMode).toBe("cold");
    expect(inputs.classHint).toBe("long");
    const aster = flightInputsFor(variant("var_aster_30_sampt_cmp"), missile("msl_aster30"));
    expect(aster.stages).toBe(2);
    expect(aster.diameterM?.value).toBeCloseTo(0.18, 3);
  });
});

describe("buildFlight", () => {
  it("calibrates Akash Mk-1 to its documented range and altitude in real units", () => {
    const flight = buildFlight(flightInputsFor(variant("var_akash_mk1"), missile("msl_akash_mk1")));
    expect(flight.units).toBe("km");
    expect(flight.calibration.rangeKm!.model / 25).toBeCloseTo(1, 1);
    expect(flight.calibration.altitudeKm!.model / 20).toBeCloseTo(1, 1);
    expect(flight.durationS).toBeGreaterThan(20);
  });

  it("solves every catalogued missile without throwing and keeps time monotonic", () => {
    for (const m of missiles) {
      const v = variant(m.variant_ids[0]!);
      const f = buildFlight(flightInputsFor(v, m));
      expect(f.samples.length).toBeGreaterThan(20);
      expect(f.samples[f.samples.length - 1]!.t).toBeCloseTo(f.durationS, 5);
    }
  });
});
