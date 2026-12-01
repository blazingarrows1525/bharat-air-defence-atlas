/**
 * Physics engine for the public launch simulator (illustrative fly-outs).
 *
 * Model (all SI units):
 * - Two-dimensional point mass over a spherical Earth (radius 6,371 km, inverse-square gravity).
 * - US Standard Atmosphere 1976 to 84.852 km geopotential altitude, isothermal above.
 * - Zero-lift drag with a Mach-dependent coefficient (transonic rise, supersonic decay, lower
 *   base drag while the motor burns). Reference area from the missile diameter.
 * - Solid motors as boost / sustain phases with burning mass, a vacuum thrust gain with
 *   altitude, and optional booster separation (inert mass dropped).
 * - Hot, cold (gas ejection, then ignition) and soft (ejection motor, then ignition) launches.
 * - Steering is a programmed pitch-over followed by a gravity turn. There is no target, seeker,
 *   guidance law, intercept or engagement logic anywhere in this module.
 *
 * Calibration: the launch angle and a motor-energy scale are solved so the fly-out reaches the
 * variant's documented maximum altitude (apogee) and documented maximum range (downrange at the
 * end of the modelled segment). Documented figures are engagement limits, not ballistic
 * distances, so the result is a visual reference, not a performance claim. Speeds, times and
 * pressures are model outputs.
 */

export const G0 = 9.80665;
export const EARTH_RADIUS_M = 6_371_000;
const MU_EARTH = 3.986004418e14;
const R_STAR = 8.31432;
const M_AIR = 0.0289644;
const GAMMA_AIR = 1.4;
const R_GEOPOT = 6_356_766;
const P_SEA = 101_325;

export interface AtmosphereState {
  temperatureK: number;
  pressurePa: number;
  densityKgM3: number;
  speedOfSoundMs: number;
}

// [base geopotential altitude m, base temperature K, lapse rate K/m, base pressure Pa]
const LAYERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 288.15, -0.0065, 101_325],
  [11_000, 216.65, 0, 22_632.06],
  [20_000, 216.65, 0.001, 5_474.889],
  [32_000, 228.65, 0.0028, 868.0187],
  [47_000, 270.65, 0, 110.9063],
  [51_000, 270.65, -0.0028, 66.93887],
  [71_000, 214.65, -0.002, 3.95642],
];
const LAYER_TOP = 84_852;

function layerState(i: number, h: number): { T: number; p: number } {
  const [hb, Tb, L, pb] = LAYERS[i]!;
  if (L === 0) return { T: Tb, p: pb * Math.exp((-G0 * M_AIR * (h - hb)) / (R_STAR * Tb)) };
  const T = Tb + L * (h - hb);
  return { T, p: pb * Math.pow(Tb / T, (G0 * M_AIR) / (R_STAR * L)) };
}

/** US Standard Atmosphere 1976 at a geometric altitude (metres). */
export function standardAtmosphere(altitudeM: number): AtmosphereState {
  const z = Math.max(-1000, altitudeM);
  const h = (R_GEOPOT * z) / (R_GEOPOT + z);
  let T: number;
  let p: number;
  if (h >= LAYER_TOP) {
    const top = layerState(LAYERS.length - 1, LAYER_TOP);
    T = top.T;
    p = top.p * Math.exp((-G0 * M_AIR * (h - LAYER_TOP)) / (R_STAR * top.T));
  } else {
    let i = LAYERS.length - 1;
    while (i > 0 && h < LAYERS[i]![0]) i--;
    ({ T, p } = layerState(i, h));
  }
  return {
    temperatureK: T,
    pressurePa: p,
    densityKgM3: (p * M_AIR) / (R_STAR * T),
    speedOfSoundMs: Math.sqrt((GAMMA_AIR * R_STAR * T) / M_AIR),
  };
}

// Lookup table (every 50 m to 160 km) so the integrator avoids pow/exp in the inner loop.
const ATM_STEP = 50;
const ATM_N = Math.floor(160_000 / ATM_STEP) + 1;
const ATM_RHO = new Float64Array(ATM_N);
const ATM_A = new Float64Array(ATM_N);
const ATM_P = new Float64Array(ATM_N);
for (let i = 0; i < ATM_N; i++) {
  const s = standardAtmosphere(i * ATM_STEP);
  ATM_RHO[i] = s.densityKgM3;
  ATM_A[i] = s.speedOfSoundMs;
  ATM_P[i] = s.pressurePa;
}
function atmosLookup(h: number, out: { rho: number; a: number; p: number }) {
  if (h <= 0) {
    out.rho = ATM_RHO[0]!;
    out.a = ATM_A[0]!;
    out.p = ATM_P[0]!;
    return;
  }
  const f = h / ATM_STEP;
  const i = Math.floor(f);
  if (i >= ATM_N - 1) {
    out.rho = 0;
    out.a = ATM_A[ATM_N - 1]!;
    out.p = 0;
    return;
  }
  const k = f - i;
  out.rho = ATM_RHO[i]! + (ATM_RHO[i + 1]! - ATM_RHO[i]!) * k;
  out.a = ATM_A[i]! + (ATM_A[i + 1]! - ATM_A[i]!) * k;
  out.p = ATM_P[i]! + (ATM_P[i + 1]! - ATM_P[i]!) * k;
}

