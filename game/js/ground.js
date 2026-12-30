// The painted board everything stands on, and the prints in the snow. Two small canvases, painted once.
import * as THREE from 'three';
import { W, D, BUILDINGS, doorstep } from './village.js';
import { rng } from './rng.js';

const STREETS = [ // [points, width]
  [[[6, 48.5], [116, 48.5]], 6.4], [[[22.5, 80], [22.5, 48.5]], 4.2], [[[66, 43.5], [66, 44.5]], 12], [[[77.5, 48], [77.5, 20], [77, 17]], 2.4], [[[104, 45], [104, 20]], 2.2], [[[42.5, 45], [42.5, 22]], 2.2], [[[27.5, 45], [19, 28], [19, 21]], 2], [[[68.8, 50], [68.8, 72]], 1.8], [[[92.5, 50], [92.5, 70]], 1.8], [[[41, 51], [41, 70]], 1.8],
];
export function paintGround() {
  const S = 20; const c = document.createElement('canvas'); c.width = W * S; c.height = D * S; const g = c.getContext('2d'); const r = rng(5); g.scale(S, S);
  g.fillStyle = '#8f9c5c'; g.fillRect(0, 0, W, D);
  for (let i = 0; i < 5200; i++) { const x = r() * W; const z = r() * D; g.fillStyle = ['#7f8f50', '#9caa66', '#88965a', '#a5a862'][i & 3]; g.globalAlpha = 0.5; g.fillRect(x, z, 0.1 + r() * 0.8, 0.08 + r() * 0.1); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(70,60,30,.16)'; g.lineWidth = 0.06; for (let z = 0; z < D; z += 4) { g.beginPath(); g.moveTo(0, z); g.lineTo(W, z); g.stroke(); } // the joints of the board
  g.lineCap = 'round'; g.lineJoin = 'round'; const line = (p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
  for (const b of BUILDINGS) { const s = doorstep(b); line([[s.x, s.z - 0.6], [s.x, s.z + (Math.abs(s.z - 44) < 8 ? 3 : 2.5)]], s.w * 0.8, '#b9a27a'); }
  for (const [p, w] of STREETS) line(p, w + 0.5, '#8a7a5e'); for (const [p, w] of STREETS) line(p, w, '#b9a88a');
  // cobbles, only where there is street
  const street = document.createElement('canvas'); street.width = W * 4; street.height = D * 4; const q = street.getContext('2d', { willReadFrequently: true }); q.scale(4, 4); q.lineCap = 'round'; for (const [p, w] of STREETS) { q.lineWidth = w - 0.5; q.beginPath(); p.forEach(([x, z], i) => (i ? q.lineTo(x, z) : q.moveTo(x, z))); q.stroke(); } const px = q.getImageData(0, 0, W * 4, D * 4).data;
  for (let z = 0.2; z < D; z += 0.42) for (let x = (Math.round(z / 0.42) % 2) * 0.27; x < W; x += 0.55) { if (!px[(Math.floor(z * 4) * W * 4 + Math.floor(x * 4)) * 4 + 3]) continue; g.fillStyle = ['#c9b999', '#ab9a7c', '#beae90', '#a39479', '#d0c2a4'][r.int(5)]; g.beginPath(); g.roundRect(x, z, 0.47, 0.34, 0.12); g.fill(); }
  // gardens and flower beds, waiting for spring
  for (const [x, z, w, d] of [[57, 66.5, 5, 3.6], [71.6, 66.5, 4, 2.6], [96, 67.5, 8, 3.6], [13, 22, 8, 3], [37, 21.5, 3.4, 3], [106, 39.8, 7, 2.6]]) { g.fillStyle = '#7a5a3c'; g.beginPath(); g.roundRect(x, z, w, d, 0.3); g.fill(); g.strokeStyle = 'rgba(40,24,10,.35)'; g.lineWidth = 0.09; for (let k = 0.5; k < d; k += 0.5) { g.beginPath(); g.moveTo(x + 0.2, z + k); g.lineTo(x + w - 0.2, z + k); g.stroke(); } }
  g.fillStyle = '#6f6a62'; g.fillRect(0, 72.4, 32, 3.2); for (let i = 0; i < 900; i++) { g.fillStyle = ['#5f5a52', '#857f75', '#98917f'][i % 3]; g.fillRect(r() * 32, 72.4 + r() * 3.1, 0.16, 0.12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
}

// Prints: one tile for each kind of track, 1 m wide and 0.96 m long, walking up the tile.
export const KINDS = ['boots', 'paws', 'skis', 'sledge', 'tyres', 'wool'];
export function paintPrints() {
  const S = 128; const c = document.createElement('canvas'); c.width = S * KINDS.length; c.height = S; const g = c.getContext('2d'); const r = rng(9);
  const tile = (n, fn) => { g.save(); g.translate(n * S, 0); g.beginPath(); g.rect(2, 0, S - 4, S); g.clip(); fn(); g.restore(); }; const ink = 'rgba(38,58,112,.82)'; const soft = 'rgba(38,58,112,.4)';
  const boot = (x, y, s = 1) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y - 9 * s, 8.5 * s, 13 * s, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 13 * s, 7 * s, 8 * s, 0, 0, 7); g.fill(); g.strokeStyle = soft; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 13 * s, 28 * s, 0, 0, 7); g.stroke(); };
  tile(0, () => { boot(38, 34); boot(66, 96); boot(92, 40, 0.7); boot(24, 100, 0.72); });
  tile(1, () => { const paw = (x, y) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y + 5, 8, 7, 0, 0, 7); g.fill(); for (const [a, b] of [[-9, -4], [-3.5, -9], [3.5, -9], [9, -4]]) { g.beginPath(); g.ellipse(x + a, y + b, 3.2, 4.4, 0, 0, 7); g.fill(); } }; paw(46, 24); paw(78, 42); paw(46, 88); paw(78, 106); });
  tile(2, () => { for (const x of [36, 78]) { g.fillStyle = soft; g.fillRect(x - 3, 0, 20, S); g.fillStyle = ink; g.fillRect(x, 0, 3, S); g.fillRect(x + 11, 0, 3, S); } for (const [x, y] of [[14, 40], [114, 96]]) { g.fillStyle = ink; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
  tile(3, () => { for (const x of [18, 100]) { g.fillStyle = ink; g.fillRect(x, 0, 9, S); } boot(58, 40, 0.85); boot(72, 100, 0.85); });
  tile(4, () => { for (const x of [10, 92]) { g.fillStyle = soft; g.fillRect(x, 0, 26, S); g.fillStyle = ink; for (let y = 0; y < S; y += 16) { g.save(); g.translate(x + 13, y + 8); g.rotate(0.5); g.fillRect(-12, -3, 24, 5); g.restore(); } } });
  tile(5, () => { g.strokeStyle = '#c22a24'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, -2); g.bezierCurveTo(84, 30, 40, 74, 64, 130); g.stroke(); g.strokeStyle = 'rgba(38,58,112,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, -2); g.bezierCurveTo(90, 30, 46, 74, 70, 130); g.stroke(); void r; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
