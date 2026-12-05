/* ==== CATS (original inline SVG) ==== */
var CATS = [
  { id: 'caty', name: 'Caty', fur: '#9d9ea7', dark: '#4f5059', belly: '#ffffff', ear: '#ffc4d4', eye: '#58c46a', pat: 'tabby', pc: '#4f5059', acc: 'none', flat: true, white: true, nose: '#2b2b30', whisk: '#2b2b30' },
  { id: 'mochi', name: 'Mochi', fur: '#fffaf1', dark: '#e9d9c5', belly: '#ffffff', ear: '#ffc9d6', eye: '#6b4a3a', pat: 'none', pc: '#e9d9c5', acc: 'flower', accc: '#ff8fb0', nose: '#ff9db6', whisk: '#a58b7a' },
  { id: 'biscuit', name: 'Biscuit', fur: '#e8b36a', dark: '#bf8532', belly: '#fff0d2', ear: '#ffc4b0', eye: '#4b3220', pat: 'tabby', pc: '#bf8532', acc: 'bell', accc: '#ff6f91', nose: '#ff8e8e', whisk: '#7d5530' },
  { id: 'pepper', name: 'Pepper', fur: '#3c3744', dark: '#2a2630', belly: '#3c3744', ear: '#ff9db6', eye: '#ffd23f', pat: 'socks', pc: '#ffffff', acc: 'bandana', accc: '#e8453c', nose: '#ff9db6', whisk: '#ddd' },
  { id: 'noodle', name: 'Noodle', fur: '#b8c4d4', dark: '#8497b0', belly: '#eef2f8', ear: '#ffc9d6', eye: '#6a8f4e', pat: 'tabby', pc: '#8497b0', acc: 'glasses', accc: '#5b3b3b', nose: '#ff9db6', whisk: '#6a7686', lean: true },
  { id: 'luna', name: 'Luna', fur: '#55558a', dark: '#3b3b66', belly: '#7a7ab3', ear: '#ffb3d1', eye: '#ffe27a', pat: 'spots', pc: '#8b8bd0', acc: 'moon', accc: '#ffe27a', nose: '#ffa3c4', whisk: '#d8d8ff' },
  { id: 'tofu', name: 'Tofu', fur: '#f4e7d0', dark: '#d8b98f', belly: '#fffaf0', ear: '#ffc9c0', eye: '#5b3b2b', pat: 'patch', pc: '#d8b98f', acc: 'cherry', accc: '#e8453c', nose: '#ff9d9d', whisk: '#a58b7a', chub: true },
  { id: 'ginger', name: 'Ginger', fur: '#f29a4a', dark: '#d2692a', belly: '#ffe3bd', ear: '#ffbfa0', eye: '#4d7a3a', pat: 'tabby', pc: '#d2692a', acc: 'scarf', accc: '#3aa57a', nose: '#ff7f7f', whisk: '#8a4a1c' },
  { id: 'boba', name: 'Boba', fur: '#c99a74', dark: '#8f6144', belly: '#f1dcc7', ear: '#ffbdb0', eye: '#3b2a20', pat: 'spots', pc: '#6b4430', acc: 'party', accc: '#ff6fa5', nose: '#d97a7a', whisk: '#5b3b2b', chub: true },
  { id: 'sushi', name: 'Sushi', fur: '#fffaf2', dark: '#2f2b33', belly: '#ffffff', ear: '#ffc9d6', eye: '#5b4a2a', pat: 'calico', pc: '#f29a4a', acc: 'headband', accc: '#2f2b33', nose: '#ff9db6', whisk: '#8a7a6a' },
  { id: 'pudding', name: 'Pudding', fur: '#ffe39a', dark: '#c9884a', belly: '#fff6d6', ear: '#ffc4a8', eye: '#4a3322', pat: 'patch', pc: '#c9884a', acc: 'crown', accc: '#ffc400', nose: '#ff9494', whisk: '#a07a4a', chub: true },
  { id: 'kiko', name: 'Kiko', fur: '#f4e8d8', dark: '#7a5a4a', belly: '#fbf3e8', ear: '#d9a18f', eye: '#5aa8e0', pat: 'points', pc: '#7a5a4a', acc: 'scarf', accc: '#e8453c', nose: '#8d5f52', whisk: '#6b4a3a' },
  { id: 'marshmallow', name: 'Marshmallow', fur: '#ffffff', dark: '#f0e4e8', belly: '#ffffff', ear: '#ffc2d4', eye: '#3b3b4a', pat: 'none', pc: '#f0e4e8', acc: 'bow', accc: '#ff9ec0', nose: '#ffa0be', whisk: '#b9a3ad', chub: true },
  { id: 'snowball', name: 'Snowball', fur: '#e8f2ff', dark: '#bcd3ee', belly: '#ffffff', ear: '#ffc2d4', eye: '#3a78c2', pat: 'none', pc: '#bcd3ee', acc: 'santa', accc: '#e8453c', nose: '#ffa0be', whisk: '#7f98b5' }
];
var CAT_BY = {}; CATS.forEach(function (c) { CAT_BY[c.id] = c; });
/* World 2 stickers: Rhythm Road cats (kept apart so World 1 unlocks stay the same) */
var CATS2 = [
  { id: 'drummer', name: 'Drummer Cat', fur: '#e8935a', dark: '#b8602a', belly: '#ffe6c8', ear: '#ffc0a6', eye: '#2f6a3a', pat: 'tabby', pc: '#b8602a', acc: 'headband', accc: '#e8453c', neck: 'drum', nose: '#e56f6f', whisk: '#7d4a2a' },
  { id: 'metronome', name: 'Metronome Max', fur: '#8f9bb0', dark: '#5e6b82', belly: '#e9eef6', ear: '#ffc2d4', eye: '#ffd23f', pat: 'tabby', pc: '#5e6b82', acc: 'metro', accc: '#c9884a', neck: 'bowtie', nose: '#ff9db6', whisk: '#4e5a70', lean: true },
  { id: 'bunbun', name: 'Bun Bun', fur: '#f1c58b', dark: '#c98a44', belly: '#fff2d6', ear: '#ffc4b0', eye: '#5b3b2b', pat: 'spots', pc: '#d79a52', acc: 'bun', accc: '#e2a65c', nose: '#e88a8a', whisk: '#9a6a3a', chub: true },
  { id: 'lulu', name: 'Lambchop Lulu', fur: '#ffffff', dark: '#e4dbe6', belly: '#ffffff', ear: '#ffc2d4', eye: '#6b4a6b', pat: 'none', pc: '#e4dbe6', acc: 'wool', accc: '#ffffff', neck: 'bowtie', nose: '#ffa0be', whisk: '#b9a3c0', chub: true },
  { id: 'nelly', name: 'Nap Nelly', fur: '#cbb8e8', dark: '#9d86c9', belly: '#f0e8ff', ear: '#ffc2e0', eye: '#7a5ab8', pat: 'none', pc: '#9d86c9', acc: 'nightcap', accc: '#7a8fe0', nose: '#ffa3c4', whisk: '#8a76b0', chub: true },
  { id: 'jules', name: 'Joy Jules', fur: '#ffd54a', dark: '#e0a000', belly: '#fff3bf', ear: '#ffb3a0', eye: '#4a3322', pat: 'patch', pc: '#e0a000', acc: 'notebadge', accc: '#ff5c9a', nose: '#ff9494', whisk: '#a07a2a' },
  { id: 'jax', name: 'Jingle Jax', fur: '#c94a4a', dark: '#8f2f2f', belly: '#ffe3e3', ear: '#ffb3c0', eye: '#2e7d4f', pat: 'socks', pc: '#ffffff', acc: 'bell', accc: '#ffd23f', nose: '#ff9db6', whisk: '#eee' },
  { id: 'waltz', name: 'Waltz Whiskers', fur: '#f7f0ff', dark: '#cdb8e8', belly: '#ffffff', ear: '#ffc2d4', eye: '#3a78c2', pat: 'points', pc: '#cdb8e8', acc: 'flower', accc: '#b58cff', neck: 'bowtie', nose: '#ffa0be', whisk: '#9a86b8' },
  { id: 'ruby', name: 'Rowboat Ruby', fur: '#7fc8d8', dark: '#4d9bb0', belly: '#e6f7fb', ear: '#ffc2d4', eye: '#2a4a6a', pat: 'tabby', pc: '#4d9bb0', acc: 'sailor', accc: '#3d6fb0', nose: '#ff9db6', whisk: '#3d7a90' },
  { id: 'moe', name: 'Marching Moe', fur: '#4b4b5a', dark: '#2e2e3a', belly: '#4b4b5a', ear: '#ff9db6', eye: '#ffd23f', pat: 'socks', pc: '#ffffff', acc: 'tophat', accc: '#e8453c', nose: '#ff9db6', whisk: '#ddd' },
  { id: 'tiger', name: 'Tempo Tiger', fur: '#f2a03d', dark: '#2f2420', belly: '#fff1d6', ear: '#ffc4a8', eye: '#58c46a', pat: 'tabby', pc: '#2f2420', acc: 'phones', accc: '#3d9bff', nose: '#e56f6f', whisk: '#5a3a1a', chub: true },
  { id: 'clementine', name: 'Conductor Clementine', fur: '#2f2b33', dark: '#1c191f', belly: '#ffffff', ear: '#ff9db6', eye: '#ffd23f', pat: 'socks', pc: '#ffffff', acc: 'tophat', accc: '#ffc928', neck: 'bowtie', nose: '#ff9db6', whisk: '#ddd' }
];
CATS2.forEach(function (c) { CAT_BY[c.id] = c; });

