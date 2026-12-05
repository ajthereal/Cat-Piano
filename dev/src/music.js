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
function stars(w) { return w <= 2 ? 3 : (w <= 6 ? 2 : 1); }
