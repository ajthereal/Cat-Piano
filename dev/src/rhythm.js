/* ==== RHYTHM ROAD: rhythm staff, timing engine, level picker, auto-tune ==== */
var RS = { U: 60, VH: 296, LANE: 238, HOLD: 262, MOVEW: 150 };
var PERFECT = 0.18, GOOD = 0.35, MAXWIN = 0.75;

function pawG(fill, stroke, sc, dash) {
  var a = 'fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.8"' + (dash ? ' stroke-dasharray="3 3"' : '');
  return '<g transform="scale(' + sc + ')"><ellipse cy="5" rx="9.5" ry="8" ' + a + '/><circle cx="-11.5" cy="-3.5" r="4.2" ' + a + '/><circle cx="-4" cy="-11" r="4.2" ' + a + '/><circle cx="4" cy="-11" r="4.2" ' + a + '/><circle cx="11.5" cy="-3.5" r="4.2" ' + a + '/></g>';
}
function napCatSVG(dur) {
  var w = dur >= 2 ? 1.18 : (dur < 1 ? 0.6 : 1);
  return '<g class="napcat" transform="scale(' + w + ')"><ellipse cx="0" cy="9" rx="24" ry="12" fill="#c9a37a"/><ellipse cx="-14" cy="3" rx="12" ry="10" fill="#c9a37a"/><path d="M-24 -3 l2 -10 l8 7z M-6 -3 l-1 -10 l-8 7z" fill="#c9a37a"/><path d="M-20 3 q3 3.2 6.4 0 M-12 3 q3 3.2 6.4 0" stroke="#5b3b3b" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="-14" cy="8" rx="2.6" ry="1.8" fill="#e58aa0"/><path d="M8 4 q10 -3 14 4" stroke="#b08a60" stroke-width="5" fill="none" stroke-linecap="round"/><text class="zz z1" x="8" y="-8">z</text><text class="zz z2" x="19" y="-18">Z</text></g>';
}
function fixedTap(vbW) {
  var s = '<line class="sl bar" x1="8" x2="8" y1="' + (ST.T + 24) + '" y2="' + (ST.B + 32) + '"/>';
  s += '<line class="sl thick" x1="22" x2="' + (vbW - 6) + '" y1="132" y2="132"/>';
  s += '<g transform="translate(30 90)"><rect x="-3" y="0" width="7" height="84" rx="3" fill="#4a3535"/><rect x="12" y="0" width="7" height="84" rx="3" fill="#4a3535"/></g>';
  s += '<text class="ts" x="84" y="116" text-anchor="middle">4</text><text class="ts" x="84" y="150" text-anchor="middle">4</text>';
  return s;
}

