// Wires the rules, the view, the page, the sound and the save together.
import { Game, FINDS, TRAILS, HOMES, BUILDINGS, DOORS, NODES, FULL, BASE, BELL, PLOUGH, byId } from './logic.js';
import { cellOf } from './snow.js';
import { END, AFTER, LAST, BARN, FIRE } from './story.js';
import { RAIL } from './village.js';
import { Scene } from './scene.js';
import { UI, $, fmt } from './ui.js';
import { Audio } from './audio.js';
import { Saver } from './save.js';

const params = new URLSearchParams(location.search); const manual = params.has('manual'); // tests move the clock themselves
const view = $('view'); const body = document.body; const audio = new Audio(); const saver = new Saver();
const app = { game: new Game(), scale: 1, mode: '', want: null, soft: 1 }; const ui = new UI(app); app.ui = ui;
let scene; try { scene = new Scene(view, { shadows: params.get('shadows') !== '0' }); } catch (e) { document.querySelector('#front .intro').innerHTML = '<p>Snowed In needs WebGL to draw the village, and this browser has it switched off. Try turning on hardware acceleration in the settings, or another browser.</p>'; throw e; } app.scene = scene; const gl = scene.r.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info'); const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';

function fit() { const w = innerWidth; const h = innerHeight; app.scale = Math.min(w / 1280, h / 720); $('ui').style.width = `${w / app.scale}px`; $('ui').style.height = `${h / app.scale}px`; $('ui').style.transform = `scale(${app.scale})`; const cap = 2560 * 1440; const px = Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / (w * h))); scene.resize(w, h, Number(params.get('px')) || (manual ? 1 : px * app.soft)); // ?px= is for tests without a graphics card
  wake(); if (manual && body.dataset.ready) paint(); }
addEventListener('resize', fit);

// ---------------------------------------------------------------- the shovel
let hand = null; // { x, y } where the mouse is held down
let mouse = { x: -1, y: -1, in: false }; let grab = null; let lane = null; let digGot = 0; const keys = new Set();
const playing = () => !body.classList.contains('title') && !body.classList.contains('ending');
function dig(dt) {
  const p = scene.pick(hand.x, hand.y); if (!p.in) { app.game.lift(); audio.hush(); return; } const g = app.game; const was = g.last; const got = g.stroke(p.x, p.z, dt); digGot += got; const dx = was ? (p.x - was.x) / Math.max(dt, 0.008) : 0; const dz = was ? (p.z - was.z) / Math.max(dt, 0.008) : 0; const l = Math.hypot(dx, dz); const k = l > 6 ? 6 / l : 1;
  if (got > 0) { app.bits = (app.bits || 0) + Math.min(4, got * 3.2 + dt * 24); const n = Math.floor(app.bits); app.bits -= n; if (n) scene.spray(p.x, p.z, g.radius * 0.8, n, dx * k, dz * k); } audio.dig(l, got);
  // near the edge of the picture the picture comes along
  const [w, h] = scene.size; const e = 46; const v = scene.at.v * 0.55 * dt; const ex = hand.x < e ? -1 : hand.x > w - e ? 1 : 0; const ey = hand.y < e ? -1 : hand.y > h - e ? 1 : 0; if (ex || ey) scene.pan(ex * v, ey * v);
}
// How deep it is under the brush, as a share of the full snow. An average, so that one hole does not make the pole jump. Roofs do not count.
function depthAt(x, z, r) { const { h } = app.game.snow; let v = 0; let n = 0; for (let i = 0; i < 25; i++) { const q = Math.sqrt((i + 0.5) / 25) * r; const a = i * 2.4; const c = cellOf(x + Math.cos(a) * q, z + Math.sin(a) * q); if (BASE[c]) continue; v += h[c] / FULL[c]; n++; } return n > 6 ? v / n : null; }
function brush(dt) { // the red circle under the mouse
  const over = mouse.in && playing() && !grab && !ui.open; scene.brush.visible = false; scene.lane.visible = false; if (!over) { ui.mark(null); return; } const p = scene.pick(mouse.x, mouse.y); app.point = p; if (!p.in) { ui.mark(null); return; } const c = cellOf(p.x, p.z);
  if (lane) { const l = Math.hypot(p.x - lane.x, p.z - lane.z); if (l > 1) { const k = Math.min(1, PLOUGH.max / l); const nx = (p.z - lane.z) / l; const nz = -(p.x - lane.x) / l; scene.band(scene.lane, Array.from({ length: 40 }, (_, i) => { const t = (i / 39) * k; return [lane.x + (p.x - lane.x) * t - nx * 0.95, lane.z + (p.z - lane.z) * t - nz * 0.95, nx, nz]; })); } } else scene.flat(scene.brush, p.x, p.y, p.z, app.mode ? 0.7 : app.game.radius);
  if (hand) ui.mark(depthAt(p.x, p.z, app.game.radius + 0.5), dt); else ui.mark(app.game.snow.h[c] - BASE[c] > 0.03 ? app.game.snow.h[c] / FULL[c] : BASE[c] ? null : 0);
}
function ring() { const f = app.want && FINDS.find((q) => q.id === app.want); if (f && !app.game.has(f.id) && playing()) { const s = f.x * 7.3 + f.z * 3.1; const x = f.x + Math.sin(s) * 1.3; const z = f.z + Math.cos(s) * 1.3; const f1 = depthAt(x, z, 3.4); scene.flat(scene.ring, x, f1 == null ? scene.top(x, z) : f1 * FULL[cellOf(x, z)], z, 3.4, 24); } else scene.ring.visible = false; }

