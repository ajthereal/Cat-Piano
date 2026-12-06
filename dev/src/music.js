/* ==== MUSIC DATA ==== */
var POS = {
  C: { R: [60, 62, 64, 65, 67], L: [48, 50, 52, 53, 55] },
  G: { R: [67, 69, 71, 72, 74], L: [43, 45, 47, 48, 50] }
};
var MEL = {
  hcb: '3 2 1h | 3 2 1h | 1 1 1 1 | 2 2 2 2 | 3 2 1h',
  mary: '3 2 1 2 | 3 3 3h | 2 2 2h | 3 5 5h | 3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1w',
  ode: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3 2 2h | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2 1 1h',
  jingle: '3 3 3h | 3 3 3h | 3 5 1 2 | 3w | 4 4 4 4 | 4 3 3 3 | 3 2 2 3 | 2h 5h',
  lightly: '5 3 3h | 4 2 2h | 1 2 3 4 | 5 5 5h | 5 3 3 3 | 4 2 2 2 | 1 3 5 5 | 3w',
  saints: '1 3 4 5 | 5w | 1 3 4 5 | 5w | 1 3 4 5 | 3h 1h | 3h 2h | 1w',
  clair: '1 1 1 2 | 3h 2h | 1 3 2 2 | 1w'
};
var BEATS = { q: 1, h: 2, w: 4 };
function parseMel(str) {
  return str.split('|').map(function (b) {
    var notes = b.trim().split(/\s+/).map(function (t) { return { deg: +t[0], beats: BEATS[t[1] || 'q'] }; });
    var sum = notes.reduce(function (a, n) { return a + n.beats; }, 0);
    if (sum !== 4) { // fix: adjust last note length
      var last = notes[notes.length - 1], rest = 4 - (sum - last.beats);
      last.beats = rest >= 4 ? 4 : (rest >= 2 ? 2 : 1);
    }
    return notes;
  });
}
var BARS = {}; Object.keys(MEL).forEach(function (k) { BARS[k] = parseMel(MEL[k]); });

function mkNote(deg, beats, hand, pos) {
  var m = POS[pos][hand][deg - 1];
  return { type: 'note', notes: [m], hands: [hand], fingers: [hand === 'R' ? deg : 6 - deg], hand: hand, dur: beats, pos: pos, deg: deg };
}
// segs: [{mel, from, to, hand, pos}] | {move:true, hand, pos}
function compose(segs) {
  var steps = [], bar = 0;
  segs.forEach(function (sg) {
    if (sg.move) { steps.push({ type: 'move', hand: sg.hand, pos: sg.pos, bar: bar, beat: 0 }); return; }
    var bars = BARS[sg.mel].slice(sg.from || 0, sg.to === undefined ? BARS[sg.mel].length : sg.to);
    bars.forEach(function (b) {
      var beat = 0;
      b.forEach(function (n) {
        var st = mkNote(n.deg, n.beats, sg.hand, sg.pos); st.bar = bar; st.beat = beat; steps.push(st); beat += n.beats;
      });
      bar++;
    });
  });
  return steps;
}
function addLH(st, midi, finger) { // add an LH note to a step (hands together)
  st.notes = [midi, st.notes[0]]; st.hands = ['L', st.hands[0]]; st.fingers = [finger, st.fingers[0]]; st.hand = 'B';
}
function firstOfBar(steps, barIdx) { for (var i = 0; i < steps.length; i++) if (steps[i].type === 'note' && steps[i].bar === barIdx) return steps[i]; }
function lastNote(steps) { for (var i = steps.length - 1; i >= 0; i--) if (steps[i].type === 'note') return steps[i]; }

function warmup() {
  var steps = [], prev = 0;
  for (var i = 0; i < 8; i++) {
    var d; do { d = 1 + Math.floor(Math.random() * 5); } while (d === prev); prev = d;
    var st = mkNote(d, 1, 'R', 'C'); st.bar = Math.floor(i / 4); st.beat = i % 4; steps.push(st);
  }
  return steps;
}