/* ---------- the staff used in "Play in time" ---------- */
function RStaff(el) {
  this.el = el; this.vbW = 1000; this.pg = 0; this.pages = []; this.evs = []; this.ts = 4; this.xs = [];
  el.innerHTML = '<svg class="staffsvg rstaff" viewBox="0 0 1000 ' + RS.VH + '" preserveAspectRatio="xMinYMid meet"><defs><clipPath id="rclip"><rect x="' + ST.CLEF + '" y="-20" width="2000" height="' + (RS.VH + 40) + '"/></clipPath></defs><g class="fixed"></g><g clip-path="url(#rclip)"><g class="scroll"></g></g></svg>';
  this.svg = el.firstChild; this.fixed = this.svg.querySelector('.fixed'); this.scroll = this.svg.querySelector('.scroll'); this.clip = this.svg.querySelector('#rclip rect');
}
RStaff.prototype.gapAt = function (beat) { var n = 0; this.moves.forEach(function (m) { if (m.beat <= beat) n++; }); return RS.MOVEW * n; };
RStaff.prototype.gapStrict = function (beat) { var n = 0; this.moves.forEach(function (m) { if (m.beat < beat) n++; }); return RS.MOVEW * n; };
RStaff.prototype.xAtBeat = function (b, passed) { return b * RS.U + RS.U / 2 + RS.MOVEW * passed; };
RStaff.prototype.resize = function () {
  var w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
  this.vbW = Math.max(560, Math.round(w / h * RS.VH));
  this.svg.setAttribute('viewBox', '0 0 ' + this.vbW + ' ' + RS.VH); this.clip.setAttribute('width', this.vbW);
  this.fixed.innerHTML = this.tap ? fixedTap(this.vbW) : fixedLayer(this.vbW, this.ts);
  this.makePages(); this.goPage(this.pg, true);
};
RStaff.prototype.makePages = function () {
  var ts = this.ts, U = RS.U, barW = ts * U, contentW = this.vbW - ST.CLEF - 30, per = Math.max(1, Math.floor(contentW / barW)), self = this;
  this.pages = []; var nBars = this.total / ts, segStart = 0, seg = 0, bounds = [];
  this.moves.forEach(function (m) { bounds.push(m.beat / ts); });
  bounds.push(nBars);
  bounds.forEach(function (end) {
    for (var k = segStart; k < end; k += per) self.pages.push({ b0: k * ts, b1: Math.min(end, k + per) * ts, x0: k * ts * U + self.gapAt(k * ts), seg: seg });
    segStart = end; seg++;
  });
  this.per = per;
};
RStaff.prototype.pageFor = function (t, passed) {
  var best = 0; for (var i = 0; i < this.pages.length; i++) { var p = this.pages[i]; if (p.seg <= passed && p.b0 <= t + 0.4) best = i; }
  return best;
};
RStaff.prototype.goPage = function (i, instant, ms) {
  var p = this.pages[i]; if (!p) return; this.pg = i;
  this.scroll.style.transition = instant ? 'none' : 'transform ' + (ms || 450) + 'ms cubic-bezier(.4,0,.2,1)';
  this.scroll.style.transform = 'translateX(' + (ST.CLEF + 14 - p.x0) + 'px)';
};
/* beam plan: groups of 2 (or 4 across beats 1-2 / 3-4 of 4/4) eighths per hand; returns {opts: {eventIdx: {L:{up,y},R:..}}, polys: [{hand, pts, idx}]} */
RStaff.prototype.beamPlan = function (all, ts, tap) {
  var self = this, U = RS.U, opts = {}, polys = [], used = {};
  if (tap) return { opts: opts, polys: polys };
  var isE = function (e) { return e && e.type === 'note' && !e.tap && e.dur === 0.5 && e.notes && e.notes.length; };
  var onBeat = function (e) { return Math.abs(e.bib - Math.round(e.bib)) < 1e-9; };
  var hasH = function (e, h) { return e.hands.indexOf(h) >= 0; };
  var nxt = function (i, k) { var a = all[i], b = all[i + k]; return isE(b) && b.bar === a.bar && Math.abs(b.beat - a.beat - k * 0.5) < 1e-9; };
  var plan = function (idx, h) {
    var mid = h === 'L' ? 22 : 34, lo = 99, hi = -99, ev = idx.map(function (i) {
      var e = all[i], ys = [], x = e.beat * U + U / 2 + self.gapAt(e.beat);
      evSpecs(e).forEach(function (sp) { if (sp.hand !== h) return; var dd = dispDia(sp.d, h); lo = Math.min(lo, dd); hi = Math.max(hi, dd); ys.push(yFor(dd, h)); });
      return { i: i, x: x, top: Math.min.apply(null, ys), bot: Math.max.apply(null, ys) };
    });
    var up = Math.abs(lo - mid) > Math.abs(hi - mid) ? lo < mid : hi < mid, L = 40, T = 7, sx = up ? 9.4 : -9.4;
    var first = ev[0], last = ev[ev.length - 1], span = last.x - first.x;
    var D = up ? last.top - first.top : last.bot - first.bot; D = Math.max(-14, Math.min(14, D * 0.5));
    var y0 = up ? 1e9 : -1e9;
    ev.forEach(function (q) { var f = (q.x - first.x) / span, v = (up ? q.top - L : q.bot + L) - D * f; y0 = up ? Math.min(y0, v) : Math.max(y0, v); });
    var yAt = function (q) { return y0 + D * (q.x - first.x) / span; };
    ev.forEach(function (q) { (opts[q.i] = opts[q.i] || {})[h] = { up: up, y: +(yAt(q) + (up ? T / 2 : -T / 2)).toFixed(1) }; });
    var xa = first.x + sx, xb = last.x + sx, ya = y0, yb = y0 + D, d = up ? T : -T;
    polys.push({ hand: h, idx: idx, pts: xa.toFixed(1) + ',' + (ya - (up ? 1.4 : -1.4)).toFixed(1) + ' ' + (xb).toFixed(1) + ',' + (yb - (up ? 1.4 : -1.4)).toFixed(1) + ' ' + xb.toFixed(1) + ',' + (yb + d).toFixed(1) + ' ' + xa.toFixed(1) + ',' + (ya + d).toFixed(1) });
  };
  for (var i = 0; i < all.length; i++) {
    var e = all[i]; if (!isE(e) || !onBeat(e) || used[i]) continue;
    var n = (ts === 4 && Math.abs(e.bib % 2) < 1e-9 && nxt(i, 1) && nxt(i, 2) && nxt(i, 3) && all[i + 1].bib % 1 && !onBeat(all[i + 1]) && onBeat(all[i + 2])) ? 4 : (nxt(i, 1) && !onBeat(all[i + 1]) ? 2 : 0);
    if (!n) continue;
    ['L', 'R'].forEach(function (h) {
      var idx = [], ok = true, k;
      for (k = 0; k < n; k++) { if (hasH(all[i + k], h)) idx.push(i + k); else ok = false; }
      if (!ok && n === 4) { // fall back to the two pairs
        [0, 2].forEach(function (s) { if (hasH(all[i + s], h) && hasH(all[i + s + 1], h)) plan([i + s, i + s + 1], h); });
      } else if (ok) plan(idx, h);
    });
    for (var k = 0; k < n; k++) used[i + k] = 1;
  }
  return { opts: opts, polys: polys };
};
RStaff.prototype.syncBeams = function () {
  var self = this; (this.beams || []).forEach(function (b) {
    var cl = b.idx.map(function (i) { var n = self.nodes[i]; return n && n.nt ? n.nt.classList : null; });
    var all = function (c) { return cl.every(function (x) { return x && x.contains(c); }); }, any = function (c) { return cl.some(function (x) { return x && x.contains(c); }); };
    b.el.classList.toggle('miss', all('miss'));
    b.el.classList.toggle('done', all('done') && !any('j-early') && !any('j-late'));
    b.el.classList.toggle('late', all('done') && (any('j-early') || any('j-late')));
  });
};
RStaff.prototype.load = function (all, ts, total, tap) {
  var self = this, U = RS.U, h = '';
  this.ts = ts; this.total = total; this.tap = !!tap; this.all = all; this.moves = all.filter(function (e) { return e.type === 'move'; }); this.nodes = {};
  var nBars = total / ts, k;
  for (k = 1; k < nBars; k++) {
    var b = k * ts, xa = b * U + this.gapStrict(b), xb = b * U + this.gapAt(b);
    h += '<line class="barline" x1="' + xb + '" x2="' + xb + '" y1="' + (tap ? ST.T + 24 : ST.T) + '" y2="' + (tap ? ST.B + 32 : ST.B + 56) + '"/>';
    if (xa !== xb) h += '<line class="barline thick" x1="' + xa + '" x2="' + xa + '" y1="' + ST.T + '" y2="' + (ST.B + 56) + '"/>';
  }
  var endX = total * U + this.gapAt(total);
  h += '<line class="barline" x1="' + (endX - 7) + '" x2="' + (endX - 7) + '" y1="' + (tap ? ST.T + 24 : ST.T) + '" y2="' + (tap ? ST.B + 32 : ST.B + 56) + '"/><line class="barline thick" x1="' + endX + '" x2="' + endX + '" y1="' + (tap ? ST.T + 24 : ST.T) + '" y2="' + (tap ? ST.B + 32 : ST.B + 56) + '"/>';
  // small beat numbers above the staff (1 2 3 4 ...)
  for (k = 0; k < total; k++) {
    var bx = k * U + U / 2 + this.gapAt(k);
    h += '<text class="bnum' + (k % ts === 0 ? ' one' : '') + '" x="' + bx + '" y="40" text-anchor="middle">' + (k % ts + 1) + '</text>';
  }
  var bp = this.beamPlan(all, ts, tap), beamH = '';
  all.forEach(function (e, i) {
    if (e.type === 'move') {
      var mx = e.beat * U + self.gapStrict(e.beat) + RS.MOVEW / 2;
      h += '<g class="mv" data-i="' + i + '" transform="translate(' + mx + ' ' + (ST.T + 88) + ')"><line class="mvline" x1="0" x2="0" y1="-90" y2="96"/><g class="mvico"><rect x="-52" y="-30" width="104" height="60" rx="18" class="mvbg"/><g transform="translate(-34 -2) scale(.8)" class="mvpaw"><ellipse cy="5" rx="9" ry="7.5"/><circle cx="-10" cy="-4" r="4"/><circle cx="-3.5" cy="-10" r="4"/><circle cx="3.5" cy="-10" r="4"/><circle cx="10" cy="-4" r="4"/></g><text x="12" y="-2" class="mvt" text-anchor="middle">Move</text><text x="12" y="16" class="mvt" text-anchor="middle">hands!</text></g></g>';
      return;
    }
    var x = e.beat * U + U / 2 + self.gapAt(e.beat); e.x = x;
    if (e.type === 'rest') {
      h += '<g class="rest" data-i="' + i + '" transform="translate(' + (x + (e.dur - 1) * U / 2 - 4) + ' ' + (tap ? 132 : 132) + ')">' + napCatSVG(e.dur) + '</g>';
      return;
    }
    var g = '<g class="nt rn" data-i="' + i + '" transform="translate(' + x + ' 0)">';
    if (tap) g += '<g transform="translate(0 42)"><g class="np R">' + noteMarkup(71, 'R', { dur: e.dur, nochip: true }) + '</g></g>';
    else {
      g += chordMarkup(evSpecs(e), { dur: e.dur, nochip: true, skipOctl: octSkip(all[i - 1], e), beam: bp.opts[i] });
    }
    g += '</g>';
    // lane under the notes: finger chips that turn into paw stamps
    g += '<g class="lane" data-i="' + i + '" transform="translate(' + x + ' ' + RS.LANE + ')">';
    if (tap) g += '<g class="chips"><circle class="tapdot" r="11"/></g>';
    else {
      var nn = e.notes.length, small = nn >= 3 || (nn === 2 && e.dur < 1), cr = nn >= 3 ? 9.5 : (small ? 10 : 12);
      g += '<g class="chips">';
      e.notes.forEach(function (m, j) {
        var dx = 0, dy = 0;
        if (nn === 2) dx = (e.dur < 1 ? 11 : 15) * (e.hands[j] === 'L' ? -1 : 1);
        else if (nn >= 3) { dx = (j % 2 ? 10 : -10); dy = j < 2 ? -11 : 11; if (nn === 3 && j === 2) dx = 0; }
        g += '<g class="fnum ' + e.hands[j] + '" transform="translate(' + dx + ' ' + dy + ')"><circle r="' + cr + '"/><text y="' + (small ? 4.5 : 5.5) + '" text-anchor="middle"' + (small ? ' style="font-size:13px"' : '') + '>' + e.fingers[j] + '</text></g>';
      });
      g += '</g>';
      if (e.anyNote) g += '<text class="anytxt" y="32">' + (e.dur < 1 ? 'any' : 'any key!') + '</text>';
    }
    g += '<g class="stampslot"></g></g>';
    if (e.dur >= 2) {
      var W = e.dur * U - 12, label = ''; for (var q = 1; q <= e.dur; q++) label += (q > 1 ? '-' : '') + q;
      g += '<g class="hbar" data-i="' + i + '" transform="translate(' + (x - U / 2 + 6) + ' ' + RS.HOLD + ')"><rect class="hbg" width="' + W + '" height="30" rx="15"/><rect class="hfill" width="0" height="30" rx="15" data-w="' + W + '"/><text class="htx" x="' + (W / 2) + '" y="22" text-anchor="middle">' + label + '</text></g>';
    }
    h += g;
  });
  bp.polys.forEach(function (p, k) { h += '<polygon class="nbeam ' + p.hand + '" data-b="' + k + '" points="' + p.pts + '"/>'; });
  h += '<g class="ph" id="rph"><rect x="-3.5" y="14" width="7" height="' + (RS.VH - 22) + '" rx="3.5"/><circle cy="14" r="9"/></g>';
  this.scroll.innerHTML = h;
  this.ph = this.scroll.querySelector('#rph');
  this.beams = bp.polys.map(function (p, k) { return { idx: p.idx, el: self.scroll.querySelector('.nbeam[data-b="' + k + '"]') }; });
  [].forEach.call(this.scroll.querySelectorAll('[data-i]'), function (n) { var i = n.getAttribute('data-i'), c = n.getAttribute('class').split(' ')[0]; (self.nodes[i] = self.nodes[i] || {})[c] = n; });
  this.svg.classList.toggle('names', Store.d.names);
  this.pg = 0; this.resize();
};
RStaff.prototype.setPlayhead = function (x) { if (this.ph) this.ph.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)'); };
RStaff.prototype.stamp = function (i, kind, ev) {
  var n = this.nodes[i]; if (!n) return;
  var lane = n.lane, slot = lane.querySelector('.stampslot'), chips = lane.querySelector('.chips'), s = '';
  if (kind === 'perfect') s = pawG('#ffc928', '#e3a100', 1.05);
  else if (kind === 'good') s = pawG('#ff8fb0', '#e0557f', 1);
  else if (kind === 'missed') s = pawG('#e4dfe6', '#b8b0bd', .95, true);
  else { var txt = kind === 'early' ? 'a bit early' : 'a bit late'; s = '<rect x="-36" y="-12" width="72" height="24" rx="12" class="tagbg"/><text class="tagtx" y="5" text-anchor="middle">' + txt + '</text>'; }
  slot.innerHTML = '<g class="stamp ' + kind + '"><g class="stampin">' + s + '</g></g>';
  if (chips) chips.style.display = 'none';
  var nt = n.nt; if (nt) { nt.classList.remove('cur'); nt.classList.add(kind === 'missed' ? 'miss' : 'done', 'j-' + kind); if (kind !== 'missed') [].forEach.call(nt.querySelectorAll('.bnc'), function (b) { b.classList.remove('hit'); void b.getBoundingClientRect(); b.classList.add('hit'); }); }
  var hb = n.hbar; if (hb) hb.classList.add(kind === 'missed' ? 'miss' : 'hit');
  this.syncBeams();
};
RStaff.prototype.markPlayed = function (i) { var n = this.nodes[i]; if (n && n.nt) { n.nt.classList.add('done'); [].forEach.call(n.nt.querySelectorAll('.bnc'), function (b) { b.classList.remove('hit'); void b.getBoundingClientRect(); b.classList.add('hit'); }); } if (n && n.hbar) n.hbar.classList.add('hit'); this.syncBeams(); };
RStaff.prototype.ghost = function (i, midi) {
  var e = this.all[i]; if (!e || e.x === undefined) return;
  var g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'ghost'); g.setAttribute('transform', 'translate(' + (e.x + 4) + ' 0)');
  g.innerHTML = '<g class="np G">' + noteMarkup(midi, midi >= 60 ? 'R' : 'L', { ghost: true, dur: 1 }) + '</g>';
  this.scroll.appendChild(g); setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 1500);
};
RStaff.prototype.setCur = function (i) {
  if (this.curI !== undefined && this.nodes[this.curI] && this.nodes[this.curI].nt) this.nodes[this.curI].nt.classList.remove('cur');
  this.curI = i;
  if (i !== undefined && i !== null && this.nodes[i] && this.nodes[i].nt) { var c = this.nodes[i].nt; if (!c.classList.contains('done') && !c.classList.contains('miss')) c.classList.add('cur'); }
};
RStaff.prototype.setHold = function (i, p) {
  var n = this.nodes[i]; if (!n || !n.hbar) return; var f = n.hbar.querySelector('.hfill'); f.setAttribute('width', (Math.max(0, Math.min(1, p)) * +f.getAttribute('data-w')).toFixed(1));
};
RStaff.prototype.bounceRest = function (i) { var n = this.nodes[i]; if (n && n.rest) { n.rest.classList.remove('nap'); void n.rest.getBoundingClientRect(); n.rest.classList.add('nap'); } };
RStaff.prototype.setNames = function (b) { this.svg.classList.toggle('names', b); };