/** Zero-lift drag coefficient of a generic slender missile against Mach number. */
export function dragCoefficient(mach: number, motorBurning: boolean): number {
  let cd: number;
  if (mach < 0.8) cd = 0.3;
  else if (mach < 1.05) cd = 0.3 + (0.45 * (mach - 0.8)) / 0.25;
  else if (mach < 1.2) cd = 0.75;
  else cd = Math.min(0.75, 0.22 + 0.4 / Math.sqrt(mach * mach - 1));
  if (motorBurning && mach > 0.8) cd -= 0.08;
  return cd;
}

export type LaunchMode = "hot" | "cold" | "soft";
export type FlightPhase = "pad" | "eject" | "boost" | "sustain" | "coast" | "glide";

export interface MotorPhase {
  kind: "boost" | "sustain";
  burnTimeS: number;
  propellantKg: number;
  ispS: number;
}

export interface VehicleConfig {
  lengthM: number;
  diameterM: number;
  /** Diameter of a separate booster stage (two-stage rounds), otherwise equal to diameterM. */
  boosterDiameterM: number;
  launchMassKg: number;
  phases: MotorPhase[];
  /** True when phases[0] belongs to a booster stage that separates at its burnout. */
  boosterSeparates: boolean;
  boosterInertKg: number;
  launchMode: LaunchMode;
  /** Seconds between the launch command and motor ignition (cold and soft launches). */
  ignitionDelayS: number;
  /** Speed given by the ejection charge or gas generator (cold and soft launches). */
  ejectionSpeedMs: number;
}

export interface FlightSample {
  t: number;
  /** Ground distance along the Earth's surface, metres. */
  s: number;
  /** Altitude above the surface, metres. */
  h: number;
  v: number;
  mach: number;
  /** Dynamic pressure, pascals. */
  q: number;
  mass: number;
  /** Thrust, newtons. */
  thrust: number;
  /** Flight-path angle above the local horizontal, degrees. */
  gammaDeg: number;
  phase: FlightPhase;
  stage: 1 | 2;
}

export type FlightEventKey =
  | "launch"
  | "ignition"
  | "pitch_over_end"
  | "mach1"
  | "boost_end"
  | "separation"
  | "burnout"
  | "max_q"
  | "apogee"
  | "end";

export interface FlightEvent {
  t: number;
  key: FlightEventKey;
  label: string;
}

export interface TrajectoryControls {
  /** Launch-rail elevation (inclined) or pitch-over target (vertical), degrees. */
  elevationDeg: number;
  vertical: boolean;
  /** Motor-energy multiplier (see scaleMotor); burn times are unchanged. */
  energyScale: number;
  /**
   * Programmed glide after apogee: the flight-path angle (negative, degrees) the airframe holds
   * with body lift while dynamic pressure allows, paying induced drag. null = ballistic descent.
   */
  glideDeg?: number | null;
}

const LIFT_TO_DRAG = 3.5;
const CL_MAX_BODY = 12;
const GLIDE_GAIN = 1.5;

interface RunOptions {
  coarse: boolean;
  /** End the segment when descending through this fraction of the apogee. */
  endFraction: number;
  record: boolean;
  /** End the segment when the ground distance reaches this value (documented range). */
  stopAtRangeM?: number | null;
}

interface RunResult {
  apogeeM: number;
  endRangeM: number;
  endTime: number;
  maxMach: number;
  maxQ: number;
  samples: FlightSample[];
  events: FlightEvent[];
  impacted: boolean;
  /** True when the segment ended because it reached stopAtRangeM. */
  reachedRange: boolean;
  /** Ground distance at which the apogee occurred. */
  apogeeRangeM: number;
}

const PITCH_OVER_START_S = 0.6;
const PITCH_OVER_DURATION_S = 2.8;
const MAX_TIME_S = 900;

/** Integrates one fly-out with RK4. Deterministic for a given input. */
/**
 * Applies the motor-energy scale while keeping the launch mass fixed (it may be a documented
 * figure): propellant fraction grows first, up to 82 % of launch mass, then specific impulse.
 */
export function scaleMotor(vehicle: VehicleConfig, energyScale: number): { phases: MotorPhase[]; ispScale: number } {
  const prop0 = vehicle.phases.reduce((a, p) => a + p.propellantKg, 0);
  const maxPropScale = (0.82 * vehicle.launchMassKg - vehicle.boosterInertKg) / prop0;
  const propScale = Math.min(energyScale, Math.max(0.05, maxPropScale));
  const ispScale = energyScale / propScale;
  return {
    phases: vehicle.phases.map((p) => ({ ...p, propellantKg: p.propellantKg * propScale, ispS: p.ispS * ispScale })),
    ispScale,
  };
}

