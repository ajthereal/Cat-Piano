/* ==== PLAY (songs) ==== */
var Play = {
  built: false, active: false, lv: null, steps: [], idx: 0, wrong: 0, finished: false, listening: false, moveOpen: false,
  timers: [], acc: [], hinted: false, sayT: 0, notesTotal: 0, doneCount: 0,
  build: function () {
    $('#s-play').innerHTML =
      '<div class="bar">' + earBtn('sm pink', ICON.back, 'data-act="map" aria-label="Back to the map"') + '<div class="ttl" id="pTitle"></div>' +
      '<div class="sp">' + MICCHIP +
      '<button class="btn sky" id="pListen">' + ICON.play + '<span>Listen first</span></button>' +
      '<button class="btn peach" id="pRestart">' + ICON.redo + '<span>Restart</span></button>' +
      '<button class="btn hold lav" id="pSkip" aria-label="Dad skip: hold">' + '<span class="fill"></span>' + ICON.paw + '<span>Skip (hold)</span></button></div></div>' +
      '<div class="beatrow" id="pBeat"></div>' +
      '<div class="staffwrap" id="pStaff"></div>' +
      '<div class="mid"><div class="catbox" id="pCatBox"></div><div class="info"><div class="say" id="pSay"></div><div class="both" id="pBoth">Both hands together!</div><div class="fishbar" id="pFish"></div>' +
      '<div class="countin" id="pCount"><div class="cnum" id="pCNum">1</div><div class="cpaw" id="pCPaw"><svg viewBox="0 0 60 60"><ellipse cx="30" cy="38" rx="17" ry="14" fill="#c9c5cc" stroke="#6b4a4a" stroke-width="3"/><circle cx="12" cy="24" r="7" fill="#c9c5cc" stroke="#6b4a4a" stroke-width="3"/><circle cx="24" cy="14" r="7" fill="#c9c5cc" stroke="#6b4a4a" stroke-width="3"/><circle cx="38" cy="14" r="7" fill="#c9c5cc" stroke="#6b4a4a" stroke-width="3"/><circle cx="49" cy="24" r="7" fill="#c9c5cc" stroke="#6b4a4a" stroke-width="3"/></svg></div></div></div></div>' +
      '<div style="position:relative;min-height:0"><div class="sleepplace">' + sleepCatSVG() + '</div><div class="kb" id="pKb" style="height:100%"></div>' +
      '<button class="drumwrap" id="pDrum" aria-label="Tap the drum"><div class="drumcatbox">' + catEl('drummer', { anim: true }) + '</div><div class="drumtop"><div class="drumhead"></div><div class="drumbody">Tap me!</div></div></button></div>';
    this.staff = new Staff($('#pStaff'));
    $('#pStaff').insertAdjacentHTML('beforeend', '<div class="rstaffhost" id="pRStaff"></div>');
    $('#pDrum').addEventListener('pointerdown', function (e) { e.preventDefault(); var d = $('#pDrum'); d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit'); Snd.drum(); Mic.ignore(250); if (Play.mode === 'time') Rhythm.notes([60], 'tap'); });
    this.kb = new KB($('#pKb'), 43, 74, { onTap: function (m) { App.tap(m); } }); this.kbKey = '43-74';
    var self = this;
    if (window.ResizeObserver) new ResizeObserver(function () { if (App.screen === 'play' && self.mode !== 'time') self.staff.resize(); }).observe($('#pStaff'));
    $('#pListen').addEventListener('click', function () { self.listen(); });
    $('#pRestart').addEventListener('click', function () { self.restart(); });
    var sk = $('#pSkip'), skT = 0;
    var cancel = function () { clearTimeout(skT); sk.classList.remove('go'); };
    sk.addEventListener('pointerdown', function (e) { e.preventDefault(); sk.classList.add('go'); clearTimeout(skT); skT = setTimeout(function () { sk.classList.remove('go'); self.skip(); }, 800); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { sk.addEventListener(n, cancel); });
    this.built = true;
  },
  open: function (id, o) {
    o = o || {};
    if (!this.built) this.build();
    this.world = o.world === 3 ? 3 : (o.world === 2 ? 2 : 1); this.mode = this.world >= 2 ? (o.mode || 'time') : 'learn'; this.ensureKb();
    if (this.built && Rhythm.state !== 'idle') Rhythm.stopAll();
    Rhythm.finished = true; Rhythm.lv = null; Rhythm.demo = false;
    this.lv = (this.world === 3 ? LEVELS3 : (this.world === 2 ? LEVELS2 : LEVELS))[id - 1]; this.stopListen(true); this.closeMove(true);
    var sc = $('#s-play'); sc.classList.toggle('rhy', this.mode === 'time'); sc.classList.toggle('tapmode', this.mode === 'time' && !!this.lv.tap);
    if (this.world >= 2) { Store.d.world = this.world; Store.save(); }
    this.staff.ts = this.world >= 2 ? this.lv.song.ts : 4;
    if (this.world >= 2) $('#pTitle').innerHTML = '<span style="color:#ff5c9a">' + id + '.</span><div style="line-height:1.1;min-width:0">' + this.lv.title + '<div style="font-size:15px;opacity:.65;font-weight:700">' + this.lv.sub + '</div></div>';
    else $('#pTitle').innerHTML = '<span style="color:#ff5c9a">' + id + '.</span> ' + this.lv.title + ' <span style="font-size:17px;opacity:.65;font-weight:700">' + this.lv.sub + '</span>';
    $('#pCatBox').innerHTML = catEl('caty', { anim: true, acc: this.lv.festive ? 'santa' : undefined });
    var old = $('.snowlayer', $('#pStaff')); if (old) old.remove();
    if (this.lv.festive) {
      var sn = '<div class="snowlayer">'; for (var i = 0; i < 16; i++) sn += '<div class="snow" style="left:' + rnd(0, 100) + '%;--d:' + rnd(5, 9) + 's;--dl:' + (-rnd(0, 8)) + 's;--dx:' + rnd(-40, 40) + 'px">' + ICON.snow + '</div>'; $('#pStaff').insertAdjacentHTML('beforeend', sn + '</div>');
    }
    this.active = true; show('play'); Mic.render();
    this.staff.setNames(Store.d.names); this.kb.setNames(Store.d.names);
    if (this.mode === 'time') {
      this.steps = []; this.idx = 0; this.finished = false; this.wrong = 0; this.hinted = false;
      $('#pBoth').classList.remove('show'); this.kb.setTarget([]);
      if (Rhythm.rs) Rhythm.rs.setNames(Store.d.names);
      var selfT = this; requestAnimationFrame(function () { Rhythm.begin(selfT.lv, { demo: !!o.demo }); Rhythm.rs.setNames(Store.d.names); selfT.syncButtons(); });
      this.syncButtons(); return;
    }
    this.syncButtons();
    this.restart(true);
    var self = this; requestAnimationFrame(function () { self.staff.resize(); self.staff.setCur(self.idx, true); });
  },
  syncButtons: function () {
    var t = this.mode === 'time';
    $('#pSkip').style.display = t ? 'none' : '';
    if (this.listening) return;
    var demo = t && Rhythm.demo && Rhythm.state !== 'idle' && !Rhythm.finished;
    $('#pListen').innerHTML = (demo ? ICON.stop : ICON.play) + '<span>' + (demo ? 'Stop' : 'Listen first') + '</span>';
  },
  restart: function (first) {
    if (this.mode === 'time') { this.closeMove(true); Celeb.hide(); Rhythm.restart(); this.syncButtons(); return; }
    this.stopListen(true); this.closeMove(true);
    this.steps = this.lv.build(); this.idx = 0; this.wrong = 0; this.finished = false; this.acc = []; this.hinted = false;
    this.notesTotal = this.steps.filter(function (s) { return s.type === 'note'; }).length; this.doneCount = 0;
    this.staff.load(this.steps); this.staff.resize();
    var f = ''; for (var i = 0; i < this.notesTotal; i++) f += '<div class="fs">' + ICON.fish + '</div>'; $('#pFish').innerHTML = f;
    this.slots = $$('.fs', $('#pFish'));
    var w = catWrap($('#pCatBox')); if (w) { w.classList.remove('happy', 'dance'); }
    this.target(true);
  },
  /* the finger chips shown on the keyboard: World 1/2 show the whole hand position, World 3 (any position) shows just the notes being played */
  hintList: function (st) {
    if (this.world === 3 || !st.pos || !POS[st.pos]) return st.notes.map(function (m, j) { return { midi: m, hand: st.hands[j], finger: st.fingers[j] }; });
    return posList(st.pos, st.hand === 'B' ? ['L', 'R'] : [st.hand]);
  },
  /* what the microphone should listen for: 1 note, a pair, or for bigger chords just the key note; nothing for "any note" steps */
  micFor: function (st) {
    if (st.anyNote) return null;
    if (st.notes.length >= 3) return [repKey(st.notes, st.hands)];
    return st.notes;
  },
  /* the on-screen keyboard: wider for the Repertoire book (its notes go beyond the old five-finger range) */
  ensureKb: function () {
    var key = this.world === 3 ? '43-79' : '43-74';
    if (this.kbKey === key) return;
    var old = $('#pKb'), fresh = old.cloneNode(false); old.parentNode.replaceChild(fresh, old);
    this.kb = new KB(fresh, this.world === 3 ? 43 : 43, this.world === 3 ? 79 : 74, { onTap: function (m) { App.tap(m); } }); this.kbKey = key;
    this.kb.setNames(Store.d.names);
  },
  cur: function () { return this.steps[this.idx]; },
  say: function (t, ms) {
    var s = $('#pSay'); s.textContent = t; s.classList.remove('pulse'); void s.offsetWidth; s.classList.add('pulse');
    clearTimeout(this.sayT); if (ms) { var self = this; this.sayT = setTimeout(function () { self.sayPrompt(); }, ms); }
  },
  sayPrompt: function () {
    var st = this.cur(); if (!st || this.finished) return;
    if (st.type === 'move') { this.say('Move your hand!'); return; }
    var prev = this.steps[this.idx - 1] && this.steps[this.idx - 1].type === 'note' ? this.steps[this.idx - 1] : null;
    if (st.anyNote) this.say('Any key you like works here!');
    else if (this.world === 3 && this.idx === 0 && this.lv.hint) this.say(this.lv.hint);
    else if (st.hand === 'B') this.say('Both hands together!');
    else if (this.world === 3) this.say(this.idx === 0 ? 'Let’s play!' : pick(['Nice and slow!', 'Follow the glow!', 'You can do it!', 'Look at the glowing key!']));
    else if (!prev || prev.hand !== st.hand || prev.pos !== st.pos) this.say(handWord(st.hand, st.pos));
    else this.say(this.idx === 0 ? 'Let’s play!' : pick(['Nice and slow!', 'Follow the glow!', 'You can do it!', 'Look at the glowing key!']));
  },
  target: function (first) {
    var st = this.cur(); if (!st) return;
    this.acc = []; this.hinted = false;
    this.staff.setCur(this.idx, first);
    if (st.type === 'move') { this.kb.setTarget([]); this.kb.setPos([]); Mic.setTargets(null); $('#pBoth').classList.remove('show'); this.say('Move your hand!'); return; }
    this.kb.setPos(this.hintList(st)); this.kb.setTarget(st.notes);
    Mic.setTargets(this.micFor(st));
    $('#pBoth').classList.toggle('show', st.hand === 'B' && !st.anyNote);
    this.sayPrompt();
  },
  /* ---- input ---- */
  notes: function (midis, src, tms, clarity) {
    if (this.mode === 'time') { if (this.active) Rhythm.notes(midis, src, tms, clarity); return; }
    if (!this.active || this.listening || this.finished) return;
    var st = this.cur(); if (!st) return;
    if (this.moveOpen) {
      var nx = this.steps[this.idx + 1];
      if (nx && midis.some(function (m) { return matchNote(m, nx.notes[0]); })) { this.closeMove(); this.idx++; this.target(); this.notes(midis, src); }
      return;
    }
    if (st.type !== 'note') return;
    var t = st.notes, self = this;
    if (st.anyNote) { this.correct(); return; }
    if (t.length >= 3) { // big chords: the key note (top right-hand note) is enough
      var kn = repKey(t, st.hands);
      if (midis.some(function (m) { return matchNote(m, kn); })) this.correct(); else this.wrongNote(midis[0]);
      return;
    }
    if (t.length === 1) {
      if (midis.some(function (m) { return matchNote(m, t[0]); })) this.correct(); else this.wrongNote(midis[0]);
      return;
    }
    if (src === 'mic') return; // two-note steps use the chroma path (dyad)
    var now = performance.now(); midis.forEach(function (m) { self.acc.push({ m: m, t: now }); });
    this.acc = this.acc.filter(function (a) { return now - a.t < 2000; });
    var found = t.map(function (tt) { return self.acc.some(function (a) { return matchNote(a.m, tt); }); });
    if (found.every(Boolean)) this.correct();
    else if (found.some(Boolean)) this.hint();
    else this.wrongNote(midis[0]);
  },
  /* a bare sound onset: counts for "any note" steps */
  attack: function (ev) {
    if (this.mode === 'time') { if (this.active) Rhythm.attack(ev); return; }
    if (!this.active || this.listening || this.finished || this.moveOpen) return;
    var st = this.cur(); if (st && st.type === 'note' && st.anyNote && performance.now() - (this.lastCorrect || 0) > 400) this.correct();
  },
  dyad: function (ev) {
    if (this.mode === 'time') { if (this.active) Rhythm.dyad(ev); return; }
    if (!this.active || this.listening || this.finished || this.moveOpen) return;
    var st = this.cur(); if (!st || st.type !== 'note' || st.notes.length !== 2) return;
    if (ev.found.every(Boolean)) this.correct();
    else if (ev.found.some(Boolean) && ev.age >= 450 && !this.hinted) this.hint();
  },
  hint: function () { this.hinted = true; this.say('Both hands together!', 2600); mood($('#pBoth'), 'bump', 600); },
  correct: function () {
    this.lastCorrect = performance.now();
    var i = this.idx, st = this.steps[i], self = this;
    this.staff.markDone(i, i % 2 ? 'fish' : 'spark');
    var w = catWrap($('#pCatBox')); mood(w, 'jump', 800); mood(w, 'happy', 1300);
    this.say(pick(['Yay!', 'Purr-fect!', 'Great!', 'Meow-velous!', 'You did it!']), 1100);
    var slot = this.slots[this.doneCount]; this.doneCount++;
    var el = this.staff.byIdx[i], from = el ? centerOf(el.querySelector('.head')) : centerOf($('#pStaff'));
    flyFish(from, slot ? centerOf(slot) : from, function () { if (slot) slot.classList.add('got'); });
    this.idx++;
    if (this.idx >= this.steps.length) { setTimeout(function () { self.finish(); }, 750); this.staff.scrollTo(this.idx - 1); this.kb.setTarget([]); Mic.setTargets(null); return; }
    var nx = this.steps[this.idx];
    if (nx.type === 'move') { this.staff.setCur(this.idx); this.kb.setTarget([]); Mic.setTargets(null); setTimeout(function () { if (self.active && !self.finished) { self.target(); self.showMove(nx); } }, 650); }
    else this.target();
  },
  wrongNote: function (m) {
    if (m === undefined) return;
    this.wrong++; this.staff.ghost(this.idx, m);
    var w = catWrap($('#pCatBox')); mood(w, 'tilt', 1300);
    this.say(pick(['Almost! Try again.', 'Hmm, try again!', 'Look at the glowing key!', 'Oops, one more time!']), 2200);
  },
  skip: function () {
    if (!this.active || this.listening || this.finished) return;
    if (this.moveOpen) { this.closeMove(); this.idx++; this.target(); return; }
    var st = this.cur(); if (st && st.type === 'note') this.correct();
  },
  /* ---- move your hand overlay ---- */
  showMove: function (st, onReady) {
    var both = st.hand === 'B', P = POS[st.pos], first = both ? P.L[0] : P[st.hand][0], last = both ? P.R[4] : P[st.hand][4], letter = Det.pcName(first);
    var txt = both ? 'Right hand: thumb (1) on ' + Det.pcName(P.R[0]) + '. Left hand: pinky (5) on ' + Det.pcName(P.L[0]) + '.' : (st.hand === 'R' ? 'Right hand: thumb (1) on ' + letter : 'Left hand: pinky (5) on ' + letter);
    var ov = $('#ovMove'); this.moveOpen = true;
    ov.innerHTML = '<div class="ovcard"><h2>' + (both ? 'Move your hands!' : 'Move your hand!') + '</h2><div class="mvrow">' + catEl('caty', { anim: true, cls: 'happy' }) + '<div><p style="font-size:28px">' + txt + '</p>' + (onReady ? '<p style="font-size:20px;opacity:.75;margin-top:6px">Then we count in again.</p>' : '') + '</div></div><div class="kb mini minikb' + (both ? ' wide' : '') + '" id="mvKb" style="margin-top:34px"></div><div class="btns"><button class="btn mint" id="mvReady" style="min-width:200px;font-size:24px">I’m ready!</button></div></div>';
    ov.classList.add('show');
    var k = new KB($('#mvKb'), first - (both ? 2 : 5), last + (both ? 2 : 5)); k.setPos(posList(st.pos, both ? ['L', 'R'] : [st.hand])); var tg = both ? [P.L[0], P.R[0]] : [first]; k.setTarget(tg);
    tg.forEach(function (m) { var tk = k.keys[m]; if (tk) tk.insertAdjacentHTML('beforeend', '<div class="parrow" style="position:absolute;left:50%;top:-52px;margin-left:-16px;width:32px;color:#ff5c9a;animation:bobble 1s infinite;z-index:6"><svg viewBox="0 0 32 40"><path d="M16 38 L3 20 H11 V2 H21 V20 H29Z" fill="currentColor" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></div>'); });
    $('#mvReady').addEventListener('click', function () { if (onReady) onReady(); else { Play.closeMove(); Play.idx++; Play.target(); } });
    Mic.setTargets(null);
  },
  closeMove: function (quiet) { this.moveOpen = false; var ov = $('#ovMove'); ov.classList.remove('show'); ov.innerHTML = ''; },
  /* ---- listen first ---- */
  listen: function () {
    if (this.mode === 'time') { if (Rhythm.demo && Rhythm.state !== 'idle') Rhythm.restart(); else Rhythm.begin(Rhythm.lv, { demo: true }); this.syncButtons(); return; }
    if (this.listening) { this.stopListen(); return; }
    if (this.finished) return;
    var self = this, t = 0, beat = 560, steps = this.steps;
    this.listening = true; this.closeMove(true);
    $('#pListen').innerHTML = ICON.stop + '<span>Stop</span>'; $('#pSkip').disabled = true; $('#pRestart').disabled = true;
    this.say('Listen to me play!'); this.kb.setPos([]);
    var w = catWrap($('#pCatBox')); mood(w, 'happy', 0);
    Snd.ensure();
    steps.forEach(function (st, i) {
      var at = t;
      self.timers.push(setTimeout(function () {
        self.staff.setCur(i);
        if (st.type === 'move') { self.say('Move your hand!'); self.kb.setTarget([]); return; }
        self.kb.setPos(self.hintList(st)); self.kb.setTarget(st.notes);
        st.notes.forEach(function (m) { Snd.piano(m, Math.max(0.5, st.dur * beat / 1000 * 0.95), 0.7); });
        mood(catWrap($('#pCatBox')), 'jump', 600);
      }, at));
      t += st.type === 'move' ? 1100 : st.dur * beat;
    });
    Mic.ignore(t + 800);
    this.timers.push(setTimeout(function () { self.stopListen(); }, t + 300));
  },
  stopListen: function (silent) {
    this.timers.forEach(clearTimeout); this.timers = [];
    if (!this.listening) return;
    this.listening = false; Mic.ignore(500);
    var w = catWrap($('#pCatBox')); if (w) w.classList.remove('happy');
    $('#pListen').innerHTML = ICON.play + '<span>Listen first</span>'; $('#pSkip').disabled = false; $('#pRestart').disabled = false;
    if (!silent) this.target();
  },
  /* ---- finish ---- */
  finish: function () {
    if (this.finished) return; this.finished = true;
    if (this.world >= 2) {
      var lv2 = this.lv, tp = lv2.tap, wd2 = this.world, nx2 = this.world === 3 ? LEVELS3[lv2.id] : null;
      var b2 = [{ label: 'Play in time', cls: 'mint', fn: function () { Play.open(lv2.id, { world: wd2, mode: 'time' }); } }, { label: 'Learn again', cls: 'pink', fn: function () { Play.restart(); } }];
      if (nx2) b2.push({ label: 'Next song', cls: 'sky', fn: function () { MapScr.pick(nx2); } });
      b2.push({ label: 'Map', cls: 'butter', fn: function () { MapScr.open(); } });
      Celeb.show({ title: pick(['Great notes, Jasmine!', 'Meow-velous!', 'You know the notes!']), festive: lv2.festive, line: 'Now try it in time. Count with Caty!', buttons: b2 });
      var w2 = catWrap($('#pCatBox')); mood(w2, 'dance', 0); mood(w2, 'happy', 0); return;
    }
    var s = stars(this.wrong), id = this.lv.id, first = !levelStars(id), self = this;
    if (s > levelStars(id)) Store.d.stars[id] = s; Store.save();
    var unl = first ? unlockNext() : null, nextLv = LEVELS[id], lv = this.lv;
    var btns = [{ label: 'Play again', cls: 'pink', fn: function () { self.restart(); } }];
    if (nextLv) btns.push({ label: 'Next song', cls: 'mint', fn: function () { Play.open(nextLv.id); } });
    btns.push({ label: 'Map', cls: 'butter', fn: function () { MapScr.open(); } });
    Celeb.show({ title: pick(['Great job, Jasmine!', 'Meow-velous!', 'Purr-fect playing!']), stars: s, cat: unl, festive: lv.festive, buttons: btns,
      line: s === 3 ? 'Three stars!' : (s === 2 ? 'Two stars!' : 'Good job!') });
    var w = catWrap($('#pCatBox')); mood(w, 'dance', 0); mood(w, 'happy', 0);
  },
  leave: function () { this.active = false; Rhythm.stopAll(); Rhythm.finished = true; this.stopListen(true); this.closeMove(true); Mic.setTargets(null); Celeb.hide(); }
};

/* ==== FEED THE KITTIES ==== */
var Feed = {
  built: false, n: 0, wrong: 0, kwrong: 0, total: 10, target: null, waiting: false, last: 0, yawnT: 0, cfg: null, running: false, kit: null,
  build: function () {
    $('#s-feed').innerHTML =
      '<div class="bar">' + earBtn('sm pink', ICON.back, 'data-act="home" aria-label="Back"') + '<div class="ttl">Feed the Kitties</div><div class="sp"><div class="counter" id="fCount" style="display:none"></div>' + MICCHIP + '</div></div>' +
      '<div id="fSetup" class="setup card"></div>' +
      '<div id="fGame" style="display:none;flex:1;min-height:0;flex-direction:column;gap:10px"><div class="stage" id="fStage"><div class="ground"></div></div><div class="kb" id="fKb" style="height:34%;flex:none;min-height:150px"></div></div>';
    this.kb = new KB($('#fKb'), 43, 74, { onTap: function (m) { App.tap(m); } });
    this.built = true;
  },
  open: function () {
    if (!this.built) this.build();
    this.running = false; clearTimeout(this.yawnT);
    this.cfg = this.cfg || { pos: Store.d.feed.pos, hand: Store.d.feed.hand };
    this.setup(); show('feed'); Mic.render();
  },
  setup: function () {
    var c = this.cfg, self = this;
    $('#fGame').style.display = 'none'; $('#fSetup').style.display = 'flex'; $('#fCount').style.display = 'none';
    var opt = function (grp, val, lab) { return '<button class="btn pick ' + (c[grp] === val ? 'sel' : 'white') + '" data-g="' + grp + '" data-v="' + val + '">' + lab + '</button>'; };
    $('#fSetup').innerHTML = '<div style="width:150px;height:187px">' + catEl('ginger', { anim: true }) + '</div><h2>Hungry kitties are coming!</h2><div class="lab">Where are your fingers?</div><div class="pickrow">' + opt('pos', 'C', 'C position') + opt('pos', 'G', 'G position') + '</div><div class="lab">Which hand?</div><div class="pickrow">' + opt('hand', 'R', 'Right hand') + opt('hand', 'L', 'Left hand') + opt('hand', 'B', 'Both hands') + '</div><button class="btn mint" id="fStart" style="font-size:26px;min-height:64px;min-width:220px">' + ICON.fish + 'Start!</button>';
    $$('.pick', $('#fSetup')).forEach(function (b) { b.addEventListener('click', function () { c[b.getAttribute('data-g')] = b.getAttribute('data-v'); Store.d.feed = { pos: c.pos, hand: c.hand }; Store.save(); self.setup(); }); });
    $('#fStart').addEventListener('click', function () { self.start(); });
  },
  start: function () {
    this.n = 0; this.wrong = 0; this.running = true; this.last = 0;
    $('#fSetup').style.display = 'none'; $('#fGame').style.display = 'flex'; $('#fCount').style.display = '';
    var hands = this.cfg.hand === 'B' ? ['L', 'R'] : [this.cfg.hand];
    this.kb.setPos(posList(this.cfg.pos, hands)); this.kb.setNames(Store.d.names);
    this.next();
  },
  next: function () {
    var self = this, hand = this.cfg.hand === 'B' ? pick(['L', 'R']) : this.cfg.hand, set = POS[this.cfg.pos][hand], m;
    do { m = pick(set); } while (m === this.last && set.length > 1); this.last = m;
    this.target = { midi: m, hand: hand }; this.kwrong = 0; this.waiting = false;
    $('#fCount').textContent = (this.n + 1) + ' / ' + this.total;
    var st = $('#fStage'); $$('.kitwrap,.notecard', st).forEach(function (n) { n.remove(); });
    var spec = pick(CATS);
    st.insertAdjacentHTML('beforeend', '<div class="notecard" id="fCard">' + miniStaffSVG(m, hand, { finger: null }) + '</div><div class="kitwrap in" id="fKit">' + catEl(spec.id, { anim: true }) + '</div>');
    this.kit = $('#fKit'); this.kb.setTarget([]);
    setTimeout(function () { if (self.running) { self.waiting = true; $('#fKit').classList.remove('in'); } }, 1250);
    clearTimeout(this.yawnT); this.scheduleYawn();
  },
  scheduleYawn: function () {
    var self = this; clearTimeout(this.yawnT);
    this.yawnT = setTimeout(function () {
      if (!self.running || !self.waiting) return;
      var w = catWrap(self.kit); mood(w, 'yawn', 1600); self.kb.setTarget([self.target.midi]);
      self.scheduleYawn();
    }, 9000);
  },
  notes: function (midis) {
    if (!this.running || !this.waiting) return;
    var t = this.target, self = this;
    if (midis.some(function (m) { return matchNote(m, t.midi); })) this.feed();
    else {
      this.wrong++; this.kwrong++;
      var w = catWrap(this.kit); mood(w, 'tilt', 1300);
      var svg = $('#fCard svg'); if (svg) { svg.insertAdjacentHTML('beforeend', '<g class="ghost" transform="translate(236 0)"><g class="np G">' + noteMarkup(midis[0], midis[0] >= 60 ? 'R' : 'L', { ghost: true, dur: 1 }) + '</g></g>'); setTimeout(function () { var g = $('#fCard .ghost'); if (g) g.remove(); }, 1500); }
      if (this.kwrong >= 3) this.kb.setTarget([t.midi]);
    }
  },
  feed: function () {
    var self = this, kit = this.kit; this.waiting = false; clearTimeout(this.yawnT);
    var key = this.kb.keys[this.target.midi], from = key ? centerOf(key) : { x: innerWidth / 2, y: innerHeight - 60 };
    this.kb.setTarget([]);
    var w = catWrap(kit), to = centerOf(w);
    flyFish(from, { x: to.x, y: to.y + 10 }, function () {
      mood(w, 'happy', 2000); mood(w, 'jump', 800); spawnHearts(to.x, to.y - 30, 6); Snd.meow(); Mic.ignore(900);
      setTimeout(function () {
        kit.classList.add('out'); self.n++;
        setTimeout(function () { if (!self.running) return; if (self.n >= self.total) self.finish(); else self.next(); }, 1000);
      }, 1100);
    });
  },
  finish: function () {
    this.running = false; var s = stars(this.wrong), unl = s >= 2 ? unlockNext() : null, self = this;
    Celeb.show({ title: 'All fed! Good kitties!', stars: s, cat: unl, buttons: [{ label: 'Feed more', cls: 'pink', fn: function () { self.setup(); } }, { label: 'Home', cls: 'butter', fn: function () { Home.open(); } }], line: 'You fed ' + this.total + ' kitties!' });
  },
  leave: function () { this.running = false; clearTimeout(this.yawnT); Celeb.hide(); }
};

/* ==== KITTEN CHOIR ==== */
var Choir = {
  built: false, singers: [],
  build: function () {
    $('#s-choir').innerHTML =
      '<div class="bar">' + earBtn('sm pink', ICON.back, 'data-act="home" aria-label="Back"') + '<div class="ttl">Kitten Choir</div><div class="sp">' + MICCHIP + '</div></div>' +
      '<div class="choirstage" id="cStage"><div class="spot" style="left:6%"></div><div class="spot" style="left:60%;animation-delay:-2s"></div><div class="floor"></div><div class="hint" id="cHint">Play any note and a kitten will sing along!</div><div class="choircard" id="cCard" style="display:none"></div></div>' +
      '<div class="kb" id="cKb" style="height:30%;flex:none;min-height:140px"></div>';
    this.kb = new KB($('#cKb'), 43, 74, { onTap: function (m) { App.tap(m); } }); this.kb.setNames(true);
    this.built = true;
  },
  open: function () { if (!this.built) this.build(); show('choir'); Mic.render(); Mic.setTargets(null); },
  notes: function (midis) {
    var self = this, st = $('#cStage'); $('#cHint').style.display = 'none';
    midis.forEach(function (m) {
      var x = Math.max(0, Math.min(1, (m - 43) / 31)), h = 215 - x * 130, w = h * 0.8, spec = CATS[(m - 43) % CATS.length];
      var el = document.createElement('div'); el.className = 'singer';
      el.style.cssText = 'left:calc(' + (7 + x * 78) + '% - ' + (w / 2) + 'px);bottom:' + (14 + Math.random() * 9) + '%;width:' + w + 'px;height:' + h + 'px';
      el.innerHTML = '<div class="lbl">' + Det.midiName(m) + '</div>' + catEl(spec.id, { cls: 'sing dance', style: 'animation-duration:' + rnd(.4, .6) + 's' });
      st.appendChild(el); self.singers.push(el);
      while (self.singers.length > 7) { var o = self.singers.shift(); o.classList.add('out'); (function (e) { setTimeout(function () { e.remove(); }, 600); })(o); }
      setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); var i = self.singers.indexOf(el); if (i >= 0) self.singers.splice(i, 1); }, 600); }, 4200);
      var c = $('#cCard'); c.style.display = 'block'; c.innerHTML = miniStaffSVG(m, m >= 60 ? 'R' : 'L', {});
    });
  },
  leave: function () { this.singers.forEach(function (e) { e.remove(); }); this.singers = []; }
};

