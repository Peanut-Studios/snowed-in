// The carpenter's bench: simple turned and sawn wooden parts with painted colours, glued into one mesh.
import * as THREE from 'three';

const tmp = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const v = new THREE.Vector3(); const s = new THREE.Vector3(); const col = new THREE.Color();
const cache = new Map(); const get = (key, make) => { if (!cache.has(key)) { const g = make(); cache.set(key, g.index ? g.toNonIndexed() : g); } return cache.get(key); };
const prism = () => { // a gable roof wedge: 1 wide along x, base 1 deep along z, 1 high, ridge along x
  const p = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0], [-0.5, 0, -0.5], [0.5, 0, -0.5]]; const f = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [1, 5, 2], [4, 0, 3], [4, 5, 1], [4, 1, 0]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap((i) => p[i]), 3)); g.computeVertexNormals(); return g;
};

export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.stack = [new THREE.Matrix4()]; }
  get m() { return this.stack[this.stack.length - 1]; }
  // Everything glued inside fn is moved and turned together.
  at(x, y, z, ry, fn, sc = 1, rx = 0, rz = 0) { tmp.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.set(sc, sc, sc)); this.stack.push(this.m.clone().multiply(tmp)); fn(this); this.stack.pop(); return this; }
  add(geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const m = this.m.clone().multiply(tmp.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz))); const nm = new THREE.Matrix3().getNormalMatrix(m); const p = geo.attributes.position; const n = geo.attributes.normal; col.set(color); const a = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(a.x, a.y, a.z); this.col.push(col.r, col.g, col.b); } return this;
  }
  // box: x, z is the middle, y is the bottom
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(get('box', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y + h / 2, z, w, h, d, rx, ry, rz); }
  roof(c, x, y, z, w, h, d, ry = 0) { return this.add(get('prism', prism), c, x, y, z, w, h, d, 0, ry, 0); }
  // cyl: r at the bottom, r2 at the top, standing on y
  cyl(c, x, y, z, r, h, r2 = r, n = 12, rx, ry, rz) { const k = Math.round((r2 / r) * 100) / 100; return this.add(get(`cyl${k},${n}`, () => new THREE.CylinderGeometry(k, 1, 1, n)), c, x, y + h / 2, z, r, h, r, rx, ry, rz); }
  rod(c, a, b, r = 0.04, n = 6) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = d.length(); const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); const ee = new THREE.Euler().setFromQuaternion(qq); return this.add(get(`cyl1,${n}`, () => new THREE.CylinderGeometry(1, 1, 1, n)), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, l, r, ee.x, ee.y, ee.z); }
  ball(c, x, y, z, r, ry = r, rz = r) { return this.add(get('ball', () => new THREE.SphereGeometry(1, 14, 10)), c, x, y, z, r, ry, rz); }
  ring(c, x, y, z, r, t = 0.04, rx = 0, ry = 0) { const k = Math.round((t / r) * 100) / 100; return this.add(get(`ring${k}`, () => new THREE.TorusGeometry(1, k, 6, 20)), c, x, y, z, r, r, r, rx, ry, 0); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.computeBoundingSphere(); return g; }
}
export const make = (fn) => { const k = new Kit(); fn(k); return k.geometry(); };