// ---------------------------------------------------------------- frames: as many as the screen has while something moves, about 30 a second while only the others dig, none at rest
let raf = 0; let last = 0; let hz = 60; let owed = 0; let skip = 0; let slow = 0; let uiAt = 0; app.frames = 0;
function busyWork() { const g = app.game; if (g.over) return app.party > 0; return g.crews.some((c) => c.b >= 0 || !(c.rest > 0)) || g.horse || g.slides.length || (g.dog?.at && Math.hypot(g.dog.at.x - g.dog.x, g.dog.at.z - g.dog.z) > 0.05); }
function frame(t) {
  raf = 0; const gap = last ? Math.min(0.1, (t - last) / 1000) : 0.016; last = t; if (gap > 0.003 && gap < 0.05) hz += (1 / gap - hz) * 0.04; owed += gap; const pushed = keys.size > 0; const smooth = hand || grab || pushed || scene.alive > 0 || scene.leave.length || walks.length || app.show || app.redraw || app.game.horse || app.game.slides.length || Math.abs(scene.at.x - scene.to.x) + Math.abs(scene.at.z - scene.to.z) + Math.abs(scene.at.v - scene.to.v) > 0.01;
  slow = smooth && skip > 0 && gap > 0.03 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && app.soft > 0.55) { app.soft *= 0.8; slow = 0; fit(); } // a weak graphics card gets fewer pixels, not fewer frames
  const each = smooth ? (hz > 110 ? 2 : 1) : Math.max(1, Math.round(hz / 30)); if (++skip % each) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(0.1, owed); owed = 0; step(dt); if (hand || smooth || busyWork() || app.game.snow.dirty) raf = requestAnimationFrame(frame); else last = 0;
}
function step(dt) {
  if (app.party > 0) app.party -= dt;  app.redraw = false; if (playing()) { if (hand) dig(dt); app.game.tick(dt); } if (keys.size) { const v = scene.at.v * 0.9 * dt; scene.pan(((keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0)) * v, ((keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0)) * v); } if (app.show) app.show(dt); walk(dt); scene.tick(dt); events(); paint(dt);
}
function paint(dt = 0) { app.frames++; scene.people(0.016, scene.time); if (app.game.crews.length || app.game.dog) scene.shadow = true; scene.aim(); brush(dt); ring(); scene.draw(); ui.labels(); const now = performance.now(); if (manual || now - uiAt > 90) { uiAt = now; ui.plate(); ui.tools(); ui.asks(); hints(); } }
function wake() { app.redraw = true; if (!raf && !manual && body.dataset.ready) raf = requestAnimationFrame(frame); }
setInterval(() => { if (!raf && !manual && playing() && !document.hidden && busyWork()) wake(); }, 1200);

