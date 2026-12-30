// Upper Tessel: where everything stands. Rules only, no drawing. Units are metres; x runs east, z runs south.
export const W = 120; export const D = 80; export const CELL = 0.25; export const NX = W / CELL; export const NZ = D / CELL;

// The nine days, bottom to top. F[k] is the share of the full depth that lay there after day k.
export const F = [0, 0.1, 0.2, 0.33, 0.45, 0.57, 0.7, 0.82, 0.92, 1];
export const DAYS = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DATES = ['3 February', '4 February', '5 February', '6 February', '7 February', '8 February', '9 February', '10 February', '11 February'];

// How deep the snow lay in the end. Smooth, deepest against the barn in the north east.
export function depth(x, z) {
  const drift = Math.exp(-(((x - 104) / 22) ** 2 + ((z - 14) / 16) ** 2)) * 1.15;
  return 5.35 + drift + 0.22 * Math.sin(x * 0.13 + 0.6) * Math.cos(z * 0.16) + 0.14 * Math.sin(x * 0.31 + z * 0.22);
}

// Buildings: centre, size along x and z, wall height, roof pitch, colours. `ridge` is the direction of the roof ridge.
const B = (id, name, x, z, w, d, o) => ({ id, name, x, z, w, d, wall: 2.7, pitch: 0.62, over: 0.45, ridge: 'x', door: 0, paint: '#b5432f', trim: '#f3e6c8', roof: '#5b3a2e', ...o });
export const BUILDINGS = [
  B('halt', 'The halt', 15, 65, 9, 5, { paint: '#c98a2b', roof: '#7a2f26', door: 1.5, wall: 2.6, sign: 'UPPER TESSEL' }),
  B('fire', 'The fire station', 20, 38, 6.5, 6.5, { paint: '#a8322a', roof: '#3f4a4d', wide: 2.6, wall: 3, pitch: 0.55 }),
  B('bakery', 'The bakery', 34, 37.5, 9, 7, { paint: '#e3b04b', roof: '#8a3b2a', door: -1.8, shop: '#7b2d26' }),
  B('inn', 'The Lamb', 49, 37, 12, 8, { paint: '#4f7a5a', roof: '#6b3327', door: 0, wall: 3, pitch: 0.55, floors: 2, sign: 'THE LAMB' }),
  B('church', 'The church', 66, 32, 7.5, 13, { paint: '#f0e4cc', trim: '#c9a25a', roof: '#4a5a63', ridge: 'z', wall: 3.3, pitch: 0.62, tower: 4.2 }),
  B('school', 'The school', 83, 36, 11, 7, { paint: '#c9673c', roof: '#4d5b52', door: 0, wall: 2.9, belfry: true }),
  B('doctor', "The doctor's", 98, 37.5, 8, 7, { paint: '#e9dfc9', trim: '#3f6f7d', roof: '#3f5560', door: -1.4 }),
  B('farm', 'The farm', 111, 33, 9, 7.5, { paint: '#8c4a2f', roof: '#7d6a44', door: 1.6 }),
  B('barn', 'The barn', 104, 12, 13, 9, { paint: '#93352a', roof: '#5a4634', door: 0, wide: 3.2, wall: 2.6, pitch: 0.55 }),
  B('shop', 'The shop', 34, 58, 9, 7, { paint: '#3f6f7d', roof: '#7a3a2a', door: 1.6, shop: '#e3b04b', sign: 'WERN  POST' }),
  B('smithy', 'The smithy', 48, 59, 8, 7, { paint: '#6d6a66', roof: '#3e3a3a', door: 0, wide: 2.2 }),
  B('varga', "The Vargas'", 62, 60, 8.5, 7, { paint: '#d8803a', roof: '#5d3527', door: -1.5, floors: 2, wall: 3 }),
  B('pell', "Mrs. Pell's", 75.5, 61, 6, 5.5, { paint: '#8fa9b8', roof: '#7a4a35', door: 1, wall: 2.4 }),
  B('stroh', "The Strohs'", 87, 59, 7.5, 6.5, { paint: '#d9c25a', roof: '#65402f', door: -1 }),
  B('dairy', 'The dairy', 102, 60, 11, 7.5, { paint: '#eef0e4', trim: '#2f5d8a', roof: '#465a4a', door: 2 }),
  B('ilk', "The forester's", 18, 16, 7.5, 6.5, { paint: '#3f5a3c', roof: '#5b4632', door: 1 }),
  B('villa', 'The villa', 43, 15, 10, 8, { paint: '#c98f8a', roof: '#4c4458', door: 0, wall: 3.2, pitch: 0.55, floors: 2 }),
  B('hans', "Hans Drossel's", 71, 11, 7, 6, { paint: '#7f9a5b', roof: '#6a4a30', door: 1 }),
  B('veit', "Veit Drossel's", 84, 11, 7, 6, { paint: '#7f9a5b', trim: '#f3e6c8', roof: '#6a4a30', door: -1 }),
];
export const byId = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
// The doorstep: what has to be clear before anybody can come home. Every door looks south.
export function doorstep(b) { const w = (b.wide || 1.3) + 0.9; const s = b.z + b.d / 2 + (b.tower ? b.tower - 0.6 : 0); return { x: b.x + (b.door || 0), z: s + 0.95, w, d: 1.9, face: s }; }

// Height of the roof over (x, z), or 0 where there is none.
export function roofAt(b, x, z) {
  const dx = Math.abs(x - b.x); const dz = Math.abs(z - b.z); let y = 0;
  if (dx <= b.w / 2 + b.over && dz <= b.d / 2 + b.over) { const half = (b.ridge === 'x' ? b.d : b.w) / 2 + b.over; y = b.wall + 0.12 + (half - (b.ridge === 'x' ? dz : dx)) * b.pitch; }
  if (b.tower) { const t = b.tower; if (dx <= t / 2 + 0.1 && Math.abs(z - (b.z + b.d / 2 + t / 2 - 0.6)) <= t / 2 + 0.1) y = 9.5; }
  return y;
}

// Firs. Kept off streets, doors and finds.
export const TREES = [[4, 6], [8, 3.5], [27, 5], [30, 9], [5, 14], [9, 26], [4, 32], [28, 26], [57, 6], [60, 11], [55, 13], [95, 4], [117, 5], [116, 15], [94, 24], [58, 22], [36, 5], [51, 4], [77, 4.5], [117, 46], [115, 70], [113, 76], [93, 72], [69, 74], [42, 73], [39, 76], [5, 50], [4, 57], [117, 56], [76, 27], [12, 46], [26, 32], [56, 73], [104, 74], [84, 75]]
  .map(([x, z], i) => ({ x, z, s: 0.85 + ((i * 37) % 10) / 22 }));
export const FENCES = [[[56, 65.5], [56, 71], [69, 71], [69, 65.5]], [[70.8, 65.5], [70.8, 70], [80, 70], [80, 65.5]], [[76, 42], [77.5, 42]], [[88.5, 42], [91, 42]], [[95, 66], [95, 72], [111, 72], [111, 66]], [[105, 39], [105, 43], [117, 43]], [[36, 21], [36, 25], [41, 25]], [[45, 25], [51, 25], [51, 20]], [[12, 21], [12, 26], [22, 26]], [[27, 62.5], [27, 54]], [[92, 18], [92, 7.5]]];
export const LAMPS = [[26, 45], [41, 45.4], [57.5, 45], [74.5, 45], [90, 45.4], [104, 45], [23.5, 57]];
export const RAIL = { z: 74, x0: 0, x1: 31 };
