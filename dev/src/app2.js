/* ==== SCREENS ==== */
var EAR = function (side) { return '<svg class="ear ' + side + '" viewBox="0 0 46 30"><path class="f" d="M3 32 L9 4 Q11 0 15 3 L42 32 Z"/><path class="in" d="M12 28 L13.5 11 L28 28Z"/><path class="s" d="M3 32 L9 4 Q11 0 15 3 L42 32"/></svg>'; };
function earBtn(cls, inner, attrs) { return '<button class="earbtn ' + cls + '" ' + (attrs || '') + '>' + EAR('l') + EAR('r') + inner + '</button>'; }
var MICCHIP = '<button class="chip micchip" data-act="mic"><span class="dot"></span><span class="mt"></span><span class="meter"><i></i><i></i><i></i><i></i><i></i></span></button>';
function mood(el, cls, ms) {
  if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  clearTimeout(el['_t' + cls]); if (ms) el['_t' + cls] = setTimeout(function () { el.classList.remove(cls); }, ms);
}
function catWrap(root) { return root && root.querySelector('.catwrap'); }
function show(name, o) {
  o = o || {};
  var prev = $('.screen.active'); if (prev) prev.classList.remove('active', 'enter', 'pop', 'back');
  var s = $('#s-' + name); s.classList.add('active'); void s.offsetWidth;
  s.classList.add(o.pop ? 'pop' : 'enter'); if (o.back) s.classList.add('back');
  App.screen = name; addPeekers(name);
}
function levelStars(id) { return Store.d.stars[id] || 0; }
function starsHTML(n, cls) { var h = ''; for (var i = 0; i < 3; i++) h += '<span class="' + (cls || '') + '" style="color:' + (i < n ? '#ffc928' : '#e2d3c0') + '">' + ICON.star + '</span>'; return h; }

/* ---------------- HOME ---------------- */
var Home = {
  build: function () {
    $('#s-home').innerHTML =
      '<button class="btn white round gearbtn" data-act="settings" aria-label="Dad settings">' + ICON.gear + '</button>' +
      '<div class="hero"><div class="bubble">Hi Jasmine!</div>' + catEl('caty', { anim: true, cls: 'wave' }) + '</div>' +
      '<div class="menu"><h1>Hi <span>Jasmine!</span></h1><div class="grid4">' +
      earBtn('pink', '<div class="big">' + catSVG(CAT_BY.caty, { view: 'head' }) + '</div>Songs', 'data-act="map" style="--bg:#ffd1e1"') +
      earBtn('mint', '<div class="big">' + catSVG(CAT_BY.ginger, { view: 'head' }) + '</div>Feed the Kitties', 'data-act="feed" style="--bg:#c9f0dd"') +
      earBtn('butter', '<div class="big">' + catSVG(CAT_BY.luna, { view: 'head', cls: 'sing' }) + '</div>Kitten Choir', 'data-act="choir" style="--bg:#ffe9a6"') +
      earBtn('sky', '<div class="big">' + catSVG(CAT_BY.snowball, { view: 'head' }) + '</div>Cat Collection', 'data-act="coll" style="--bg:#d3e8ff"') +
      '</div><div class="homestat"><button class="btn peach" id="homeEars" data-act="mic">' + ICON.mic + '<span>Turn on Caty’s ears</span></button>' + MICCHIP + '</div></div>' +
      '<div class="sleepcorner">' + sleepCatSVG() + '</div>';
    $('#s-home .catwrap').style.cssText = 'height:92%;aspect-ratio:200/250';
  },
  open: function () { show('home', { pop: true }); Mic.render(); }
};