// ---------------------------------------------------------------- what the rules report
function events() {
  const g = app.game; for (const e of g.drain()) {
    if (e.type === 'find') { scene.found(e.id); audio.play(e.home ? 'back' : 'find', 0.85); ui.cardFind(e.id); const f = FINDS.find((q) => q.id === e.id); const [x, y] = scene.screen(f.x, 4, f.z); ui.float(f.name.replace(/^(A|An) /, '').replace(/^./, (c) => c.toUpperCase()), x / app.scale, y / app.scale); if (app.want === e.id) app.want = null; saver.save(g); }
    if (e.type === 'track') audio.play('track', 0.4, 0.9 + (e.n % 5) * 0.06);
    if (e.type === 'trail') { audio.play('trail', 0.8); ui.cardTrail(e.id); saver.save(g); }
    if (e.type === 'home') { scene.lit(); scene.shadow = true; audio.homes = g.crews.length; audio.play('door', 0.9); if (audio.ctx) { audio.tune(audio.ctx.currentTime + 0.5, audio.homes, false, 1.6); audio.nextAt = Math.max(audio.nextAt, audio.ctx.currentTime + 24); } ui.cardHome(e.id, e.back); const s = DOORS[e.id]; scene.spray(s.x, s.z, 1.2, 26); ui.cheer(`${g.people} of 43 home`); arrive(e.id); saver.save(g); }
    if (e.type === 'fire') { scene.lit(); audio.play('door', 0.9); ui.cardPlace(FIRE); saver.save(g); }
    if (e.type === 'barn') { scene.lit(); audio.play('door', 0.9); setTimeout(() => audio.play('bark', 0.8), manual ? 0 : 500); scene.dog.position.set(DOORS.barn.x, 0, DOORS.barn.z); scene.sheep.forEach((m, i) => { const a = i * 2.4; m.userData = { x: 104 + Math.cos(a) * (2 + (i % 4)) + (i % 2 ? -7 : 7), z: 19 + Math.sin(a) * 1.5, a }; }); ui.cardPlace(BARN, scene.picture('dog')); saver.save(g); }
    if (e.type === 'roof') { audio.play('roof', 0.9); const b = byId[e.id]; scene.spray(b.x, b.z, Math.max(b.w, b.d) * 0.6, 90, 0, 1.5, 4); }
    if (e.type === 'ring') { audio.play('bell', 0.9); ui.cheer('All hands!'); } if (e.type === 'horse') audio.play('horse', 0.8); if (e.type === 'flag') audio.play('flag', 0.8);
    if (e.type === 'clear') { ui.push({ html: '<div class="kind">The village is clear</div><h2>The rails are free</h2><p>There is a train in the tunnel that is nine days late.</p><button class="btn red" data-act="train">Bring in the 4.10</button>', first: true, hold: 1e9 }); audio.play('trail', 0.8); }
  }
}
// A family walks home from the tunnel road. Only for show: they already count.
const walks = [];
function arrive(id) {
  const s = DOORS[id]; const h = HOMES[id]; const x0 = Math.max(2, s.x - 9); const z0 = Math.min(78, s.z + 6); const l = Array.from({ length: h.crew }, (_, i) => scene.addMesh(id === 'varga' && i > 1 ? scene.kid[i % 3] : scene.pegs[(id.length + i * 3) % 8], scene.wood)); scene.guests.push(...l); for (const m of l) m.visible = false; walks.push({ l, t: 0, x0, z0, x1: s.x, z1: s.z - 0.6 });
}
function walk(dt) { for (const w of walks) { w.t += dt; w.l.forEach((m, i) => { const q = (w.t - i * 0.28) / 2.6; m.visible = q > 0 && q < 1; if (!m.visible) return; const x = w.x0 + (w.x1 - w.x0) * q; const z = w.z0 + (w.z1 - w.z0) * q; m.position.set(x, scene.top(x, z) + Math.abs(Math.sin(w.t * 8 + i)) * 0.12, z); m.rotation.y = Math.atan2(w.x1 - w.x0, w.z1 - w.z0); }); if (w.t > 2.6 + w.l.length * 0.28) for (const m of w.l) scene.scene.remove(m); else scene.shadow = true; } for (let i = walks.length - 1; i >= 0; i--) if (walks[i].t > 2.6 + walks[i].l.length * 0.28) walks.splice(i, 1); }

