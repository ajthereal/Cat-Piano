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
  function chromaPresence(buf, sr, targets) {
    var sp = spectrum(buf, sr);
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
  Listener.prototype.setTargets = function (t) { this.targets = (t && t.length === 2) ? t.slice() : null; };

  // buf: Float32Array of the most recent samples (>= 4096, ideally 8192); t: ms timestamp
  Listener.prototype.analyze = function (buf, t) {
    var out = { events: [], rms: 0, live: null };
    var e = rms(buf, 1024), hf = hfRms(buf, 1024), gate = this.gate;
    out.rms = e;
    if (this.adaptive) { this.updateFloor(e, t, t < this.lockUntil); gate = this.curGate(); out.gate = gate; out.floor = this.floor; }
    if (this.valley === null) { this.valley = e; this.hfValley = hf; this.prevE = e; }
    var locked = t < this.lockUntil;
    if (this.wasLocked && !locked) { this.valley = e; this.hfValley = hf; }
    this.wasLocked = locked;

    var onset = false;
    if (!locked && e > gate && e > this.prevE * 1.04) {
      var rr = e > this.valley * 1.6 && (e - this.valley) > gate * 0.5;
      var hr = e > this.valley * 1.12 && hf > this.hfValley * 1.9 && (e - this.valley) > gate * 0.3;
      var sh = e > this.valley * 1.18 && e > this.prevE * 1.12 && (e - this.valley) > gate * 0.5;
      if (rr || hr || sh) onset = true;
    }
    if (onset) {
      out.events.push({ type: 'attack', t: t });
      this.pending = { t0: t, via: 'bb' };
      this.lockUntil = t + 130; this.noteHold = t + 1500;
      if (this.targets) this.dy = { t0: t, next: t + 200 };
      this.cand = -1; this.candN = 0;
    } else if (!locked) {
      if (e < this.valley) this.valley = e; else this.valley += (e - this.valley) * 0.03;
      if (hf < this.hfValley) this.hfValley = hf; else this.hfValley += (hf - this.hfValley) * 0.03;
    }
    this.prevE = e;

    if (e < gate * 0.7) {
      this.quiet++;
      if (this.quiet >= 4) { this.lastClass = -1; this.cand = -1; this.candN = 0; }
    } else this.quiet = 0;

    // adaptive: target-aware onset (expected single note): sudden rise of its fundamental + 3 harmonics
    var ent = null;
    if (this.adaptive && this.exp && buf.length >= 4096 && !this.calMode) {
      var sp4 = spectrum(buf, this.sr, TG_N, TG_N * 2), v = targetEnergy(sp4, this.exp[0]);
      this.etH.push({ t: t, v: v }); if (this.etH.length > 120) this.etH.shift();
      if (!onset && !locked && !this.pending && this.etH.length > 14 && t - this.lastAccept > 250) {
        var vals = [], base = 1e9, k;
        for (k = 0; k < this.etH.length; k++) { vals.push(this.etH[k].v); var dt = t - this.etH[k].t; if (dt >= 40 && dt <= 300 && this.etH[k].v < base) base = this.etH[k].v; }
        var nfE = Math.max(pctl(vals, 0.1), 1e-6);
        var ratio = TG_R + 0.8 * this.loud, marg = TG_M + 4 * this.loud;
        if (base < 1e8 && v > base * ratio && (v - base) > marg * nfE) {
          out.events.push({ type: 'tgtonset', t: t });
          this.pending = { t0: t, via: 'tgt', pre: base };
          this.lockUntil = t + 130; this.noteHold = t + 1500; this.cand = -1; this.candN = 0;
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
      if (acc >= 0) {
        if (this.pending.via === 'tgt') out.events.push({ type: 'attack', t: this.pending.t0 });
        out.events.push({ type: 'note', midi: acc, freq: midiToFreq(acc), clarity: r ? r.clarity : 0, t: t, t0: this.pending.t0, why: why });
        this.lastClass = acc % 12; this.pending = null; this.cand = -1; this.candN = 0; this.lastAccept = t;
      } else if (mm >= 0 && this.pending.last !== mm) { this.pending.last = mm; }
      else if (mm >= 0) {
        var m = mm;
        if (this.pending.via === 'tgt') out.events.push({ type: 'attack', t: this.pending.t0 });
        out.events.push({ type: 'note', midi: m, freq: r.freq, clarity: r.clarity, t: t, t0: this.pending.t0, why: 'attack' });
        this.lastClass = m % 12; this.pending = null; this.cand = -1; this.candN = 0; this.lastAccept = t;
      } else if (t - this.pending.t0 > 500) this.pending = null;
    } else if (!this.pending && !locked && r && r.clarity >= 0.92 && e > gate * 2) {
      // pitch moved to a new stable note without a fresh amplitude jump (legato)
      var cls = Math.round(r.midiF) % 12;
      if (cls === this.cand) this.candN++; else { this.cand = cls; this.candN = 1; }
      if (cls !== this.lastClass) {
        var rel = this.lastClass < 0 ? -1 : ((cls - this.lastClass + 12) % 12);
        var suspect = rel === 0 || rel === 7 || rel === 4 || rel === 10;
        var need = this.lastClass < 0 ? 6 : (suspect ? 12 : 6);
        if (this.candN >= need) {
          var m2 = Math.round(r.midiF);
          out.events.push({ type: 'note', midi: m2, freq: r.freq, clarity: r.clarity, t: t, t0: t, why: 'change' });
          this.lastClass = cls; this.candN = 0;
        }
      }
    }

    // two-note evaluation
    if (this.dy && this.targets) {
      if (t > this.dy.t0 + 1800) this.dy = null;
      else if (t >= this.dy.next) {
        this.dy.next = t + 100;
        if (e > gate * 0.8 && buf.length >= 8192) {
          out.events.push({ type: 'dyad', found: chromaPresence(buf, this.sr, this.targets), age: t - this.dy.t0, t: t });
        }
      }
    }
    return out;
  };

  return {
    midiToFreq: midiToFreq, freqToMidiF: freqToMidiF, midiName: midiName, pcName: pcName,
    rms: rms, yin: yin, targetEvidence: targetEvidence, spectrum: spectrum, fft: fft, chromaPresence: chromaPresence, Listener: Listener
  };
})();
if (typeof module !== 'undefined') module.exports = Det;
/* ==== DETECTOR END ==== */
