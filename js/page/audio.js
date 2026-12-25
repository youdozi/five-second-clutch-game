// All sound is made here from oscillators and noise: effects, the beat, and music that follows the run.
import { beat } from '../core/beat.js';

let ctx;
let master;
let music;
let sfxBus;
let noiseBuf;

export const audio = {
  muted: false,
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;
      master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.54;
      music = ctx.createGain();
      music.gain.value = 0.5;
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      music.connect(comp);
      sfxBus.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
    }

    if (ctx.state !== 'running') {
      // refused as long as nobody has pressed anything; the next press asks again
      ctx.resume().catch(() => {});
    }
  },

  setMuted(m) {
    this.muted = m;
    if (ctx) {
      master.gain.setTargetAtTime(m ? 0 : 0.54, ctx.currentTime, 0.01);
    }
  },

  suspend() {
    if (ctx) {
      ctx.suspend();
    }
  },

  resume() {
    if (ctx) {
      ctx.resume();
    }
  },

  // test hook
  meter() {
    if (!ctx) return 0;
    if (!this.an) {
      this.an = ctx.createAnalyser();
      this.an.fftSize = 32768;
      master.connect(this.an);
      this.bf = new Float32Array(32768);
    }
    this.an.getFloatTimeDomainData(this.bf);
    let m = 0;
    for (const v of this.bf) {
      m = Math.max(m, Math.abs(v));
    }
    return m;
  },

  state() {
    return ctx ? ctx.state : 'none';
  },

  duck(depth = 0.25, dur = 0.35) {
    if (!ctx) return;
    const g = music.gain;
    const n = ctx.currentTime;
    g.cancelScheduledValues(n);
    g.setValueAtTime(0.5 * depth, n);
    g.linearRampToValueAtTime(0.5, n + dur);
  },
};

function tone(f, dur, o = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const { type = 'square', v = 0.2, to = f, at = ctx.currentTime, a = 0.003, bus = sfxBus, lp } = o;
  const s = ctx.createOscillator();
  const gain = ctx.createGain();
  s.type = type;
  s.frequency.setValueAtTime(f, at);
  if (to !== f) {
    s.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  }
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(v, at + a);
  gain.gain.exponentialRampToValueAtTime(0.0008, at + dur);
  let n = s;
  if (lp) {
    const q = ctx.createBiquadFilter();
    q.frequency.value = lp;
    s.connect(q);
    n = q;
  }
  n.connect(gain);
  gain.connect(bus);
  s.start(at);
  s.stop(at + dur + 0.02);
}

function noise(dur, o = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const { type = 'bandpass', f = 1000, to = f, v = 0.3, q = 0.8, at = ctx.currentTime, a = 0.002, bus = sfxBus } = o;
  const s = ctx.createBufferSource();
  const b = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, at);
  if (to !== f) {
    b.frequency.exponentialRampToValueAtTime(to, at + dur);
  }
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(v, at + a);
  gain.gain.exponentialRampToValueAtTime(0.0008, at + dur);
  s.connect(b);
  b.connect(gain);
  gain.connect(bus);
  s.start(at, Math.random() * 0.5);
  s.stop(at + dur + 0.02);
}

const now = () => (ctx ? ctx.currentTime : 0);
const pitch = (n) => 440 * Math.pow(2, n / 12);
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];

