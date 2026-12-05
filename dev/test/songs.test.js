// Bar-length assertions for every song (World 1 MEL strings + World 2 SONGS2). Run: node test/songs.test.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../src/music.js', 'utf8');
const errs = [];
const ctx = { console: { error: m => errs.push(String(m)) }, Det: { pcName: () => 'C' }, Math, Object, Array, JSON };
vm.createContext(ctx); vm.runInContext(src + '\n;this.__out={MEL,BEATS,SONGS2,LEVELS2,parseSong,POS,LEVELS};', ctx);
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
// a broken song is skipped and logged
const bad = O.parseSong({ title: 'bad', ts: 4, pos: 'C', bars: ['R1 R2 R3'] });
ok('broken song detected', !bad.ok && /needs 4/.test(bad.error), bad.error);
console.log('songs.test: PASS ' + pass + ' FAIL ' + fail); process.exit(fail ? 1 : 0);
