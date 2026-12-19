import type { SoundFrame } from "@/domain/launch-acoustics";
import type { VoiceTimbre } from "@/domain/motor-voice";

/**
 * Web Audio renderer for the launch simulator's model sound. Browser-only: construct it inside a
 * user gesture (the autoplay policy), then feed it a SoundFrame every animation frame.
 *
 * Graph: looping noise layers (roar, rumble, crackle) -> shared air-absorption low-pass -> stereo
 * pan -> dry + outdoor reverb (synthetic ground and terrain echoes) -> play/pause gate -> limiter
 * -> volume. Wind bypasses absorption. One-shot transients (ejection, ignition, separation,
 * sonic boom) get their own low-pass and pan and share the reverb.
 */

export type TransientKind = "eject_cold" | "eject_soft" | "ignition" | "separation" | "boom" | "intercept" | "second_ignition" | "hydraulic" | "hatch" | "rail" | "cover";

/** P2-5: the reflecting surroundings of each generic site (shapes the outdoor impulse response). */
export type SiteAcoustics = "proving_ground" | "coastal_range" | "scrubland" | "highland" | "naval_deck" | "exhibition_apron";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Removes any step at the loop point by pinning both ends to zero. */
function pinEnds(d: Float32Array) {
  const n = d.length;
  const a = d[0]!;
  const b = d[n - 1]!;
  for (let i = 0; i < n; i++) d[i] = d[i]! - (a + ((b - a) * i) / (n - 1));
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number, kind: "white" | "pink" | "brown", seed: number): AudioBuffer {
  const len = Math.floor(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(seed * 101 + ch * 7919);
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, brown = 0;
    for (let i = 0; i < len; i++) {
      const w = r() * 2 - 1;
      if (kind === "white") d[i] = w * 0.5;
      else if (kind === "pink") {
        // Paul Kellet's pink-noise filter.
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        brown = (brown + 0.02 * w) / 1.02;
        d[i] = brown * 3.5;
      }
    }
    if (kind !== "white") pinEnds(d);
  }
  return buf;
}

/**
 * P2-5: a looping texture built by overlap-adding random grains (90-260 ms, Hann windows) cut
 * from a recording. The grain order comes from the round's seed, so every round's roar has its own
 * grain while sharing the recording's real turbulence; left and right use different grains.
 */
function grainTexture(ctx: BaseAudioContext, source: AudioBuffer, seconds: number, seed: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(seconds * sr);
  const out = ctx.createBuffer(2, len, sr);
  const src = source.getChannelData(0);
  const ratio = source.sampleRate / sr;
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(seed * 7919 + ch * 104729 + 3);
    const d = out.getChannelData(ch);
    let pos = 0;
    while (pos < len) {
      const g = Math.floor((0.09 + 0.17 * r()) * sr);
      const start = Math.floor(r() * Math.max(1, src.length / ratio - g - 1));
      const amp = 0.85 + 0.3 * r();
      for (let k = 0; k < g; k++) {
        const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (g - 1));
        const si = Math.floor((start + k) * ratio);
        const i = (pos + k) % len;
        d[i] = d[i]! + (src[si] ?? 0) * w * amp;
      }
      pos += Math.floor(g / 2);
    }
    // Remove any DC and normalise to the level the synthetic noise had.
    let mean = 0;
    for (let i = 0; i < len; i++) mean += d[i]!;
    mean /= len;
    let peak = 0;
    for (let i = 0; i < len; i++) {
      d[i] = d[i]! - mean;
      peak = Math.max(peak, Math.abs(d[i]!));
    }
    const k = peak > 0 ? 0.55 / peak : 1;
    for (let i = 0; i < len; i++) d[i] = d[i]! * k;
  }
  return out;
}

