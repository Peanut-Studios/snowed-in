// The village itself: houses, church, firs, fences, lamps, the railway. All of it turned, sawn and painted wood.
import { BUILDINGS, TREES, FENCES, LAMPS, RAIL, doorstep } from './village.js';
import { Kit } from './kit.js';

const dark = '#3a2a24'; const cream = '#f3e6c8'; const wood = '#b98a54'; const stone = '#8d8a84';

function windowAt(k, x, y, z, ry, trim, glass, w = 0.85, h = 1.05, shut) { // on a wall that looks along ry
  k.at(x, y, z, ry, () => { k.box(trim, 0, -0.08, 0.03, w + 0.24, h + 0.16, 0.08); glass.push([k.m.clone(), w, h]); k.box(trim, 0, 0, 0.09, 0.07, h, 0.05); k.box(trim, 0, h * 0.52, 0.09, w, 0.07, 0.05); k.box(trim, 0, -0.16, 0.12, w + 0.34, 0.09, 0.2); if (shut) for (const e of [-1, 1]) k.box(shut, e * (w / 2 + 0.33), -0.02, 0.05, 0.38, h + 0.08, 0.07); });
}
function doorAt(k, b, trim) { const s = doorstep(b); const w = b.wide || 1.15; const h = b.wide ? 2.2 : 2; const z = s.face; const x = s.x;
  k.box(trim, x, 0, z + 0.04, w + 0.3, h + 0.16, 0.12); const c = b.id === 'fire' ? '#d9b24a' : b.id === 'barn' ? '#6b2720' : b.wide ? '#5a4632' : b.shop || (b.paint === '#e9dfc9' ? '#2f5d8a' : '#7b2d26'); k.box(c, x, 0, z + 0.1, w, h, 0.1);
  if (b.wide) { k.box(trim, x, 0, z + 0.17, 0.08, h, 0.04); for (const e of [-1, 1]) { k.box(trim, x + e * w * 0.25, h * 0.45, z + 0.17, w * 0.42, 0.1, 0.03, 0, 0, e * 0.7); } } else { for (const [yy, hh] of [[0.25, 0.6], [1.05, 0.7]]) k.box(trim, x, yy, z + 0.13, w * 0.62, hh, 0.05); k.ball('#e3b04b', x + w * 0.36, 0.95, z + 0.2, 0.06); }
  k.box(stone, x, 0, z + 0.5, w + 0.5, 0.12, 0.8);
}

