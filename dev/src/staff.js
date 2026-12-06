var SVGNS = 'ht' + 'tp://www.w3.org/2000/svg';
/* ==== STAFF (SVG grand staff) ==== */
var ST = { T: 62, B: 146, G: 7, VH: 262, CLEF: 118, BEAT: 64, BARW: 296, X0: 128, MOVEW: 130 };
var TREBLE_CLEF = 'M 15 68 C 9 74 13 82 21 80 C 29 78 27 68 26 58 L 31 6 C 32 -6 36 -14 40 -10 C 44 -5 38 6 30 14 C 20 24 8 32 10 44 C 12 56 30 56 34 46 C 37 38 28 32 22 38 C 17 43 22 50 28 48';
function yFor(d, hand) { return hand === 'L' ? ST.B + (26 - d) * ST.G : ST.T + (38 - d) * ST.G; }
function ledgers(d, hand) {
  var out = [], dd;
  if (hand === 'L') {
    for (dd = 16; dd >= d; dd -= 2) out.push(dd);
    for (dd = 28; dd <= d; dd += 2) out.push(dd);
  } else {
    for (dd = 28; dd >= d; dd -= 2) out.push(dd);
    for (dd = 40; dd <= d; dd += 2) out.push(dd);
  }
  return out;
}
function fixedLayer(vbW, ts, o) {
  ts = ts || 4; o = o || {};
  var s = '', i;
  for (i = 0; i < 5; i++) {
    s += '<line class="sl" x1="6" x2="' + (vbW - 6) + '" y1="' + (ST.T + i * 14) + '" y2="' + (ST.T + i * 14) + '"/>';
    s += '<line class="sl" x1="6" x2="' + (vbW - 6) + '" y1="' + (ST.B + i * 14) + '" y2="' + (ST.B + i * 14) + '"/>';
  }
  s += '<line class="sl bar" x1="8" x2="8" y1="' + ST.T + '" y2="' + (ST.B + 56) + '"/>';
  s += '<path class="brace" d="M2 ' + ST.T + ' Q-6 ' + (ST.T + 60) + ' 2 ' + ((ST.T + ST.B + 56) / 2) + ' Q-6 ' + (ST.B + 20) + ' 2 ' + (ST.B + 56) + '"/>';
  s += '<g transform="translate(16 ' + ST.T + ')"><path class="clef" d="' + TREBLE_CLEF + '"/></g>';
  s += '<g transform="translate(18 ' + ST.B + ')"><circle class="clefdot" cx="14" cy="14" r="5.5"/><path class="clef" d="M9 14 C 9 2 36 2 36 24 C 36 38 22 50 6 58"/><circle class="clefdot" cx="42" cy="7" r="2.6"/><circle class="clefdot" cx="42" cy="21" r="2.6"/></g>';
  s += '<text class="ts" x="92" y="' + (ST.T + 25) + '" text-anchor="middle">' + ts + '</text><text class="ts" x="92" y="' + (ST.T + 53) + '" text-anchor="middle">4</text>';
  s += '<text class="ts" x="92" y="' + (ST.B + 25) + '" text-anchor="middle">' + ts + '</text><text class="ts" x="92" y="' + (ST.B + 53) + '" text-anchor="middle">4</text>';
  return s;
}
/* ---- spelled notes, accidentals, any range, chords ----
   A "spec" describes one note head: {m: midi, hand: 'L'|'R', d: diatonic step of the SPELLED letter (C4 = 28), acc: ''|'#'|'b'|'n' (sign to draw), label: name for the head, finger}
   Events from World 1/2 have no spelling, so it is worked out from the midi number (sharps only, like before). */