/** Slowly wandering control signal for the roar's turbulent flutter. */
function flutterBuffer(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const len = Math.floor(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  const r = rng(seed);
  let v = 0;
  let target = 0;
  const step = Math.floor(ctx.sampleRate / 14);
  for (let i = 0; i < len; i++) {
    if (i % step === 0) target = r() * 2 - 1;
    v += (target - v) * 0.0009;
    d[i] = v;
  }
  pinEnds(d);
  return buf;
}

/** Crackle: sparse, skewed shock-like spikes (a sharp rise, then a slower relaxation). */
function crackleBuffer(ctx: BaseAudioContext, seconds: number, ratePerS: number, seed: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(seconds * sr);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(seed * 31 + ch * 977);
    const d = buf.getChannelData(ch);
    let i = 0;
    while (i < len) {
      i += Math.max(1, Math.floor((-Math.log(1 - r()) / ratePerS) * sr));
      const a = 0.25 + 0.75 * r() * r();
      const tail = Math.floor(0.0016 * sr);
      for (let k = 0; k < tail && i + k < len; k++) d[i + k] = d[i + k]! + a * Math.exp(-k / (0.00045 * sr)) - a * 0.18 * Math.exp(-k / (0.0012 * sr));
    }
  }
  return buf;
}

/**
 * P2-5: per-site reflections (illustrative, not measured at any place):
 * open desert gives a short, sparse response; scrub scatters into a soft medium tail; highland
 * ridges return distinct late echoes; the coast rolls a long low tail over the water; a ship's
 * superstructure adds dense early metallic reflections; a paved apron adds flutter between hard
 * surfaces.
 */
function siteImpulse(ctx: BaseAudioContext, site: SiteAcoustics): AudioBuffer {
  const sr = ctx.sampleRate;
  const spec: Record<SiteAcoustics, { len: number; tail: number; diffuse: number; echoes: Array<[number, number]>; early: number; lp: number }> = {
    proving_ground: { len: 1.4, tail: 0.35, diffuse: 12, echoes: [[0.9, 0.08]], early: 0, lp: 0.7 },
    scrubland: { len: 2.0, tail: 0.6, diffuse: 40, echoes: [[0.7, 0.07], [1.3, 0.05]], early: 0, lp: 0.6 },
    highland: { len: 4.0, tail: 0.9, diffuse: 24, echoes: [[0.85, 0.22], [1.7, 0.16], [2.6, 0.11], [3.3, 0.07]], early: 0, lp: 0.55 },
    coastal_range: { len: 2.8, tail: 1.0, diffuse: 30, echoes: [[1.1, 0.06]], early: 0, lp: 0.85 },
    naval_deck: { len: 1.8, tail: 0.5, diffuse: 26, echoes: [], early: 18, lp: 0.45 },
    exhibition_apron: { len: 1.8, tail: 0.45, diffuse: 20, echoes: [[0.08, 0.2], [0.16, 0.14], [0.24, 0.1], [0.32, 0.07]], early: 0, lp: 0.5 },
  };
  const p = spec[site];
  const len = Math.floor(p.len * sr);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(site.length * 131 + ch * 17 + 5);
    const d = buf.getChannelData(ch);
    // Ground reflection.
    d[Math.floor((ch ? 0.013 : 0.011) * sr)] = 0.5;
    // Dense early reflections off hard nearby structure (a ship).
    for (let e = 0; e < p.early; e++) {
      const i = Math.floor((0.004 + r() * 0.045) * sr);
      d[i] = (d[i] ?? 0) + (r() * 2 - 1) * 0.3;
    }
    // Discrete late echoes (ridges, buildings), smeared a little.
    for (const [t, a] of p.echoes) {
      const i0 = Math.floor((t + (ch ? 0.012 : 0)) * sr);
      for (let k = 0; k < Math.floor(0.05 * sr) && i0 + k < len; k++) d[i0 + k] = d[i0 + k]! + a * (r() * 2 - 1) * Math.exp(-k / (0.012 * sr));
    }
    // Diffuse scattered tail.
    for (let e = 0; e < p.diffuse; e++) {
      const t = 0.06 + r() * (p.len - 0.2);
      const amp = 0.16 * Math.exp(-t / p.tail) * (0.4 + 0.6 * r());
      const i0 = Math.floor(t * sr);
      for (let k = 0; k < Math.floor(0.03 * sr) && i0 + k < len; k++) d[i0 + k] = d[i0 + k]! + amp * (r() * 2 - 1) * Math.exp(-k / (0.008 * sr));
    }
    // Air absorbs the highs of longer paths.
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = lp * p.lp + d[i]! * (1 - p.lp);
      d[i] = lp;
    }
  }
  return buf;
}