export function house(k, b, glass) {
  const { x, z, w, d, wall, pitch, over, paint, trim, roof } = b; const alongX = b.ridge === 'x'; const half = (alongX ? d : w) / 2 + over; const rise = half * pitch; const len = (alongX ? w : d) + over * 2;
  k.box(stone, x, 0, z, w + 0.16, 0.3, d + 0.16); k.box(paint, x, 0.1, z, w, wall, d);
  k.roof(paint, x, wall, z, (alongX ? w : d) - 0.04, (half - over) * pitch + 0.02, (alongX ? d : w), alongX ? 0 : Math.PI / 2); // gable ends
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) k.box(trim, x + (ex * w) / 2, 0.3, z + (ez * d) / 2, 0.24, wall - 0.2, 0.24);
  // the roof: two slabs, shingle rows and a ridge board
  const slab = Math.hypot(half, rise); const ang = Math.atan2(rise, half);
  k.at(x, wall + 0.08, z, alongX ? 0 : Math.PI / 2, () => { for (const e of [-1, 1]) { k.at(0, rise / 2, (e * half) / 2, 0, () => { k.box(roof, 0, -0.12, 0, len, 0.2, slab, 0, 0, 0); for (let r = 0; r < 6; r++) k.box(shade(roof, r % 2 ? 1.14 : 0.9), 0, 0.05 + 0.03 * (r % 2), (r / 6 - 0.5 + 1 / 12) * slab, len + 0.02, 0.05, slab / 6 - 0.05); for (const g of [-1, 1]) k.box(trim, (g * len) / 2, -0.16, 0, 0.12, 0.3, slab); }, 1, e * ang); } k.box(shade(roof, 0.75), 0, rise - 0.06, 0, len + 0.06, 0.18, 0.3); });
  // windows: south and east are the sides one sees
  const s = z + d / 2; const e = x + w / 2; const doorX = x + (b.door || 0); const shut = b.shop ? null : shade(trim === cream ? roof : trim, 1.25); const low = b.wide ? 0 : 0.95;
  if (!b.tower && b.id !== 'barn') { const n = Math.max(2, Math.floor(w / 2.3)); for (let i = 0; i < n; i++) { const wx = x - w / 2 + ((i + 0.5) * w) / n; if (Math.abs(wx - doorX) < (b.wide || 1.2) / 2 + 0.75) continue; if (b.shop && Math.abs(wx - doorX) < 4) windowAt(k, wx, 0.7, s, 0, trim, glass, 1.4, 1.35); else windowAt(k, wx, low + 0.05, s, 0, trim, glass, 0.85, 1.05, shut); } }
  if (b.id === 'church') { for (let i = 0; i < 4; i++) windowAt(k, e, 1, z - d / 2 + 2 + i * 2.7, Math.PI / 2, trim, glass, 0.7, 1.7); } else if (b.id === 'barn') { for (const wz of [-2.4, 2.4]) windowAt(k, e, 1.2, z + wz, Math.PI / 2, trim, glass, 0.6, 0.6); } else { for (const wz of [-0.24, 0.24]) windowAt(k, e, 1, z + wz * d, Math.PI / 2, trim, glass, 0.8, 1, shut); if (alongX) windowAt(k, e, wall + rise * 0.18, z, Math.PI / 2, trim, glass, 0.7, 0.8); }
  if (b.id === 'barn') { k.box('#5a2019', e + 0.04, wall + 0.35, z, 0.1, 1.3, 1.3); k.box(trim, e + 0.08, wall + 0.95, z, 0.08, 0.1, 1.3); }
  doorAt(k, b, trim);
  if (b.id !== 'barn' && b.id !== 'church') { const cx = x + w * (b.id === 'school' ? -0.32 : 0.27) * (alongX ? 1 : 0); const cy = wall + rise * 0.45; k.box('#9c5a43', cx, cy, z - d * 0.12, 0.85, 7.0 - cy - 0.6, 0.85); k.box(cream, cx, 6.4, z - d * 0.12, 1.05, 0.16, 1.05); k.box(dark, cx, 6.5, z - d * 0.12, 0.5, 0.12, 0.5); }
  if (b.sign) { k.box(dark, x, wall - 0.28, s + 0.14, Math.min(w * 0.6, 4.6), 0.55, 0.1); k.box('#e3b04b', x, wall - 0.2, s + 0.18, Math.min(w * 0.6, 4.6) - 0.3, 0.38, 0.06); }
  if (b.id === 'bakery') { k.rod(dark, [x + 3, 2.6, s], [x + 3, 2.6, s + 1.2]); k.ring('#d99a3c', x + 3, 2.15, s + 1, 0.3, 0.11, 0, Math.PI / 2); }
  if (b.id === 'inn') { k.box('#efe3c4', x, 3.2, s + 0.75, 5, 0.12, 1.4); for (let i = 0; i < 9; i++) k.box('#efe3c4', x - 2.4 + i * 0.6, 3.3, s + 1.4, 0.12, 0.7, 0.08); k.box('#efe3c4', x, 3.95, s + 1.4, 5, 0.12, 0.14); }
  if (b.id === 'smithy') { k.box(dark, x + 3, 0, s + 1, 0.5, 0.5, 0.5); k.box('#55585c', x + 3, 0.5, s + 1, 0.9, 0.25, 0.4); }
  if (b.id === 'doctor') { k.box('#b5432f', x + 2.2, 2.15, s + 0.1, 0.24, 0.75, 0.1); k.box('#b5432f', x + 2.2, 2.4, s + 0.1, 0.75, 0.24, 0.1); }
  if (b.id === 'school') { k.box(cream, x + 2, wall + rise - 0.2, z, 1.3, 1, 1.3); k.roof(roof, x + 2, wall + rise + 0.8, z, 1.7, 0.8, 1.7); k.cyl('#d9b24a', x + 2, wall + rise + 0.1, z + 0.7, 0.22, 0.3, 0.12); }
  if (b.id === 'fire') { k.cyl('#d9b24a', x + 2.5, 2.35, s + 0.25, 0.22, 0.3, 0.12); }
  if (b.id === 'hans' || b.id === 'veit') for (let i = 0; i < 5; i++) k.box(shade(wood, 0.9 + (i % 3) * 0.1), x + (b.id === 'hans' ? -1 : 1) * (w / 2 + 0.9), i * 0.16, z + (i % 2) * 0.08, 0.9, 0.14, 3.6);
  if (b.id === 'pell') for (let i = 0; i < 18; i++) k.cyl(i % 3 ? '#a97a4a' : '#c99a63', x + w / 2 + 0.95, 0.12 + Math.floor(i / 6) * 0.3, s - 0.4 - (i % 6) * 0.34, 0.15, 1.1, 0.15, 8, 0, 0, Math.PI / 2);
  if (b.id === 'dairy') for (let i = 0; i < 3; i++) { k.cyl('#c9ced0', x - 4 + i * 0.75, 0, s + 0.6, 0.28, 0.8, 0.26); k.cyl('#c9ced0', x - 4 + i * 0.75, 0.8, s + 0.6, 0.18, 0.2, 0.2); }
  if (b.tower) { const t = b.tower; const tz = z + d / 2 + t / 2 - 0.6; k.box(paint, x, 0, tz, t, 8.4, t); for (const ex of [-1, 1]) for (const ez of [-1, 1]) k.box(trim, x + (ex * t) / 2, 0.2, tz + (ez * t) / 2, 0.3, 8.3, 0.3); k.box(trim, x, 8.3, tz, t + 0.7, 0.3, t + 0.7); k.add(coneGeo(), roof, x, 11.2, tz, t * 0.74, 5.2, t * 0.74, 0, Math.PI / 4); k.rod('#d9b24a', [x, 13.6, tz], [x, 15, tz], 0.06); k.box('#d9b24a', x, 14.4, tz, 0.8, 0.12, 0.12); for (const [ax, az, ry] of [[0, t / 2, 0], [t / 2, 0, Math.PI / 2]]) { windowAt(k, x + ax, 6.4, tz + az, ry, trim, glass, 0.9, 1.3); k.at(x + ax, 5, tz + az, ry, () => { k.cyl(cream, 0, -0.06, 0.05, 0.72, 0.12, 0.72, 20, Math.PI / 2); k.rod(dark, [0, 0, 0.14], [0, 0.5, 0.14], 0.04); k.rod(dark, [0, 0, 0.14], [0.32, -0.1, 0.14], 0.04); }); } }
}
import { ConeGeometry, Color } from 'three';
let cone4; const coneGeo = () => (cone4 ||= new ConeGeometry(1, 1, 4).toNonIndexed());
export function shade(c, f) { const q = new Color(c); q.multiplyScalar(f); return `#${q.getHexString()}`; }