function evSpecs(e) {
  return e.notes.map(function (m, j) {
    return { m: m, hand: e.hands[j], d: e.dias ? e.dias[j] : dia(m), acc: e.accs ? e.accs[j] : (NOTE_ACC[m % 12] ? '#' : ''), label: e.names ? e.names[j] : NOTE_LET[m % 12], finger: e.fingers ? e.fingers[j] : undefined };
  });
}
/* very high / low notes are written an octave (8va, 8vb) or two (15ma, 15mb) closer to the staff so there are never more than a few ledger lines */
function rangeShift(d, hand) {
  if (hand === 'L') return d >= 16 ? 0 : (d >= 9 ? 7 : 14);
  return d <= 40 ? 0 : (d <= 47 ? 7 : 14);
}
function dispDia(d, hand) { var sh = rangeShift(d, hand); return hand === 'L' ? d + sh : d - sh; }
function specY(sp) { return yFor(dispDia(sp.d, sp.hand), sp.hand); }
var ACC_GLYPH = { '#': '♯', 'b': '♭', 'n': '♮' };
/* "8va"-type signs: a run of neighbouring notes with the same sign only gets it once (on the first) */
function octKey(e) { var k = ''; evSpecs(e).forEach(function (sp) { var sh = rangeShift(sp.d, sp.hand); if (sh) k += sp.hand + sh; }); return k; }
function octSkip(prev, e) { return !!(prev && prev.type === 'note' && prev.notes && Math.abs(prev.beat + prev.dur - e.beat) < 1e-9 && prev.bar === e.bar && octKey(prev) && octKey(prev) === octKey(e)); }
/* all heads of ONE hand (a single note or a chord), drawn around x = 0 with absolute y */
function groupMarkup(specs, o) {
  o = o || {};
  var hand = specs[0].hand, dur = o.dur || 1, whole = dur >= 4, half = dur === 2 || dur === 3, eighth = dur < 1, mid = hand === 'L' ? 22 : 34, s = '', i, n;
  var sp = specs.map(function (q) { var c = {}; for (var k in q) c[k] = q[k]; c.sh = rangeShift(c.d, hand); c.dd = hand === 'L' ? c.d + c.sh : c.d - c.sh; c.y = yFor(c.dd, hand); return c; });
  sp.sort(function (a, b) { return a.dd - b.dd || a.m - b.m; });
  n = sp.length;
  var lo = sp[0].dd, hi = sp[n - 1].dd, up = Math.abs(lo - mid) > Math.abs(hi - mid) ? lo < mid : hi < mid;
  if (o.stemUp !== undefined) up = o.stemUp;
  // neighbouring steps (seconds) cannot sit on the same side of the stem
  if (up) { for (i = 1; i < n; i++) if (sp[i].dd - sp[i - 1].dd === 1 && !sp[i - 1].flip) sp[i].flip = true; }
  else { for (i = n - 2; i >= 0; i--) if (sp[i + 1].dd - sp[i].dd === 1 && !sp[i + 1].flip) sp[i].flip = true; }
  var fl = up ? 19 : -19, minX = -17, maxX = 17;
  sp.forEach(function (q) { q.dx = q.flip ? fl : 0; minX = Math.min(minX, -17 + q.dx); maxX = Math.max(maxX, 17 + q.dx); });
  var seen = {};
  sp.forEach(function (q) { ledgers(q.dd, hand).forEach(function (ld) { if (seen[ld]) return; seen[ld] = 1; var ly = yFor(ld, hand); s += '<line class="ledger" x1="' + minX + '" x2="' + maxX + '" y1="' + ly + '" y2="' + ly + '"/>'; }); });
  if (!whole) {
    var sx = up ? 9.4 : -9.4, y1 = up ? sp[0].y - 2 : sp[n - 1].y + 2, y2 = up ? sp[n - 1].y - 42 : sp[0].y + 42;
    if (o.stemEndY !== undefined) y2 = o.stemEndY;
    s += '<line class="stem" x1="' + sx + '" x2="' + sx + '" y1="' + y1 + '" y2="' + y2 + '"/>';
    if (eighth && !o.noFlag) s += up ? '<path class="flag" d="M' + sx + ' ' + y2 + ' c1 9 15 13 14 28"/>' : '<path class="flag" d="M' + sx + ' ' + y2 + ' c1 -9 15 -13 14 -28"/>';
  }
  var shifted = null; sp.forEach(function (q) { if (q.sh && (!shifted || q.sh > shifted.sh)) shifted = q; });
  if (shifted && !o.ghost && !o.skipOctl) {
    var lab = hand === 'L' ? (shifted.sh > 7 ? '15mb' : '8vb') : (shifted.sh > 7 ? '15ma' : '8va');
    s += hand === 'L' ? '<text class="octl" x="22" y="' + (shifted.y + 5) + '" text-anchor="start">' + lab + '</text>' : '<text class="octl" x="-10" y="22" text-anchor="start">' + lab + '</text>';
  }
  sp.forEach(function (q) {
    var inner = '';
    if (!o.ghost) inner += '<circle class="halo" r="20"/>';
    inner += '<ellipse class="head ' + (half || whole ? 'hollow' : 'solid') + '" rx="' + (whole ? 12.5 : 10.5) + '" ry="' + (whole ? 8.5 : 7.5) + '" transform="rotate(' + (whole ? 0 : -20) + ')"/>';
    if (dur === 3) inner += '<circle class="ndot" cx="19" cy="-1" r="3.2"/>';
    if (q.acc) inner += '<text class="acc" x="' + (q.dx < 0 ? -24 + q.dx : -24) + '" y="6">' + ACC_GLYPH[q.acc] + '</text>';
    if (!o.ghost) inner += '<text class="nm" y="4" text-anchor="middle">' + q.label + '</text>';
    if (n === 1) {
      var chipY, pawY;
      if (hand === 'L') { chipY = (!up && !whole) ? 56 : 24; pawY = chipY + 26; } else { chipY = (up && !whole) ? -56 : -24; pawY = chipY - 27; }
      if (!o.ghost && q.finger && !o.nochip) inner += '<g class="fnum" transform="translate(0 ' + chipY + ')"><circle r="10.5"/><text y="5" text-anchor="middle">' + q.finger + '</text></g>';
      if (!o.ghost && !o.nochip) inner += pawMarkup(pawY, hand);
    }
    s += '<g transform="translate(' + q.dx + ' ' + q.y + ')"><g class="bnc">' + inner + '</g></g>';
  });
  if (n > 1 && !o.ghost && !o.nochip) { // several heads of one hand: finger chips in a row above (right hand) or below (left hand) the chord
    var cy, py, top = sp[n - 1].y, bot = sp[0].y, ch = '';
    if (hand === 'L') { cy = (!up && !whole) ? bot + 56 : bot + 24; py = cy + 26; } else { cy = (up && !whole) ? top - 56 : top - 24; py = cy - 27; }
    sp.forEach(function (q, k) { if (q.finger) ch += '<g class="fnum" transform="translate(' + ((k - (n - 1) / 2) * 23) + ' 0)"><circle r="10.5"/><text y="5" text-anchor="middle">' + q.finger + '</text></g>'; });
    s += '<g transform="translate(0 ' + cy + ')"><g class="bnc">' + ch + pawMarkup(py - cy, hand) + '</g></g>';
  }
  return s;
}
function pawMarkup(y, hand) {
  return '<g class="paw" transform="translate(0 ' + y + ') ' + (hand === 'L' ? '' : 'rotate(180)') + '"><g class="pawin"><ellipse cy="3" rx="7.5" ry="6" /><circle cx="-8.5" cy="-4" r="3.2"/><circle cx="-3" cy="-9" r="3.2"/><circle cx="3" cy="-9" r="3.2"/><circle cx="8.5" cy="-4" r="3.2"/></g></g>';
}
/* beamed eighths: per-hand direction + stem tip for this event (o.beam = { L: {up, y}, R: {...} }) */
function bo(o, h) {
  if (!o.beam || !o.beam[h]) return o;
  var c = {}, k; for (k in o) c[k] = o[k];
  c.stemUp = o.beam[h].up; c.stemEndY = o.beam[h].y; c.noFlag = true; return c;
}
/* a whole event (one note, or a chord of 2-4 notes in one or both hands): left hand group first, then right hand group */
function chordMarkup(specs, o) {
  var g = { L: [], R: [] }, s = '';
  specs.forEach(function (q) { g[q.hand].push(q); });
  if (g.L.length && g.R.length) {
    var yR = Math.max.apply(null, g.R.map(specY)), yL = Math.min.apply(null, g.L.map(specY));
    if (yL - 12 > yR + 12) s += '<line class="tie" x1="0" x2="0" y1="' + (yR + 12) + '" y2="' + (yL - 12) + '"/>';
  }
  ['L', 'R'].forEach(function (h) { if (g[h].length) s += '<g class="np ' + h + '">' + groupMarkup(g[h], bo(o, h)) + '</g>'; });
  return s;
}
/* one note, drawn relative to (0,0) with absolute y (callers wrap it in <g class="np R|L">) */
function noteMarkup(midi, hand, o) {
  o = o || {};
  return groupMarkup([{ m: midi, hand: hand, d: o.d !== undefined ? o.d : dia(midi), acc: NOTE_ACC[midi % 12] ? '#' : '', label: NOTE_LET[midi % 12], finger: o.finger }], o);
}