export function integrateFlight(vehicle: VehicleConfig, controls: TrajectoryControls, opts: RunOptions): RunResult {
  const { phases } = scaleMotor(vehicle, controls.energyScale);
  let mass = vehicle.launchMassKg;
  const elev = (controls.elevationDeg * Math.PI) / 180;
  const glideRad = typeof controls.glideDeg === "number" ? (controls.glideDeg * Math.PI) / 180 : null;
  const areaBoost = (Math.PI * vehicle.boosterDiameterM * vehicle.boosterDiameterM) / 4;
  const areaSustain = (Math.PI * vehicle.diameterM * vehicle.diameterM) / 4;

  // Phase timetable (relative to the launch command).
  const tIgn = vehicle.ignitionDelayS;
  const boundaries: number[] = [];
  let acc = tIgn;
  for (const p of phases) {
    acc += p.burnTimeS;
    boundaries.push(acc);
  }
  const tBurnout = acc;
  const separationT = vehicle.boosterSeparates && phases.length > 1 ? boundaries[0]! : -1;
  let separated = false;
  let boostEndLogged = false;
  let burnoutLogged = false;

  // State: position (px, py) with the launch point at (0, R), velocity (vx, vy).
  const launchDirX = controls.vertical ? 0 : Math.cos(elev);
  const launchDirY = controls.vertical ? 1 : Math.sin(elev);
  let px = 0;
  let py = EARTH_RADIUS_M + 2;
  let vx = vehicle.launchMode === "hot" ? 0 : launchDirX * vehicle.ejectionSpeedMs;
  let vy = vehicle.launchMode === "hot" ? 0 : launchDirY * vehicle.ejectionSpeedMs;
  let t = 0;

  const atm = { rho: 0, a: 0, p: 0 };
  let apogee = 0;
  let apogeeT = 0;
  let maxMach = 0;
  let maxQ = 0;
  let maxQT = 0;
  let mach1T = -1;
  let impacted = false;
  let reachedRange = false;
  let apogeeRangeM = 0;
  const samples: FlightSample[] = [];
  const events: FlightEvent[] = [];
  let lastRecord = -1;

  const phaseAt = (time: number): { idx: number; kind: FlightPhase } => {
    if (time < tIgn) return { idx: -1, kind: vehicle.launchMode === "hot" ? "pad" : "eject" };
    for (let i = 0; i < phases.length; i++) if (time < boundaries[i]!) return { idx: i, kind: phases[i]!.kind };
    return { idx: -1, kind: "coast" };
  };

  const thrustDir = (time: number, ux: number, uy: number, ex: number, ey: number, vxx: number, vyy: number): [number, number] => {
    // Returns a unit vector in the inertial frame.
    const speed = Math.hypot(vxx, vyy);
    if (controls.vertical) {
      const tp = time - tIgn - PITCH_OVER_START_S;
      if (tp <= 0) return [ux, uy];
      if (tp < PITCH_OVER_DURATION_S) {
        const ang = Math.PI / 2 - ((Math.PI / 2 - elev) * tp) / PITCH_OVER_DURATION_S;
        return [ex * Math.cos(ang) + ux * Math.sin(ang), ey * Math.cos(ang) + uy * Math.sin(ang)];
      }
      // Turn to the climb angle: hold the commanded attitude until the velocity has come down to it.
      if (speed > 1e-6) {
        const gammaV = Math.atan2(vxx * ux + vyy * uy, vxx * ex + vyy * ey);
        if (gammaV > elev + 0.035) return [ex * Math.cos(elev) + ux * Math.sin(elev), ey * Math.cos(elev) + uy * Math.sin(elev)];
      }
    } else if (speed < 25) {
      return [ex * Math.cos(elev) + ux * Math.sin(elev), ey * Math.cos(elev) + uy * Math.sin(elev)];
    }
    if (speed < 1e-6) return [ux, uy];
    return [vxx / speed, vyy / speed];
  };

  const deriv = (time: number, x: number, y: number, u: number, w: number, m: number, out: number[]) => {
    const r = Math.hypot(x, y);
    const ux = x / r;
    const uy = y / r;
    const ex = uy;
    const ey = -ux;
    atmosLookup(r - EARTH_RADIUS_M, atm);
    const speed = Math.hypot(u, w);
    const { idx } = phaseAt(time);
    const burning = idx >= 0;
    const mach = atm.a > 0 ? speed / atm.a : 0;
    const area = separationT > 0 && time < separationT ? areaBoost : areaSustain;
    const drag = 0.5 * atm.rho * speed * speed * dragCoefficient(mach, burning) * area;
    const gLocal = MU_EARTH / (r * r);
    let ax = -gLocal * ux;
    let ay = -gLocal * uy;
    if (speed > 1e-6) {
      ax -= (drag / m) * (u / speed);
      ay -= (drag / m) * (w / speed);
      // Programmed glide: after burnout and once descending, hold the glide angle with lift.
      if (glideRad !== null && time > tBurnout) {
        const vUp = u * ux + w * uy;
        const vEast = u * ex + w * ey;
        const gamma = Math.atan2(vUp, vEast);
        if (vUp < 0 && gamma < glideRad) {
          const qS = 0.5 * atm.rho * speed * speed * area;
          const wanted = m * (gLocal * Math.cos(gamma) + GLIDE_GAIN * (glideRad - gamma) * speed);
          const lift = Math.min(wanted, qS * CL_MAX_BODY);
          if (lift > 0) {
            // Unit normal to the velocity on the "up" side.
            let nx = -w / speed;
            let ny = u / speed;
            if (nx * ux + ny * uy < 0) {
              nx = -nx;
              ny = -ny;
            }
            ax += (lift / m) * nx - (lift / LIFT_TO_DRAG / m) * (u / speed);
            ay += (lift / m) * ny - (lift / LIFT_TO_DRAG / m) * (w / speed);
          }
        }
      }
    }
    let mdot = 0;
    if (burning) {
      const ph = phases[idx]!;
      mdot = ph.propellantKg / ph.burnTimeS;
      const vacuumGain = 1 + 0.12 * (1 - atm.p / P_SEA);
      const thrust = mdot * ph.ispS * G0 * vacuumGain;
      const [dx, dy] = thrustDir(time, ux, uy, ex, ey, u, w);
      ax += (thrust / m) * dx;
      ay += (thrust / m) * dy;
    }
    // Before ignition on the pad (hot launch), the launcher carries the missile's weight.
    if (vehicle.launchMode === "hot" && time < tIgn) {
      ax = 0;
      ay = 0;
    }
    out[0] = u;
    out[1] = w;
    out[2] = ax;
    out[3] = ay;
    out[4] = -mdot;
  };

  const k1 = [0, 0, 0, 0, 0];
  const k2 = [0, 0, 0, 0, 0];
  const k3 = [0, 0, 0, 0, 0];
  const k4 = [0, 0, 0, 0, 0];

  const record = (phase: FlightPhase, stage: 1 | 2, thrustN: number) => {
    const r = Math.hypot(px, py);
    const ux = px / r;
    const uy = py / r;
    const h = r - EARTH_RADIUS_M;
    atmosLookup(h, atm);
    const speed = Math.hypot(vx, vy);
    const vUp = vx * ux + vy * uy;
    const vEast = vx * uy - vy * ux;
    const mach = atm.a > 0 ? speed / atm.a : 0;
    samples.push({
      t,
      s: EARTH_RADIUS_M * Math.atan2(px, py),
      h: Math.max(0, h),
      v: speed,
      mach,
      q: 0.5 * atm.rho * speed * speed,
      mass,
      thrust: thrustN,
      gammaDeg: speed > 1e-6 ? (Math.atan2(vUp, vEast) * 180) / Math.PI : 90,
      phase,
      stage,
    });
  };

  if (opts.record) {
    events.push({ t: 0, key: "launch", label: vehicle.launchMode === "cold" ? "Gas ejection from canister" : vehicle.launchMode === "soft" ? "Ejection from launch tube" : "Ignition and lift-off" });
    if (tIgn > 0) events.push({ t: tIgn, key: "ignition", label: "Motor ignition" });
    if (controls.vertical) events.push({ t: tIgn + PITCH_OVER_START_S + PITCH_OVER_DURATION_S, key: "pitch_over_end", label: "Programmed pitch-over complete" });
  }

  const stepSize = (time: number) => {
    const base = time < tIgn + 3 ? 0.01 : time < tBurnout ? (opts.coarse ? 0.05 : 0.02) : opts.coarse ? 0.25 : 0.1;
    // Land exactly on phase boundaries.
    let next = Infinity;
    if (time < tIgn) next = tIgn;
    for (const b of boundaries) if (b > time + 1e-9) { next = Math.min(next, b); break; }
    return Math.min(base, Math.max(1e-4, next - time));
  };

  let descendingStarted = false;
  while (t < MAX_TIME_S) {
    const { idx, kind } = phaseAt(t);
    const stage: 1 | 2 = separationT > 0 && t >= separationT ? 2 : 1;
    let thrustNow = 0;
    if (idx >= 0) {
      const ph = phases[idx]!;
      atmosLookup(Math.hypot(px, py) - EARTH_RADIUS_M, atm);
      thrustNow = (ph.propellantKg / ph.burnTimeS) * ph.ispS * G0 * (1 + 0.12 * (1 - atm.p / P_SEA));
    }
    if (opts.record) {
      const interval = t < tIgn + 4 ? 0.05 : t < tBurnout + 2 ? 0.1 : 0.25;
      if (lastRecord < 0 || t - lastRecord >= interval - 1e-9) {
        let shown: FlightPhase = kind;
        if (kind === "coast" && glideRad !== null) {
          const rr = Math.hypot(px, py);
          if ((vx * px + vy * py) / rr < 0) shown = "glide";
        }
        record(shown, stage, thrustNow);
        lastRecord = t;
      }
    }

    const dt = stepSize(t);
    const y0 = [px, py, vx, vy, mass];
    deriv(t, y0[0]!, y0[1]!, y0[2]!, y0[3]!, y0[4]!, k1);
    deriv(t + dt / 2, y0[0]! + (dt / 2) * k1[0]!, y0[1]! + (dt / 2) * k1[1]!, y0[2]! + (dt / 2) * k1[2]!, y0[3]! + (dt / 2) * k1[3]!, y0[4]! + (dt / 2) * k1[4]!, k2);
    deriv(t + dt / 2, y0[0]! + (dt / 2) * k2[0]!, y0[1]! + (dt / 2) * k2[1]!, y0[2]! + (dt / 2) * k2[2]!, y0[3]! + (dt / 2) * k2[3]!, y0[4]! + (dt / 2) * k2[4]!, k3);
    deriv(t + dt, y0[0]! + dt * k3[0]!, y0[1]! + dt * k3[1]!, y0[2]! + dt * k3[2]!, y0[3]! + dt * k3[3]!, y0[4]! + dt * k3[4]!, k4);
    px += (dt / 6) * (k1[0]! + 2 * k2[0]! + 2 * k3[0]! + k4[0]!);
    py += (dt / 6) * (k1[1]! + 2 * k2[1]! + 2 * k3[1]! + k4[1]!);
    vx += (dt / 6) * (k1[2]! + 2 * k2[2]! + 2 * k3[2]! + k4[2]!);
    vy += (dt / 6) * (k1[3]! + 2 * k2[3]! + 2 * k3[3]! + k4[3]!);
    mass += (dt / 6) * (k1[4]! + 2 * k2[4]! + 2 * k3[4]! + k4[4]!);
    const prevT = t;
    t += dt;

    // Booster separation: drop the spent booster's inert mass at its burnout.
    if (!separated && separationT > 0 && t >= separationT - 1e-9) {
      separated = true;
      mass -= vehicle.boosterInertKg;
      if (opts.record) events.push({ t, key: "separation", label: "Booster separation" });
    }
    if (opts.record && !boostEndLogged && phases.length > 1 && !vehicle.boosterSeparates && prevT < boundaries[0]! && t >= boundaries[0]! - 1e-9) {
      boostEndLogged = true;
      events.push({ t, key: "boost_end", label: "Boost phase ends, sustain phase begins" });
    }
    if (opts.record && !burnoutLogged && prevT < tBurnout && t >= tBurnout - 1e-9) {
      burnoutLogged = true;
      events.push({ t, key: "burnout", label: "Motor burnout" });
    }

    const r = Math.hypot(px, py);
    const h = r - EARTH_RADIUS_M;
    atmosLookup(h, atm);
    const speed = Math.hypot(vx, vy);
    const mach = atm.a > 0 ? speed / atm.a : 0;
    const q = 0.5 * atm.rho * speed * speed;
    if (mach > maxMach) maxMach = mach;
    if (q > maxQ) {
      maxQ = q;
      maxQT = t;
    }
    if (mach1T < 0 && mach >= 1) mach1T = t;
    if (h > apogee) {
      apogee = h;
      apogeeT = t;
      apogeeRangeM = EARTH_RADIUS_M * Math.atan2(px, py);
    }
    const vUp = (vx * px + vy * py) / r;
    if (t > tBurnout && vUp < 0) descendingStarted = true;
    if (h < 0 && t > tIgn + 1) {
      impacted = true;
      break;
    }
    if (descendingStarted && h < apogee * opts.endFraction) break;
    if (opts.stopAtRangeM && EARTH_RADIUS_M * Math.atan2(px, py) >= opts.stopAtRangeM) {
      reachedRange = true;
      break;
    }
  }

  if (opts.record) {
    const { kind } = phaseAt(t);
    record(kind, separationT > 0 && t >= separationT ? 2 : 1, 0);
    if (mach1T > 0) events.push({ t: mach1T, key: "mach1", label: "Passes Mach 1" });
    events.push({ t: maxQT, key: "max_q", label: "Maximum dynamic pressure" });
    events.push({ t: apogeeT, key: "apogee", label: "Apogee" });
    events.push({
      t,
      key: "end",
      label: reachedRange ? "Arrives over the documented maximum range" : impacted ? "End of modelled segment (ground)" : "End of modelled segment",
    });
    events.sort((a, b) => a.t - b.t);
  }

  return {
    apogeeM: apogee,
    endRangeM: EARTH_RADIUS_M * Math.atan2(px, py),
    endTime: t,
    maxMach,
    maxQ,
    samples,
    events,
    impacted,
    reachedRange,
    apogeeRangeM,
  };
}

