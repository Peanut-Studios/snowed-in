// How the snow looks. The mesh is a flat grid; its height comes from a texture that the rules write into.
import * as THREE from 'three';
import { NX, NZ, CELL, F } from './village.js';
import { FULL, BASE } from './snow.js';

const PATCH = 16; const PX = Math.ceil((NX - 1) / PATCH); const PZ = Math.ceil((NZ - 1) / PATCH);
const TINT = ['#e9e4f0', '#f2f0ee', '#dfe9f4', '#f3f1f6', '#e4ecf0', '#f4f2ea', '#dee6f6', '#eef3f7', '#fbfcff']; // Friday to Saturday, a shade apart

export class SnowMesh {
  constructor(glow) {
    this.data = new Float32Array(NX * NZ); this.tex = new THREE.DataTexture(this.data, NX, NZ, THREE.RedFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    const st = new Float32Array(NX * NZ * 2); for (let c = 0; c < NX * NZ; c++) { st[c * 2] = BASE[c]; st[c * 2 + 1] = FULL[c]; } this.stat = new THREE.DataTexture(st, NX, NZ, THREE.RGFormat, THREE.FloatType); this.stat.minFilter = this.stat.magFilter = THREE.LinearFilter; this.stat.needsUpdate = true;
    const u = this.uniforms = { uH: { value: this.tex }, uS: { value: this.stat }, uGlow: { value: glow }, uWarm: { value: 1 }, uShade: { value: new THREE.Color('#5877b8') }, uF: { value: F.slice() }, uTint: { value: TINT.map((t) => new THREE.Color(t)) } };
    const head = `uniform sampler2D uH; attribute vec2 aOff; varying vec2 vCell; varying float vSkirt; varying vec3 vW;`; const place = `
      vec2 cell = min(position.xz + aOff, vec2(${NX - 1}.0, ${NZ - 1}.0)); vSkirt = position.y > 1.5 ? 1.0 : 0.0; float hh = texelFetch(uH, ivec2(cell), 0).r; if (position.y > 0.5 && position.y < 2.5) hh = -0.02;
      vec3 transformed = vec3((cell.x + 0.5) * ${CELL}, hh, (cell.y + 0.5) * ${CELL}); vCell = cell; vW = transformed;`;
    const m = this.material = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${head}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', place);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uH; uniform sampler2D uS; uniform sampler2D uGlow; uniform float uWarm; uniform vec3 uShade; uniform float uF[10]; uniform vec3 uTint[9]; varying vec2 vCell; varying float vSkirt; varying vec3 vW; vec3 snowN; float snowAO;
        float hAt(vec2 c) { return texture2D(uH, (c + 0.5) / vec2(${NX}.0, ${NZ}.0)).r; }
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float nse(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `
        vec2 st = texture2D(uS, (vCell + 0.5) / vec2(${NX}.0, ${NZ}.0)).rg; float y = vW.y; if (vSkirt < 0.5 && hAt(vCell) - st.r < 0.045) discard;
        float l = hAt(vCell - vec2(1.0, 0.0)); float r = hAt(vCell + vec2(1.0, 0.0)); float a = hAt(vCell - vec2(0.0, 1.0)); float b = hAt(vCell + vec2(0.0, 1.0));
        vec3 q = vW * 3.1; float wind = nse(q.xz * 0.16) * 5.0; float bump = sin(q.x * 1.5 + q.z * 0.55 + wind) * (0.03 + 0.05 * nse(q.xz * 0.11 + 7.0)) + (nse(q.xz) - 0.5) * 0.1 + (nse(q.xz * 3.7 + q.y) - 0.5) * 0.07;
        snowN = vSkirt > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vec3(l - r + bump, ${2 * CELL}, a - b + bump * 0.8)); float steep = 1.0 - snowN.y;
        float f = clamp(y / st.g, 0.0, 1.0); vec3 tint = uTint[8]; float edge = 1.0; for (int i = 8; i >= 1; i--) { if (f < uF[i] + 0.004) tint = uTint[i - 1]; edge = min(edge, abs(f - uF[i]) * st.g); }
        float line = (1.0 - smoothstep(0.015, 0.05 + nse(q.xz * 0.7) * 0.03, edge)); diffuseColor.rgb = tint; diffuseColor.rgb *= mix(1.0, mix(0.985, 0.72, smoothstep(0.25, 0.7, steep)), line); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 0.96, 1.04), line * (1.0 - smoothstep(0.05, 0.3, steep)));
        float occ = 0.0; if (vSkirt < 0.5) for (int i = 0; i < 8; i++) { float an = float(i) * 0.785; vec2 d = vec2(cos(an), sin(an)); occ += clamp((hAt(vCell + d * 3.0) - y) * 0.75, 0.0, 1.0) + clamp((hAt(vCell + d * 9.0) - y) * 0.3, 0.0, 1.0); } snowAO = 1.0 - occ / 16.0 * 0.8;
        diffuseColor.rgb = mix(diffuseColor.rgb * uShade * 1.7, diffuseColor.rgb, clamp(snowAO, 0.0, 1.0)); if (rnd(floor(vW.xz * 26.0)) > 0.9965 && steep < 0.3) diffuseColor.rgb *= 1.35;`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(snowN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', `outgoingLight += texture2D(uGlow, vW.xz / vec2(120.0, 80.0)).rgb * uWarm * diffuseColor.rgb * (0.55 + 0.45 * snowN.y);\n#include <opaque_fragment>`);
    };
    const dm = this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${head}`).replace('#include <begin_vertex>', place); };
    // the grid: one patch, drawn once for every part of the village that is in view
    const g = this.geo = new THREE.InstancedBufferGeometry(); const p = []; const ix = []; for (let k = 0; k <= PATCH; k++) for (let i = 0; i <= PATCH; i++) p.push(i, 0, k); for (let k = 0; k < PATCH; k++) for (let i = 0; i < PATCH; i++) { const c = k * (PATCH + 1) + i; ix.push(c, c + PATCH + 1, c + 1, c + 1, c + PATCH + 1, c + PATCH + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); this.off = new THREE.InstancedBufferAttribute(new Float32Array(PX * PZ * 2), 2); this.off.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aOff', this.off); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = dm;
    // the cut sides, where all nine days show. y: 3 = top edge, 2 = bottom edge
    const sp = []; const wall = (list) => { for (let i = 1; i < list.length; i++) { const [ax, az] = list[i - 1]; const [bx, bz] = list[i]; sp.push(ax, 2, az, bx, 2, bz, bx, 3, bz, ax, 2, az, bx, 3, bz, ax, 3, az); } }; const xs = [...Array(NX).keys()]; const zs = [...Array(NZ).keys()];
    wall(xs.map((x) => [x, NZ - 1])); wall(zs.slice().reverse().map((z) => [NX - 1, z])); wall(xs.slice().reverse().map((x) => [x, 0])); wall(zs.map((z) => [0, z])); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sp.map(() => 0), 3)); sg.setAttribute('aOff', new THREE.Float32BufferAttribute(new Float32Array((sp.length / 3) * 2), 2));
    this.skirt = new THREE.Mesh(sg, m); this.skirt.frustumCulled = false; this.skirt.receiveShadow = true;
  }
  // Copies changed rows into the texture.
  update(h, d, renderer) {
    if (!d) return; const k0 = Math.max(0, d[1]); const n = Math.min(NZ - 1, d[3]) - k0 + 1; if (n <= 0) return; const rows = h.subarray(k0 * NX, (k0 + n) * NX); this.data.set(rows, k0 * NX); const t = renderer?.properties.get(this.tex).__webglTexture; if (!t) { this.tex.needsUpdate = true; return; }
    const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, t); renderer.state.pixelStorei?.(gl.UNPACK_FLIP_Y_WEBGL, false); renderer.state.pixelStorei?.(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, k0, NX, n, gl.RED, gl.FLOAT, rows);
  }
  // Only the patches between these corners (metres) are drawn.
  view(x0, z0, x1, z1) { const s = PATCH * CELL; let n = 0; for (let k = 0; k < PZ; k++) for (let i = 0; i < PX; i++) { if ((i + 1) * s < x0 || i * s > x1 || (k + 1) * s < z0 || k * s > z1) continue; this.off.setXY(n++, i * PATCH, k * PATCH); } this.geo.instanceCount = n; this.off.needsUpdate = true; return n; }
}