// ---------------------------------------------------------------- hints: one at a time, gone once done
function hints() {
  const g = app.game; if (!playing()) return; if (g.over) return ui.hint('', ''); if (g.hand < 12) return ui.hint('dig', 'Hold the mouse button and move over the snow. Clear the doorstep of the halt.');
  if (!g.freed.length) return ui.hint('door', 'Every pass takes off one day of snow. Dig down to the ground in front of the door.');
  if (!app.panned && g.freed.length < 3) return ui.hint('pan', 'Hold the right button to move the view, or use W A S D. The wheel goes closer and farther.');
  if (g.asks.length && g.found.length < 6 && !app.asked) return ui.hint('ask', 'Click a card at the bottom left, and a red ring shows where to look. The pole on the right shows how deep: every stripe is one day.');
  if (Object.values(g.seen).some((l) => l.includes(1)) && !g.walked.length) return ui.hint('track', 'Tracks lie on top of the day they were made. Take off that much and no more, and follow them.');
  if (g.home('shop') && !g.flag && g.crews.length > 2 && !app.flagged) return ui.hint('flag', 'Plant the flag where you want the others to dig.'); if (g.bell >= BELL.need && !app.rung) return ui.hint('bell', 'The bell is ready. Ring it, and everybody comes to dig beside you.'); if (g.plough >= PLOUGH.need && !app.ploughed) return ui.hint('plough', 'The mare is ready. Click Plough, then hold and draw a line.');
  if (g.dog && !app.dogged) { app.dogged = performance.now(); } if (g.dog && performance.now() - app.dogged < 30000 && g.dog.at) return ui.hint('dog', 'Flint sits down where something is still buried. Follow him.');
  return ui.hint('', '');
}