/* ---------------------------------------------------------------------------------------------- */
/* Vehicle defaults by class and the calibration solver                                            */
/* ---------------------------------------------------------------------------------------------- */

export type MissileClass = "manpads" | "short" | "medium" | "long";

export interface FlightSpecInput {
  /** Size class to assume when no range or mass is documented (e.g. a long-range programme). */
  classHint?: MissileClass | null;
  /** True for vertical launch (canister or VLS), false for rail or tube launch. */
  vertical: boolean;
  /** Default launch elevation for inclined launchers, degrees. */
  defaultElevationDeg: number;
  launchMode: LaunchMode;
  stages: 1 | 2;
  shoulder: boolean;
  lengthM?: number | null;
  diameterM?: number | null;
  launchMassKg?: number | null;
  rangeKm?: number | null;
  altitudeKm?: number | null;
  speedMach?: number | null;
}

export interface CalibrationEntry {
  documented: number;
  model: number;
}

export interface FlightSolution {
  samples: FlightSample[];
  events: FlightEvent[];
  units: "km" | "relative";
  durationS: number;
  apogeeM: number;
  endRangeM: number;
  maxMach: number;
  maxQPa: number;
  vehicle: VehicleConfig;
  missileClass: MissileClass;
  controls: TrajectoryControls;
  calibration: {
    status: "matched" | "partial" | "uncalibrated";
    rangeKm: CalibrationEntry | null;
    altitudeKm: CalibrationEntry | null;
    speedMach: CalibrationEntry | null;
    /** Model assumption used when the altitude is not documented (km). */
    assumedAltitudeKm: number | null;
    /** Model assumption used when the range is not documented (km). */
    assumedRangeKm: number | null;
    notes: string[];
  };
}

