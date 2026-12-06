/* ==== APP CORE ==== */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function reduceMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
window.App = window.App || {};
var App = window.App;
App.screen = 'home';

App.toast = function (msg, ms) {
  var t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(App._tt); App._tt = setTimeout(function () { t.classList.remove('show'); }, ms || 4200);
};

/* ---- storage (never throws) ---- */
var Store = {
  ok: true, key: 'catyPiano.v1',
  d: { stars: {}, stars2: {}, stars3: {}, speed: {}, world: 1, lat: 90, click: true, clickV2: true, cats: ['caty'], names: false, strict: false, sens: 5, sens2: 3, gateCal: null, feed: { pos: 'C', hand: 'R' } },
  load: function () {
    try { var s = localStorage.getItem(this.key); if (s) { var o = JSON.parse(s); for (var k in o) this.d[k] = o[k]; if (!o.clickV2) { this.d.click = true; this.d.clickV2 = true; this.save(); } } } catch (e) { this.ok = false; }
  },
  save: function () {
    try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { if (this.ok) { this.ok = false; App.toast('Progress cannot be saved in this browser, but you can keep playing!'); } }
  },
  reset: function () { this.d.stars = {}; this.d.stars2 = {}; this.d.stars3 = {}; this.d.speed = {}; this.d.cats = ['caty']; this.save(); }
};
function unlockNext() {
  for (var i = 0; i < CATS.length; i++) if (Store.d.cats.indexOf(CATS[i].id) < 0) { Store.d.cats.push(CATS[i].id); Store.save(); return CATS[i]; }
  return null;
}
/* sensitivity slider 1..10 = "Soft piano" .. "Loud room": 1 listens closest to the room noise, 10 needs a clearer jump */
function sensFactor(v) { v = v || Store.d.sens2 || 3; return 1.8 * Math.pow(1.25, v - 1); }
function sensLoud(v) { v = v || Store.d.sens2 || 3; return (v - 1) / 9; }
function matchNote(m, t) { return Store.d.strict ? m === t : (m % 12) === (t % 12); }

/* ---- wake lock ---- */
var Wake = { lock: null, req: function () {
  try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function (l) { Wake.lock = l; }, function () {}); } catch (e) {}
} };
document.addEventListener('visibilitychange', function () { if (!document.hidden) { Wake.req(); try { if (Snd.ctx && Snd.ctx.state !== 'running') Snd.ctx.resume(); } catch (e) {} } });