/* ---------------- MAP ---------------- */
var MapScr = {
  raf: 0, walkers: [],
  badge: ['R', 'R', 'L', 'R+L', 'R', 'R+L', 'R', 'R+L', 'R', 'R+L', 'R', 'R', 'L', 'R+L'],
  build: function () {
    $('#s-map').innerHTML = '<div class="bar">' + earBtn('sm pink', ICON.back, 'data-act="home" aria-label="Back"') + '<div class="wtabs" id="wTabs"><button class="wtab" data-w="1"><b>World 1</b><small>Cat Town</small></button><button class="wtab" data-w="2"><b>World 2</b><small>Rhythm Road</small></button><button class="wtab" data-w="3"><b>Repertoire</b><small>My Book</small></button></div><div class="sp">' + MICCHIP + '<button class="btn white round" data-act="settings" aria-label="Dad settings">' + ICON.gear + '</button></div></div><div class="mapbox" id="mapbox"></div>';
    $$('.wtab', $('#wTabs')).forEach(function (b) { b.addEventListener('click', function () { var w = +b.getAttribute('data-w'); if (Store.d.world === w) return; Store.d.world = w; Store.save(); MapScr.render(); }); });
  },
  pick: function (lv) { Store.d.world = lv.world === 3 ? 3 : 2; Store.save(); this.open(); LevelPick.open(lv); },
  layout: function () {
    var port = window.innerHeight > window.innerWidth, pts = [], i;
    var W = port ? 760 : 1100, H = port ? 1100 : 650;
    var cols = port ? 3 : 5, rows = port ? 5 : 3, mx = port ? 140 : 130, rowGap = port ? 212 : 196, y0 = port ? 118 : 118;
    var dx = (W - 2 * mx) / (cols - 1), n = 14, r, c;
    for (i = 0; i < n; i++) { r = Math.floor(i / cols); c = i % cols; if (r % 2) c = cols - 1 - c; pts.push({ x: mx + c * dx, y: y0 + r * rowGap }); }
    // path through points with turn points at row ends
    var path = [], k;
    for (r = 0; r < rows; r++) {
      var row = pts.slice(r * cols, Math.min(n, (r + 1) * cols)); row.forEach(function (p) { path.push(p); });
      if (r < rows - 1 && (r + 1) * cols < n) { var last = row[row.length - 1]; path.push({ x: last.x + (r % 2 ? -1 : 1) * (port ? 78 : 86), y: last.y + rowGap / 2 }); }
    }
    return { pts: pts, path: path, W: W, H: H };
  },
  pathD: function (p) {
    var d = 'M' + p[0].x + ' ' + p[0].y;
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      d += ' C' + (p1.x + (p2.x - p0.x) / 6) + ' ' + (p1.y + (p2.y - p0.y) / 6) + ' ' + (p2.x - (p3.x - p1.x) / 6) + ' ' + (p2.y - (p3.y - p1.y) / 6) + ' ' + p2.x + ' ' + p2.y;
    }
    return d;
  },
  house: function (i, lv, p, next) {
    var cols = ['#ffd1e1', '#c9f0dd', '#ffe9a6', '#d3e8ff', '#ffd9c2', '#e4d9ff', '#ffc9c9', '#d9f0b8'], col = cols[i % cols.length];
    var st = levelStars(lv.id), words = lv.title.split(' '), l1 = lv.title, l2 = '';
    if (lv.title.length > 14 && words.length > 1) { var best = 99, bi = 1; for (var k = 1; k < words.length; k++) { var df = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (df < best) { best = df; bi = k; } } l1 = words.slice(0, bi).join(' '); l2 = words.slice(bi).join(' '); }
    var s = '<g class="stop' + (next ? ' next' : '') + '" data-lv="' + lv.id + '" transform="translate(' + p.x + ' ' + p.y + ')">';
    s += '<rect x="-70" y="-80" width="140" height="190" fill="transparent"/>';
    s += '<g class="hs"><ellipse cx="0" cy="48" rx="62" ry="12" fill="rgba(60,90,50,.18)"/>';
    s += '<path d="M-46 -30 L-42 -66 Q-41 -70 -37 -67 L-12 -34 Z M46 -30 L42 -66 Q41 -70 37 -67 L12 -34 Z" fill="' + col + '" stroke="#6b4a4a" stroke-width="3.5" stroke-linejoin="round"/>';
    s += '<path d="M-38 -40 L-37 -59 L-22 -42Z M38 -40 L37 -59 L22 -42Z" fill="#ffb3c6"/>';
    s += '<rect x="-48" y="-36" width="96" height="82" rx="26" fill="' + col + '" stroke="#6b4a4a" stroke-width="3.5"/>';
    s += '<circle cx="-22" cy="-12" r="11" fill="#fff6c9" stroke="#6b4a4a" stroke-width="3"/><circle cx="22" cy="-12" r="11" fill="#fff6c9" stroke="#6b4a4a" stroke-width="3"/><ellipse cx="-20" cy="-11" rx="4.5" ry="7" fill="#3a2a2a"/><ellipse cx="24" cy="-11" rx="4.5" ry="7" fill="#3a2a2a"/>';
    s += '<path d="M-6 4 h12 l-6 7z" fill="#ff8fa8" stroke="#ff8fa8" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="M-14 46 V30 Q0 14 14 30 V46Z" fill="#8a5a4a" stroke="#6b4a4a" stroke-width="3" stroke-linejoin="round"/>';
    s += '<path d="M-52 -2 l-22 -5 M-52 6 l-22 4 M52 -2 l22 -5 M52 6 l22 4" stroke="#6b4a4a" stroke-width="2.4" stroke-linecap="round"/>';
    if (lv.festive) s += '<path d="M-44 -34 Q-10 -80 22 -60 Q40 -50 44 -34 Z" fill="#e8453c" stroke="#6b4a4a" stroke-width="3"/><rect x="-48" y="-40" width="96" height="14" rx="7" fill="#fff" stroke="#6b4a4a" stroke-width="3"/><circle cx="24" cy="-62" r="8" fill="#fff" stroke="#6b4a4a" stroke-width="2.5"/>';
    s += '</g>';
    s += '<g transform="translate(40 -56)"><circle r="19" fill="#ff5c9a" stroke="#fff" stroke-width="3.5"/><text class="num" text-anchor="middle" y="7">' + lv.id + '</text></g>';
    var b = this.badge[i];
    s += '<g transform="translate(-40 -58)"><rect x="-' + (b.length > 1 ? 24 : 14) + '" y="-13" width="' + (b.length > 1 ? 48 : 28) + '" height="26" rx="13" fill="' + (b === 'L' ? '#3d9bff' : (b === 'R' ? '#ff5c9a' : '#8a6bd6')) + '" stroke="#fff" stroke-width="3"/><text text-anchor="middle" y="6" style="fill:#fff;font-size:15px">' + b + '</text></g>';
    for (var j = 0; j < 3; j++) s += '<g transform="translate(' + (-30 + j * 30) + ' 66) scale(.62)"><path d="M0 -17 l5 11.5 12.5 1.2 -9.4 8.4 2.8 12.4 L0 10 -10.9 16.5 l2.8 -12.4 -9.4 -8.4 L-5 -5.5z" fill="' + (j < st ? '#ffc928' : '#efe2cf') + '" stroke="' + (j < st ? '#e3a100' : '#cdb99f') + '" stroke-width="3" stroke-linejoin="round"/></g>';
    s += '<text text-anchor="middle" y="' + (l2 ? 90 : 96) + '" style="font-size:18.5px">' + l1 + '</text>' + (l2 ? '<text text-anchor="middle" y="110" style="font-size:18.5px">' + l2 + '</text>' : '');
    return s + '</g>';
  },
  render: function () {
    var w = Store.d.world === 3 ? 3 : (Store.d.world === 2 ? 2 : 1); $$('.wtab', $('#wTabs')).forEach(function (b) { b.classList.toggle('sel', +b.getAttribute('data-w') === w); });
    var mb = $('#mapbox'); if (mb) mb.classList.toggle('rep', w === 3);
    if (w === 3) this.render3(); else if (w === 2) this.render2(); else this.render1();
  },
  /* World 3: a plain, pretty list of song cards (no map) */
  render3: function () {
    var box = $('#mapbox'); if (!box) return; cancelAnimationFrame(this.raf); this.walkers = [];
    var done = Store.d.stars3 || {}, nextId = 0, h = '', q;
    for (q = 0; q < LEVELS3.length; q++) if (!done[LEVELS3[q].id]) { nextId = LEVELS3[q].id; break; }
    LEVELS3.forEach(function (lv) {
      var st = done[lv.id] || 0, cid = CAT_BY[lv.cat] ? lv.cat : 'caty';
      h += '<button class="repcard' + (lv.id === nextId ? ' next' : '') + '" data-lv="' + lv.id + '"><div class="rnum">' + lv.id + '</div><div class="rcat">' + catEl(cid, { anim: true }) + '</div><div class="rtxt"><div class="rtt">' + lv.title + '</div><div class="rsub">' + lv.sub + '</div><div class="rpage">' + lv.page + '</div><div class="rstars">' + starsHTML(st, 'ico') + '</div></div></button>';
    });
    if (!LEVELS3.length) h = '<div class="repnote">No songs are loaded yet.</div>';
    box.innerHTML = '<div class="replist">' + h + '</div>';
    $$('.repcard', box).forEach(function (n) { n.addEventListener('click', function () { LevelPick.open(LEVELS3[+n.getAttribute('data-lv') - 1]); }); });
  },
  render1: function () {
    var box = $('#mapbox'); if (!box) return;
    var L = this.layout(), d = this.pathD(L.path), self = this, s = '';
    var nextId = 0; for (var q = 0; q < LEVELS.length; q++) if (!levelStars(LEVELS[q].id)) { nextId = LEVELS[q].id; break; }
    s += '<svg class="map" viewBox="0 0 ' + L.W + ' ' + L.H + '" preserveAspectRatio="xMidYMid meet">';
    s += '<g class="mapwave" opacity=".7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M-20 18 q30 -16 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0"/><path d="M-20 ' + (L.H - 12) + ' q30 -16 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0"/></g>';
    s += '<g class="mapcloud" opacity=".9" fill="#fff"><g transform="translate(-300 ' + (L.H * 0.1) + ')"><ellipse rx="60" ry="20"/><ellipse cx="34" cy="-10" rx="34" ry="18"/><ellipse cx="-30" cy="-8" rx="28" ry="15"/></g></g>';
    s += '<rect x="26" y="30" width="' + (L.W - 52) + '" height="' + (L.H - 60) + '" rx="130" fill="#d9f4cf" stroke="#f6dcaa" stroke-width="16"/>';
    s += '<rect x="26" y="30" width="' + (L.W - 52) + '" height="' + (L.H - 60) + '" rx="130" fill="none" stroke="#bfe6b4" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round" transform="translate(0 0)" opacity=".8"/>';
    // decor: trees, flowers, pond
    var dec = L.W > 900 ? [[60, 300, 't'], [1040, 430, 't'], [560, 232, 'f'], [330, 232, 'f'], [770, 440, 'f'], [1010, 80, 't'], [790, 600, 'f'], [450, 430, 'p']] : [[48, 560, 't'], [716, 330, 't'], [380, 230, 'f'], [150, 440, 'f'], [620, 650, 'f'], [700, 1040, 't'], [380, 1050, 'f'], [380, 640, 'p']];
    dec.forEach(function (o) {
      if (o[2] === 't') s += '<g transform="translate(' + o[0] + ' ' + o[1] + ')"><rect x="-5" y="0" width="10" height="26" rx="4" fill="#9a6a4a"/><circle cy="-8" r="26" fill="#7fc97a"/><circle cx="-14" cy="6" r="16" fill="#8fd58a"/><circle cx="15" cy="4" r="17" fill="#6fbd6a"/></g>';
      else if (o[2] === 'f') s += '<g transform="translate(' + o[0] + ' ' + o[1] + ')">' + [[0, 0, '#ff9ec0'], [26, 8, '#ffd23f'], [-24, 10, '#ffffff']].map(function (f) { return '<g transform="translate(' + f[0] + ' ' + f[1] + ')"><circle cx="-6" r="5" fill="' + f[2] + '"/><circle cx="6" r="5" fill="' + f[2] + '"/><circle cy="-6" r="5" fill="' + f[2] + '"/><circle cy="6" r="5" fill="' + f[2] + '"/><circle r="3.5" fill="#ffb400"/></g>'; }).join('') + '</g>';
      else s += '<g transform="translate(' + o[0] + ' ' + o[1] + ')"><ellipse rx="64" ry="26" fill="#a8dcf5" stroke="#fff" stroke-width="4"/><g class="mapfish" fill="#ff9b3d"><path d="M-14 0 Q-4 -8 8 0 Q-4 8 -14 0Z M8 0 l9 -6 v12z"/></g></g>';
    });
    // path
    s += '<path d="' + d + '" fill="none" stroke="#f4d9a6" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#fff1d0" stroke-width="4" stroke-dasharray="1 16" stroke-linecap="round"/>';
    s += '<path id="mapPath" d="' + d + '" fill="none" stroke="none"/><g id="pawtrail"></g>';
    // cat tails sticking out around the island
    [[34, L.H * 0.55, -20], [L.W - 36, L.H * 0.3, 200], [L.W * 0.86, L.H - 34, -100]].forEach(function (t, i) {
      s += '<g transform="translate(' + t[0] + ' ' + t[1] + ') rotate(' + t[2] + ')"><g class="tailw" style="transform-box:fill-box;transform-origin:0 100%;animation:swish ' + (2 + i * .6) + 's ease-in-out infinite"><path d="M0 0 C30 -6 36 -40 14 -52" fill="none" stroke="' + ['#9d9ea7', '#e8b36a', '#3c3744'][i] + '" stroke-width="13" stroke-linecap="round"/><path d="M0 0 C30 -6 36 -40 14 -52" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="13" stroke-dasharray="4 11"/></g></g>';
    });
    LEVELS.forEach(function (lv, i) { s += self.house(i, lv, L.pts[i], lv.id === nextId); });
    s += '<g id="walkers"></g></svg>';
    box.innerHTML = s;
    // paw trail along the path
    var pe = $('#mapPath', box), tr = $('#pawtrail', box);
    try {
      var len = pe.getTotalLength(), h = '';
      for (var a = 40, k = 0; a < len - 20; a += 62, k++) {
        var pt = pe.getPointAtLength(a), pt2 = pe.getPointAtLength(a + 2), ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI + 90;
        var off = (k % 2 ? 9 : -9), ox = Math.cos((ang) * Math.PI / 180) * off, oy = Math.sin(ang * Math.PI / 180) * off;
        h += '<g transform="translate(' + (pt.x + ox) + ' ' + (pt.y + oy) + ') rotate(' + ang + ') scale(.42)" fill="#e0b97a" opacity=".85"><ellipse cy="5" rx="10" ry="8.5"/><circle cx="-11" cy="-5" r="4.4"/><circle cx="-4" cy="-12" r="4.4"/><circle cx="4" cy="-12" r="4.4"/><circle cx="11" cy="-5" r="4.4"/></g>';
      }
      tr.innerHTML = h;
      this.pe = pe; this.len = len;
      this.walkers = [['caty', 0.0, 1, 55], ['mochi', 0.55, -1, 44], ['pepper', 0.3, 1, 36]].map(function (w) {
        var spec = CAT_BY[w[0]], inner = catSVG(spec, {}).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
        var g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'mapcat');
        g.innerHTML = '<g class="walk anim" style="transform-box:fill-box;transform-origin:50% 100%;animation:walkbob .5s ease-in-out infinite"><g transform="translate(-31 -76) scale(.31)">' + inner + '</g></g>';
        $('#walkers', box).appendChild(g);
        return { g: g, s: w[1] * len, dir: w[2], v: w[3] };
      });
    } catch (e) { this.walkers = []; }
    this.t0 = performance.now(); this.loop();
    $$('.stop', box).forEach(function (n) { n.addEventListener('click', function () { Play.open(+n.getAttribute('data-lv')); }); });
  },
  layout2: function () {
    var port = window.innerHeight > window.innerWidth, n = 12, cols = port ? 3 : 4, rows = port ? 4 : 3, pts = [], i, r, c;
    var W = port ? 760 : 1100, H = port ? 1100 : 650, mx = port ? 140 : 140, rowGap = port ? 236 : 192, y0 = port ? 124 : 112;
    var dx = (W - 2 * mx) / (cols - 1);
    for (i = 0; i < n; i++) { r = Math.floor(i / cols); c = i % cols; if (r % 2) c = cols - 1 - c; pts.push({ x: mx + c * dx, y: y0 + r * rowGap }); }
    var path = [];
    for (r = 0; r < rows; r++) {
      var row = pts.slice(r * cols, Math.min(n, (r + 1) * cols)); row.forEach(function (p) { path.push(p); });
      if (r < rows - 1) { var last = row[row.length - 1]; path.push({ x: last.x + (r % 2 ? -1 : 1) * (port ? 84 : 92), y: last.y + rowGap / 2 }); }
    }
    return { pts: pts, path: path, W: W, H: H, port: port };
  },
  svgCat: function (id, x, y, sc, extra) {
    var spec = CAT_BY[id], inner = catSVG(spec, {}).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + (extra || '') + '" style="transform-box:fill-box;transform-origin:50% 100%"><g transform="translate(' + (-100 * sc) + ' ' + (-250 * sc) + ') scale(' + sc + ')">' + inner + '</g></g></g>';
  },
  stone: function (i, lv, p, next) {
    var cols = ['#ffb3c9', '#9fe0c2', '#ffd978', '#9fcdfa', '#ffc2a0', '#c9b3f5', '#ff9fa3', '#bfe38a', '#8fe0e0', '#ffb7e2', '#b4d4ff', '#ffe08a'], col = cols[i % cols.length];
    var st = (Store.d.stars2 || {})[lv.id] || 0, words = lv.title.split(' '), l1 = lv.title, l2 = '';
    if (lv.title.length > 14 && words.length > 1) { var best = 99, bi = 1; for (var k = 1; k < words.length; k++) { var df = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (df < best) { best = df; bi = k; } } l1 = words.slice(0, bi).join(' '); l2 = words.slice(bi).join(' '); }
    var s = '<g class="stop stone' + (next ? ' next' : '') + '" data-lv="' + lv.id + '" transform="translate(' + p.x + ' ' + p.y + ')">';
    s += '<rect x="-72" y="-72" width="144" height="190" fill="transparent"/>';
    s += '<g class="hs"><ellipse cx="0" cy="46" rx="58" ry="11" fill="rgba(40,30,60,.28)"/>';
    if (lv.boss) {
      s += '<path d="M-62 -34 Q-62 -62 -34 -62 H34 Q62 -62 62 -34 V40 H-62Z" fill="#8a2f4a" stroke="#4a2030" stroke-width="3.5" stroke-linejoin="round"/><path d="M-50 -50 H50 V34 H-50Z" fill="#ffd978" stroke="#4a2030" stroke-width="3"/><path d="M-50 -50 Q-30 -20 -46 34 H-50Z M50 -50 Q30 -20 46 34 H50Z" fill="#b53a5c"/><path d="M0 -44 L-36 34 H36Z" fill="rgba(255,255,255,.55)"/><g transform="translate(0 -8)"><path d="M0 -15 l4.5 10.5 11.5 1 -8.7 7.6 2.6 11.3 L0 8.5 -9.9 15.4 l2.6 -11.3 -8.7 -7.6 11.5 -1z" fill="#ff5c9a" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></g>';
    } else {
      s += '<circle r="46" fill="' + col + '" stroke="#5b4a6e" stroke-width="4"/><circle r="36" fill="rgba(255,255,255,.35)"/><path d="M-34 -18 Q0 -48 34 -18" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="5" stroke-linecap="round"/>';
      if (lv.tap) s += '<g transform="translate(0 4)"><ellipse cy="-14" rx="24" ry="9" fill="#fff3d6" stroke="#5b4a6e" stroke-width="3"/><path d="M-24 -14 V12 Q0 24 24 12 V-14" fill="#e8453c" stroke="#5b4a6e" stroke-width="3"/><path d="M-9 -26 l-14 -12 M9 -26 l14 -12" stroke="#8a5a3a" stroke-width="4" stroke-linecap="round"/></g>';
      else s += '<g transform="translate(-2 4)"><path d="M-8 18 V-24 l26 -7 V12" fill="none" stroke="#4a3a5e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-15" cy="19" rx="11" ry="8.5" fill="#4a3a5e" transform="rotate(-18 -15 19)"/><ellipse cx="11" cy="12" rx="11" ry="8.5" fill="#4a3a5e" transform="rotate(-18 11 12)"/></g>';
    }
    s += '</g>';
    s += '<g transform="translate(' + (lv.boss ? 56 : 40) + ' -52)"><circle r="19" fill="#ff5c9a" stroke="#fff" stroke-width="3.5"/><text class="num" text-anchor="middle" y="7">' + lv.id + '</text></g>';
    var b = lv.badge, bc = b === 'TAP' ? '#f59a2e' : '#8a6bd6';
    s += '<g transform="translate(-42 -54)"><rect x="-' + (b.length > 1 ? 25 : 14) + '" y="-13" width="' + (b.length > 1 ? 50 : 28) + '" height="26" rx="13" fill="' + bc + '" stroke="#fff" stroke-width="3"/><text text-anchor="middle" y="6" style="fill:#fff;font-size:15px">' + b + '</text></g>';
    for (var j = 0; j < 3; j++) s += '<g transform="translate(' + (-30 + j * 30) + ' 70) scale(.62)"><path d="M0 -17 l5 11.5 12.5 1.2 -9.4 8.4 2.8 12.4 L0 10 -10.9 16.5 l2.8 -12.4 -9.4 -8.4 L-5 -5.5z" fill="' + (j < st ? '#ffc928' : '#efe2cf') + '" stroke="' + (j < st ? '#e3a100' : '#cdb99f') + '" stroke-width="3" stroke-linejoin="round"/></g>';
    s += '<text text-anchor="middle" y="' + (l2 ? 92 : 98) + '" style="font-size:18.5px">' + l1 + '</text>' + (l2 ? '<text text-anchor="middle" y="112" style="font-size:18.5px">' + l2 + '</text>' : '');
    return s + '</g>';
  },
  render2: function () {
    var box = $('#mapbox'); if (!box) return; cancelAnimationFrame(this.raf);
    var L = this.layout2(), d = this.pathD(L.path), self = this, s = '', i;
    var nextId = 0; for (var q = 0; q < LEVELS2.length; q++) if (!((Store.d.stars2 || {})[LEVELS2[q].id])) { nextId = LEVELS2[q].id; break; }
    s += '<svg class="map map2" viewBox="0 0 ' + L.W + ' ' + L.H + '" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9e8"/><stop offset="1" stop-color="#fff0c9"/></linearGradient></defs>';
    s += '<rect width="' + L.W + '" height="' + L.H + '" fill="#e9d9ff"/>';
    s += '<rect x="26" y="30" width="' + (L.W - 52) + '" height="' + (L.H - 60) + '" rx="120" fill="url(#sky2)" stroke="#c9b3f5" stroke-width="16"/>';
    // piano keys along the bottom edge
    var kw = 36, kn = Math.floor((L.W - 140) / kw), kx = (L.W - kn * kw) / 2, ky = L.H - 52;
    for (i = 0; i < kn; i++) s += '<rect x="' + (kx + i * kw) + '" y="' + ky + '" width="' + (kw - 3) + '" height="22" rx="6" fill="#fff" stroke="#c9b3f5" stroke-width="2.5" opacity=".85"/>' + ([1, 2, 4, 5, 6].indexOf(i % 7) >= 0 ? '<rect x="' + (kx + i * kw + kw * 0.65) + '" y="' + ky + '" width="' + (kw * 0.6) + '" height="13" rx="3" fill="#6b5a86" opacity=".85"/>' : '');
    // floating notes
    [[90, 80, 0], [L.W - 110, L.H * 0.32, 1.1], [L.W * 0.5, L.H * 0.06 + 40, 2.1], [70, L.H * 0.62, 0.6], [L.W - 80, L.H * 0.78, 1.6]].forEach(function (n) {
      s += '<g transform="translate(' + n[0] + ' ' + n[1] + ')"><g class="mapnote" style="animation-delay:-' + n[2] + 's"><path d="M-5 14 V-12 l15 -4 V8" fill="none" stroke="#b58cff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-9" cy="15" rx="7" ry="5.5" fill="#b58cff"/><ellipse cx="6" cy="9" rx="7" ry="5.5" fill="#b58cff"/></g></g>';
    });
    // the road
    s += '<path d="' + d + '" fill="none" stroke="#4d4260" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#6c6080" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#ffd23f" stroke-width="4.5" stroke-dasharray="16 14" stroke-linecap="round"/>';
    s += '<path id="mapPath" d="' + d + '" fill="none" stroke="none"/><g id="pawtrail"></g>';
    // decor between stops: metronome tower and drum cats
    var P = L.pts, mid = function (a, b2, dy) { return { x: (P[a].x + P[b2].x) / 2, y: (P[a].y + P[b2].y) / 2 + dy }; };
    var tw = mid(1, 2, 126);
    s += '<g transform="translate(' + tw.x + ' ' + tw.y + ')"><g class="tower"><path d="M-26 0 L-14 -92 H14 L26 0Z" fill="#d9a066" stroke="#6b4a2a" stroke-width="3.5" stroke-linejoin="round"/><path d="M-19 -40 H19 M-16 -66 H16" stroke="#b97b34" stroke-width="3"/><rect x="-30" y="-6" width="60" height="12" rx="5" fill="#8a5a3a" stroke="#6b4a2a" stroke-width="3"/><g class="pendulum" style="transform-box:view-box;transform-origin:0 -8px"><path d="M0 -8 L0 -88" stroke="#333" stroke-width="4" stroke-linecap="round"/><rect x="-7" y="-62" width="14" height="14" rx="3" fill="#e8453c" stroke="#333" stroke-width="2.5"/></g><circle cy="-96" r="7" fill="#ffd23f" stroke="#6b4a2a" stroke-width="3"/></g></g>';
    [mid(5, 6, 124), mid(9, 10, 124)].forEach(function (m, k) { s += self.svgCat(k ? 'jax' : 'drummer', m.x - 22, m.y, .3, 'drumbob') + '<g transform="translate(' + (m.x + 26) + ' ' + (m.y - 2) + ')"><rect x="-17" y="-22" width="34" height="22" rx="5" fill="#e8453c" stroke="#6b4a4a" stroke-width="2.5"/><ellipse cy="-22" rx="17" ry="6" fill="#fff3d6" stroke="#6b4a4a" stroke-width="2.5"/></g>'; });
    LEVELS2.forEach(function (lv, k) { s += self.stone(k, lv, L.pts[k], lv.id === nextId); });
    s += '<g id="walkers"></g></svg>';
    box.innerHTML = s;
    var pe = $('#mapPath', box), tr = $('#pawtrail', box);
    try {
      var len = pe.getTotalLength(), h = '';
      for (var a = 40, k2 = 0; a < len - 20; a += 70, k2++) {
        var pt = pe.getPointAtLength(a), pt2 = pe.getPointAtLength(a + 2), ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
        h += '<g transform="translate(' + pt.x + ' ' + pt.y + ') rotate(' + ang + ')" opacity=".5"><path d="M-5 -9 V9 M0 -9 V9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>';
      }
      tr.innerHTML = h; this.pe = pe; this.len = len;
      this.walkers = [['drummer', 0.0, 1, 50], ['clementine', 0.5, -1, 40], ['tiger', 0.28, 1, 34]].map(function (w) {
        var spec = CAT_BY[w[0]], inner = catSVG(spec, {}).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
        var g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'mapcat');
        g.innerHTML = '<g class="walk anim" style="transform-box:fill-box;transform-origin:50% 100%;animation:walkbob .5s ease-in-out infinite"><g transform="translate(-31 -76) scale(.31)">' + inner + '</g></g>';
        $('#walkers', box).appendChild(g);
        return { g: g, s: w[1] * len, dir: w[2], v: w[3] };
      });
    } catch (e) { this.walkers = []; }
    this.loop();
    $$('.stop', box).forEach(function (n) { n.addEventListener('click', function () { LevelPick.open(LEVELS2[+n.getAttribute('data-lv') - 1]); }); });
  },
  loop: function () {
    var self = this; cancelAnimationFrame(this.raf);
    var last = performance.now();
    var step = function (now) {
      if (App.screen !== 'map' || !self.walkers.length) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      self.walkers.forEach(function (w) {
        w.s += w.dir * w.v * dt;
        if (w.s > self.len - 10) { w.s = self.len - 10; w.dir = -1; } if (w.s < 10) { w.s = 10; w.dir = 1; }
        var p = self.pe.getPointAtLength(w.s), p2 = self.pe.getPointAtLength(Math.min(self.len, w.s + 3));
        var flip = (p2.x - p.x) * w.dir < 0 ? -1 : 1; if (w.dir < 0) flip = -flip; if (Math.abs(p2.x - p.x) < 0.1) flip = w.flip || 1; w.flip = flip;
        w.g.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + (p.y + 18).toFixed(1) + ') scale(' + flip + ' 1)');
      });
      self.raf = requestAnimationFrame(step);
    };
    if (!reduceMotion()) this.raf = requestAnimationFrame(step); else { var w0 = this.walkers; this.walkers = []; this.walkers = w0; step(performance.now()); }
  },
  open: function () { show('map'); this.render(); Mic.render(); }
};

