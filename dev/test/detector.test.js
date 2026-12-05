const Det = require('../src/detector.js');
const SR = 48000;
let seed = 12345; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 - 0.5; }
function tone(sig, midi, startS, durS, o) {
  o = o || {}; const tau = o.tau || 1.2, amp = o.amp || 0.08, f0 = Det.midiToFreq(midi);
  const B = 0.0004, n0 = Math.floor(startS * SR), n1 = Math.min(sig.length, Math.floor((startS + durS) * SR));
  const rel = o.fadeOut ? Math.floor(o.fadeOut * SR) : 0;
  const lowWeak = f0 < 160 ? 0.35 : (f0 < 220 ? 0.7 : 1);
  const parts = [];
  for (let n = 1; n <= 10; n++) {
    const f = n * f0 * Math.sqrt(1 + B * n * n); if (f > 8000) break;
    let a = (1 / Math.pow(n, 1.0)) * (n === 1 ? lowWeak : 1) * (n === 2 && f0 < 160 ? 1.3 : 1);
    parts.push({ f, a, tau: tau / Math.pow(n, 0.6), ph: rnd() * 6.28 });
  }
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / SR; let v = 0;
    for (const p of parts) v += p.a * Math.exp(-t / p.tau) * Math.sin(2 * Math.PI * p.f * t + p.ph);
    let env = Math.min(1, t / 0.004);
    if (o.fadeIn) env *= Math.min(1, t / o.fadeIn);
    if (rel && i > n1 - rel) env *= (n1 - i) / rel;
    sig[i] += v * amp * env * 0.5;
  }
  if (o.thump !== false) { // hammer thump: short noisy burst
    const nb = Math.floor(0.008 * SR); let lp = 0;
    for (let i = 0; i < nb && n0 + i < sig.length; i++) { lp += (rnd() - lp) * 0.5; sig[n0 + i] += lp * amp * 1.2 * (1 - i / nb); }
  }
}
function addNoise(sig, a) { for (let i = 0; i < sig.length; i++) sig[i] += rnd() * 2 * a * 1.7; }
function run(sig, opts) {
  opts = opts || {};
  const L = new Det.Listener(SR, { gate: opts.gate || 0.006 });
  if (opts.targets) L.setTargets(opts.targets);
  const ev = []; const hop = Math.round(0.025 * SR);
  for (let i = 8192; i <= sig.length; i += hop) {
    const buf = sig.subarray(i - 8192, i);
    const o = L.analyze(buf, i / SR * 1000);
    o.events.forEach(e => ev.push(e));
  }
  return ev;
}
let pass = 0, fail = 0; const log = [];
function check(name, ok, info) { (ok ? pass++ : fail++); log.push((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); }

// 1. pitch per note G2..D5 : YIN direct + listener note event
let yinOk = 0, lisOk = 0, total = 0; const bad = [];
for (let m = 43; m <= 74; m++) {
  total++;
  const sig = new Float32Array(SR * 1); tone(sig, m, 0.2, 0.7); addNoise(sig, 0.0015);
  const seg = sig.subarray(Math.floor(0.35 * SR) - 4096 + 4096 - 4096, Math.floor(0.35 * SR) + 0);
  const y = Det.yin(sig.subarray(Math.floor(0.45 * SR) - 4096, Math.floor(0.45 * SR)), SR);
  if (y && Math.round(y.midiF) === m) yinOk++; else bad.push('yin ' + m + '->' + (y ? Math.round(y.midiF) : 'null'));
  const ev = run(sig).filter(e => e.type === 'note');
  if (ev.length === 1 && ev[0].midi === m) lisOk++; else bad.push('lis ' + m + '->' + ev.map(e => e.midi).join(','));
}
check('YIN detects every note G2..D5 (' + total + ')', yinOk === total, yinOk + '/' + total);
check('Listener emits exactly 1 correct note per note G2..D5', lisOk === total, lisOk + '/' + total + ' ' + bad.join(' '));

// 2. repeated notes
for (const tau of [0.8, 1.5, 3.0]) for (const gap of [0.45, 0.6, 0.8]) for (const thump of [true, false]) {
  if (!thump && tau > 1.5) continue;
  const sig = new Float32Array(SR * 4); for (let k = 0; k < 3; k++) tone(sig, 64, 0.3 + k * gap, 2.5, { tau, thump });
  addNoise(sig, 0.0015);
  const ev = run(sig); const a = ev.filter(e => e.type === 'attack').length, n = ev.filter(e => e.type === 'note');
  check('E E E tau=' + tau + ' gap=' + gap + ' thump=' + thump, a === 3 && n.length === 3 && n.every(x => x.midi === 64), 'attacks=' + a + ' notes=' + n.length);
}
// 3. sustained
for (const m of [48, 64, 72]) {
  const sig = new Float32Array(SR * 4); tone(sig, m, 0.3, 3.5, { tau: 4 }); addNoise(sig, 0.0015);
  const ev = run(sig);
  check('sustained ' + Det.midiName(m) + ' -> 1 onset', ev.filter(e => e.type === 'attack').length === 1 && ev.filter(e => e.type === 'note').length === 1,
    'attacks=' + ev.filter(e => e.type === 'attack').length + ' notes=' + ev.filter(e => e.type === 'note').length);
}
// 4. melody E D C D E E E (RH)
{
  const seq = [64, 62, 60, 62, 64, 64, 64]; const sig = new Float32Array(SR * 7);
  seq.forEach((m, i) => tone(sig, m, 0.3 + i * 0.8, 1.5, { tau: 1.3, amp: 0.04 + 0.04 * ((i * 7) % 3) / 2 }));
  addNoise(sig, 0.002);
  const n = run(sig).filter(e => e.type === 'note').map(e => e.midi);
  check('melody E D C D E E E', JSON.stringify(n) === JSON.stringify(seq), n.join(','));
}
// 5. legato change (no amplitude jump)
{
  const sig = new Float32Array(SR * 4); tone(sig, 60, 0.3, 1.7, { thump: false, tau: 5, fadeOut: 0.15 }); tone(sig, 64, 1.9, 1.8, { thump: false, tau: 5, fadeIn: 0.15 });
  // overlap crossfade
  const n = run(sig).filter(e => e.type === 'note').map(e => e.midi);
  check('legato C4 -> E4 change detected', n.length >= 2 && n[0] === 60 && n[n.length - 1] === 64 && n.length <= 3, n.join(','));
}
// 6. dyads
const dy = [[[48, 64], 'C3+E4'], [[48, 60], 'C3+C4'], [[43, 71], 'G2+B4'], [[55, 64], 'G3+E4'], [[48, 65], 'C3+F4'], [[55, 62], 'G3+D4'], [[48, 62], 'C3+D4']];
for (const [t, name] of dy) {
  for (const noise of [0.0015, 0.004]) {
    const sig = new Float32Array(SR * 2.5); tone(sig, t[0], 0.3, 2, { amp: 0.08 }); tone(sig, t[1], 0.3, 2, { amp: 0.06 }); addNoise(sig, noise);
    const ev = run(sig, { targets: t, gate: 0.006 }).filter(e => e.type === 'dyad');
    const ok = ev.some(e => e.found.every(Boolean));
    check('dyad ' + name + ' both found (noise ' + noise + ')', ok, 'evals=' + ev.length + ' firstAll=' + (ev.find(e => e.found.every(Boolean)) || {}).age);
  }
  if (t[0] % 12 !== t[1] % 12) {
    for (let k = 0; k < 2; k++) {
      const sig = new Float32Array(SR * 2.5); tone(sig, t[k], 0.3, 2, { amp: 0.08 }); addNoise(sig, 0.0015);
      const ev = run(sig, { targets: t }).filter(e => e.type === 'dyad');
      const never = ev.every(e => !e.found.every(Boolean));
      const right = ev.length && ev.some(e => e.found[k] && !e.found[1 - k]);
      check('dyad ' + name + ' only ' + Det.midiName(t[k]) + ' -> not both', never && right, 'evals=' + ev.length + ' never=' + never + ' right=' + right);
    }
  }
}
// 7. noise only
for (const na of [0.002, 0.003]) {
  const sig = new Float32Array(SR * 6); addNoise(sig, na);
  const ev = run(sig).filter(e => e.type !== 'dyad');
  check('noise only (rms~' + na + ') -> no events', ev.length === 0, 'events=' + ev.length);
}
// timing
{ const sig = new Float32Array(8192); tone(sig, 48, 0, 0.2); const t0 = process.hrtime.bigint(); for (let i = 0; i < 20; i++) Det.yin(sig.subarray(4096), SR); const dt = Number(process.hrtime.bigint() - t0) / 1e6 / 20; log.push('yin ms/call (node) ' + dt.toFixed(2));
  const t1 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) Det.chromaPresence(sig, SR, [48, 64]); log.push('chroma ms/call ' + (Number(process.hrtime.bigint() - t1) / 1e6 / 10).toFixed(2)); }
console.log(log.join('\n')); console.log('\nPASS ' + pass + ' FAIL ' + fail);
process.exit(fail ? 1 : 0);
