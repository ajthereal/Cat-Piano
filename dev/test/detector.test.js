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

// ---------- 8. SOFT playing (adaptive listener, as the app uses it: mic gain x4, room noise, expected note known) ----------
const GAIN = 4;
function pinkNoise(sig, rmsAmp) { // pink-ish: sum of 3 one-pole low-passed whites + white
  let b0 = 0, b1 = 0, b2 = 0; const tmp = new Float32Array(sig.length); let ss = 0;
  for (let i = 0; i < sig.length; i++) { const w = rnd() * 2; b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913; const v = b0 + b1 + b2 + w * 0.1848; tmp[i] = v; ss += v * v; }
  const k = rmsAmp / Math.sqrt(ss / sig.length); for (let i = 0; i < sig.length; i++) sig[i] += tmp[i] * k;
}
function speechBurst(sig, startS, durS, rmsAmp) { // syllable-modulated band-limited noise (formant-ish) ~ talking nearby
  const n0 = Math.floor(startS * SR), n1 = Math.min(sig.length, Math.floor((startS + durS) * SR)); let l1 = 0, l2 = 0, h1 = 0; const tmp = new Float32Array(n1 - n0); let ss = 0;
  for (let i = n0; i < n1; i++) { const w = rnd() * 2; l1 += (w - l1) * 0.25; l2 += (l1 - l2) * 0.25; const hp = l2 - h1; h1 += (l2 - h1) * 0.02; const t = (i - n0) / SR; const env = Math.max(0, Math.sin(2 * Math.PI * 3.5 * t)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.9 * t)); const v = hp * env; tmp[i - n0] = v; ss += v * v; }
  const k = rmsAmp / Math.sqrt(ss / tmp.length + 1e-12); for (let i = n0; i < n1; i++) sig[i] += tmp[i - n0] * k;
}
const dB = x => Math.pow(10, x / 20);
function highpass(sig, fc) { // 2nd-order Butterworth high-pass, same as the BiquadFilter in the app's mic chain
  const w = 2 * Math.PI * fc / SR, al = Math.sin(w) / (2 * Math.SQRT1_2), c = Math.cos(w), a0 = 1 + al;
  const b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, b2 = b0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < sig.length; i++) { const x = sig[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; sig[i] = y; }
}
let NOISE_RAW = dB(-50); // -50 dBFS room noise at the mic
function softSig(midis, rel, lenS, noiseRaw, gapS, startS) { // each note at (rel dB) vs the existing test level, mic gain applied
  const sig = new Float32Array(Math.floor(SR * lenS)); const a = 0.08 * dB(rel);
  midis.forEach((m, k) => tone(sig, m, (startS || 2.5) + k * (gapS || 0), (lenS - (startS || 2.5) - k * (gapS || 0)) - 0.2, { amp: a, tau: 1.2 }));
  pinkNoise(sig, noiseRaw === undefined ? NOISE_RAW : noiseRaw);
  highpass(sig, 70); for (let i = 0; i < sig.length; i++) sig[i] = Math.tanh(sig[i] * GAIN);
  return sig;
}
function runA(sig, o) {
  o = o || {}; const L = new Det.Listener(SR, { adaptive: true, factor: o.factor, loud: o.loud });
  if (o.expected) L.setExpected(o.expected);
  const ev = [], hop = Math.round(0.025 * SR); let gmax = 0;
  for (let i = 8192; i <= sig.length; i += hop) { const out = L.analyze(sig.subarray(i - 8192, i), i / SR * 1000); out.events.forEach(e => ev.push(e)); }
  return ev;
}
const SOFT = {};
function softSweep(rel, ndb) { let ok = 0, tot = 0; const miss = []; NOISE_RAW = dB(ndb);
  for (let m = 43; m <= 74; m++) { tot++; const ev = runA(softSig([m], rel, 4.2), { expected: [m] }).filter(e => e.type === 'note');
    if (ev.length === 1 && ev[0].midi % 12 === m % 12) ok++; else miss.push(Det.midiName(m)); }
  NOISE_RAW = dB(-50); return { ok, tot, miss }; }
// room noise -50 dBFS (as specified): -20 dB must be perfect; -30/-36 are physically at/below the noise in the note's own band, reported only
// quiet room -56 dBFS: -30 and -36 are asserted
for (const [ndb, rel] of [[-50, 0], [-50, -20], [-56, -20], [-56, -30], [-56, -36], [-50, -30], [-50, -36]]) {
  const r = softSweep(rel, ndb); SOFT[ndb + 'dBnoise/' + rel + 'dB'] = r.ok + '/' + r.tot;
  const info = r.ok + '/' + r.tot + ' miss=' + r.miss.join(',');
  if (ndb === -50 && rel <= -30) log.push('INFO  soft ' + rel + ' dB @ noise ' + ndb + ' dBFS: ' + info);
  else if (rel === -36) check('soft ' + rel + ' dB @ noise ' + ndb + ' dBFS: at least 30% of G2..D5 exactly once', r.ok >= 0.3 * r.tot, info);
  else if (rel === -30) check('soft ' + rel + ' dB @ noise ' + ndb + ' dBFS: >=90% of G2..D5 exactly once', r.ok >= 0.9 * r.tot, info);
  else check('soft ' + rel + ' dB @ noise ' + ndb + ' dBFS: all notes G2..D5 detected exactly once', r.ok === r.tot, info);
}
// soft notes with NO expected note: broadband path (wrong-note detection) hears notes that are above the room noise
{ let ok = 0, tot = 0; for (let m = 43; m <= 74; m++) { tot++; const ev = runA(softSig([m], -12, 4.2)).filter(e => e.type === 'note'); if (ev.length === 1 && ev[0].midi === m) ok++; }
  check('soft -12 dB without a target: pitch still reported (wrong-note detection)', ok >= tot * 0.8, ok + '/' + tot); }