var _cid = 0;

/* o: {view:'full'|'head', acc:override accessory, cls:'extra classes'} */
function catSVG(spec, o) {
  o = o || {};
  var id = 'k' + (++_cid), flat = !!spec.flat, chub = !!spec.chub, lean = !!spec.lean;
  var fur = spec.fur, dark = spec.dark, belly = spec.belly, pc = spec.pc;
  var hx = 100, hy = flat ? 108 : 98, hrx = flat ? 70 : (chub ? 66 : 61), hry = flat ? 47 : (chub ? 54 : 53);
  var bcy = flat ? 191 : (lean ? 176 : 180), brx = flat ? 68 : (chub ? 60 : (lean ? 44 : 52)), bry = flat ? 44 : (lean ? 58 : 54);
  var acc = o.acc || spec.acc;
  var s = '<svg class="cat ' + (o.cls || '') + '" viewBox="' + (o.view === 'head' ? '18 6 164 140' : '0 0 200 250') + '" aria-hidden="true">';
  s += '<defs><clipPath id="b' + id + '"><ellipse cx="100" cy="' + bcy + '" rx="' + brx + '" ry="' + bry + '"/></clipPath>' +
       '<clipPath id="h' + id + '"><ellipse cx="' + hx + '" cy="' + hy + '" rx="' + hrx + '" ry="' + hry + '"/></clipPath></defs>';
  if (o.view !== 'head') {
    // tail
    var tp = flat ? 'M150 222 C 190 224 198 196 186 178' : 'M138 214 C 188 220 198 160 168 134';
    s += '<g class="c-tail"><path d="' + tp + '" fill="none" stroke="' + fur + '" stroke-width="' + (flat ? 17 : 15) + '" stroke-linecap="round"/>';
    if (spec.pat === 'tabby' || spec.pat === 'points' || spec.pat === 'spots')
      s += '<path d="' + tp + '" fill="none" stroke="' + (spec.pat === 'spots' ? pc : dark) + '" stroke-width="' + (flat ? 17 : 15) + '" stroke-dasharray="5 11" stroke-dashoffset="2"/>';
    if (spec.pat === 'points' || spec.id === 'caty') s += '<path d="' + tp + '" fill="none" stroke="' + dark + '" stroke-width="17" stroke-linecap="round" stroke-dasharray="0.1 400" stroke-dashoffset="-' + (flat ? 62 : 70) + '"/>';
    if (spec.pat === 'calico' || spec.pat === 'patch') s += '<path d="' + tp + '" fill="none" stroke="' + spec.pc + '" stroke-width="15" stroke-dasharray="26 100"/>';
    s += '</g>';
    // body
    s += '<g class="c-body"><ellipse cx="100" cy="' + bcy + '" rx="' + brx + '" ry="' + bry + '" fill="' + fur + '" stroke="rgba(110,70,50,.28)" stroke-width="2"/>';
    s += '<g clip-path="url(#b' + id + ')">';
    if (spec.pat === 'tabby') {
      for (var i = 0; i < 3; i++) {
        s += '<path d="M' + (100 - brx - 4) + ' ' + (bcy - 16 + i * 17) + ' q 16 5 26 -3" stroke="' + dark + '" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
        s += '<path d="M' + (100 + brx + 4) + ' ' + (bcy - 16 + i * 17) + ' q -16 5 -26 -3" stroke="' + dark + '" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
      }
      s += '<path d="M100 ' + (bcy - bry) + ' v14 M88 ' + (bcy - bry + 2) + ' v10 M112 ' + (bcy - bry + 2) + ' v10" stroke="' + dark + '" stroke-width="5" stroke-linecap="round"/>';
      if (flat) s += '<ellipse cx="70" cy="' + (bcy - 12) + '" rx="14" ry="9" fill="' + dark + '" opacity=".16"/><ellipse cx="136" cy="' + (bcy + 4) + '" rx="12" ry="8" fill="' + dark + '" opacity=".14"/>';
    }
    if (spec.pat === 'spots') [[70, 0], [128, 10], [96, 22], [112, -14]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + (bcy + p[1]) + '" r="6" fill="' + pc + '" opacity=".8"/>'; });
    if (spec.pat === 'patch') s += '<ellipse cx="128" cy="' + (bcy - 4) + '" rx="22" ry="26" fill="' + pc + '"/>';
    if (spec.pat === 'calico') s += '<ellipse cx="72" cy="' + (bcy - 8) + '" rx="22" ry="24" fill="' + pc + '"/><ellipse cx="132" cy="' + (bcy + 14) + '" rx="18" ry="20" fill="' + dark + '"/>';
    if (spec.pat === 'points') s += '<ellipse cx="100" cy="' + (bcy + bry) + '" rx="' + brx + '" ry="14" fill="' + dark + '" opacity=".35"/>';
    // belly / bib
    if (spec.id === 'caty') s += '<path d="M100 ' + (bcy - bry + 8) + ' C 62 ' + (bcy - 8) + ' 66 ' + (bcy + bry) + ' 100 ' + (bcy + bry) + ' C 134 ' + (bcy + bry) + ' 138 ' + (bcy - 8) + ' 100 ' + (bcy - bry + 8) + ' Z" fill="#fff"/>';
    else if (spec.pat !== 'socks') s += '<ellipse cx="100" cy="' + (bcy + 8) + '" rx="' + (brx * 0.6) + '" ry="' + (bry * 0.72) + '" fill="' + belly + '"/>';
    s += '</g></g>';
    // paws
    var pw = (spec.pat === 'socks' || spec.id === 'caty') ? (spec.id === 'caty' ? '#fff' : pc) : (spec.pat === 'points' ? dark : fur);
    var py = flat ? 238 : 235;
    s += '<g class="c-paws"><ellipse cx="76" cy="' + py + '" rx="' + (flat ? 21 : 18) + '" ry="10" fill="' + pw + '"/><ellipse cx="124" cy="' + py + '" rx="' + (flat ? 21 : 18) + '" ry="10" fill="' + pw + '"/>' +
         '<path d="M70 ' + (py + 1) + ' v5 M77 ' + (py + 2) + ' v5 M117 ' + (py + 2) + ' v5 M124 ' + (py + 1) + ' v5" stroke="' + (pw === '#fff' || pw === '#ffffff' ? '#cfcfd6' : dark) + '" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></g>';
  }
  // head
  s += '<g class="c-head">';
  // ears (inner pink); Caty: lopsided, right ear floppy
  var earL, earR, inL, inR;
  if (flat) {
    earL = 'M46 92 L36 34 Q35 26 43 30 L90 62 Z'; inL = 'M52 82 L45 46 L78 66 Z';
    earR = 'M154 94 L176 62 Q184 58 182 68 L170 100 Z'; inR = 'M158 92 L173 71 L168 94 Z';
  } else {
    earL = 'M46 ' + (hy - 28) + ' L42 ' + (hy - 76) + ' Q42 ' + (hy - 82) + ' 48 ' + (hy - 79) + ' L90 ' + (hy - 50) + ' Z'; inL = 'M53 ' + (hy - 36) + ' L51 ' + (hy - 66) + ' L80 ' + (hy - 48) + ' Z';
    earR = 'M154 ' + (hy - 28) + ' L158 ' + (hy - 76) + ' Q158 ' + (hy - 82) + ' 152 ' + (hy - 79) + ' L110 ' + (hy - 50) + ' Z'; inR = 'M147 ' + (hy - 36) + ' L149 ' + (hy - 66) + ' L120 ' + (hy - 48) + ' Z';
  }
  s += '<g class="ear-l"><path d="' + earL + '" fill="' + fur + '" stroke="' + fur + '" stroke-width="7" stroke-linejoin="round"/><path d="' + inL + '" fill="' + spec.ear + '" stroke="' + spec.ear + '" stroke-width="3" stroke-linejoin="round"/></g>';
  s += '<g class="ear-r"><path d="' + earR + '" fill="' + fur + '" stroke="' + fur + '" stroke-width="7" stroke-linejoin="round"/><path d="' + inR + '" fill="' + spec.ear + '" stroke="' + spec.ear + '" stroke-width="3" stroke-linejoin="round"/></g>';
  if (spec.pat === 'points') s += '<path d="' + earL + '" fill="' + dark + '" opacity=".55"/><path d="' + earR + '" fill="' + dark + '" opacity=".55"/>';
  s += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + hrx + '" ry="' + hry + '" fill="' + fur + '" stroke="rgba(110,70,50,.28)" stroke-width="2"/>';
  s += '<g clip-path="url(#h' + id + ')">';
  if (spec.pat === 'tabby') {
    var sy = hy - hry;
    s += '<g stroke="' + dark + '" stroke-width="5" stroke-linecap="round" fill="none"><path d="M' + (hx - 14) + ' ' + (sy + 2) + ' l3 15 M' + (hx + 14) + ' ' + (sy + 2) + ' l-3 15 M' + (hx - 28) + ' ' + (sy + 6) + ' l5 14 M' + (hx + 28) + ' ' + (sy + 6) + ' l-5 14"/>' +
         '<path d="M' + (hx - hrx) + ' ' + (hy + 6) + ' h20 M' + (hx - hrx) + ' ' + (hy + 18) + ' h16 M' + (hx + hrx) + ' ' + (hy + 6) + ' h-20 M' + (hx + hrx) + ' ' + (hy + 18) + ' h-16"/></g>';
    if (flat) s += '<ellipse cx="' + (hx - 40) + '" cy="' + (hy - 20) + '" rx="14" ry="9" fill="' + dark + '" opacity=".15"/><ellipse cx="' + (hx + 42) + '" cy="' + (hy - 14) + '" rx="12" ry="8" fill="' + dark + '" opacity=".13"/>';
  }
  if (spec.pat === 'patch') s += '<ellipse cx="' + (hx + 36) + '" cy="' + (hy - 24) + '" rx="30" ry="28" fill="' + pc + '"/>';
  if (spec.pat === 'calico') s += '<ellipse cx="' + (hx - 34) + '" cy="' + (hy - 26) + '" rx="30" ry="26" fill="' + pc + '"/><ellipse cx="' + (hx + 40) + '" cy="' + (hy - 22) + '" rx="26" ry="24" fill="' + dark + '"/>';
  if (spec.pat === 'points') s += '<ellipse cx="' + hx + '" cy="' + (hy + 8) + '" rx="42" ry="36" fill="' + dark + '" opacity=".5"/>';
  if (spec.pat === 'spots') [[-30, -26], [34, -30], [-48, 10], [46, 6]].forEach(function (p) { s += '<circle cx="' + (hx + p[0]) + '" cy="' + (hy + p[1]) + '" r="5" fill="' + pc + '" opacity=".75"/>'; });
  if (spec.id === 'caty') { // white blaze + muzzle
    s += '<path d="M' + hx + ' ' + (hy - hry - 4) + ' C ' + (hx - 14) + ' ' + (hy - 24) + ' ' + (hx - 9) + ' ' + (hy + 8) + ' ' + (hx - 13) + ' ' + (hy + 24) + ' L ' + (hx + 13) + ' ' + (hy + 24) + ' C ' + (hx + 9) + ' ' + (hy + 8) + ' ' + (hx + 14) + ' ' + (hy - 24) + ' ' + hx + ' ' + (hy - hry - 4) + ' Z" fill="#fff"/>';
    s += '<ellipse cx="' + hx + '" cy="' + (hy + 20) + '" rx="30" ry="19" fill="#fff"/>';
  } else {
    s += '<ellipse cx="' + hx + '" cy="' + (hy + 17) + '" rx="' + (spec.pat === 'points' ? 20 : 25) + '" ry="16" fill="' + (spec.pat === 'tabby' || spec.pat === 'socks' ? belly : belly) + '" opacity="' + (belly === fur ? 0 : .9) + '"/>';
  }
  s += '</g>';
  // eyes
  var ex = 24, ey = hy - 2, dk = '#2a1f1f';
  s += '<g class="eyes"><g class="eo">';
  [-1, 1].forEach(function (d) {
    var cx = hx + d * ex;
    s += '<ellipse cx="' + cx + '" cy="' + ey + '" rx="10" ry="12" fill="' + spec.eye + '"/><ellipse cx="' + cx + '" cy="' + (ey + 1) + '" rx="5.4" ry="8.6" fill="' + dk + '"/>' +
         '<circle cx="' + (cx - 3.4) + '" cy="' + (ey - 4.5) + '" r="3.4" fill="#fff"/><circle cx="' + (cx + 3) + '" cy="' + (ey + 4.5) + '" r="1.5" fill="#fff" opacity=".85"/>';
  });
  s += '</g><g class="eh"><path d="M' + (hx - ex - 10) + ' ' + (ey + 3) + ' q10 -14 20 0 M' + (hx + ex - 10) + ' ' + (ey + 3) + ' q10 -14 20 0" stroke="' + dk + '" stroke-width="4" fill="none" stroke-linecap="round"/></g>' +
       '<g class="es"><path d="M' + (hx - ex - 10) + ' ' + (ey) + ' q10 9 20 0 M' + (hx + ex - 10) + ' ' + (ey) + ' q10 9 20 0" stroke="' + dk + '" stroke-width="3.5" fill="none" stroke-linecap="round"/></g></g>';
  // nose + mouth
  var ny = hy + 12;
  s += '<path d="M' + (hx - 6) + ' ' + ny + ' h12 l-6 7 z" fill="' + spec.nose + '" stroke="' + spec.nose + '" stroke-width="3" stroke-linejoin="round"/>';
  s += '<g class="mo-smile"><path d="M' + hx + ' ' + (ny + 8) + ' v3 M' + hx + ' ' + (ny + 11) + ' q-7 8 -15 2 M' + hx + ' ' + (ny + 11) + ' q7 8 15 2" stroke="' + dk + '" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
  s += '<g class="mo-open"><path d="M' + (hx - 9) + ' ' + (ny + 9) + ' q9 20 18 0 z" fill="#e8607e" stroke="' + dk + '" stroke-width="2.4" stroke-linejoin="round"/></g>';
  // whiskers + blush
  s += '<g stroke="' + spec.whisk + '" stroke-width="1.7" stroke-linecap="round" fill="none" class="whisk"><path d="M' + (hx - 30) + ' ' + (ny + 3) + ' l-34 -6 M' + (hx - 30) + ' ' + (ny + 8) + ' l-36 3 M' + (hx - 28) + ' ' + (ny + 13) + ' l-32 11 M' + (hx + 30) + ' ' + (ny + 3) + ' l34 -6 M' + (hx + 30) + ' ' + (ny + 8) + ' l36 3 M' + (hx + 28) + ' ' + (ny + 13) + ' l32 11"/></g>';
  s += '<circle cx="' + (hx - 46) + '" cy="' + (ny + 4) + '" r="8" fill="#ff8fb0" opacity=".38"/><circle cx="' + (hx + 46) + '" cy="' + (ny + 4) + '" r="8" fill="#ff8fb0" opacity=".38"/>';
  // accessories on head
  var ac = spec.accc || '#ff9ec0';
  if (acc === 'bow') s += '<g transform="translate(' + (hx + 40) + ' ' + (hy - hry + 6) + ') rotate(18)"><path d="M0 0 l-17 -11 v22 z M0 0 l17 -11 v22 z" fill="' + ac + '" stroke="' + ac + '" stroke-width="3" stroke-linejoin="round"/><circle r="5" fill="#fff" opacity=".8"/></g>';
  if (acc === 'santa') s += '<g><path d="M' + (hx - 52) + ' ' + (hy - hry + 14) + ' Q' + (hx - 30) + ' ' + (hy - hry - 46) + ' ' + (hx + 12) + ' ' + (hy - hry - 38) + ' Q' + (hx + 52) + ' ' + (hy - hry - 28) + ' ' + (hx + 54) + ' ' + (hy - hry + 14) + ' Z" fill="#e8453c"/><rect x="' + (hx - 58) + '" y="' + (hy - hry + 6) + '" width="116" height="15" rx="8" fill="#fff"/><circle cx="' + (hx + 14) + '" cy="' + (hy - hry - 38) + '" r="9" fill="#fff"/></g>';
  if (acc === 'crown') s += '<path d="M' + (hx - 24) + ' ' + (hy - hry + 6) + ' l-3 -26 l15 14 l12 -22 l12 22 l15 -14 l-3 26 z" fill="' + ac + '" stroke="#e0a000" stroke-width="2.5" stroke-linejoin="round"/>';
  if (acc === 'flower') s += '<g transform="translate(' + (hx + 40) + ' ' + (hy - hry + 10) + ')">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-9" rx="6" ry="9" fill="' + ac + '" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="5" fill="#ffd23f"/></g>';
  if (acc === 'glasses') s += '<g fill="rgba(255,255,255,.25)" stroke="' + ac + '" stroke-width="3"><circle cx="' + (hx - ex) + '" cy="' + ey + '" r="15"/><circle cx="' + (hx + ex) + '" cy="' + ey + '" r="15"/><path d="M' + (hx - ex + 15) + ' ' + ey + ' h' + (2 * ex - 30) + '"/></g>';
  if (acc === 'moon') s += '<g transform="translate(' + (hx + 38) + ' ' + (hy - hry + 4) + ')"><path d="M0 -14 a14 14 0 1 0 12 20 a11 11 0 1 1 -12 -20z" fill="' + ac + '"/></g>';
  if (acc === 'cherry') s += '<g transform="translate(' + hx + ' ' + (hy - hry - 2) + ')"><path d="M0 4 q4 -16 14 -20" stroke="#4a8f3a" stroke-width="3" fill="none"/><circle cx="0" cy="6" r="9" fill="' + ac + '"/><circle cx="-3" cy="3" r="2.6" fill="#fff" opacity=".7"/></g>';
  if (acc === 'party') s += '<g transform="translate(' + (hx + 6) + ' ' + (hy - hry + 6) + ') rotate(10)"><path d="M-18 4 L0 -44 L18 4 Z" fill="' + ac + '" stroke="' + ac + '" stroke-width="3" stroke-linejoin="round"/><path d="M-11 -12 l22 0 M-14 -2 l28 0" stroke="#fff" stroke-width="3"/><circle cy="-46" r="6" fill="#ffd23f"/></g>';
  if (acc === 'headband') s += '<path d="M' + (hx - hrx + 6) + ' ' + (hy - hry + 22) + ' Q' + hx + ' ' + (hy - hry + 6) + ' ' + (hx + hrx - 6) + ' ' + (hy - hry + 22) + '" stroke="' + ac + '" stroke-width="8" fill="none" stroke-linecap="round"/>';

  if (acc === 'tophat') s += '<g transform="translate(' + hx + ' ' + (hy - hry + 6) + ') rotate(-4)"><rect x="-36" y="-8" width="72" height="13" rx="6.5" fill="#2a2630"/><rect x="-23" y="-54" width="46" height="50" rx="6" fill="#2a2630"/><rect x="-23" y="-22" width="46" height="9" fill="' + ac + '"/></g>';
  if (acc === 'phones') s += '<path d="M' + (hx - hrx + 8) + ' ' + (hy - 6) + ' Q' + hx + ' ' + (hy - hry - 30) + ' ' + (hx + hrx - 8) + ' ' + (hy - 6) + '" stroke="' + ac + '" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="' + (hx - hrx + 4) + '" cy="' + (hy + 2) + '" rx="12" ry="17" fill="' + ac + '" stroke="#fff" stroke-width="2.5"/><ellipse cx="' + (hx + hrx - 4) + '" cy="' + (hy + 2) + '" rx="12" ry="17" fill="' + ac + '" stroke="#fff" stroke-width="2.5"/>';
  if (acc === 'metro') s += '<g transform="translate(' + (hx + 34) + ' ' + (hy - hry + 6) + ')"><path d="M-13 0 L-6 -34 L6 -34 L13 0 Z" fill="' + ac + '" stroke="#6b4a2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 -4 L7 -38" stroke="#333" stroke-width="2.6" stroke-linecap="round"/><circle cx="5" cy="-27" r="4" fill="#e8453c"/></g>';
  if (acc === 'bun') s += '<g transform="translate(' + hx + ' ' + (hy - hry + 4) + ')"><ellipse rx="27" ry="15" fill="' + ac + '" stroke="#b97b34" stroke-width="2.5"/><path d="M-15 -1 h30 M0 -10 v18" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></g>';
  if (acc === 'wool') s += '<g transform="translate(' + hx + ' ' + (hy - hry + 4) + ')" fill="#fff" stroke="#d9cfe0" stroke-width="2"><circle cx="-18" cy="-4" r="13"/><circle cx="0" cy="-12" r="15"/><circle cx="18" cy="-4" r="13"/></g>';
  if (acc === 'nightcap') s += '<g transform="translate(' + (hx - 6) + ' ' + (hy - hry + 8) + ')"><path d="M-44 4 Q-36 -42 6 -38 Q34 -34 52 -6 Q40 -22 22 -14 Q40 0 44 6 Z" fill="' + ac + '" stroke="#5a6fc0" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="-6" r="8" fill="#fff"/><rect x="-46" y="-2" width="92" height="11" rx="5.5" fill="#fff" stroke="#d9d9ea" stroke-width="2"/></g>';
  if (acc === 'notebadge') s += '<g transform="translate(' + hx + ' ' + (hy - hry + 20) + ')"><circle r="14" fill="' + ac + '" stroke="#fff" stroke-width="2.5"/><path d="M-3 6 V-8 l9 -2 v13" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-5" cy="6.5" rx="4" ry="3" fill="#fff"/><ellipse cx="4" cy="3.5" rx="4" ry="3" fill="#fff"/></g>';
  if (acc === 'sailor') s += '<g transform="translate(' + hx + ' ' + (hy - hry + 8) + ')"><ellipse rx="42" ry="10" fill="#fff" stroke="#cfd8e0" stroke-width="2.5"/><path d="M-30 -3 Q0 -30 30 -3 Z" fill="#fff" stroke="#cfd8e0" stroke-width="2.5"/><rect x="-31" y="-8" width="62" height="7" fill="' + ac + '"/></g>';
  s += '</g>'; // head
  if (o.view !== 'head') {
    var ny2 = hy + hry - 4;

    var nk = o.neck || spec.neck;
    if (nk === 'bowtie') s += '<g transform="translate(' + hx + ' ' + (ny2 + 14) + ')"><path d="M0 0 L-19 -12 V12 Z M0 0 L19 -12 V12 Z" fill="' + ac + '" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle r="5.5" fill="#fff" opacity=".85"/></g>';
    if (nk === 'drum') s += '<g transform="translate(100 ' + (bcy + 10) + ')"><rect x="-27" y="-12" width="54" height="30" rx="6" fill="#e8453c" stroke="#6b4a4a" stroke-width="2.5"/><path d="M-27 -2 l13 20 M-13 -2 l13 20 M1 -2 l13 20 M15 -2 l12 18" stroke="#fff" stroke-width="2" opacity=".7"/><ellipse cy="-12" rx="27" ry="8" fill="#fff3d6" stroke="#6b4a4a" stroke-width="2.5"/><path d="M-6 -26 l-20 -10 M6 -26 l20 -10" stroke="#8a5a3a" stroke-width="4" stroke-linecap="round"/></g>';
    if (acc === 'scarf') s += '<g><path d="M' + (hx - 52) + ' ' + ny2 + ' Q' + hx + ' ' + (ny2 + 22) + ' ' + (hx + 52) + ' ' + ny2 + ' l-4 14 Q' + hx + ' ' + (ny2 + 34) + ' ' + (hx - 48) + ' ' + (ny2 + 14) + ' Z" fill="' + ac + '"/><path d="M' + (hx + 28) + ' ' + (ny2 + 22) + ' l8 34 l16 -6 l-8 -30 z" fill="' + ac + '"/></g>';
    if (acc === 'santa' || o.festive) s += '<g><path d="M' + (hx - 50) + ' ' + ny2 + ' Q' + hx + ' ' + (ny2 + 22) + ' ' + (hx + 50) + ' ' + ny2 + ' l-4 12 Q' + hx + ' ' + (ny2 + 30) + ' ' + (hx - 46) + ' ' + (ny2 + 12) + ' Z" fill="#3aa57a"/></g>';
    if (acc === 'bandana') s += '<path d="M' + (hx - 50) + ' ' + ny2 + ' Q' + hx + ' ' + (ny2 + 16) + ' ' + (hx + 50) + ' ' + ny2 + ' L' + hx + ' ' + (ny2 + 44) + ' Z" fill="' + ac + '"/>';
    if (acc === 'bell') s += '<path d="M' + (hx - 40) + ' ' + ny2 + ' Q' + hx + ' ' + (ny2 + 16) + ' ' + (hx + 40) + ' ' + ny2 + '" stroke="' + ac + '" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="' + hx + '" cy="' + (ny2 + 14) + '" r="7" fill="#ffd23f" stroke="#e0a000" stroke-width="2"/>';
  }
  return s + '</svg>';
}