/* ---------- the engine ---------- */
var Rhythm = {
  state: 'idle', lv: null, ts: 4, bpm: 50, beatMs: 1200, startMs: 0, pausedBeat: 0, cEnd: 0, mvPassed: 0, lastBeat: -999, lastCount: -1, raf: 0, timers: [],
  all: [], evs: [], moves: [], counts: { perfect: 0, good: 0, early: 0, late: 0, missed: 0 }, ticks: [], acc: [], lastOnsetMs: 0, demo: false, curI: null, finished: false, wrong: 0,
  speedOf: function (id) { var sid = (Store.d.speed || {})[id] || 'sleepy'; /* id is lvKey(lv): 5 / 'r5' */ return SPEEDS.filter(function (s) { return s.id === sid; })[0] || SPEEDS[0]; },
  setSpeed: function (id, sid) { Store.d.speed = Store.d.speed || {}; Store.d.speed[id] = sid; Store.save(); },
  isOn: function () { return Play.active && Play.mode === 'time'; },
  clock: function () {
    if (this.state === 'count' || this.state === 'play') return (performance.now() - this.startMs) / this.beatMs;
    return this.pausedBeat;
  },
  mkStaff: function () { if (!this.rs) { this.rs = new RStaff($('#pRStaff')); var self = this; if (window.ResizeObserver) new ResizeObserver(function () { if (App.screen === 'play' && Play.mode === 'time') self.rs.resize(); }).observe($('#pStaff')); } return this.rs; },
  stopAll: function () {
    cancelAnimationFrame(this.raf); this.timers.forEach(clearTimeout); this.timers = []; this.state = 'idle';
    Mic.setTargets(null); Play.closeMove(true);
    var c = $('#pCount'); if (c) c.classList.remove('show');
  },
  /* ---- start a run ---- */
  begin: function (lv, o) {
    o = o || {}; this.stopAll();
    var self = this, sp = this.speedOf(lvKey(lv));
    this.lv = lv; this.ts = lv.song.ts; this.tap = lv.tap; this.sp = sp; this.bpm = sp.bpm; this.beatMs = 60000 / sp.bpm; this.demo = !!o.demo;
    this.all = lv.parsed.events.map(function (e) { var c = {}; for (var k in e) c[k] = e[k]; return c; });
    this.evs = []; this.all.forEach(function (e, i) { e.i = i; if (e.type === 'note') { e.res = null; self.evs.push(e); } });
    this.setupEvents();
    this.moves = this.all.filter(function (e) { return e.type === 'move'; });
    this.total = lv.parsed.totalBeats; this.counts = { perfect: 0, good: 0, early: 0, late: 0, missed: 0 }; this.wrong = 0; this.finished = false;
    this.mvPassed = 0; this.cEnd = 0; this.lastBeat = -999; this.lastCount = -1; this.curI = null; this.acc = []; this.lastOnsetMs = 0; this.missPtr = 0; this.napSeen = {};
    this.pausedBeat = -this.ts;
    var rs = this.mkStaff(); rs.load(this.all, this.ts, this.total, this.tap); rs.setPlayhead(rs.xAtBeat(0, 0));
    this.drawBeatRow(); this.pos = lv.song.pos; this.setPos();
    $('#pCount').classList.remove('show');
    var spc = $('#spdChip'); if (spc) spc.innerHTML = catEl(sp.cat, { view: 'head' }) + '<span>' + sp.name + ' · ' + sp.bpm + '</span>';
    if (this.demo) Play.say('Listen to me count and play!');
    else if (lv.hint) Play.say(lv.hint);
    else Play.say(this.tap ? 'Tap the drum on every beat!' : 'Get ready to count!');
    this.state = 'ready';
    this.timers.push(setTimeout(function () { self.countIn(0); }, this.demo ? 700 : 1300));
    this.loop();
  },
  /* how each note is judged: 'pair' = two notes together (chroma check), 'any' = any onset counts, 'single' = one key note (3-4 note chords use their top right-hand note); win = how far (in beats) from the written beat a press still counts, smaller for quick eighths so one press can never count for two notes */
  setupEvents: function () {
    var evs = this.evs;
    evs.forEach(function (e, k) {
      e.mode = e.tap ? 'tap' : (e.anyNote ? 'any' : (e.notes.length === 2 ? 'pair' : 'single'));
      e.key = e.mode === 'single' ? (e.notes.length === 1 ? e.notes[0] : repKey(e.notes, e.hands)) : null;
      var gap = 99; if (k > 0) gap = Math.min(gap, e.beat - evs[k - 1].beat); if (k < evs.length - 1) gap = Math.min(gap, evs[k + 1].beat - e.beat);
      e.win = gap >= 1 ? MAXWIN : Math.max(0.2, Math.min(MAXWIN, gap * 0.5));
    });
  },
  /* when a note counts as missed: the window after the beat, plus (for quick eighths only) the time the ear needs to hear it, so a note played on time is never stamped "missed" before the microphone reports it */
  missAt: function (e) { return e.beat + e.win + (e.win < MAXWIN ? ((Store.d.lat === undefined ? 90 : Store.d.lat) + 140) / this.beatMs : 0); },
  restart: function () { if (!this.lv) return; this.begin(this.lv, { demo: false }); },
  setPos: function () {
    var h = this.pos ? ['L', 'R'] : []; Play.kb.setPos(this.pos ? posList(this.pos, h) : []);
    $('#pKb').classList.toggle('hide', !!this.tap);
  },
  drawBeatRow: function () {
    var h = '<div class="metro" id="pMetro">' + catEl(this.lv.song.tap ? 'drummer' : 'metronome', { view: 'head' }) + '<i class="pend"></i></div><div class="beats" id="pBeats">';
    for (var i = 1; i <= this.ts; i++) h += '<div class="bn' + (i === 1 ? ' one' : '') + '" data-n="' + i + '">' + i + '</div>';
    $('#pBeat').innerHTML = h + '</div><button class="clkchip" id="clkChip" aria-label="Metronome click"></button><button class="spdchip" id="spdChip" aria-label="Change speed"></button>';
    var self = this; this.drawClk(); $('#clkChip').addEventListener('click', function () { Store.d.click = !Store.d.click; Store.save(); self.drawClk(); Play.say(Store.d.click ? 'Click is on' : 'Click is off'); }); $('#spdChip').addEventListener('click', function () {
      var i = SPEEDS.indexOf(self.sp); var nx = SPEEDS[(i + 1) % SPEEDS.length]; self.setSpeed(lvKey(self.lv), nx.id); self.begin(self.lv, {});
      Play.say(nx.name + ' speed: ' + nx.bpm + ' beats a minute');
    });
  },
  drawClk: function () {
    var b = $('#clkChip'); if (!b) return; var on = !!Store.d.click;
    b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'Metronome click is on. Tap to turn off' : 'Metronome click is off. Tap to turn on');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8 21 L10.5 4 H13.5 L16 21 Z" fill="currentColor" opacity=".85"/><line x1="12" y1="17" x2="17" y2="7" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="16.4" cy="8.4" r="1.8" fill="#fff"/></svg><span>' + (on ? 'Click on' : 'Click off') + '</span>';
  },
  countIn: function (cEnd) {
    this.cEnd = cEnd; this.startMs = performance.now() + this.ts * this.beatMs - cEnd * this.beatMs;
    this.state = 'count'; this.lastCount = -1; this.lastBeat = -999;
    if (cEnd === 0) { this.missPtr = 0; }
    Play.say(this.demo ? 'Listen…' : 'Count with me!');
  },
  loop: function () {
    var self = this; cancelAnimationFrame(this.raf);
    var step = function () { if (!self.isOn()) return; try { self.frame(); } catch (e) { self.fail(e); return; } self.raf = requestAnimationFrame(step); };
    this.raf = requestAnimationFrame(step);
  },
  fail: function (e) { try { console.error('rhythm: ' + (e && e.message)); } catch (x) {} this.state = 'idle'; Play.say('Oops, something went wrong. Tap Restart to try again.'); App.toast('The rhythm game hit a problem. Tap Restart to try again.'); },
  eventAt: function (t) { var f = null; this.all.forEach(function (e) { if (e.type !== 'move' && e.beat <= t && t < e.beat + e.dur) f = e; }); return f; },
  frame: function () {
    var t = this.clock(), rs = this.rs, ts = this.ts, self = this;
    // ---- count-in ----
    if (this.state === 'count') {
      var rel = t - this.cEnd;
      if (rel >= 0) { this.state = 'play'; $('#pCount').classList.remove('show'); }
      else {
        var n = Math.floor(rel + ts + 1e-9);
        if (n !== this.lastCount) { this.lastCount = n; this.showCount(n + 1); }
      }
    }
    if (this.state !== 'count' && this.state !== 'play') return;
    var tp = this.state === 'count' ? this.cEnd : t;
    // ---- beat tick ----
    var bi = Math.floor(t + 1e-9);
    if (bi !== this.lastBeat) { this.lastBeat = bi; this.onBeat(bi); }
    // ---- playhead + pages ----
    rs.setPlayhead(rs.xAtBeat(Math.max(t, this.state === 'count' ? this.cEnd : -0.5), this.mvPassed));
    var pi = rs.pageFor(tp, this.mvPassed); if (pi !== rs.pg) rs.goPage(pi, false, Math.max(280, Math.min(520, this.beatMs * 0.4)));
    if (this.state !== 'play') return;
    // ---- demo: play the song for her ----
    if (this.demo) {
      this.evs.forEach(function (e) { if (!e.played && t >= e.beat) { e.played = true; self.demoNote(e); } });
      if (t >= this.total + 0.4) this.endDemo();
      this.updateCur(t); this.updateHolds(t);
      var mvd = this.moves[this.mvPassed]; if (mvd && t >= mvd.beat) { this.mvPassed++; this.pos = mvd.pos; this.setPos(); }
      return;
    }
    // ---- misses ----
    this.evs.forEach(function (e) { if (!e.res && t > self.missAt(e)) self.setResult(e, 'missed', 0); });
    // ---- together notes: tell the listener which two notes to look for ----
    var up = null; this.evs.forEach(function (e) { if (!up && !e.res && t <= self.missAt(e) && e.mode === 'pair' && t >= e.beat - 1.1) up = e; });
    var nx1 = null; this.evs.forEach(function (e) { if (!nx1 && !e.res && t <= self.missAt(e) && t >= e.beat - 1.1) nx1 = e; });
    Mic.setTargets(up ? up.notes : (nx1 && nx1.key !== null && nx1.mode === 'single' ? [nx1.key] : (nx1 && nx1.mode === 'tap' ? nx1.notes : null)));
    this.updateCur(t); this.updateHolds(t);
    // ---- move break ----
    var mv = this.moves[this.mvPassed];
    if (mv && t >= mv.beat) { this.state = 'move'; this.pausedBeat = mv.beat; rs.setPlayhead(rs.xAtBeat(mv.beat, this.mvPassed)); Mic.setTargets(null); this.showMove(mv); return; }
    // ---- finished ----
    if (t >= this.total + 0.5) this.finish();
  },
  updateCur: function (t) {
    var nx = null; this.evs.forEach(function (e) { if (!nx && !e.res && (e.beat > t - e.win) && !e.played) nx = e; });
    if (this.demo) { var ps = null; this.evs.forEach(function (e) { if (e.played && t < e.beat + Math.min(e.dur, 1)) ps = e; }); nx = ps; }
    var i = nx ? nx.i : null;
    if (i !== this.curI) { this.curI = i; this.rs.setCur(i); if (nx && !this.tap) Play.kb.setTarget(nx.notes); else Play.kb.setTarget([]); }
  },
  updateHolds: function (t) {
    var rs = this.rs; this.evs.forEach(function (e) { if (e.dur >= 2 && (e.res || (Rhythm.demo && e.played))) { var p = (t - e.beat) / e.dur; if (p <= 1.02 && !e.holdDone) { rs.setHold(e.i, p); if (p >= 1) e.holdDone = true; } } });
  },
  onBeat: function (bi) {
    var ts = this.ts, num = ((bi % ts) + ts) % ts + 1;
    var bn = $$('#pBeats .bn'); bn.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-n') === num); });
    var bb = $('#pBeats .bn.on'); if (bb) { bb.classList.remove('pop'); void bb.offsetWidth; bb.classList.add('pop'); }
    var m = $('#pMetro'); if (m) { m.classList.remove('bob', 'bob1'); void m.offsetWidth; m.classList.add(num === 1 ? 'bob1' : 'bob'); }
    if (Store.d.click || this.demo || this.state === 'count') { this.ticks.push(performance.now()); if (this.ticks.length > 8) this.ticks.shift(); Snd.tick(num === 1); }
    if (this.demo && bi >= 0) Mic.ignore(this.beatMs * 1.5);
    if (bi < 0) return;
    if (bi === 0 && !this.demo) Play.say(this.tap ? 'Go! Tap on each number!' : 'Go! Keep counting!', 1400);
    var e = this.eventAt(bi + 0.01); if (!e || this.demo) return;
    var sp = this.lv.song.patterns;
    if (e.type === 'rest') { Play.say('Cat nap! Count ' + (Math.floor(e.bib + (bi - e.beat) + 1e-9) + 1)); this.rs.bounceRest(e.i); var w = catWrap($('#pCatBox')); mood(w, 'sleepy', this.beatMs * 0.9); }
    else if (e.dur >= 2 && bi >= e.beat + 1 - 1e-9) { var cnt = Math.floor(bi - e.beat + 1e-9) + 1; Play.say(e.res && e.res.k !== 'missed' ? 'Hold it… ' + cnt + '!' : 'Keep counting… ' + cnt); }
    else if (sp && e.bib === 0 && sp.indexOf(e.bar) >= 0 && bi === e.beat) Play.say('Pattern ' + (sp.indexOf(e.bar) + 1) + '!', 1500);
  },
  showCount: function (n) {
    var c = $('#pCount'); c.classList.add('show'); var nn = $('#pCNum'); nn.textContent = n; nn.classList.remove('hit'); void nn.offsetWidth; nn.classList.add('hit');
    var cp = $('#pCPaw'); cp.classList.remove('tap'); void cp.offsetWidth; cp.classList.add('tap');
    var w = catWrap($('#pCatBox')); mood(w, 'jump', 500);
  },
  /* ---- demo ("Listen first") ---- */
  demoNote: function (e) {
    var d = Math.max(0.35, e.dur * this.beatMs / 1000 * 0.92);
    if (e.tap) Snd.drum(); else e.notes.forEach(function (m) { Snd.piano(m, d, 0.7); });
    mood(catWrap($('#pCatBox')), 'jump', 500);
    this.rs.markPlayed(e.i);
  },
  endDemo: function () {
    this.state = 'idle'; this.pausedBeat = this.total; Mic.ignore(500); Play.say('Now you try! Tap Restart.');
    Play.syncButtons();
  },
  /* ---- the move-your-hand break ---- */
  showMove: function (mv) {
    var self = this; this.pos = this.pos || 'C'; Play.say('Move your hands!');
    Play.showMove({ hand: 'B', pos: mv.pos }, function () { self.resume(mv); });
  },
  resume: function (mv) {
    Play.closeMove(); this.mvPassed++; this.pos = mv.pos; this.setPos(); this.rs.goPage(this.rs.pageFor(mv.beat, this.mvPassed), true);
    this.countIn(mv.beat);
  },
  /* ---- input ---- */
  notes: function (midis, src, tms, clarity) {
    if (this.demo || this.finished) return;
    var now = tms || performance.now();
    if (this.state === 'move') {
      var mv = this.moves[this.mvPassed], thumbs = [POS[mv.pos].R[0], POS[mv.pos].L[4]];
      if (midis.some(function (m) { return thumbs.some(function (t) { return matchNote(m, t); }); })) this.resume(mv);
      return;
    }
    if (this.state !== 'play' && this.state !== 'count') return;
    if (src === 'mic' && (clarity === undefined || clarity < 0.95)) { for (var k = 0; k < this.ticks.length; k++) if (Math.abs(now - this.ticks[k]) < 60) return; }
    var lat = src === 'mic' ? (Store.d.lat === undefined ? 90 : Store.d.lat) : 0;
    var ob = (now - lat - this.startMs) / this.beatMs;
    if (this.state === 'count' && ob < this.cEnd - MAXWIN) return;
    var self = this, cands = [];
    // together notes (two-note steps): collect presses; the microphone path uses dyad() instead
    if (src !== 'mic') {
      midis.forEach(function (m) { self.acc.push({ m: m, t: now, ob: ob, used: false }); });
      this.acc = this.acc.filter(function (a) { return now - a.t < 1800; });
      var tg = this.evs.filter(function (e) { return !e.res && e.mode === 'pair' && Math.abs(ob - e.beat) <= e.win; });
      for (var j = 0; j < tg.length; j++) {
        var e2 = tg[j], hits = e2.notes.map(function (n) { return self.acc.filter(function (a) { return !a.used && Math.abs(a.ob - e2.beat) <= MAXWIN && matchNote(a.m, n); })[0]; });
        if (hits.every(Boolean)) { var obs = Math.min(hits[0].ob, hits[1].ob); this.acc = []; this.setResult(e2, this.kind(obs - e2.beat), obs - e2.beat, true); return; }
      }
    }
    this.evs.forEach(function (e) {
      if (e.res || e.mode === 'pair' || Math.abs(ob - e.beat) > e.win) return;
      if (e.mode === 'any') { if (now - self.lastOnsetMs > 150) cands.push(e); return; } /* any note counts (but one sound = one note) */
      if (e.tap || midis.some(function (m) { return matchNote(m, e.key); })) cands.push(e);
    });
    var best = null;
    cands.forEach(function (c) { var d = Math.abs(ob - c.beat); if (!best || d < best.d - 0.06) best = { c: c, d: d }; });
    if (best) { this.acc.forEach(function (a) { if (a.t === now) a.used = true; }); this.setResult(best.c, this.kind(ob - best.c.beat), ob - best.c.beat, true); return; }
    // wrong note: show it kindly, never stop the music
    var near = null; this.evs.forEach(function (e) { if (!e.res && Math.abs(ob - e.beat) <= e.win && (!near || Math.abs(ob - e.beat) < Math.abs(ob - near.beat))) near = e; });
    if (near && near.mode === 'single') {
      this.wrong++; this.rs.ghost(near.i, midis[0]); mood(catWrap($('#pCatBox')), 'tilt', 1200);
      Play.say(pick(['Almost! Look at the glowing key.', 'Oops, that was a different note. Keep going!', 'Hmm, try the glowing key!']), 1500);
    }
  },
  dyad: function (ev) {
    if (this.state !== 'play' || this.demo || !ev.found.every(Boolean)) return;
    var now = ev.t - ev.age, ob = (now - (Store.d.lat === undefined ? 90 : Store.d.lat) - this.startMs) / this.beatMs;
    if (now <= this.lastOnsetMs + 60) return;
    var best = null; this.evs.forEach(function (e) { if (!e.res && e.mode === 'pair' && Math.abs(ob - e.beat) <= e.win && (!best || Math.abs(ob - e.beat) < Math.abs(ob - best.beat))) best = e; });
    if (best) { this.lastOnsetMs = now; this.setResult(best, this.kind(ob - best.beat), ob - best.beat, true); }
  },
  /* a bare sound onset (the mic heard a hit but no clear pitch): counts for "any note" events only */
  attack: function (ev) {
    if (this.demo || this.finished || this.state !== 'play') return;
    var now = ev.t, ob = (now - (Store.d.lat === undefined ? 90 : Store.d.lat) - this.startMs) / this.beatMs, best = null;
    if (now - this.lastOnsetMs <= 150) return;
    this.evs.forEach(function (e) { if (!e.res && e.mode === 'any' && Math.abs(ob - e.beat) <= e.win && (!best || Math.abs(ob - e.beat) < Math.abs(ob - best.beat))) best = e; });
    if (best) this.setResult(best, this.kind(ob - best.beat), ob - best.beat, true);
  },
  kind: function (d) { var a = Math.abs(d); return a <= PERFECT ? 'perfect' : (a <= GOOD ? 'good' : (d < 0 ? 'early' : 'late')); },
  setResult: function (e, kind, d, played) {
    if (e.res) return;
    e.res = { k: kind, d: d }; this.counts[kind]++; this.rs.stamp(e.i, kind, e);
    if (played) { this.lastOnsetMs = performance.now(); var w = catWrap($('#pCatBox')); if (kind === 'perfect' || kind === 'good') { mood(w, 'jump', 700); mood(w, 'happy', 900); } }
    if (kind !== 'missed' && e.dur >= 2) this.rs.setHold(e.i, Math.max(0, (this.clock() - e.beat) / e.dur));
    var say = { perfect: ['Purr-fect timing!', 'Right on the beat!', 'Spot on!'], good: ['Nice timing!', 'Good!', 'Nice one!'], early: ['A bit early. Wait for the number!', 'Ooh, a little early!'], late: ['A bit late. Watch the playhead!', 'Ooh, a little late!'], missed: ['That is okay, keep counting!', 'No worries, keep going!'] }[kind];
    if (kind === 'missed') { if (!this.saidMiss || performance.now() - this.saidMiss > 2500) { Play.say(pick(say), 1300); this.saidMiss = performance.now(); } }
    else Play.say(pick(say), 900);
    if (e.i === this.curI) this.curI = null;
  },
  /* ---- results ---- */
  stats: function () {
    var c = this.counts, total = this.evs.length, good = c.perfect + c.good, pct = total ? Math.round(good / total * 100) : 0;
    return { pct: pct, stars: pct >= 85 ? 3 : (pct >= 60 ? 2 : 1), total: total };
  },
  finish: function () {
    if (this.finished) return; this.pausedBeat = Math.max(this.clock(), this.total); this.finished = true; this.state = 'done'; Mic.setTargets(null);
    cancelAnimationFrame(this.raf);
    var s = this.stats(), lv = this.lv, self = this, c = this.counts;
    var w3 = lv.world === 3, sk = w3 ? 'stars3' : 'stars2', first = !w3 && Store.d.cats.indexOf(lv.cat) < 0, unl = null, wd = w3 ? 3 : 2;
    Store.d[sk] = Store.d[sk] || {};
    if (s.stars > (Store.d[sk][lv.id] || 0)) Store.d[sk][lv.id] = s.stars;
    if (first) { Store.d.cats.push(lv.cat); unl = CAT_BY[lv.cat]; }
    Store.save();
    var ic = function (col, txt) { return '<span class="rsi" style="color:' + col + '">' + ICON.paw + '</span>'; };
    var cell = function (cls, icon, n, name) { return '<div class="rs ' + cls + '">' + icon + '<b>' + n + '</b><span>' + name + '</span></div>'; };
    var extra = '<div class="pctbig">' + s.pct + '% on time</div><div class="rstats">' +
      cell('perfect', ic('#ffc928'), c.perfect, 'Perfect') + cell('good', ic('#ff8fb0'), c.good, 'Good') +
      cell('early', '<span class="rsi tagi">early</span>', c.early, 'A bit early') + cell('late', '<span class="rsi tagi">late</span>', c.late, 'A bit late') +
      cell('missed', '<span class="rsi" style="color:#c9c2cc">' + ICON.paw + '</span>', c.missed, 'Missed') + '</div>';
    var btns = [{ label: 'Play again', cls: 'pink', fn: function () { Play.open(lv.id, { world: wd, mode: 'time' }); } }];
    var sp = this.sp, si = SPEEDS.indexOf(sp);
    if (s.pct < 60 && si > 0) btns.push({ label: 'Try Sleepy speed!', cls: 'sky', fn: function () { self.setSpeed(lvKey(lv), 'sleepy'); Play.open(lv.id, { world: wd, mode: 'time' }); } });
    else if (s.pct < 60) btns.push({ label: 'Learn the notes', cls: 'sky', fn: function () { Play.open(lv.id, { world: wd, mode: 'learn' }); } });
    if (s.stars === 3 && si < SPEEDS.length - 1) { var nx = SPEEDS[si + 1]; btns.push({ label: 'Try ' + nx.name + ' speed!', cls: 'lav', fn: function () { self.setSpeed(lvKey(lv), nx.id); Play.open(lv.id, { world: wd, mode: 'time' }); } }); }
    var next = (w3 ? LEVELS3 : LEVELS2)[lv.id]; if (next) btns.push({ label: 'Next song', cls: 'mint', fn: function () { MapScr.pick(next); } });
    btns.push({ label: 'Map', cls: 'butter', fn: function () { MapScr.open(); } });
    var line = s.stars === 3 ? 'Three stars! You counted like a star!' : (s.stars === 2 ? 'Two stars! Nice counting!' : 'Good try! Counting gets easier every time.');
    Celeb.show({ title: lv.boss ? 'What a concert, Jasmine!' : pick(['Great counting, Jasmine!', 'Meow-velous timing!', 'Purr-fect playing!']), stars: s.stars, cat: unl, festive: lv.festive, stage: lv.boss, buttons: btns, line: line, extra: extra });
    var w = catWrap($('#pCatBox')); mood(w, 'dance', 0); mood(w, 'happy', 0);
  }
};

