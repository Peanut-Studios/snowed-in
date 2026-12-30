// All sound is made here: every effect is rendered to a buffer once, so it starts the moment play() is called.
// The music is the village music box: a slow waltz that knows one more note for every house that is lit.
const TAU = Math.PI * 2; const STORE = 'snowed-in.audio'; const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const noise = (seed) => { let a = seed; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x3fffffff - 1; }; };
function tone(d, R, at, m, len, gain, parts = [[1, 1], [2, 0.3], [3, 0.1]], att = 0.004) { const f = hz(m); const i0 = Math.floor(at * R); const n = Math.min(d.length - i0, Math.floor(len * R)); for (const [mul, amp] of parts) { if (f * mul > R * 0.45) continue; const w = (TAU * f * mul) / R; const k = Math.exp((-5 * (0.7 + mul * 0.3)) / (len * R)); let e = 1; for (let i = 0; i < n; i++) { d[i0 + i] += Math.sin(w * i) * e * amp * gain * Math.min(1, i / (att * R)) * Math.min(1, (n - i) / (0.02 * R)); e *= k; } } }
function hiss(d, R, at, len, gain, lo, hi, att = 0.004, seed = 7) { const r = noise(seed); const i0 = Math.floor(at * R); const n = Math.min(d.length - i0, Math.floor(len * R)); let a = 0; let b = 0; const ka = 1 - Math.exp((-TAU * hi) / R); const kb = 1 - Math.exp((-TAU * lo) / R); for (let i = 0; i < n; i++) { a += ka * (r() - a); b += kb * (a - b); d[i0 + i] += (a - b) * gain * Math.min(1, i / (att * R)) * (1 - i / n) ** 2; } }
const thud = (d, R, at, f0, f1, len, gain) => { const i0 = Math.floor(at * R); const n = Math.min(d.length - i0, Math.floor(len * R)); let p = 0; for (let i = 0; i < n; i++) { const t = i / n; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t * 7))) / R; d[i0 + i] += Math.sin(p) * gain * (1 - t) ** 2 * Math.min(1, i / (0.002 * R)); } };
const crunch = (d, R, at, len, gain, seed) => { const r = noise(seed); for (let i = 0; i < 14; i++) hiss(d, R, at + (len * i) / 14 + Math.abs(r()) * 0.006, 0.014 + Math.abs(r()) * 0.02, gain * (0.5 + Math.abs(r()) * 0.6), 700, 2600 + Math.abs(r()) * 2600, 0.001, seed + i * 13); };
const BOX = [[1, 1], [2, 0.22], [3.01, 0.3], [5.4, 0.12], [8.9, 0.04]]; const BELL = [[0.5, 0.5], [1, 1], [1.19, 0.4], [1.5, 0.3], [2, 0.5], [2.74, 0.25], [4.1, 0.12]]; const WOOD = [[1, 1], [2.7, 0.35], [5.2, 0.12]]; const WARM = [[1, 1], [2, 0.35], [3, 0.12]];

