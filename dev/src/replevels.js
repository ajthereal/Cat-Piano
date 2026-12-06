/* ==== World 3 levels, built from REP (repertoire.js) the same way LEVELS2 is built from SONGS2 ==== */
var LEVELS3 = [];
if (typeof REP !== 'undefined') REP.forEach(function (def) {
  var p = parseRep(def);
  if (!p.ok) { try { console.error('Broken repertoire song skipped: ' + p.error); } catch (e) {} return; }
  LEVELS3.push({ build: function () { return stepsFromSong(p); }, id: def.id, world: 3, title: def.title, sub: def.sub, page: def.page, hint: def.hint, song: def, parsed: p, cat: def.cat, tap: false, festive: false, boss: false, badge: 'R+L' });
});
