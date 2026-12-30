// Proves the rules, the clues and the pace. Usage: node tests/playtest.mjs [part]   (parts: facts careful careless backwards; no part: all, side by side)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Game, FINDS, TRAILS, HOMES, BUILDINGS, DOORS, DOORCELLS, NODES, PEOPLE, THINGS, FULL, BASE, BELL, PLOUGH, findY, trailY } from '../game/js/logic.js';
import { Bot } from '../game/js/bot.js';
import { cellOf, TOTAL } from '../game/js/snow.js';
import { W, D, F, TREES, FENCES, roofAt } from '../game/js/village.js';
import { LOG } from '../game/js/story.js';

const part = process.argv[2]; let fails = 0; let count = 0;
const ok = (cond, what) => { count++; if (!cond) { fails++; console.log(`FAIL ${what}`); } else console.log(`ok   ${what}`); };
const none = (list, what) => ok(!list.length, `${what}${list.length ? `: ${list.slice(0, 8).join('; ')}` : ''}`);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); const f = Object.fromEntries(FINDS.map((q) => [q.id, q])); const b = Object.fromEntries(BUILDINGS.map((q) => [q.id, q]));
const end = () => { console.log(fails ? `PLAYTEST ${part || ''} FAIL: ${fails} of ${count}` : `PLAYTEST ${part || ''} PASS: ${count} checks`); process.exit(fails ? 1 : 0); };

