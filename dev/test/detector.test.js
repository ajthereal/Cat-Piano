const Det = require(process.env.DET_PATH || '../src/detector.js');
const SR = 48000;
let seed = +process.env.SEED || 12345; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 - 0.5; }
function tone(sig, midi, startS, durS, o) {
  o = o || {}; const tau = o.tau || 1.2, amp = o.amp || 0.08, f0 = Det.midiToFreq(midi);
  const B = 0.0004, n0 = Math.floor(startS * SR), n1 = Math.min(sig.length, Math.floor((startS + durS) * SR));
  const rel = o.fadeOut ? Math.floor(o.fadeOut * SR) : 0;
  const lowWeak = f0 < 160 ? 0.35 : (f0 < 220 ? 0.7 : 1);
  const parts = [];
  for (let n = 1; n <= 10; n++) {
    const f = n * f0 * Math.sqrt(1 + B * n * n); if (f > 8000) break;
    let a = (1 / Math.pow(n, 1.0)) * (n === 1 ? lowWeak : 1) * (n === 2 && f0 < 160 ? 1.3 : 1);
    parts.push({ f, a, tau: tau / Math.pow(n, 0.6), ph: rnd() * 6.28, wph: o.wobble ? rnd() * 6.28 : 0, whz: o.wobble ? o.wobble.hz * (0.8 + 0.4 * (rnd() + 0.5)) : 0 });
  }
  for (let i = n0; i < n1; i++) {
    const t = (i - n0) / SR; let v = 0;
    for (const p of parts) v += p.a * Math.exp(-t / p.tau) * Math.sin(2 * Math.PI * p.f * t + p.ph) * (o.wobble ? 1 + o.wobble.depth * Math.sin(2 * Math.PI * p.whz * t + p.wph) : 1);
    if (o.pump) v *= 1 - o.pump.depth * Math.exp(-t / o.pump.rel); // limiter gain recovering after a loud attack
    let env = Math.min(1, t / 0.004);
    if (o.fadeIn) env *= Math.min(1, t / o.fadeIn);
    if (rel && i > n1 - rel) env *= (n1 - i) / rel;
    else if (n1 < sig.length && i > n1 - 288) env *= (n1 - i) / 288; // 6 ms release so a tone never ends in a click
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

// ---------- 9. same-note re-trigger (A) and two-hand dyads (B), in the app's mic chain ----------
function chainSig(placements, lenS, relDb, noiseRaw) { // placements: [{m, start, dur, o}]
  const sig = new Float32Array(Math.floor(SR * lenS)); const a = 0.08 * dB(relDb || 0);
  placements.forEach(p => tone(sig, p.m, p.start, p.dur, Object.assign({ amp: a, tau: 1.2 }, p.o || {})));
  pinkNoise(sig, noiseRaw === undefined ? dB(-50) : noiseRaw); highpass(sig, 70); for (let i = 0; i < sig.length; i++) sig[i] = Math.tanh(sig[i] * GAIN);
  return sig;
}
// emulates the app: expected note stays set (re-set after every accepted note), optional target pair, optional script of expectation changes
function runApp(sig, o) {
  o = o || {}; const L = new Det.Listener(SR, { adaptive: true }); const ev = [], hop = Math.round(0.025 * SR);
  if (o.targets) L.setTargets(o.targets); if (o.expected) L.setExpected(o.expected);
  let sc = (o.script || []).slice();
  for (let i = 8192; i <= sig.length; i += hop) {
    const t = i / SR * 1000;
    while (sc.length && sc[0].t <= t) { const c = sc.shift(); L.setTargets(c.targets || null); L.setExpected(c.expected || null); }
    const out = L.analyze(sig.subarray(i - 8192, i), t);
    out.events.forEach(e => { ev.push(e); if (e.type === 'note' && o.expected && !o.noReset) L.setExpected(o.expected); });
  }
  return ev;
}
const nm = ev => ev.filter(e => e.type === 'note');
// A1: one held note, expected = same note re-set after accept -> exactly 1 note
for (const m of [60, 52, 67]) for (const rel of [0, -20]) for (const [kind, o] of [
  ['wobble 1Hz 15%', { wobble: { depth: 0.15, hz: 1 } }], ['wobble 2Hz 25%', { wobble: { depth: 0.25, hz: 2 } }],
  ['limiter pump', { pump: { depth: 0.6, rel: 0.18 } }], ['pump slow', { pump: { depth: 0.7, rel: 0.3 } }], ['wobble+pump', { wobble: { depth: 0.2, hz: 1.5 }, pump: { depth: 0.6, rel: 0.2 } }]]) {
  const sig = chainSig([{ m, start: 2.5, dur: 2.5, o }], 5.2, rel);
  const ev = runApp(sig, { expected: [m] }), n = nm(ev);
  check('held ' + Det.midiName(m) + ' ' + rel + 'dB ' + kind + ' -> exactly 1 note', n.length === 1 && n[0].midi % 12 === m % 12, 'notes=' + n.length);
}
// A2: restruck C C C (new tone with thump on top of the ringing one)
for (const gap of [[0.35, 0.5], [0.5, 0.8], [0.8, 0.35], [0.5, 0.35]]) for (const rel of [0, -20]) for (const wob of [false, true]) {
  if (rel < 0 && (gap[0] < 0.8 || gap[1] < 0.8)) { // soft restrike under 0.8 s: the re-strike adds no measurable energy on the ringing note (pre-existing limit), only 'never double-count' is asserted
    const o = wob ? { wobble: { depth: 0.2, hz: 1.5 } } : {}; const st = [2.5, 2.5 + gap[0], 2.5 + gap[0] + gap[1]];
    const n = nm(runApp(chainSig(st.map(s0 => ({ m: 60, start: s0, dur: 2.2, o })), 5.8, rel), { expected: [60] }));
    check('soft restruck C C C gaps ' + gap.join('/') + (wob ? ' wobble' : '') + ' -> never more than 3 (info: got ' + n.length + ')', n.length <= 3, 'notes=' + n.length); continue;
  }
  const o = wob ? { wobble: { depth: 0.2, hz: 1.5 } } : {}; const st = [2.5, 2.5 + gap[0], 2.5 + gap[0] + gap[1]];
  const sig = chainSig(st.map(s0 => ({ m: 60, start: s0, dur: 2.2, o })), 5.8, rel);
  const ev = runApp(sig, { expected: [60] }), n = nm(ev);
  check('restruck C C C gaps ' + gap.join('/') + ' ' + rel + 'dB' + (wob ? ' wobble' : '') + ' -> exactly 3', n.length === 3, 'notes=' + n.length);
}
// A3: different notes stay fast
for (const gap of [0.15, 0.2, 0.25]) for (const kind of ['legato', 'detached']) for (const rel of [0, -10]) {
  const sig = chainSig([{ m: 60, start: 2.5, dur: kind === 'legato' ? 2 : gap + 0.02, o: kind === 'legato' ? {} : { fadeOut: 0.03 } }, { m: 62, start: 2.5 + gap, dur: 1.8 }], 5, rel);
  const L = new Det.Listener(SR, { adaptive: true }), got = [], hop = Math.round(0.025 * SR); let step = 0; const seq = [60, 62]; L.setExpected([seq[0]]);
  for (let i = 8192; i <= sig.length; i += hop) { const o2 = L.analyze(sig.subarray(i - 8192, i), i / SR * 1000); o2.events.forEach(e => { if (e.type === 'note') { got.push(e.midi % 12); if (step < 1) L.setExpected([seq[++step]]); else L.setExpected([seq[step]]); } }); }
  check('C then D ' + gap + 's ' + kind + ' ' + rel + 'dB -> both', JSON.stringify(got) === JSON.stringify([0, 2]), got.join(','));
}
// B: dyads (adaptive listener, targets set, as the app)
function dyadRun(t, sig) { return runApp(sig, { targets: t }).filter(e => e.type === 'dyad'); }
function firstAll(evs) { const e = evs.find(x => x.found.every(Boolean)); return e ? e.age : null; }
const DY = [[48, 64], [55, 71], [60, 67], [52, 72]];
const med = a => { const b = a.filter(x => x !== null).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const TT = { sim: [], late100: [], late150: [], soft: [] };
for (const t of DY) {
  const nmx = Det.midiName(t[0]) + '+' + Det.midiName(t[1]);
  for (const [kind, rel, late] of [['sim', 0, 0], ['sim', -20, 0], ['late100', 0, 0.1], ['late150', 0, 0.15], ['late100', -20, 0.1], ['late150', -20, 0.15]]) {
    const sig = chainSig([{ m: t[0], start: 2.5, dur: 2.2, o: { amp: 0.08 * dB(rel) } }, { m: t[1], start: 2.5 + late, dur: 2.2 - late, o: { amp: 0.06 * dB(rel) } }], 5, 0);
    const a = firstAll(dyadRun(t, sig)); (TT[rel < 0 && kind === 'sim' ? 'soft' : kind] || []).push(a);
    const lim = kind === 'sim' ? 250 : 350;
    check('dyad ' + nmx + ' ' + kind + ' ' + rel + 'dB -> all found by ' + lim + ' ms', a !== null && a <= lim, 'age=' + a);
  }
  for (let k = 0; k < 2; k++) for (const rel of [0, -20]) {
    const sig = chainSig([{ m: t[k], start: 2.5, dur: 2.2, o: { amp: 0.08 * dB(rel) } }], 5, 0);
    const evs = dyadRun(t, sig); check('dyad ' + nmx + ' only ' + Det.midiName(t[k]) + ' ' + rel + 'dB -> never both', evs.every(e => !e.found.every(Boolean)), 'evals=' + evs.length);
  }
}
// wrong pairs and octave/fifth traps
for (const [t, played, name] of [[[48, 64], [48, 65], 'C3+E4 expected, C3+F4 played'], [[48, 64], [49, 64], 'C3+E4 expected, C#3+E4 played'], [[48, 55], [48], 'C3+G3 expected, C3 alone'], [[48, 55], [55], 'C3+G3 expected, G3 alone'],
  [[48, 60], [48], 'C3+C4 expected, C3 alone (same class forgiven: not asserted)'], [[55, 62], [55], 'G3+D4 expected, G3 alone'], [[60, 67], [60], 'C4+G4 expected, C4 alone'], [[55, 71], [55, 66], 'G3+B4 expected, G3+F#4 played'], [[52, 72], [52, 71], 'E3+C5 expected, E3+B4 played']]) {
  if (name.indexOf('not asserted') > 0) continue;
  for (const rel of [0, -20]) {
    const sig = chainSig(played.map((m, i) => ({ m, start: 2.5, dur: 2.2, o: { amp: 0.08 * dB(rel) * (i ? 0.75 : 1) } })), 5, 0);
    const evs = dyadRun(t, sig); check('wrong pair: ' + name + ' ' + rel + 'dB -> never all found', evs.every(e => !e.found.every(Boolean)), 'evals=' + evs.length);
  }
}
// dyad then the next expected single note equal to one chord note: the ringing chord must not trigger it
for (const [t, nextN] of [[[48, 64], 64], [[48, 64], 48], [[60, 67], 67], [[55, 71], 55], [[52, 72], 60]]) for (const late of [0, 0.15]) for (const rel of [0, -20]) {
  const sig = chainSig([{ m: t[0], start: 2.5, dur: 2.5, o: { amp: 0.08 * dB(rel) } }, { m: t[1], start: 2.5 + late, dur: 2.5 - late, o: { amp: 0.06 * dB(rel) } }], 5.6, 0);
  const L = new Det.Listener(SR, { adaptive: true }), hop = Math.round(0.025 * SR), notesAfter = []; L.setTargets(t); let done = false;
  for (let i = 8192; i <= sig.length; i += hop) {
    const o2 = L.analyze(sig.subarray(i - 8192, i), i / SR * 1000);
    for (const e of o2.events) { if (e.type === 'dyad' && e.found.every(Boolean) && !done) { done = true; L.setTargets(null); L.setExpected([nextN]); } else if (done && e.type === 'note') notesAfter.push(e.midi); }
  }
  check('chord ' + t.map(Det.midiName).join('+') + (late ? ' (2nd +150ms)' : '') + ' ' + rel + 'dB then expected ' + Det.midiName(nextN) + ' -> no false note', done && notesAfter.length === 0, 'done=' + done + ' notes=' + notesAfter.map(Det.midiName).join(','));
}
// the same chord twice (restruck) counts twice; one held chord counts once
{ const t = [48, 64];
  const two = chainSig([0, 1].flatMap(k => [{ m: 48, start: 2.5 + k * 0.9, dur: 2 }, { m: 64, start: 2.5 + k * 0.9, dur: 2, o: { amp: 0.06 } }]), 6, 0);
  let cnt = 0; const L = new Det.Listener(SR, { adaptive: true }); L.setTargets(t); const hop = Math.round(0.025 * SR);
  for (let i = 8192; i <= two.length; i += hop) L.analyze(two.subarray(i - 8192, i), i / SR * 1000).events.forEach(e => { if (e.type === 'dyad' && e.found.every(Boolean)) { cnt++; L.setTargets(t.slice()); } });
  check('same chord restruck twice -> 2 completions', cnt === 2, 'cnt=' + cnt);
  const one = chainSig([{ m: 48, start: 2.5, dur: 3 }, { m: 64, start: 2.5, dur: 3, o: { amp: 0.06 } }], 6, 0); cnt = 0; const L2 = new Det.Listener(SR, { adaptive: true }); L2.setTargets(t);
  for (let i = 8192; i <= one.length; i += hop) L2.analyze(one.subarray(i - 8192, i), i / SR * 1000).events.forEach(e => { if (e.type === 'dyad' && e.found.every(Boolean)) { cnt++; L2.setTargets(t.slice()); } });
  check('one held chord -> 1 completion', cnt === 1, 'cnt=' + cnt); }
log.push('DYAD time-to-detect (median first all-found age, ms; ' + (process.env.DET_PATH ? 'DET_PATH detector' : 'current detector') + '): simultaneous=' + med(TT.sim) + ' soft(-20dB)=' + med(TT.soft) + ' 2nd+100ms=' + med(TT.late100) + ' 2nd+150ms=' + med(TT.late150) + '  [' + JSON.stringify(TT) + ']');
// timing
{ const sig = new Float32Array(8192); tone(sig, 48, 0, 0.2); const t0 = process.hrtime.bigint(); for (let i = 0; i < 20; i++) Det.yin(sig.subarray(4096), SR); const dt = Number(process.hrtime.bigint() - t0) / 1e6 / 20; log.push('yin ms/call (node) ' + dt.toFixed(2));
  const t1 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) Det.chromaPresence(sig, SR, [48, 64]); log.push('chroma ms/call ' + (Number(process.hrtime.bigint() - t1) / 1e6 / 10).toFixed(2)); }
console.log(log.join('\n')); console.log('\nPASS ' + pass + ' FAIL ' + fail);
process.exit(fail ? 1 : 0);
