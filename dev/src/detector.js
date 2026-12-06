/* ==== DETECTOR START (pure functions, no DOM) ==== */
var Det = (function () {
  'use strict';
  var NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function freqToMidiF(f) { return 69 + 12 * Math.log2(f / 440); }
  function midiName(m) { return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }
  function pcName(m) { return NAMES[((m % 12) + 12) % 12]; }

  function rms(buf, n) {
    var s = 0, st = buf.length - n;
    if (st < 0) { st = 0; n = buf.length; }
    for (var i = st; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / n);
  }
  // RMS of first difference: emphasises broadband attack transients
  function hfRms(buf, n) {
    var s = 0, st = buf.length - n;
    if (st < 1) { st = 1; n = buf.length - 1; }
    for (var i = st; i < buf.length; i++) { var d = buf[i] - buf[i - 1]; s += d * d; }
    return Math.sqrt(s / n);
  }

  /* ---- YIN pitch detector. x: Float32Array (use the last ~4096 samples) ---- */
  function yin(x, sr, thr) {
    thr = thr || 0.15;
    var N = x.length;
    var tauMax = Math.min(Math.floor(sr / 80), (N >> 1) - 1);
    var tauMin = Math.max(2, Math.floor(sr / 1150));
    var W = N - tauMax;
    var mean = 0, i, j;
    for (i = 0; i < N; i++) mean += x[i];
    mean /= N;
    var d = new Float32Array(tauMax + 1);
    for (var tau = 1; tau <= tauMax; tau++) {
      var sum = 0;
      for (j = 0; j < W; j++) { var df = x[j] - x[j + tau]; sum += df * df; }
      d[tau] = sum;
    }
    var cm = new Float32Array(tauMax + 1);
    cm[0] = 1;
    var run = 0;
    for (tau = 1; tau <= tauMax; tau++) {
      run += d[tau];
      cm[tau] = run > 0 ? d[tau] * tau / run : 1;
    }
    var found = -1;
    tau = tauMin;
    while (tau < tauMax) {
      if (cm[tau] < thr) {
        while (tau + 1 < tauMax && cm[tau + 1] < cm[tau]) tau++;
        found = tau; break;
      }
      tau++;
    }
    if (found < 0) {
      var mn = 1e9;
      for (tau = tauMin; tau < tauMax; tau++) if (cm[tau] < mn) { mn = cm[tau]; found = tau; }
      if (found < 0 || mn > 0.4) return null;
    }
    var t = found, better = t;
    if (t > 1 && t < tauMax) {
      var a = cm[t - 1], b = cm[t], c = cm[t + 1];
      var den = a + c - 2 * b;
      if (Math.abs(den) > 1e-12) better = t + (a - c) / (2 * den);
    }
    var freq = sr / better;
    return { freq: freq, clarity: 1 - cm[found], midiF: freqToMidiF(freq) };
  }

  /* ---- FFT (radix-2, in place) ---- */
  var twCache = {};
  function fft(re, im) {
    var n = re.length, i, j, k;
    var tw = twCache[n];
    if (!tw) {
      tw = { c: new Float64Array(n / 2), s: new Float64Array(n / 2) };
      for (i = 0; i < n / 2; i++) { tw.c[i] = Math.cos(2 * Math.PI * i / n); tw.s[i] = -Math.sin(2 * Math.PI * i / n); }
      twCache[n] = tw;
    }
    for (i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var half = len >> 1, step = n / len;
      for (i = 0; i < n; i += len) {
        for (k = 0; k < half; k++) {
          var wr = tw.c[k * step], wi = tw.s[k * step];
          var ur = re[i + k], ui = im[i + k];
          var xr = re[i + k + half], xi = im[i + k + half];
          var vr = xr * wr - xi * wi, vi = xr * wi + xi * wr;
          re[i + k] = ur + vr; im[i + k] = ui + vi;
          re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        }
      }
    }
  }

  var HW = [0, 1, 0.9, 0.8, 0.7, 0.6];
  function spectrum(buf, sr, Nw, Mw) {
    var N = Math.min(Nw || 8192, buf.length), M = Mw || 16384;
    var re = new Float64Array(M), im = new Float64Array(M);
    var st = buf.length - N, mean = 0, i;
    for (i = 0; i < N; i++) mean += buf[st + i];
    mean /= N;
    for (i = 0; i < N; i++) re[i] = (buf[st + i] - mean) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
    fft(re, im);
    var mag = new Float32Array(M / 2);
    for (i = 0; i < M / 2; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    return { mag: mag, binHz: sr / M };
  }
  function pk(sp, f, cents) {
    cents = cents || 40;
    var lo = Math.floor(f * Math.pow(2, -cents / 1200) / sp.binHz);
    var hi = Math.ceil(f * Math.pow(2, cents / 1200) / sp.binHz);
    if (lo < 1) lo = 1;
    if (hi >= sp.mag.length) hi = sp.mag.length - 1;
    var m = 0;
    for (var b = lo; b <= hi; b++) if (sp.mag[b] > m) m = sp.mag[b];
    return m;
  }
  function salience(sp, m) {
    var f = midiToFreq(m), s = 0;
    for (var h = 1; h <= 5; h++) { if (f * h > 6000) break; s += HW[h] * pk(sp, f * h); }
    return s;
  }
  function suppressed(sp, midis) {
    var mag = new Float32Array(sp.mag);
    midis.forEach(function (m) {
      var f = midiToFreq(m);
      for (var h = 1; h <= 12; h++) {
        var fr = f * h; if (fr > 6000) break;
        var lo = Math.floor(fr * Math.pow(2, -45 / 1200) / sp.binHz);
        var hi = Math.ceil(fr * Math.pow(2, 45 / 1200) / sp.binHz);
        for (var b = Math.max(1, lo); b <= Math.min(mag.length - 1, hi); b++) mag[b] = 0;
      }
    });
    return { mag: mag, binHz: sp.binHz };
  }
  function medianMag(sp) {
    var lo = Math.floor(60 / sp.binHz), hi = Math.floor(3000 / sp.binHz), arr = [];
    for (var b = lo; b < hi; b += 3) arr.push(sp.mag[b]);
    arr.sort(function (a, b) { return a - b; });
    return arr[arr.length >> 1] || 0;
  }
  /* Which of the target notes (midi numbers) are present in the last ~170 ms of audio?
     Returns array of booleans. Pitch classes are compared (octave errors forgiven). */
  function chromaPresence(buf, sr, targets) { return chromaFrame(spectrum(buf, sr), targets); }
  function chromaFrame(sp, targets) {
    var noise = medianMag(sp) * 4.5 * 6;
    var found = [], i;
    var cls = targets.map(function (m) { return m % 12; });
    var S = [];
    for (i = 0; i < targets.length; i++) {
      var others = [];
      for (var j = 0; j < targets.length; j++) if (j !== i && cls[j] !== cls[i]) others.push(targets[j]);
      var sp2 = others.length ? suppressed(sp, others) : sp;
      var s = salience(sp2, targets[i]);
      var nb = Math.max(salience(sp2, targets[i] - 1), salience(sp2, targets[i] + 1));
      S.push({ s: s, nb: nb });
    }
    var ref = 0;
    S.forEach(function (o) { if (o.s > ref) ref = o.s; });
    for (i = 0; i < targets.length; i++) {
      found.push(S[i].s > 1.3 * S[i].nb && S[i].s > noise && S[i].s >= 0.2 * ref);
    }
    // same pitch class (e.g. C3 + C4): present if the class is present
    for (i = 0; i < targets.length; i++) for (var k = 0; k < targets.length; k++)
      if (i !== k && cls[i] === cls[k] && found[k]) found[i] = true;
    return found;
  }


  /* ---- target evidence (adaptive mode): is the expected note really sounding? ---- */
  var PK_K = 3, TG_R = 1.15, TG_M = 0.8, TG_N = 8192;
  function localMedian(sp, fr) {
    var lo = Math.floor(fr * Math.pow(2, -300 / 1200) / sp.binHz), hi = Math.ceil(fr * Math.pow(2, 300 / 1200) / sp.binHz);
    var sk0 = Math.floor(fr * Math.pow(2, -100 / 1200) / sp.binHz), sk1 = Math.ceil(fr * Math.pow(2, 100 / 1200) / sp.binHz), a = [];
    if (lo < 1) lo = 1; if (hi >= sp.mag.length) hi = sp.mag.length - 1;
    for (var b = lo; b <= hi; b++) if (b < sk0 || b > sk1) a.push(sp.mag[b]);
    if (!a.length) return 0;
    a.sort(function (x, y) { return x - y; });
    return a[a.length >> 1];
  }
  // fundamental + first 3 harmonics: summed peak magnitude (+-60 cents)
  function targetEnergy(sp, m) {
    var f = midiToFreq(m), s = 0;
    for (var h = 1; h <= 4; h++) { if (f * h > 6000) break; s += pk(sp, f * h, 60); }
    return s;
  }
  function salience4(sp, m) {
    var f = midiToFreq(m), s = 0;
    for (var h = 1; h <= 4; h++) { if (f * h > 6000) break; s += pk(sp, f * h, 40); }
    return s;
  }
  // {ok, s, nb, n}: >=3 of the 4 partials stand out of their local noise AND the target beats both neighbouring semitones
  function targetEvidence(sp, m) {
    var f = midiToFreq(m), n = 0, cnt = 0;
    for (var h = 1; h <= 4; h++) {
      var fr = f * h; if (fr > 6000) break; cnt++;
      if (pk(sp, fr, 40) > PK_K * localMedian(sp, fr)) n++;
    }
    var s = salience4(sp, m), nb = Math.max(salience4(sp, m - 1), salience4(sp, m + 1));
    return { ok: n >= Math.min(3, cnt) && s > 1.3 * nb, s: s, nb: nb, n: n };
  }
  function pctl(arr, p) {
    var a = arr.slice().sort(function (x, y) { return x - y; });
    return a[Math.min(a.length - 1, Math.floor(p * a.length))];
  }

  /* ---- Listener: onset detection + pitch settling + dyad evaluation ---- */
  function Listener(sr, opts) {
    opts = opts || {};
    this.sr = sr;
    this.gate = opts.gate || 0.006;
    this.settleMs = opts.settleMs || 100;
    this.targets = null;
    // adaptive mode (the app): gate follows the room noise; expected single note gets a spectral onset path
    this.adaptive = !!opts.adaptive;
    this.factor = opts.factor || 2.8; this.loud = opts.loud === undefined ? 0.2 : opts.loud;
    this.minGate = opts.minGate || 0.002; this.gateCal = opts.gateCal || null; this.calMode = false;
    this.exp = null;
    this.floorBuf = []; this.floor = 0; this.highSince = -1; this.noteHold = -1;
    this.reset();
  }
  Listener.prototype.reset = function () {
    this.valley = null; this.hfValley = null; this.prevE = 0;
    this.pending = null; this.lastClass = -1; this.quiet = 0;
    this.cand = -1; this.candN = 0; this.dy = null; this.lockUntil = -1; this.wasLocked = false;
    this.etH = []; this.lastAccept = -1e9; this.noteHold = -1; // (noise floor survives reset on purpose)
    this.ring = null; this.pkSince = 0; this.pkUntil = -1; this.prevHf = 0; this.onsetInfo = null;
  };
  Listener.prototype.setGate = function (g) { this.gate = g; };
  Listener.prototype.setSens = function (factor, loud) { this.factor = factor; this.loud = loud; };
  Listener.prototype.setCal = function (g) { this.gateCal = g || null; };
  Listener.prototype.setCalMode = function (b) { this.calMode = !!b; };
  Listener.prototype.setExpected = function (t) { var n = (t && t.length === 1) ? t.slice() : null; if (JSON.stringify(n) !== JSON.stringify(this.exp)) { this.exp = n; this.etH = []; } };
  Listener.prototype.curGate = function () {
    if (!this.adaptive) return this.gate;
    var f = this.floor, g = Math.max(this.minGate, f * this.factor);
    if (this.gateCal) g = Math.max(this.gateCal, f * 1.5, this.minGate);
    if (this.calMode) g = Math.max(f * 1.4, this.minGate);
    return g;
  };
  Listener.prototype.updateFloor = function (e, t, locked) {
    var f = this.floor, n = this.floorBuf.length;
    if (f > 0 && e > f * 1.6) { if (this.highSince < 0) this.highSince = t; } else this.highSince = -1;
    var frozen = n >= 12 && (locked || this.pending || t < this.noteHold || (this.highSince >= 0 && t - this.highSince < 6000));
    if (!frozen) {
      this.floorBuf.push(e); if (this.floorBuf.length > 120) this.floorBuf.shift();
      this.floor = n < 3 ? e : pctl(this.floorBuf, 0.1);
    }
  };
  Listener.prototype.setTargets = function (t) {
    var n = (t && t.length === 2) ? t.slice() : null;
    if (JSON.stringify(n) !== JSON.stringify(this.targets)) { this.targets = n; this.dy = null; this.etH = []; }
  };
  /* ---- ringing memory: the last accepted pitch class(es). While it still rings, a new onset of the SAME class only
     counts when it is a real re-strike (hammer transient, or a >=1.6x rise from a dip below 70% of its peak). ---- */
  // evidence that an onset inside a ringing note is a real strike: a hammer transient, or a clear rise that comes with some broadband energy
  function infStrong(inf) {
    return inf.hfMax >= 1.8 || (inf.hfMax >= 1.25 && inf.strongE) || (inf.hfMax >= 1.4 && inf.eMax >= 0.5 * inf.prePk);
  }
  var RING_MS = 4000, RING_DIP = 0.7, RING_RISE = 1.6, RESTRIKE_RISE = 1.4, DIP_HOLD = 400, REFR_BB = 180, REFR_TGT = 300, CHORD_HOLD = 400;
  Listener.prototype.mkRing = function (cls, t, t0, e, v, key) {
    var pk = Math.max(e, this.pkSince), r = { cls: cls, t: t, t0: t0, pkR: pk, minR: e, key: key || '', pkT: 0, minT: 0, hold: 0 };
    if (v !== null && v !== undefined && key) { var m = 0; for (var k = 0; k < this.etH.length; k++) if (this.etH[k].t >= t0 - 30 && this.etH[k].v > m) m = this.etH[k].v; r.pkT = Math.max(m, v); r.minT = v; }
    return r;
  };
  Listener.prototype.ringTrack = function (e, v, key, t, gate) {
    var rg = this.ring; if (!rg) return;
    if (t - rg.t > RING_MS || (rg.q || 0) >= 40) { this.ring = null; return; }
    var lvl = this.adaptive ? Math.max(this.floor * 1.3, this.minGate * 0.4) : gate * 0.7;
    if (e < lvl) rg.q = (rg.q || 0) + 1; else rg.q = 0;
    if (rg.q >= 12) rg.faded = true;
    if (rg.minR < RING_DIP * rg.pkR) rg.dipAtR = t;   // latched: the rise out of a dip must not erase the dip it came from
    if (e > rg.pkR) { rg.pkR = e; rg.minR = e; } else if (e < rg.minR) rg.minR = e;
    if (v !== null && v !== undefined && key === rg.key && rg.key) {
      if (rg.pkT > 0 && rg.minT < RING_DIP * rg.pkT) rg.dipAtT = t;
      if (rg.pkT <= 0) { rg.pkT = v; rg.minT = v; }
      else if (v > rg.pkT) { rg.pkT = v; rg.minT = v; } else if (v < rg.minT) rg.minT = v;
    }
  };
  // does the ring cover these classes and still ring? (energy before the new onset still above the floor)
  Listener.prototype.ringCovers = function (cls, t, preE, gate) {
    var rg = this.ring; if (!rg || t - rg.t > RING_MS) return false;
    for (var i = 0; i < cls.length; i++) if (rg.cls.indexOf(cls[i]) < 0) return false;
    return true;
  };
  Listener.prototype.ringDip = function (useT) {
    var rg = this.ring; if (!rg) return false;
    if (useT && rg.pkT > 0) return rg.minT < RING_DIP * rg.pkT || this.tNow - (rg.dipAtT || -1e9) < DIP_HOLD;
    return rg.minR < RING_DIP * rg.pkR || this.tNow - (rg.dipAtR || -1e9) < DIP_HOLD;
  };

  Listener.prototype.startDy = function (t, first, info, e, gate, preValley) {
    var cls = this.targets.map(function (m) { return m % 12; });
    var guard = this.ringCovers(cls, t, preValley, gate);
    if (guard && this.ring.hold && t < this.ring.hold) return;
    if (this.dy && !this.dy.done && t - this.dy.t0 < 400) return;   // the 2nd hand of the same chord: keep the window
    this.dy = { t0: t, next: t + (guard ? 140 : first), cnt: [0, 0], found: [false, false], guard: guard, info: info };
  };
  Listener.prototype.accepted = function (cls, t, t0, e, v, key) {
    this.ring = this.mkRing([cls], t, t0, e, v, String(cls) === key ? key : '');
  };
  // a same-class note while that class still rings must be a real re-strike
  Listener.prototype.ringBlocks = function (cls, pend, gate) {
    var rg = this.ring; if (!rg) return false;
    if (rg.hold && pend.t0 < rg.hold) return true;   // inside a just-completed chord's window: every pending note is the chord itself
    if (rg.cls.indexOf(cls) < 0 || pend.t0 - rg.t > RING_MS) return false;
    if (pend.t0 - rg.t0 < (pend.via === 'tgt' ? REFR_TGT : REFR_BB)) return true;
    if (pend.via === 'tgt') return false;
    var inf = pend.info; if (!inf) return false;
    if (rg.faded) return !(inf.hfMax >= 1.9 || inf.e > 2 * inf.ref);   // note had died away: a noise-level wiggle is not a new note
    return !infStrong(inf);
  };

  // buf: Float32Array of the most recent samples (>= 4096, ideally 8192); t: ms timestamp
  Listener.prototype.analyze = function (buf, t) {
    var out = { events: [], rms: 0, live: null }; this.tNow = t;
    var e = rms(buf, 1024), hf = hfRms(buf, 1024), gate = this.gate;
    out.rms = e;
    if (this.adaptive) { this.updateFloor(e, t, t < this.lockUntil); gate = this.curGate(); out.gate = gate; out.floor = this.floor; }
    if (this.valley === null) { this.valley = e; this.hfValley = hf; this.prevE = e; }
    var locked = t < this.lockUntil;
    if (this.wasLocked && !locked) { this.valley = e; this.hfValley = hf; }
    this.wasLocked = locked;

    var onset = false, rr = false, preValley = this.valley;
    var hfJump = Math.min(hf / Math.max(this.hfValley, 1e-9), hf / Math.max(this.prevHf, 1e-9));
    var oi = this.onsetInfo;   // while the onset is settling: keep the best evidence of a real re-strike
    if (oi && locked) {
      if (hfJump > oi.hfMax) oi.hfMax = hfJump;
      if (e > oi.eMax) oi.eMax = e;
      if (oi.preDip && e > RESTRIKE_RISE * oi.preMin && e > 0.5 * oi.prePk) oi.strongE = true;
      if (e / Math.max(this.prevE, 1e-9) > oi.step) oi.step = e / Math.max(this.prevE, 1e-9);
      if (oi.step >= 1.15 && oi.hfMax >= 1.3 && e >= 1.25 * oi.pv && e >= 0.5 * oi.prePk && oi.ringing) oi.strongE = true;   // a one-tick jump (a strike), not a slow climb (wobble, limiter release)
    }
    var ringPre = this.ring;
    if (!locked && e > gate && e > this.prevE * 1.04) {
      rr = e > this.valley * 1.6 && (e - this.valley) > gate * 0.5;
      var hr = e > this.valley * 1.12 && hf > this.hfValley * 1.9 && (e - this.valley) > gate * 0.3;
      var sh = e > this.valley * 1.18 && e > this.prevE * 1.12 && (e - this.valley) > gate * 0.5;
      if (rr || hr || sh) onset = true;
    }
    // a hammer transient on a note that is still ringing can leave the level flat or lower (phase cancellation, limiter): the click itself is the onset
    if (!onset && !locked && ringPre && e > gate && e > this.valley * 0.6 && hfJump >= 1.4 && t - ringPre.t > 100) {
      onset = true;
    }
    if (onset) {
      this.onsetInfo = { t0: t, hfMax: hfJump, strongE: false, eMax: e, step: e / Math.max(this.prevE, 1e-9), pv: preValley, ringing: !!ringPre, preDip: !!(ringPre && this.ringDip(false)), preMin: ringPre ? ringPre.minR : 0, prePk: ringPre ? ringPre.pkR : 0, e: e, ref: this.adaptive ? this.floor : gate / 2 };
      if (this.onsetInfo.preDip && e > RESTRIKE_RISE * this.onsetInfo.preMin && e > 0.5 * this.onsetInfo.prePk) this.onsetInfo.strongE = true;
      // inside a still-ringing note the attack is announced only once the note is accepted (a wobble/click that gets rejected stays silent)
      var defer = !!ringPre && !infStrong(this.onsetInfo);
      if (!defer) out.events.push({ type: 'attack', t: t });
      this.pending = { t0: t, via: 'bb', info: this.onsetInfo, defer: defer };
      this.lockUntil = t + 130; this.noteHold = t + 1500; this.pkSince = e; this.pkUntil = t + 700;
      if (this.targets) this.startDy(t, 110, this.onsetInfo, e, gate, preValley);
      this.cand = -1; this.candN = 0;
    } else if (!locked) {
      if (e < this.valley) this.valley = e; else this.valley += (e - this.valley) * 0.03;
      if (hf < this.hfValley) this.hfValley = hf; else this.hfValley += (hf - this.hfValley) * 0.03;
    }
    this.prevE = e; this.prevHf = hf;
    if (t < this.pkUntil && e > this.pkSince) this.pkSince = e;

    if (e < gate * 0.7) {
      this.quiet++;
      if (this.quiet >= 4) { this.lastClass = -1; this.cand = -1; this.candN = 0; }
    } else this.quiet = 0;

    // adaptive: target-aware onset: sudden rise of the expected note's (or the pair's) fundamental + 3 harmonics
    var ent = null, entKey = '', tl = this.exp || this.targets, sp4 = null;
    if (this.adaptive && tl && buf.length >= 4096 && !this.calMode) {
      sp4 = spectrum(buf, this.sr, TG_N, TG_N * 2);
      var v = 0, ci = [], q;
      for (q = 0; q < tl.length; q++) { v += targetEnergy(sp4, tl[q]); ci.push(tl[q] % 12); }
      ci.sort(function (x, y) { return x - y; }); entKey = ci.join(',');
      this.etH.push({ t: t, v: v }); if (this.etH.length > 120) this.etH.shift();
      if (!onset && !locked && !this.pending && !this.dy && this.etH.length > 14 && t - this.lastAccept > 250) {
        var vals = [], base = 1e9, k;
        for (k = 0; k < this.etH.length; k++) { vals.push(this.etH[k].v); var dt = t - this.etH[k].t; if (dt >= 40 && dt <= 300 && this.etH[k].v < base) base = this.etH[k].v; }
        var nfE = Math.max(pctl(vals, 0.1), 1e-6);
        var ratio = TG_R + 0.8 * this.loud, marg = TG_M + 4 * this.loud;
        if (base < 1e8 && v > base * ratio && (v - base) > marg * nfE) {
          var okT = true;
          if (this.ringCovers(ci, t, this.valley, gate)) {   // same class(es) still ringing: needs a real re-strike
            var rg0 = this.ring;
            okT = (rg0.hold ? t >= rg0.hold : true) && t - rg0.t0 >= REFR_TGT && v > RING_RISE * base && this.ringDip(entKey === rg0.key);
          }
          if (okT) {
            out.events.push({ type: 'tgtonset', t: t });
            this.lockUntil = t + 130; this.noteHold = t + 1500; this.cand = -1; this.candN = 0; this.pkSince = e; this.pkUntil = t + 700;
            if (this.exp) this.pending = { t0: t, via: 'tgt', pre: base, strong: true, info: null };
            else { this.startDy(t, 50, { hfMax: 99, strongE: true, eMax: 1, prePk: 1 }, e, gate, this.valley); if (this.dy) this.dy.tgt = true; }
          }
        }
      }
      ent = v;
    }
    var r = null;
    if (e > gate) {
      r = yin(buf.length > 4096 ? buf.subarray(buf.length - 4096) : buf, this.sr);
      if (r && r.freq >= 85 && r.freq <= 1100) {
        out.live = { midi: Math.round(r.midiF), freq: r.freq, clarity: r.clarity, cents: (r.midiF - Math.round(r.midiF)) * 100 };
      } else r = null;
    }

    // settle pitch after attack
    if (this.pending && t - this.pending.t0 >= this.settleMs) {
      var quiet = this.adaptive && e < gate * 2.5, tgt = this.adaptive && this.exp ? this.exp[0] : -1;
      if (this.adaptive && !r && (quiet || this.pending.via === 'tgt')) {
        var ry = yin(buf.length > 4096 ? buf.subarray(buf.length - 4096) : buf, this.sr, 0.2);
        if (ry && ry.freq >= 85 && ry.freq <= 1100) r = ry;
      }
      var mm = r && r.clarity >= (quiet ? 0.8 : 0.9) ? Math.round(r.midiF) : -1, acc = -1, why = 'attack';
      if (tgt >= 0) {
        if (mm >= 0 && mm % 12 === tgt % 12) { acc = mm; why = 'attack'; }
        else {
          var evd = targetEvidence(spectrum(buf, this.sr), tgt), jumpOk = this.pending.via !== 'tgt' || (ent !== null && ent > this.pending.pre * 1.3);
          if (evd.ok && jumpOk && (mm < 0 || evd.s >= 0.7 * salience4(spectrum(buf, this.sr), mm))) { acc = tgt; why = 'target'; }
        }
      }
      if (acc >= 0 && this.ringBlocks(acc % 12, this.pending, gate)) { this.pending = null; this.cand = -1; this.candN = 0; }
      else if (acc >= 0) {
        if (this.pending.via === 'tgt' || this.pending.defer) out.events.push({ type: 'attack', t: this.pending.t0 });
        out.events.push({ type: 'note', midi: acc, freq: midiToFreq(acc), clarity: r ? r.clarity : 0, t: t, t0: this.pending.t0, why: why });
        this.accepted(acc % 12, t, this.pending.t0, e, ent, entKey); this.lastClass = acc % 12; this.pending = null; this.cand = -1; this.candN = 0; this.lastAccept = t;
      } else if (mm >= 0 && this.pending.last !== mm) { this.pending.last = mm; }
      else if (mm >= 0 && this.ringBlocks(mm % 12, this.pending, gate)) { this.pending = null; this.cand = -1; this.candN = 0; }
      else if (mm >= 0) {
        var m = mm;
        if (this.pending.via === 'tgt' || this.pending.defer) out.events.push({ type: 'attack', t: this.pending.t0 });
        out.events.push({ type: 'note', midi: m, freq: r.freq, clarity: r.clarity, t: t, t0: this.pending.t0, why: 'attack' });
        this.accepted(m % 12, t, this.pending.t0, e, ent, entKey); this.lastClass = m % 12; this.pending = null; this.cand = -1; this.candN = 0; this.lastAccept = t;
      } else if (t - this.pending.t0 > 500) this.pending = null;
    } else if (!this.pending && !locked && r && r.clarity >= 0.92 && e > gate * 2) {
      // pitch moved to a new stable note without a fresh amplitude jump (legato)
      var cls = Math.round(r.midiF) % 12;
      if (cls === this.cand) this.candN++; else { this.cand = cls; this.candN = 1; }
      if (cls !== this.lastClass) {
        var rel = this.lastClass < 0 ? -1 : ((cls - this.lastClass + 12) % 12);
        var suspect = rel === 0 || rel === 7 || rel === 4 || rel === 10;
        var need = this.lastClass < 0 ? 6 : (suspect ? 12 : 6);
        if (this.candN >= need && this.ring && (this.ring.cls.indexOf(cls) >= 0 || (this.ring.cls.length > 1 && !this.ring.faded)) && t - this.ring.t < RING_MS) { this.candN = 0; }   // the ringing chord / note itself, not a new legato note
        else if (this.candN >= need) {
          var m2 = Math.round(r.midiF);
          this.accepted(cls, t, t, e, ent, entKey);
          out.events.push({ type: 'note', midi: m2, freq: r.freq, clarity: r.clarity, t: t, t0: t, why: 'change' });
          this.lastClass = cls; this.candN = 0;
        }
      }
    }

    // two-note evaluation: evidence per target note is collected over several frames (a note counts once it passes in 2 frames)
    var dy = this.dy;
    if (dy && this.targets) {
      if (t > dy.t0 + 1200) this.dy = null;
      else if (t >= dy.next) {
        if (dy.guard && !(dy.info && infStrong(dy.info))) this.dy = null;   // same chord still ringing, no real re-strike
        else {
          dy.guard = false; dy.next = t + 45;
          if ((dy.tgt || e > gate * 0.8) && buf.length >= 8192) {
            var fr = chromaFrame(sp4 || spectrum(buf, this.sr, TG_N, TG_N * 2), this.targets);
            for (var z = 0; z < fr.length; z++) { if (fr[z]) dy.cnt[z]++; dy.found[z] = dy.cnt[z] >= 2; }
            var all = dy.found.every(Boolean);
            out.events.push({ type: 'dyad', found: dy.found.slice(), age: t - dy.t0, t: t });
            if (all) {
              var tc = this.targets.map(function (m) { return m % 12; });
              this.ring = this.mkRing(tc, t, dy.t0, e, ent, tc.slice().sort(function (x, y) { return x - y; }).join(',') === entKey ? entKey : ''); this.ring.hold = dy.t0 + CHORD_HOLD;
              this.lastClass = -1; this.dy = null;
            }
          }
        }
      }
    }
    this.ringTrack(e, ent, entKey, t, gate);
    return out;
  };

  return {
    midiToFreq: midiToFreq, freqToMidiF: freqToMidiF, midiName: midiName, pcName: pcName,
    rms: rms, yin: yin, targetEvidence: targetEvidence, spectrum: spectrum, fft: fft, chromaPresence: chromaPresence, chromaFrame: chromaFrame, Listener: Listener
  };
})();
if (typeof module !== 'undefined') module.exports = Det;
/* ==== DETECTOR END ==== */
