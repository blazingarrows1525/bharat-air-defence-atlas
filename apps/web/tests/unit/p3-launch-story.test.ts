import { describe, expect, it } from "vitest";
import { getAtlasService } from "../../src/application/atlas-service";
import { G0, sampleFlight } from "../../src/domain/flight-dynamics";
import { buildFlight, flightInputsFor } from "../../src/domain/launch-simulation";
import {
  STORY_CHAPTERS,
  arrowScale,
  chapterValue,
  copyOpacity,
  forcesAt,
  formatAltitude,
  formatForce,
  nearestChapter,
  segmentOf,
  storyTime,
} from "../../src/domain/launch-story";

/** P3: the home page's launch story is a pure function of scroll, and its copy matches the model. */
describe("P3 launch story: scroll mapping", () => {
  const last = STORY_CHAPTERS.length - 1;

  it("maps scroll to a chapter value, clamped at both ends", () => {
    expect(chapterValue(-100, 1000)).toBe(0);
    expect(chapterValue(0, 1000)).toBe(0);
    expect(chapterValue(500, 1000)).toBeCloseTo(last / 2, 6);
    expect(chapterValue(5000, 1000)).toBe(last);
    expect(chapterValue(10, 0)).toBe(0);
  });

  it("runs simulation time through each chapter's anchor, never backwards", () => {
    STORY_CHAPTERS.forEach((ch, i) => expect(storyTime(i)).toBeCloseTo(ch.simT, 6));
    let prev = -1;
    for (let c = 0; c <= last; c += 0.05) {
      const t = storyTime(c);
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });

  it("splits into adjacent anchors and snaps to the nearest one", () => {
    const s = segmentOf(2.25);
    expect(s.a.id).toBe(STORY_CHAPTERS[2]!.id);
    expect(s.b.id).toBe(STORY_CHAPTERS[3]!.id);
    expect(s.t).toBeCloseTo(0.25, 6);
    expect(nearestChapter(2.49)).toBe(2);
    expect(nearestChapter(2.51)).toBe(3);
  });

  it("shows a chapter's copy only around its anchor", () => {
    expect(copyOpacity(2, 2)).toBe(1);
    expect(copyOpacity(2, 2.1)).toBe(1);
    expect(copyOpacity(2, 2.6)).toBe(0);
    expect(copyOpacity(2, 2.3)).toBeGreaterThan(0);
    expect(copyOpacity(2, 2.3)).toBeLessThan(1);
  });
});

describe("P3 launch story: the forces it draws", () => {
  const service = getAtlasService();
  const d = service.getSystemDossier("akash")!;
  const round = d.missiles!.find((m) => m.missile_id === "msl_akash_mk1")!;
  const variant = d.variants.find((v) => round.variant_ids.includes(v.variant_id))!;
  const flight = buildFlight(flightInputsFor(variant, round));
  const diameter = 0.35;
  const at = (id: string) => sampleFlight(flight, STORY_CHAPTERS.find((c) => c.id === id)!.simT);

  it("weight is mass times g, drag is never negative", () => {
    const s = at("boost");
    const f = forcesAt(s, diameter);
    expect(f.weightN).toBeCloseTo(s.mass * G0, 6);
    expect(f.dragN).toBeGreaterThanOrEqual(0);
  });

  it("at ignition the thrust is many times the weight, as the copy says", () => {
    const f = forcesAt(at("ignition"), diameter);
    expect(f.thrustN / f.weightN).toBeGreaterThan(3);
  });

  it("the sustain chapter falls inside Akash's sustain phase, and the last after burnout", () => {
    expect(at("sustain").phase).toBe("sustain");
    expect(at("altitude").thrust).toBe(0);
  });

  it("draws a Mach cone only above Mach 1, at sin(mu) = 1 / M", () => {
    const sub = forcesAt(at("ignition"), diameter);
    expect(sub.mach).toBeLessThan(1);
    expect(sub.machAngle).toBeNull();
    const sup = forcesAt(at("sustain"), diameter);
    expect(sup.mach).toBeGreaterThan(1);
    expect(Math.sin(sup.machAngle!)).toBeCloseTo(1 / sup.mach, 6);
  });

  it("scales arrows by the square root of their ratio to the weight", () => {
    expect(arrowScale(4000, 1000)).toBeCloseTo(2, 6);
    expect(arrowScale(0, 1000)).toBe(0);
    expect(arrowScale(1e9, 1000)).toBe(6);
  });

  it("formats readouts", () => {
    expect(formatAltitude(860)).toBe("860 m");
    expect(formatAltitude(12_400)).toBe("12.4 km");
    expect(formatForce(820)).toBe("820 N");
    expect(formatForce(41_000)).toBe("41.0 kN");
  });
});