/* ---- microphone engine ---- */
var Mic = {
  state: 'off', msg: '', ctx: null, stream: null, an: null, buf: null, L: null, timer: null, ignoreUntil: 0,
  level: 0, live: null, lastUI: 0, targets: null, targets1: null, GAIN: 4, nodes: null, cal: null,
  setState: function (st, msg) { this.state = st; this.msg = msg || ''; this.render(); },
  render: function () {
    var txt = { off: 'Ears are off. Tap to turn on', ask: 'Tap Allow when Safari asks', on: 'Caty is listening', err: this.msg }[this.state];
    $$('.micchip').forEach(function (c) {
      c.classList.remove('on', 'err'); if (Mic.state === 'on') c.classList.add('on'); if (Mic.state === 'err') c.classList.add('err');
      c.querySelector('.mt').textContent = txt;
    });
    var hs = $('#homeMicMsg'); if (hs) hs.style.display = 'none';
    var hb = $('#homeEars'); if (hb) { hb.querySelector('span').textContent = this.state === 'on' ? 'Caty is listening' : 'Turn on Caty’s ears'; hb.classList.toggle('mint', this.state === 'on'); }
  },
  fail: function (m) { this.stop(true); this.setState('err', m); },
  start: function () {
    var self = this;
    if (this.state === 'on' || this.state === 'ask') return;
    Wake.req();
    var c;
    try { c = Snd.ensure(); } catch (e) { return this.fail('Sound is not available in this browser. Tap the piano keys on screen instead.'); }
    if (!window.isSecureContext && location.protocol !== 'file:') return this.fail('The microphone needs a secure page (https). Tap the piano keys on screen instead.');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return this.fail('This browser cannot use the microphone. Tap the piano keys on screen instead.');
    this.setState('ask');
    var p;
    try { p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { return this.fail('The microphone could not start. Tap the piano keys on screen instead.'); }
    p.then(function (stream) {
      try {
        self.stream = stream;
        var src = c.createMediaStreamSource(stream);
        self.an = c.createAnalyser(); self.an.fftSize = 8192; self.an.smoothingTimeConstant = 0;
        // mic chain: low-cut (rumble) -> gain x4 (soft notes) -> limiter (loud notes) -> analyser
        var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; hp.Q.value = 0.707;
        var gn = c.createGain(); gn.gain.value = self.GAIN;
        var lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
        src.connect(hp); hp.connect(gn); gn.connect(lim); lim.connect(self.an);
        self.nodes = [src, hp, gn, lim];
        self.buf = new Float32Array(self.an.fftSize);
        self.L = new Det.Listener(c.sampleRate, { adaptive: true, factor: sensFactor(), loud: sensLoud(), gateCal: Store.d.gateCal });
        self.L.setTargets(self.targets); self.L.setExpected(self.targets1);
        stream.getTracks().forEach(function (t) { t.onended = function () { self.fail('The microphone stopped. Tap here to turn the ears on again.'); }; });
        try { c.resume(); } catch (e) {}
        clearInterval(self.timer); self.timer = setInterval(function () { self.tick(); }, 25);
        self.setState('on');
      } catch (e) { self.fail('The microphone could not start (' + (e && e.name || 'error') + '). Tap the piano keys on screen instead.'); }
    }, function (err) {
      var n = err && err.name, inFrame = false;
      try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
      if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') {
        self.fail(inFrame ? 'Microphone is blocked on this page. Tap the piano keys on screen instead.' : 'Microphone permission was denied — allow it in Safari settings (aA, Website Settings). Tap the piano keys for now.');
      } else if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'DevicesNotFoundError') self.fail('No microphone found. Tap the piano keys on screen instead.');
      else if (n === 'NotReadableError' || n === 'AbortError') self.fail('The microphone is busy. Close other apps that use it, then tap here to try again.');
      else self.fail('Microphone problem' + (n ? ' (' + n + ')' : '') + '. Tap the piano keys on screen instead.');
    });
  },
  stop: function (keepErr) {
    clearInterval(this.timer); this.timer = null;
    try { if (this.stream) this.stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); } catch (e) {}
    this.stream = null; this.an = null; this.L = null; this.nodes = null; this.cal = null;
    if (!keepErr) this.setState('off');
  },
  /* t: the note(s) the app expects next. Pairs use the two-note check; a single note also gets the soft-note (target-aware) listener */
  setTargets: function (t) {
    this.targets = t && t.length === 2 ? t.slice() : null; this.targets1 = t && t.length === 1 ? t.slice() : null;
    if (this.L) { this.L.setTargets(this.targets); if (!this.cal) this.L.setExpected(this.targets1); }
  },
  setGate: function () { if (this.L) { this.L.setSens(sensFactor(), sensLoud()); this.L.setCal(Store.d.gateCal); } },
  curGate: function () { return this.L ? this.L.curGate() : 0.02; },
  /* "Softest note check": hear 5 soft attacks, set the gate just below the quietest one, save it */
  calStart: function (cb) {
    if (this.state !== 'on' || !this.L) { cb('The ears are off. Tap "Turn on ears" first, then try again.', 'err'); return; }
    this.cal = { cb: cb, peaks: [], cur: null, until: performance.now() + 45000 };
    this.L.setCalMode(true); this.L.setExpected(null); cb('Play your softest note 5 times. Heard 0 of 5', '');
  },
  calEnd: function () { if (this.L) { this.L.setCalMode(false); this.L.setExpected(this.targets1); } this.cal = null; },
  calTick: function (out, now) {
    var c = this.cal; if (!c) return;
    if (c.cur) { if (out.rms > c.cur.max) c.cur.max = out.rms; if (now - c.cur.t > 260) { c.peaks.push(c.cur.max); c.cur = null; c.cb('Play your softest note 5 times. Heard ' + c.peaks.length + ' of 5', ''); } }
    for (var i = 0; i < out.events.length; i++) if (out.events[i].type === 'attack' && !c.cur && c.peaks.length < 5) c.cur = { t: now, max: out.rms };
    if (c.peaks.length >= 5) {
      var floor = this.L.floor, mn = Math.min.apply(null, c.peaks), g = Math.max(mn * 0.75, floor * 1.5), cb = c.cb;
      this.calEnd();
      if (mn < floor * 1.6) { Store.d.gateCal = g; Store.save(); this.L.setCal(g); cb('Saved, but those notes were very close to the room noise. For soft notes, play a little closer to the iPad or turn off fans and TV.', 'warn'); }
      else { Store.d.gateCal = g; Store.save(); this.L.setCal(g); cb('Done. Soft notes like these will be heard now (saved).', 'ok'); }
    } else if (now > c.until) { var cb2 = c.cb; this.calEnd(); cb2('I did not hear 5 notes. Check the ears are on, play a bit closer to the iPad, and try again.', 'err'); }
  },
  ignore: function (ms) { this.ignoreUntil = Math.max(this.ignoreUntil, performance.now() + ms); },
  tick: function () {
    if (!this.an) return;
    var now = performance.now();
    try { this.an.getFloatTimeDomainData(this.buf); } catch (e) { return; }
    if (Snd.ctx && Snd.ctx.state !== 'running') { this.setState('err', 'Sound was paused. Tap here to wake up the ears.'); try { Snd.ctx.resume(); } catch (e) {} return; }
    if (now < Math.max(this.ignoreUntil, Snd.lastEnd + 400)) { this.L.reset(); this.paint(0, null, now); return; }
    var out = this.L.analyze(this.buf, now);
    this.paint(out.rms, out.live, now);
    if (this.cal) { this.calTick(out, now); return; }
    for (var i = 0; i < out.events.length; i++) {
      var ev = out.events[i];
      if (ev.type === 'note') { App.keyFlash(ev.midi); App.notes([ev.midi], 'mic', ev.t0, ev.clarity); }
      else if (ev.type === 'dyad') App.dyad(ev);
      else if (ev.type === 'attack') App.attack(ev);
    }
  },
  paint: function (rms, live, now) {
    this.level = rms; this.live = live;
    if (now - this.lastUI < 50) return; this.lastUI = now;
    var v = Math.min(1, Math.sqrt(rms) * 3.2);
    $$('.micchip .meter i').forEach(function (b, i) { b.style.transform = 'scaleY(' + Math.max(0.12, Math.min(1, v * (0.55 + i * 0.12) + (i % 2) * 0.05)).toFixed(2) + ')'; });
    var t = $('#testLive'); if (t && t.offsetParent !== null) {
      $('#testNote').textContent = live ? Det.midiName(live.midi) : '--';
      $('#testFreq').textContent = live ? live.freq.toFixed(1) + ' Hz' + (Math.abs(live.cents) > 5 ? ' (' + (live.cents > 0 ? '+' : '') + Math.round(live.cents) + ' cents)' : ' (in tune)') : 'No clear note yet';
      $('#testBar').style.width = Math.min(100, Math.sqrt(rms) * 320) + '%';
      $('#testGate').style.left = Math.min(100, Math.sqrt(Mic.curGate()) * 320) + '%';
      $('#testLvTxt').textContent = 'Level ' + (rms * 1000).toFixed(1);
    }
  }
};

