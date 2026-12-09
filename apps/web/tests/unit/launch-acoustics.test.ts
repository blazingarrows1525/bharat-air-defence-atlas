import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  absorptionCutoffHz,
  absorptionDbPerKm,
  arrivalsAt,
  buildAcousticTrack,
  defaultListener,
  directivityDb,
  eventArrivalTime,
  firstLaunchEventTime,
  isRoundSpecificRecording,
  machWaveArrivals,
  motorNoise,
  pathSoundSpeed,
  playbackGain,
  receivedSplDb,
  recordingsForMissile,
  soundFrame,
  speedOfSoundAt,
  type AcousticTrack,
  type ListenerState,
} from "@/domain/launch-acoustics";
import { buildFlight, flightInputsFor, PLATFORM_LAUNCH_HEIGHT_M } from "@/domain/launch-simulation";
import type { LaunchAudioRecord, LaunchRecordingView, MediaAssetRecord, MissileTypeView, VariantRecord } from "@/domain/types";

const seed = path.resolve(__dirname, "../../../../data/seed");
const catalog = JSON.parse(fs.readFileSync(path.join(seed, "systems.json"), "utf8")) as { variants: VariantRecord[] };
const missiles = (JSON.parse(fs.readFileSync(path.join(seed, "missiles.json"), "utf8")) as { missiles: MissileTypeView[] }).missiles.map(
  (m) => ({ ...m, facts: m.facts.map((f) => ({ ...f, source: null })) })
);
const variant = (id: string) => catalog.variants.find((v) => v.variant_id === id)!;

const ground = (x: number, y: number, z: number): ListenerState => ({ x, y, z, rx: 0, ry: 0, rz: 1, attached: false, onboard: false });

/** A straight, level track at constant speed with a burning motor, for propagation tests. */
function straightTrack(speedMs: number, altitudeM: number, x0: number, durationS = 60): AcousticTrack {
  const dt = 0.05;
  const n = Math.floor(durationS / dt) + 1;
  const arr = () => new Float64Array(n);
  const tr: AcousticTrack = {
    dt,
    t: arr(),
    x: arr(),
    y: arr(),
    vx: arr(),
    vy: arr(),
    v: arr(),
    c: arr(),
    thrust: arr(),
    mach: arr(),
    q: arr(),
    ue: arr(),
    de: arr(),
    sustain: new Uint8Array(n),
    events: [],
    durationS,
    lengthM: 5,
    maxPowerLevelDb: 0,
  };
  const c = speedOfSoundAt(altitudeM);
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    tr.t[i] = t;
    tr.x[i] = x0 + speedMs * t;
    tr.y[i] = altitudeM;
    tr.vx[i] = speedMs;
    tr.v[i] = speedMs;
    tr.c[i] = c;
    tr.thrust[i] = 50_000;
    tr.mach[i] = speedMs / c;
    tr.ue[i] = 2300;
    tr.de[i] = 0.2;
  }
  return tr;
}

describe("propagation physics", () => {
  it("uses the standard-atmosphere speed of sound: about 8.8 s to travel 3 km at sea level", () => {
    expect(speedOfSoundAt(0)).toBeCloseTo(340.3, 0);
    expect(3000 / speedOfSoundAt(0)).toBeCloseTo(8.82, 1);
    expect(speedOfSoundAt(11_000)).toBeLessThan(speedOfSoundAt(0));
  });

  it("follows the ISO 9613 absorption table and strips high frequencies with distance", () => {
    expect(absorptionDbPerKm(1000)).toBeCloseTo(5.0, 5);
    expect(absorptionDbPerKm(4000)).toBeCloseTo(22.9, 5);
    let last = 0;
    for (const f of [63, 100, 250, 700, 1500, 3000, 6000, 12_000]) {
      const a = absorptionDbPerKm(f);
      expect(a).toBeGreaterThan(last);
      last = a;
    }
    expect(absorptionCutoffHz(50)).toBeGreaterThan(8000);
    expect(absorptionCutoffHz(100)).toBeGreaterThan(absorptionCutoffHz(1000));
    expect(absorptionCutoffHz(1000)).toBeGreaterThan(absorptionCutoffHz(5000));
    expect(absorptionCutoffHz(5000)).toBeLessThan(1000);
  });

  it("loses 6 dB per doubling of distance and radiates most strongly aft", () => {
    expect(receivedSplDb(170, 200, 90) - receivedSplDb(170, 400, 90)).toBeCloseTo(6.02, 2);
    expect(directivityDb(45)).toBeGreaterThan(directivityDb(0));
    expect(directivityDb(0)).toBeGreaterThan(directivityDb(180));
    expect(directivityDb(180)).toBeLessThan(-5);
  });

  it("solves the emission time: the sound heard now left the missile one travel time earlier", () => {
    const tr = straightTrack(200, 1000, 0);
    const L = ground(-300, 1.5, 200);
    const arrivals = arrivalsAt(tr, L, 20);
    expect(arrivals).toHaveLength(1);
    const a = arrivals[0]!;
    expect(a.tau + a.distanceM / pathSoundSpeed(1000, 1.5)).toBeCloseTo(20, 1);
    expect(a.doppler).toBeLessThan(1);
  });

  it("hears a sonic boom when a supersonic missile passes overhead, but not when it flies away", () => {
    const c = speedOfSoundAt(3000);
    const pass = straightTrack(2 * c, 3000, -2 * c * 20, 60);
    const booms = machWaveArrivals(pass, ground(0, 1.5, 0));
    expect(booms.length).toBeGreaterThanOrEqual(1);
    // Overhead at 20 s; at Mach 2 the cone reaches the ground about 3000 / tan(30°) metres later.
    expect(booms[0]!.t).toBeGreaterThan(24);
    expect(booms[0]!.t).toBeLessThan(32);
    expect(machWaveArrivals(straightTrack(2 * c, 3000, 0), ground(-100, 1.5, 0))).toHaveLength(0);
    expect(machWaveArrivals(straightTrack(0.8 * c, 3000, -0.8 * c * 20), ground(0, 1.5, 0))).toHaveLength(0);
  });
});