/** Outdoor impulse response: ground reflections, terrain slap-back echoes and a rolling tail. */
function impulseResponse(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(seconds * sr);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const r = rng(seed + ch * 13);
    const d = buf.getChannelData(ch);
    const taps = ch === 0 ? [[0.011, 0.55], [0.027, 0.32], [0.063, 0.22]] : [[0.014, 0.5], [0.031, 0.3], [0.071, 0.2]];
    for (const [t, a] of taps) d[Math.floor(t! * sr)] = (d[Math.floor(t! * sr)] ?? 0) + a!;
    for (let e = 0; e < 34; e++) {
      const t = 0.12 + r() * (seconds - 0.4);
      const amp = 0.22 * Math.exp(-t / 0.7) * (0.4 + 0.6 * r());
      const i0 = Math.floor(t * sr);
      const smear = Math.floor(0.03 * sr);
      for (let k = 0; k < smear && i0 + k < len; k++) d[i0 + k] = d[i0 + k]! + amp * (r() * 2 - 1) * Math.exp(-k / (0.008 * sr));
    }
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = lp * 0.85 + (r() * 2 - 1) * 0.15;
      d[i] = d[i]! + lp * 0.06 * Math.exp(-i / sr / 0.55);
    }
  }
  return buf;
}

function transientBuffer(ctx: BaseAudioContext, kind: TransientKind, seed: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const seconds = kind === "eject_cold" ? 1.6 : kind === "boom" ? 1.3 : kind === "intercept" ? 3.2 : kind === "hydraulic" ? 3.2 : kind === "ignition" || kind === "second_ignition" ? 0.9 : 0.6;
  const len = Math.floor(seconds * sr);
  const buf = ctx.createBuffer(2, len, sr);
  const d = buf.getChannelData(0);
  const r = rng(seed);
  let lp = 0;
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const w = r() * 2 - 1;
    lp = lp * 0.65 + w * 0.35;
    let v = 0;
    if (kind === "ignition") {
      const crack = t < 0.004 ? w * (1 - t / 0.004) : 0;
      phase += (2 * Math.PI * 55) / sr;
      v = 0.9 * crack + 0.6 * lp * Math.exp(-t / 0.11) + 0.5 * Math.sin(phase) * Math.exp(-t / 0.12);
    } else if (kind === "eject_cold") {
      const f = 30 + 22 * Math.exp(-t / 0.25);
      phase += (2 * Math.PI * f) / sr;
      const attack = Math.min(1, t / 0.006);
      const hiss = Math.min(1, t / 0.03) * Math.exp(-t / 0.45);
      v = attack * Math.sin(phase) * Math.exp(-t / 0.22) + 0.45 * (w - lp) * hiss + (t < 0.003 ? 0.6 * w : 0);
    } else if (kind === "eject_soft") {
      phase += (2 * Math.PI * 80) / sr;
      v = w * Math.exp(-t / 0.018) + 0.6 * Math.sin(phase) * Math.exp(-t / 0.06);
    } else if (kind === "second_ignition") {
      // A second pulse lighting in flight: a sharper, thinner crack than the first ignition.
      const crack = t < 0.003 ? w * (1 - t / 0.003) : 0;
      phase += (2 * Math.PI * 90) / sr;
      v = 0.9 * crack + 0.45 * (w - lp) * Math.exp(-t / 0.06) + 0.3 * Math.sin(phase) * Math.exp(-t / 0.08);
    } else if (kind === "hydraulic") {
      // A hydraulic pump and rams under load: a whine rising with pressure, a little valve hiss.
      const f = 180 + 140 * Math.min(1, t / 2.4);
      phase += (2 * Math.PI * f) / sr;
      const env = Math.min(1, t / 0.3) * (t < 2.8 ? 1 : Math.max(0, 1 - (t - 2.8) / 0.4));
      v = env * (0.35 * Math.sin(phase) + 0.15 * Math.sin(phase * 2.01) + 0.12 * (w - lp));
    } else if (kind === "hatch") {
      // A heavy hatch unlatching and swinging: a clunk, a short metallic ring.
      phase += (2 * Math.PI * 410) / sr;
      v = (t < 0.004 ? w : 0) * 0.8 + 0.6 * lp * Math.exp(-t / 0.04) + 0.25 * Math.sin(phase) * Math.exp(-t / 0.18);
    } else if (kind === "rail") {
      // The round's shoes leaving the rail: a short scrape and a clank.
      phase += (2 * Math.PI * 620) / sr;
      v = (t < 0.12 ? 0.4 * (w - lp) * (1 - t / 0.12) : 0) + 0.35 * Math.sin(phase) * Math.exp(-t / 0.09);
    } else if (kind === "cover") {
      // A canister cover blown off: a dull pop.
      phase += (2 * Math.PI * 140) / sr;
      v = (t < 0.002 ? w : 0) * 0.7 + 0.5 * Math.sin(phase) * Math.exp(-t / 0.05) + 0.3 * lp * Math.exp(-t / 0.03);
    } else if (kind === "intercept") {
      // P2-10 (illustrative): a sharp crack, a deep thud and a long rumble that rolls away.
      const crack = t < 0.006 ? w * (1 - t / 0.006) : 0;
      const f = 38 + 30 * Math.exp(-t / 0.08);
      phase += (2 * Math.PI * f) / sr;
      const thud = Math.sin(phase) * Math.exp(-t / 0.18);
      const rumble = lp * (0.55 * Math.exp(-t / 0.9) + 0.25 * Math.exp(-t / 2.2)) * (0.8 + 0.2 * Math.sin(t * 9.0));
      v = 1.0 * crack + 0.9 * thud + rumble;
    } else if (kind === "separation") {
      phase += (2 * Math.PI * 70) / sr;
      v = 0.7 * lp * Math.exp(-t / 0.03) + 0.4 * Math.sin(phase) * Math.exp(-t / 0.08);
    } else {
      // N-wave: a sharp rise, a linear fall through zero, a sharp return; then a low rumble.
      const T = 0.012;
      const n = t < T ? Math.min(1, t / 0.0004) * (1 - (2 * t) / T) : 0;
      v = n + (t >= T ? 0.25 * lp * Math.exp(-(t - T) / 0.35) : 0);
    }
    d[i] = v;
  }
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]!));
  const k = peak > 0 ? 0.95 / peak : 1;
  for (let i = 0; i < len; i++) d[i] = d[i]! * k;
  buf.copyToChannel(d, 1);
  return buf;
}

