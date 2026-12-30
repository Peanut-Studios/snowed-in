// The rules: digging, who comes home, what is found, the people who dig on their own. No page, no clock of its own.
import { W, D, CELL, NX, NZ, F, BUILDINGS, byId, doorstep } from './village.js';
import { Snow, FULL, BASE, ROOF, N, PER, LOADS, BLOCK, BX, BZ, at, levelY } from './snow.js';
import { HOMES, FINDS, TRAILS } from './story.js';

export { FULL, BASE, PER, LOADS };
export const DOORS = Object.fromEntries(BUILDINGS.filter((b) => b.id !== 'none').map((b) => [b.id, doorstep(b)]));
export const PEOPLE = Object.values(HOMES).reduce((a, h) => a + h.crew + (h.extra || 0), 0);
export const THINGS = FINDS.length + TRAILS.length;
export const BELL = { need: 700, lasts: 600 }; export const PLOUGH = { need: 900, max: 28, r: 1.9 };

const cellsIn = (x, z, r, ok = () => true) => { const out = []; for (let k = Math.max(0, Math.floor((z - r) / CELL)); k <= Math.min(NZ - 1, Math.floor((z + r) / CELL)); k++) for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(NX - 1, Math.floor((x + r) / CELL)); i++) { const dx = (i + 0.5) * CELL - x; const dz = (k + 0.5) * CELL - z; if (dx * dx + dz * dz < r * r && ok(i, k)) out.push(at(i, k)); } return out; };
const cellsBox = (x, z, w, d) => { const out = []; for (let k = 0; k < NZ; k++) { const cz = (k + 0.5) * CELL; if (Math.abs(cz - z) > d / 2) continue; for (let i = 0; i < NX; i++) if (Math.abs((i + 0.5) * CELL - x) <= w / 2 && BASE[at(i, k)] === 0) out.push(at(i, k)); } return out; };
export const DOORCELLS = Object.fromEntries(Object.entries(DOORS).map(([id, s]) => [id, cellsBox(s.x, s.z, s.w, s.d)]));
export const ROOFCELLS = BUILDINGS.map(() => []); for (let c = 0; c < N; c++) if (ROOF[c] >= 0 && FULL[c] > BASE[c]) ROOFCELLS[ROOF[c]].push(c);
const ROOF0 = ROOFCELLS.map((l) => l.reduce((a, c) => a + FULL[c] - BASE[c], 0));
const BLOCK0 = new Float32Array(BX * BZ); for (let c = 0; c < N; c++) BLOCK0[(Math.floor(c / NX) >> 3) * BX + ((c % NX) >> 3)] += Math.max(0, FULL[c] - BASE[c]);

// Every trail as a row of points, 0.9 m apart, with the direction it runs in.
export const NODES = Object.fromEntries(TRAILS.map((t) => { const out = []; let rest = 0; for (let i = 1; i < t.path.length; i++) { const [ax, az] = t.path[i - 1]; const [bx, bz] = t.path[i]; const len = Math.hypot(bx - ax, bz - az); let s = rest; for (; s < len; s += 0.9) out.push({ x: ax + ((bx - ax) * s) / len, z: az + ((bz - az) * s) / len, a: Math.atan2(bx - ax, bz - az) }); rest = s - len; } return [t.id, out]; }));
export const trailY = (c, day) => FULL[c] * (day === 9 ? 0.955 : F[day]);
export const findY = (c, day) => Math.max(BASE[c], day === 1 ? 0 : levelY(c, day - 1));

// What lies where, once for all games: the cells of each thing, how far down one may dig there, and where the others stop.
const PIECES = [];
for (const f of FINDS) PIECES.push({ find: f, x: f.x, z: f.z, r: f.r, cells: cellsIn(f.x, f.z, f.r), wide: cellsIn(f.x, f.z, f.r + 0.9), y: (c) => findY(c, f.day), top: f.h + 0.4 });
for (const t of TRAILS) NODES[t.id].forEach((n, i) => PIECES.push({ trail: t, i, x: n.x, z: n.z, r: 0.6, cells: cellsIn(n.x, n.z, 0.6), wide: cellsIn(n.x, n.z, 1), y: (c) => Math.max(BASE[c], trailY(c, t.day)), top: 0.3 }));
const ATCELL = new Map(); PIECES.forEach((p, i) => { p.id = i; for (const c of p.wide) { if (!ATCELL.has(c)) ATCELL.set(c, []); ATCELL.get(c).push(i); } p.set = new Set(p.cells); });
export const DOORSET = new Map(); for (const [id, l] of Object.entries(DOORCELLS)) for (const c of l) DOORSET.set(c, id);

