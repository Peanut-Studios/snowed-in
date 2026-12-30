// Everything written on the page: signs, cards, the book of nine days. It reads the game and never changes it.
import { FINDS, TRAILS, HOMES, BUILDINGS, DOORS, THINGS, PEOPLE, BELL, PLOUGH, NODES, byId } from './logic.js';
import { DAYS, DATES, F } from './village.js';
import { LOG, LAST, BARN, FIRE } from './story.js';

export const $ = (id) => document.getElementById(id); export const fmt = (n) => Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const dayOf = (d) => `Day ${d}, ${DAYS[d - 1]}`;
const ICON = {
  flag: '<path d="M7 27V4M7 5l15 4-15 6" fill="#f0b92e" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>',
  bell: '<path d="M6 21c2-2 2-5 2-8a6 6 0 0 1 12 0c0 3 0 6 2 8zM12 24a2.4 2.4 0 0 0 4 0M14 7V4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>',
  plough: '<path d="M4 8 13 5v18L4 20zM13 8l11 3v7l-11 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
  book: '<path d="M14 7C11 5 7 5 4 6v16c3-1 7-1 10 1 3-2 7-2 10-1V6c-3-1-7-1-10 1zm0 0v16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
  map: '<path d="M5 5h7M5 5v7M23 5h-7M23 5v7M5 23h7M5 23v-7M23 23h-7M23 23v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  set: '<path d="M4 9h11M21 9h3M4 19h3M13 19h11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="10" cy="19" r="3" fill="none" stroke="currentColor" stroke-width="2.4"/>',
};
const svg = (n) => `<svg viewBox="0 0 28 28" aria-hidden="true">${ICON[n]}</svg>`;
// The house nearest to a place, for hints in the book. Always true, never exact.
export function near(x, z) { let best = null; let bd = 1e9; for (const b of BUILDINGS) { const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2); const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2); const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = b; } } return best.name.replace(/^The /, 'the '); }

export class UI {
  constructor(app) { this.app = app; this.queue = []; this.cardAt = 0; this.shown = {}; this.day = 9; this.tags = new Map(); $('pole').innerHTML = Array.from({ length: 9 }, (_, i) => { const d = 9 - i; return `<i data-day="${d}" style="top:${(1 - F[d]) * 100}%;height:${(F[d] - F[d - 1]) * 100}%"></i>`; }).join(''); }
  get g() { return this.app.game; }
  set(id, text) { if (this.shown[id] !== text) { this.shown[id] = text; $(id).textContent = text; } }
  plate() { const g = this.g; this.set('left', fmt(g.left)); this.set('people', g.people); this.set('count', g.count); }

  // ------------------------------------------------------------- what people ask for
  asks() {
    const g = this.g; const l = g.asks; const key = `${l.map((f) => f.id)}|${this.app.want}`; if (this.shown.asks === key) return; this.shown.asks = key; if (this.app.want && !l.some((f) => f.id === this.app.want)) this.app.want = null; const want = l.find((f) => f.id === this.app.want); const list = [...(want ? [want] : []), ...l.filter((f) => f !== want)]; const show = want ? 3 : 4;
    $('asks').innerHTML = l.length ? `<h3>Lost in the snow</h3>${list.slice(0, show).map((f) => `<button class="ask ${f === want ? 'on' : ''}" data-act="want" data-id="${f.id}"><span class="top"><span>${esc(HOMES[f.owner].who)}</span><span class="day">${dayOf(f.day)}</span></span>${f === want || l.length <= 2 ? `<p>${esc(f.ask)}</p>` : `<p>${esc(f.ask.length > 58 ? `${f.ask.slice(0, 54).replace(/[\s,.]+\S*$/, '')} ...` : f.ask)}</p>`}</button>`).join('')}${l.length > show ? `<button class="more" data-act="book">${l.length - show} more in the book</button>` : ''}` : '';
    document.querySelectorAll('#pole i').forEach((e) => e.classList.toggle('want', !!want && Number(e.dataset.day) === want.day));
  }
  // The sign on the snow pole. f is the share of the full depth, null where there is no snow to measure. With dt it is digging time:
  // the sign glides, and changes its day only once a new day has held for a moment.
  mark(f, dt = 0) {
    const m = $('mark'); if (f == null) { if (!dt) { m.classList.remove('on'); this.at = null; } return; } const day = (v) => { if (v * 5.35 < 0.05) return 0; let d = 1; while (d < 9 && F[d] < v - 0.002) d++; return d; };
    if (!dt || this.at == null) { this.at = f; this.markDay = day(f); this.held = 0; } else { this.at += (f - this.at) * (1 - Math.exp(-dt / 0.55)); const d = day(this.at); this.held = d === this.markDay ? 0 : (this.held || 0) + dt; if (this.held > 0.35) { this.markDay = d; this.held = 0; } }
    m.style.top = `${((1 - Math.max(0, Math.min(1, this.at))) * 100).toFixed(2)}%`; const t = this.markDay ? dayOf(this.markDay) : 'Ground'; if (m.textContent !== t) m.textContent = t; m.classList.add('on');
  }

