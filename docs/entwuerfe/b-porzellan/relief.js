/* Porcelain relief: turns area shapes into softly rounded tiles, lit from the top left. Plain JavaScript on float arrays
   (no canvas filters, so it looks the same in every browser), about 100–250 ms for a full screen.
   BX_RELIEF.tiles(shapes, opt) → { w, h, m, and one painter per kind of picture }
     shapes: [[ring, ring, …], …] in canvas pixels · opt: { w, h, k: pixels per css pixel, melt, bevel, pillow, seam, cut }
     seam: width of the joint between two shapes that touch; the outer edge keeps its size
     open: spits thinner than about twice this (css px) are left out
     within, reach: the calmer outline these shapes belong to; they are widened by reach (css px) and end at that outline · without: shapes taken out
     cut: shapes that stay seam/2 away from this body (a neighbour in another picture)
   .body(color)            opaque tiles with shaded, rounded edges and a fine contour all round
   .shadow(list, only)     soft shadows, list of [dx, dy, blur, strength] in css pixels; only = not under the tiles
   .window(list, color, near) white sheet with the tiles cut out, shadows around them and shading along their edges: the map shows through */
window.BX_RELIEF = (function () {
  function box(src, dst, w, h, r) {                        // one running average along x, written transposed: two calls give both directions
    var n = 2 * r + 1, inv = 1 / n;
    for (var y = 0; y < h; y++) { var o = y * w, s = 0, i;
      for (i = -r; i <= r; i++) s += src[o + (i < 0 ? 0 : i >= w ? w - 1 : i)];
      for (var x = 0; x < w; x++) { dst[x * h + y] = s * inv; var a = x - r, b = x + r + 1; s += src[o + (b >= w ? w - 1 : b)] - src[o + (a < 0 ? 0 : a)]; } }
  }
  function blur(src, w, h, sigma) {
    if (sigma < 0.4) return src.slice();
    var f = sigma > 7 ? Math.min(8, 1 << Math.floor(Math.log2(sigma / 3.4))) : 1; if (f > 1) return coarse(src, w, h, sigma, f);
    var a = src.slice(), b = new Float32Array(a.length), t = Math.sqrt(4 * sigma * sigma + 1), r0 = Math.max(1, Math.round((t - 1) / 2));
    for (var p = 0; p < 3; p++) { box(a, b, w, h, r0); box(b, a, h, w, r0); }
    return a;
  }
  function coarse(src, w, h, sigma, f) {                   // wide blurs are computed small and scaled up smoothly
    var W = Math.ceil(w / f) + 1, H = Math.ceil(h / f) + 1, s = new Float32Array(W * H), x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var sum = 0; for (var j = 0; j < f; j++) for (var i = 0; i < f; i++) sum += src[Math.min(h - 1, y * f + j) * w + Math.min(w - 1, x * f + i)]; s[y * W + x] = sum / (f * f); }
    s = blur(s, W, H, sigma / f); var out = new Float32Array(w * h), off = (f - 1) / 2;
    for (y = 0; y < h; y++) { var fy = Math.max(0, (y - off) / f), y0 = fy | 0, ty = fy - y0, a = y0 * W, b = Math.min(H - 1, y0 + 1) * W;
      for (x = 0; x < w; x++) { var fx = Math.max(0, (x - off) / f), x0 = fx | 0, tx = fx - x0, x1 = x0 + 1 < W ? x0 + 1 : x0;
        out[y * w + x] = (s[a + x0] * (1 - tx) + s[a + x1] * tx) * (1 - ty) + (s[b + x0] * (1 - tx) + s[b + x1] * tx) * ty; } }
    return out;
  }
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var L = (function () { var v = [-0.50, -0.62, 0.60], n = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / n; }); })();
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function put(w, h, fn) { var c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, s = 1234567;
    for (var i = 0, n = w * h; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; fn(i, d, i * 4, (s >> 12 & 1023) / 1023 - 0.5); }   // the last value is a little noise against banding
    x.putImageData(im, 0, 0); return c; }

  function tiles(shapes, o) {
    var w = o.w, h = o.h, k = o.k, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true }), i, j;
    var trace = function (x, rings, dx, dy) { x.beginPath(); rings.forEach(function (r) { for (var i = 0; i < r.length; i++) i ? x.lineTo(r[i][0] - dx, r[i][1] - dy) : x.moveTo(r[i][0] - dx, r[i][1] - dy); x.closePath(); }); };
    x.fillStyle = x.strokeStyle = '#000'; x.lineJoin = 'round'; x.lineWidth = (o.reach || 0.7) * 2 * k;
    shapes.forEach(function (s) { trace(x, s, 0, 0); x.fill('evenodd'); if (o.seam && shapes.length > 1 || o.reach) x.stroke(); });      // the stroke closes hairlines between neighbours
    if (o.within) { x.globalCompositeOperation = 'destination-in'; x.beginPath(); o.within.forEach(function (s) { s.forEach(function (r) { r.forEach(function (p, i) { i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); }); }); x.fill('evenodd'); }
    if (o.without) { x.globalCompositeOperation = 'destination-out'; o.without.forEach(function (s) { trace(x, s, 0, 0); x.fill('evenodd'); }); }
    if (o.cut) { x.globalCompositeOperation = 'destination-out'; x.lineWidth = (o.seam || 0) * k; o.cut.forEach(function (s) { trace(x, s, 0, 0); x.fill('evenodd'); x.stroke(); }); }
    var alpha = function (x) { var d = x.getImageData(0, 0, w, h).data, m = new Float32Array(w * h); for (var i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; return m; };
    var crumbs = function (U, min) {                       // loose bits left between two outlines
      var id = new Uint8Array(w * h), st = [], part; for (var s = 0; s < U.length; s++) { if (U[s] < 0.02 || id[s]) continue; st.push(s); id[s] = 1; part = []; while (st.length) { var p = st.pop(), x = p % w; part.push(p);
        if (x && !id[p - 1] && U[p - 1] >= 0.02) { id[p - 1] = 1; st.push(p - 1); } if (x < w - 1 && !id[p + 1] && U[p + 1] >= 0.02) { id[p + 1] = 1; st.push(p + 1); } if (p >= w && !id[p - w] && U[p - w] >= 0.02) { id[p - w] = 1; st.push(p - w); } if (p < w * (h - 1) && !id[p + w] && U[p + w] >= 0.02) { id[p + w] = 1; st.push(p + w); } }
        if (part.length < min) part.forEach(function (p) { U[p] = 0; }); } };
    var U = alpha(x), F, sg = Math.max(0.6, (o.melt || 0) * k), e = sg * 2.5066, t = o.trim || 0.5, S = null;
    if (o.open) { var th = blur(U, w, h, o.open * 0.7 * k); for (i = 0; i < th.length; i++) th[i] = th[i] > 0.92 ? 1 : 0; th = blur(th, w, h, o.open * 0.7 * k); for (i = 0; i < th.length; i++) if (th[i] < 0.02) U[i] = 0; }   // hooks thinner than twice this fall away
    if (o.within || o.open) crumbs(U, 700 * k * k);
    F = blur(U, w, h, sg); for (i = 0; i < U.length; i++) { F[i] = (F[i] - t) * e; U[i] = clamp(F[i] + 0.5); }                      // melt: small corners round off. F: pixels to the edge, positive inside
    if (o.seam && !o.cut && shapes.length > 1) {                                                                                // a joint is where two shapes, each grown by half its width, overlap
      var c2 = mk(w, h), x2 = c2.getContext('2d', { willReadFrequently: true }); x2.globalCompositeOperation = 'lighter'; x2.globalAlpha = 0.25;
      shapes.forEach(function (s) { var a = 1e9, b = 1e9, a2 = -1e9, b2 = -1e9, g = o.seam * k; s[0].forEach(function (p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); a2 = Math.max(a2, p[0]); b2 = Math.max(b2, p[1]); });
        a = Math.max(0, Math.floor(a - g)); b = Math.max(0, Math.floor(b - g)); a2 = Math.min(w, Math.ceil(a2 + g)); b2 = Math.min(h, Math.ceil(b2 + g)); if (a2 <= a || b2 <= b) return;
        var q = mk(a2 - a, b2 - b), y = q.getContext('2d'); y.lineJoin = 'round'; y.lineWidth = g; trace(y, s, a, b); y.fill('evenodd'); y.stroke(); x2.drawImage(q, a, b); });
      S = alpha(x2); for (i = 0; i < S.length; i++) S[i] = clamp(S[i] * 4 - 1);
      var bs = blur(S, w, h, 0.8 * k); for (i = 0; i < S.length; i++) S[i] = clamp((bs[i] - 0.4) * 2.6 * k + 0.5) * U[i];
    }
    var m = U; if (S) { m = new Float32Array(w * h); for (i = 0; i < m.length; i++) m[i] = U[i] * (1 - S[i]); }
    var N = null;
    function shade() {                                     // light minus the light on a flat top: > 0 lit edge, < 0 edge turned away; rim: how steep
      if (N) return N; var bev = o.bevel * k, B = blur(m, w, h, bev), P = blur(m, w, h, bev * 5), O = S ? blur(U, w, h, bev * 2) : null, H = new Float32Array(w * h), i, t;
      for (i = 0; i < H.length; i++) { t = Math.max(-0.7, Math.min(1, B[i] * 2 - 1)); H[i] = (1 - (1 - t) * (1 - t)) * bev * 0.95 + P[i] * bev * (o.pillow == null ? 1.6 : o.pillow); }
      var D = new Float32Array(w * h), R = new Float32Array(w * h);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { i = y * w + x; if (m[i] <= 0) continue;
        var gx = (H[x + 1 < w ? i + 1 : i] - H[x ? i - 1 : i]) / 2, gy = (H[y + 1 < h ? i + w : i] - H[y ? i - w : i]) / 2, q = 1 / Math.sqrt(gx * gx + gy * gy + 1), f = O ? 0.42 + 0.58 * clamp((1 - O[i]) * 2.4) : 1;   // along joints the edges are only half as deep
        D[i] = ((-gx * L[0] - gy * L[1] + L[2]) * q - L[2]) * f; R[i] = (1 - q) * f; }
      return N = { D: D, R: R };
    }
    function shadowField(list) { var S = new Float32Array(w * h); list.forEach(function (q) { var b = blur(U, w, h, q[2] * k), dx = Math.round(q[0] * k), dy = Math.round(q[1] * k), a = q[3];
      for (var y = Math.max(0, dy); y < h; y++) for (var x = Math.max(0, dx); x < w; x++) { var i = y * w + x; S[i] = 1 - (1 - S[i]) * (1 - a * b[(y - dy) * w + x - dx]); } }); return S; }
    var W = o.warm || [74, 60, 54], EDGE = [213, 207, 203], JOINT = [226, 221, 217], half = 0.5 * k;
    var E = null, line = function (i) {                                                                                         // the contour: one css pixel, just inside the edge
      if (!E) { var q = 1.2 + 0.9 * k; E = blur(U, w, h, q); q *= 2.5066; for (var n = 0; n < E.length; n++) E[n] = (E[n] - 0.5) * q; }   // wide enough that the distance still grows where the line has to end
      return U[i] > 0 ? clamp(half + 0.5 - Math.abs(E[i] - half)) : 0; };
    return { w: w, h: h, m: U,
      body: function (p) { var s = shade(); return put(w, h, function (i, d, j, n) { var a = U[i]; if (a <= 0) return;
        var D = s.D[i], dark = clamp(-D * p.dark + s.R[i] * p.rim), lit = clamp(D * p.light), l = p.edge === false ? 0 : line(i);
        for (var c = 0; c < 3; c++) { var v = p.top[c]; v += (p.low[c] - v) * dark; v += (p.high[c] - v) * lit; if (l) v += (Math.min(v, EDGE[c]) - v) * l; d[j + c] = v + n + 0.5; } d[j + 3] = a * 255 + 0.5; }); },
      shadow: function (list, only) { var S = shadowField(list); return put(w, h, function (i, d, j, n) { var a = S[i] * (only ? 1 - U[i] : 1); if (a <= 0.002) return; d[j] = W[0]; d[j + 1] = W[1]; d[j + 2] = W[2]; d[j + 3] = a * 255 + n + 0.5; }); },
      window: function (list, p, near) { var s = shade(), G = shadowField(list); return put(w, h, function (i, d, j, n) {
        var a = m[i], D = s.D[i], dark = a > 0 ? clamp(-D * p.dark + s.R[i] * p.rim) * a : 0, lit = a > 0 ? clamp(D * p.light) * a : 0, sh = G[i], out = 1 - U[i], jt = S ? S[i] : 0, l = line(i) * (1 - 0.85 * dark);
        var e = near ? 4 * near[i] * (1 - near[i]) * 0.3 : 0, A = dark + lit * (1 - dark); A = jt + A * (1 - jt); A = l + A * (1 - l); A = out + A * (1 - out); if (A < 0.002) return;
        for (var c = 0; c < 3; c++) { var v = p.low[c] * dark + 255 * lit * (1 - dark); v = JOINT[c] * jt + v * (1 - jt); v = EDGE[c] * l + v * (1 - l);   // inside: only shade, light, joints and the contour; outside: white paper darkened by the shadow
          v = ((255 + (W[c] - 255) * sh) * (1 - e) + W[c] * e) * out + v * (1 - out); d[j + c] = v / A + n + 0.5; } d[j + 3] = A * 255 + 0.5; }); } };
  }
  return { tiles: tiles, blur: blur };
})();