/* ---------------- COLLECTION ---------------- */
var Coll = {
  build: function () { $('#s-coll').innerHTML = '<div class="bar">' + earBtn('sm pink', ICON.back, 'data-act="home" aria-label="Back"') + '<div class="ttl">Cat Collection <span id="collCount" style="font-size:20px;opacity:.7"></span></div><div class="sp"><button class="btn white round" data-act="settings" aria-label="Dad settings">' + ICON.gear + '</button></div></div><div class="collgrid" id="collGrid"></div>'; },
  open: function () {
    var h = '', n = 0;
    var one = function (c) {
      var have = Store.d.cats.indexOf(c.id) >= 0; if (have) n++;
      h += '<div class="stk' + (have ? '' : ' locked') + '" data-cat="' + c.id + '">' + catEl(c.id, { cls: have ? '' : 'sil' }) + (have ? '' : '<div class="q">?</div>') + '<div class="nm2">' + (have ? c.name : '???') + '</div></div>';
    };
    CATS.forEach(one);
    h += '<div class="collsep">Rhythm Road cats</div>'; CATS2.forEach(one);
    $('#collGrid').innerHTML = h; $('#collCount').textContent = n + ' / ' + (CATS.length + CATS2.length);
    $$('.stk', $('#collGrid')).forEach(function (s) {
      s.addEventListener('click', function () {
        var id = s.getAttribute('data-cat');
        if (Store.d.cats.indexOf(id) < 0) { App.toast('Finish a song or feed the kitties to find this cat! The Rhythm Road cats come from World 2.'); return; }
        var w = s.querySelector('.catwrap'); w.classList.add('anim'); mood(w, 'jump', 900); mood(w, 'happy', 1600); Snd.meow(); Mic.ignore(700);
        if (Mic.state !== 'on') {}
        spawnHearts(centerOf(s).x, centerOf(s).y - 30, 4);
      });
    });
    show('coll'); Mic.render();
  }
};