  // ------------------------------------------------------------- tools
  tools() {
    const g = this.g; const p = g.plough / PLOUGH.need; const b = g.ringing > 0 ? g.ringing / BELL.lasts : g.bell / BELL.need; const key = [g.home('shop'), !!g.flag, g.home('church'), g.home('farm'), this.app.mode, g.ringing > 0, b >= 1, p >= 1, !!g.horse, g.canFinish].join(); if (this.shown.tools !== key) { this.shown.tools = key; const t = []; if (g.canFinish) t.push('<button class="tool ready" data-act="train">Bring in the 4.10</button>');
      if (g.home('shop')) t.push(`<button class="tool ${this.app.mode === 'flag' ? 'on' : ''}" data-act="flag" title="Everybody digs where the flag stands (F)">${svg('flag')}${g.flag ? 'Move flag' : 'Plant flag'}</button>`);
      if (g.home('church')) t.push(`<button class="tool ${b >= 1 && g.ringing <= 0 ? 'ready' : g.ringing > 0 ? 'on' : 'wait'}" data-act="bell" title="Everybody comes to dig beside you for ${BELL.lasts} barrows (B)">${svg('bell')}${g.ringing > 0 ? 'All hands' : 'Ring the bell'}<i class="bar"></i></button>`);
      if (g.home('farm')) t.push(`<button class="tool ${this.app.mode === 'plough' ? 'on' : p >= 1 ? 'ready' : 'wait'}" data-act="plough" title="Hold and draw a line, and the mare clears it (P)">${svg('plough')}Plough<i class="bar"></i></button>`);
      t.push(`<button class="tool" data-act="book" title="The nine days (Tab)">${svg('book')}Nine days</button><button class="tool icon" data-act="whole" title="See the whole village (Space)" aria-label="See the whole village">${svg('map')}</button><button class="tool icon" data-act="settings" title="Settings" aria-label="Settings">${svg('set')}</button>`); $('tools').innerHTML = t.join(''); }
    const s = (act, v) => { const e = document.querySelector(`#tools [data-act=${act}] .bar`); if (e) e.style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; }; s('bell', b); s('plough', p);
  }

  // ------------------------------------------------------------- cards, one at a time
  push(card) { if (card.first) this.queue = [card]; else this.queue.push(card); this.next(); }
  next(force) { const now = performance.now(); clearTimeout(this.cardT); if (!this.queue.length) { if (force) this.close(); return; } const wait = $('card').classList.contains('on') && !force ? Math.max(0, this.cardAt - now) : 0; if (wait > 0) { this.cardT = setTimeout(() => this.next(), wait + 20); return; } const c = this.queue.shift(); $('card').innerHTML = `<button class="close" data-act="next" aria-label="Close">×</button>${c.html}`; $('card').classList.add('on'); this.cardAt = now + (c.hold || 4200); clearTimeout(this.hideT); this.hideT = setTimeout(() => { if (!this.queue.length) this.close(); }, 24000); if (this.queue.length) this.cardT = setTimeout(() => this.next(), (c.hold || 4200) + 20); }
  close() { $('card').classList.remove('on'); }
  cardFind(id) { const f = FINDS.find((q) => q.id === id); const home = f.owner && this.g.home(f.owner); const pic = this.app.scene.picture(id); this.push({ html: `<div class="kind">${dayOf(f.day)}</div><h2>${esc(f.name)}</h2><img src="${pic}" alt=""><p>${esc(f.text)}</p>${f.note ? `<div class="note">${esc(f.note)}</div>` : ''}${home && f.say ? `<p class="say">${esc(f.say)}</p>` : ''}`, hold: 3600 + (f.text.length + (f.note?.length || 0) + (home ? f.say?.length || 0 : 0)) * 14 }); }
  cardTrail(id) { const t = TRAILS.find((q) => q.id === id); this.push({ html: `<div class="kind">${dayOf(t.day)}: tracks</div><h2>${esc(t.name)}</h2><p>${esc(t.text)}</p>`, hold: 5200 }); }
  cardHome(id, back = []) { const h = HOMES[id]; const got = back.map((q) => FINDS.find((f) => f.id === q)).filter((f) => f.say); this.push({ html: `<div class="kind">${esc(byId[id].name)}</div><h2>${esc(h.who)} ${h.crew === 1 || id === 'inn' ? 'is' : 'are'} home</h2><p>${esc(h.back)}</p>${got.map((f) => `<p class="say">You had already found: ${esc(f.name.replace(/^(A|An|The) /, (m) => m.toLowerCase()))}. ${esc(f.say)}</p>`).join('')}<div class="gift"><b>${esc(h.gift[1])}</b>${esc(h.gift[2])}</div>`, hold: 6500 }); }
  cardPlace(p, pic) { this.push({ html: `<h2>${esc(p.name)}</h2>${pic ? `<img src="${pic}" alt="">` : ''}<p>${esc(p.text)}</p>${p.more ? `<p>${esc(p.more)}</p>` : ''}<div class="gift"><b>${esc(p.gift[1])}</b>${esc(p.gift[2])}</div>`, hold: 7500 }); }