/* Cat wrapper element html. mood classes toggled by JS: happy, sleepy, yawn, tilt, dance */
function catEl(id, o) {
  o = o || {};
  var spec = CAT_BY[id] || CATS[0];
  return '<div class="catwrap ' + (o.anim ? 'anim ' : '') + (o.cls || '') + '" data-cat="' + spec.id + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>' + catSVG(spec, o) + '</div>';
}

/* little SVG icons */
var ICON = {
  paw: '<svg viewBox="0 0 40 40" class="ico"><ellipse cx="20" cy="26" rx="10" ry="8.5" fill="currentColor"/><ellipse cx="8" cy="17" rx="4.2" ry="5.4" fill="currentColor"/><ellipse cx="15.5" cy="10.5" rx="4.2" ry="5.6" fill="currentColor"/><ellipse cx="24.5" cy="10.5" rx="4.2" ry="5.6" fill="currentColor"/><ellipse cx="32" cy="17" rx="4.2" ry="5.4" fill="currentColor"/></svg>',
  fish: '<svg viewBox="0 0 48 28" class="ico"><path d="M4 14 Q16 0 32 12 L44 3 V25 L32 16 Q16 28 4 14Z" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>',
  star: '<svg viewBox="0 0 40 40" class="ico"><path d="M20 3 l5 11.5 12.5 1.2 -9.4 8.4 2.8 12.4 L20 30 9.1 36.5 l2.8 -12.4 -9.4 -8.4 L15 14.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  note: '<svg viewBox="0 0 40 40" class="ico"><path d="M15 28 V8 l18 -4 v20" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="11" cy="29" rx="6.5" ry="5" fill="currentColor"/><ellipse cx="29" cy="25" rx="6.5" ry="5" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 40 40" class="ico"><path d="M25 7 L12 20 25 33" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 40 40" class="ico"><circle cx="20" cy="20" r="6" fill="none" stroke="currentColor" stroke-width="4"/><path d="M20 3v6 M20 31v6 M3 20h6 M31 20h6 M8 8l4 4 M28 28l4 4 M32 8l-4 4 M12 28l-4 4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 40 40" class="ico"><path d="M12 6 L32 20 12 34z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  stop: '<svg viewBox="0 0 40 40" class="ico"><rect x="9" y="9" width="22" height="22" rx="5" fill="currentColor"/></svg>',
  redo: '<svg viewBox="0 0 40 40" class="ico"><path d="M32 20a12 12 0 1 1 -4 -9" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><path d="M30 4 v9 h-9" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mic: '<svg viewBox="0 0 40 40" class="ico"><rect x="14" y="5" width="12" height="20" rx="6" fill="currentColor"/><path d="M8 19a12 12 0 0 0 24 0 M20 31v5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  heart: '<svg viewBox="0 0 40 36" class="ico"><path d="M20 33 C4 22 2 12 9 7 c5 -3 9 0 11 4 c2 -4 6 -7 11 -4 c7 5 5 15 -11 26z" fill="currentColor"/></svg>',
  skip: '<svg viewBox="0 0 40 40" class="ico"><path d="M8 7 L24 20 8 33z M27 7 v26" fill="currentColor" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  snow: '<svg viewBox="0 0 40 40" class="ico"><path d="M20 3v34 M5 11l30 18 M35 11L5 29" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>'
};
/* sleeping loaf cat (sits on the piano edge) */
function sleepCatSVG() {
  return '<svg viewBox="0 0 200 90" class="sleepcat"><g class="sc-body"><path d="M10 80 Q8 40 60 36 Q120 30 160 46 Q196 58 190 80 Z" fill="#c9a37a"/><path d="M60 44 q10 -8 20 0 M96 40 q10 -8 20 0 M130 46 q10 -6 20 2" stroke="#9b7650" stroke-width="5" stroke-linecap="round" fill="none"/></g><g><ellipse cx="46" cy="58" rx="30" ry="24" fill="#d5b08a"/><path d="M24 44 L22 20 L44 36 Z M68 40 L76 18 L56 34 Z" fill="#d5b08a" stroke="#d5b08a" stroke-width="5" stroke-linejoin="round"/><path d="M36 58 q6 6 12 0 M52 58 q6 6 12 0" stroke="#4a3322" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M46 64 h6 l-3 4z" fill="#ff8fa3"/></g><g class="zzz" fill="#8a7fb0" font-family="ui-rounded,system-ui,sans-serif" font-weight="800"><text x="84" y="26" font-size="16" class="z1">z</text><text x="98" y="14" font-size="12" class="z2">z</text></g></svg>';
}