export const sfx = {
  press() {
    tone(760, 0.04, { type: 'triangle', v: 0.16, to: 420 });
  },

  start() {
    [0, 7, 12, 19].forEach((n, i) => tone(pitch(n), 0.16, { v: 0.16, at: now() + i * 0.055 }));
    noise(0.4, { f: 400, to: 6000, v: 0.2 });
  },

  slam() {
    tone(170, 0.16, { type: 'sine', v: 0.5, to: 48 });
    noise(0.07, { f: 2600, v: 0.3 });
  },

  perfect() {
    [19, 24, 31].forEach((n, i) => tone(pitch(n), 0.3, { type: 'triangle', v: 0.15, at: now() + 0.1 + i * 0.06 }));
  },

  crowd(v = 0.6) {
    noise(0.75, { f: 900, to: 1500, q: 0.6, v: 0.28 * v, a: 0.1 });
    noise(0.6, { f: 2400, q: 2, v: 0.1 * v, a: 0.08 });
  },

  fail() {
    audio.duck(0.1, 0.7);
    [
      [7, 0],
      [6, 0.13],
      [5, 0.26],
    ].forEach(([n, d]) => tone(pitch(n - 12), 0.15, { type: 'sawtooth', v: 0.2, at: now() + d, lp: 1400 }));
    tone(pitch(-8), 0.42, { type: 'sawtooth', v: 0.24, to: pitch(-12), at: now() + 0.39, lp: 1100 });
  },

  over() {
    audio.duck(0.05, 1.4);
    [0, -2, -4, -5].forEach((n, i) =>
      tone(pitch(n - 12), 0.3, { type: 'sawtooth', v: 0.2, at: now() + i * 0.17, lp: 1200 }),
    );
    this.crowd(0.5);
  },

  boom() {
    tone(120, 0.5, { type: 'sine', v: 0.7, to: 28 });
    noise(0.55, { type: 'lowpass', f: 2600, to: 120, v: 0.75 });
  },

  snip() {
    noise(0.03, { f: 5200, v: 0.5, q: 2 });
    noise(0.05, { f: 3200, v: 0.5, q: 2, at: now() + 0.035 });
    tone(1900, 0.07, { v: 0.12, to: 700 });
  },

  pad(i) {
    const f = pitch([0, 5, 9, 12][i]);
    tone(f, 0.24, { v: 0.18, type: 'square', lp: 2600 });
    tone(f * 2, 0.14, { v: 0.08, type: 'triangle' });
  },

  tick(hot) {
    tone(hot ? 1500 : 1000, 0.035, { v: hot ? 0.17 : 0.1, type: 'square' });
  },

  puff() {
    noise(0.35, { f: 700, to: 200, v: 0.5, type: 'lowpass', a: 0.02 });
  },

  splat() {
    noise(0.13, { f: 900, to: 260, v: 0.6, q: 1.2 });
    tone(210, 0.13, { type: 'sine', v: 0.4, to: 70 });
  },

  boing() {
    tone(190, 0.22, { type: 'triangle', v: 0.3, to: 520 });
  },

  stretch(u) {
    tone(150 + u * 320, 0.04, { type: 'triangle', v: 0.09 });
  },

  fling() {
    noise(0.18, { f: 700, to: 3200, v: 0.35, a: 0.01 });
    tone(300, 0.14, { type: 'triangle', v: 0.25, to: 900 });
  },

  crank(u) {
    tone(180 + u * 720, 0.045, { type: 'square', v: 0.11, lp: 2400 });
    noise(0.02, { f: 2600, v: 0.16 });
  },

  clang() {
    [620, 933, 1410].forEach((f) => tone(f, 0.4, { type: 'triangle', v: 0.15 }));
    noise(0.05, { f: 4000, v: 0.3 });
  },

  smash() {
    this.clang();
    noise(0.3, { f: 3800, to: 1200, v: 0.4, q: 0.5 });
    tone(90, 0.2, { type: 'sine', v: 0.5, to: 40 });
  },

  munch() {
    [0, 0.1, 0.2, 0.3].forEach((d) => noise(0.05, { f: 1300, v: 0.4, q: 1, at: now() + d }));
  },

  power() {
    tone(80, 0.5, { type: 'sawtooth', v: 0.22, to: 640, lp: 2400 });
    this.crowd(1);
  },

  wrong() {
    tone(150, 0.2, { type: 'sawtooth', v: 0.25, to: 110, lp: 900 });
  },

  beam() {
    tone(900, 0.32, { type: 'sawtooth', v: 0.25, to: 90, lp: 4000 });
    noise(0.32, { f: 3000, to: 500, v: 0.4 });
  },

  warn() {
    tone(660, 0.1, { v: 0.14 });
    tone(660, 0.1, { v: 0.14, at: now() + 0.16 });
  },

  bosshit() {
    tone(240, 0.28, { type: 'square', v: 0.3, to: 60, lp: 2000 });
    noise(0.16, { f: 1700, to: 400, v: 0.6 });
  },

  roar() {
    tone(95, 0.55, { type: 'sawtooth', v: 0.4, to: 52, lp: 900 });
    noise(0.5, { type: 'lowpass', f: 700, to: 150, v: 0.5 });
  },

  faster() {
    for (let i = 0; i < 6; i++) {
      tone(pitch(i * 3 + 3), 0.08, { v: 0.12, at: now() + i * 0.05 });
    }
  },

  tap() {
    tone(420, 0.05, { type: 'triangle', v: 0.14, to: 260 });
  },

  rub(u) {
    noise(0.07, { f: 900 + u * 1500, to: 1500 + u * 1800, v: 0.22, q: 1.4, a: 0.01 });
  },

  meow() {
    tone(520, 0.34, { type: 'sawtooth', v: 0.2, to: 860, lp: 1500, a: 0.03 });
    tone(860, 0.3, { type: 'sawtooth', v: 0.16, to: 430, lp: 1500, at: now() + 0.3 });
  },

  squish(n = 1) {
    noise(0.09, { f: 1200, to: 380, v: 0.5, q: 1 });
    tone(pitch(SCALE[Math.min(n, 9)]), 0.1, { type: 'triangle', v: 0.2 });
  },

  squeak() {
    tone(1100, 0.16, { type: 'triangle', v: 0.2, to: 1700 });
    tone(1500, 0.16, { type: 'triangle', v: 0.16, to: 900, at: now() + 0.15 });
  },

  flick(i = 0) {
    noise(0.09, { f: 1400, to: 3600, v: 0.3, a: 0.006 });
    tone(pitch(SCALE[Math.min(i, 9)] + 7), 0.09, { type: 'triangle', v: 0.16 });
  },

  pump(u) {
    noise(0.1, { type: 'lowpass', f: 700 + u * 700, to: 240, v: 0.4, a: 0.008 });
    tone(130 + u * 260, 0.13, { type: 'triangle', v: 0.26, to: 210 + u * 420 });
  },

  pfft() {
    noise(0.22, { f: 700, to: 260, v: 0.36, q: 2 });
  },

  pop() {
    noise(0.09, { type: 'lowpass', f: 5200, to: 700, v: 0.8 });
    tone(320, 0.16, { type: 'sine', v: 0.5, to: 60 });
  },

  shuffle(i) {
    noise(0.08, { f: 1000 + (i % 3) * 260, to: 1700, v: 0.2, a: 0.015 });
    tone(pitch([0, 3, 7][i % 3] - 5), 0.07, { type: 'triangle', v: 0.13 });
  },

  jet() {
    noise(0.16, { type: 'lowpass', f: 500, to: 1300, v: 0.3, a: 0.02 });
  },

  pass(n) {
    tone(pitch(SCALE[Math.min(n * 2, 9)] + 7), 0.18, { type: 'triangle', v: 0.24 });
    noise(0.14, { f: 900, to: 2600, v: 0.16, a: 0.03 });
  },

  block(n) {
    tone(pitch(SCALE[Math.min(n, 9)] - 5), 0.14, { type: 'square', v: 0.18, lp: 1700 });
    noise(0.05, { f: 1500, v: 0.4, q: 1 });
  },

  plug(n) {
    noise(0.03, { f: 2400, v: 0.4 });
    tone(pitch([0, 4, 7, 12, 16][n] - 5), 0.2, { type: 'triangle', v: 0.28, at: now() + 0.02 });
  },

  smack(n) {
    noise(0.08, { f: 1600, to: 600, v: 0.7, q: 0.7 });
    tone(pitch(SCALE[Math.min(n * 2, 9)]), 0.16, { type: 'square', v: 0.2, lp: 2200 });
  },

  helmet() {
    tone(880, 0.16, { type: 'triangle', v: 0.24, to: 620 });
    tone(620, 0.16, { type: 'triangle', v: 0.18, to: 430, at: now() + 0.13 });
  },

  half() {
    [12, 16, 19].forEach((n, i) => tone(pitch(n), 0.22, { type: 'triangle', v: 0.18, at: now() + 0.08 + i * 0.07 }));
  },

  burnt() {
    noise(0.25, { f: 1500, to: 300, v: 0.25, a: 0.01 });
    tone(pitch(-3), 0.2, { type: 'triangle', v: 0.14, to: pitch(-10) });
  },

  revive() {
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) =>
      tone(pitch(n), 0.3, { type: i % 2 ? 'triangle' : 'square', v: 0.12, lp: 3200, at: now() + i * 0.06 }),
    );
    this.crowd(1.2);
  },

  clutch() {
    audio.duck(0.05, 0.8);
    tone(58, 0.7, { type: 'sine', v: 0.8, to: 34 });
    noise(0.7, { type: 'lowpass', f: 1200, to: 90, v: 0.4 });
    [0, 0.32].forEach((d) => tone(72, 0.16, { type: 'sine', v: 0.7, to: 40, at: now() + 0.3 + d }));
  },

  stage(s) {
    audio.duck(0.2, 0.8);
    const r = [0, 0, 2, 4, 5, 7][s];
    [0, 7, 12, 16, 19].forEach((n, i) =>
      tone(pitch(n + r - 5), 0.26, { type: 'square', v: 0.12, lp: 2600, at: now() + i * 0.07 }),
    );
    noise(0.5, { f: 500, to: 3000, v: 0.22, a: 0.2 });
    this.crowd(0.35 + s * 0.17);
  },

  champ() {
    audio.duck(0.1, 1.2);
    [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) =>
      tone(pitch(n), i > 7 ? 0.9 : 0.22, { type: 'square', v: 0.13, lp: 3000, at: now() + i * 0.11 }),
    );
    this.crowd(1.5);
    noise(1.6, { f: 1200, to: 1800, v: 0.3, a: 0.3, q: 0.5 });
  },

  named() {
    [7, 12, 19].forEach((n, i) => tone(pitch(n), 0.2, { type: 'triangle', v: 0.2, at: now() + i * 0.07 }));
  },

  // every task answers in its own voice
  won(id, streak = 1) {
    const [ty, ns, gap, len] = WON[id] || WON.cut;
    const b = SCALE[Math.min(streak, 6)];
    ns.forEach((n, i) =>
      tone(pitch(b + n), len, { v: ty === 'square' ? 0.12 : 0.19, type: ty, lp: 3000, at: now() + i * gap }),
    );
    this.crowd(0.5 + Math.min(streak, 12) * 0.04);
  },

  failed(id) {
    audio.duck(0.1, 0.7);
    const [ty, ns, gap, bend] = LOST[id] || LOST.cut;
    ns.forEach((n, i) =>
      tone(pitch(n - 12), i === ns.length - 1 ? 0.42 : gap * 1.15, {
        type: ty,
        v: ty === 'sawtooth' ? 0.19 : 0.26,
        to: pitch(n - 12 + (i === ns.length - 1 ? bend : 0)),
        lp: 1300,
        at: now() + i * gap,
      }),
    );
  },

  laugh() {
    [0, 0.11, 0.22, 0.33].forEach((d, i) =>
      tone(260 - i * 22, 0.08, { type: 'square', v: 0.18, at: now() + d, lp: 1200 }),
    );
  },
};

