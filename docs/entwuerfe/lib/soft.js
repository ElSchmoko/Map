/* Softer borders for the overview: simplify, then round. Neighbouring areas share their borders, so every border
   is cut into arcs at the points where three areas meet; an arc is simplified once and used by both sides (no gaps).
   BX_SOFT(collections, tol, rounds) → same collections with softened geometry. tol in degrees of latitude. */
(function () {
  function simplify(a, tol) {                              // Douglas-Peucker
    var K = 0.6;
    var keep = new Uint8Array(a.length), st = [[0, a.length - 1]]; keep[0] = keep[a.length - 1] = 1;
    while (st.length) { var q = st.pop(), s = a[q[0]], e = a[q[1]], dx = (e[0] - s[0]) * K, dy = e[1] - s[1], L = dx * dx + dy * dy, m = 0, mi = -1;
      for (var i = q[0] + 1; i < q[1]; i++) { var px = (a[i][0] - s[0]) * K, py = a[i][1] - s[1], t = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0, d = Math.hypot(px - t * dx, py - t * dy); if (d > m) { m = d; mi = i; } }
      if (m > tol) { keep[mi] = 1; st.push([q[0], mi], [mi, q[1]]); } }
    return a.filter(function (_, i) { return keep[i]; });
  }
  function chaikin(a, closed, rounds) {                    // Chaikin; ends of an open arc stay where they are
    for (var r = 0; r < rounds; r++) { var o = closed ? [] : [a[0]], n = a.length - 1;
      for (var i = 0; i < n; i++) { var p = a[i], q = a[i + 1]; if (closed || i > 0) o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25]); if (closed || i < n - 1) o.push([p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); }
      if (closed) o.push(o[0]); else o.push(a[n]); a = o; }
    return a;
  }
window.BX_SOFT = function (cols, tol, rounds) {
  var dp = function (a) { return simplify(a, tol); }, round = function (a, closed) { return chaikin(a, closed, rounds); };
  var key = function (p) { return p[0] + ',' + p[1]; }, nb = new Map(), each = function (fn) {
    cols.forEach(function (c) { (c.features || [c]).forEach(function (f) { var g = f.geometry; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(function (p) { p.forEach(fn); }); }); }); };
  each(function (r) { for (var i = 0, n = r.length - 1; i < n; i++) { var k = key(r[i]), s = nb.get(k); if (!s) nb.set(k, s = new Set()); s.add(key(r[(i + 1) % n])); s.add(key(r[(i + n - 1) % n])); } });
  var node = function (p) { return nb.get(key(p)).size > 2; }, cache = new Map();
  function arc(a) {                                       // same result whichever side asks
    var f = key(a[0]), l = key(a[a.length - 1]), f2 = key(a[1]), l2 = key(a[a.length - 2]), rev = f > l || (f === l && f2 > l2), id = rev ? l + '|' + l2 + '|' + f + '|' + a.length : f + '|' + f2 + '|' + l + '|' + a.length, c = cache.get(id);
    if (!c) { c = round(dp(rev ? a.slice().reverse() : a), false); cache.set(id, c); }
    return rev ? c.slice().reverse() : c;
  }
  function ring(r) {
    var n = r.length - 1, i0 = -1, i; for (i = 0; i < n; i++) if (node(r[i])) { i0 = i; break; }
    if (i0 < 0) {                                         // island or outer line without a meeting point: start at its smallest point
      for (i = 0, i0 = 0; i < n; i++) if (key(r[i]) < key(r[i0])) i0 = i;
      var c = r.slice(i0, n).concat(r.slice(0, i0 + 1)), h = c.length >> 1, s = dp(c.slice(0, h + 1)).concat(dp(c.slice(h)).slice(1)); return s.length < 5 ? round(c, true) : round(s, true);
    }
    var t = r.slice(i0, n).concat(r.slice(0, i0 + 1)), out = [t[0]], from = 0;
    for (i = 1; i < t.length; i++) if (i === t.length - 1 || node(t[i])) { out = out.concat(arc(t.slice(from, i + 1)).slice(1)); from = i; }
    return out;
  }
  return cols.map(function (c) { var one = function (f) { var g = f.geometry, P = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(function (p) { return p.map(ring).filter(function (r, i) { return i === 0 || r.length > 3; }); }).filter(function (p) { return p[0].length > 3; });
    return Object.assign({}, f, { geometry: { type: 'MultiPolygon', coordinates: P } }); }; return c.features ? Object.assign({}, c, { features: c.features.map(one) }) : one(c); });
};
window.BX_SOFT.line = function (l, tol, rounds) { return chaikin(simplify(l, tol), false, rounds); };
})();
/* Outer line of a set of areas: the edges that belong to one area only, joined into rings.
   BX_OUTLINE(collection, prop) → one feature per value of prop (or a single feature without prop). */