/* ---------- "Play in time" level picker ---------- */
var LevelPick = {
  open: function (lv) {
    var ov = $('#ovPick'), sp = Rhythm.speedOf(lvKey(lv)), st = (Store.d[lv.world === 3 ? 'stars3' : 'stars2'] || {})[lv.id] || 0, wd = lv.world === 3 ? 3 : 2;
    var spd = SPEEDS.map(function (s) {
      return '<button class="spdbtn' + (s.id === sp.id ? ' sel' : '') + '" data-sp="' + s.id + '"><div class="spdcat">' + catEl(s.cat, { view: 'head', cls: s.id === 'sleepy' ? 'sleepy' : '' }) + '</div><b>' + s.name + '</b><small>' + s.bpm + ' beats</small></button>';
    }).join('');
    ov.innerHTML = '<div class="ovcard pickcard"><div class="pkhead"><div class="pkcat">' + catEl(lv.cat, { anim: true }) + '</div><div><h2>' + lv.id + '. ' + lv.title + '</h2><p class="pksub">' + lv.sub + (lv.page ? ' · ' + lv.page : '') + ' · ' + lv.song.ts + '/4 time</p><div class="starsrow small">' + starsHTML(st, 'ico') + '</div></div></div>' + (lv.hint ? '<div class="pkhint">' + lv.hint + '</div>' : '') +
      '<div class="pklab">How fast?</div><div class="spdrow" id="spdRow">' + spd + '</div>' +
      '<div class="btns pkbtns"><button class="btn sky big" data-pk="learn">' + (lv.tap ? ICON.play + 'Listen first' : ICON.note + 'Learn the notes') + '</button><button class="btn mint big" data-pk="time">' + ICON.paw + 'Play in time</button></div>' +
      '<button class="btn white pkclose" data-pk="close">Back to map</button></div>';
    ov.classList.add('show');
    $$('.spdbtn', ov).forEach(function (b) { b.addEventListener('click', function () { Rhythm.setSpeed(lvKey(lv), b.getAttribute('data-sp')); $$('.spdbtn', ov).forEach(function (x) { x.classList.toggle('sel', x === b); }); }); });
    $$('[data-pk]', ov).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-pk'); LevelPick.close();
        if (k === 'time') Play.open(lv.id, { world: wd, mode: 'time' });
        else if (k === 'learn') { if (lv.tap) Play.open(lv.id, { world: 2, mode: 'time', demo: true }); else Play.open(lv.id, { world: wd, mode: 'learn' }); }
      });
    });
  },
  close: function () { var ov = $('#ovPick'); ov.classList.remove('show'); ov.innerHTML = ''; }
};