/* ---------------- CELEBRATION ---------------- */
var Celeb = {
  timer: 0,
  show: function (o) {
    var cats = Store.d.cats.slice(0, 7), unl = o.cat;
    var par = '';
    cats.concat(cats).slice(0, 8).forEach(function (id) { par += catEl(id, { cls: 'dance', acc: o.festive ? 'santa' : undefined, style: 'animation-delay:' + (-Math.random() * .5) + 's' }); });
    var card = '<div class="ovcard">' +
      '<div style="display:flex;align-items:center;gap:16px">' + catEl('caty', { anim: true, cls: 'dance happy', acc: o.festive ? 'santa' : undefined, style: 'width:120px;height:150px' }) + '<div><h2>' + o.title + '</h2></div></div>' +
      (o.stars ? '<div class="starsrow">' + [1, 2, 3].map(function (i) { return ICON.star.replace('class="ico"', 'class="ico' + (i <= o.stars ? ' on' : '') + '"'); }).join('') + '</div>' : '') +
      (o.line ? '<p>' + o.line + '</p>' : '') + (o.extra || '') +
      (unl ? '<div class="sticker">' + catEl(unl.id, { view: 'head' }) + '<div>New sticker!<br><span style="color:#ff5c9a">' + unl.name + '</span></div></div>' : '') +
      '<div class="btns">' + o.buttons.map(function (b, i) { return '<button class="btn ' + b.cls + '" data-ci="' + i + '">' + b.label + '</button>'; }).join('') + '</div></div>';
    var ov = $('#ovEnd'), stage = '';
    if (o.stage) { // big concert: stage, spotlights and every cat you have in the audience
      var aud = ''; Store.d.cats.forEach(function (id, i) { aud += '<div class="aud" style="animation-delay:' + (-(i % 5) * .13) + 's">' + catEl(id, { view: 'head', cls: 'dance' }) + '</div>'; });
      stage = '<div class="celeb stagefx"><div class="curtain l"></div><div class="curtain r"></div><div class="beam b1"></div><div class="beam b2"></div><div class="beam b3"></div><div class="stagefloor"></div><div class="audience">' + aud + '</div></div>';
    }
    ov.innerHTML = stage + '<div class="celeb" id="confL"></div>' + (o.stage ? '' : '<div class="celeb" style="z-index:39"><div class="parade">' + par + '</div></div>') + card; ov.classList.add('show'); ov.classList.toggle('stagemode', !!o.stage);
    $$('.btn', ov).forEach(function (b) { b.addEventListener('click', function () { Celeb.hide(); o.buttons[+b.getAttribute('data-ci')].fn(); }); });
    this.confetti(); clearInterval(this.timer); this.timer = setInterval(function () { Celeb.confetti(); }, 3600);
    Mic.ignore(1400); Snd.meow(); setTimeout(function () { Snd.chime(); }, 450); setTimeout(function () { Snd.meow(); }, 1400);
  },
  confetti: function () {
    var L = $('#confL'); if (!L) return; var cols = ['#ff5c9a', '#3d9bff', '#ffc928', '#5fd08a', '#b58cff', '#ff9b3d'], h = '';
    var shapes = [ICON.paw, ICON.fish, ICON.star, ICON.heart];
    for (var i = 0; i < (reduceMotion() ? 8 : 34); i++) h += '<div class="conf" style="left:' + rnd(0, 100) + '%;color:' + pick(cols) + ';--d:' + rnd(2.6, 4.6) + 's;--dl:' + rnd(0, 1.4) + 's;--dx:' + rnd(-140, 140) + 'px;--rot:' + rnd(-540, 540) + 'deg">' + pick(shapes) + '</div>';
    L.innerHTML = h;
  },
  hide: function () { clearInterval(this.timer); var ov = $('#ovEnd'); ov.classList.remove('show', 'stagemode'); ov.innerHTML = ''; }
};