window.BX_OUTLINE = function (col, prop) {
  var groups = new Map(), key = function (p) { return p[0] + ',' + p[1]; };
  col.features.forEach(function (f) { var g = prop ? f.properties[prop] : ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); });
  return Array.from(groups).map(function (e) {
    var edges = new Map();
    e[1].forEach(function (f) { var g = f.geometry; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(function (p) { p.forEach(function (r) {
      for (var i = 0; i < r.length - 1; i++) { var a = key(r[i]), b = key(r[i + 1]); if (a === b) continue; if (edges.has(b + '|' + a)) edges.delete(b + '|' + a); else edges.set(a + '|' + b, [r[i], r[i + 1]]); } }); }); });
    var from = new Map(); edges.forEach(function (s) { var k = key(s[0]); if (!from.has(k)) from.set(k, []); from.get(k).push(s); });
    var rings = [];
    from.forEach(function (list) { while (list.length) { var s = list.pop(), r = [s[0], s[1]], k0 = key(s[0]), k = key(s[1]), guard = 0;
      while (k !== k0 && guard++ < 1e5) { var n = from.get(k); if (!n || !n.length) break; s = n.pop(); r.push(s[1]); k = key(s[1]); }
      if (k === k0 && r.length > 3) rings.push(r); } });
    var area = function (r) { for (var a = 0, i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a / 2; };
    var inside = function (p, r) { for (var c = false, i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
    rings.sort(function (a, b) { return Math.abs(area(b)) - Math.abs(area(a)); });
    var polys = [], sign = rings.length ? Math.sign(area(rings[0])) : 1;
    rings.forEach(function (r) { if (Math.sign(area(r)) === sign) polys.push([r]); else { var h = polys.find(function (p) { return inside(r[0], p[0]); }); if (h) h.push(r); } });
    return { type: 'Feature', properties: prop ? { key: e[0] } : {}, geometry: { type: 'MultiPolygon', coordinates: polys } };
  });
};
/* Everything the overview needs, softened. tol: 0.006 (light) … 0.016 (strong), rounds 2–3.
   → { outline, mask, pol: { areas, regions, lines, regLines }, pf: { … } }
   outline/mask: one feature (mask = the world without the Bistum). areas/regions: fills with the original properties and ids.
   lines/regLines: only the borders inside, as MultiLineStrings; draw these instead of polygon outlines, then nothing doubles up at the edge.
   Draw order: fills, lines, mask, outline: the mask hides the small overlaps along the edge. */
window.BX_OVERVIEW = function (D, tol, rounds) {
  var fc = function (f) { return { type: 'FeatureCollection', features: f }; }, key = function (p) { return p[0] + ',' + p[1]; };
  var outline = window.BX_SOFT([D.bistum], tol, rounds)[0];
  var mask = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-40, 20], [60, 20], [60, 80], [-40, 80], [-40, 20]]].concat(outline.geometry.coordinates.map(function (p) { return p[0]; })) } };
  function inner(col, across) {
    var E = new Map(), G = new Map();
    col.features.forEach(function (f) { var g = f.geometry; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(function (p) { p.forEach(function (r) {
      for (var i = 0; i < r.length - 1; i++) { var a = key(r[i]), b = key(r[i + 1]); if (a === b) continue; var k = a < b ? a + '|' + b : b + '|' + a, e = E.get(k); if (!e) E.set(k, { p: r[i], q: r[i + 1], own: [f] }); else if (e.own.indexOf(f) < 0) e.own.push(f); } }); }); });
    E.forEach(function (e) { if (e.own.length < 2 || (across && (e.own[0].properties.region === e.own[1].properties.region || e.own.some(function (f) { return f.properties.region === 'berlin'; })))) return;
      [[e.p, e.q], [e.q, e.p]].forEach(function (s) { var k = key(s[0]); if (!G.has(k)) G.set(k, []); G.get(k).push(s[1]); }); });
    var seen = new Set(), out = [], id = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
    var pt = function (k) { return k.split(',').map(Number); };
    var walk = function (k0, n) { var line = [pt(k0), n], prev = k0, cur = key(n); seen.add(id(k0, cur));
      while (G.get(cur).length === 2 && cur !== k0) { var nx = G.get(cur).find(function (q) { return key(q) !== prev; }); if (!nx || seen.has(id(cur, key(nx)))) break; seen.add(id(cur, key(nx))); line.push(nx); prev = cur; cur = key(nx); }
      if (line.length > 2) out.push(line); };
    G.forEach(function (ns, k) { if (ns.length !== 2) ns.forEach(function (n) { if (!seen.has(id(k, key(n)))) walk(k, n); }); });
    G.forEach(function (ns, k) { ns.forEach(function (n) { if (!seen.has(id(k, key(n)))) walk(k, n); }); });
    var soft = out.map(function (l) { var s = window.BX_SOFT.line(l, tol, rounds); return s; });
    return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: soft } };
  }
  // Berlin lies inside: its line is one closed ring, softened on its own (city and state borders do not share every vertex)
  function regLines(col, regs) { var l = inner(col, true), b = window.BX_SOFT([regs.features.find(function (f) { return f.properties.key === 'berlin'; })], tol * 0.7, rounds)[0];
    b.geometry.coordinates.forEach(function (p) { l.geometry.coordinates.push(p[0]); }); return l; }
  var res = { outline: outline, mask: mask };
  [['pol', D.regPol], ['pf', D.regPf]].forEach(function (v) { var s = window.BX_SOFT([D[v[0]], v[1]], tol, rounds); res[v[0]] = { areas: s[0], regions: s[1], lines: inner(D[v[0]], false), regLines: regLines(D[v[0]], v[1]) }; });
  return res;
};