export class Game {
  constructor() {
    this.snow = new Snow(); this.freed = []; this.found = []; this.seen = Object.fromEntries(TRAILS.map((t) => [t.id, NODES[t.id].map(() => 0)])); this.walked = [];
    this.done = PIECES.map(() => 0); // 1 = nothing keeps the shovel away any more
    this.loose = []; this.time = 0; this.hand = 0; this.bell = 0; this.ringing = 0; this.plough = 0; this.horse = null; this.flag = null; this.dog = null; this.over = false; this.last = null; this.crews = []; this.queue = []; this.slides = []; this.roofs = BUILDINGS.map(() => 0); this.scan = 0; this.where = { x: 18, z: 70 };
    for (const c of ATCELL.keys()) this.reguard(c); for (const c of DOORSET.keys()) this.reguard(c);
  }
  emit(type, data = {}) { this.queue.push({ type, ...data }); } drain() { const q = this.queue; this.queue = []; return q; }
  has(id) { return this.found.includes(id); } home(id) { return this.freed.includes(id); }
  gifts(kind) { let n = 0; for (const id of this.freed) { const g = id === 'fire' ? 'crew' : id === 'barn' ? 'dog' : HOMES[id].gift[0]; if (g === kind) n++; } return n; }

  // ------------------------------------------------------------- numbers
  get left() { return this.over || this.snow.left < 0.5 ? 0 : Math.max(1, Math.ceil(this.snow.left * PER)); }
  get count() { return this.found.length + this.walked.length; }
  get people() { return this.freed.reduce((a, id) => a + (HOMES[id] ? HOMES[id].crew + (HOMES[id].extra || 0) : 0), 0); }
  get zeal() { return (1 + 0.02 * this.count) * (this.gifts('heart') ? 1.25 : 1); }
  get radius() { const w = this.gifts('wide'); return (0.85 + 0.28 * w + (this.home('hans') && this.home('veit') ? 0.3 : 0)) * (this.ringing > 0 ? 1.7 : 1); }
  get power() { return 2.5 * 1.25 ** this.gifts('strong') * this.zeal * (this.ringing > 0 ? 1.8 : 1); }
  get hard() { return this.gifts('edge') ? 0 : 0.32; }
  get thin() { return this.gifts('salt') ? 0.3 : 0.1; }
  get crewRate() { return 0.05 * 1.5 ** this.gifts('crew') * (this.gifts('order') ? 1.3 : 1) * this.zeal; } // cubic metres a second for one person
  get slideAt() { return this.gifts('roof') ? 0.9 : 0.6; }

  reguard(c) { let g = 0; let h = 0; for (const i of ATCELL.get(c) || []) { if (this.done[i]) continue; const p = PIECES[i]; const y = p.y(c); if (p.set.has(c)) g = Math.max(g, y); h = Math.max(h, y + p.top); } const d = DOORSET.get(c); if (d && !this.home(d)) h = Math.max(h, FULL[c]); this.snow.guard[c] = Math.max(g, BASE[c]); this.snow.heap[c] = Math.max(g, h, BASE[c]); }
  free(p) { if (this.done[p.id]) return; this.done[p.id] = 1; for (const c of p.wide) this.reguard(c); }