export class LaunchAudioEngine {
  readonly ctx: AudioContext;
  private readonly out: GainNode;
  private readonly gate: GainNode;
  private readonly bus: GainNode;
  private readonly absorb: BiquadFilterNode;
  private readonly panner: StereoPannerNode;
  private readonly dry: GainNode;
  private readonly send: GainNode;
  private readonly wet: GainNode;
  private readonly roarHp: BiquadFilterNode;
  private readonly roarPeak: BiquadFilterNode;
  private readonly roarLp: BiquadFilterNode;
  private readonly roarGain: GainNode;
  private readonly rumbleGain: GainNode;
  private readonly crackleGain: GainNode;
  private readonly windBp: BiquadFilterNode;
  private readonly windGain: GainNode;
  private readonly reverb: ConvolverNode;
  private readonly roarIn: BiquadFilterNode;
  private readonly crackleIn: BiquadFilterNode;
  private roarSrc: AudioBufferSourceNode | null = null;
  private crackleSrc: AudioBufferSourceNode | null = null;
  private readonly buzzOsc: OscillatorNode;
  private readonly buzzBp: BiquadFilterNode;
  private readonly buzzGain: GainNode;
  private readonly whistleBp: BiquadFilterNode;
  private readonly whistleGain: GainNode;
  private voiceSeed = 0;
  private site: SiteAcoustics | null = null;
  // P3: this round's timbre (documented size and launch, plus an illustrative character).
  private readonly lowShelf: BiquadFilterNode;
  private readonly highShelf: BiquadFilterNode;
  private readonly ringPeak: BiquadFilterNode;
  private readonly lengthPeak: BiquadFilterNode;
  private readonly launcherPeak: BiquadFilterNode;
  private readonly flutterDepth: GainNode;
  private flutterSrc: AudioBufferSourceNode | null = null;
  private pitchK = 1;
  private transientRate = 1;
  private readonly rumbleIn: BiquadFilterNode;
  private rumbleSrc: AudioBufferSourceNode | null = null;
  private recordings: { ground: AudioBuffer; onboard: AudioBuffer } | null = null;
  private loading: Promise<boolean> | null = null;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly transients = new Map<TransientKind, AudioBuffer>();
  private disposed = false;

  constructor() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor({ latencyHint: "interactive" });
    this.ctx = ctx;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    this.out = this.gain(0.5);
    this.gate = this.gain(0);
    this.gate.connect(limiter);
    limiter.connect(this.out);
    this.out.connect(ctx.destination);