// ---------------------------------------------------------------- pointer and keys
const touches = new Map(); let pinch = null;
view.addEventListener('pointerdown', (ev) => {
  audio.start(); if (!playing()) return; mouse = { x: ev.clientX, y: ev.clientY, in: true }; try { view.setPointerCapture(ev.pointerId); } catch { /* synthetic */ }
  if (ev.pointerType === 'touch') { touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (touches.size === 2) { hand = null; app.game.lift(); const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), v: scene.to.v, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; app.panned = true; return; } }
  if (ev.button === 2 || ev.button === 1) { grab = { x: ev.clientX, y: ev.clientY }; body.classList.add('drag'); hand = null; app.game.lift(); lane = null; } else if (app.mode === 'flag') { const p = scene.pick(ev.clientX, ev.clientY); if (p.in) { app.game.plant(p.x, p.z); app.mode = ''; app.flagged = true; scene.shadow = true; } } else if (app.mode === 'plough') { const p = scene.pick(ev.clientX, ev.clientY); if (p.in) lane = p; } else { hand = { x: ev.clientX, y: ev.clientY }; if (ui.queue.length === 0 && performance.now() > ui.cardAt) ui.close(); } wake();
});
view.addEventListener('pointermove', (ev) => {
  mouse = { x: ev.clientX, y: ev.clientY, in: true }; if (touches.has(ev.pointerId)) touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
  if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const x = (a[0] + b[0]) / 2; const y = (a[1] + b[1]) / 2; scene.to.v = (pinch.v * pinch.d) / Math.max(20, d); scene.pan(-(x - pinch.x) * scene.perPx, (-(y - pinch.y) * scene.perPx) / 0.8); pinch.x = x; pinch.y = y; wake(); return; }
  if (grab) { const dx = ev.clientX - grab.x; const dy = ev.clientY - grab.y; grab.x = ev.clientX; grab.y = ev.clientY; scene.pan(-dx * scene.perPx, (-dy * scene.perPx) / 0.8); Object.assign(scene.at, scene.to); scene.shadow = true; app.panned = true; } else if (hand) { hand.x = ev.clientX; hand.y = ev.clientY; } wake();
});
function letGo(ev) { if (ev) touches.delete(ev.pointerId); if (touches.size < 2) pinch = null; if (lane) { const p = scene.pick(mouse.x, mouse.y); if (app.game.drive(lane.x, lane.z, p.x, p.z)) { app.ploughed = true; app.mode = ''; } lane = null; } hand = null; grab = null; body.classList.remove('drag'); audio.hush(); app.game.lift(); wake(); }
view.addEventListener('pointerup', letGo); view.addEventListener('pointercancel', letGo); view.addEventListener('pointerleave', () => { mouse.in = false; wake(); }); addEventListener('contextmenu', (ev) => ev.preventDefault()); addEventListener('blur', () => { keys.clear(); if (hand) letGo(); });
view.addEventListener('wheel', (ev) => { if (!playing()) return; ev.preventDefault(); const k = Math.exp(Math.max(-1, Math.min(1, ev.deltaY / 100)) * 0.17); const p = scene.pick(ev.clientX, ev.clientY); const v = Math.max(15, Math.min(94, scene.to.v * k)); const q = 1 - v / scene.to.v; if (p.in) { scene.to.x += (p.x - scene.to.x) * q; scene.to.z += (p.z - scene.to.z) * q; } scene.to.v = v; scene.clampTo(); app.panned = true; wake(); }, { passive: false });
const WAY = { w: 'w', a: 'a', s: 's', d: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd' };
addEventListener('keydown', (ev) => { if (ev.target.closest?.('textarea') || ev.ctrlKey || ev.metaKey) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (k === 'Escape') { if (ui.open) ui.closeModal(); else if (app.mode) app.mode = ''; else ui.close(); lane = null; wake(); return; } if (!playing()) return; if (WAY[k]) { keys.add(WAY[k]); app.panned = true; ev.preventDefault(); wake(); return; } if (ev.repeat) return; if (k === ' ') { ev.preventDefault(); acts.whole(); } else if (k === 'Tab') { ev.preventDefault(); if (ui.open) ui.closeModal(); else acts.book(); } else if (k === 'f') { if (app.game.home('shop') && app.point?.in) { app.game.plant(app.point.x, app.point.z); app.flagged = true; app.mode = ''; wake(); } } else if (k === 'b') acts.bell(); else if (k === 'p') acts.plough(); });
addEventListener('keyup', (ev) => { const k = WAY[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key]; if (k) keys.delete(k); });

// ---------------------------------------------------------------- buttons
let before = null;
const acts = {
  play() { body.classList.remove('title'); if (app.game.over) { after(); return; } const g = app.game; const p = g.freed.length ? g.where : { x: 17.5, z: 67 }; scene.fly(p.x, p.z, g.freed.length ? 32 : 25); if (g.canFinish) g.emit('clear'); saver.start(() => app.game); if (app.back) { ui.cheer(app.back, 4200); app.back = ''; } wake(); },
  want(el) { const { id } = el.dataset; app.asked = true; const f = FINDS.find((q) => q.id === id); app.want = id; scene.fly(f.x, f.z, Math.min(32, scene.to.v)); audio.play('paper'); wake(); },
  next() { ui.next(true); }, book() { ui.book(); audio.play('paper'); }, day(el) { ui.book(Number(el.dataset.day)); audio.play('paper', 0.7); },
  whole() { if (before) { scene.fly(app.point?.in && scene.at.v > 80 ? app.point.x : before.x, app.point?.in && scene.at.v > 80 ? app.point.z : before.z, before.v); before = null; } else { before = { ...scene.to }; scene.fly(60, 42, 92); } wake(); },
  flag() { app.mode = app.mode === 'flag' ? '' : 'flag'; wake(); }, bell() { if (!app.game.ring()) { if (app.game.home('church')) { audio.play('no'); if (app.game.ringing <= 0) ui.cheer(`${fmt(BELL.need - app.game.bell)} more barrows by hand`, 1500); } } else app.rung = true; wake(); },
  plough() { const g = app.game; if (!g.home('farm')) return; if (g.plough < PLOUGH.need) { audio.play('no'); ui.cheer(`${fmt(PLOUGH.need - g.plough)} more barrows by hand`, 1500); return; } app.mode = app.mode === 'plough' ? '' : 'plough'; wake(); },
  train() { ui.queue = []; ui.close(); arrival(); },
  settings() {
    ui.modal(`<button class="close" data-act="closeModal" aria-label="Close">×</button><h2>Settings</h2><div class="tick">Sound <button class="btn" data-act="sound">${audio.on ? 'On' : 'Off'}</button></div><div class="tick">Digging sound <button class="btn" data-act="digging">${audio.digging ? 'On' : 'Off'}</button></div><div class="tick">Music box <button class="btn" data-act="music">${audio.music ? 'On' : 'Off'}</button></div><p class="fine">Left button digs, right button moves the view, the wheel goes closer and farther. W A S D moves too. Space shows the whole village, Tab opens the nine days, F plants the flag, B rings the bell, P is the plough.</p><p class="fine">The game saves itself. A save code moves it to another browser.</p><textarea id="code" aria-label="Save code" spellcheck="false"></textarea><p class="fine" id="codeSay"></p><div class="row"><button class="btn" data-act="export">Make a code</button><button class="btn" data-act="import">Load a code</button><button class="btn red" data-act="wipe">New game</button></div><p class="fine" id="tech" style="margin:14px 0 0"></p>`);
    let n = 0; let t0 = 0; const f0 = app.frames; const tick = (t) => { if (!t0) t0 = t; if (++n < 50) requestAnimationFrame(tick); else if ($('tech')) $('tech').textContent = `Screen ${Math.round(((n - 1) * 1000) / (t - t0))} Hz, drawing ${Math.round(((app.frames - f0) * 1000) / (t - t0))} a second. ${gpu}`; }; requestAnimationFrame(tick);
  },
  digging() { audio.set('digging', !audio.digging); acts.settings(); }, sound() { audio.set('on', !audio.on); acts.settings(); }, music() { audio.set('music', !audio.music); acts.settings(); }, closeModal() { ui.closeModal(); },
  export() { $('code').value = Saver.exportCode(app.game); $('code').select(); $('codeSay').textContent = 'Copy this and keep it somewhere safe.'; },
  import() { try { const r = Saver.importCode($('code').value); use(r.game); saver.save(app.game); ui.closeModal(); ui.cheer('Loaded'); } catch (e) { $('codeSay').textContent = e.message; } },
  wipe() { ui.modal('<h2>Start a new game?</h2><p>All the snow comes back, and everybody goes back to the tunnel.</p><div class="row"><button class="btn red" data-act="wipeYes">Start again</button><button class="btn" data-act="closeModal">Keep my game</button></div>'); },
  wipeYes() { ui.closeModal(); use(new Game()); saver.save(app.game); acts.play(); },
  look() { $('end').classList.remove('on'); body.classList.remove('ending'); wake(); },
};
$('ui').addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return; audio.start(); acts[b.dataset.act]?.(b); });