describe("motor sound", () => {
  it("is silent without thrust, grows with thrust and pitches up for smaller nozzles", () => {
    expect(motorNoise(0, 2300, 0.2)).toBeNull();
    const big = motorNoise(50_000, 2300, 0.2)!;
    const small = motorNoise(2_000, 2300, 0.05)!;
    expect(big.powerLevelDb).toBeGreaterThan(170);
    expect(big.powerLevelDb).toBeLessThan(180);
    expect(big.powerLevelDb).toBeGreaterThan(small.powerLevelDb);
    expect(small.peakHz).toBeGreaterThan(big.peakHz);
  });

  it("caps playback at full scale and compresses quieter sound", () => {
    expect(playbackGain(150)).toBe(1);
    expect(playbackGain(112)).toBeCloseTo(10 ** (-12 / 20), 5);
    expect(playbackGain(-50)).toBeGreaterThan(0);
  });
});

describe("acoustic tracks from catalogued flights", () => {
  it("builds a track with launch events and finite sound for every catalogued missile", () => {
    for (const m of missiles) {
      const inputs = flightInputsFor(variant(m.variant_ids[0]!), m);
      const flight = buildFlight(inputs);
      const track = buildAcousticTrack(flight, PLATFORM_LAUNCH_HEIGHT_M[inputs.platform]);
      expect(track.events.some((e) => e.kind === "ignition")).toBe(true);
      expect(track.maxPowerLevelDb).toBeGreaterThan(140);
      expect(track.maxPowerLevelDb).toBeLessThan(200);
      if (flight.vehicle.launchMode === "cold") expect(track.events[0]!.kind).toBe("eject_cold");
      if (flight.vehicle.launchMode === "soft") expect(track.events[0]!.kind).toBe("eject_soft");
      const L = defaultListener(track.lengthM, PLATFORM_LAUNCH_HEIGHT_M[inputs.platform]);
      const frame = soundFrame(track, L, firstLaunchEventTime(track) + 1.5, 4);
      for (const v of [frame.roarGain, frame.roarHz, frame.cutoffHz, frame.rumbleGain, frame.crackleGain, frame.pan, frame.wet]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      expect(frame.roarGain).toBeGreaterThan(0);
      expect(frame.roarGain).toBeLessThanOrEqual(1);
    }
  });

  it("hears ignition one travel time late on the ground and at once when riding along", () => {
    const m = missiles.find((x) => x.missile_id === "msl_qrsam")!;
    const inputs = flightInputsFor(variant(m.variant_ids[0]!), m);
    const track = buildAcousticTrack(buildFlight(inputs), PLATFORM_LAUNCH_HEIGHT_M[inputs.platform]);
    const ignition = track.events.find((e) => e.kind === "ignition")!;
    const far = ground(-1500, 4, 2600);
    const d = Math.hypot(ignition.x - far.x, ignition.y - far.y, far.z);
    expect(eventArrivalTime(ignition, far)).toBeCloseTo(ignition.t + d / pathSoundSpeed(ignition.y, far.y), 6);
    expect(eventArrivalTime(ignition, { ...far, attached: true })).toBe(ignition.t);
  });

  it("leaves little motor roar for an on-board camera ahead of a supersonic nozzle", () => {
    const m = missiles.find((x) => x.missile_id === "msl_qrsam")!;
    const inputs = flightInputsFor(variant(m.variant_ids[0]!), m);
    const track = buildAcousticTrack(buildFlight(inputs), PLATFORM_LAUNCH_HEIGHT_M[inputs.platform]);
    const i = Array.from(track.mach).findIndex((mach, k) => mach > 1.2 && track.thrust[k]! > 0);
    expect(i).toBeGreaterThan(0);
    const t = track.t[i]!;
    const chase = soundFrame(track, { ...ground(0, 0, 0), attached: true }, t, 4);
    const onboard = soundFrame(track, { ...ground(0, 0, 0), attached: true, onboard: true }, t, 4);
    expect(onboard.roarGain).toBeLessThan(chase.roarGain * 0.2);
    expect(onboard.windGain).toBeGreaterThan(0.05);
  });
});

describe("original launch recordings", () => {
  const audio = JSON.parse(fs.readFileSync(path.join(seed, "launch_audio.json"), "utf8")) as { recordings: LaunchAudioRecord[] };
  const media = new Map(
    fs
      .readFileSync(path.join(seed, "media.jsonl"), "utf8")
      .trim()
      .split(/\r?\n/)
      .map((l) => JSON.parse(l) as MediaAssetRecord)
      .map((m) => [m.media_id, m])
  );

  it("offers only natural-sound Commons clips, each with a launch time inside the clip", () => {
    for (const r of audio.recordings) {
      const m = media.get(r.media_id)!;
      expect(m.video_file_url).toMatch(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/.+\.webm$/);
      if (r.audio === "natural") {
        expect(r.launch_at_s).not.toBeNull();
        expect(r.launch_at_s!).toBeGreaterThanOrEqual(0);
        expect(r.launch_at_s!).toBeLessThanOrEqual(m.video_duration_seconds ?? Number.POSITIVE_INFINITY);
      } else {
        expect(r.launch_at_s).toBeNull();
      }
    }
  });

  it("matches recordings to the round they show, or to any round when the source names none", () => {
    const view = (r: LaunchAudioRecord): LaunchRecordingView => ({
      ...r,
      title: "t",
      publisher: "p",
      rights_status: "cc_by",
      licence_label: "CC BY 4.0",
      attribution: "a",
      canonical_url: "https://commons.wikimedia.org/",
      video_file_url: "https://upload.wikimedia.org/x.webm",
      thumbnail_url: null,
      event_date: null,
    });
    // The dossier passes one system's recordings; a clip that names no round applies to any of them.
    const of = (systemId: string) => audio.recordings.filter((r) => r.system_id === systemId).map(view);
    const ids = (rs: LaunchRecordingView[]) => rs.map((r) => r.recording_id);
    expect(ids(recordingsForMissile(of("sys_vshorads"), "msl_vshorads"))).toEqual(["rec_vshorads_2022_maiden"]);
    expect(ids(recordingsForMissile(of("sys_qrsam"), "msl_qrsam"))).toEqual(["rec_qrsam_2020_flight_test"]);
    expect(ids(recordingsForMissile(of("sys_s400"), "any_round"))).toEqual(["rec_s400_ashuluk_2013", "rec_s400_ashuluk_2020", "rec_s400_kavkaz_2020"]);
    // Slice F9: a clip that names its round (Igla 9M39) is offered only for that round.
    expect(ids(recordingsForMissile(of("sys_igla_family"), "msl_9m39"))).toEqual(["rec_igla_northern_fleet_2017"]);
    expect(ids(recordingsForMissile(of("sys_igla_family"), "msl_igla_s"))).toEqual([]);
    expect(ids(recordingsForMissile(of("sys_patriot_cmp"), "msl_pac3_mse"))).toEqual(["rec_patriot_crete_2017", "rec_patriot_gopro_2017", "rec_patriot_artemis_2017"]);
    // Music and unverified soundtracks are never offered as launch sound.
    expect(recordingsForMissile(of("sys_akash"), null)).toEqual([]);
    expect(recordingsForMissile(of("sys_2k12_kub"), "msl_3m9")).toEqual([]);
  });

  it("distinguishes exact-round recordings from system-level recordings and ranks exact-round clips first", () => {
    const view = (r: LaunchAudioRecord): LaunchRecordingView => ({
      ...r,
      title: "t",
      publisher: "p",
      rights_status: "cc_by",
      licence_label: "CC BY 4.0",
      attribution: "a",
      canonical_url: "https://commons.wikimedia.org/",
      video_file_url: "https://upload.wikimedia.org/x.webm",
      thumbnail_url: null,
      event_date: null,
    });
    const sysLevel = view(audio.recordings.find((r) => r.recording_id === "rec_patriot_crete_2017")!);
    const exactRound = view(audio.recordings.find((r) => r.recording_id === "rec_igla_northern_fleet_2017")!);
    expect(isRoundSpecificRecording(exactRound, "msl_9m39")).toBe(true);
    expect(isRoundSpecificRecording(exactRound, "msl_igla_s")).toBe(false);
    expect(isRoundSpecificRecording(sysLevel, "msl_pac3_mse")).toBe(false);

    const mixed: LaunchRecordingView[] = [
      sysLevel,
      { ...exactRound, missile_ids: ["msl_pac3_mse"] },
    ];
    expect(recordingsForMissile(mixed, "msl_pac3_mse").map((r) => r.recording_id)).toEqual([
      "rec_igla_northern_fleet_2017",
      "rec_patriot_crete_2017",
    ]);
  });
});