var LEVELS = [
  { id: 1, title: 'Hello Caty!', sub: 'Warm-up', build: warmup, cat: 'caty' },
  { id: 2, title: 'Hot Cross Buns', sub: 'Right hand', build: function () { return compose([{ mel: 'hcb', hand: 'R', pos: 'C' }]); } },
  { id: 3, title: 'Hot Cross Buns', sub: 'Left hand', build: function () { return compose([{ mel: 'hcb', hand: 'L', pos: 'C' }]); } },
  { id: 4, title: 'Mary Had a Little Lamb', sub: 'Right hand + a finish', build: function () { var s = compose([{ mel: 'mary', hand: 'R', pos: 'C' }]); addLH(lastNote(s), 48, 5); return s; } },
  { id: 5, title: 'Ode to Joy', sub: 'Right hand', build: function () { return compose([{ mel: 'ode', hand: 'R', pos: 'C' }]); } },
  { id: 6, title: 'Ode to Joy', sub: 'Two hands', build: function () { var s = compose([{ mel: 'ode', to: 4, hand: 'R', pos: 'C' }, { mel: 'ode', from: 4, hand: 'L', pos: 'C' }]); var ln = lastNote(s); ln.notes = [48, 60]; ln.hands = ['L', 'R']; ln.fingers = [5, 1]; ln.hand = 'B'; return s; } },
  { id: 7, title: 'Jingle Bells', sub: 'Right hand', festive: true, build: function () { return compose([{ mel: 'jingle', hand: 'R', pos: 'C' }]); } },
  { id: 8, title: 'Jingle Bells', sub: 'Hands together', festive: true, build: function () {
      var s = compose([{ mel: 'jingle', hand: 'R', pos: 'C' }]);
      [0, 1, 2, 4, 5].forEach(function (b) { addLH(firstOfBar(s, b), 48, 5); });
      addLH(firstOfBar(s, 7), 55, 1); return s; } },
  { id: 9, title: 'Mary Had a Little Lamb', sub: 'G position', build: function () { return compose([{ mel: 'mary', hand: 'R', pos: 'G' }]); } },
  { id: 10, title: 'Lightly Row', sub: 'Two hands, G position', build: function () { return compose([{ mel: 'lightly', to: 4, hand: 'R', pos: 'G' }, { mel: 'lightly', from: 4, hand: 'L', pos: 'G' }]); } },
  { id: 11, title: 'Move Your Hand!', sub: 'C then G', build: function () { return compose([{ mel: 'ode', to: 4, hand: 'R', pos: 'C' }, { move: true, hand: 'R', pos: 'G' }, { mel: 'ode', to: 4, hand: 'R', pos: 'G' }]); } },
  { id: 12, title: 'When the Saints', sub: 'Right hand', build: function () { return compose([{ mel: 'saints', hand: 'R', pos: 'C' }]); } },
  { id: 13, title: 'Au Clair de la Lune', sub: 'Left hand, G position', build: function () { return compose([{ mel: 'clair', hand: 'L', pos: 'G' }]); } },
  { id: 14, title: 'Mary: Move!', sub: 'Right C, then left G', build: function () { return compose([{ mel: 'mary', hand: 'R', pos: 'C' }, { move: true, hand: 'L', pos: 'G' }, { mel: 'mary', hand: 'L', pos: 'G' }]); } }
];

var NOTE_LET = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
var NOTE_ACC = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
var NOTE_DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
function dia(m) { return Math.floor(m / 12 - 1) * 7 + NOTE_DIA[m % 12]; } // C4 = 28
function handWord(h, pos) {
  var fin = POS[pos][h][0];
  var name = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G'][0];
  var letter = Det.pcName(fin);
  if (h === 'R') return 'Right hand: thumb on ' + letter;
  return 'Left hand: pinky on ' + letter;
}
function lvKey(lv) { return lv.world === 3 ? 'r' + lv.id : lv.id; } /* per-song settings (speed): World 3 ids overlap World 2 ids */
function stars(w) { return w <= 2 ? 3 : (w <= 6 ? 2 : 1); }