    this.panner = ctx.createStereoPanner();
    this.dry = this.gain(1);
    this.send = this.gain(1);
    this.wet = this.gain(0.2);
    const reverb = ctx.createConvolver();
    reverb.buffer = impulseResponse(ctx, 2.4, 11);
    this.reverb = reverb;
    this.panner.connect(this.dry);
    this.panner.connect(this.send);
    this.dry.connect(this.gate);
    this.send.connect(reverb);
    reverb.connect(this.wet);
    this.wet.connect(this.gate);

    this.absorb = this.filter("lowpass", 16_000, 0.5);
    this.bus = this.gain(1);
    // P3: the round's timbre sits between the mix and air absorption: low and high shelves for its
    // weight and brightness, then the body ring, the body's length mode and the launcher's resonance.
    this.lowShelf = this.filter("lowshelf", 120, 0.7, 0);
    this.highShelf = this.filter("highshelf", 3500, 0.7, 0);
    this.ringPeak = this.filter("peaking", 600, 6, 0);
    this.lengthPeak = this.filter("peaking", 150, 4, 0);
    this.launcherPeak = this.filter("peaking", 500, 9, 0);
    this.bus.connect(this.lowShelf);
    this.lowShelf.connect(this.highShelf);
    this.highShelf.connect(this.ringPeak);
    this.ringPeak.connect(this.lengthPeak);
    this.lengthPeak.connect(this.launcherPeak);
    this.launcherPeak.connect(this.absorb);
    this.absorb.connect(this.panner);

    // Motor roar: pink noise shaped into a broad hump around the spectral peak, with flutter.
    this.roarHp = this.filter("highpass", 60, 0.5);
    this.roarPeak = this.filter("peaking", 300, 0.8, 7);
    this.roarLp = this.filter("lowpass", 4000, 0.5);
    const flutter = this.gain(1);
    const depth = this.gain(0.22);
    this.flutterDepth = depth;
    this.flutterSrc = this.loop(flutterBuffer(ctx, 6, 2));
    this.flutterSrc.connect(depth);
    depth.connect(flutter.gain);
    this.roarGain = this.gain(0);
    this.roarIn = this.roarHp;
    this.roarSrc = this.loop(noiseBuffer(ctx, 4, "pink", 1));
    this.roarSrc.connect(this.roarHp);
    this.roarHp.connect(this.roarPeak);
    this.roarPeak.connect(this.roarLp);
    this.roarLp.connect(flutter);
    flutter.connect(this.roarGain);
    this.roarGain.connect(this.bus);

    // Low rumble (large motors, and what survives absorption at a distance).
    const rumbleLp = this.filter("lowpass", 95, 0.7);
    this.rumbleGain = this.gain(0);
    this.rumbleIn = rumbleLp;
    this.rumbleSrc = this.loop(noiseBuffer(ctx, 5, "brown", 3));
    this.rumbleSrc.connect(rumbleLp);
    rumbleLp.connect(this.rumbleGain);
    this.rumbleGain.connect(this.bus);

    // Crackle from the supersonic jet.
    const crackleHp = this.filter("highpass", 1100, 0.6);
    this.crackleGain = this.gain(0);
    this.crackleIn = crackleHp;
    this.crackleSrc = this.loop(crackleBuffer(ctx, 3, 140, 5));
    this.crackleSrc.connect(crackleHp);
    crackleHp.connect(this.crackleGain);
    this.crackleGain.connect(this.bus);

    // P2-5: a ramjet's combustion buzz (a rough sawtooth with vibrato) and its intake whistle.
    this.buzzOsc = ctx.createOscillator();
    this.buzzOsc.type = "sawtooth";
    this.buzzOsc.frequency.value = 120;
    const vib = ctx.createOscillator();
    vib.frequency.value = 6.3;
    const vibDepth = this.gain(4);
    vib.connect(vibDepth);
    vibDepth.connect(this.buzzOsc.frequency);
    vib.start();
    this.sources.push(vib);
    this.buzzBp = this.filter("bandpass", 240, 2.5);
    this.buzzGain = this.gain(0);
    this.buzzOsc.connect(this.buzzBp);
    this.buzzBp.connect(this.buzzGain);
    this.buzzGain.connect(this.bus);
    this.buzzOsc.start();
    this.sources.push(this.buzzOsc);
    this.whistleBp = this.filter("bandpass", 3000, 18);
    this.whistleGain = this.gain(0);
    this.loop(noiseBuffer(ctx, 2, "white", 13)).connect(this.whistleBp);
    this.whistleBp.connect(this.whistleGain);
    this.whistleGain.connect(this.bus);