/* ---- on-screen keyboard ---- */
var WHITE = [0, 2, 4, 5, 7, 9, 11];
function KB(el, lo, hi, opts) {
  this.el = el; this.lo = lo; this.hi = hi; this.opts = opts || {}; this.keys = {};
  var whites = [], m;
  for (m = lo; m <= hi; m++) if (WHITE.indexOf(m % 12) >= 0) whites.push(m);
  var wp = 100 / whites.length, h = '<div class="keys">';
  whites.forEach(function (w, i) { h += '<div class="key white" data-m="' + w + '" style="left:' + (i * wp) + '%;width:' + wp + '%"><span class="kname">' + NOTE_LET[w % 12] + '</span></div>'; });
  for (m = lo; m <= hi; m++) if (WHITE.indexOf(m % 12) < 0) {
    var pi = whites.indexOf(m - 1); if (pi < 0 || whites.indexOf(m + 1) < 0) continue;
    h += '<div class="key black" data-m="' + m + '" style="left:' + ((pi + 1) * wp - wp * 0.3) + '%;width:' + (wp * 0.6) + '%"></div>';
  }
  el.innerHTML = h + '</div>';
  var self = this;
  $$('.key', el).forEach(function (k) { self.keys[k.getAttribute('data-m')] = k; });
  if (this.opts.onTap) el.addEventListener('pointerdown', function (e) {
    var k = e.target.closest ? e.target.closest('.key') : null; if (!k) return;
    e.preventDefault(); var mm = +k.getAttribute('data-m');
    k.classList.add('down'); setTimeout(function () { k.classList.remove('down'); }, 170);
    self.opts.onTap(mm);
  });
}
KB.prototype.setPos = function (list) {
  $$('.fchip', this.el).forEach(function (n) { n.remove(); });
  var self = this;
  (list || []).forEach(function (p) {
    var k = self.keys[p.midi]; if (!k) return;
    var c = document.createElement('div'); c.className = 'fchip ' + p.hand; c.textContent = p.finger; k.appendChild(c);
  });
};
KB.prototype.setTarget = function (midis) {
  $$('.target', this.el).forEach(function (n) { n.classList.remove('target'); });
  var self = this; (midis || []).forEach(function (m) { if (self.keys[m]) self.keys[m].classList.add('target'); });
};
KB.prototype.flash = function (m) {
  var k = this.keys[m]; if (!k) return; k.classList.add('heard'); setTimeout(function () { k.classList.remove('heard'); }, 380);
};
KB.prototype.setNames = function (b) { this.el.classList.toggle('names', b); };
function posList(pos, hands) {
  var out = [];
  hands.forEach(function (h) { POS[pos][h].forEach(function (m, i) { out.push({ midi: m, hand: h, finger: h === 'R' ? i + 1 : 5 - i }); }); });
  return out;
}

