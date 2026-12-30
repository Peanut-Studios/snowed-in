// Prints a bot's game: when each home was freed, what was found when, and how long it all took.
// Usage: node tools/balance.mjs [speed] [read] [asks 1|0]
import { Game, THINGS } from '../game/js/logic.js';
import { Bot } from '../game/js/bot.js';

const [speed = 9, read = 5, asks = 1] = process.argv.slice(2).map(Number); const g = new Game(); const b = new Bot(g, { speed, read, asks: !!asks }); const t0 = Date.now(); let next = 0;
const m = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
while (g.time < 3 * 3600 && b.step()) if (g.time >= next) { next += 180; console.log(`${m(g.time).padStart(6)}  left ${String(g.left).padStart(6)}  by hand ${Math.round(g.hand)}  homes ${g.freed.length}  found ${g.count}/${THINGS}  r ${g.radius.toFixed(2)}  p ${g.power.toFixed(1)}  crew ${(g.crews.reduce((a, c) => a + c.n, 0) * g.crewRate).toFixed(1)} m3/s  ${b.job?.kind} ${b.job?.id}`); }
for (const l of b.log) if (/home|barn|fire/.test(l.what)) console.log(`${m(l.t).padStart(6)} ${l.what} (${l.left})`);
console.log(`${g.canFinish ? 'finished' : 'NOT finished'} in ${m(g.time)}, ${Math.round((g.hand / 50000) * 100)}% by hand, made in ${Date.now() - t0} ms`); if (!g.canFinish) console.log('rest', g.rest().map((p) => p.find?.id || p.trail.id + p.i).join(' '), 'left', g.left);