// wave, notes, gap, length
const WON = {
  cut: ['square', [3, 7, 10, 15], 0.045, 0.2],
  copy: ['triangle', [3, 8, 12, 15, 20], 0.05, 0.16],
  sneak: ['triangle', [15, 12, 15, 19], 0.07, 0.14],
  stop: ['square', [3, 3, 15], 0.06, 0.22],
  catch: ['triangle', [10, 15, 19, 22], 0.04, 0.3],
  spot: ['square', [15, 10, 15], 0.06, 0.15],
  sling: ['triangle', [3, 6, 10, 6, 15], 0.05, 0.14],
  spin: ['square', [3, 5, 7, 10, 12, 15], 0.032, 0.16],
  wipe: ['triangle', [19, 22, 27], 0.05, 0.26],
  bugs: ['square', [3, 15, 3, 15], 0.055, 0.1],
  sort: ['triangle', [7, 10, 7, 15], 0.055, 0.16],
  pump: ['triangle', [0, 3, 7, 10, 15, 22], 0.035, 0.2],
  guard: ['square', [3, 10, 15], 0.075, 0.24],
  link: ['square', [7, 11, 14, 19], 0.05, 0.2],
  cups: ['triangle', [15, 14, 15, 19], 0.06, 0.18],
  fly: ['triangle', [3, 10, 15, 22, 27], 0.045, 0.2],
  beam: ['square', [3, 7, 10, 15, 19], 0.06, 0.32],
  cannon: ['square', [3, 3, 10, 15, 22], 0.065, 0.3],
  fakes: ['square', [15, 10, 7, 15, 19], 0.06, 0.3],
  rally: ['square', [3, 10, 3, 15, 22], 0.06, 0.3],
  final: ['square', [3, 7, 10, 15, 19, 22, 27], 0.07, 0.4],
};