export function classifyMissile(input: Pick<FlightSpecInput, "shoulder" | "rangeKm" | "launchMassKg" | "classHint">): MissileClass {
  if (input.shoulder) return "manpads";
  const r = input.rangeKm ?? null;
  const m = input.launchMassKg ?? null;
  if (r === null && m === null) return input.classHint ?? "short";
  if ((r !== null && r <= 7) || (m !== null && m < 40)) return "manpads";
  if ((r !== null && r <= 22) || (m !== null && m < 300)) return "short";
  if ((r !== null && r <= 90) || (m !== null && m < 1200)) return "medium";
  return "long";
}

const CLASS_DEFAULTS: Record<MissileClass, { L: number; d: number; m: number; propFraction: number; boostT: number; sustainT: number; boostShare: number }> = {
  manpads: { L: 1.6, d: 0.072, m: 10.5, propFraction: 0.34, boostT: 1.2, sustainT: 3.6, boostShare: 0.58 },
  short: { L: 3.0, d: 0.21, m: 130, propFraction: 0.46, boostT: 2.2, sustainT: 8, boostShare: 0.62 },
  medium: { L: 5.5, d: 0.33, m: 650, propFraction: 0.54, boostT: 4, sustainT: 12, boostShare: 0.62 },
  long: { L: 7.5, d: 0.52, m: 1800, propFraction: 0.55, boostT: 6, sustainT: 14, boostShare: 0.62 },
};

