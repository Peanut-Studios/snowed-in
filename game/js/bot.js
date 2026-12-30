// A player for the tests: goes where people ask it to go, follows tracks, clears doorsteps, and then the rest.
// It moves the shovel at the speed of a hand and stops to read. It only knows what the page shows a player.
import { DOORS, NODES, FINDS, TRAILS, HOMES, BUILDINGS, PER } from './logic.js';
import { cellOf, FULL, BASE, BX, BZ } from './snow.js';
import { F } from './village.js';

export class Bot {
  // speed: metres a second; read: seconds for a card; asks: does it look for what people ask for before it goes on clearing?
  constructor(game, { speed = 9, read = 5, asks = true, tools = true, dt = 1 / 30 } = {}) { Object.assign(this, { g: game, speed, read, asks, tools, dt, x: 18, z: 70, job: null, wait: 0, log: [], path: [], stuck: 0 }); }
  note(what) { this.log.push({ t: this.g.time, left: this.g.left, what }); }
  // Zigzag over a circle or box, as one does with a mouse.
  scrub(x, z, w, d) { const r = this.g.radius; const out = []; const rows = Math.max(1, Math.ceil(d / (r * 1.3))); for (let k = 0; k < rows; k++) { const zz = rows === 1 ? z : z - d / 2 + (d * k) / (rows - 1); const e = Math.max(0.1, w / 2); out.push(k % 2 ? [x + e, zz] : [x - e, zz], k % 2 ? [x - e, zz] : [x + e, zz]); } return out; }
  next() {
    const g = this.g; const near = (l) => l.sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
    if (this.tools && g.home('church') && g.bell >= 700) g.ring();
    // a track in sight is followed to its end
    for (const t of TRAILS) { if (g.walked.includes(t.id)) continue; const l = g.seen[t.id]; if (!l.includes(1)) continue; const i = l.findIndex((v, k) => !v && (l[k - 1] || l[k + 1])); if (i >= 0) { const n = NODES[t.id][i]; return { kind: 'track', id: `${t.id}${i}`, x: n.x, z: n.z, w: 1.4, d: 1.4, done: () => l[i] }; } }
    const asks = this.asks ? g.asks : []; if (asks.length) { const f = near(asks.slice()); return { kind: 'ask', id: f.id, x: f.x, z: f.z, w: 5, d: 5, done: () => g.has(f.id) }; }
    const doors = Object.entries(DOORS).filter(([id]) => !g.home(id)).map(([id, s]) => ({ id, ...s })); if (doors.length) { const s = near(doors); return { kind: 'door', id: s.id, x: s.x, z: s.z, w: s.w, d: s.d, done: () => g.home(s.id) }; }
    const rest = g.rest(); if (rest.length && (g.dog || g.left < 4000)) { const p = near(rest.slice()); return { kind: 'rest', id: p.find?.id || p.trail.id, x: p.x, z: p.z, w: 2, d: 2, done: () => g.done[p.id] || (p.trail && g.seen[p.trail.id][p.i]) }; }
    let best = null; let bd = 1e9; for (let b = 0; b < BX * BZ; b++) { if (g.snow.blockLeft[b] < 2) continue; const x = (b % BX) * 2 + 1; const z = Math.floor(b / BX) * 2 + 1; const q = Math.hypot(x - this.x, z - this.z); if (q < bd) { bd = q; best = { kind: 'snow', id: `b${b}`, x, z, w: 4, d: 4, done: () => g.snow.blockLeft[b] < 2 }; } } return best;
  }
  // Plays until something is finished or `max` seconds pass. Returns false when there is nothing left to do.
  step() {
    const g = this.g; const { dt } = this; if (g.canFinish) return false;
    for (const e of g.drain()) { if (['find', 'trail', 'home', 'barn', 'fire'].includes(e.type)) { this.wait += this.read; this.note(`${e.type} ${e.id || ''}`); } }
    if (this.wait > 0) { this.wait -= dt; g.lift(); g.tick(dt); return true; }
    if (!this.job || this.job.done() || this.tries > 60) { g.lift(); this.job = this.next(); this.tries = 0; this.path = []; if (!this.job) { g.tick(dt); return true; } this.wait = Math.hypot(this.job.x - this.x, this.job.z - this.z) > 12 ? 1.2 : 0.25; this.x = this.job.x; this.z = this.job.z; }
    if (!this.path.length) { this.tries++; if (this.tries % 4 === 3) g.lift(); this.path = this.scrub(this.job.x, this.job.z, this.job.w, this.job.d); }
    const [tx, tz] = this.path[0]; const l = Math.hypot(tx - this.x, tz - this.z); const s = this.speed * dt; if (l <= s) { this.x = tx; this.z = tz; this.path.shift(); } else { this.x += ((tx - this.x) / l) * s; this.z += ((tz - this.z) / l) * s; }
    g.stroke(this.x, this.z, dt); g.tick(dt); return true;
  }
  play(limit = 3 * 3600) { while (this.g.time < limit && this.step()); this.g.finish(); return this; }
}
export { cellOf, FULL, BASE, F, FINDS, HOMES, BUILDINGS, PER };
