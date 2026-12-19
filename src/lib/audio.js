// Procedural sound design (Web Audio) — no asset files needed.
let ctx, master, ambient, muted = false, volume = 0.7, started = false;
const listeners = new Set();

function noiseBuffer(seconds = 2) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export const audio = {
  get muted() {
    return muted;
  },
  get started() {
    return started;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  init() {
    if (ctx) {
      ctx.resume?.();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    started = true;
    this.startAmbient();
  },
  setMuted(m) {
    muted = m;
    if (master) master.gain.setTargetAtTime(m ? 0 : volume, ctx.currentTime, 0.05);
    listeners.forEach((f) => f(m));
  },
  toggle() {
    this.setMuted(!muted);
    return muted;
  },
  startAmbient() {
    if (!ctx || ambient) return;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 4);
    g.connect(master);
    [55, 55.7, 82.4, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 ? 'sawtooth' : 'sine';
      o.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = i === 0 ? 0.22 : 0.06;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      o.connect(lp).connect(og).connect(g);
      o.start();
    });
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(3);
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    bp.Q.value = 0.6;
    const ng = ctx.createGain();
    ng.gain.value = 0.035;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lg = ctx.createGain();
    lg.gain.value = 250;
    lfo.connect(lg).connect(bp.frequency);
    lfo.start();
    n.connect(bp).connect(ng).connect(g);
    n.start();
    ambient = g;
  },
  _noise(dur, { type = 'lowpass', f0 = 2000, f1 = 80, gain = 0.8, attack = 0.005 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuffer(Math.ceil(dur) + 1);
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt).connect(g).connect(master);
    s.start(t);
    s.stop(t + dur + 0.1);
  },
  _tone(freq, dur, { type = 'sine', gain = 0.3, slideTo, delay = 0 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  thunder(big = false) {
    this._noise(big ? 3.2 : 1.8, { f0: big ? 900 : 600, f1: 50, gain: big ? 1 : 0.6, attack: 0.02 });
    this._tone(big ? 48 : 60, big ? 2.4 : 1.4, { gain: 0.5, slideTo: 28 });
  },
  crackle() {
    this._noise(0.35, { type: 'highpass', f0: 3000, f1: 6000, gain: 0.25 });
  },
  whoosh() {
    this._noise(2.2, { type: 'bandpass', f0: 200, f1: 3500, gain: 0.7, attack: 1.4 });
    this._tone(70, 2.2, { type: 'sawtooth', gain: 0.18, slideTo: 380 });
  },
  boom() {
    this._tone(90, 1.6, { gain: 0.8, slideTo: 24 });
    this._noise(1.4, { f0: 1200, f1: 60, gain: 0.7 });
  },
  hover() {
    this._tone(1400, 0.05, { type: 'square', gain: 0.03 });
  },
  click() {
    this._tone(520, 0.06, { type: 'square', gain: 0.07, slideTo: 260 });
  },
  granted() {
    [392, 523, 784].forEach((f, i) => this._tone(f, 0.7, { type: 'triangle', gain: 0.18, delay: i * 0.11 }));
    this._tone(98, 1.2, { gain: 0.35, slideTo: 196 });
  },
  denied() {
    this._tone(150, 0.5, { type: 'sawtooth', gain: 0.3, slideTo: 90 });
    this._tone(142, 0.5, { type: 'sawtooth', gain: 0.3, slideTo: 80, delay: 0.14 });
    this._noise(0.4, { f0: 900, f1: 120, gain: 0.35 });
  },
  vault() {
    this._tone(60, 1.4, { gain: 0.7, slideTo: 30 });
    this._noise(2.8, { type: 'lowpass', f0: 500, f1: 70, gain: 0.5, attack: 0.3 });
    for (let i = 0; i < 4; i++) this._tone(180 - i * 20, 0.12, { type: 'square', gain: 0.12, delay: i * 0.18 });
  },
};