/** Builds a generic vehicle for the class, honouring any documented length, diameter and mass. */
export function buildVehicle(input: FlightSpecInput, cls: MissileClass): VehicleConfig {
  const c = CLASS_DEFAULTS[cls];
  const lengthM = input.lengthM && input.lengthM > 0 ? input.lengthM : c.L;
  const diameterM = input.diameterM && input.diameterM > 0 ? input.diameterM : c.d * Math.max(0.6, Math.min(1.6, lengthM / c.L));
  const launchMassKg = input.launchMassKg && input.launchMassKg > 0 ? input.launchMassKg : c.m;
  const prop = launchMassKg * c.propFraction;
  const twoStage = input.stages === 2;
  const boostProp = prop * (twoStage ? 0.68 : c.boostShare);
  const sustainProp = prop - boostProp;
  return {
    lengthM,
    diameterM,
    boosterDiameterM: twoStage ? diameterM * 1.45 : diameterM,
    launchMassKg,
    phases: [
      { kind: "boost", burnTimeS: twoStage ? c.boostT * 1.1 : c.boostT, propellantKg: boostProp, ispS: 240 },
      { kind: "sustain", burnTimeS: c.sustainT, propellantKg: sustainProp, ispS: 228 },
    ],
    boosterSeparates: twoStage,
    boosterInertKg: twoStage ? boostProp * 0.3 : 0,
    launchMode: input.launchMode,
    ignitionDelayS: input.launchMode === "cold" ? 0.55 : input.launchMode === "soft" ? 0.28 : 0,
    ejectionSpeedMs: input.launchMode === "cold" ? 30 : input.launchMode === "soft" ? 28 : 0,
  };
}

const END_FRACTION = 0.5;

function run(vehicle: VehicleConfig, controls: TrajectoryControls, coarse = true) {
  return integrateFlight(vehicle, controls, { coarse, endFraction: END_FRACTION, record: false });
}

const ENERGY_MIN = 0.12;
const ENERGY_MAX = 6;

/**
 * Bisection on log(energyScale) for a monotonic increasing metric. A previous solution can be
 * passed as `guess` to start from a narrow bracket (the solver re-expands it when needed).
 */
function solveEnergy(
  vehicle: VehicleConfig,
  base: Omit<TrajectoryControls, "energyScale">,
  metric: (r: RunResult) => number,
  target: number,
  guess?: number
) {
  const at = (logK: number) => metric(run(vehicle, { ...base, energyScale: Math.exp(logK) }));
  let lo = Math.log(ENERGY_MIN);
  let hi = Math.log(ENERGY_MAX);
  if (guess) {
    const gl = Math.max(lo, Math.log(guess / 1.6));
    const gh = Math.min(hi, Math.log(guess * 1.6));
    if (at(gl) <= target && at(gh) >= target) {
      lo = gl;
      hi = gh;
    }
  }
  if (lo === Math.log(ENERGY_MIN) && hi === Math.log(ENERGY_MAX)) {
    if (target <= at(lo)) return { k: ENERGY_MIN, clamped: "low" as const };
    if (target >= at(hi)) return { k: ENERGY_MAX, clamped: "high" as const };
  }
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const f = metric(run(vehicle, { ...base, energyScale: Math.exp(mid) }));
    if (Math.abs(f - target) / target < 0.004) return { k: Math.exp(mid), clamped: null };
    if (f < target) lo = mid;
    else hi = mid;
  }
  return { k: Math.exp((lo + hi) / 2), clamped: null };
}

/** Model assumption: apogee as a fraction of range when only one figure is documented. */
export const CLIMB_RATIO: Record<MissileClass, number> = { manpads: 0.55, short: 0.45, medium: 0.25, long: 0.14 };
/** Model assumption: typical peak Mach by class, used when no speed is documented. */
export const CLASS_PEAK_MACH: Record<MissileClass, number> = { manpads: 2.0, short: 2.5, medium: 3.2, long: 4.5 };

const GLIDE_SHALLOW = -1;
/** Model assumption: climb angle after a vertical launch's pitch-over, by class. */
export const VERTICAL_CLIMB_DEG: Record<MissileClass, number> = { manpads: 55, short: 55, medium: 40, long: 28 };

interface Ctx {
  vehicle: VehicleConfig;
  vertical: boolean;
  minDeg: number;
  maxDeg: number;
}

function controlsOf(c: Ctx, deg: number, k: number, glide: number | null): TrajectoryControls {
  return { elevationDeg: deg, vertical: c.vertical, energyScale: k, glideDeg: glide };
}

function runTo(c: Ctx, controls: TrajectoryControls, stopAtRangeM: number | null) {
  return integrateFlight(c.vehicle, controls, { coarse: true, endFraction: END_FRACTION, record: false, stopAtRangeM });
}

/** Bisection for a monotonic f on [lo, hi]; `increasing` gives its direction. */
function bisect(f: (x: number) => number, target: number, lo: number, hi: number, increasing: boolean, iters = 16, tol = 0.004) {
  let x = (lo + hi) / 2;
  for (let i = 0; i < iters; i++) {
    x = (lo + hi) / 2;
    const v = f(x);
    if (Math.abs(v - target) / Math.max(1, Math.abs(target)) < tol) break;
    if (v < target === increasing) lo = x;
    else hi = x;
  }
  return x;
}

/** Bisection on a boolean predicate that is false at `bad` and true at `good`; returns the boundary on the good side. */
function bisectPredicate(ok: (x: number) => boolean, bad: number, good: number, iters = 14) {
  for (let i = 0; i < iters; i++) {
    const mid = (bad + good) / 2;
    if (ok(mid)) good = mid;
    else bad = mid;
  }
  return good;
}