export function scenery(k) {
  for (const t of TREES) k.at(t.x, 0, t.z, t.x, () => { k.cyl('#7a5434', 0, 0, 0, 0.24, 1.1, 0.2, 8); const g = ['#2f5a43', '#386a4c', '#2a5040']; for (let i = 0; i < 5; i++) { k.cyl(g[i % 3], 0, 0.8 + i * 1.15, 0, 1.75 - i * 0.3, 1.45, 0.25, 9, 0, i * 0.5, 0); } k.cyl('#386a4c', 0, 6.3, 0, 0.45, 1.1, 0.02, 9); }, t.s);
  for (const f of FENCES) for (let i = 1; i < f.length; i++) { const [ax, az] = f[i - 1]; const [bx, bz] = f[i]; const l = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(l / 1.6)); for (let j = 0; j <= n; j++) { const x = ax + ((bx - ax) * j) / n; const z = az + ((bz - az) * j) / n; k.box(cream, x, 0, z, 0.16, 1.15, 0.16); } for (const y of [0.4, 0.85]) k.rod('#e6d6b2', [ax, y, az], [bx, y, bz], 0.055, 4); }
  for (const [x, z] of LAMPS) { k.cyl(dark, x, 0, z, 0.16, 0.3, 0.12); k.cyl(dark, x, 0.3, z, 0.07, 2.9, 0.06); k.box(dark, x, 3.15, z, 0.5, 0.08, 0.5); k.add(coneGeo(), dark, x, 3.95, z, 0.45, 0.35, 0.45, 0, Math.PI / 4); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(dark, x + a * 0.2, 3.2, z + b * 0.2, 0.05, 0.6, 0.05); }
  const { z, x0, x1 } = RAIL; for (let x = x0 + 0.5; x < x1; x += 1) k.box('#6e5136', x, 0, z, 0.35, 0.12, 2.3); for (const e of [-0.72, 0.72]) k.box('#8f979c', (x0 + x1) / 2, 0.12, z + e, x1 - x0, 0.14, 0.12); k.box('#a8322a', x1 - 0.2, 0.3, z, 0.4, 0.5, 2.2); k.box(dark, x1 + 0.1, 0, z - 0.6, 0.3, 0.7, 0.3); k.box(dark, x1 + 0.1, 0, z + 0.6, 0.3, 0.7, 0.3);
  k.box('#b9a88a', 14, 0, 71.3, 16, 0.35, 2.4); // the platform
}
// The windows are their own meshes: dark until somebody is home.
export function panes(glass) { const k = new Kit(); for (const [m, w, h] of glass) { k.stack = [m]; k.box('#ffffff', 0, 0, 0.055, w, h, 0.04); } return k.geometry(); }
export const lampPanes = () => { const k = new Kit(); for (const [x, z] of LAMPS) k.box('#ffffff', x, 3.22, z, 0.34, 0.52, 0.34); return k.geometry(); };
export { BUILDINGS };

