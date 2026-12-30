// The snow: one height for every quarter of a metre. It can only go down.
import { CELL, NX, NZ, F, depth, BUILDINGS, roofAt } from './village.js';

export const N = NX * NZ; export const at = (i, k) => k * NX + i;
export const cellOf = (x, z) => at(Math.max(0, Math.min(NX - 1, Math.floor(x / CELL))), Math.max(0, Math.min(NZ - 1, Math.floor(z / CELL))));
const THIN = 0.1; // thinner than this blows away
export const BLOCK = 8; export const BX = NX / BLOCK; export const BZ = NZ / BLOCK; // blocks of 2 m, for the people who dig on their own

// What never changes: the full depth, and the ground or roof under it.
export const FULL = new Float32Array(N); export const BASE = new Float32Array(N); export const ROOF = new Int8Array(N).fill(-1);
for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * CELL; const z = (k + 0.5) * CELL; FULL[at(i, k)] = depth(x, z); }
BUILDINGS.forEach((b, n) => { const r = Math.max(b.w, b.d) / 2 + 6; for (let k = Math.max(0, Math.floor((b.z - r) / CELL)); k < Math.min(NZ, (b.z + r) / CELL); k++) for (let i = Math.max(0, Math.floor((b.x - r) / CELL)); i < Math.min(NX, (b.x + r) / CELL); i++) { const y = roofAt(b, (i + 0.5) * CELL, (k + 0.5) * CELL); if (y > BASE[at(i, k)]) { BASE[at(i, k)] = y; ROOF[at(i, k)] = n; } } });
export let TOTAL = 0; for (let c = 0; c < N; c++) TOTAL += Math.max(0, FULL[c] - BASE[c]);
export const LOADS = 50000; export const PER = LOADS / TOTAL; // one barrow is 1 / PER cells-metres
export const levelY = (c, day) => FULL[c] * F[day];