// ---------------------------------------------------------------- the end: evening, and the 4.10 comes in
function arrival() {
  const g = app.game; if (!g.finish()) return; g.drain(); saver.save(g); body.classList.add('ending'); ui.hint('', ''); ui.closeModal(); app.mode = ''; scene.fly(24, 63, 34); let t = 0; const l0 = scene.lightAt; const tr = scene.train; tr.visible = true; audio.play('whistle', 0.9); setTimeout(() => audio.play('steam', 0.9), manual ? 0 : 2600); if (audio.ctx) audio.tune(audio.ctx.currentTime + 9, 17, true, 1.6);
  app.show = (dt) => { t += dt; const q = Math.min(1, t / 9); tr.position.x = -6 + (1 - (1 - q) ** 2.4) * (RAIL.x1 - 4.4 + 6); scene.light(l0 + (1.2 - l0) * Math.min(1, t / 14)); scene.shadow = true; if (t > 9.5 && t - dt <= 9.5) { scene.dance = true; scene.fly(66, 48, 24); } if (t > 14.5 && t - dt <= 14.5) scene.fly(62, 46, 90); if (t > 17) { app.show = null; after(); } }; wake();
}
function after() { body.classList.add('ending'); scene.light(1.2); scene.train.visible = true; scene.train.position.x = RAIL.x1 - 4.4; scene.dance = true; app.party = 90; if (scene.to.v < 80) scene.fly(62, 46, 90); const g = app.game; const m = Math.floor(g.time / 60); $('end').innerHTML = `<h2>${END[1]}</h2><div class="note">${LAST}</div><p>${AFTER}</p><p class="fine">50,000 barrows of snow, ${fmt(g.hand)} of them yours. ${Math.floor(m / 60) ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min.</p><div class="row"><button class="btn" data-act="look">Look around</button><button class="btn red" data-act="wipe">Dig it all again</button></div>`; $('end').classList.add('on'); wake(); }