/* ---- fx helpers ---- */
function spawnHearts(x, y, n) {
  for (var i = 0; i < n; i++) {
    var d = document.createElement('div'); d.className = 'floaty'; d.innerHTML = ICON.heart;
    d.style.left = (x + rnd(-40, 40)) + 'px'; d.style.top = (y + rnd(-10, 10)) + 'px'; d.style.setProperty('--hx', rnd(-40, 40) + 'px'); d.style.animationDelay = (i * 0.12) + 's';
    document.body.appendChild(d); (function (e) { setTimeout(function () { e.remove(); }, 1800); })(d);
  }
}
function flyFish(from, to, done, color) {
  var f = document.createElement('div'); f.className = 'flyfish'; f.innerHTML = ICON.fish; if (color) f.style.color = color;
  document.body.appendChild(f);
  var fin = function () { f.remove(); if (done) done(); };
  try {
    var mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 80;
    var a = f.animate([
      { transform: 'translate(' + (from.x - 17) + 'px,' + (from.y - 10) + 'px) scale(.6) rotate(-20deg)', opacity: 0.2 },
      { transform: 'translate(' + (mx - 17) + 'px,' + (my - 10) + 'px) scale(1.25) rotate(-60deg)', opacity: 1, offset: .5 },
      { transform: 'translate(' + (to.x - 17) + 'px,' + (to.y - 10) + 'px) scale(.8) rotate(-10deg)', opacity: 1 }
    ], { duration: 650, easing: 'cubic-bezier(.3,.6,.4,1)' });
    a.onfinish = fin; a.oncancel = fin;
  } catch (e) { setTimeout(fin, 10); }
}
function centerOf(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function addPeekers(screen) {
  $$('.peek').forEach(function (n) { n.remove(); });
  var defs = {
    home: [['bottom', '58%', 'mochi', 1], ['right', '18%', 'pepper', 5]],
    map: [['bottom', '10%', 'ginger', 2], ['left', '45%', 'luna', 6]],
    coll: [['bottom', '70%', 'tofu', 3], ['right', '50%', 'biscuit', 7]],
    play: [['right', '34%', 'boba', 4]],
    feed: [['top', '14%', 'sushi', 2]],
    choir: [['bottom', '4%', 'pudding', 3]]
  }[screen] || [];
  if (reduceMotion()) return;
  if (screen === 'play' && window.Play && Play.mode === 'time') return; // nothing may cover the staff in Play in time
  defs.forEach(function (d) {
    var p = document.createElement('div'); p.className = 'peek ' + d[0];
    if (d[0] === 'bottom' || d[0] === 'top') p.style.left = d[1]; else p.style.top = d[1];
    p.style.animationDelay = (-d[3]) + 's';
    p.innerHTML = catEl(d[2], { view: 'head', anim: true });
    $('#app').appendChild(p);
  });
}
// paw prints where she taps (not on the piano keys)
(function () {
  var last = 0;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest ? e.target.closest('.btn,.earbtn,.card,.stk,.chip') : null;
    if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    if (e.target.closest && e.target.closest('.keys')) return;
    var now = performance.now(); if (now - last < 120 || reduceMotion()) return; last = now;
    var p = document.createElement('div'); p.className = 'pawtap'; p.innerHTML = ICON.paw;
    p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px'; p.style.setProperty('--r', rnd(-35, 35) + 'deg');
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 1000);
  }, true);
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
})();