function facts() {
  // ---- numbers the words mention
  ok(PEOPLE === 43, 'forty-three people'); ok(THINGS === 66 && FINDS.length === 55 && TRAILS.length === 11, '55 things and 11 tracks'); ok(LOG.length === 9, 'nine pages in the station log'); ok(new Game().left === 50000, '50,000 barrows at the start');
  const slate = f.slate.note.replace(/43/, '').match(/\d+/g).map(Number); ok(slate.reduce((a, n) => a + n, 0) + 3 === 43, "Miss Noll's head count adds up"); // Father Linus, the doctor and "me" have no number
  none(FINDS.filter((q) => q.owner && !HOMES[q.owner]).map((q) => q.id), 'every owner lives here'); none(FINDS.filter((q) => q.owner && !q.say).map((q) => q.id), 'every owner says something when it comes back'); none(FINDS.filter((q) => q.ask && !q.owner).map((q) => q.id), 'nobody asks for what is not theirs');
  for (let d = 1; d <= 9; d++) ok(FINDS.filter((q) => q.day === d).length >= 4, `at least four things lie in day ${d}`);
  none([...FINDS, ...TRAILS].filter((q) => /[—–]|undefined/.test(`${q.name} ${q.text} ${q.ask} ${q.say} ${q.note}`.replace(/undefined/g, ''))).map((q) => q.id), 'no dashes in the texts');

  // ---- the places in the clues are true. x runs east, z runs south
  const north = (q, h) => q.z < b[h].z - b[h].d / 2; const south = (q, h) => q.z > b[h].z + b[h].d / 2; const west = (q, h) => q.x < b[h].x - b[h].w / 2; const east = (q, h) => q.x > b[h].x + b[h].w / 2; const by = (q, h, r) => Math.hypot(Math.max(0, Math.abs(q.x - b[h].x) - b[h].w / 2), Math.max(0, Math.abs(q.z - b[h].z) - b[h].d / 2)) < r; const street = (q) => q.z > 43.5 && q.z < 54.5; const within = (q, x0, z0, x1, z1) => q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1;
  const TRUE = {
    slate: (q) => south(q, 'church') && by(q, 'church', 6), mitten: (q) => q.z > 43 && q.z < 49 && by(q, 'farm', 12), accordion: (q) => street(q) && by(q, 'inn', 7), pram: (q) => street(q) && west(q, 'stroh') && by(q, 'stroh', 7), umbrella: (q) => q.z < b.pell.z && q.z > 42 && by(q, 'pell', 7),
    tablecloth: (q) => by(q, 'church', 6), timetable: (q) => south(q, 'halt') && by(q, 'halt', 4), legs: (q) => north(q, 'inn') && by(q, 'inn', 8), skipole: (q) => south(q, 'ilk') && by(q, 'ilk', 11), shovel: (q) => south(q, 'barn') && by(q, 'barn', 6), collar: (q) => north(q, 'school') && by(q, 'school', 5), shutter: (q) => south(q, 'school') && q.x > DOORS.school.x && by(q, 'school', 5),
    birth: (q) => north(q, 'stroh') && by(q, 'stroh', 3), lantern: (q) => street(q) && q.x < 98 && q.x > 87, galosh: (q) => by(q, 'stroh', 5), scale: (q) => by(q, 'pell', 5) && q.x < b.stroh.x && q.x > b.bakery.x, plugs: (q) => by(q, 'church', 9) && street(q), knitting: (q) => north(q, 'farm') && by(q, 'farm', 4),
    ladder: (q) => west(q, 'varga') && by(q, 'varga', 1.5), radio: (q) => south(q, 'villa') && by(q, 'villa', 6), milk: (q) => west(q, 'dairy') && by(q, 'dairy', 2) && Math.abs(q.z - b.dairy.z) < b.dairy.d / 2, birds: (q) => east(q, 'ilk') && by(q, 'ilk', 5),
    mail: (q) => Math.hypot(q.x - 27, q.z - 62.5) < 4, register: (q) => south(q, 'school') && q.x < DOORS.school.x && by(q, 'school', 5), spikes: (q) => by(q, 'smithy', 4) && q.z < 55, basket: (q) => east(q, 'varga') && by(q, 'varga', 5), music: (q) => q.x > 51 && by(q, 'villa', 8),
    buttons: (q) => by(q, 'inn', 5) && south(q, 'inn'), shoes: (q) => by(q, 'smithy', 3), handle: (q) => south(q, 'veit') && by(q, 'veit', 4), car: (q) => by(q, 'inn', 14) && q.z > 50, flour: (q) => street(q) && q.x < b.bakery.x && by(q, 'bakery', 7), washing: (q) => within(q, 56, 65.5, 69, 71), bicycle: (q) => q.x > b.church.x && q.x < b.school.x && q.z < 45,
    kennel: (q) => within(q, 105, 37, 117.5, 43), chair: (q) => within(q, 70.8, 65, 80, 70), cheese: (q) => within(q, 95, 64, 111, 72), stake: (q) => south(q, 'ilk') && within(q, 12, 21, 22, 26), ox: (q) => q.x < b.church.x && by(q, 'church', 5) && q.z > 36,
  };
  const asked = FINDS.filter((q) => q.ask); none(asked.filter((q) => !TRUE[q.id]).map((q) => q.id), `all ${asked.length} clues are checked here`); none(asked.filter((q) => TRUE[q.id] && !TRUE[q.id](q)).map((q) => q.id), 'every clue names the right place');
  const DAY = { 1: /first Friday|Friday/, 2: /Saturday/, 3: /Sunday/, 4: /Monday/, 5: /Tuesday/, 6: /Wednesday/, 7: /Thursday/, 8: /Friday/, 9: /Saturday/ }; none(asked.filter((q) => q.id !== 'ox' && /(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/.test(q.ask) && !DAY[q.day].test(q.ask)).map((q) => q.id), 'every clue names the right day');

  // ---- where things lie
  const seg = (q, [ax, az], [bx, bz]) => { const l = (bx - ax) ** 2 + (bz - az) ** 2; const t = Math.max(0, Math.min(1, ((q.x - ax) * (bx - ax) + (q.z - az) * (bz - az)) / l)); return Math.hypot(q.x - ax - t * (bx - ax), q.z - az - t * (bz - az)); };
  none(FINDS.filter((q) => q.x < 1.5 || q.z < 1.5 || q.x > W - 1.5 || q.z > D - 1.5 || BUILDINGS.some((h) => roofAt(h, q.x, q.z))).map((q) => q.id), 'nothing lies under a roof or off the board'); none(FINDS.flatMap((q) => Object.entries(DOORS).filter(([, s]) => Math.abs(q.x - s.x) < s.w / 2 + q.r * 0.5 && Math.abs(q.z - s.z) < s.d / 2 + q.r * 0.5).map(([id]) => `${q.id} at ${id}`)), 'nothing lies on a doorstep');
  none(FINDS.flatMap((q) => TREES.filter((t) => far(q, t) < q.r + 0.7).map((t) => `${q.id} ${t.x},${t.z}`)), 'nothing lies inside a tree'); none(FINDS.flatMap((q) => FENCES.flatMap((l) => l.slice(1).map((e, i) => seg(q, l[i], e)).filter((d) => d < q.r * 0.6).map(() => q.id))), 'nothing lies in a fence'); none(FINDS.flatMap((q, i) => FINDS.slice(i + 1).filter((o) => far(q, o) < q.r + o.r + 0.3).map((o) => `${q.id} ${o.id}`)), 'no two things lie in one place');
  none(FINDS.filter((q) => { const c = cellOf(q.x, q.z); return findY(c, q.day) >= FULL[c] * F[q.day] + 0.01 || Math.abs(findY(c, q.day) - FULL[c] * F[q.day - 1]) > 0.01; }).map((q) => q.id), 'everything lies in the snow of its own day'); none(TRAILS.flatMap((t) => NODES[t.id].filter((n) => n.x < 0.5 || n.z < 0.5 || n.x > W - 0.5 || n.z > D - 0.5).map(() => t.id)), 'all tracks stay on the board');

  // ---- helpers
  { const g = new Game(); for (const id of Object.keys(DOORS)) if (id !== 'barn') g.open(id); const doors = g.freed.length; g.found = []; g.walked = []; g.drain(); for (let t = 0; t < 2400; t += 0.1) g.tick(0.1); ok(g.found.length === 0 && g.count === 0, 'the others never dig out what is yours to find'); ok(g.left < 40000 && g.left > 500, `alone they get through a lot of snow, not all of it (${g.left} left)`); ok(g.freed.length === doors, 'nor do they open a door'); ok(!g.canFinish, 'and they cannot finish without you'); }
  { const g = new Game(); g.open('church'); g.open('farm'); g.open('shop'); ok(!g.ring() && !g.drive(10, 40, 40, 40), 'bell and plough have to be earned'); g.stroke(30, 47, 0.1); g.bell = BELL.need; g.plough = PLOUGH.need; const r = g.radius; ok(g.ring() && g.radius > r * 1.5, 'the bell makes the sweep wider'); const was = g.left; ok(g.drive(10, 48, 90, 48), 'the mare takes a line'); for (let t = 0; t < 12; t += 0.05) g.tick(0.05); ok(!g.horse && was - g.left > 200, `and clears it (${was - g.left} barrows)`); ok(g.plant(60, 48) && g.crews.every((c) => c.b === -1), 'the flag calls everybody'); for (let t = 0; t < 30; t += 0.05) g.tick(0.05); ok(g.crews.every((c) => Math.hypot(c.x - 60, c.z - 48) < 14), 'and they come'); }
  { const g = new Game(); for (let i = 0; i < 400; i++) g.stroke(30 + Math.sin(i) * 0.4, 46 + Math.cos(i) * 0.4, 0.05); const c = cellOf(30, 46); ok(g.has('flour') && g.snow.h[c] < 0.3, 'digging straight down gets to the bottom and to what lies there'); }
  { const g = new Game(); for (let i = 0; i < 3000 && !g.has('ox'); i++) g.stroke(60.8 + Math.sin(i) * 0.5, 40 + Math.cos(i) * 0.5, 0.03); ok(g.has('ox') && !g.has('slate'), 'one hole finds what lies in it and nothing else'); }

  // ---- saves
  { const g = new Game(); const p = new Bot(g); while (g.time < 420 && p.step()); const text = JSON.stringify(g); const h = Game.fromJSON(JSON.parse(text)); ok(text.length < 60000, `a save is small (${Math.round(text.length / 1024)} KB)`); ok(Math.abs(h.left - g.left) < 12 && h.count === g.count && h.people === g.people && Math.abs(h.radius - g.radius) < 1e-9 && Math.abs(h.power - g.power) < 1e-9, 'a save brings everything back');
    const o = JSON.parse(text); for (const k of Object.keys(o)) if (k !== 'snow') { const q = { ...o }; delete q[k]; try { Game.fromJSON(q).tick(0.1); } catch (e) { ok(false, `a save without ${k}: ${e.message}`); } } for (const bad of [null, 1, {}, { snow: 'x' }, { snow: '' }]) { let t = false; try { Game.fromJSON(bad); } catch { t = true; } ok(t, `a broken save is refused (${JSON.stringify(bad)})`); } const odd = Game.fromJSON({ ...o, found: ['nope', 'slate', 'slate'], freed: ['x', 'halt'], bell: 'a', hand: -5, flag: { x: 'q' } }); ok(odd.found.length === 1 && odd.freed.length === 1 && odd.bell === 0 && odd.hand === 0 && !odd.flag, 'odd values are repaired');
    const was = h.left; const got = h.absent(4 * 3600); ok(got > 0 && h.left < was && h.left > 0, `while the page is closed the others go on, for a quarter of an hour at most (${got} barrows)`); }
  ok(TOTAL > 0 && BASE.length === FULL.length, 'the snow has a size'); ok(Object.values(DOORCELLS).every((l) => l.length > 20), 'every doorstep has room'); ok(trailY(cellOf(66, 43), 9) < FULL[cellOf(66, 43)], "Saturday's tracks have a little snow on them");
}

function play(what, opts, lo, hi, change) {
  const g = new Game(); const p = new Bot(g, opts); if (change) change(p, g); let most = 50001; let up = 0; while (g.time < 3 * 3600 && p.step()) { if (g.left > most) up++; most = g.left; } const m = g.time / 60; ok(g.canFinish && g.finish() && g.left === 0, `${what} finishes in ${m.toFixed(1)} minutes, ${Math.round(g.hand / 500)}% dug by hand`); ok(!up, 'the number only ever goes down'); ok(g.count === THINGS && g.people === 43, 'with everything found and everybody home'); ok(m > lo && m < hi, `which is between ${lo} and ${hi} minutes`);
  const at = (w) => p.log.find((l) => l.what.startsWith(w))?.t || 1e9; ok(at('home') < 90, `the first people come home after ${Math.round(at('home'))} s`); const times = p.log.map((l) => l.t); let gap = 0; for (let i = 1; i < times.length; i++) gap = Math.max(gap, times[i] - times[i - 1]); ok(gap < 200, `never more than ${Math.round(gap)} s without something new`);
}
const PARTS = { facts, careful: () => play('a player who goes where people ask', {}, 18, 45), careless: () => play('a slow player who only digs, and ignores bell and questions', { speed: 5, read: 8, asks: false, tools: false }, 18, 80), backwards: () => play('a player who starts at the far end', { speed: 7 }, 18, 60, (p) => { p.x = 110; p.z = 20; }) };
if (part) { PARTS[part](); end(); } else {
  const run = (n) => new Promise((done) => { let out = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), n]); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (code) => done([out, code])); });
  const res = await Promise.all(Object.keys(PARTS).map(run)); for (const [out] of res) process.stdout.write(out); const bad = res.some(([, c]) => c); console.log(bad ? 'PLAYTEST FAIL' : 'PLAYTEST PASS'); process.exit(bad ? 1 : 0);
}