const apogeeOf = (c: Ctx, deg: number, k: number) => runTo(c, controlsOf(c, deg, k, null), null).apogeeM;

/** Climb angle that reaches apogee H with energy k (apogee grows with the angle). */
function thetaForApogee(c: Ctx, k: number, H: number): { deg: number; status: "ok" | "low" | "high" } {
  if (apogeeOf(c, c.maxDeg, k) < H * 0.995) return { deg: c.maxDeg, status: "low" };
  if (apogeeOf(c, c.minDeg, k) > H * 1.005) return { deg: c.minDeg, status: "high" };
  return { deg: bisect((d) => apogeeOf(c, d, k), H, c.minDeg, c.maxDeg, true), status: "ok" };
}

/** Moves the energy from k until some climb angle reaches apogee H. */
function energyForApogee(c: Ctx, k: number, H: number) {
  let t = thetaForApogee(c, k, H);
  let guard = 0;
  while (t.status !== "ok" && guard++ < 16) {
    const next = t.status === "low" ? k * 1.25 : k / 1.25;
    if (next > ENERGY_MAX || next < ENERGY_MIN) break;
    k = next;
    t = thetaForApogee(c, k, H);
  }
  return { k, ...t };
}

interface Shape {
  controls: TrajectoryControls;
  stopAtRangeM: number | null;
  exact: boolean;
  energyChanged: boolean;
}

/**
 * Documented (or assumed) apogee H and range R. The flight climbs to apogee H at the anchored
 * energy and the segment ends when it arrives over R. If the apogee would come after R, the climb
 * steepens at minimum energy; if the flight falls before R, a programmed glide (and, if needed,
 * more energy) carries it there.
 */
function shapeForBoth(c: Ctx, kAnchor: number, H: number, R: number): Shape {
  const start = energyForApogee(c, kAnchor, H);
  let k = start.k;
  let deg = start.deg;
  const changed = () => Math.abs(k / kAnchor - 1) > 0.05;
  const done = (glide: number | null, exact = true): Shape => ({ controls: controlsOf(c, deg, k, glide), stopAtRangeM: R, exact, energyChanged: changed() });
  if (start.status !== "ok") return done(null, false);

  const ballistic = runTo(c, controlsOf(c, deg, k, null), R);
  if (ballistic.apogeeRangeM > R) {
    // The apogee would come after the range: steepen, solving the energy for apogee H at each angle.
    let kk = k;
    const apogeeBeforeRange = (d: number) => {
      kk = solveEnergy(c.vehicle, { elevationDeg: d, vertical: c.vertical }, (r) => r.apogeeM, H, kk).k;
      return runTo(c, controlsOf(c, d, kk, null), null).apogeeRangeM <= R;
    };
    if (!apogeeBeforeRange(c.maxDeg)) {
      deg = c.maxDeg;
      k = kk;
      return done(null, false);
    }
    deg = bisectPredicate(apogeeBeforeRange, deg, c.maxDeg);
    apogeeBeforeRange(deg);
    k = kk;
  }
  if (runTo(c, controlsOf(c, deg, k, null), R).reachedRange) return done(null);
  if (runTo(c, controlsOf(c, deg, k, GLIDE_SHALLOW), R).reachedRange) return done(GLIDE_SHALLOW);
  // Falls short even gliding: add energy, re-solving the climb for apogee H.
  for (let i = 0; i < 12; i++) {
    const next = k * 1.2;
    if (next > ENERGY_MAX) break;
    const e = energyForApogee(c, next, H);
    if (e.status !== "ok") break;
    k = e.k;
    deg = e.deg;
    if (runTo(c, controlsOf(c, deg, k, GLIDE_SHALLOW), R).reachedRange) return done(GLIDE_SHALLOW);
  }
  return done(GLIDE_SHALLOW, false);
}

/** Documented range only: anchored energy and default climb; glide, flatten or add energy to arrive over R. */
function shapeForRange(c: Ctx, kAnchor: number, defaultDeg: number, R: number): Shape {
  const reached = (deg: number, k: number, glide: number | null) => runTo(c, controlsOf(c, deg, k, glide), R).reachedRange;
  const shape = (deg: number, k: number, glide: number | null, exact = true): Shape => ({
    controls: controlsOf(c, deg, k, glide),
    stopAtRangeM: R,
    exact,
    energyChanged: Math.abs(k / kAnchor - 1) > 0.05,
  });
  if (reached(defaultDeg, kAnchor, null)) return shape(defaultDeg, kAnchor, null);
  if (reached(defaultDeg, kAnchor, GLIDE_SHALLOW)) return shape(defaultDeg, kAnchor, GLIDE_SHALLOW);
  if (reached(c.minDeg, kAnchor, GLIDE_SHALLOW)) {
    const d = bisectPredicate((x) => reached(x, kAnchor, GLIDE_SHALLOW), defaultDeg, c.minDeg);
    return shape(d, kAnchor, GLIDE_SHALLOW);
  }
  if (!reached(defaultDeg, ENERGY_MAX, GLIDE_SHALLOW)) return shape(defaultDeg, ENERGY_MAX, GLIDE_SHALLOW, false);
  const lk = bisectPredicate((x) => reached(defaultDeg, Math.exp(x), GLIDE_SHALLOW), Math.log(kAnchor), Math.log(ENERGY_MAX));
  return shape(defaultDeg, Math.exp(lk), GLIDE_SHALLOW);
}