// wave, notes, gap, final bend
const LOST = {
  cut: ['sawtooth', [7, 6, 5, 4], 0.12, -4],
  copy: ['triangle', [12, 8, 5, 0], 0.1, -3],
  sneak: ['triangle', [0, 5, 0], 0.15, -7],
  stop: ['sawtooth', [12, 0], 0.16, -9],
  catch: ['triangle', [19, 14, 9, 4], 0.08, -5],
  spot: ['sawtooth', [3, 3, -2], 0.14, -2],
  sling: ['triangle', [10, 4, 10, 2], 0.1, -8],
  spin: ['sawtooth', [9, 7, 4, 0], 0.15, -10],
  wipe: ['triangle', [7, 12, 3], 0.13, -6],
  bugs: ['triangle', [15, 14, 13, 8], 0.08, -5],
  sort: ['sawtooth', [4, 4, -3], 0.13, -3],
  pump: ['triangle', [19, 7, 1], 0.1, -11],
  guard: ['sawtooth', [5, 1, 5, -2], 0.1, -4],
  link: ['sawtooth', [8, 2], 0.2, -12],
  cups: ['triangle', [7, 8, 7, 1], 0.11, -5],
  fly: ['triangle', [22, 17, 12, 7, 2], 0.075, -7],
  beam: ['sawtooth', [6, 5, 0], 0.15, -6],
  cannon: ['sawtooth', [7, 3, -1], 0.15, -5],
  fakes: ['sawtooth', [8, 6, 8, 0], 0.12, -4],
  rally: ['sawtooth', [3, -1, -5], 0.15, -5],
  final: ['sawtooth', [7, 6, 5, 0], 0.18, -8],
};

