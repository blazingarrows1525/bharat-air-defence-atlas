import { describe, expect, it } from "vitest";
import {
  dragCoefficient,
  sampleFlight,
  solveFlight,
  standardAtmosphere,
  type FlightSpecInput,
} from "@/domain/flight-dynamics";

const base: FlightSpecInput = {
  vertical: false,
  defaultElevationDeg: 45,
  launchMode: "hot",
  stages: 1,
  shoulder: false,
};

describe("US Standard Atmosphere 1976", () => {
  it("matches the standard table at sea level and in the stratosphere", () => {
    const sl = standardAtmosphere(0);
    expect(sl.densityKgM3).toBeCloseTo(1.225, 3);
    expect(sl.speedOfSoundMs).toBeCloseTo(340.29, 1);
    expect(sl.temperatureK).toBeCloseTo(288.15, 2);
    // Geometric-altitude table values (US76): 11 km 0.3648, 20 km 0.08891, 50 km 0.001027 kg/m3.
    expect(standardAtmosphere(11_000).densityKgM3).toBeCloseTo(0.3648, 3);
    expect(standardAtmosphere(20_000).densityKgM3 / 0.08891).toBeCloseTo(1, 2);
    expect(standardAtmosphere(50_000).densityKgM3 / 0.001027).toBeCloseTo(1, 1);
    expect(standardAtmosphere(20_000).temperatureK).toBeCloseTo(216.65, 1);
  });

  it("decreases density monotonically with altitude", () => {
    let prev = Infinity;
    for (let h = 0; h <= 120_000; h += 2_500) {
      const rho = standardAtmosphere(h).densityKgM3;
      expect(rho).toBeLessThan(prev);
      prev = rho;
    }
  });
});

describe("drag coefficient", () => {
  it("is continuous across the transonic band and lower while the motor burns", () => {
    for (const m of [0.8, 1.05, 1.2]) {
      expect(Math.abs(dragCoefficient(m - 1e-6, false) - dragCoefficient(m + 1e-6, false))).toBeLessThan(0.01);
    }
    expect(dragCoefficient(1.1, false)).toBeGreaterThan(dragCoefficient(0.5, false));
    expect(dragCoefficient(4, false)).toBeLessThan(dragCoefficient(1.3, false));
    expect(dragCoefficient(2, true)).toBeLessThan(dragCoefficient(2, false));
  });
});

describe("solveFlight calibration", () => {
  it("reaches a documented range and altitude together (inclined, single stage)", () => {
    const t0 = performance.now();
    const sol = solveFlight({ ...base, lengthM: 5.87, launchMassKg: 710, rangeKm: 25, altitudeKm: 20 });
    const elapsed = performance.now() - t0;
    expect(sol.units).toBe("km");
    expect(sol.calibration.altitudeKm!.model / 20).toBeCloseTo(1, 1);
    expect(sol.calibration.rangeKm!.model / 25).toBeCloseTo(1, 1);
    expect(sol.vehicle.launchMassKg).toBe(710);
    expect(sol.maxMach).toBeGreaterThan(1);
    expect(sol.durationS).toBeGreaterThan(10);
    expect(elapsed).toBeLessThan(4000);
  });

  it("reaches a documented range with a cold vertical launch and ignites after ejection", () => {
    const sol = solveFlight({ ...base, vertical: true, launchMode: "cold", classHint: "long", rangeKm: 250 });
    expect(sol.calibration.rangeKm!.model / 250).toBeCloseTo(1, 1);
    const ignition = sol.events.find((e) => e.key === "ignition");
    expect(ignition?.t).toBeGreaterThan(0.3);
    expect(sol.samples[0]!.phase).toBe("eject");
    expect(sol.missileClass).toBe("long");
  });

  it("separates the booster of a two-stage round and drops its inert mass", () => {
    const sol = solveFlight({ ...base, stages: 2, rangeKm: 40, altitudeKm: 30, lengthM: 10.6 });
    const sep = sol.events.find((e) => e.key === "separation");
    expect(sep).toBeDefined();
    const before = sampleFlight(sol, sep!.t - 0.05);
    const after = sampleFlight(sol, sep!.t + 0.15);
    expect(before.stage).toBe(1);
    expect(after.stage).toBe(2);
    expect(before.mass - after.mass).toBeGreaterThan(sol.vehicle.boosterInertKg * 0.9);
  });

  it("models a shoulder-fired soft launch with delayed ignition", () => {
    const sol = solveFlight({ ...base, shoulder: true, defaultElevationDeg: 22, launchMode: "soft", rangeKm: 5 });
    expect(sol.missileClass).toBe("manpads");
    const ignition = sol.events.find((e) => e.key === "ignition")!;
    expect(ignition.t).toBeCloseTo(0.28, 2);
    expect(sol.calibration.rangeKm!.model / 5).toBeCloseTo(1, 1);
  });

  it("falls back to relative units when no figure is documented", () => {
    const sol = solveFlight({ ...base, vertical: true, classHint: "medium" });
    expect(sol.units).toBe("relative");
    expect(sol.calibration.status).toBe("uncalibrated");
    expect(sol.calibration.notes.length).toBeGreaterThan(0);
  });

  it("produces a monotonic timeline with ordered events and decreasing mass", () => {
    const sol = solveFlight({ ...base, rangeKm: 12 });
    for (let i = 1; i < sol.samples.length; i++) {
      expect(sol.samples[i]!.t).toBeGreaterThan(sol.samples[i - 1]!.t);
      expect(sol.samples[i]!.mass).toBeLessThanOrEqual(sol.samples[i - 1]!.mass + 1e-6);
    }
    const times = sol.events.map((e) => e.t);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(sol.events[sol.events.length - 1]!.key).toBe("end");
  });
});
