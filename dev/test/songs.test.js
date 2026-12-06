// Bar-length assertions for every song (World 1 MEL strings + World 2 SONGS2). Run: node test/songs.test.js
const fs = require('fs'), vm = require('vm');
const rd = n => fs.readFileSync(__dirname + '/../src/' + n, 'utf8');
const src = rd('music.js') + '\n' + rd('repertoire.js') + '\n' + rd('replevels.js');
const errs = [];
const ctx = { console: { error: m => errs.push(String(m)) }, Det: { pcName: () => 'C' }, Math, Object, Array, JSON };
vm.createContext(ctx); vm.runInContext(src + '\n;this.__out={MEL,BEATS,SONGS2,LEVELS2,parseSong,POS,LEVELS,REP,LEVELS3,parseRep,repKey};', ctx);
const O = ctx.__out; let pass = 0, fail = 0;
function ok(n, c, i) { if (c) pass++; else { fail++; console.log('FAIL', n, i || ''); } }
Object.keys(O.MEL).forEach(k => O.MEL[k].split('|').forEach((b, i) => {
  const sum = b.trim().split(/\s+/).reduce((a, t) => a + O.BEATS[t[1] || 'q'], 0);
  ok('W1 ' + k + ' bar ' + (i + 1) + ' = 4 beats', sum === 4, sum);
}));
O.SONGS2.forEach(def => {
  const p = O.parseSong(def);
  ok('W2 level ' + def.id + ' parses', p.ok, p.error);
  if (!p.ok) return;
  // recompute bar sums independently from events
  const bars = {}; p.events.forEach(e => { if (e.type !== 'move') bars[e.bar] = (bars[e.bar] || 0) + e.dur; });
  Object.keys(bars).forEach(b => ok('W2 level ' + def.id + ' bar ' + (+b + 1) + ' = ' + def.ts + ' beats', bars[b] === def.ts, bars[b]));
  ok('W2 level ' + def.id + ' total beats', p.totalBeats === Object.keys(bars).length * def.ts);
  p.events.forEach(e => { if (e.type === 'note' && !e.tap) e.notes.forEach(m => ok('W2 level ' + def.id + ' note in 5-finger range', [].concat(O.POS.C.R, O.POS.C.L, O.POS.G.R, O.POS.G.L).indexOf(m) >= 0, m)); });
});
ok('12 levels in World 2', O.LEVELS2.length === 12, O.LEVELS2.length);
ok('no console.error on load', errs.length === 0, errs.join(';'));
// ---- World 3: Repertoire ("My Book") ----
ok('5 repertoire songs', O.REP.length === 5, O.REP.length);
ok('LEVELS3 has 5 levels', O.LEVELS3.length === 5, O.LEVELS3.length);
const expectBeats = { 1: 64, 2: 64, 3: 92, 4: 96, 5: 96 };
O.REP.forEach(def => {
  const p = O.parseRep(def), tag = 'REP ' + def.id + ' ' + def.title;
  ok(tag + ' parses', p.ok, p.error);
  if (!p.ok) return;
  const bars = {}; p.events.forEach(e => { bars[e.bar] = (bars[e.bar] || 0) + e.dur; });
  Object.keys(bars).forEach(b => ok(tag + ' bar ' + (+b + 1) + ' = ' + def.ts + ' beats', bars[b] === def.ts, bars[b]));
  ok(tag + ' bar count', Object.keys(bars).length === def.bars.length && p.nBars === def.bars.length);
  ok(tag + ' total beats', p.totalBeats === def.bars.length * def.ts && p.totalBeats === expectBeats[def.id], p.totalBeats);
  let prevEnd = 0, mono = true;
  p.events.forEach(e => { if (Math.abs(e.beat - prevEnd) > 1e-9) mono = false; prevEnd = e.beat + e.dur; });
  ok(tag + ' events follow each other without gaps', mono);
  p.events.forEach(e => {
    if (e.type !== 'note') return;
    ok(tag + ' note arrays line up', e.notes.length >= 1 && e.notes.length <= 4 && e.hands.length === e.notes.length && e.fingers.length === e.notes.length && e.dias.length === e.notes.length && e.accs.length === e.notes.length && e.names.length === e.notes.length);
    e.fingers.forEach(f => ok(tag + ' every note has a finger', f >= 1 && f <= 5, f));
    e.hands.forEach(h => ok(tag + ' hand is R or L', h === 'R' || h === 'L'));
    ok(tag + ' hand flag', e.hand === (e.hands.indexOf('L') >= 0 && e.hands.indexOf('R') >= 0 ? 'B' : e.hands[0]));
    ok(tag + ' left hand first, low to high', e.notes.every((m, i) => i === 0 || (e.hands[i - 1] === e.hands[i] ? m > e.notes[i - 1] : (e.hands[i - 1] === 'L' && e.hands[i] === 'R'))));
    ok(tag + ' midi range', e.notes.every(m => m >= 24 && m <= 100), e.notes.join(','));
  });
  ok(tag + ' has a hint', typeof def.hint === 'string' && def.hint.length > 5);
});
// spot checks of pitch, spelling, accidentals, any-note events
{
  const P = id => O.parseRep(O.REP[id - 1]).events.filter(e => e.type === 'note');
  const rh = P(2).find(e => e.names.indexOf('B\u266d') >= 0);
  ok('Rhino has a B flat spelled with the B line', rh && rh.accs[rh.names.indexOf('B\u266d')] === 'b' && rh.dias[rh.names.indexOf('B\u266d')] % 7 === 6);
  const fr = O.parseRep(O.REP[2]).events.filter(e => e.type === 'note');
  const f4s = fr.findIndex(e => e.names[0] === 'F\u266f' && e.notes[0] === 66);
  ok('Frog F sharp then natural F in one bar', f4s >= 0 && fr[f4s + 2].notes[0] === 65 && fr[f4s + 2].accs[0] === 'n' && fr[f4s].accs[0] === '#');
  ok('D sharp 4 sign once per bar only', fr.filter(e => e.bar === 0 && e.names[0] === 'D\u266f').map(e => e.accs[0]).join() === '#,' && fr.filter(e => e.bar === 12 && e.names[0] === 'D\u266f').map(e => e.accs[0]).join() === '#,', fr.filter(e => e.bar === 0 && e.names[0] === 'D\u266f').map(e => e.accs[0]).join());
  ok('midi: C4=60, Bb3=58, D#4=63, E7=100, C1=24', P(1)[0].notes[0] === 60 && P(2)[0].notes[0] === 55 && fr.some(e => e.notes[0] === 63) && fr.some(e => e.notes[0] === 100) && fr.some(e => e.notes[0] === 24));
  const any = fr.filter(e => e.anyNote);
  ok('Frog any-note events: ribbits (D#7 E7) and final C1', any.some(e => e.notes[0] === 99) && any.some(e => e.notes[0] === 100) && any.some(e => e.notes[0] === 24), any.length);
  ok('chord of four notes in Frog', fr.some(e => e.notes.length === 4 && e.hand === 'B'));
  ok('eighth notes are 0.5 beats', P(1).some(e => e.dur === 0.5));
  ok('repKey: highest right-hand note', O.repKey([48, 52, 55, 60, 64], ['L', 'L', 'L', 'R', 'R']) === 64 && O.repKey([48, 52, 55], ['L', 'L', 'L']) === 55);
}
// a broken repertoire song is reported, not thrown
const badRep = O.parseRep({ title: 'bad', ts: 4, fingers: { R: { C4: 1 } }, bars: ['RC4/q RC4/q RC4/q'] });
ok('broken repertoire bar detected', !badRep.ok && /needs 4/.test(badRep.error), badRep.error);
const badRep2 = O.parseRep({ title: 'bad2', ts: 4, fingers: { R: {} }, bars: ['RC4/w'] });
ok('missing finger detected, no throw', !badRep2.ok && /finger/.test(badRep2.error), badRep2.error);
ok('garbage token detected, no throw', !O.parseRep({ title: 'x', bars: ['nonsense'] }).ok);
// a broken song is skipped and logged
const bad = O.parseSong({ title: 'bad', ts: 4, pos: 'C', bars: ['R1 R2 R3'] });
ok('broken song detected', !bad.ok && /needs 4/.test(bad.error), bad.error);
console.log('songs.test: PASS ' + pass + ' FAIL ' + fail); process.exit(fail ? 1 : 0);