// repeated soft E E E
for (const [rel, ndb] of [[-20, -50], [-20, -56], [-30, -56], [-36, -56]]) for (const gap of [0.5, 0.8]) {
  NOISE_RAW = dB(ndb); const sig = softSig([64, 64, 64], rel, 5, NOISE_RAW, gap); NOISE_RAW = dB(-50);
  const ev = runA(sig, { expected: [64] }), n = ev.filter(e => e.type === 'note'), a = ev.filter(e => e.type === 'attack').length;
  const good = n.length === 3 && a === 3 && n.every(x => x.midi % 12 === 4), msg = 'attacks=' + a + ' notes=' + n.length;
  if (n.length > 3 || a > 3) check('soft E E E ' + rel + ' dB noise ' + ndb + ' gap=' + gap + ' never double-counts', false, msg);
  else if (gap === 0.8 && rel >= -30) check('soft E E E ' + rel + ' dB noise ' + ndb + ' gap=' + gap + ' -> 3 onsets', good, msg);
  else log.push('INFO  soft E E E ' + rel + ' dB noise ' + ndb + ' gap=' + gap + ' -> ' + msg + ' (no double count)');
}
// soft melody with changing targets (E D C D E): expected follows the melody
{ const seq = [64, 62, 60, 62, 64]; const sig = new Float32Array(SR * 7); seq.forEach((m, i) => tone(sig, m, 2.5 + i * 0.9, 1.4, { amp: 0.08 * dB(-28) })); pinkNoise(sig, NOISE_RAW); highpass(sig, 70); for (let i = 0; i < sig.length; i++) sig[i] = Math.tanh(sig[i] * GAIN);
  const L = new Det.Listener(SR, { adaptive: true }), got = [], hop = Math.round(0.025 * SR); let k = 0; L.setExpected([seq[0]]);
  for (let i = 8192; i <= sig.length; i += hop) { const o = L.analyze(sig.subarray(i - 8192, i), i / SR * 1000); o.events.forEach(e => { if (e.type === 'note') { got.push(e.midi); if (k < seq.length - 1) L.setExpected([seq[++k]]); } }); }
  check('soft melody E D C D E (-28 dB), expected follows', JSON.stringify(got) === JSON.stringify(seq), got.join(',')); }
// noise only / speech-like burst: nothing accepted, with and without an expected note
for (const exp of [null, [64], [48]]) {
  { const sig = new Float32Array(SR * 8); pinkNoise(sig, NOISE_RAW); highpass(sig, 70); for (let i = 0; i < sig.length; i++) sig[i] = Math.tanh(sig[i] * GAIN);
    const ev = runA(sig, { expected: exp }).filter(e => e.type === 'note' || e.type === 'attack');
    check('soft: room noise only (-50 dBFS), expected=' + exp + ' -> nothing', ev.length === 0, 'events=' + ev.length); }
  for (const lvl of [-40, -30, -22]) { const sig = new Float32Array(SR * 9); pinkNoise(sig, NOISE_RAW); speechBurst(sig, 3, 1.8, dB(lvl)); speechBurst(sig, 6, 1.2, dB(lvl)); highpass(sig, 70); for (let i = 0; i < sig.length; i++) sig[i] = Math.tanh(sig[i] * GAIN);
    const ev = runA(sig, { expected: exp }).filter(e => e.type === 'note');
    check('soft: speech-like burst (' + lvl + ' dBFS) + room noise, expected=' + exp + ' -> no accepted notes', ev.length === 0, 'notes=' + ev.map(e => Det.midiName(e.midi)).join(',')); }
}
// a clearly wrong soft note must still be reported as that note (not forgiven as the target)
{ let bad = 0; for (const [t, w] of [[64, 67], [60, 62], [72, 65], [55, 59]]) { const ev = runA(softSig([w], -12, 4.2), { expected: [t] }).filter(e => e.type === "note"); if (!(ev.length === 1 && ev[0].midi % 12 === w % 12)) bad++; }
  check('soft wrong notes still reported as wrong (4 cases)', bad === 0, 'bad=' + bad); }
// a soft wrong note must NOT satisfy the target
{ let bad = 0; for (const [t, w] of [[64, 67], [64, 71], [64, 60], [60, 67], [48, 55], [72, 76]]) for (const rel of [-20, -30]) { const ev = runA(softSig([w], rel, 4.2), { expected: [t] }).filter(e => e.type === 'note'); if (ev.some(e => e.midi % 12 === t % 12)) bad++; }
  check('soft wrong notes never accepted as the target (12 cases)', bad === 0, 'bad=' + bad); }
log.push('SOFT summary (exactly-once, of 32): ' + JSON.stringify(SOFT));
// timing
{ const sig = new Float32Array(8192); tone(sig, 48, 0, 0.2); const t0 = process.hrtime.bigint(); for (let i = 0; i < 20; i++) Det.yin(sig.subarray(4096), SR); const dt = Number(process.hrtime.bigint() - t0) / 1e6 / 20; log.push('yin ms/call (node) ' + dt.toFixed(2));
  const t1 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) Det.chromaPresence(sig, SR, [48, 64]); log.push('chroma ms/call ' + (Number(process.hrtime.bigint() - t1) / 1e6 / 10).toFixed(2)); }
console.log(log.join('\n')); console.log('\nPASS ' + pass + ' FAIL ' + fail);
process.exit(fail ? 1 : 0);