/* ---------------- SETTINGS (dad) ---------------- */
var Settings = {
  open: function () {
    var ov = $('#ovSet'), d = Store.d;
    ov.innerHTML = '<div class="ovcard setcard"><h2>Dad settings</h2>' +
      '<div class="row"><div>Note names<small>Show letters inside the note heads</small></div><div class="tog' + (d.names ? ' on' : '') + '" data-tog="names" role="switch"></div></div>' +
      '<div class="row"><div>Strict octave<small>Off: any octave of the right note is fine</small></div><div class="tog' + (d.strict ? ' on' : '') + '" data-tog="strict" role="switch"></div></div>' +
      '<div class="row"><div>Timing delay<small id="latTxt">' + (d.lat === undefined ? 90 : d.lat) + ' ms: how long the iPad takes to hear a note (for Play in time)</small></div><input type="range" id="lat" min="0" max="250" step="5" value="' + (d.lat === undefined ? 90 : d.lat) + '"></div>' +
      '<div class="row"><div>Auto-tune timing<small>Play any key on 8 beats and the delay sets itself</small></div><button class="btn sky" id="tuneOpen">Auto-tune</button></div>' +
      '<div class="row"><div>Click sound<small>A soft tick on every beat to help counting. The app ignores its own tick when listening</small></div><div class="tog' + (d.click ? ' on' : '') + '" data-tog="click" role="switch"></div></div>' +
      '<div class="row"><div>Mic sensitivity<small>Soft piano ↔ Loud room</small></div><input type="range" id="sens" min="1" max="10" step="1" value="' + (d.sens2 || 3) + '"></div>' +
      '<div class="row" style="min-height:56px"><div>Softest note check<small id="calMsg">' + (d.gateCal ? 'Saved. Moving the slider above switches it off.' : 'Play your softest note 5 times') + '</small></div><button class="btn sky" id="calBtn">Play your softest note 5 times</button></div>' +
      '<div><div class="row" style="min-height:56px"><div>Test the mic<small id="testState"></small></div><button class="btn mint" id="testBtn" data-act="mic">' + ICON.mic + 'Turn on ears</button></div>' +
      '<div class="testbox" id="testLive"><div class="big" id="testNote">--</div><div class="lv"><div style="font-weight:800;font-size:20px" id="testFreq">Play a key on the piano</div><div class="lvbar" style="margin-top:8px"><i id="testBar"></i><b id="testGate"></b></div><div style="font-size:14px;margin-top:4px;opacity:.75"><span id="testLvTxt"></span> (red line = quietest sound it will hear)</div></div></div></div>' +
      '<div id="storeNote" style="font-size:16px;font-weight:700;color:#9c2222;display:' + (Store.ok ? 'none' : 'block') + '">Progress cannot be saved in this browser.</div>' +
      '<div class="row" id="resetRow"><div>Reset progress<small>Erases stars and stickers</small></div><button class="btn pink" id="resetBtn">Reset</button></div>' +
      '<div class="btns"><button class="btn butter" id="setDone" style="min-width:180px">Done</button></div></div>';
    ov.classList.add('show'); this.sync();
    $$('.tog', ov).forEach(function (t) { t.addEventListener('click', function () { var k = t.getAttribute('data-tog'); Store.d[k] = !Store.d[k]; Store.save(); t.classList.toggle('on', Store.d[k]); App.applyPrefs(); }); });
    $('#lat').addEventListener('input', function (e) { Store.d.lat = +e.target.value; Store.save(); $('#latTxt').textContent = Store.d.lat + ' ms: how long the iPad takes to hear a note (for Play in time)'; });
    $('#tuneOpen').addEventListener('click', function () { Tune.open(); });
    $('#sens').addEventListener('input', function (e) { Store.d.sens2 = +e.target.value; Store.d.gateCal = null; Store.save(); Mic.setGate(); var m = $('#calMsg'); if (m) m.textContent = 'Play your softest note 5 times'; });
    $('#calBtn').addEventListener('click', function () {
      var m = $('#calMsg'), b = $('#calBtn');
      Mic.calStart(function (msg, kind) { if (m) { m.textContent = msg; m.style.color = kind === 'err' ? '#9c2222' : ''; } if (b) b.disabled = Mic.cal ? true : false; });
      if (b && Mic.cal) b.disabled = true;
    });
    $('#setDone').addEventListener('click', function () { Settings.close(); });
    $('#resetBtn').addEventListener('click', function () {
      $('#resetRow').innerHTML = '<div style="flex:1">Really erase all stars and stickers?</div><button class="btn pink" id="resetYes">Yes, erase</button><button class="btn mint" id="resetNo">Keep it</button>';
      $('#resetYes').addEventListener('click', function () { Store.reset(); Settings.open(); App.toast('Progress was reset.'); });
      $('#resetNo').addEventListener('click', function () { Settings.open(); });
    });
  },
  sync: function () {
    var s = $('#testState'); if (!s) return;
    s.textContent = Mic.state === 'on' ? 'Ears are on. Play a note!' : (Mic.state === 'err' ? Mic.msg : (Mic.state === 'ask' ? 'Tap Allow when Safari asks' : 'Ears are off'));
    $('#testBtn').style.display = Mic.state === 'on' ? 'none' : '';
  },
  close: function () { Mic.calEnd(); $('#ovSet').classList.remove('show'); $('#ovSet').innerHTML = ''; }
};
App.applyPrefs = function () { if (Play.kb) Play.kb.setNames(Store.d.names); if (Play.staff) Play.staff.setNames(Store.d.names); if (Feed.kb) Feed.kb.setNames(Store.d.names); if (Choir.kb) Choir.kb.setNames(true); };