/**
 * Solves the fly-out. Motor energy is anchored so the peak speed matches the documented speed
 * (or a typical speed for the class); the climb angle shapes the apogee and the segment ends
 * when the flight arrives over the documented range, with a programmed glide when it would fall
 * short. Energy changes only when that shape cannot meet the figures. With only an altitude, the
 * range is a model assumption (CLIMB_RATIO); with only a range, the apogee is a model output.
 */
export function solveFlight(input: FlightSpecInput): FlightSolution {
  const hasR = typeof input.rangeKm === "number" && input.rangeKm > 0;
  const hasH = typeof input.altitudeKm === "number" && input.altitudeKm > 0;
  const hasV = typeof input.speedMach === "number" && input.speedMach > 0;
  const cls = classifyMissile(input);
  const vehicle = buildVehicle(input, cls);
  const notes: string[] = [];
  const vertical = input.vertical;
  const c: Ctx = { vehicle, vertical, minDeg: vertical ? 10 : 6, maxDeg: vertical ? 86 : 84 };
  const defaultDeg = vertical ? VERTICAL_CLIMB_DEG[cls] : input.defaultElevationDeg;
  const targetMach = hasV ? input.speedMach! : CLASS_PEAK_MACH[cls];
  const kAnchor = solveEnergy(vehicle, { elevationDeg: defaultDeg, vertical, glideDeg: null }, (r) => r.maxMach, targetMach).k;
  let shape: Shape = { controls: controlsOf(c, defaultDeg, kAnchor, null), stopAtRangeM: null, exact: true, energyChanged: false };
  let assumedRangeKm: number | null = null;

  if (hasR && hasH) {
    shape = shapeForBoth(c, kAnchor, input.altitudeKm! * 1000, input.rangeKm! * 1000);
  } else if (hasH) {
    const R = (input.altitudeKm! / CLIMB_RATIO[cls]) * 1000;
    assumedRangeKm = R / 1000;
    notes.push("No maximum range is documented; the downrange distance is a model assumption.");
    shape = shapeForBoth(c, kAnchor, input.altitudeKm! * 1000, R);
  } else if (hasR) {
    shape = shapeForRange(c, kAnchor, defaultDeg, input.rangeKm! * 1000);
    notes.push("No maximum altitude is documented; the apogee is a model output.");
  } else {
    notes.push("No maximum range or altitude is publicly verified, so distances are shown in relative units.");
  }
  if (!shape.exact) notes.push("The generic airframe cannot meet the documented figures exactly; the closest modelled fly-out is shown.");
  if (shape.energyChanged) {
    notes.push(
      hasV
        ? "Meeting the documented range and altitude needed a different motor energy than the documented speed implies; compare the speeds below."
        : `Meeting the documented figures needed a different speed than the Mach ${CLASS_PEAK_MACH[cls].toFixed(1)} typical for this class.`
    );
  }
  if (!hasV) notes.push(`No speed is documented; the model starts from about Mach ${CLASS_PEAK_MACH[cls].toFixed(1)}, typical for this class.`);

  const controls = shape.controls;
  const final = integrateFlight(vehicle, controls, { coarse: false, endFraction: END_FRACTION, record: true, stopAtRangeM: shape.stopAtRangeM });
  const scaled = scaleMotor(vehicle, controls.energyScale);
  if (scaled.ispScale > 1.3) {
    notes.push("This fly-out needed more motor energy than typical solid propellants give in this generic airframe; speeds are especially illustrative.");
  }
  const status = hasR || hasH ? (shape.exact ? "matched" : "partial") : "uncalibrated";

  return {
    samples: final.samples,
    events: final.events,
    units: hasR || hasH ? "km" : "relative",
    durationS: final.endTime,
    apogeeM: final.apogeeM,
    endRangeM: final.endRangeM,
    maxMach: final.maxMach,
    maxQPa: final.maxQ,
    vehicle: { ...vehicle, phases: scaled.phases },
    missileClass: cls,
    controls,
    calibration: {
      status,
      rangeKm: hasR ? { documented: input.rangeKm!, model: final.endRangeM / 1000 } : null,
      altitudeKm: hasH ? { documented: input.altitudeKm!, model: final.apogeeM / 1000 } : null,
      speedMach: hasV ? { documented: input.speedMach!, model: final.maxMach } : null,
      assumedAltitudeKm: null,
      assumedRangeKm,
      notes,
    },
  };
}

/** Linear interpolation of the recorded state at flight time t (seconds). */
export function sampleFlight(solution: FlightSolution, t: number): FlightSample {
  const s = solution.samples;
  if (t <= s[0]!.t) return s[0]!;
  const last = s[s.length - 1]!;
  if (t >= last.t) return last;
  let lo = 0;
  let hi = s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid]!.t <= t) lo = mid;
    else hi = mid;
  }
  const a = s[lo]!;
  const b = s[hi]!;
  const k = (t - a.t) / (b.t - a.t || 1);
  const mix = (x: number, y: number) => x + (y - x) * k;
  return {
    t,
    s: mix(a.s, b.s),
    h: mix(a.h, b.h),
    v: mix(a.v, b.v),
    mach: mix(a.mach, b.mach),
    q: mix(a.q, b.q),
    mass: mix(a.mass, b.mass),
    thrust: k < 0.5 ? a.thrust : b.thrust,
    gammaDeg: mix(a.gammaDeg, b.gammaDeg),
    phase: k < 0.5 ? a.phase : b.phase,
    stage: k < 0.5 ? a.stage : b.stage,
  };
}