  // ------------------------------------------------------------- digging by hand
  // Moves the shovel to (x, z) over dt seconds. Returns barrows dug.
  stroke(x, z, dt) {
    const from = this.last || { x, z }; const r = this.radius; const n = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / (r * 0.35))); const work = (this.power * dt) / n; let got = 0;
    for (let k = 1; k <= n; k++) got += this.snow.dig(from.x + ((x - from.x) * k) / n, from.z + ((z - from.z) * k) / n, r, work, this.hard, this.thin);
    this.last = { x, z }; this.where = { x, z }; const b = got * PER; this.hand += b; if (this.home('church') && this.ringing <= 0) this.bell = Math.min(BELL.need, this.bell + b); if (this.home('farm')) this.plough = Math.min(PLOUGH.need, this.plough + b);
    if (this.ringing > 0) { this.ringing -= b; if (this.ringing <= 0) { this.ringing = 0; this.emit('quiet'); } }
    this.look(Math.min(from.x, x) - r, Math.min(from.z, z) - r, Math.max(from.x, x) + r, Math.max(from.z, z) + r); if (this.loose.length) this.letGo(x, z, r); return b;
  }
  // The shovel is lifted: tracks that have been seen may be dug away next time.
  lift() { this.last = null; for (const p of this.loose) this.free(p); this.loose = []; }
  letGo(x, z, r) { this.loose = this.loose.filter((p) => { if (Math.hypot(p.x - x, p.z - z) < r + 1.2) return true; this.free(p); return false; }); }

  // Looks at what has come to light inside a box.
  look(x0, z0, x1, z1) {
    const { h } = this.snow;
    for (const p of PIECES) {
      if (this.done[p.id] || p.x + p.r < x0 || p.x - p.r > x1 || p.z + p.r < z0 || p.z - p.r > z1) continue; if (p.trail && this.seen[p.trail.id][p.i]) continue;
      let ok = 0; for (const c of p.cells) if (h[c] <= p.y(c) + (p.find ? Math.min(0.45, p.find.h * 0.4) : 0.04)) ok++;
      if (ok < p.cells.length * (p.find ? 0.72 : 0.6)) continue; if (p.find) this.dig1(p); else this.track(p);
    }
    for (const id in DOORS) { if (this.home(id)) continue; const s = DOORS[id]; if (s.x + s.w < x0 || s.x - s.w > x1 || s.z + s.d < z0 || s.z - s.d > z1) continue; if (this.doorLeft(id) < 0.04) this.open(id); }
    for (let i = 0; i < BUILDINGS.length; i++) { if (this.roofs[i]) continue; const b = BUILDINGS[i]; if (b.x + b.w < x0 || b.x - b.w > x1 || b.z + b.d < z0 || b.z - b.d > z1) continue; this.roof(i); }
  }
  doorLeft(id) { let v = 0; let t = 0; for (const c of DOORCELLS[id]) { v += this.snow.h[c]; t += FULL[c]; } return v / t; }
  roof(i) { if (this.roofs[i] || !ROOF0[i]) return; let v = 0; for (const c of ROOFCELLS[i]) v += this.snow.h[c] - BASE[c]; if (v < ROOF0[i] * this.slideAt) { this.roofs[i] = 1; this.slides.push(i); this.emit('roof', { id: BUILDINGS[i].id }); } }

  dig1(p) { this.free(p); const f = p.find; this.found.push(f.id); this.emit('find', { id: f.id, home: !f.owner || this.home(f.owner) }); this.dogGo(); }
  track(p) {
    const id = p.trail.id; const l = this.seen[id]; l[p.i] = 1; this.loose.push(p); const n = l.reduce((a, b) => a + b, 0); this.emit('track', { id, n, of: l.length });
    if (!this.walked.includes(id) && n >= l.length * 0.72) { this.walked.push(id); for (const q of PIECES) if (q.trail === p.trail && !this.seen[id][q.i]) { this.seen[id][q.i] = 1; this.free(q); } this.emit('trail', { id }); this.dogGo(); }
  }
  open(id) {
    this.freed.push(id); for (const c of DOORCELLS[id]) this.reguard(c); const h = HOMES[id]; const s = DOORS[id];
    if (h) { this.crews.push({ id, n: h.crew, x: s.x, z: s.z + 1, b: -1, busy: false }); this.emit('home', { id, back: this.found.filter((f) => FINDS.find((q) => q.id === f).owner === id) }); }
    if (id === 'fire') this.emit('fire'); if (id === 'barn') { this.dog = { x: s.x, z: s.z + 2, at: null }; this.dogGo(); this.emit('barn'); }
    if (this.freed.length === BUILDINGS.length) this.emit('all');
  }

  // ------------------------------------------------------------- what is still missing
  // Things their owners have asked for, oldest question first.
  get asks() { const out = []; for (const id of this.freed) for (const f of FINDS) if (f.owner === id && f.ask && !this.has(f.id)) out.push(f); return out; }
  rest() { return PIECES.filter((p) => !this.done[p.id] && !(p.trail && (this.walked.includes(p.trail.id) || this.seen[p.trail.id][p.i]))); }
  dogGo() { if (!this.dog) return; let best = null; let d = 1e9; for (const p of this.rest()) { const q = Math.hypot(p.x - this.where.x, p.z - this.where.z); if (q < d) { d = q; best = p; } } this.dog.at = best ? { x: best.x, z: best.z } : null; }

  // ------------------------------------------------------------- helpers with a button
  ring() { if (!this.home('church') || this.bell < BELL.need || this.ringing > 0) return false; this.bell = 0; this.ringing = BELL.lasts; this.emit('ring'); return true; }
  drive(x0, z0, x1, z1) { if (!this.home('farm') || this.plough < PLOUGH.need || this.horse) return false; const l = Math.hypot(x1 - x0, z1 - z0); if (l < 3) return false; const k = Math.min(1, PLOUGH.max / l); this.plough = 0; this.horse = { x0, z0, x1: x0 + (x1 - x0) * k, z1: z0 + (z1 - z0) * k, s: 0, len: l * k, x: x0, z: z0 }; this.emit('horse'); return true; }
  plant(x, z) { if (!this.home('shop')) return false; this.flag = { x: Math.max(1, Math.min(W - 1, x)), z: Math.max(1, Math.min(D - 1, z)) }; for (const c of this.crews) c.b = -1; this.emit('flag'); return true; }
  unplant() { this.flag = null; for (const c of this.crews) c.b = -1; }

  // ------------------------------------------------------------- time passes
  tick(dt) {
    this.time += dt; const { snow } = this;
    if (this.horse) { const o = this.horse; const step = Math.min(o.len - o.s, 8 * dt); const n = Math.max(1, Math.ceil(step / 0.5)); for (let k = 0; k < n; k++) { o.s += step / n; o.x = o.x0 + ((o.x1 - o.x0) * o.s) / o.len; o.z = o.z0 + ((o.z1 - o.z0) * o.s) / o.len; snow.dig(o.x, o.z, PLOUGH.r, 9, 0, 0.3); } this.look(o.x - 3, o.z - 3, o.x + 3, o.z + 3); if (o.s >= o.len - 0.01) { this.horse = null; for (const p of this.loose) this.free(p); this.loose = []; this.emit('horsedone'); } }
    if (this.slides.length) this.slides = this.slides.filter((i) => snow.lower(ROOFCELLS[i], 5 * dt) > 0);
    if (this.dog && this.dog.at) { const d = this.dog; const l = Math.hypot(d.at.x - d.x, d.at.z - d.z); if (l > 0.05) { const s = Math.min(l, 9 * dt); d.x += ((d.at.x - d.x) / l) * s; d.z += ((d.at.z - d.z) / l) * s; } }
    const rate = this.crewRate / CELL ** 2; let any = false;
    for (const c of this.crews) {
      if (c.b < 0 || c.rest > 0) { if (c.rest > 0) { c.rest -= dt; continue; } c.b = this.pick(c); if (c.b < 0) { c.rest = 3; c.busy = false; continue; } }
      const tx = ((c.b % BX) + 0.5) * BLOCK * CELL; const tz = (Math.floor(c.b / BX) + 0.5) * BLOCK * CELL; const l = Math.hypot(tx - c.x, tz - c.z); if (l > 0.3) { const s = Math.min(l, 5 * dt); c.x += ((tx - c.x) / l) * s; c.z += ((tz - c.z) / l) * s; c.walk = true; if (l > 2) continue; } else c.walk = false;
      c.busy = true; any = true; if (!snow.crewDig(c.b, c.n * rate * dt)) c.b = -1;
    }
    // Leftovers blow away: a few blocks at a time, never on top of something that is still to be found.
    const all = !this.rest().length && this.freed.length === BUILDINGS.length; const thaw = all && snow.left * PER < LOADS * 0.03;
    for (let n = 0; n < 160; n++) { const b = this.scan = (this.scan + 1) % (BX * BZ); const v = snow.blockLeft[b]; if (v <= 0.001 || (!thaw && v > BLOCK0[b] * 0.05)) continue; this.melt(b, thaw ? 1.5 : 0.25); }
    if (any && (this.scan & 7) === 0) for (let i = 0; i < BUILDINGS.length; i++) if (!this.roofs[i]) this.roof(i);
    if (all && !this.told && snow.left * PER < 0.5) { this.told = true; this.emit('clear'); }
  }
  melt(b, by) { const bi = (b % BX) * BLOCK; const bk = Math.floor(b / BX) * BLOCK; const l = []; for (let k = bk; k < bk + BLOCK; k++) for (let i = bi; i < bi + BLOCK; i++) { const c = at(i, k); if (this.snow.heap[c] > BASE[c] + 0.01) { if (this.snow.h[c] > BASE[c]) continue; } l.push(c); } this.snow.lower(l, by); }
  pick(crew) {
    const o = this.flag || DOORS[crew.id]; const taken = new Set(this.crews.filter((q) => q !== crew).map((q) => q.b)); let best = -1; let bd = 1e9; const ox = o.x / 2 - 0.5; const oz = o.z / 2 - 0.5;
    if (!this.order || this.orderFor !== (this.flag ? 1 : 0)) this.orderFor = this.flag ? 1 : 0;
    for (let b = 0; b < BX * BZ; b++) { if (this.snow.blockLeft[b] < 0.6 || taken.has(b)) continue; const dx = (b % BX) - ox; const dz = Math.floor(b / BX) - oz; const d = dx * dx + dz * dz; if (d < bd && this.snow.crewCan(b) > 0.5) { bd = d; best = b; } }
    return best;
  }
  get canFinish() { return !this.over && this.freed.length === BUILDINGS.length && !this.rest().length && this.left === 0; }
  finish() { if (!this.canFinish) return false; this.over = true; this.emit('over'); return true; }
  // While the page was closed or hidden, the others went on, for a quarter of an hour at most.
  absent(sec) { const was = this.left; for (let t = Math.min(900, sec); t > 0; t -= 0.5) this.tick(0.5); return was - this.left; }

  // ------------------------------------------------------------- saving
  toJSON() { return { v: 1, snow: this.snow.pack(), freed: this.freed, found: this.found, walked: this.walked, seen: Object.fromEntries(Object.entries(this.seen).map(([k, l]) => [k, l.join('')])), done: this.done.join(''), time: this.time, hand: this.hand, bell: this.bell, ringing: this.ringing, plough: this.plough, flag: this.flag, over: this.over, roofs: this.roofs.join(''), where: this.where }; }
  static fromJSON(o) {
    if (!o || typeof o !== 'object' || typeof o.snow !== 'string') throw new Error('not a save'); const g = new Game(); g.snow.unpack(o.snow); const num = (v, max = 1e12) => (Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
    const list = (l, ok) => [...new Set(Array.isArray(l) ? l.filter((v) => typeof v === 'string' && ok(v)) : [])];
    g.found = list(o.found, (id) => FINDS.some((f) => f.id === id)); g.walked = list(o.walked, (id) => TRAILS.some((t) => t.id === id)); for (const t of TRAILS) { const s = String(o.seen?.[t.id] || ''); g.seen[t.id] = g.seen[t.id].map((_, i) => (s[i] === '1' || g.walked.includes(t.id) ? 1 : 0)); }
    for (const p of PIECES) g.done[p.id] = p.find ? (g.has(p.find.id) ? 1 : 0) : g.seen[p.trail.id][p.i];
    g.freed = list(o.freed, (id) => DOORS[id]); for (const id of g.freed) { if (HOMES[id]) g.crews.push({ id, n: HOMES[id].crew, x: DOORS[id].x, z: DOORS[id].z + 1, b: -1, busy: false }); }
    g.time = num(o.time); g.hand = num(o.hand); g.bell = num(o.bell, BELL.need); g.ringing = num(o.ringing, BELL.lasts); g.plough = num(o.plough, PLOUGH.need); g.over = o.over === true; g.roofs = g.roofs.map((_, i) => (String(o.roofs || '')[i] === '1' ? 1 : 0)); if (Number.isFinite(o.where?.x) && Number.isFinite(o.where?.z)) g.where = { x: o.where.x, z: o.where.z };
    if (Number.isFinite(o.flag?.x) && Number.isFinite(o.flag?.z)) g.flag = { x: o.flag.x, z: o.flag.z };
    for (const c of ATCELL.keys()) g.reguard(c); for (const c of DOORSET.keys()) g.reguard(c); g.slides = g.roofs.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (g.home('barn')) { g.dog = { x: DOORS.barn.x, z: DOORS.barn.z + 2, at: null }; g.dogGo(); if (g.dog.at) Object.assign(g.dog, g.dog.at); } g.told = g.canFinish; return g;
  }
}
export { FINDS, TRAILS, HOMES, BUILDINGS, byId };