export class Snow {
  constructor() {
    this.h = new Float32Array(N); for (let c = 0; c < N; c++) this.h[c] = Math.max(FULL[c], BASE[c]);
    this.crust = new Float32Array(N); // work done on the crust this cell rests on
    this.guard = new Float32Array(N); // nobody digs below this until what lies here is found
    this.heap = new Float32Array(N);  // the others stop here
    this.left = TOTAL; this.dirty = null; this.blockLeft = new Float32Array(BX * BZ); this.recount();
  }
  recount() { this.left = 0; this.blockLeft.fill(0); for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const c = at(i, k); const v = this.h[c] - BASE[c]; this.left += v; this.blockLeft[Math.floor(k / BLOCK) * BX + Math.floor(i / BLOCK)] += v; } }
  touch(i0, k0, i1, k1) { const d = this.dirty; if (!d) this.dirty = [i0, k0, i1, k1]; else { d[0] = Math.min(d[0], i0); d[1] = Math.min(d[1], k0); d[2] = Math.max(d[2], i1); d[3] = Math.max(d[3], k1); } }
  set(i, k, c, y) { const v = this.h[c] - y; if (v <= 0) return 0; this.h[c] = y; this.left -= v; this.blockLeft[(k >> 3) * BX + (i >> 3)] -= v; return v; }

  // One bite of a shovel: `work` is metres of snow at the middle of a circle of radius r. `hard` is what a crust costs.
  // Returns what came off, in cell-metres.
  dig(x, z, r, work, hard, thin = THIN) {
    const i0 = Math.max(0, Math.floor((x - r) / CELL)); const i1 = Math.min(NX - 1, Math.floor((x + r) / CELL)); const k0 = Math.max(0, Math.floor((z - r) / CELL)); const k1 = Math.min(NZ - 1, Math.floor((z + r) / CELL)); if (i0 > i1 || k0 > k1) return 0;
    let got = 0; const { h, crust, guard } = this;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5) * CELL - x; const dz = (k + 0.5) * CELL - z; const q = (dx * dx + dz * dz) / (r * r); if (q >= 1) continue; const c = at(i, k); const floor = Math.max(BASE[c], guard[c]); let y = h[c]; if (y <= floor) continue;
      let a = work * (1 - q * q * q);
      for (let n = 0; n < 10 && a > 1e-5 && y > floor; n++) {
        const f = y / FULL[c]; let d = 8; while (d > 0 && F[d] >= f - 1e-4) d--; const under = Math.max(floor, FULL[c] * F[d]); // the next crust down
        const on = F.some((v, j) => j && j < 9 && Math.abs(v - f) < 1e-3);
        if (on && hard > 0) { const need = hard - crust[c]; if (a < need) { crust[c] += a; a = 0; break; } a -= need; crust[c] = 0; }
        const step = Math.min(a, y - under); y -= step; a -= step;
      }
      if (y - BASE[c] < thin && guard[c] <= BASE[c]) y = BASE[c]; got += this.set(i, k, c, y);
    }
    if (got) this.settle(i0 - 1, k0 - 1, i1 + 1, k1 + 1); return got;
  }
  // Snow does not stand as a needle or a sheet: a ridge one cell wide falls over, and walls lean a little.
  settle(i0, k0, i1, k1) {
    i0 = Math.max(1, i0); k0 = Math.max(1, k0); i1 = Math.min(NX - 2, i1); k1 = Math.min(NZ - 2, k1); const { h, guard } = this;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const c = at(i, k); const y = h[c]; const floor = Math.max(BASE[c], guard[c]); if (y - floor < 0.02) continue; const a = h[c - 1]; const b = h[c + 1]; const u = h[c - NX]; const v = h[c + NX];
      let t = Math.min(y, Math.max(a, b) + 0.12, Math.max(u, v) + 0.12, Math.min(a, b, u, v) + 1.3); t = Math.max(floor, t); if (t < y - 0.002) this.set(i, k, c, t);
    }
    this.touch(i0 - 1, k0 - 1, i1 + 1, k1 + 1);
  }
  // Takes `vol` (cell-metres) off one block, evenly from the top, down to where the others have to stop.
  crewDig(b, vol) {
    const bi = (b % BX) * BLOCK; const bk = Math.floor(b / BX) * BLOCK; let can = 0; let top = 0; const { h, heap } = this;
    for (let k = bk; k < bk + BLOCK; k++) for (let i = bi; i < bi + BLOCK; i++) { const c = at(i, k); const v = h[c] - Math.max(BASE[c], heap[c]); if (v > 0.01) { can++; top = Math.max(top, h[c]); } }
    if (!can) return 0; let got = 0; const each = (vol / can) * 1.3;
    for (let k = bk; k < bk + BLOCK; k++) for (let i = bi; i < bi + BLOCK; i++) { const c = at(i, k); const floor = Math.max(BASE[c], heap[c]); if (h[c] - floor <= 0.01) continue; const lag = Math.max(0.35, 1 - (top - h[c]) * 0.8); let y = Math.max(floor, h[c] - each * lag); if (y - floor < 0.1) y = floor; got += this.set(i, k, c, y); }
    this.settle(bi, bk, bi + BLOCK - 1, bk + BLOCK - 1); return got;
  }
  crewCan(b) { const bi = (b % BX) * BLOCK; const bk = Math.floor(b / BX) * BLOCK; if (this.blockLeft[b] < 0.05) return 0; let v = 0; for (let k = bk; k < bk + BLOCK; k++) for (let i = bi; i < bi + BLOCK; i++) { const c = at(i, k); v += Math.max(0, this.h[c] - Math.max(BASE[c], this.heap[c]) - 0.01); } return v; }
  // Lowers every cell of a list by `by`, for roofs that slide and for the thaw.
  lower(cells, by) { let got = 0; let i0 = NX; let k0 = NZ; let i1 = 0; let k1 = 0; for (const c of cells) { const floor = Math.max(BASE[c], this.guard[c]); if (this.h[c] <= floor) continue; const i = c % NX; const k = Math.floor(c / NX); let y = Math.max(floor, this.h[c] - by); if (y - floor < 0.03) y = floor; got += this.set(i, k, c, y); i0 = Math.min(i0, i); i1 = Math.max(i1, i); k0 = Math.min(k0, k); k1 = Math.max(k1, k); } if (got) this.touch(i0, k0, i1, k1); return got; }
  yAt(x, z) { return this.h[cellOf(x, z)]; }

  // The save: heights as centimetres / 3 in one byte, run lengths squeezed out.
  pack() { const out = []; let run = -1; let n = 0; const push = () => { if (n) { out.push(run, n & 255, n >> 8); } }; for (let c = 0; c < N; c++) { const t = this.h[c] - BASE[c]; const v = t <= 0 ? 0 : this.h[c] >= FULL[c] - 1e-4 ? 255 : Math.max(1, Math.min(254, Math.round((this.h[c] - BASE[c]) / (FULL[c] - BASE[c]) * 254))); if (v === run && n < 65535) n++; else { push(); run = v; n = 1; } } push(); let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.slice(i, i + 8192)); return btoa(s); }
  unpack(text) { const s = atob(text); let c = 0; for (let i = 0; i + 2 < s.length; i += 3) { const v = s.charCodeAt(i); const n = s.charCodeAt(i + 1) | (s.charCodeAt(i + 2) << 8); for (let j = 0; j < n && c < N; j++, c++) { const f = Math.max(FULL[c], BASE[c]); this.h[c] = v === 0 ? BASE[c] : v === 255 ? f : Math.min(f, BASE[c] + (v / 254) * Math.max(0, FULL[c] - BASE[c])); } } if (c !== N) throw new Error('snow does not fit'); this.recount(); this.touch(0, 0, NX - 1, NZ - 1); }
}