function use(game) { hand = null; lane = null; app.show = null; app.party = 0; walks.length = 0; app.mode = ''; app.want = null; app.game = game; ui.queue = []; ui.close(); ui.shown = {}; $('end').classList.remove('on'); body.classList.remove('ending'); scene.take(game); audio.homes = game.crews.length; ui.plate(); wake(); }

// ---------------------------------------------------------------- start
await Promise.all([document.fonts.load('20px "Caprasimo"'), document.fonts.load('500 15px "Bitter"'), document.fonts.load('700 15px "Bitter"'), document.fonts.load('16px "Kalam"')]);
const rec = await saver.load().catch(() => null); if (rec && !params.has('new')) { app.game = rec.game; const got = app.game.over ? 0 : app.game.absent((Date.now() - rec.savedAt) / 1000); app.game.drain(); if (got >= 20) app.back = `${fmt(got)} barrows while you were away`; }
fit(); scene.take(app.game); audio.homes = app.game.crews.length; scene.at = { x: 60, z: 36, v: 78 }; scene.to = { ...scene.at }; ui.plate();
$('frontRow').innerHTML = `<button class="btn red big" data-act="play">${rec && !params.has('new') && app.game.hand ? 'Go on' : 'Start digging'}</button>`;
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); keys.clear(); if (hand) letGo(); } else if (hid && playing() && !manual) { const s = (Date.now() - hid) / 1000; hid = 0; last = 0; if (s > 2) app.game.absent(s); wake(); } });
window.__pw = { app, get game() { return app.game; }, use, scene, ui, acts, Game, FINDS, TRAILS, HOMES, BUILDINGS, DOORS, NODES, saver, audio, paint, step, dig(x, y, dt) { hand = { x, y }; mouse = { x, y, in: true }; step(dt); }, advance(sec, dt = 0.05) { for (let t = 0; t < sec; t += dt) { if (app.show) app.show(dt); walk(dt); scene.tick(dt); if (playing()) app.game.tick(dt); events(); } paint(); } };
body.dataset.ready = '1'; if (manual) paint(); else wake();