/* ==== ROUTING / INIT ==== */
App.keyFlash = function (m) {
  var k = App.screen === 'play' ? Play.kb : (App.screen === 'feed' ? Feed.kb : (App.screen === 'choir' ? Choir.kb : null));
  if (k) k.flash(m);
};
App.notes = function (midis, src, tms, clarity) {
  if (Tune.active) { Tune.onset(src, tms || performance.now()); return; }
  if (App.screen === 'play') Play.notes(midis, src, tms, clarity);
  else if (App.screen === 'feed') Feed.notes(midis, src);
  else if (App.screen === 'choir') Choir.notes(midis, src);
};
App.dyad = function (ev) { if (App.screen === 'play') Play.dyad(ev); };
App.attack = function (ev) { if (App.screen === 'play') Play.attack(ev); };
App.tap = function (m) {
  Snd.piano(m, 0.35, 0.65); Mic.ignore(300);
  App.notes([m], 'tap');
};
window.__rhythmClock = function () { return Rhythm.clock(); };
window.__feedNote = function (x, src) {
  var arr = Array.isArray(x) ? x : [x];
  if (App.screen === 'play' && Play.cur() && Play.cur().notes && Play.cur().notes.length === 2 && arr.length === 2 && arr.every(function (m) { return typeof m === 'number'; })) { Play.notes(arr, 'test'); return; }
  App.notes(arr, src || 'test');
};
function leaveCurrent() { if (App.screen === 'play') Play.leave(); if (App.screen === 'feed') Feed.leave(); if (App.screen === 'choir') Choir.leave(); }
function nav(name) {
  leaveCurrent(); Celeb.hide();
  if (name === 'home') Home.open(); else if (name === 'map') MapScr.open(); else if (name === 'feed') Feed.open(); else if (name === 'choir') Choir.open(); else if (name === 'coll') Coll.open();
}
document.addEventListener('click', function (e) {
  var a = e.target.closest ? e.target.closest('[data-act]') : null; if (!a) return;
  var act = a.getAttribute('data-act');
  Wake.req();
  if (act === 'mic') { if (Mic.state === 'on' && a.classList.contains('micchip')) Settings.open(); else if (Mic.state !== 'ask') { Mic.state = Mic.state === 'err' ? 'off' : Mic.state; Mic.start(); } }
  else if (act === 'settings') Settings.open();
  else nav(act);
});
(function init() {
  Store.load();
  $('#app').innerHTML = '<section class="screen" id="s-home"></section><section class="screen" id="s-map"></section><section class="screen" id="s-play"></section><section class="screen" id="s-feed"></section><section class="screen" id="s-choir"></section><section class="screen" id="s-coll"></section>';
  Home.build(); MapScr.build(); Coll.build(); Play.build(); Feed.build(); Choir.build();
  var orig = Mic.render; Mic.render = function () { orig.call(Mic); if (typeof Settings !== 'undefined') Settings.sync(); };
  Mic.render();
  window.addEventListener('resize', function () { if (App.screen === 'map') MapScr.render(); if (App.screen === 'play') Play.staff.resize(); });
  Home.open();
})();