/* ---------- Auto-tune timing (Dad settings) ---------- */
var Tune = {
  active: false, beats: [], errs: [], t0: 0, timers: [],
  open: function () {
    var ov = $('#ovSet'); this.stop();
    ov.innerHTML = '<div class="ovcard setcard tunecard"><h2>Auto-tune timing</h2><p>Play any key on every beat, when the circle lights up. Eight beats. Turn Caty’s ears on first.</p>' +
      '<div class="tunerow" id="tuneRow">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<div class="tb" data-n="' + n + '">' + n + '</div>'; }).join('') + '</div>' +
      '<div class="tunemsg" id="tuneMsg">Ready? Tap Start, then play on each light.</div>' +
      '<div class="btns"><button class="btn mint" id="tuneGo">' + ICON.play + 'Start</button><button class="btn butter" id="tuneBack">Back</button></div></div>';
    ov.classList.add('show');
    $('#tuneGo').addEventListener('click', function () { Tune.run(); });
    $('#tuneBack').addEventListener('click', function () { Tune.stop(); Settings.open(); });
  },
  run: function () {
    var self = this; this.stop(); Snd.ensure();
    this.active = true; this.errs = []; this.heard = {}; var beatMs = 1000, lead = 1500, t0 = performance.now() + lead; this.t0 = t0; this.beatMs = beatMs;
    $('#tuneMsg').textContent = Mic.state === 'on' ? 'Get ready… play on each light!' : 'The ears are off, so only on-screen keys would be heard. Turn the ears on in Dad settings first.';
    $('#tuneGo').disabled = true;
    $$('#tuneRow .tb').forEach(function (b) { b.classList.remove('on', 'got'); });
    for (var i = 0; i < 8; i++) (function (i) {
      self.timers.push(setTimeout(function () { var b = $$('#tuneRow .tb')[i]; if (b) { b.classList.add('on'); setTimeout(function () { b.classList.remove('on'); }, 450); } if (Store.d.click) Snd.tick(i === 0); }, lead + i * beatMs));
    })(i);
    this.timers.push(setTimeout(function () { self.finish(); }, lead + 8 * beatMs + 700));
  },
  onset: function (src, now) {
    if (!this.active || (src !== 'mic' && src !== 'test')) return;
    var k = Math.round((now - this.t0) / this.beatMs); if (k < 0 || k > 7) return;
    var err = now - (this.t0 + k * this.beatMs); if (Math.abs(err) > 450 || this.heard[k]) return;
    this.heard[k] = true; this.errs.push(err);
    var b = $$('#tuneRow .tb')[k]; if (b) b.classList.add('got');
  },
  finish: function () {
    this.active = false; var msg = $('#tuneMsg'); if (!msg) return;
    $('#tuneGo').disabled = false; $('#tuneGo').lastChild.textContent = 'Try again';
    var e = this.errs.slice().sort(function (a, b) { return a - b; }), n = e.length;
    if (n < 4) { msg.textContent = 'I only heard ' + n + ' of 8 notes, so I kept the old setting. Check that the ears are on and play louder or closer, then try again.'; msg.classList.add('bad'); return; }
    var med = n % 2 ? e[(n - 1) / 2] : (e[n / 2 - 1] + e[n / 2]) / 2, v = Math.max(0, Math.min(250, Math.round(med / 5) * 5));
    Store.d.lat = v; Store.save(); msg.classList.remove('bad');
    msg.textContent = 'Done! Timing delay is now ' + v + ' ms (heard ' + n + ' of 8 notes).' + (med < 0 ? ' Your notes landed a little early, so the delay is 0.' : '');
  },
  stop: function () { this.active = false; this.timers.forEach(clearTimeout); this.timers = []; }
};