// The 4.10: an engine, a tender and two carriages. Its nose points east.
export function train() {
  const k = new Kit(); const black = '#2c3138'; const red = '#a8322a'; const brass = '#d9b24a'; const wheel = (x, z, r) => k.cyl(red, x, r - 0.09, z, r, 0.18, r, 14, Math.PI / 2);
  k.box(black, 0, 0.75, 0, 7, 0.35, 1.9); k.cyl('#2f5a43', 1, 1.05, 0, 0.85, 4.6, 0.85, 18, 0, 0, Math.PI / 2); k.ring(brass, 0.2, 1.93 + 1.42, 0, 0.001); k.box('#2f5a43', -2.3, 1.1, 0, 2.1, 2.1, 2); k.box(black, -2.3, 3.2, 0, 2.6, 0.18, 2.4); k.cyl(black, 2.7, 4.1, 0, 0.28, 0.9, 0.36); k.ball(brass, 1.1, 4.1, 0, 0.34); k.cyl(brass, 3.38, 3.25, 0, 0.2, 0.2, 0.2, 10, 0, 0, Math.PI / 2); for (const x of [-2.6, -1, 0.6]) for (const z of [-0.85, 0.85]) wheel(x, z, 0.62); for (const z of [-0.85, 0.85]) wheel(2.5, z, 0.4); k.box(red, 3.6, 0.75, 0, 0.2, 0.4, 2.1);
  k.box('#2f5a43', -5.7, 0.8, 0, 3.4, 1.4, 1.9); k.box(black, -5.7, 2.1, 0, 3, 0.35, 1.6); for (const x of [-6.7, -4.7]) for (const z of [-0.85, 0.85]) wheel(x, z, 0.45);
  for (const cx of [-12.2, -20.6]) { k.box('#7b2d26', cx, 0.8, 0, 7.8, 2.2, 2); k.box(cream, cx, 1.75, 0, 7.84, 0.1, 2.04); k.box('#5b4632', cx, 3, 0, 8.1, 0.25, 2.3); for (let i = 0; i < 6; i++) k.box('#ffd98a', cx - 3.2 + i * 1.28, 1.95, 0, 0.8, 0.75, 2.06); for (const x of [-2.7, 2.7]) for (const z of [-0.85, 0.85]) wheel(cx + x, z, 0.42); }
  return k.geometry();
}
// The hill with the tunnel, at the west end of the rails: sawn sheets stacked like a contour model, snow on every step.
export function hill() {
  const k = new Kit(); const z = RAIL.z; const rock = ['#6d6a5e', '#747162', '#7c7868', '#85806f']; k.box('#a97a48', -9.4, -1.3, z - 2, 18.4, 1.25, 23); k.box('#a8322a', -9.4, -0.5, z - 2, 18.7, 0.42, 23.3);
  for (let i = 0; i < 5; i++) { const w = 18 - i * 2.6; const d = 22 - i * 3.4; const x = -0.4 - w / 2 - (i > 2 ? (i - 2) * 1.6 : i * 0.05); k.box(rock[i % 4], x, i * 2, z - 2 + i * 0.35, w, 1.5, d); k.box('#eef3fa', x, i * 2 + 1.5, z - 2 + i * 0.35, w + 0.1, 0.5, d + 0.1); }
  k.box('#8f8a7c', -0.35, 0, z - 2.3, 0.9, 5, 0.9); k.box('#8f8a7c', -0.35, 0, z + 2.3, 0.9, 5, 0.9); k.box('#a49d8b', -0.3, 5, z, 1.1, 0.9, 5.8); k.box('#eef3fa', -0.3, 5.9, z, 1.3, 0.4, 6); k.box('#2a1c14', -0.38, 0, z, 0.1, 5, 3.8); k.box('#ffbf63', -0.36, 0.1, z, 0.12, 1.1, 2.6); k.box('#7a4a24', -0.35, 1.2, z, 0.12, 1.2, 3.1);
  return k.geometry();
}
