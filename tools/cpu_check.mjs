// How hard the page works: at rest, while the others dig, and while the player digs. Counts the work of the page itself, not of a graphics card
// (there is none here, so the picture is made tiny). Usage: node tools/cpu_check.mjs
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'); const server = await serve('game'); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`http://127.0.0.1:${server.address().port}/?new&px=0.05&shadows=0`); await page.waitForSelector('[data-ready]'); await page.click('[data-act=play]'); await page.waitForTimeout(1500);
const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); const read = async () => ({ ...Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])), f: await page.evaluate(() => __pw.app.frames) });
const measure = async (what, act) => { const a = await read(); await act(); const b = await read(); const t = b.Timestamp - a.Timestamp; const n = b.f - a.f; const ms = (b.ScriptDuration - a.ScriptDuration) * 1000; console.log(`${what.padEnd(22)} ${(ms / t / 10).toFixed(1).padStart(5)}% of one core in script, ${Math.round(n / t)} frames a second, ${n ? (ms / n).toFixed(1) : 0} ms a frame`); };
await measure('nobody is home, resting', () => page.waitForTimeout(3000));
await page.evaluate(async () => { const { Bot } = await import('./js/bot.js'); const g = new __pw.Game(); const b = new Bot(g); while (g.time < 900 && b.step()); g.drain(); __pw.use(g); }); await page.waitForTimeout(500);
await measure('37 people digging', () => page.waitForTimeout(4000));
await page.mouse.move(500, 300); await page.mouse.down(); await measure('and the player too', async () => { for (let i = 0; i < 60; i++) { await page.mouse.move(600 + Math.sin(i) * 200, 330 + Math.cos(i * 0.7) * 120, { steps: 2 }); await page.waitForTimeout(30); } }); await page.mouse.up();
await browser.close(); server.close();