/* ==== WORLD 2: Rhythm Road music ==== */
/* bar tokens: R3 = right hand finger/degree 3 (quarter); suffix h=half d=dotted half w=whole; _ = rest; A+B = hands together (same length) */
var DURS = { q: 1, h: 2, d: 3, w: 4 };
function parseTok(tok) {
  var parts = tok.split('+'), dur = null, out = [];
  parts.forEach(function (p) {
    var m = /^([RL]?)(\d|_)([qhdw]?)$/.exec(p);
    if (!m) throw new Error('bad token "' + tok + '"');
    var d = DURS[m[3] || 'q'];
    if (dur === null) dur = d; else if (dur !== d) throw new Error('together notes must be the same length in "' + tok + '"');
    var deg = m[2] === '_' ? 0 : +m[2];
    if (deg !== 0 && (deg < 1 || deg > 5)) throw new Error('finger out of range in "' + tok + '"');
    if (deg !== 0 && !m[1] && true) { /* tap songs use bare degrees */ }
    out.push({ hand: m[1], deg: deg });
  });
  return { dur: dur, parts: out };
}
/* returns {ok, error, events, totalBeats, ts, bars} - never throws */
function parseSong(def) {
  var ts = def.ts || 4, pos = def.pos || 'C', beat = 0, bar = 0, events = [], err = null;
  try {
    def.bars.forEach(function (b, bi) {
      if (typeof b === 'object') { events.push({ type: 'move', beat: beat, bar: bar, pos: b.pos, hand: b.hand || 'B' }); pos = b.pos; return; }
      var toks = b.trim().split(/\s+/), sum = 0, bib = 0;
      toks.forEach(function (tk) {
        var pt = parseTok(tk), ev;
        sum += pt.dur;
        if (pt.parts.length === 1 && pt.parts[0].deg === 0) ev = { type: 'rest', beat: beat + bib, bib: bib, bar: bar, dur: pt.dur, pos: pos };
        else if (def.tap) ev = { type: 'note', tap: true, notes: [], hands: [], fingers: [], hand: 'T', beat: beat + bib, bib: bib, bar: bar, dur: pt.dur, pos: pos };
        else {
          var ps = pt.parts.slice().sort(function (a, b2) { return a.hand === 'L' ? -1 : (b2.hand === 'L' ? 1 : 0); }); // left hand first, like World 1
          ev = { type: 'note', notes: [], hands: [], fingers: [], beat: beat + bib, bib: bib, bar: bar, dur: pt.dur, pos: pos };
          ps.forEach(function (p) {
            if (p.hand !== 'R' && p.hand !== 'L') throw new Error('missing hand in "' + tk + '"');
            ev.notes.push(POS[pos][p.hand][p.deg - 1]); ev.hands.push(p.hand); ev.fingers.push(p.hand === 'R' ? p.deg : 6 - p.deg);
          });
          ev.hand = ev.hands.length === 2 ? 'B' : ev.hands[0]; ev.deg = ps[ps.length - 1].deg;
        }
        events.push(ev); bib += pt.dur;
      });
      if (sum !== ts) throw new Error('bar ' + (bi + 1) + ' of "' + def.title + '" has ' + sum + ' beats, needs ' + ts);
      beat += ts; bar++;
    });
  } catch (e) { err = e.message; }
  return { ok: !err, error: err, events: events, totalBeats: beat, ts: ts, nBars: bar };
}
var SONGS2 = [
  { id: 1, title: 'Count with Caty', sub: 'Tap along, no piano needed', ts: 4, tap: true, badge: 'TAP', cat: 'drummer', patterns: [0, 2, 4, 6],
    bars: ['R1 R1 R1 R1', 'R1 R1 R1 R1', 'R1 R1 R1h', 'R1h R1 R1', 'R1w', 'R1h R1 _', 'R1 _ R1 _', 'R1 R1 R1h'] },
  { id: 2, title: 'Kitty Steps', sub: 'Right hand asks, left hand answers', ts: 4, pos: 'C', badge: 'R+L', cat: 'metronome',
    bars: ['R1 R2 R3 R1', 'L1 L2 L3 L1', 'R3 R4 R5h', 'L3 L4 L5h', 'R5 R4 R3 R2', 'L5 L4 L3 L2', 'R3 R2 R1h', 'L3 L2 L1h'] },
  { id: 3, title: 'Hot Cross Buns', sub: 'Cat naps between the phrases', ts: 4, pos: 'C', badge: 'R+L', cat: 'bunbun',
    bars: ['R3 R2 R1 _', 'L3 L2 L1 _', 'R3 R2 R1 _', 'L3 L2 L1 _', 'R1 R1 R1 R1', 'L2 L2 L2 L2', 'R3 R2 R1 _', 'L3 L2 L1h'] },
  { id: 4, title: 'Mary Had a Little Lamb', sub: 'The whole song, two hands', ts: 4, pos: 'C', badge: 'R+L', cat: 'lulu',
    bars: ['R3 R2 R1 R2', 'R3 R3 R3h', 'R2 R2 R2h', 'R3 R5 R5h', 'L3 L2 L1 L2', 'L3 L3 L3 L3', 'L2 L2 L3 L2', 'R1w+L1w'] },
  { id: 5, title: 'Sleepy Cat', sub: 'Hold the long notes', ts: 4, pos: 'C', badge: 'R+L', cat: 'nelly',
    bars: ['R5w', 'L3w', 'R4h R3h', 'L2h L1h', 'R3h _h', 'L3h _h', 'R2h R1h', 'L1w'] },
  { id: 6, title: 'Ode to Joy', sub: 'The whole song, hands take turns', ts: 4, pos: 'C', badge: 'R+L', cat: 'jules',
    bars: ['R3 R3 R4 R5', 'R5 R4 R3 R2', 'R1 R1 R2 R3', 'R3 R2 R2h',
           'L3 L3 L4 L5', 'L5 L4 L3 L2', 'L1 L1 L2 L3', 'L2 L1 L1h',
           'R2 R2 R3 R1', 'R2 R4 R3 R1', 'R2 R4 R3 R2', 'R1 R2 L5h',
           'L3 L3 L4 L5', 'L5 L4 L3 L2', 'L1 L1 L2 L3', 'L2 L1 R1h+L1h'] },
  { id: 7, title: 'Jingle Bells', sub: 'The whole chorus, switch every 2 bars', ts: 4, pos: 'C', badge: 'R+L', cat: 'jax', festive: true,
    bars: ['R3 R3 R3h', 'R3 R3 R3h', 'L3 L5 L1 L2', 'L3w', 'R4 R4 R4 R4', 'R4 R3 R3 R3', 'L3 L2 L2 L3', 'L2h L5h',
           'R3 R3 R3h', 'R3 R3 R3h', 'L3 L5 L1 L2', 'L3w', 'R4 R4 R4 R4', 'R4 R3 R3 R3', 'L5 L5 L4 L2', 'R1w+L1w'] },
  { id: 8, title: 'Caty’s Waltz', sub: 'Count 1 2 3', ts: 3, pos: 'C', badge: 'R+L', cat: 'waltz',
    bars: ['R1 R2 R3', 'L3 L2 L1', 'R3 R4 R5', 'L5d', 'R5 R4 R3', 'L4 L3 L2', 'R3h R2', 'L1d',
           'R5 R5h', 'L3 L3h', 'R4 R2h', 'L3 L1h', 'R1 R3 R5', 'L5 L3 L1', 'R4 R3 R2', 'R1d+L1d'] },
  { id: 9, title: 'Lightly Row', sub: 'G position, long half notes', ts: 4, pos: 'G', badge: 'R+L', cat: 'ruby',
    bars: ['R5 R3 R3h', 'R4 R2 R2h', 'L1 L2 L3 L4', 'L5 L5 L5h', 'R5 R3 R3 R3', 'R4 R2 R2 R2', 'L1 L3 L5 L5', 'L3w',
           'R2 R2 R2 R2', 'R2 R3 R4h', 'L3 L3 L3 L3', 'L3 L4 L5h', 'R5 R3 R3h', 'R4 R2 R2h', 'L1 L3 L5 L5', 'R1w+L1w'] },
  { id: 10, title: 'When the Saints Go Marching In', sub: 'Count the long notes!', ts: 4, pos: 'C', badge: 'R+L', cat: 'moe',
    bars: ['_ R1 R3 R4', 'R5w+L5w', '_ L1 L3 L4', 'L5w+R5w', 'R1 R3 R4 R5', 'R3h R1h', 'L3h L2h', 'R1w+L1w',
           '_ L1 L3 L4', 'L5w+R5w', '_ R1 R3 R4', 'R5w+L5w', 'L1 L3 L4 L5', 'L3h L1h', 'R3h R2h', 'R1w+L1w'] },
  { id: 11, title: 'Position Hop', sub: 'Move your hands halfway!', ts: 4, pos: 'C', badge: 'R+L', cat: 'tiger',
    bars: ['R1 R3 L5 L3', 'R2 R4 L4 L2', 'R3 R5 L5h', 'R2 R1 L1h', { move: true, pos: 'G', hand: 'B' },
           'R1 R3 L5 L3', 'R2 R4 L4 L2', 'R3 R5 L5h', 'R2 R1 L1h', 'R1w+L1w'] },
  { id: 12, title: 'Caty’s Big Concert', sub: 'Three songs, one show!', ts: 4, pos: 'C', badge: 'R+L', cat: 'clementine', boss: true,
    bars: ['R3 R3 R4 R5', 'R5 R4 R3 R2', 'L1 L1 L2 L3', 'L3 L2 R2h+L2h',
           'R3 R3 R3h', 'L3 L3 L3h', 'R3 R5 R1 R2', 'R3w+L3w', { move: true, pos: 'G', hand: 'B' },
           'R5 R3 R3h', 'L4 L2 L2h', 'R1 R2 R3 R4', 'L5 L5 L5h', 'R1w+L1w'] }
];
/* ==== WORLD 3: Repertoire ("My Book") ==== */
/* bar tokens: see repertoire.js. Eighths are 0.5 beats, so beats can be fractional. */
var REP_DUR = { e: 0.5, q: 1, h: 2, d: 3, w: 4 };
var REP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var REP_IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
function repNote(txt, def) {
  var m = /^([RL])([A-G])([#b]?)(-?\d)(?:\.([1-5]))?$/.exec(txt);
  if (!m) throw new Error('bad note "' + txt + '"');
  var alt = m[3] === '#' ? 1 : (m[3] === 'b' ? -1 : 0), oct = +m[4], key = m[2] + m[3] + oct;
  var fin = m[5] ? +m[5] : (def.fingers && def.fingers[m[1]] ? def.fingers[m[1]][key] : undefined);
  if (!fin) throw new Error('no finger for ' + m[1] + key + ' in "' + def.title + '"');
  return { hand: m[1], letter: m[2], alt: alt, oct: oct, midi: (oct + 1) * 12 + REP_PC[m[2]] + alt, d: oct * 7 + REP_IDX[m[2]], finger: fin };
}
/* the note the microphone listens for when a chord has 3+ notes: highest right-hand note, else highest note */
function repKey(notes, hands) {
  var best = -1, i;
  for (i = 0; i < notes.length; i++) if (hands[i] === 'R' && notes[i] > best) best = notes[i];
  if (best < 0) for (i = 0; i < notes.length; i++) if (notes[i] > best) best = notes[i];
  return best;
}
function micCanHear(m) { return m >= 41 && m <= 84; } /* the detector only looks at 85-1100 Hz */
/* returns the same shape as parseSong - never throws */
function parseRep(def) {
  var ts = def.ts || 4, beat = 0, bar = 0, events = [], err = null;
  try {
    def.bars.forEach(function (b, bi) {
      var toks = b.trim().split(/\s+/), sum = 0, bib = 0, carry = {};
      toks.forEach(function (tk) {
        var m = /^(.+)\/([eqhdw])(!?)$/.exec(tk);
        if (!m) throw new Error('bad token "' + tk + '" in bar ' + (bi + 1) + ' of "' + def.title + '"');
        var dur = REP_DUR[m[2]], ev;
        if (m[1] === '_') ev = { type: 'rest', beat: beat + bib, bib: bib, bar: bar, dur: dur, pos: 'C' };
        else {
          var ps = m[1].split('+').map(function (t) { return repNote(t, def); });
          ps.sort(function (a, c) { return a.hand === c.hand ? a.midi - c.midi : (a.hand === 'L' ? -1 : 1); });
          ev = { type: 'note', notes: [], hands: [], fingers: [], dias: [], accs: [], names: [], beat: beat + bib, bib: bib, bar: bar, dur: dur, pos: 'C' };
          ps.forEach(function (p) {
            var ck = p.hand + p.letter + p.oct, cur = carry[ck] || 0, acc = '';
            if (p.alt !== cur) acc = p.alt === 1 ? '#' : (p.alt === -1 ? 'b' : 'n');
            carry[ck] = p.alt;
            ev.notes.push(p.midi); ev.hands.push(p.hand); ev.fingers.push(p.finger); ev.dias.push(p.d); ev.accs.push(acc);
            ev.names.push(p.letter + (p.alt === 1 ? '\u266f' : (p.alt === -1 ? '\u266d' : '')));
          });
          ev.hand = ev.hands.indexOf('L') >= 0 && ev.hands.indexOf('R') >= 0 ? 'B' : ev.hands[0];
          ev.deg = ev.fingers[ev.fingers.length - 1];
          if (m[3] === '!') ev.anyNote = true;
          else if (!ev.notes.some(micCanHear)) { ev.anyNote = true; ev.autoAny = true; } /* too low/high for the mic: any sound counts */
        }
        sum += dur; bib += dur; events.push(ev);
      });
      if (Math.abs(sum - ts) > 1e-9) throw new Error('bar ' + (bi + 1) + ' of "' + def.title + '" has ' + sum + ' beats, needs ' + ts);
      beat += ts; bar++;
    });
  } catch (e) { err = e.message; }
  return { ok: !err, error: err, events: events, totalBeats: beat, ts: ts, nBars: bar };
}
var LEVELS2 = [];
SONGS2.forEach(function (def) {
  var p = parseSong(def);
  if (!p.ok) { try { console.error('Broken song skipped: ' + p.error); } catch (e) {} return; }
  LEVELS2.push({ build: function () { return stepsFromSong(p); }, id: def.id, title: def.title, sub: def.sub, song: def, parsed: p, cat: def.cat, tap: !!def.tap, festive: !!def.festive, boss: !!def.boss, badge: def.badge });
});
/* check the World 1 melodies too (they are auto-repaired when played, but a broken one should shout) */
function validateMel() {
  var bad = [];
  Object.keys(MEL).forEach(function (k) {
    MEL[k].split('|').forEach(function (b, i) {
      var sum = b.trim().split(/\s+/).reduce(function (a, t) { return a + BEATS[t[1] || 'q']; }, 0);
      if (sum !== 4) bad.push(k + ' bar ' + (i + 1) + ' = ' + sum);
    });
  });
  return bad;
}
(function () { var bad = validateMel(); if (bad.length) { try { console.error('World 1 bars not 4 beats: ' + bad.join(', ')); } catch (e) {} } })();
var SPEEDS = [
  { id: 'sleepy', name: 'Sleepy', bpm: 50, cat: 'nelly' },
  { id: 'walking', name: 'Walking', bpm: 66, cat: 'ginger' },
  { id: 'running', name: 'Running', bpm: 84, cat: 'pepper' }
];
/* wait-mode steps for a World 2 song (rests dropped, "move" steps kept) */
function stepsFromSong(parsed) {
  var steps = [];
  parsed.events.forEach(function (e) {
    if (e.type === 'rest') return;
    if (e.type === 'move') { steps.push({ type: 'move', hand: e.hand, pos: e.pos, bar: e.bar, beat: 0 }); return; }
    var st = { type: 'note', notes: e.notes.slice(), hands: e.hands.slice(), fingers: e.fingers.slice(), hand: e.hand, dur: e.dur, pos: e.pos, bar: e.bar, beat: e.bib, deg: e.deg };
    if (e.dias) { st.dias = e.dias.slice(); st.accs = e.accs.slice(); st.names = e.names.slice(); }
    if (e.anyNote) { st.anyNote = true; if (e.autoAny) st.autoAny = true; }
    steps.push(st);
  });
  return steps;
}