    // Wind at the camera, or airflow over a camera riding with the missile.
    this.windBp = this.filter("bandpass", 300, 0.7);
    this.windGain = this.gain(0);
    this.loop(noiseBuffer(ctx, 3, "white", 7)).connect(this.windBp);
    this.windBp.connect(this.windGain);
    this.windGain.connect(this.gate);
  }

  private gain(v: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  private filter(type: BiquadFilterType, hz: number, q: number, gainDb = 0): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.gain.value = gainDb;
    return f;
  }

  private loop(buffer: AudioBuffer): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.start();
    this.sources.push(s);
    return s;
  }

  /** Smoothly moves the sound towards a frame of parameters (call once per animation frame). */
  update(f: SoundFrame) {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    const set = (p: AudioParam, v: number, tc = 0.045) => p.setTargetAtTime(v, now, tc);
    const hz = clamp(f.roarHz * this.pitchK, 30, 9000);
    set(this.roarGain.gain, clamp(f.roarGain, 0, 1) * 0.9);
    set(this.roarPeak.frequency, hz);
    set(this.roarHp.frequency, clamp(hz * 0.22, 20, 2000));
    set(this.roarLp.frequency, clamp(hz * 7, 400, 18_000));
    set(this.absorb.frequency, clamp(f.cutoffHz, 100, 18_000), 0.08);
    set(this.rumbleGain.gain, clamp(f.rumbleGain, 0, 1) * 0.9);
    set(this.crackleGain.gain, clamp(f.crackleGain, 0, 1) * 0.5);
    set(this.windGain.gain, clamp(f.windGain, 0, 0.6), 0.15);
    set(this.windBp.frequency, clamp(f.windHz, 100, 8000), 0.15);
    set(this.panner.pan, clamp(f.pan, -1, 1), 0.08);
    set(this.wet.gain, clamp(f.wet, 0, 1), 0.2);
    set(this.buzzGain.gain, clamp(f.buzzGain, 0, 1) * 0.5);
    set(this.buzzOsc.frequency, clamp(f.buzzHz, 30, 2000), 0.1);
    set(this.buzzBp.frequency, clamp(f.buzzHz * 2, 60, 4000), 0.1);
    set(this.whistleGain.gain, clamp(f.whistleGain, 0, 1) * 0.6);
    set(this.whistleBp.frequency, clamp(f.whistleHz, 200, 12_000), 0.1);
    set(this.dry.gain, 1 - clamp(f.wet, 0, 1) * 0.6, 0.2);
  }

  /**
   * P3: this round's timbre. Shelves, resonances and flutter glide to the new values so switching
   * rounds mid-flight does not click; without a timbre the chain is flat.
   */
  setTimbre(t: VoiceTimbre | null | undefined) {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.08);
    set(this.lowShelf.gain, t ? clamp(t.lowShelfDb, -12, 12) : 0);
    set(this.highShelf.gain, t ? clamp(t.highShelfDb, -12, 12) : 0);
    set(this.ringPeak.frequency, t ? clamp(t.ringHz, 60, 6000) : 600);
    set(this.ringPeak.gain, t ? clamp(t.ringDb, 0, 12) : 0);
    set(this.lengthPeak.frequency, t ? clamp(t.lengthModeHz, 30, 2000) : 150);
    set(this.lengthPeak.gain, t ? clamp(t.lengthModeDb, 0, 12) : 0);
    set(this.launcherPeak.frequency, t ? clamp(t.launcherHz, 60, 6000) : 500);
    set(this.launcherPeak.gain, t ? clamp(t.launcherDb, 0, 12) : 0);
    set(this.flutterDepth.gain, t ? clamp(t.flutterDepth, 0, 0.6) : 0.22);
    if (this.flutterSrc) this.flutterSrc.playbackRate.setTargetAtTime(t ? clamp(t.flutterRate, 0.25, 4) : 1, now, 0.08);
    this.pitchK = t ? clamp(t.characterK, 0.5, 2) : 1;
    this.transientRate = t ? clamp(t.transientRate, 0.5, 2) : 1;
  }

  /**
   * P2-5: this round's own noise grain. The roar and crackle loops are rebuilt from the round's
   * seed, so two rounds never share the same texture.
   */
  setVoice(seed: number, force = false) {
    if (this.disposed || (seed === this.voiceSeed && !force)) return;
    this.voiceSeed = seed;
    const swap = (old: AudioBufferSourceNode | null, buffer: AudioBuffer, into: AudioNode) => {
      try {
        old?.stop();
      } catch {
        /* already stopped */
      }
      old?.disconnect();
      const s = this.loop(buffer);
      s.connect(into);
      return s;
    };
    const rec = this.recordings;
    // With the recordings loaded, the roar and rumble are grains of real motor noise; without
    // them (still loading, or failed), seeded synthetic noise.
    this.roarSrc = swap(this.roarSrc, rec ? grainTexture(this.ctx, rec.ground, 6, seed) : noiseBuffer(this.ctx, 4, "pink", seed), this.roarIn);
    this.rumbleSrc = swap(this.rumbleSrc, rec ? grainTexture(this.ctx, rec.onboard, 7, seed + 17) : noiseBuffer(this.ctx, 5, "brown", seed + 2), this.rumbleIn);
    this.crackleSrc = swap(this.crackleSrc, crackleBuffer(this.ctx, 3, 110 + (seed % 70), seed + 5), this.crackleIn);
  }

  /**
   * P2-5: loads the generic rocket-motor recordings (resolves true when they are in use).
   * Safe to call repeatedly; the current voice is rebuilt from them once they arrive.
   */
  loadRecordings(groundUrl: string, onboardUrl: string): Promise<boolean> {
    if (this.recordings) return Promise.resolve(true);
    this.loading ??= (async () => {
      try {
        const get = async (u: string) => this.ctx.decodeAudioData(await (await fetch(u)).arrayBuffer());
        const [ground, onboard] = await Promise.all([get(groundUrl), get(onboardUrl)]);
        if (this.disposed) return false;
        this.recordings = { ground, onboard };
        if (this.voiceSeed) this.setVoice(this.voiceSeed, true);
        return true;
      } catch {
        return false;
      }
    })();
    return this.loading;
  }

  /** P2-5: the site's reflections. */
  setSite(site: SiteAcoustics) {
    if (this.disposed || site === this.site) return;
    this.site = site;
    this.reverb.buffer = siteImpulse(this.ctx, site);
  }

  /** Fades the whole mix in while the flight plays and out when it pauses. */
  setActive(on: boolean) {
    if (this.disposed) return;
    this.gate.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, on ? 0.06 : 0.1);
  }

  /** Listener volume, 0 to 1 (perceptual curve, capped well below clipping). */
  setVolume(v: number) {
    if (this.disposed) return;
    this.out.gain.setTargetAtTime(0.85 * clamp(v, 0, 1) ** 2, this.ctx.currentTime, 0.05);
  }

  /** Plays a one-shot transient through its own low-pass and pan, sharing the outdoor reverb. */
  trigger(kind: TransientKind, gain: number, cutoffHz: number, pan: number) {
    if (this.disposed || gain <= 0.0005) return;
    let buffer = this.transients.get(kind);
    if (!buffer) {
      buffer = transientBuffer(this.ctx, kind, kind.length * 17 + 3);
      this.transients.set(kind, buffer);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    // P3: small rounds crack higher, big boosters thump lower (and each round has its own pitch).
    src.playbackRate.value = this.transientRate;
    const lp = this.filter("lowpass", clamp(cutoffHz, 100, 18_000), 0.5);
    const g = this.gain(clamp(gain, 0, 1.2));
    const p = this.ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    src.connect(lp);
    lp.connect(g);
    g.connect(p);
    p.connect(this.dry);
    p.connect(this.send);
    src.onended = () => {
      src.disconnect();
      lp.disconnect();
      g.disconnect();
      p.disconnect();
    };
    src.start();
  }

  suspend() {
    if (!this.disposed && this.ctx.state === "running") void this.ctx.suspend();
  }

  resume() {
    if (!this.disposed && this.ctx.state !== "running") void this.ctx.resume();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    void this.ctx.close();
  }
}