function Staff(el) {
  this.el = el; this.steps = []; this.xs = []; this.cur = -1; this.names = false; this.vbW = 1000;
  var self = this;
  el.innerHTML = '<svg class="staffsvg" viewBox="0 0 1000 ' + ST.VH + '" preserveAspectRatio="xMinYMid meet"><defs><clipPath id="stclip"><rect x="' + ST.CLEF + '" y="-20" width="2000" height="' + (ST.VH + 40) + '"/></clipPath></defs><g class="fixed"></g><g clip-path="url(#stclip)"><g class="scroll"></g></g></svg>';
  this.svg = el.firstChild; this.fixed = this.svg.querySelector('.fixed'); this.scroll = this.svg.querySelector('.scroll');
  this.clip = this.svg.querySelector('#stclip rect');
}
Staff.prototype.resize = function () {
  var w = this.el.clientWidth, h = this.el.clientHeight;
  if (!w || !h) return;
  this.vbW = Math.max(560, Math.round(w / h * ST.VH));
  this.svg.setAttribute('viewBox', '0 0 ' + this.vbW + ' ' + ST.VH);
  this.clip.setAttribute('width', this.vbW);
  this.fixed.innerHTML = fixedLayer(this.vbW, this.ts);
  this.anchor = Math.min(ST.CLEF + this.vbW * 0.2, 260);
  this.scrollTo(this.cur, true);
};
Staff.prototype.load = function (steps) {
  this.steps = steps; this.cur = -1;
  var moves = function (upTo, incl) { var c = 0; steps.forEach(function (s) { if (s.type === 'move' && (incl ? s.bar <= upTo : s.bar < upTo)) c++; }); return c; };
  var html = '', xs = [], maxBar = 0, self = this;
  steps.forEach(function (st, i) {
    var x;
    if (st.type === 'move') x = ST.X0 + st.bar * ST.BARW + ST.MOVEW * moves(st.bar, false) + ST.MOVEW / 2;
    else x = ST.X0 + st.bar * ST.BARW + ST.MOVEW * moves(st.bar, true) + 34 + st.beat * ST.BEAT;
    xs.push(x); if (st.bar > maxBar) maxBar = st.bar;
  });
  var nBars = 0; steps.forEach(function (s) { if (s.type === 'note') nBars = Math.max(nBars, s.bar + 1); });
  for (var k = 1; k < nBars; k++) {
    var bx = ST.X0 + k * ST.BARW + ST.MOVEW * moves(k, false);
    html += '<line class="barline" x1="' + bx + '" x2="' + bx + '" y1="' + ST.T + '" y2="' + (ST.B + 56) + '"/>';
  }
  var endX = ST.X0 + nBars * ST.BARW + ST.MOVEW * moves(99, true);
  html += '<line class="barline" x1="' + (endX - 7) + '" x2="' + (endX - 7) + '" y1="' + ST.T + '" y2="' + (ST.B + 56) + '"/><line class="barline thick" x1="' + endX + '" x2="' + endX + '" y1="' + ST.T + '" y2="' + (ST.B + 56) + '"/>';
  steps.forEach(function (st, i) {
    var x = xs[i];
    if (st.type === 'move') {
      html += '<g class="mv" data-i="' + i + '" transform="translate(' + x + ' ' + (ST.T + 88) + ')"><line class="mvline" x1="0" x2="0" y1="-90" y2="96"/><g class="mvico"><rect x="-52" y="-30" width="104" height="60" rx="18" class="mvbg"/><g transform="translate(-34 -2) scale(.8)" class="mvpaw"><ellipse cy="5" rx="9" ry="7.5"/><circle cx="-10" cy="-4" r="4"/><circle cx="-3.5" cy="-10" r="4"/><circle cx="3.5" cy="-10" r="4"/><circle cx="10" cy="-4" r="4"/></g><text x="12" y="-2" class="mvt" text-anchor="middle">Move</text><text x="12" y="16" class="mvt" text-anchor="middle">hand!</text></g></g>';
      return;
    }
    var g = '<g class="nt" data-i="' + i + '" transform="translate(' + x + ' 0)">';
    g += chordMarkup(evSpecs(st), { dur: st.dur, skipOctl: octSkip(steps[i - 1], st) });
    g += '</g>';
    html += g;
  });
  this.scroll.innerHTML = html;
  this.xs = xs;
  this.nodes = [].slice.call(this.scroll.querySelectorAll('.nt'));
  this.byIdx = {}; this.nodes.forEach(function (n) { self.byIdx[n.getAttribute('data-i')] = n; });
  this.mvNodes = {}; [].forEach.call(this.scroll.querySelectorAll('.mv'), function (n) { self.mvNodes[n.getAttribute('data-i')] = n; });
  this.svg.classList.toggle('names', this.names);
  this.scrollTo(0, true);
};
Staff.prototype.scrollTo = function (i, instant) {
  if (!this.xs.length) return;
  var idx = Math.max(0, Math.min(this.xs.length - 1, i < 0 ? 0 : i));
  var tx = Math.min(0, (this.anchor || 200) - this.xs[idx]);
  this.scroll.style.transition = instant ? 'none' : 'transform .55s cubic-bezier(.3,1.2,.4,1)';
  this.scroll.style.transform = 'translateX(' + tx + 'px)';
};
Staff.prototype.setCur = function (i, instant) {
  var self = this;
  if (this.curNodes) this.curNodes.forEach(function (n) { n.classList.remove('cur'); });
  this.curNodes = [];
  this.cur = i;
  var n = this.byIdx[i] || this.mvNodes[i];
  if (n) { n.classList.add('cur'); this.curNodes.push(n); }
  this.scrollTo(i, instant);
};
Staff.prototype.markDone = function (i, kind) {
  var n = this.byIdx[i]; if (!n) return;
  n.classList.add('done'); n.classList.remove('cur');
  var b = n.querySelectorAll('.bnc'); // bounce each head
  [].forEach.call(b, function (e) { e.classList.remove('hit'); void e.getBoundingClientRect(); e.classList.add('hit'); });
  var st = this.steps[i], x = 0, y = Math.max(24, specY(evSpecs(st).pop()));
  var fx = document.createElementNS(SVGNS, 'g');
  fx.setAttribute('class', 'fx ' + (kind === 'fish' ? 'fxfish' : 'fxspark'));
  fx.setAttribute('transform', 'translate(' + (this.xs[i] + 16) + ' ' + (y - 14) + ')');
  fx.innerHTML = kind === 'fish' ? '<g class="fxin"><path d="M-9 0 Q-2 -7 6 0 Q-2 7 -9 0Z M6 0 l6 -5 v10z" fill="#ff9b3d"/><circle cx="-4" cy="-1" r="1.3" fill="#fff"/></g>'
    : '<g class="fxin"><path d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6Z" fill="#ffd23f" stroke="#fff" stroke-width="1.5"/></g>';
  this.scroll.appendChild(fx);
  setTimeout(function () { if (fx.parentNode) fx.parentNode.removeChild(fx); }, 1100);
};
Staff.prototype.clearDone = function () { this.nodes.forEach(function (n) { n.classList.remove('done', 'cur'); }); [].forEach.call(this.scroll.querySelectorAll('.fx,.ghost'), function (n) { n.remove(); }); };
Staff.prototype.ghost = function (i, midi) {
  var x = this.xs[i]; if (x === undefined) return;
  var hand = midi >= 60 ? 'R' : 'L';
  var g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'ghost'); g.setAttribute('transform', 'translate(' + (x + 2) + ' 0)');
  g.innerHTML = '<g class="np G">' + noteMarkup(midi, hand, { ghost: true, dur: 1 }) + '</g>';
  this.scroll.appendChild(g);
  setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 1500);
};
Staff.prototype.setNames = function (b) { this.names = b; this.svg.classList.toggle('names', b); };

/* standalone small card (Feed the Kitties / Choir): one note, both staves */
function miniStaffSVG(midi, hand, o) {
  o = o || {};
  var W = 300, d = dia(midi);
  var h = hand || (midi >= 60 ? 'R' : 'L');
  return '<svg class="staffsvg mini" viewBox="0 0 ' + W + ' ' + ST.VH + '">' + fixedLayer(W).replace(/<text class="ts"[^>]*>4<\/text>/g, '') +
    '<g class="' + (o.cls || 'nt cur') + '" transform="translate(' + (o.x || 200) + ' 0)"><g class="np ' + h + '">' + noteMarkup(midi, h, { dur: 1, finger: o.finger }) + '</g></g></svg>';
}
