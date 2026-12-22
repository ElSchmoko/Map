/* A tool, not loaded by the page. It makes the outlines of the overview (COAST in app.js) from the borders in BX_DATA:
   node coast.js data.json > coast.json   (data.json: BX_DATA as JSON; takes about two minutes; run it again when borders change)
   Works at the size of the start picture (780 px high): bays under 8 px close, spits and islands get at least about 9 px, islands keep a 5 px strait. */
const fs = require('fs'), D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), TAU = Math.PI / 180, H0 = 780, R = 4;
const merc = c => [(c[0] + 180) / 360, (1 - Math.log(Math.tan(c[1] * TAU) + 1 / Math.cos(c[1] * TAU)) / Math.PI) / 2];
const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
function edt(m, w, h, want) {   // distance in pixels to the nearest pixel where m === want
  const INF = 1e12, d = new Float64Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), o = new Float64Array(n); for (let i = 0; i < d.length; i++) d[i] = m[i] === want ? 0 : INF;
  const line = len => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = d[y * w + x]; line(h); for (let y = 0; y < h; y++) d[y * w + x] = o[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = d[y * w + x]; line(w); for (let x = 0; x < w; x++) d[y * w + x] = Math.sqrt(o[x]); } return d;
}
const map = (d, fn) => { const o = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) o[i] = fn(d[i], i) ? 1 : 0; return o; };
const grow = (m, w, h, r) => map(edt(m, w, h, 1), d => d <= r), shrink = (m, w, h, r) => map(edt(m, w, h, 0), d => d > r);
const close = (m, w, h, r) => shrink(grow(m, w, h, r), w, h, r), open = (m, w, h, r) => grow(shrink(m, w, h, r), w, h, r);
function parts(m, w, h) { const id = new Int32Array(w * h), out = []; for (let s = 0; s < m.length; s++) { if (!m[s] || id[s]) continue; const n = out.length + 1, st = [s]; id[s] = n; let a = 0; while (st.length) { const p = st.pop(); a++; const x = p % w; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < m.length && m[q] && !id[q]) { id[q] = n; st.push(q); } } out.push({ n, a }); } return { id, out }; }
function fill(rings, w, h, T) { const m = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const xs = []; for (const r of rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[1] <= y + .5) !== (b[1] <= y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(w, Math.round(xs[i + 1])); x++) m[y * w + x] = 1; } return m; }
function gauss(m, w, h, s) { const r = Math.ceil(3 * s), k = []; let t = 0; for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / 2 / s / s); k.push(g); t += g; } let a = Float32Array.from(m), b = new Float32Array(a.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += a[y * w + Math.min(w - 1, Math.max(0, x + i))] * k[i + r]; b[y * w + x] = v / t; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += b[Math.min(h - 1, Math.max(0, y + i)) * w + x] * k[i + r]; a[y * w + x] = v / t; } return a; }
function trace(g, w, h) {   // marching squares at 0.5, rings as [x, y]
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : g[y * w + x], seg = new Map(), key = p => p[2], L = (x1, y1, x2, y2) => { const a = at(x1, y1), b = at(x2, y2), t = (0.5 - a) / (b - a); return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, x1 + ',' + y1 + (x2 > x1 ? 'h' : 'v')]; };   // points are named by the grid edge they lie on
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) { const c = (at(x, y) > .5 ? 1 : 0) | (at(x + 1, y) > .5 ? 2 : 0) | (at(x + 1, y + 1) > .5 ? 4 : 0) | (at(x, y + 1) > .5 ? 8 : 0); if (!c || c === 15) continue;
    const t = () => L(x, y, x + 1, y), r = () => L(x + 1, y, x + 1, y + 1), b = () => L(x, y + 1, x + 1, y + 1), l = () => L(x, y, x, y + 1), S = (p, q) => seg.set(key(p), [p, q]);
    switch (c) { case 1: S(l(), t()); break; case 2: S(t(), r()); break; case 3: S(l(), r()); break; case 4: S(r(), b()); break; case 5: S(l(), t()); S(r(), b()); break; case 6: S(t(), b()); break; case 7: S(l(), b()); break; case 8: S(b(), l()); break; case 9: S(b(), t()); break; case 10: S(t(), r()); S(b(), l()); break; case 11: S(b(), r()); break; case 12: S(r(), l()); break; case 13: S(r(), t()); break; case 14: S(t(), l()); break; } }
  const rings = []; while (seg.size) { let k = seg.keys().next().value; const ring = []; while (seg.has(k)) { const [p, q] = seg.get(k); seg.delete(k); ring.push(p); k = key(q); } rings.push(ring); } return rings;
}
function thin(r, tol) {   // Douglas-Peucker on a closed ring
  const n = r.length, far = r.reduce((b, p, i) => { const d = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); return d > b[0] ? [d, i] : b; }, [0, 0])[1], dp = a => { if (a.length < 3) return a; const s = a[0], e = a[a.length - 1], dx = e[0] - s[0], dy = e[1] - s[1], l = Math.hypot(dx, dy) || 1; let m = 0, mi = 0; for (let i = 1; i < a.length - 1; i++) { const d = Math.abs((a[i][0] - s[0]) * dy - (a[i][1] - s[1]) * dx) / l; if (d > m) { m = d; mi = i; } } return m > tol ? dp(a.slice(0, mi + 1)).slice(0, -1).concat(dp(a.slice(mi))) : [s, e]; };
  return dp(r.slice(0, far + 1)).slice(0, -1).concat(dp(r.slice(far).concat([r[0]])).slice(0, -1));
}
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; return Math.abs(a / 2); };
const calm = (r, sg) => { const n = r.length, cum = [0]; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const per = cum[n], m = Math.max(24, Math.round(per / (sg / 3))), st = per / m, o = []; for (let i = 0, k = 0; i < m; i++) { const d = i * st; while (cum[k + 1] < d) k++; const a = r[k], b = r[(k + 1) % n], t = (d - cum[k]) / (cum[k + 1] - cum[k] || 1); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  const q = Math.min(m >> 1, Math.ceil(2.6 * sg / st)); return o.map((_, i) => { let x = 0, y = 0, s = 0; for (let j = -q; j <= q; j++) { const g = Math.exp(-0.5 * (j * st / sg) ** 2), p = o[(i + j + m) % m]; x += p[0] * g; y += p[1] * g; s += g; } return [x / s, y / s]; }); };
const out = {};
const all = D.regPol.features.flatMap(f => polys(f).flatMap(p => p[0].map(merc))), bx = all.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [9, 9, -9, -9]), W = H0 / (bx[3] - bx[1]), M = 14, w = Math.ceil(((bx[2] - bx[0]) * W + 2 * M) * R), h = Math.ceil((H0 + 2 * M) * R);
out.frame = [bx[0], bx[1], 1 / (W * 10)];   // origin and size of a tenth of a pixel
for (const [v, src] of [['pol', D.regPol], ['pf', D.regPf]]) { out[v] = {};
  let coast = null; for (const f of src.features.slice().sort((a, b) => (b.properties.key === 'vorpommern') - (a.properties.key === 'vorpommern'))) { const key = f.properties.key, k = key === 'berlin' ? 0.62 : 1;   // Berlin is drawn enlarged, so it is rounded less
    let ps = polys(f).map(p => p[0].map(merc).map(q => [((q[0] - bx[0]) * W + M) * R, ((q[1] - bx[1]) * W + M) * R])).filter(r => area(r) / R / R > 60).sort((a, b) => area(b) - area(a)), done = new Uint8Array(w * h), rings = [];
    for (const r of ps) { let m = fill([r], w, h); if (key === 'brandenburg') m = map(m, (q, i) => q || coast[i]); m = close(m, w, h, (key === 'brandenburg' ? 5 : 4) * R * k); if (key === 'brandenburg') m = map(m, (q, i) => q && !coast[i]);
      if (key === 'vorpommern') { const core = open(m, w, h, 3.6 * R), nar = map(m, (q, i) => q && !core[i]), pt = parts(nar, w, h), keep = new Set(pt.out.filter(p => p.a / R / R > 26).map(p => p.n)), wide = grow(map(pt.id, q => keep.has(q)), w, h, 3.1 * R); m = map(m, (q, i) => q || wide[i]); m = close(m, w, h, 3 * R); }
      m = open(m, w, h, (key === 'vorpommern' ? 2.4 : 4) * R * k); if (key === 'brandenburg') { const pt = parts(m, w, h), big = pt.out.sort((a, b) => b.a - a.a)[0]; m = map(pt.id, q => q === big.n); }
      if (rings.length) { const zone = grow(done, w, h, 5 * R); m = map(m, (q, i) => q && !zone[i]); m = open(m, w, h, 2.4 * R); const pt = parts(m, w, h), big = pt.out.sort((a, b) => b.a - a.a)[0]; if (!big) continue; m = map(pt.id, q => q === big.n); }
      done = map(done, (q, i) => q || m[i]); const g = gauss(m, w, h, 1.2 * R * k), t = calm(trace(g, w, h).sort((a, b) => area(b) - area(a))[0], (key === 'vorpommern' ? 1.7 : 4) * R * k);
      rings.push(thin(t, 0.12 * R).map(q => [Math.round((q[0] + .5) / R * 10 - M * 10), Math.round((q[1] + .5) / R * 10 - M * 10)])); }
    if (key === 'vorpommern') coast = done; out[v][key] = rings.filter(r => area(r) > 6000).map(r => r.flat()); console.error(v, key, rings.map(r => r.length).join(' ')); } }
console.log(JSON.stringify(out));