  // ------------------------------------------------------------- the book
  book(day = this.day) {
    this.day = day; const g = this.g; const of = (d) => [FINDS.filter((f) => f.day === d), TRAILS.filter((t) => t.day === d)]; const n = (d) => { const [a, b] = of(d); return [a.filter((f) => g.has(f.id)).length + b.filter((t) => g.walked.includes(t.id)).length, a.length + b.length]; }; const [f, t] = of(day); const [got, all] = n(day); const open = got >= Math.ceil(all / 2); const rest = f.filter((q) => !g.has(q.id)); const lost = t.filter((q) => !g.walked.includes(q.id));
    const place = (q) => { const p = q.path ? NODES[q.id][Math.floor(NODES[q.id].length / 2)] : q; return near(p.x, p.z); }; const asked = rest.filter((q) => q.ask && g.home(q.owner));
    this.modal(`<div id="days">${[9, 8, 7, 6, 5, 4, 3, 2, 1].map((d) => `<button data-act="day" data-day="${d}" class="${d === day ? 'on' : ''}">${DAYS[d - 1]}<span>${n(d).join('/')}</span></button>`).join('')}</div><div id="page"><button class="close" data-act="closeModal" aria-label="Close">×</button><h2>${DAYS[day - 1]}, ${DATES[day - 1]}</h2><div class="note log"><small>Station log, Anton Reuss</small>${open ? esc(LOG[day - 1]) : `Find ${Math.ceil(all / 2) - got} more from this day to read his page.`}</div>${day === 9 && g.over ? `<div class="note log">${esc(LAST)}</div>` : ''}
      ${f.filter((q) => g.has(q.id)).map((q) => `<div class="entry"><img src="${this.app.scene.picture(q.id)}" alt=""><div><b>${esc(q.name)}</b><p>${esc(q.text)}</p>${q.note ? `<div class="note">${esc(q.note)}</div>` : ''}${q.say && g.home(q.owner) ? `<p>${esc(q.say)}</p>` : ''}</div></div>`).join('')}${t.filter((q) => g.walked.includes(q.id)).map((q) => `<div class="entry none" style="color:inherit"><b>${esc(q.name)}</b><p>${esc(q.text)}</p></div>`).join('')}
      ${asked.map((q) => `<div class="entry none"><b>${esc(HOMES[q.owner].who)}</b><p>${esc(q.ask)}</p></div>`).join('')}${rest.filter((q) => !asked.includes(q)).map((q) => `<div class="entry none">Something is still lying near ${esc(place(q))}.</div>`).join('')}${lost.map((q) => `<div class="entry none">There are tracks near ${esc(place(q))}.</div>`).join('')}</div>`, 'wide');
  }
  modal(html, cls = '') { $('sheet').className = `paper ${cls}`; $('sheet').innerHTML = html; $('modal').classList.add('on'); } closeModal() { $('modal').classList.remove('on'); } get open() { return $('modal').classList.contains('on'); }

  // ------------------------------------------------------------- small things
  hint(id, text) { if (this.shown.hint === id) return; this.shown.hint = id; $('hint').innerHTML = text || $('hint').innerHTML; $('hint').classList.toggle('on', !!text); clearTimeout(this.hintT); if (text) this.hintT = setTimeout(() => $('hint').classList.remove('on'), 45000); }
  cheer(text, ms = 2200) { $('cheer').textContent = text; $('cheer').classList.add('on'); clearTimeout(this.cheerT); this.cheerT = setTimeout(() => $('cheer').classList.remove('on'), ms); }
  float(text, x, y) { const e = document.createElement('div'); e.className = 'float'; e.textContent = text; e.style.left = `${x}px`; e.style.top = `${y}px`; $('floats').append(e); setTimeout(() => e.remove(), 1500); }
  // Name tags on the chimneys of houses nobody has reached yet.
  labels() {
    const { scene, scale } = this.app; const g = this.g; const [w, h] = scene.size; for (const b of BUILDINGS) { const need = !g.home(b.id) && !document.body.classList.contains('title'); let e = this.tags.get(b.id); if (!need) { if (e) { e.remove(); this.tags.delete(b.id); } continue; } if (!e) { e = document.createElement('div'); e.className = 'tag'; const n = HOMES[b.id]?.crew; e.textContent = `${b.name}${n ? ` · ${n}` : ''}`; this.tags.set(b.id, e); $('labels').append(e); } const [x, y] = scene.screen(b.x, b.tower ? 9 : 7.2, b.z); const off = x < 30 || x > w - 30 || y < 10 || y > h - 10; e.style.display = off ? 'none' : ''; if (!off) e.style.transform = `translate(${(x / scale).toFixed(1)}px, ${(y / scale).toFixed(1)}px) translate(-50%, -100%)`; }
  }
}
export { BARN, FIRE, HOMES, FINDS, TRAILS, DOORS, THINGS, PEOPLE, dayOf };