export const SOUNDS = {
  track: [0.12, (d, R) => { thud(d, R, 0, 190, 90, 0.09, 0.8); crunch(d, R, 0.01, 0.05, 0.5, 31); }],
  find: [1.5, (d, R) => { [74, 79, 83].forEach((m, i) => tone(d, R, i * 0.09, m, 1.2, 0.4, BOX, 0.001)); }],
  back: [1.7, (d, R) => { [74, 79, 83, 86].forEach((m, i) => tone(d, R, i * 0.1, m, 1.3, 0.36, BOX, 0.001)); tone(d, R, 0, 55, 1.2, 0.3, WARM, 0.006); }],
  trail: [2, (d, R) => { [67, 71, 74, 79, 83, 86].forEach((m, i) => tone(d, R, i * 0.11, m, 1.3, 0.32, BOX, 0.001)); }],
  door: [0.9, (d, R) => { thud(d, R, 0, 150, 70, 0.16, 0.9); hiss(d, R, 0.0, 0.05, 0.6, 500, 3000); hiss(d, R, 0.12, 0.5, 0.5, 300, 1000, 0.1, 9); tone(d, R, 0.05, 55, 0.7, 0.35, WARM, 0.01); }],
  roof: [1.5, (d, R) => { hiss(d, R, 0, 0.75, 1.6, 90, 900, 0.16, 5); thud(d, R, 0.42, 90, 34, 0.7, 1.4); hiss(d, R, 0.44, 0.9, 1.2, 140, 1500, 0.01, 77); }],
  bell: [3.6, (d, R) => { for (let i = 0; i < 3; i++) tone(d, R, i * 0.62, 62, 2.2, 0.45, BELL, 0.002); }],
  flag: [0.4, (d, R) => { thud(d, R, 0, 200, 90, 0.12, 0.9); hiss(d, R, 0.03, 0.3, 0.6, 500, 2400, 0.04); }],
  horse: [0.8, (d, R) => { [0, 0.13, 0.3, 0.43, 0.6].forEach((t, i) => thud(d, R, t, i % 2 ? 240 : 190, 100, 0.09, 0.7)); }],
  bark: [0.42, (d, R) => { for (const t of [0, 0.2]) { const i0 = Math.floor(t * R); const n = Math.floor(0.14 * R); let p = 0; for (let i = 0; i < n; i++) { const q = i / n; p += (TAU * (520 - 260 * q + 160 * Math.sin(q * 3.1))) / R; d[i0 + i] += Math.tanh(Math.sin(p) * 2.4 + Math.sin(p * 2.02) * 0.9) * 0.6 * Math.sin(q * Math.PI) ** 0.6; } hiss(d, R, t, 0.12, 0.4, 700, 2600, 0.004, 3); } }],
  no: [0.16, (d, R) => { tone(d, R, 0, 48, 0.15, 0.5, WOOD); }],
  paper: [0.2, (d, R) => { hiss(d, R, 0, 0.17, 0.8, 1200, 6000, 0.012); }],
  whistle: [2.6, (d, R) => { for (const [t, l] of [[0, 0.5], [0.72, 1.7]]) { const i0 = Math.floor(t * R); const n = Math.floor(l * R); for (const [f, a] of [[466, 0.4], [587, 0.34], [698, 0.26]]) { let p = 0; for (let i = 0; i < n; i++) { p += (TAU * f * (1 + 0.004 * Math.sin((i / R) * 34))) / R; const q = i / n; d[i0 + i] += (Math.sin(p) + 0.25 * Math.sin(p * 2)) * a * Math.min(1, i / (0.05 * R)) * Math.min(1, (1 - q) * 7); } } hiss(d, R, t, l, 0.5, 900, 3200, 0.05, 5); } }],
  steam: [2.4, (d, R) => { for (let i = 0; i < 7; i++) hiss(d, R, i * (0.26 + i * 0.02), 0.24, 0.9, 260, 1900, 0.02, 5 + i); }],
};
const QUIET = { track: 0.3, no: 0.4, paper: 0.3, flag: 0.5, horse: 0.5, bark: 0.4, steam: 0.4, whistle: 0.42 };
export function render(name, rate) { const [len, fn] = SOUNDS[name]; const d = new Float32Array(Math.ceil(len * rate)); fn(d, rate); let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); const top = QUIET[name] || 0.6; if (peak) for (let i = 0; i < d.length; i++) d[i] *= top / peak; return d; }
// Snow sliding off a shovel: soft low noise without a beat in it, made to loop without a seam.
export function renderSnow(rate) {
  const n = Math.floor(3.7 * rate); const x = Math.floor(0.4 * rate); const r = noise(77); const raw = new Float32Array(n + x); let a = 0; let b = 0; let c = 0; const k1 = 1 - Math.exp((-TAU * 900) / rate); const k2 = 1 - Math.exp((-TAU * 170) / rate);
  for (let i = -2000; i < n + x; i++) { a += k1 * (r() - a); b += k1 * (a - b); c += k2 * (b - c); if (i >= 0) raw[i] = b - c; } const d = raw.slice(0, n); for (let i = 0; i < x; i++) { const q = i / x; d[i] = raw[i] * Math.sqrt(q) + raw[n + i] * Math.sqrt(1 - q); }
  let sum = 0; for (const v of d) sum += v * v; const g = 0.05 / Math.sqrt(sum / n); for (let i = 0; i < n; i++) d[i] *= g; return d;
}
export function renderNote(m, rate) { const low = m < 62; const d = new Float32Array(Math.ceil((low ? 2.6 : 2.2) * rate)); tone(d, rate, 0, m, low ? 2.5 : 2.1, 0.5, low ? WARM : BOX, low ? 0.02 : 0.001); return d; }

// [beat, note] in three-four time, one note for each of the seventeen homes; then the bass and the after-beats.
export const TUNE = [[0, 74], [1, 79], [2, 83], [3, 81], [5, 79], [6, 76], [7, 79], [8, 74], [9, 78], [12, 74], [13, 81], [14, 84], [15, 83], [17, 81], [18, 78], [19, 81], [21, 79]];
const BASS = [43, 50, 48, 50, 42, 43, 50, 43]; const BEAT = 0.52;
const CHORD = [[59, 62], [57, 62], [60, 64], [57, 62], [57, 60], [59, 62], [57, 60], [59, 62]];

