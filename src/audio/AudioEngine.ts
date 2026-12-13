/**
 * Procedural soundscape: everything is synthesised at runtime, no audio files.
 * The mix is split into a constant machinery bed, speed-dependent water noise,
 * and one-shot cues (sonar, alarms, switches, ballast). Attached to the game
 * loop and driven by the submarine state.
 */
export interface AudioState {
  throttle: number;
  rpm: number;
  speedKnots: number;
  depth: number;
  underwater: boolean;
}

type NoiseKind = 'water' | 'air' | 'creak';

function makeNoiseBuffer(ctx: AudioContext, seconds = 2.5): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      // slightly brown: a lowpassed white source feels like water, not hiss
      last = last * 0.965 + white * 0.035;
      data[i] = last * 4.2;
    }
  }
  return buffer;
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private engineBus!: GainNode;
  private waterBus!: GainNode;
  private ambientBus!: GainNode;
  private cueBus!: GainNode;
  private humA!: OscillatorNode;
  private humB!: OscillatorNode;
  private humGain!: GainNode;
  private washGain!: GainNode;
  private washFilter!: BiquadFilterNode;
  private rushGain!: GainNode;
  private rushFilter!: BiquadFilterNode;
  private creakTimer = 14;
  private pingTimer = 26;
  private started = false;
  private paused = false;
  private volume = 0.8;
  private noiseBuffer: AudioBuffer | null = null;
  private alarmNodes: { osc: OscillatorNode; gain: GainNode } | null = null;

  get ready() {
    return this.started;
  }

  /** Must be called from a user gesture. Idempotent. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.started = true;
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.started = true;

    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);

    this.engineBus = ctx.createGain();
    this.engineBus.gain.value = 0;
    this.engineBus.connect(this.master);
    this.waterBus = ctx.createGain();
    this.waterBus.gain.value = 0;
    this.waterBus.connect(this.master);
    this.ambientBus = ctx.createGain();
    this.ambientBus.gain.value = 0.5;
    this.ambientBus.connect(this.master);
    this.cueBus = ctx.createGain();
    this.cueBus.gain.value = 0.85;
    this.cueBus.connect(this.master);

    // Machinery: 58 Hz motor with a detuned harmonic and a soft lowpass.
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0.04;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 220;
    humFilter.Q.value = 0.7;
    this.humGain.connect(humFilter).connect(this.engineBus);
    this.humA = ctx.createOscillator();
    this.humA.type = 'sawtooth';
    this.humA.frequency.value = 58;
    this.humB = ctx.createOscillator();
    this.humB.type = 'triangle';
    this.humB.frequency.value = 116;
    const humB2 = ctx.createGain();
    humB2.gain.value = 0.35;
    this.humA.connect(this.humGain);
    this.humB.connect(humB2).connect(this.humGain);
    this.humA.start();
    this.humB.start();

    // Propeller wash and water rush share the noise source but have separate
    // filters so each can be shaped independently.
    this.noiseBuffer = makeNoiseBuffer(ctx);
    const wash = ctx.createBufferSource();
    wash.buffer = this.noiseBuffer;
    wash.loop = true;
    this.washFilter = ctx.createBiquadFilter();
    this.washFilter.type = 'bandpass';
    this.washFilter.frequency.value = 420;
    this.washFilter.Q.value = 0.65;
    this.washGain = ctx.createGain();
    this.washGain.gain.value = 0;
    wash.connect(this.washFilter).connect(this.washGain).connect(this.waterBus);
    wash.start();

    const rush = ctx.createBufferSource();
    rush.buffer = this.noiseBuffer;
    rush.loop = true;
    rush.playbackRate.value = 0.83;
    this.rushFilter = ctx.createBiquadFilter();
    this.rushFilter.type = 'lowpass';
    this.rushFilter.frequency.value = 900;
    this.rushGain = ctx.createGain();
    this.rushGain.gain.value = 0;
    rush.connect(this.rushFilter).connect(this.rushGain).connect(this.waterBus);
    rush.start();

    // Deep-water ambience: a slow, almost infrasonic bed.
    const abyss = ctx.createOscillator();
    abyss.type = 'sine';
    abyss.frequency.value = 31;
    const abyssGain = ctx.createGain();
    abyssGain.gain.value = 0.035;
    const abyssLfo = ctx.createOscillator();
    abyssLfo.type = 'sine';
    abyssLfo.frequency.value = 0.07;
    const abyssLfoGain = ctx.createGain();
    abyssLfoGain.gain.value = 0.012;
    abyssLfo.connect(abyssLfoGain).connect(abyssGain.gain);
    abyss.connect(abyssGain).connect(this.ambientBus);
    abyss.start();
    abyssLfo.start();

    this.startAmbient();
  }

  private startAmbient() {
    if (!this.ctx) return;
    // A cautious ping every ~26 s, through a long echo. It tells you the water
    // is out there even when nothing is visible.
    const loop = () => {
      if (!this.ctx || this.paused) return;
      this.ping(0.35);
      this.pingTimer = 24 + Math.random() * 20;
      window.setTimeout(loop, this.pingTimer * 1000);
    };
    window.setTimeout(loop, 9000);
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!this.ctx) return;
    const target = paused ? 0.12 : 1;
    this.master.gain.setTargetAtTime(this.volume * target, this.ctx.currentTime, 0.25);
  }

  /** Called every frame. Inputs are smoothed inside the audio graph. */
  update(dt: number, state: AudioState) {
    if (!this.ctx || !this.started) return;
    const t = this.ctx.currentTime;
    const rpm = Math.max(0, Math.min(1, state.rpm));
    const speed = Math.min(1, state.speedKnots / 12);
    const depth = Math.max(0, state.depth);

    // engine grows with rpm; propeller wash with speed
    const engineTarget = this.paused ? 0.1 : 0.35 + rpm * 0.65;
    this.engineBus.gain.setTargetAtTime(engineTarget * 0.30, t, 0.4);
    this.humA.frequency.setTargetAtTime(52 + rpm * 20, t, 1.2);
    this.humB.frequency.setTargetAtTime(104 + rpm * 38, t, 1.2);

    const washTarget = this.paused ? 0 : Math.min(1, speed * 1.4 + rpm * 0.25);
    this.washGain.gain.setTargetAtTime(washTarget * 0.22, t, 0.35);
    this.washFilter.frequency.setTargetAtTime(320 + speed * 900 + rpm * 180, t, 0.5);

    const rushTarget = this.paused ? 0 : (state.underwater ? 0.05 : 0.12) + speed * 0.3;
    this.rushGain.gain.setTargetAtTime(rushTarget * 0.14, t, 0.5);
    this.rushFilter.frequency.setTargetAtTime(420 + speed * 700 + depth * 1.2, t, 0.6);

    // creaks get more likely deep and cold
    this.creakTimer -= dt;
    if (this.creakTimer <= 0) {
      this.creakTimer = 16 + Math.random() * 40;
      this.creak(depth);
    }

    this.ambientBus.gain.setTargetAtTime(this.paused ? 0.05 : 0.22 + Math.min(0.2, depth / 900), t, 1.2);
  }

  /** Short filtered noise burst: hull settling, a valve, a footstep. */
  creak(depth = 40) {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 90 + Math.random() * 120;
    f.Q.value = 3.5;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const len = 0.5 + Math.random() * 0.9;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.06 + Math.min(0.12, depth / 5000), now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    src.connect(f).connect(g).connect(this.cueBus);
    src.start(now);
    src.stop(now + len + 0.1);
  }

  ping(level = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 1.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.075 * level, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    const delay = ctx.createDelay(2.5);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.4;
    osc.connect(g);
    g.connect(this.cueBus);
    g.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(this.cueBus);
    osc.start(now);
    osc.stop(now + 2.4);
  }

  click(freq = 1800, level = 0.05) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g).connect(this.cueBus);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** 1.2 s ballast flood/blow: a broad rush that rises and falls. */
  ballast(blow: boolean) {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = blow ? 'highpass' : 'lowpass';
    f.frequency.value = blow ? 900 : 340;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(blow ? 0.25 : 0.18, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    src.connect(f).connect(g).connect(this.cueBus);
    src.start(now);
    src.stop(now + 1.9);
  }

  alarm(on: boolean) {
    if (!this.ctx) return;
    if (on && !this.alarmNodes) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 520;
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      lfo.frequency.value = 1.6;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain).connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = 0.03;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1200;
      osc.connect(f).connect(g).connect(this.cueBus);
      osc.start();
      lfo.start();
      this.alarmNodes = { osc, gain: g };
    } else if (!on && this.alarmNodes) {
      const { osc, gain } = this.alarmNodes;
      const now = this.ctx.currentTime;
      gain.gain.setTargetAtTime(0, now, 0.15);
      osc.stop(now + 0.6);
      this.alarmNodes = null;
    }
  }

  dispose() {
    this.alarm(false);
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.started = false;
  }
}
