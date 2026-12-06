/* ==== AUDIO: piano-ish synth, meow, chime ==== */
var Snd = {
  ctx: null, master: null, failed: false, lastEnd: 0,
  ensure: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') { try { this.ctx.resume(); } catch (e) {} } return this.ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('no-audiocontext');
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
    var comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(this.ctx.destination);
    try { this.ctx.resume(); } catch (e) {}
    return this.ctx;
  },
  /* all synth calls go through safe(): never throws, tells the app once if sound is unavailable */
  safe: function (fn) {
    try { var c = this.ensure(); return fn(c); } catch (e) { if (!this.failed) { this.failed = true; if (window.App) App.toast('Sound is not working on this device, but you can still play!'); } return null; }
  },
  piano: function (midi, dur, vel, when) {
    var self = this;
    return this.safe(function (c) {
      dur = dur || 0.9; vel = vel === undefined ? 0.7 : vel;
      midi = Math.max(12, Math.min(108, +midi || 60)); dur = Math.max(0.1, Math.min(8, dur)); vel = Math.max(0.05, Math.min(1, vel)); // any piano note, C1 to E7 and beyond, never an error
      var t = c.currentTime + (when || 0), f = Det.midiToFreq(midi), lowBoost = f < 90 ? 2.2 : (f < 140 ? 1.5 : 1);
      var out = c.createGain(); var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 9 + 800);
      out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vel * 0.5, t + 0.006);
      out.gain.exponentialRampToValueAtTime(vel * 0.16, t + 0.18); out.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.25);
      out.connect(lp); lp.connect(self.master);
      [[1, 1, 'triangle'], [2, 0.42, 'sine'], [3, 0.2, 'sine'], [4, 0.09, 'sine'], [6, 0.04, 'sine']].forEach(function (p) {
        if (f * p[0] > 9000) return;
        var o = c.createOscillator(); o.type = p[2]; o.frequency.value = f * p[0] * (1 + p[0] * 0.0002);
        var g = c.createGain(); g.gain.value = p[1] * (p[0] > 1 ? lowBoost : 1); o.connect(g); g.connect(out);
        o.start(t); o.stop(t + dur + 0.3);
      });
      self.lastEnd = Math.max(self.lastEnd, performance.now() + (when || 0) * 1000 + (dur + 0.25) * 1000);
      return true;
    });
  },
  meow: function () {
    var self = this;
    return this.safe(function (c) {
      var t = c.currentTime + 0.02, base = 520 + Math.random() * 120;
      var o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.16); o.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.5);
      var o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(base * 1.005, t); o2.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.16); o2.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.5);
      var bp = c.createBiquadFilter(); bp.type = 'lowpass'; bp.Q.value = 5; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(2300, t + 0.18); bp.frequency.exponentialRampToValueAtTime(1000, t + 0.5);
      var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(self.master);
      o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.6);
      self.lastEnd = Math.max(self.lastEnd, performance.now() + 650);
      return true;
    });
  },

  /* soft metronome tick: unpitched noise burst, does NOT mute the mic (see Rhythm click filter) */
  tick: function (accent) {
    var self = this;
    return this.safe(function (c) {
      var t = c.currentTime + 0.005, n = Math.floor(c.sampleRate * 0.03), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      var src = c.createBufferSource(); src.buffer = b;
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = accent ? 2000 : 1400; bp.Q.value = 1.6;
      var g = c.createGain(); g.gain.value = accent ? 1.0 : 0.62;
      src.connect(bp); bp.connect(g); g.connect(self.master); src.start(t);
      return true;
    });
  },
  /* the big drum-cat on the "Count with Caty" level */
  drum: function () {
    var self = this;
    return this.safe(function (c) {
      var t = c.currentTime + 0.005, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.16);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g); g.connect(self.master); o.start(t); o.stop(t + 0.32);
      return true;
    });
  },
  chime: function () {
    var self = this;
    [84, 88, 91, 96].forEach(function (m, i) { self.piano(m, 0.5, 0.45, 0.05 + i * 0.12); });
  },
  busyMs: function () { return Math.max(0, this.lastEnd - performance.now()); }
};