export class Audio {
  constructor() { this.on = true; this.music = true; this.digging = true; this.homes = 0; try { const s = JSON.parse(localStorage.getItem(STORE)); if (s) { this.on = s.on !== false; this.music = s.music !== false; this.digging = s.digging !== false; } } catch { /* no storage */ } this.buf = {}; this.notes = {}; this.log = []; }
  store() { try { localStorage.setItem(STORE, JSON.stringify({ on: this.on, music: this.music, digging: this.digging })); } catch { /* no storage */ } }
  // Browsers only allow sound after a click, so the first press starts it.
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C({ latencyHint: 'interactive' }); const c = this.ctx;
    this.out = c.createGain(); this.out.gain.value = this.on ? 0.9 : 0; this.out.connect(c.destination); this.sfx = c.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.22 : 0; this.mus.connect(this.out);
    this.make = (d) => { const b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); return b; }; for (const n of ['track', 'find']) this.buf[n] = this.make(render(n, c.sampleRate));
    const rest = Object.keys(SOUNDS).filter((n) => !this.buf[n]); const more = () => { const n = rest.shift(); if (n && !this.buf[n]) this.buf[n] = this.make(render(n, c.sampleRate)); if (rest.length) setTimeout(more, 25); }; setTimeout(more, 60);
    this.nextAt = c.currentTime + 14; clearInterval(this.timer); this.timer = setInterval(() => this.schedule(), 800); document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else c.resume(); });
  }
  play(name, gain = 1, rate = 1) { if (!this.ctx || !this.on) return; if (!this.buf[name]) { if (!SOUNDS[name]) return; this.buf[name] = this.make(render(name, this.ctx.sampleRate)); } const s = this.ctx.createBufferSource(); s.buffer = this.buf[name]; s.playbackRate.value = rate; const g = this.ctx.createGain(); g.gain.value = gain; s.connect(g); g.connect(this.sfx); s.start(); if (this.log.length < 400) this.log.push(name); }
  // While digging: one soft sound that follows the hand. Louder when it moves fast, silent when it rests, duller on a crust.
  dig(speed, got) {
    if (!this.ctx) return; const c = this.ctx; if (!this.bed) { const s = c.createBufferSource(); s.buffer = this.make(renderSnow(c.sampleRate)); s.loop = true; const f = this.tone = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 0.3; this.bed = c.createGain(); this.bed.gain.value = 0; s.connect(f); f.connect(this.bed); this.bed.connect(this.sfx); s.start(); }
    const v = Math.min(1, speed / 11); const want = this.digging && v > 0.03 ? v * (got > 0 ? 1 : 0.4) : 0; this.level = (this.level || 0) + (want - (this.level || 0)) * 0.22; const t = c.currentTime; this.bed.gain.setTargetAtTime(this.level, t, 0.05); this.tone.frequency.setTargetAtTime(480 + 620 * this.level, t, 0.08); clearTimeout(this.bedT); this.bedT = setTimeout(() => this.hush(), 130);
  }
  hush() { clearTimeout(this.bedT); this.level = 0; if (this.bed) this.bed.gain.setTargetAtTime(0, this.ctx.currentTime, 0.07); }
  note(m, at, gain) { if (!this.notes[m]) this.notes[m] = this.make(renderNote(m, this.ctx.sampleRate)); const s = this.ctx.createBufferSource(); s.buffer = this.notes[m]; const g = this.ctx.createGain(); g.gain.value = gain; s.connect(g); g.connect(this.mus); s.start(at); }
  // The tune as far as the village has it.
  tune(at, n, bass = true, g = 0.8) { if (!this.ctx) return; TUNE.slice(0, n).forEach(([b, m]) => this.note(m, at + b * BEAT, g)); if (bass) for (let bar = 0; bar < 8; bar++) { this.note(BASS[bar], at + bar * 3 * BEAT, 0.7); for (const q of [1, 2]) for (const m of CHORD[bar]) this.note(m, at + (bar * 3 + q) * BEAT, 0.16); } }
  schedule() { const c = this.ctx; if (!c || c.state !== 'running' || !this.on || !this.music || this.homes < 1) { if (c) this.nextAt = Math.max(this.nextAt, c.currentTime + 4); return; } if (c.currentTime + 1 < this.nextAt) return; const t = Math.max(this.nextAt, c.currentTime + 0.1); this.tune(t, this.homes, true, 0.62); this.nextAt = t + 24 * BEAT + 70 + Math.random() * 60; }
  set(what, v) { this[what] = v; this.store(); if (!this.ctx) return; const t = this.ctx.currentTime; if (what === 'on') this.out.gain.setTargetAtTime(v ? 0.9 : 0, t, 0.02); else if (what === 'music') this.mus.gain.setTargetAtTime(v ? 0.22 : 0, t, 0.2); }
}