const BASS = [0, 12, 0, 0, 12, 0, 10, 12];
const LEAD = [12, 15, 19, 22, 19, 15, 12, 10, 12, 19, 24, 22, 19, 15, 17, 15];

// layer: 0 menu, 1 play, 2 hot streak, 3 boss, 4 last life, 5 champion. Each stage adds a voice and has its own chords.
const CH = [
  [0, 0, -4, -2],
  [0, 0, -4, -2],
  [0, 3, -4, -2],
  [0, -4, 3, -2],
  [0, 5, -4, -2],
  [0, -4, 3, 7],
];

const KEYS = [0, 0, 2, 3, 5, 7];

export function musicTick(nowG, layer, lv, stage = 1) {
  if (!ctx || ctx.state !== 'running') {
    beat.next = Math.ceil(beat.at(nowG) * 4);
    return;
  }

  if (beat.time(beat.next / 4) < nowG - 0.1) {
    beat.next = Math.ceil(beat.at(nowG) * 4);
  }

  while (beat.time(beat.next / 4) < nowG + 0.13) {
    const s = beat.next++;
    const i = s & 15;
    const bar = (s >> 4) & 3;
    const a = Math.max(ctx.currentTime, ctx.currentTime + beat.time(s / 4) - nowG);
    const o = { at: a, bus: music };
    const key = KEYS[stage] || 0;
    const chord = (CH[stage] || CH[0])[bar];
    const root = -24 + key + (layer === 3 ? [0, 1, 0, -1][bar] : chord);
    if (layer === 0) {
      if (i % 8 === 0) {
        tone(110, 0.16, { ...o, type: 'sine', v: 0.32, to: 45 });
      }
      if (i % 4 === 2) {
        noise(0.03, { ...o, type: 'highpass', f: 7000, v: 0.08 });
      }
      if (i % 2 === 0) {
        tone(pitch(root + 12 + BASS[i >> 1]), 0.14, { ...o, type: 'triangle', v: 0.13 });
      }
      if (i % 4 === 0 && bar % 2) {
        tone(pitch(chord + LEAD[i] - 12), 0.22, { ...o, type: 'triangle', v: 0.07 });
      }
      continue;
    }

    if (layer === 4) {
      if (i === 0 || i === 3) {
        tone(70, 0.2, { ...o, type: 'sine', v: i ? 0.6 : 0.9, to: 38 });
      }
      if (i % 4 === 0) {
        tone(pitch(root + (i === 12 ? 13 : 12)), 0.26, { ...o, type: 'triangle', v: 0.2 });
      }
      if (i % 2 === 0) {
        noise(0.025, { ...o, type: 'highpass', f: 6500, v: 0.09 });
      }
      if (i % 8 === 4) {
        tone(pitch(root + 24), 0.3, { ...o, type: 'sawtooth', v: 0.07, lp: 900, a: 0.05 });
      }
      continue;
    }

    if (i % 4 === 0) {
      tone(150, 0.17, { ...o, type: 'sine', v: 0.72, to: 42 });
    }

    if (i % 8 === 4) {
      if (stage === 1) {
        noise(0.05, { ...o, f: 2600, v: 0.3, q: 1.5 });
      } else {
        noise(0.13, { ...o, f: 1900, v: 0.38, q: 0.5 });
        tone(230, 0.08, { ...o, type: 'triangle', v: 0.2, to: 130 });
      }
    }

    if (i % 2 === 0) {
      noise(i % 4 === 2 ? 0.06 : 0.03, { ...o, type: 'highpass', f: 7000, v: i % 4 === 2 ? 0.15 : 0.07 });
    }

    if (stage > 2 && i % 2) {
      noise(0.02, { ...o, type: 'highpass', f: 8000, v: 0.055 });
    }

    if (stage === 1) {
      if (i % 2 === 0) {
        tone(pitch(root + 12 + BASS[i >> 1]), 0.14, { ...o, type: 'triangle', v: 0.28 });
      }
    } else if (i % 2 === 0) {
      tone(pitch(root + BASS[i >> 1]), 0.15, { ...o, type: 'sawtooth', v: 0.28, lp: 620 + stage * 90 });
    }

    if (stage === 1 && i % 4 === 2) {
      tone(pitch(chord + [12, 15, 19, 15][i >> 2]), 0.1, { ...o, type: 'triangle', v: 0.09 });
    }

    if (stage === 2 && i % 4 === 2) {
      [12, 15, 19].forEach((n) =>
        tone(pitch(key + chord + n - 12), 0.09, { ...o, type: 'square', v: 0.035, lp: 2200 }),
      );
    }

    if (layer === 2 || stage > 2 || layer === 5) {
      tone(pitch(key + chord + LEAD[(i + bar * 4) & 15] - 12), 0.09, {
        ...o,
        type: stage === 3 ? 'triangle' : 'square',
        v: layer === 2 || layer === 5 ? 0.07 : 0.042,
        lp: 2800,
      });
    }

    if (stage > 3 && i === 0) {
      [0, 7, 12, 15].forEach((n) =>
        tone(pitch(key + chord + n - 12), 1.1, { ...o, type: 'sawtooth', v: 0.032, lp: 1100, a: 0.12 }),
      );
    }

    if (stage === 5 && i % 8 === 0) {
      tone(pitch(key + chord + (bar % 2 ? 24 : 19)), 0.3, { ...o, type: 'triangle', v: 0.08 });
    }

    if (layer === 3 && i % 4 === 2) {
      tone(pitch(root + 24 + (i > 8 ? 1 : 6)), 0.1, { ...o, type: 'square', v: 0.09, lp: 1600 });
    }
  }
}
