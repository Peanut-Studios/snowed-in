// Renders every sound and checks it can be heard, does not clip and starts at once. Prints peak and loudest 100 ms in dBFS.
// Usage: node tools/audio_check.mjs
import { SOUNDS, render, renderNote, renderSnow } from '../game/js/audio.js';

const RATE = 44100; const db = (x) => 20 * Math.log10(Math.max(1e-9, x)); let bad = 0; const loud = [];
for (const name of Object.keys(SOUNDS)) {
  const t = performance.now(); const d = render(name, RATE); const ms = performance.now() - t; let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v));
  let best = 0; const w = RATE / 10; for (let i = 0; i < d.length; i += w / 2) { let s = 0; for (let k = i; k < Math.min(d.length, i + w); k++) s += d[k] * d[k]; best = Math.max(best, Math.sqrt(s / w)); }
  const start = d.findIndex((v) => Math.abs(v) > peak * 0.1) / RATE * 1000; const say = []; if (!(peak > 0.1)) say.push('too quiet'); if (peak > 1) say.push('clips'); if (start > 60) say.push('starts late'); if (Math.abs(d[d.length - 1]) > 0.02) say.push('ends with a click'); if (d.some(Number.isNaN)) say.push('is broken');
  loud.push(db(best)); bad += say.length; console.log(`${name.padEnd(9)} peak ${db(peak).toFixed(1).padStart(6)}  loudest ${db(best).toFixed(1).padStart(6)}  starts ${start.toFixed(1).padStart(5)} ms  made in ${ms.toFixed(0)} ms ${say.length ? `<- ${say.join(', ')}` : ''}`);
}
{ // the sound of digging runs all the time the button is held, so it has to be soft, even and without a seam
  const d = renderSnow(RATE); let sum = 0; for (const v of d) sum += v * v; const rms = Math.sqrt(sum / d.length); let lo = 1; let hi = 0; const w = RATE / 5; for (let i = 0; i + w <= d.length; i += w) { let q = 0; for (let k = i; k < i + w; k++) q += d[k] * d[k]; q = Math.sqrt(q / w); lo = Math.min(lo, q); hi = Math.max(hi, q); }
  let step = 0; for (let i = 1; i < d.length; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1])); const seam = Math.abs(d[0] - d[d.length - 1]); const say = []; if (db(rms) > -24 || db(rms) < -34) say.push('wrong loudness'); if (db(hi) - db(lo) > 4) say.push('uneven'); if (seam > step) say.push('has a seam'); bad += say.length; console.log(`digging   average ${db(rms).toFixed(1)}, even within ${(db(hi) - db(lo)).toFixed(1)} dB, seam ${seam.toFixed(4)} of ${step.toFixed(4)} ${say.join(', ')}`);
}
const note = renderNote(60, RATE); if (note.some(Number.isNaN)) bad++; console.log(`spread of loudness ${(Math.max(...loud) - Math.min(...loud)).toFixed(1)} dB`);
console.log(bad ? `AUDIO FAIL: ${bad}` : 'AUDIO PASS'); process.exit(bad ? 1 : 0);
