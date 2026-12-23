/* Bistumsexplorer – Erzbistum Berlin
   Self-contained: MapLibre GL + bundled border/base data. No API key required. */
function BX_START(root, USERCFG) {
'use strict';

/* ------------------------------------------------------------------ config */
const CONFIG = Object.assign({
  adminEnabled: true,
  sharepoint: { siteUrl: '', locationsList: 'Bistumsexplorer Standorte', settingsList: 'Bistumsexplorer Einstellungen' },
  geocoder: 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&q={q}',
  tilesUrl: (typeof BX_BASE === 'string' ? BX_BASE : '') + 'tiles/',   // folder with the bundled OpenStreetMap tiles; optional
}, window.BX_CONFIG || {}, USERCFG || {});
CONFIG.sharepoint = Object.assign({ siteUrl: '', locationsList: 'Bistumsexplorer Standorte', settingsList: 'Bistumsexplorer Einstellungen' }, (window.BX_CONFIG || {}).sharepoint, (USERCFG || {}).sharepoint);

const BUILTIN_PROVIDERS = [
  { id: 'auto', name: 'Automatisch', type: 'auto', builtin: true,
    note: 'Nimmt die mitgelieferte OpenStreetMap-Karte. Fehlt sie, den ersten erreichbaren Dienst: basemap.de Vektor, OpenFreeMap, basemap.de Raster, TopPlusOpen.' },
  { id: 'builtin', name: 'Nur integrierte Karte', type: 'builtin', builtin: true,
    note: 'In der Datei enthalten. Kein Dienst, kein API-Schlüssel, funktioniert offline.' },
  { id: 'basemapde-vektor', name: 'basemap.de Web Vektor Grau (BKG)', type: 'vector', builtin: true,
    url: 'https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/styles/bm_web_gry.json',
    attribution: '© basemap.de / BKG', note: 'Amtliche Vektorkarte von Bund und Ländern. Ohne API-Schlüssel.' },
  { id: 'openfreemap', name: 'OpenFreeMap Positron', type: 'vector', builtin: true,
    url: 'https://tiles.openfreemap.org/styles/positron',
    attribution: '© OpenFreeMap · OpenMapTiles · OpenStreetMap', note: 'Freie Vektorkarte aus OpenStreetMap-Daten. Ohne API-Schlüssel, ohne Zugriffsgrenze.' },
  { id: 'basemapde-raster', name: 'basemap.de Web Raster Grau (BKG)', type: 'raster', builtin: true,
    url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_grau/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png',
    attribution: '© basemap.de / BKG', note: 'Dieselbe amtliche Karte als Bildkacheln. Ohne API-Schlüssel.' },
  { id: 'topplus', name: 'TopPlusOpen Light Grau (BKG)', type: 'raster', builtin: true,
    url: 'https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web_light_grau/default/WEBMERCATOR/{z}/{y}/{x}.png',
    attribution: '© BKG, dl-de/by-2-0', note: 'Reduzierte Webkarte des Bundesamts für Kartographie und Geodäsie. Ohne API-Schlüssel.' },
  { id: 'osm', name: 'OpenStreetMap Standard', type: 'raster', builtin: true,
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© OpenStreetMap-Mitwirkende',
    note: 'Ohne API-Schlüssel; nur für geringe Zugriffszahlen gedacht. Wird in Graustufen dargestellt.' },
];
const AUTO_CHAIN = ['basemapde-vektor', 'openfreemap', 'basemapde-raster', 'topplus'];
const GEOCODERS = ['https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&q={q}', 'https://photon.komoot.io/api/?limit=1&lang=de&q={q}'];

const D = window.BX_DATA;
/* The border data contains slivers: strips a few metres wide along borders that two sources draw differently (73 for Vorpommern alone).
   Drawn large they look like dashes and they stretch the frame. Real islands stay: they are also in the outline of the Bistum. */
(function clean() {
  if (D.cleaned) return; D.cleaned = true;
  const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, id = r => r.length + '|' + Math.min(...r.map(c => c[0])) + '|' + Math.min(...r.map(c => c[1]));
  const size = r => { let a = 0, p = 0; for (let i = 1; i < r.length; i++) { a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; p += Math.hypot((r[i][0] - r[i - 1][0]) * 0.6, r[i][1] - r[i - 1][1]); } return { a: Math.abs(a / 2) * 7400, w: p ? Math.abs(a / 2) * 0.6 / p * 111 : 0 }; };   // km², mean width in km
  const isles = new Set(polys(D.bistum).map(p => id(p[0])));
  for (const k of ['pol', 'pf', 'regPol', 'regPf']) for (const f of D[k].features) {
    const all = polys(f), good = all.map(p => p.filter((r, i) => !i || size(r).a > 0.5)).filter(p => { const s = size(p[0]); return s.a > 2 || s.w > 0.3 || isles.has(id(p[0])); });
    if (!good.length) continue; const n = good.reduce((m, p) => m + p.length, 0) !== all.reduce((m, p) => m + p.length, 0); if (!n) continue;
    f.geometry = { type: 'MultiPolygon', coordinates: good };
    const xs = good.flatMap(p => p[0].map(c => c[0])), ys = good.flatMap(p => p[0].map(c => c[1])); f.properties.bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
})();
const RED = '#CC1517', RED_D = '#a51113', BG = '#ffffff', INK = '#1f1e1d', LINE = '#3a3a3a', LAND = '#f4f2f1';
const C = { water: '#d9e4ea', green: '#eaeee6', built: '#ffffff', minor: '#ffffff', mid: '#ffffff', main: '#ffffff', mw: '#ffffff', rail: '#e2dedb' };
const REGIONS = ['berlin', 'brandenburg', 'vorpommern'];
const REGION_NAME = { berlin: 'Berlin', brandenburg: 'Brandenburg', vorpommern: 'Vorpommern' };
const VIEW_NOUN = { pol: ['Bezirk', 'Bezirke', 'Landkreis', 'Landkreise'], pf: ['Pfarrei', 'Pfarreien', 'Pfarrei', 'Pfarreien'] };

const $ = (s, r) => (r || root).querySelector(s);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('aria-')) e.setAttribute(k, String(v));
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
const ICON = {
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.500V12l3 2"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c2.5 2.800 2.5 14.200 0 17M12 3.500c-2.5 2.800-2.5 14.200 0 17"/></svg>',
  route: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18H7a3 3 0 0 1 0-6h10a3 3 0 0 0 0-6h-2"/><circle cx="12" cy="18" r="2"/><path d="m12 3 3 3-3 3"/></svg>',
};
/* one small line icon per Caritas category; also drawn inside the pins */
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const CAT_ICON = {
  adoption: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.400-7.5 10-7.5 10Z',
  asb: 'M4 5h16v10.5H10L5.5 19.500v-4H4ZM8 9h8M8 12h5',
  alter: 'M3.5 11.500 12 4l8.5 7.500M6 10v10h12V10M12 12.500v4.500M9.750 14.750h4.500',
  behinderungen: circ(12, 12, 9) + circ(12, 7.300, 0.700) + 'M7.500 10.200h9M12 10.200v4l-2.400 4M12 14.200l2.400 4',
  betreuungen: 'M12 4v16M8 20h8M5.500 8h13M5.500 8 3 14h5L5.500 8ZM18.500 8 16 14h5l-2.500-6Z',
  carisatt: 'M4 10h16l-1.600 9.500H5.600L4 10ZM8.500 10l3-5.500M15.500 10l-3-5.500',
  migration: circ(12, 12, 9) + 'M3 12h18M12 3c3.200 3 3.200 15 0 18M12 3c-3.200 3-3.200 15 0 18',
  frauen: circ(12, 8.500, 5.500) + 'M12 14v7M9 18h6',
  hospiz: 'M9 11.500h6V20H9ZM12 11.500V9.500M12 3c1.700 1.900 2.200 3.100 2.200 4a2.200 2.200 0 0 1-4.400 0c0-.900.500-2.100 2.200-4Z',
  familie: circ(7.500, 6.500, 2) + circ(16.500, 6.500, 2) + circ(12, 13.200, 1.600) + 'M4 19v-5a3.500 3.500 0 0 1 6-2.400M20 19v-5a3.500 3.500 0 0 0-6-2.400M9.500 20v-1.500a2.500 2.500 0 0 1 5 0V20',
  kinderschutz: 'M12 3l7 3v5c0 4.600-3 8.200-7 10-4-1.800-7-5.400-7-10V6l7-3ZM9 12l2.200 2.200L15.200 10.300',
  kitas: 'M4 13h7v7H4ZM13 13h7v7h-7ZM8.500 4h7v7h-7Z',
  krisen: circ(12, 12, 9) + circ(12, 12, 3.500) + 'M5.600 5.600l3.900 3.900M14.500 14.500l3.900 3.900M18.400 5.600l-3.900 3.900M9.500 14.500l-3.900 3.900',
  schulden: circ(12, 12, 9) + 'M15.200 8.700a4.200 4.200 0 1 0 0 6.600M7.500 11h5M7.500 13.200h5',
  stromspar: 'M9.500 17.500h5M10.500 20.500h3M12 3a6 6 0 0 0-3.700 10.700c.500.400.700.900.700 1.300h6c0-.400.200-.900.700-1.300A6 6 0 0 0 12 3Z',
  sucht: 'M10 14.200a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.500l-1 1M14 9.800a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.500l1-1',
  vormundschaft: 'M3 12a9 9 0 0 1 18 0ZM12 12v6.500a2 2 0 0 1-4 0M12 3V2',
  wohnungsnot: 'M3.500 11.500 12 4l8.500 7.500M6 10v10h12V10M10 20v-5.500h4V20',
  bezirk: circ(12, 7.500, 3.300) + 'M5 20.500c.700-4 3.400-6.500 7-6.500s6.300 2.500 7 6.500',
  schwanger: 'M13 4.500a7.500 7.500 0 0 1 7.500 7.500H13ZM3 6.500h2.300l1.700 5.500h13.500a6 6 0 0 1-6 5.500h-3A6 6 0 0 1 6 12' + circ(8.500, 20, 1.500) + circ(16.500, 20, 1.500),
};
for (const k in CAT_ICON) CAT_ICON[k] = CAT_ICON[k].replace(/(\.\d*?[1-9])0+\b/g, '$1').replace(/\.0+\b/g, '');
// icon for a category: by its key, otherwise by words in its name (categories from the list are free text)
const ICON_WORDS = [['bezirksbeauftrag', 'bezirk'], ['sucht', 'sucht'], ['mental', 'krisen'], ['suizid', 'krisen'], ['psych', 'krisen'], ['krise', 'krisen'], ['wohnungslos', 'wohnungsnot'], ['wohnungsnot', 'wohnungsnot'],
  ['existenz', 'carisatt'], ['carisatt', 'carisatt'], ['migration', 'migration'], ['flucht', 'migration'], ['schwanger', 'schwanger'], ['frauen', 'frauen'], ['kinderschutz', 'kinderschutz'],
  ['kinder', 'familie'], ['familie', 'familie'], ['jugend', 'familie'], ['schuld', 'schulden'], ['insolvenz', 'schulden'], ['hospiz', 'hospiz'], ['vormund', 'vormundschaft'], ['betreuung', 'betreuungen'],
  ['adoption', 'adoption'], ['kita', 'kitas'], ['pflege', 'alter'], ['alter', 'alter'], ['behinder', 'behinderungen'], ['stromspar', 'stromspar'], ['beratung', 'asb']];
function iconOf(k) {
  if (!k) return null; if (CAT_ICON[k]) return k;
  const c = (typeof S !== 'undefined' && S.categories.find(c => c.key === k)), n = norm(c ? c.name : k), w = ICON_WORDS.find(([word]) => n.includes(word));
  return w ? w[1] : null;
}
const catIcon = k => `<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${CAT_ICON[iconOf(k)] || circ(12, 12, 3)}"/></svg>`;
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/* one status line tells screen readers what changed; focus survives when a list is drawn again (rows carry data-k) */
const live = $('#live');
function say(t) { if (live && live.textContent !== t) live.textContent = t; }
const activeEl = () => root.getRootNode().activeElement;
function keepFocus(box, draw, fallback) {
  const a = activeEl(), had = a && box.contains(a), k = had && a.dataset.k; draw();
  if (!had) return; const n = k && [...box.querySelectorAll('[data-k]')].find(e => e.dataset.k === k), t = n || (fallback && fallback()); if (t) t.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ geometry helpers */
function inRing(x, y, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function inPoly(x, y, p) { if (!inRing(x, y, p[0])) return false; for (let i = 1; i < p.length; i++) if (inRing(x, y, p[i])) return false; return true; }
function inFeature(x, y, f) {
  const b = f.properties.bbox;
  if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
  const g = f.geometry;
  return g.type === 'Polygon' ? inPoly(x, y, g.coordinates) : g.coordinates.some(p => inPoly(x, y, p));
}
const distIdx = { pol: {}, pf: {} };
for (const v of ['pol', 'pf']) for (const f of D[v].features) distIdx[v][f.properties.key] = f;
const regIdx = { pol: {}, pf: {} };
D.regPol.features.forEach(f => regIdx.pol[f.properties.key] = f);
D.regPf.features.forEach(f => regIdx.pf[f.properties.key] = f);
function districtAt(v, x, y) {
  for (const f of D[v].features) if (inFeature(x, y, f)) return f;
  let best = null, bd = 1e9;   // points on the simplified edge: nearest label point
  for (const f of D[v].features) { const p = f.properties.lp, d = Math.hypot(p[0] - x, (p[1] - y) * 1.6); if (d < bd) { bd = d; best = f; } }
  return best;
}
function catKeyFor(token) {
  const t = String(token == null ? '' : token).trim(); if (!t) return null;
  const n = norm(t);
  let c = S.categories.find(c => c.key === t) || S.categories.find(c => norm(c.name) === n);
  if (!c) { c = { key: 'c-' + n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name: t }; S.categories.push(c); }
  return c.key;
}
const hasPos = l => isFinite(l.lat) && isFinite(l.lng) && l.lat != null && l.lng != null;
function assign(loc) {
  loc.cats = [...new Set((loc.cats || []).map(catKeyFor).filter(Boolean))];
  loc._d = {}; loc._r = {};
  if (hasPos(loc)) for (const v of ['pol', 'pf']) { const f = districtAt(v, loc.lng, loc.lat); loc._d[v] = f.properties.key; loc._r[v] = f.properties.region; }
  const areaName = v => loc._d[v] ? distIdx[v][loc._d[v]].properties.name : '';
  loc._s = norm([loc.name, loc.street, loc.zip, loc.city, loc.cats.map(catName).join(' '), areaName('pol'), areaName('pf'), REGION_NAME[loc._r.pol] || ''].join(' '));
}
const catName = k => (S.categories.find(c => c.key === k) || { name: k }).name;

/* ------------------------------------------------------------------ data store (SharePoint list or local) */
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
             set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
             del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

const Store = {
  mode: 'local', error: '', canEdit: false, isEditor: false,
  cfg: Object.assign({}, CONFIG.sharepoint, LS.get('bx.sp', {})),
  siteUrl() {
    if (this.cfg.siteUrl) return this.cfg.siteUrl.replace(/\/$/, '');
    if (window._spPageContextInfo && _spPageContextInfo.webAbsoluteUrl) return _spPageContextInfo.webAbsoluteUrl;
    if (/\.sharepoint\.(com|de)$/.test(location.hostname)) {
      const m = location.pathname.match(/^\/(sites|teams)\/[^/]+/);
      return location.origin + (m ? m[0] : '');
    }
    return '';
  },
  async sp(path, opt) {
    opt = opt || {};
    const headers = Object.assign({ Accept: 'application/json;odata=nometadata' }, opt.headers || {});
    if (opt.method && opt.method !== 'GET') {
      headers['Content-Type'] = 'application/json;odata=nometadata';
      if (!this._digest || Date.now() > this._digestExp) {
        const r = await fetch(this.siteUrl() + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' }, credentials: 'include' });
        if (!r.ok) throw new Error('Anmeldung fehlgeschlagen (' + r.status + ')');
        const j = await r.json(); this._digest = j.FormDigestValue; this._digestExp = Date.now() + (j.FormDigestTimeoutSeconds - 60) * 1000;
      }
      headers['X-RequestDigest'] = this._digest;
    }
    const r = await fetch(/^https?:/.test(path) ? path : this.siteUrl() + path, Object.assign({ credentials: 'include' }, opt, { headers }));
    if (!r.ok) { let t = ''; try { t = (await r.json())['odata.error'].message.value; } catch (e) {} throw new Error(t || 'SharePoint antwortet mit ' + r.status); }
    return r.status === 204 ? null : r.json().catch(() => null);
  },
  list(name) { return "/_api/web/lists/getbytitle('" + encodeURIComponent(name.replace(/'/g, "''")) + "')"; },
  fromItem(it) {
    return { id: 'sp-' + it.Id, spId: it.Id, name: it.Title || '', cats: (Array.isArray(it.Kategorien) ? it.Kategorien : String(it.Kategorien || '').split(/[;\n]+/)).map(s => s.trim()).filter(Boolean), extra: it.Adresszusatz || '',
      street: it.Strasse || '', zip: it.PLZ || '', city: it.Ort || '', phone: it.Telefon || '', email: it.EMailAdresse || '', web: it.Website || '',
      hours: it.Oeffnungszeiten || '', desc: it.Beschreibung || '', lat: it.Lat == null || it.Lat === '' ? NaN : +it.Lat, lng: it.Lng == null || it.Lng === '' ? NaN : +it.Lng, active: it.Aktiv !== false };
  },
  toItem(l) {   // categories are written as their names, readable and editable in the list itself
    const it = { Title: l.name, Kategorien: (l.cats || []).map(catName).join('; '), Strasse: l.street || '', PLZ: l.zip || '', Ort: l.city || '', Adresszusatz: l.extra || '', Telefon: l.phone || '', EMailAdresse: l.email || '', Website: l.web || '',
      Oeffnungszeiten: l.hours || '', Beschreibung: l.desc || '', Lat: hasPos(l) ? l.lat : null, Lng: hasPos(l) ? l.lng : null, Aktiv: l.active !== false };
    if (this.fields) for (const k in it) if (k !== 'Title' && !this.fields.has(k)) delete it[k];   // a column the list does not have yet is left out
    return it;
  },
  async init() {
    this.mode = 'local'; this.error = ''; this.isEditor = false; this.canEdit = false;
    if (!this.siteUrl()) return;
    try {   // Verwaltung is for people who can edit the SharePoint site (members with "Bearbeiten", owners); anything unclear counts as no
      const w = await this.sp('/_api/web/EffectiveBasePermissions');
      this.isEditor = !!(w && w.Low != null && (Number(w.Low) & 4) !== 0);   // EditListItems
    } catch (e) { this.isEditor = false; }
    try {
      const j = await this.sp(this.list(this.cfg.locationsList) + '?$select=Id,EffectiveBasePermissions'); this.mode = 'sharepoint';
      try { this.fields = new Set((await this.sp(this.list(this.cfg.locationsList) + '/fields?$select=InternalName')).value.map(f => f.InternalName)); } catch (e) { this.fields = null; }
      const low = j && j.EffectiveBasePermissions ? Number(j.EffectiveBasePermissions.Low) : NaN;
      this.canEdit = !isNaN(low) && (low & 4) !== 0;   // EditListItems on the list itself
    }
    catch (e) { this.error = e.message; }
  },
  async loadLocations() {
    if (this.mode === 'sharepoint') {
      let url = this.list(this.cfg.locationsList) + '/items?$top=2000', out = [];
      while (url) { const j = await this.sp(url); out = out.concat(j.value.map(this.fromItem)); url = j['odata.nextLink'] || null; }
      return out;
    }
    return LS.get('bx.locations', null) || D.locations;
  },
  async saveLocation(l, all) {
    if (this.mode === 'sharepoint') {
      if (l.spId) await this.sp(this.list(this.cfg.locationsList) + '/items(' + l.spId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body: JSON.stringify(this.toItem(l)) });
      else { const j = await this.sp(this.list(this.cfg.locationsList) + '/items', { method: 'POST', body: JSON.stringify(this.toItem(l)) }); l.spId = j.Id; l.id = 'sp-' + j.Id; }
      return;
    }
    if (!LS.set('bx.locations', all.map(clean))) throw new Error('Speichern im Browser nicht möglich.');
  },
  async deleteLocation(l, all) {
    if (this.mode === 'sharepoint') return this.sp(this.list(this.cfg.locationsList) + '/items(' + l.spId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'DELETE' } });
    LS.set('bx.locations', all.map(clean));
  },
  async loadSettings() {
    if (this.mode === 'sharepoint') {
      try {
        const j = await this.sp(this.list(this.cfg.settingsList) + "/items?$filter=Title eq 'config'&$top=1");
        if (j.value[0]) { this._setId = j.value[0].Id; return JSON.parse(j.value[0].Wert || '{}'); }
      } catch (e) { this.error = 'Einstellungsliste: ' + e.message; }
      return {};
    }
    return LS.get('bx.settings', {});
  },
  async saveSettings(s) {
    if (this.mode === 'sharepoint') {
      const body = JSON.stringify({ Title: 'config', Wert: JSON.stringify(s) });
      if (this._setId) await this.sp(this.list(this.cfg.settingsList) + '/items(' + this._setId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body });
      else this._setId = (await this.sp(this.list(this.cfg.settingsList) + '/items', { method: 'POST', body })).Id;
      return;
    }
    LS.set('bx.settings', s);
  },
  async provision() {
    const mk = async (title, fields) => {
      try { await this.sp(this.list(title) + '?$select=Id'); }
      catch (e) { await this.sp('/_api/web/lists', { method: 'POST', body: JSON.stringify({ Title: title, BaseTemplate: 100 }) }); }
      const have = (await this.sp(this.list(title) + '/fields?$select=InternalName')).value.map(f => f.InternalName);
      for (const [n, type, extra] of fields) if (!have.includes(n))
        await this.sp(this.list(title) + '/fields/createfieldasxml', { method: 'POST', body: JSON.stringify({ parameters: { SchemaXml: `<Field Type="${type}" Name="${n}" StaticName="${n}" DisplayName="${n}" ${extra || ''}/>`, Options: 24 } }) });
      try {   // show every column in the list's default view, also for columns made by an earlier version
        const shownCols = (await this.sp(this.list(title) + '/DefaultView/ViewFields')).Items || [];
        for (const [n] of fields) if (!shownCols.includes(n)) await this.sp(this.list(title) + "/DefaultView/ViewFields/addviewfield('" + n + "')", { method: 'POST' });
      } catch (e) {}
    };
    await mk(this.cfg.locationsList, SP_FIELDS);
    await mk(this.cfg.settingsList, [['Wert', 'Note', 'RichText="FALSE" NumLines="20"']]);
    try { this.fields = new Set((await this.sp(this.list(this.cfg.locationsList) + '/fields?$select=InternalName')).value.map(f => f.InternalName)); } catch (e) {}
  },
};
const SP_FIELDS = [['Kategorien', 'Note', 'RichText="FALSE"'], ['Strasse', 'Text'], ['PLZ', 'Text'], ['Ort', 'Text'], ['Adresszusatz', 'Text'], ['Telefon', 'Text'], ['EMailAdresse', 'Text'],
  ['Website', 'Text'], ['Oeffnungszeiten', 'Text'], ['Beschreibung', 'Note', 'RichText="FALSE"'], ['Lat', 'Number', 'Decimals="6"'], ['Lng', 'Number', 'Decimals="6"'], ['Aktiv', 'Boolean']];
const clean = l => { const o = {}; for (const k in l) if (k[0] !== '_') o[k] = l[k]; return o; };

/* ------------------------------------------------------------------ state */
const S = { view: 'pol', region: null, district: null, cats: new Set(), locs: [], categories: D.cats.map(c => Object.assign({}, c)), sites: new Map(), settings: {}, sticky: null,
            provider: null, providerOk: false, providerMsg: '', provStatus: {}, used: null, sec: 'cats', active: null, back: null, provGlyphs: '' };
let map, flying = false, fitZoom = { all: 6, region: 8, district: 10 };
const providers = () => BUILTIN_PROVIDERS.concat(S.settings.customProviders || []);
const activeProvider = () => providers().find(p => p.id === (S.settings.provider || 'auto')) || BUILTIN_PROVIDERS[0];
const shown = l => l.active !== false && !!l._d.pol && (!S.cats.size || l.cats.some(c => S.cats.has(c)));
const visibleLocs = () => S.locs.filter(shown);
const compact = () => root.dataset.size === 'compact';

/* ------------------------------------------------------------------ bundled OpenStreetMap tiles and Inter glyphs (no outside service) */
async function gunzip(u8) { return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
const Tiles = {
  ok: false, man: null, set: new Set(), cache: new Map(),
  async init() {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(CONFIG.tilesUrl + 'index.json', { signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) throw 0;
      this.man = await r.json(); this.set = new Set(this.man.bundles); this.ok = this.set.has('low') && typeof DecompressionStream === 'function';
      if (this.ok && !(await this.bundle('low'))) this.ok = false;
    } catch (e) { this.ok = false; }
  },
  key(z, x, y) { return z <= 7 ? 'low' : z <= 10 ? `m_${x >> (z - 8)}_${y >> (z - 8)}` : `h_${x >> (z - 10)}_${y >> (z - 10)}`; },
  bundle(k) {
    if (!this.set.has(k)) return Promise.resolve(null);
    let p = this.cache.get(k);
    if (!p) {
      p = fetch(CONFIG.tilesUrl + k + this.man.ext).then(r => r.ok ? r.arrayBuffer() : null).then(buf => {
        if (!buf || buf.byteLength < 8) return null;
        const dv = new DataView(buf), n = dv.getUint32(4, true), idx = new Map(), d0 = 8 + n * 17;
        for (let i = 0, o = 8; i < n; i++, o += 17) idx.set(dv.getUint8(o) + '/' + dv.getUint32(o + 1, true) + '/' + dv.getUint32(o + 5, true), [d0 + dv.getUint32(o + 9, true), dv.getUint32(o + 13, true)]);
        return { buf, idx };
      }).catch(() => null);
      this.cache.set(k, p);
      if (this.cache.size > 36) for (const old of this.cache.keys()) if (old[0] === 'h' && old !== k) { this.cache.delete(old); break; }
    }
    return p;
  },
  async tile(z, x, y) {
    const b = await this.bundle(this.key(z, x, y)), e = b && b.idx.get(z + '/' + x + '/' + y);
    return e ? gunzip(new Uint8Array(b.buf, e[0], e[1])) : new ArrayBuffer(0);
  },
};
maplibregl.addProtocol('bxt', async params => { const m = params.url.match(/(\d+)\/(\d+)\/(\d+)$/); return { data: await Tiles.tile(+m[1], +m[2], +m[3]) }; });
maplibregl.addProtocol('bxg', async params => {
  const m = decodeURIComponent(params.url.slice(6)).match(/^(.*)\/(\d+-\d+)\.pbf$/), stack = m[1].split(',')[0];
  if (/^Inter /.test(stack)) {
    const b = (window.BX_GLYPHS || {})[stack + '/' + m[2]];
    return { data: b ? await gunzip(Uint8Array.from(atob(b), c => c.charCodeAt(0))) : new ArrayBuffer(0) };
  }
  if (S.provGlyphs) { try { const r = await fetch(S.provGlyphs.replace('{fontstack}', encodeURIComponent(m[1])).replace('{range}', m[2])); if (r.ok) return { data: await r.arrayBuffer() }; } catch (e) {} }
  return { data: new ArrayBuffer(0) };
});

/* the map renderer's worker: a file next to the script (no blob needed, friendlier to strict content security policies) */
async function setupWorker() {
  if (typeof BX_WORKER_FILE === 'undefined' || !BX_WORKER_FILE) return;
  let url = CONFIG.workerUrl || (BX_BASE ? BX_BASE + BX_WORKER_FILE : '');
  if (!url) return;
  try {
    if (new URL(url, location.href).origin !== location.origin) {   // workers must be same-origin: fetch the file and start it from a blob
      const r = await fetch(url); if (!r.ok) throw 0;
      url = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
    }
  } catch (e) {}
  maplibregl.setWorkerUrl(url);
}

/* The drawing: borders redrawn as few closed, softened shapes (outline, districts and Berlin share their lines, so nothing doubles up).
   Made once from the exact borders; those stay in charge of which location belongs to which area. ov: whole Erzbistum, rg: regions, be: Berlin */
const GEO = {"ov-pol":[["p1","p2","p3","p4","p5","p6","p7","p8","p9","p10","p11","p12","p13","p14","p15","p16","p17","p18","p19","p20","p21","p22","p23","p24","p25","p26","p27","p28","p29","p30"],[[29,-1,133216,541981,-96,75,-194,191,-84,60,-80,40,-116,41,-434,116,-419,169,-130,33,-313,56,-94,32,-75,43,-92,99,-227,388,-33,111,-25,203,-40,85,-74,65,-237,122,-83,60,-60,74,-94,183,-43,39,-58,29,-122,22,-293,-7,-117,8,-109,20,-281,74,-244,29,-516,-13,-443,-1,-563,19,-665,3,-209,9,-593,66,-237,35,-131,32,-250,93,-100,23,-137,2,-75,-15,-64,-26,-82,-60,-61,-73,-263,-409,-35,-96,17,-77,69,-63,84,-37,274,-79,113,-42,104,-68,44,-71,-8,-77,-55,-70,-67,-47,-216,-113,-84,-81,-30,-68,-7,-74,12,-55,35,-65,56,-54,97,-52,99,-29,149,-20,230,0,377,40,202,12,325,-1,197,-15,170,-31,148,-44,126,-57,86,-58,120,-126,146,-219,102,-202,39,-124,0,-71,-19,-69,-217,-329,-110,-241,-27,-112,4,-78,23,-72,141,-223,133,-293,109,-133,153,-106,491,-237,295,-155,135,-52,172,-52],[28,29,133216,541981,-145,-118,-82,-86,-144,-247,-70,-91,-79,-63,-226,-130,-71,-64,-22,-46,3,-65,126,-199,18,-91,-18,-44,-50,-52,-176,-114,-274,-145,-137,-51,-153,-41,-144,-24,-126,-9,-480,27,-129,-5,-121,-14,-274,-58,-228,-63,-157,-61,-132,-76],[-1,28,133216,541981,78,-41,92,-34,441,-90,162,-57,54,-34,56,-55,130,-207,94,-98,129,-76,97,-29,84,-13,181,2,391,51,465,33,304,41,237,57,422,167,174,44,81,5,80,-5,75,-16,88,-34,227,-150,308,-256,111,-109,73,-109,23,-88,-10,-92,-171,-461,5,-89,44,-79,128,-99,289,-137,149,-87,250,-182,304,-193,73,-66,40,-62,9,-84,-19,-49,-36,-43,-66,-49,-175,-94,-105,-69,-121,-105,-71,-89,-31,-87,7,-90,48,-79,73,-66,441,-290,398,-182,277,-144,227,-86,334,-89,725,-166,296,-43,231,-2,326,26,148,22,266,61,108,14,132,-8,68,-21,55,-31,40,-39,28,-62,4,-190,19,-96,161,-280,104,-379,53,-101,139,-182,55,-123,16,-164,-29,-353,36,-176,91,-168,235,-258,86,-148,112,-266,75,-333,163,-346,87,-260,111,-267],[28,9,129925,540051,131,-119,123,-81,590,-288,164,-57,182,-46,550,-93,118,-40,112,-66,75,-87,26,-108,-10,-97,-76,-305,-5,-102,11,-79,29,-70,46,-61,76,-65,77,-42,117,-41,112,-22,127,-10,168,2,123,14,131,32,321,140,147,44,116,13,89,-2,108,-20,64,-28,67,-67,16,-51,-2,-53,-42,-80,-113,-109,-44,-60,-16,-86,31,-84,52,-57,88,-59,88,-37,316,-104,197,-110],[9,29,129924,540051,-294,-24,-250,-51,-267,-85,-351,-151],[9,-1,128762,539740,202,-56,137,-51,118,-62,79,-63,74,-88,55,-99,71,-198,19,-105,-26,-96,-65,-67,-98,-52,-276,-100,-70,-45,-35,-39,-21,-91,45,-173,0,-72,-45,-100,-152,-193,-16,-85,25,-64,54,-55,74,-43,317,-121,283,-163,85,-37,74,-19,81,-10,114,1,469,67,252,11,153,-14,294,-46,352,-34,106,-25,60,-30,51,-55,14,-68,-19,-69,-55,-76,-87,-80,-102,-73,-332,-177,-79,-83,-19,-64,14,-65,44,-58,71,-45,71,-24,114,-16,326,4,156,-11,109,-23,245,-75,108,-18,112,-1,77,13,121,58,227,218,184,112,180,70,575,166,238,102,166,122,230,238,114,65],[28,-1,134405,537410,129,32,120,9,151,-11,130,-32,86,-37,72,-45,184,-178,65,-50,101,-50,103,-27,225,-18,473,10,560,-41,199,-37,65,-27,50,-36,31,-44,13,-68,-45,-172,-1,-83,104,-231,8,-104,-98,-242,-28,-249,-27,-94,-54,-79,-166,-166,-53,-98,-5,-91,61,-220,0,-89],[27,-1,136858,534842,-37,-81,-67,-70,-338,-220,-275,-236,-115,-64,-331,-135,-146,-91,-285,-319,-253,-382,-83,-84,-88,-59,-106,-48,-303,-108,-277,-168,-88,-36,-78,-18,-87,-10,-122,4,-346,56,-195,11,-194,-12,-195,-38,-118,-41,-121,-61,-229,-175,-93,-54],[28,27,136858,534842,725,-25,165,12,105,26,74,43,42,73,-6,67,-46,136,8,63,48,42,77,7,109,-30,286,-116,103,-49,91,-57,88,-80,128,-168,162,-170,147,-178,64,-50,89,-36,183,-24,473,-7,170,-10,120,-17,272,-58,150,-13,179,16,336,87,90,9,127,0,624,-68,112,-22,69,-26,100,-73,53,-100,6,-115,-50,-145,-122,-172,-172,-164,-267,-196,-383,-238,-121,-104,-43,-73,8,-70,53,-46,117,-39,682,-77,153,-2,142,19,124,37,106,48,522,310,144,69,143,48,359,96,329,67],[-1,27,144105,533299,76,-288,50,-104,125,-189,21,-67,-1,-52,-31,-85,-53,-78,-224,-245,-227,-220,-97,-143,-22,-72,-3,-75,75,-261,6,-141,-21,-97,-90,-259,-94,-190,-86,-104,-105,-94,-461,-305,-474,-230,-449,-155,-199,-82,-173,-98,-118,-108],[15,19,123218,533232,-61,-95,-28,-71,-10,-183,38,-132,143,-247,17,-111,-26,-89,-120,-173,-34,-85,0,-92,37,-172,-2,-99,-32,-91,-101,-162,-22,-90,17,-92,84,-170,11,-91,-28,-87,-102,-161,-18,-72,4,-55,27,-69,48,-61,95,-77,95,-55,112,-44,109,-22,311,-11,100,-15,60,-37,12,-25,-7,-41,-44,-53,-72,-44,-380,-129,-162,-82,-254,-206,-219,-160,-163,-193,-85,-61,-167,-56,-427,-80,-425,-125,-207,-77,-166,-102],[19,-1,123218,533232,-592,114,-121,39,-282,120,-218,48,-309,15,-552,-8,-387,39,-89,-1,-82,-13,-112,-42,-116,-86,-96,-99,-148,-200,-74,-67,-113,-66,-294,-136,-235,-82,-409,-90,-388,-124,-432,-97,-388,-147,-165,-31,-181,-1,-147,19,-389,78,-263,15,-133,-6,-152,-20,-133,-32,-140,-51,-308,-149,-89,-58,-58,-55,-53,-102,-27,-252,-41,-131,-52,-80,-54,-57,-69,-48,-64,-29,-106,-24,-155,-7,-516,58,-119,4,-118,-8,-192,-36,-318,-100,-162,-37,-124,-15,-347,-15,-123,-16,-96,-30,-61,-45,-19,-42,3,-46,32,-60,53,-56,101,-73,150,-88,105,-49,95,-31,134,-21,114,2,140,22,409,88,153,14,154,-6,112,-19,100,-29,285,-120,119,-40,506,-99,388,-103,155,-63,302,-177,431,-188,186,-46,323,-29,142,-26,119,-41,455,-197,77,-43,60,-54,97,-188,47,-62,82,-62,104,-50,407,-136,443,-92,400,-96,244,-77],[-1,15,123218,533232,310,-104,271,-105,136,-74,289,-206,124,-59,121,-39,135,-27,115,-10,411,20,202,-3,517,-68,456,-17,187,-21,151,-44,338,-154,372,-112,101,-51,200,-125,145,-47,155,-13,390,1,467,-42,157,7,340,38,163,3,158,-13,292,-45],[13,-1,132288,532403,-90,-27,-101,-7,-104,14,-227,61,-113,19,-156,5,-148,-18,-127,-35,-108,-47,-344,-239,-141,-72,-155,-63,-147,-46,-138,-26,-119,-8,-149,8],[27,13,132288,532403,98,-82,170,-176,267,-202,96,-100,64,-135,7,-229,29,-113,65,-118,106,-115,98,-75,271,-173,330,-249,88,-81,139,-163,79,-64,120,-62,276,-103,193,-86,156,-85,160,-105],[13,15,129921,531922,-24,-160,10,-218,-19,-72,-74,-88,-193,-129,-74,-67,-44,-82,-2,-91,43,-82,78,-64,117,-64,288,-118,69,-48,49,-60,36,-135,-11,-292,10,-73,41,-82,169,-189,57,-100,29,-138,-14,-164,-55,-147,-144,-227,-60,-233,-37,-68,-62,-52,-202,-103,-102,-73,-65,-74,-162,-239,-324,-277,-73,-113,-53,-194,-41,-87,-63,-75,-178,-163,-70,-115],[0,13,135100,529887,-109,-92,-116,-64,-389,-125,-172,-76,-102,-73,-51,-77,-1,-88,52,-75,94,-55,226,-88,93,-80,36,-67,76,-224,144,-227,19,-94,-21,-92,-61,-75,-92,-56,-274,-105,-139,-73,-126,-105,-85,-128,-29,-95,-8,-82,25,-335,-57,-371,17,-417],[27,0,135100,529887,637,64,728,122,97,32,80,41,157,129,72,47,87,37,130,34,592,69,471,74,181,9,84,-10,69,-22,49,-34,26,-42,3,-48,-16,-49,-149,-217,-24,-96,16,-48,47,-56,72,-46,90,-35,139,-29,354,-33,201,-37,169,-55,379,-153,158,-35,90,-5,121,7,648,101,219,20,227,-12,226,-54],[-1,0,141530,529557,-55,-98,-17,-106,75,-390],[-1,11,141533,528963,-1,-104,-24,-97,-119,-197,-33,-82,11,-80,61,-68,56,-32,92,-34,418,-85,194,-63,162,-82,284,-189,118,-63,134,-54,358,-122,238,-104,258,-159,202,-148,351,-283,459,-309,134,-77,148,-68,556,-205,217,-95,182,-115,169,-168,61,-97,21,-86,-16,-88,-91,-189,-22,-89,11,-89,93,-232,4,-79,-18,-76,-59,-100,-122,-129,-116,-88,-273,-175,-106,-94,-80,-132,-22,-159],[11,0,141533,528963,-396,11,-116,-13,-100,-27,-61,-30,-47,-39,-107,-182,-43,-41,-56,-34,-143,-48,-372,-67,-149,-45,-104,-50,-206,-123,-398,-255,-427,-191,-374,-224,-211,-75,-434,-98,-132,-56,-66,-70,-18,-92,28,-112,59,-99,81,-86,99,-53,109,-24,320,-32,73,-23,36,-23,45,-60,8,-72,-25,-92,-51,-82,-90,-80,-124,-60,-129,-36,-361,-74,-217,-72,-163,-82,-266,-179,-175,-99,-137,-54,-360,-105,-111,-50,-97,-59],[15,23,121176,528787,111,-68,117,-40,147,-17,258,2,122,-8,107,-23,108,-47,100,-74,74,-90,196,-400],[23,19,121174,528786,-245,10,-342,35,-152,1,-87,-11,-106,-27,-208,-89],[23,-1,120034,528705,96,-55,85,-83,53,-81,91,-192,75,-90,104,-72,282,-145,186,-67,191,-36,148,-2,327,35,143,-8,118,-37,81,-63],[6,23,122512,528020,-162,-87,-336,-124],[15,6,122516,528022,265,-20,736,-5,193,-18,77,-21,81,-41,184,-204,68,-49,65,-28,78,-21,124,-14,437,-6,246,8,91,13,75,22,58,33,41,42,90,194,79,87,83,38,77,16,86,4,117,-9,503,-99,144,-48,143,-71,260,-158,118,-87,78,-88,147,-226,112,-113,181,-116,180,-71,107,-24,120,-13,94,0,120,13,176,50,421,174],[6,-1,122014,527809,36,-69,16,-102,0,-154,-22,-208,9,-99,52,-125,96,-144,112,-113,131,-79,117,-41,291,-72,111,-46,99,-76,52,-80,22,-95,-9,-200,17,-249,-60,-341,11,-79,34,-68,74,-68,99,-53,162,-60,356,-101,101,-52,61,-53],[13,6,128771,527166,452,37,160,-6,115,-19,188,-67,437,-231,128,-58,151,-44,313,-59,96,-33,93,-57,232,-201,234,-135,89,-64,84,-91,121,-197],[16,13,134050,526448,-124,-38,-203,-121,-100,-36],[0,16,134050,526448,313,36,307,51,134,-6,94,-28,88,-58,47,-79,8,-73,-26,-207,15,-50,34,-43],[16,20,133623,526253,11,-354,46,-195],[20,13,133623,526253,-99,-5,-137,17,-439,112,-115,8,-114,-12,-274,-80,-176,-74,-86,-61,-128,-147,-63,-44],[21,6,131664,525941,-80,-33,-55,-54,-191,-381,-19,-132,65,-200,3,-71,-38,-81,-148,-158],[13,21,131664,525941,238,7,90,19],[7,16,135064,525991,-108,-83,-57,-63,-148,-312,-71,-95,-136,-146],[0,7,135064,525991,74,-44,253,-95,188,-112],[20,21,131992,525967,154,-167,165,-146,131,-87,195,-91],[8,7,135579,525740,-141,-110,-75,-75,-65,-101,-27,-96,0,-80,25,-95,127,-240,50,-128],[0,8,135579,525740,250,-119,296,-115],[10,20,133680,525704,-224,-46,-155,-42,-116,-43,-97,-55],[16,10,133680,525704,148,-71,88,-62,290,-303],[10,2,133088,525518,163,-242,248,-280],[2,20,133086,525520,-449,-44],[11,8,136125,525506,76,-44,64,-52,49,-60,31,-70,2,-138,-63,-220,9,-48,22,-27],[2,21,132637,525476,-113,-113,-353,-193,-175,-143,-46,-62,-29,-71,-6,-76,20,-94],[7,5,134544,525292,80,-88,50,-82,40,-112,14,-105],[5,16,134543,525292,-146,-2,-190,-21],[5,10,134206,525268,-87,-83,-92,-57,-342,-132],[25,2,133499,524996,-86,-84,-138,-188],[10,25,133499,524996,186,0],[18,-1,123982,524982,52,-80,20,-72,-4,-72,-34,-87],[6,18,123982,524982,89,66,73,75,113,211,50,62,91,59,120,34,110,7,113,-11,536,-123,208,-32,163,-11,233,8,394,54,255,26,163,10,128,-3,89,-11,103,-27,85,-39,86,-61,141,-163,167,-306,74,-69,84,-39,167,-32,436,-13,456,-52,154,2,205,29],[5,25,133685,524996,68,-49,82,-41,115,-43,107,-26],[7,26,134728,524906,214,-74,189,-41,176,-4,166,28],[26,5,134728,524905,-74,-22],[26,12,134652,524882,122,-357,71,-93,206,-192,50,-83,42,-110],[12,5,134653,524883,-123,13,-126,0,-121,-15,-226,-44],[21,17,131201,524831,-46,-84,-17,-73,39,-240],[17,6,131201,524831,-365,-115,-134,-15,-105,8,-98,24,-108,47,-259,183,-101,51,-130,33,-184,4,-88,-12,-103,-27,-166,-81,-160,-128,-132,-170],[12,25,134062,524834,57,-190,-17,-261,12,-100,51,-92,102,-95],[8,26,135485,524821,215,-28,211,-5,213,19,191,40],[11,26,136315,524847,81,-38,260,-44],[11,14,136656,524765,92,70,119,49,113,15,139,-14,93,-32,77,-43,256,-207,114,-67,114,-43,105,-27,113,-17,119,-5,146,14,137,28,553,185,131,33,114,16,116,6,145,-9,392,-72,141,-16,141,8,271,53,137,10,108,-9,330,-59,178,-4,215,22,167,34,119,41,210,98,95,30,108,12,84,-5,103,-22,112,-44,115,-66,99,-76,100,-121,123,-265,53,-81,118,-110,227,-157,86,-38,107,-26,403,-26,316,-35],[14,26,136656,524765,542,-214,91,-59,46,-60,18,-91,-36,-129,-110,-183,-133,-146],[22,21,131929,524724,-167,-105,-197,-89,-153,-48,-235,-48],[2,22,131935,524724,266,-20,404,-3,405,3,265,20],[25,22,133274,524721,229,-180,47,-62,29,-72,5,-79,-20,-78,-50,-92,-77,-103],[1,-1,124016,524671,-60,-76,-128,-126,-42,-63,-19,-88,27,-87,46,-62,78,-66,296,-160,97,-77,68,-114,25,-243,54,-122,52,-59,67,-50,263,-135],[18,1,124016,524671,226,-79,168,-29,119,4,255,43,149,11,119,-8,259,-43,153,-15,551,10,315,-13,147,-24,122,-39,76,-44,49,-60,23,-93,-16,-96,-51,-82,-79,-65,-404,-186,-85,-61,-158,-155,-108,-71,-139,-51,-307,-66,-171,-57,-199,-112,-190,-147],[17,18,129068,524633,171,-100,81,-87,34,-93,30,-254,31,-72,50,-60,233,-176,162,-106,156,-86,140,-50,163,-28,176,0,600,62,165,39,101,54,68,76,36,97,13,161],[22,17,131177,524434,-63,-194,5,-49,21,-47,56,-53,78,-42,113,-33,91,-6],[3,25,134267,524096,-55,-57,-69,-132,-52,-41],[12,3,134267,524096,40,20,75,19,145,5,341,-57,275,-36],[25,24,133437,524055,89,-23,233,-103,139,-49,117,-23,76,9],[24,22,133437,524055,-72,5,-263,-14],[26,3,135143,524047,362,-98,484,-91,412,-133,129,-25,109,2,128,29,177,73,130,79],[18,22,133102,524046,-714,114,-225,12,-128,-9,-143,-26,-126,-36,-200,-75,-88,-16],[24,18,133102,524046,-60,-133,-115,-145,-151,-141,-265,-206,-97,-55,-91,-36,-317,-80,-121,-40,-103,-51,-84,-63,-78,-89,-164,-264,-286,-257,-254,-347,-171,-169,-237,-151,-557,-275,-140,-97,-43,-64,-17,-76,48,-276,-12,-119,-47,-108,-139,-235,-98,-123,-72,-47,-68,-27,-300,-69,-149,-46,-109,-49,-114,-69],[-1,4,145423,523978,23,-119,119,-337,221,-411,161,-397],[4,11,145423,523978,-636,-5,-232,-18,-212,-53,-233,-109],[14,3,137074,523883,143,-87,109,-104,66,-102,91,-202,61,-80,89,-62,232,-114,129,-110],[3,24,134091,523866,246,-236,385,-265,70,-73,41,-67,39,-137,24,-245,-27,-92,-124,-185,-5,-44,20,-40,46,-32,70,-24,336,-44,161,-39,124,-61,99,-97,28,-66,1,-69,-26,-68,-87,-149,-26,-117,24,-139,82,-136],[4,14,144110,523793,48,-284,1,-96,-27,-90,-106,-207,-19,-119,25,-116,34,-48,48,-39,84,-39,104,-27,297,-47,252,-50,155,-16,228,8,456,76,257,15],[18,-1,124840,523143,91,-58,63,-74,29,-87,-14,-89,-70,-91,-241,-148,-86,-85,-149,-387,-156,-338,-79,-112,-63,-52,-78,-44,-93,-34,-108,-25,-258,-24,-505,6,-116,-15,-123,-38,-77,-44,-42,-42,-40,-101,27,-106,93,-102,268,-178,226,-204,120,-87,161,-84,459,-198,245,-79,420,-62,163,-37,191,-66,334,-138,211,-54,257,-16,483,30,156,-13,319,-48,115,-2,83,9,125,34,105,50,251,189,154,89,138,51,137,22,150,0,180,-22,195,-41,200,-59],[-1,3,137995,523022,-102,-10,-62,-25,-44,-40,-28,-69,16,-136,145,-320,35,-157,-6,-80,-25,-74,-44,-64,-62,-53,-79,-43,-96,-33,-113,-22,-130,-11,-352,2,-471,44,-117,-4,-108,-18,-95,-31,-102,-52,-86,-61,-230,-201,-115,-67,-132,-56],[14,-1,137995,523022,107,-13,232,-61,142,-26,162,-10,396,5,120,-15,106,-25,139,-52,535,-242,105,-72,175,-167,91,-58,120,-38,116,-13,210,15,715,132,624,164,149,23,160,10,163,-6,186,-22,237,-37,163,-37,236,-84,374,-181,152,-38,175,-1,357,51,162,14,603,1,143,22,125,37,129,58,171,100,86,61,55,57,30,67,1,73],[-1,24,135592,521441,-207,-79,-322,-145,-116,-43,-186,-46,-343,-41,-169,-33,-191,-66,-153,-89,-89,-82,-54,-82,-165,-425,-68,-118,-84,-86,-208,-147,-91,-82,-232,-315,-256,-255,-233,-293,-94,-80,-119,-64,-122,-40,-167,-35,-289,-51,-222,-17,-218,17,-178,50,-100,54,-106,95,-111,139,-164,266,-71,71,-71,48,-84,40,-124,38,-516,95,-178,51,-144,72,-332,231,-166,81,-158,64],[29,-1,133812,546830,-220,-18,-709,-86,-234,-58,-195,-81,-120,-81,-87,-101,-36,-87,-48,-209,-83,-124,-104,-91,-303,-192,-112,-107,-41,-79,-7,-69,20,-88,79,-209,1,-108,-55,-115,-206,-248,-30,-86,2,-72,50,-96,92,-77,117,-62,265,-105,71,-45,56,-73,10,-85,-39,-79,-80,-61,-112,-43,-286,-72,-120,-60,-39,-42,-28,-69,-5,-76,15,-75,177,-309,56,-54,59,-31,392,-98,464,-185,482,-132,132,-53,219,-111,111,-44,160,-37,186,-18,128,3,111,20,83,36,53,50,23,74,-39,207,7,86,57,113,96,96,143,90,213,93,147,45,178,26,363,27,109,24,234,78,106,14,81,-3,74,-16,84,-36,250,-201,167,-120,150,-86,131,-53,152,-31,129,8,105,41,71,67,162,274,40,101,-5,100,-57,91,-250,245,-80,62,-93,54,-183,66,-441,91,-93,32,-98,51,-97,74,-91,99,-67,112,-34,109,-3,76,16,74,37,64,67,69,233,146,423,209,147,109,47,58,30,66,8,52,-10,70,-65,110,-126,100,-172,73,-192,38,-158,10,-164,-5,-752,-81,-462,-28,-129,6,-117,17,-103,26,-113,42,-133,74,-118,104,-85,124,-35,121,8,69,33,64,67,68,215,155,32,58,-2,46,-27,42,-75,40,-105,20,-153,2],[28,-1,137801,541656,-43,-38,19,-66,79,-80,314,-274,60,-74,42,-85,22,-96,3,-103,-18,-120,-73,-238,0,-76,26,-68,72,-66,168,-98,368,-244,175,-182,298,-218,74,-88,41,-84,14,-75,-8,-75,-28,-69,-44,-62,-106,-91,-307,-192,-69,-66,-24,-76,15,-46,33,-42,84,-59,111,-43,108,-17,151,1,181,22,195,38,470,141,160,37,185,22,285,8,593,2,210,8,202,34,129,56,62,51,40,64,26,159,-9,103,-22,74,-89,123,-95,75,-500,341,-353,209,-371,197,-449,283,-166,78,-203,77,-703,199,-162,58,-170,75,-152,86,-177,136,-123,124,-168,207,-73,66,-77,42,-70,20,-100,8,-63,-13]]],"ov-pf":[["k1","k2","k3","k4","k5","k6","k7","k8","k9","k10","k11","k12","k13","k14","k15","k16","k17","k18","k19","k20","k21","k22","k23","k24","k25","k26","k27","k28","k29","k30","k31","k32","k33","k34","k35","k36","k37","k38","k39","k40","k41","k42","k43"],[[41,22,131635,542711,-168,-161,-46,-77,-14,-66,11,-66,85,-186,61,-182,68,-113,101,-93,136,-73,178,-44,345,-26,136,-24,69,-24,56,-32,39,-39,19,-43,-3,-43,-24,-42,-207,-157,-37,-40,-21,-44,9,-79,129,-181,28,-102,-16,-69,-85,-141,-23,-63,-1,-66,40,-176,2,-70,-27,-84,-93,-179,-7,-50,11,-48,32,-42,74,-42,73,-23,302,-63,154,-63,413,-260,286,-161,93,-77,29,-47,16,-74,-57,-350,9,-123,46,-191,2,-77,-37,-106,-165,-187,-23,-68,8,-71,50,-79,101,-74,87,-38,320,-108,184,-103],[22,-1,131635,542711,-231,39,-103,27,-85,37,-80,62,-57,76,-217,372,-33,111,-25,203,-40,85,-92,76,-200,101,-88,57,-74,87,-94,183,-61,50,-62,25,-127,16,-266,-8,-117,8,-109,20,-281,74,-244,29,-516,-13,-443,-1,-563,19,-665,3,-242,11,-591,68,-206,31,-156,40,-249,92,-131,21,-108,-6,-93,-28,-72,-44,-68,-69,-295,-455,-26,-80,10,-62,43,-55,73,-43,342,-104,129,-55,88,-74,23,-75,-19,-61,-47,-55,-67,-47,-216,-113,-84,-81,-30,-68,-7,-74,19,-72,40,-62,61,-52,80,-40,99,-29,149,-20,230,0,377,40,202,12,325,-1,197,-15,144,-25,151,-42,129,-55,90,-56,124,-123,148,-218,105,-200,46,-142,0,-71,-19,-69,-217,-329,-116,-259,-22,-114,28,-130,141,-223,106,-243,58,-97,93,-99,119,-83,279,-142,251,-115,234,-125,199,-80,399,-116,151,-64,135,-96,95,-120,49,-102,61,-181,14,-87,-11,-65,-37,-59,-61,-51,-80,-40,-276,-100,-70,-45,-44,-53,-12,-77,45,-173,-4,-90,-41,-82,-134,-161,-33,-82,15,-84,63,-70,95,-53,337,-131,283,-163,144,-41,169,-4,469,67,252,11,153,-14,294,-46,322,-29,86,-16,72,-23,68,-47,32,-62,-3,-70,-32,-66,-78,-85,-111,-88,-314,-167,-85,-60,-48,-57,-18,-48,2,-49,19,-47,36,-43,51,-35,118,-39,119,-12,294,5,126,-8,139,-26,245,-75,136,-21,136,9,110,41,82,61,197,193,89,58,121,60,162,58,527,151,242,100,157,105,229,239,122,82],[-1,41,131635,542711,229,-62,372,-152,410,-109,137,-50,159,-103,223,-218,151,-86,147,-45,364,-70,162,-57,54,-34,56,-55,130,-207,79,-85,103,-70,138,-48,113,-15,152,4,391,51,465,33,275,36,241,55,447,174,97,29,104,18,81,2,104,-14,91,-31,79,-41,201,-144,306,-257,105,-113,56,-96,16,-71,-10,-92,-171,-461,5,-89,44,-79,128,-99,289,-137,149,-87,250,-182,304,-193,73,-66,40,-62,9,-84,-19,-49,-36,-43,-66,-49,-264,-151,-109,-90,-78,-85,-52,-118,3,-72,19,-51,46,-60,60,-52,384,-257,136,-73,340,-152],[30,41,139347,537947,-364,-6,-180,-27,-93,-33,-77,-42,-64,-49,-32,-43,-8,-75,56,-66,75,-43,287,-116,123,-60,83,-58,42,-71,-11,-60,-47,-56,-394,-273,-115,-42,-148,-18,-555,25,-765,-39],[-1,30,139347,537947,277,-144,255,-91,285,-74,867,-192,252,-21,331,15,218,25,324,71,136,15,128,-15,64,-24,50,-34,35,-42,18,-47,4,-190,19,-96,161,-280,104,-379,53,-101,139,-182,55,-123,16,-164,-29,-353,36,-176,91,-168,235,-258,86,-148,112,-266,75,-333,163,-346,87,-260,111,-267],[41,-1,134383,537401,96,31,114,16,123,1,144,-20,98,-29,101,-51,81,-62,184,-177,75,-44,93,-33,114,-21,131,-8,541,7,588,-46,112,-22,90,-35,62,-50,30,-63],[30,-1,137160,536795,0,-52,-43,-155,-4,-67,24,-82,83,-165,8,-104,-98,-242,-28,-249,-27,-94,-54,-79,-166,-166,-53,-98,-5,-91,61,-220,0,-89],[37,-1,136858,534842,-37,-81,-67,-70,-338,-220,-275,-236,-115,-64,-331,-135,-130,-79,-251,-272],[30,37,136858,534842,203,-20,565,-24,163,8,110,22,101,50,49,75,1,70,-47,149,7,39,32,24,73,3,112,-30,203,-77,103,-49,89,-58,83,-83,123,-171,153,-175,127,-168,80,-63,92,-34,180,-21,369,10,200,-9,180,-26,326,-71,149,-11,176,17,355,95,166,11,655,-83,110,-24,68,-26,55,-34,40,-42,39,-107,-11,-138,-62,-141,-104,-138,-148,-133,-383,-261,-310,-193,-111,-89,-50,-75,-3,-64,41,-55,82,-38,115,-20,638,-63,200,-5,155,16,80,19,91,35,327,182,374,177],[7,-1,135314,533685,-83,-105,-184,-291,-135,-142,-133,-76,-368,-136,-299,-177,-124,-35,-118,-10,-120,7,-257,44,-156,17,-198,0,-183,-22,-156,-41,-152,-65,-108,-68,-176,-140,-119,-58],[37,7,135314,533685,365,-77,195,-63,109,-69,175,-164,99,-52,133,-32,351,-35,118,-41,59,-53,29,-87,-22,-112,-90,-167,-28,-85,10,-84,55,-73,126,-80,157,-61,183,-47,341,-63,141,-50,244,-144,280,-144,69,-70,38,-89],[-1,18,144105,533299,76,-288,50,-104,125,-189,21,-67,-1,-52,-31,-85,-53,-78,-224,-245,-227,-220,-97,-143,-22,-72,-3,-75,75,-261,6,-141,-104,-338,-80,-175,-81,-109,-115,-109,-477,-318,-474,-230,-426,-147,-201,-80,-140,-73,-103,-73,-101,-117,-39,-121,8,-111,64,-294],[18,30,144105,533299,-218,-46,-198,-58,-254,-92,-166,-78],[18,37,143269,533025,234,-71,109,-50,70,-67,14,-79,-34,-59,-64,-48,-105,-48,-328,-116,-74,-44,-41,-40,-26,-62,8,-67,36,-63,140,-181,22,-70,-2,-53,-30,-65,-72,-67,-98,-54,-141,-49,-203,-32,-506,8,-250,-26,-185,-45,-142,-49,-102,-50,-199,-127,-110,-44,-108,-18,-242,-7,-117,-12,-160,-35,-345,-106,-113,-18,-122,-5,-177,21,-206,55,-743,291,-138,73,-268,197],[14,26,119125,532747,101,-96,195,-152,87,-82,96,-121,119,-196,19,-128,-75,-240,-25,-204,3,-91,28,-63,39,-41,71,-46,437,-185,139,-72,84,-62,50,-59,32,-71,18,-235],[26,-1,119125,532747,-212,-51,-338,-110,-381,-83,-364,-139,-185,-42,-119,-9,-151,10,-447,87,-190,18,-267,-8,-228,-42,-165,-58,-209,-97,-154,-86,-79,-64,-36,-46,-30,-71,-27,-252,-41,-131,-92,-124,-64,-50,-61,-31,-100,-28,-151,-13,-158,10,-420,51,-119,1,-145,-15,-135,-28,-318,-100,-162,-37,-157,-18,-346,-15,-143,-26,-63,-27,-50,-49,-12,-43,17,-61,72,-86,119,-84,173,-98,159,-59,134,-21,143,5,433,93,178,24,155,3,146,-18,151,-43,261,-112,119,-40,533,-105,408,-113,128,-57,282,-167,455,-196,162,-38,383,-38,132,-32,502,-213,99,-53,83,-85,107,-204,78,-66,100,-52,429,-145,470,-98,399,-96,151,-44,108,-47,86,-61,66,-72,132,-258,75,-90,124,-83,283,-143,191,-65,194,-31,149,2,297,33,143,-8,118,-37,81,-63],[-1,14,119125,532747,247,53,172,53,443,203,127,102,148,200,96,99,97,75,106,47,78,16,88,5,417,-40,515,8,283,-9,123,-15,134,-31,402,-160,591,-114,382,-128,182,-69,124,-60,289,-205,94,-55,206,-77,135,-27,115,-10,411,20,202,-3,517,-68,456,-17,159,-16,179,-49,338,-154,350,-103,104,-49,107,-69],[12,-1,132245,532387,-97,-17,-103,4,-306,76,-148,18,-125,-2,-144,-22,-123,-37,-104,-50,-270,-195,-196,-105,-276,-102,-223,-39,-180,2,-321,49,-158,13,-163,-3,-466,-45,-157,6,-373,37,-423,1,-90,10,-102,28,-155,86],[7,12,132245,532387,250,-252,287,-216,97,-99,47,-107,22,-255,33,-115,87,-127,236,-236,37,-61,9,-47,-33,-73,-102,-70,-187,-66,-376,-88,-149,-45,-138,-73,-78,-88,-39,-88,-60,-211,-22,-161,21,-140,105,-273,11,-103,-12,-125,-61,-165,-209,-256,-86,-195],[12,14,127542,532100,-210,-31,-290,-27,-112,-22,-69,-25,-57,-33,-77,-88,-80,-175,-114,-199,-17,-73,5,-56,21,-50,56,-55,204,-101,70,-46,35,-44,18,-69,-13,-71,-42,-85,-77,-110,-96,-99,-142,-94,-187,-66,-494,-106,-342,-40],[18,7,138451,531743,-466,-78,-225,-66,-721,-327,-81,-59,-31,-58,3,-46,35,-59,44,-39,74,-44,171,-54,385,-59,184,-47,89,-35,97,-54,144,-115],[11,26,120543,530603,-151,-88,-91,-97,-17,-97,50,-91,64,-50,217,-116,84,-61,64,-74,124,-194,137,-119,171,-77,376,-87,118,-41,111,-67,69,-86,8,-78,-45,-72,-104,-70,-242,-101,-92,-55,-52,-66,12,-68,58,-44,90,-27,398,-17,87,-13,99,-29,81,-41,66,-51,104,-139,76,-198,4,-76,-22,-71,-47,-61,-68,-51,-266,-121],[14,11,120543,530603,210,8,123,15,332,92,207,32,770,29,324,-1,159,-16,123,-38,92,-57,169,-145,120,-84,144,-70,126,-32,112,-7,112,11,335,86,176,29,686,32,167,-7,147,-23,150,-44,205,-78],[6,7,138153,530603,-186,-67,-186,-45,-176,-28,-438,-50,-194,-41,-149,-67,-232,-174,-158,-62,-138,-28,-797,-126,-266,-64,-298,-112,-404,-115,-181,-71,-118,-63,-102,-73,-147,-158],[18,6,138153,530603,182,-25,103,-27,80,-40,38,-41,15,-48,-14,-66,-151,-196,-35,-67,-15,-73,16,-92,121,-308,48,-83,96,-76,249,-119,42,-42,23,-51,3,-95,-32,-90,-194,-263,-38,-76,9,-71,55,-45,92,-27,144,-3,172,26,153,42,195,85,301,200,134,76,155,64,163,35,125,8,159,-8,529,-83,455,-40],[12,11,125532,530335,-44,-108,-20,-97,6,-100,24,-74,90,-125,323,-299,55,-79,32,-91,-3,-137,-69,-205,-17,-101,-3,-266,22,-144,70,-115,242,-236,73,-136],[15,7,133983,529259,-178,-50,-149,-68,-123,-83,-298,-247,-120,-84,-365,-184,-178,-72,-155,-23,-80,5,-74,17,-148,66,-180,116],[6,15,133983,529259,219,-93,305,-86,82,-40,48,-38,62,-98,84,-263,115,-221,21,-86,-24,-80,-90,-76,-108,-47,-336,-112,-97,-54,-64,-52,-103,-140,-91,-260,-60,-121],[-1,6,141531,528984,3,-105,-20,-99,-134,-231,-24,-66,11,-80,61,-68,56,-32,92,-34,418,-85,194,-63,162,-82,284,-189,118,-63,134,-54,358,-122,238,-104,170,-99,139,-96,537,-420,369,-250,251,-141],[15,12,131935,528652,-245,-5,-251,20,-169,33,-321,95,-78,13,-79,1,-151,-29,-298,-133,-339,-110,-107,-71,-193,-243,-239,-193,-100,-97,-79,-110,-149,-292,-79,-88,-164,-149,-86,-105],[23,11,126313,528022,-178,-8,-373,18,-112,-15,-70,-24,-54,-35,-40,-43,-99,-211,-38,-44,-53,-36,-70,-25,-86,-15,-430,-33,-106,-26,-82,-41,-45,-40,-38,-67,-24,-188],[12,23,126313,528022,192,-109,232,-175,229,-154,97,-99,120,-198,90,-103,134,-99,194,-86,156,-41,146,-21,152,-5,117,12,106,25,142,49,388,171],[11,-1,122014,527809,36,-69,14,-81,2,-175,-21,-248,42,-150,91,-147,104,-118,121,-84,158,-62],[25,15,133946,527392,-120,-41,-103,-50,-67,-50,-144,-138,-130,-80,-184,-70,-472,-147,-90,-37,-57,-36,-54,-60,-29,-76,-31,-379],[6,25,133945,527391,62,-75,34,-90,1,-100,-43,-197,-4,-100,106,-500,-11,-103,-61,-137],[9,11,124415,527189,-163,-36,-117,-15,-496,1,-131,-10,-113,-21,-158,-62,-676,-371],[23,9,124415,527189,405,-228,316,-125,97,-54,84,-85,105,-184,96,-77,120,-40,326,-51,157,-40,393,-146,81,-41,66,-49,43,-57,14,-63,-54,-232,4,-462,39,-88,152,-201,85,-244,31,-49,44,-41,84,-37,108,-14,415,32,112,-5,104,-21,112,-43,116,-66,328,-254],[15,23,128808,527189,504,4,141,-21,124,-36,129,-57,541,-282,123,-38,310,-60,138,-52,73,-46,73,-68,152,-202],[9,-1,122561,526675,241,-58,119,-40,96,-55,69,-71,35,-68,16,-97,-10,-180,16,-270,-58,-299,24,-136,61,-75,111,-69,159,-62,380,-108,101,-52,74,-68,56,-118,-5,-109,-52,-101,-166,-170,-42,-63,-19,-70,18,-89,42,-63,74,-68,313,-173,97,-77,68,-114,25,-243,25,-72,40,-65,57,-57,69,-49,245,-123,91,-58,63,-74,29,-87,-14,-89,-55,-77,-66,-51,-190,-111,-86,-85,-35,-69,-90,-264,-172,-374,-49,-85,-68,-72,-70,-48,-86,-39,-186,-46,-263,-19,-470,6,-116,-15,-101,-28,-114,-67,-61,-95,5,-107,63,-95,79,-66,235,-153,226,-204,120,-87,140,-74,458,-199,138,-52,129,-36,420,-62,163,-37,191,-66,334,-138,211,-54,257,-16,483,30,156,-13,319,-48,115,-2,83,9,125,34,105,50,251,189,154,89,138,51,137,22,150,0,180,-22,195,-41,200,-59],[36,6,144948,526501,-340,-100,-139,-55,-109,-72,-177,-166,-77,-44,-71,-22,-82,-12,-89,0,-359,44,-145,9,-108,-8,-97,-25,-115,-64,-189,-202,-99,-76,-150,-67,-101,-26,-82,-11,-133,9,-68,22,-56,33,-401,367,-228,269,-82,63,-103,49,-124,27,-137,-2,-663,-133],[-1,36,144948,526501,176,-74,533,-196,227,-111,121,-85,115,-111,82,-107,34,-85,-7,-105,-96,-207,-22,-89,11,-89,93,-232,1,-99,-22,-74,-76,-112,-113,-112,-356,-237,-96,-78,-84,-108,-44,-130,10,-163,122,-357,221,-411,165,-396,6,-74,-23,-70,-49,-59,-66,-50,-270,-154,-114,-44,-132,-32,-179,-15,-512,3,-162,-14,-327,-48,-148,-6,-111,13,-98,29,-374,181,-262,90,-195,41,-271,39,-158,14,-164,0,-156,-16,-143,-26,-407,-116,-162,-37,-715,-132,-210,-15,-142,19,-114,42,-71,48,-160,153,-101,75,-512,234],[4,23,131116,526331,-216,-140,-423,-218,-118,-87,-117,-109,-61,-76,-44,-87,-65,-278,-73,-204],[15,4,131119,526331,188,-44,114,-45,241,-174,104,-53,133,-36,192,-25],[29,6,140424,526308,-494,311,-269,152,-93,32,-105,20,-82,5,-110,-7,-134,-26,-178,-50,-245,-77,-134,-55,-91,-57,-171,-145,-90,-59,-131,-56,-244,-79,-103,-51,-76,-68,-107,-141,-94,-58,-170,-37,-626,-53],[36,29,140424,526308,-99,-98,-194,-153,-53,-95,1,-92,36,-133,131,-302,9,-75,-16,-73,-36,-67,-76,-89,-304,-268,-51,-102,-2,-98,28,-94,93,-193,148,-223,17,-66,-13,-47,-37,-37,-61,-24,-76,-8,-80,7,-123,34,-281,123,-104,22,-82,4,-103,-16,-82,-38,-56,-55,-34,-69,-11,-96,21,-95,47,-84,75,-68,83,-40,103,-28,385,-61,134,-32,121,-62,59,-76,15,-54,-6,-75,-66,-117,-112,-93,-331,-196],[25,34,132465,526228,98,-38,255,-160,295,-137,99,-29,112,-15,85,2,76,16],[34,15,132465,526228,-67,4,-66,-13,-117,-58,-61,-53,-44,-60,-19,-94],[6,5,134029,526089,76,-29,182,-109,98,-26,111,-7,161,27,339,133,180,46,117,12,348,5,409,62,183,-1,128,-33,108,-69,172,-209,36,-82],[5,25,134029,526089,-117,3,-120,-31,-80,-40,-147,-114,-80,-40],[34,4,132091,525954,29,-58,89,-77,151,-89,334,-157,59,-46,21,-38],[5,34,133485,525867,128,-104,47,-72],[29,5,136677,525809,-15,-37,-39,-32,-344,-146,-59,-43,-18,-37],[24,34,133660,525691,-183,-25,-161,-38,-138,-52,-94,-56],[5,24,133660,525691,101,-35,103,-58,67,-54,82,-90],[24,20,133084,525520,102,-167,126,-266],[20,34,133051,525517,-192,-5,-89,-21],[29,28,136202,525514,15,-52,100,-133,30,-89,-8,-94,-82,-234,12,-78],[28,5,136202,525514,-494,58,-130,-1,-89,-12,-76,-22,-84,-41,-301,-206],[20,4,132774,525489,-4,-42,-26,-42,-80,-60],[1,24,134013,525454,-131,-57,-90,-58,-105,-95,-115,-134],[5,1,134013,525454,159,-88,144,-119],[20,2,132664,525345,184,-144,228,-129],[2,4,132664,525345,-97,-32,-114,-21,-228,-33,-124,-3],[28,39,135028,525290,-36,-159,-115,-271],[39,5,135028,525291,-384,-39,-328,-5],[39,1,134316,525247,26,-98,54,-81,75,-69,144,-94],[31,4,132101,525256,-110,28,-98,49,-220,183,-114,63,-92,23,-75,2,-75,-11,-90,-31,-132,-77,-81,-87,-38,-113,-16,-285,-37,-136,-79,-111,-177,-137],[2,31,132101,525256,-176,-352,-11,-102,24,-119],[4,0,130002,525130,390,-342,128,-90,147,-82],[0,23,129999,525132,-176,-51,-123,-62,-78,-65,-171,-191,-126,-82,-169,-56,-390,-80,-98,-31,-84,-39,-110,-92,-76,-159],[1,38,133572,525110,69,-94,81,-156],[38,24,133572,525110,-223,-23],[27,20,133303,525092,-147,-1,-81,-19],[24,27,133311,525088,37,0],[27,2,133076,525072,-30,-95,1,-228],[38,27,133349,525087,28,-182,-27,-181],[8,1,134615,524905,-217,-3,-126,-14,-105,-27,-110,-47],[39,8,134616,524905,261,-45],[13,38,133722,524860,-79,-43,-182,-139],[1,13,133722,524860,134,-9,201,-36],[28,8,134877,524860,74,-91],[8,13,134057,524814,53,-103,96,-123],[29,32,136269,524834,57,-47,178,-70,95,-55,70,-71,152,-202,259,-204,40,-81,-5,-69,-38,-64,-68,-48],[32,28,136269,524834,-256,-45,-384,-31,-367,-6,-306,19],[32,8,134951,524769,-91,-103,-132,-101],[17,2,133047,524750,-282,-55,-247,-28,-167,-2,-414,19],[27,17,133047,524750,115,-22,185,-2],[38,17,133350,524724,13,-15,98,-30],[17,31,131938,524683,-25,-8,-51,-61],[13,17,133461,524678,63,-188,12,-152],[31,0,130667,524616,-28,-44,-8,-48,9,-51,33,-65,88,-82,220,-116],[16,31,131861,524613,-313,-110,-251,-103,-146,-77,-170,-113],[17,16,131862,524614,280,-50,450,-8,266,-18,152,-21,102,-29,63,-29,68,-50,70,-71],[3,13,134208,524586,-39,-138,11,-50,28,-45,81,-65,315,-162,86,-71,103,-112],[8,3,134206,524588,257,-2,265,-21],[32,3,134726,524564,92,-103,209,-167,76,-90,35,-107,-22,-159],[35,16,133309,524328,-115,-144,-40,-73],[17,35,133313,524338,223,0],[13,35,133526,524332,110,-91,35,-83,-24,-89,-83,-100],[0,9,128398,524224,146,-431,14,-94,-8,-73,-27,-69,-54,-80,-204,-217,-287,-347,-38,-103,24,-104,103,-117,287,-212,216,-233,277,-218,79,-88,127,-173,95,-78,111,-40,104,-10,525,69],[16,0,130981,524210,207,-123,139,-51,206,-29,125,4,84,14],[21,16,133154,524111,-430,-14,-400,42,-150,1,-167,-28,-265,-87],[35,21,133154,524111,106,-14,149,-41,89,-37,66,-50],[21,0,131742,524025,125,-126,290,-232,108,-121],[13,21,133564,523969,111,-228,61,-52,65,-26],[40,13,134794,523943,-110,-35,-268,-152,-160,-62,-109,-24,-149,-18,-118,-1,-79,12],[3,40,134794,523943,136,9,186,-14],[32,40,135116,523938,325,-69,110,-12],[29,42,137009,523923,176,-111,105,-103,74,-119,98,-242,63,-78,92,-60,220,-101,130,-87],[42,32,137009,523923,-98,-31,-148,-17,-126,-1,-454,26,-632,-43],[42,40,135551,523857,-128,-182,-148,-166,-120,-111,-220,-163,-96,-101],[40,21,133801,523663,-137,-119,-166,-94,-150,-52,-187,-26,-286,-4,-194,18,-154,44,-261,117],[40,0,132265,523546,-202,-59,-334,-46,-110,-23,-109,-47,-61,-53,-37,-65,-12,-73,68,-283,2,-77,-14,-56,-66,-95,-185,-159,-92,-104,-136,-213,-84,-199],[42,19,134839,523134,77,-158,25,-139,-15,-99,-83,-165,-1,-47,14,-28,45,-35,67,-25,318,-56,124,-38,133,-78,75,-90,22,-73,-3,-77,-96,-211,-20,-115,25,-114,69,-137],[19,40,134839,523134,-185,-23,-670,-115,-363,-51,-127,-36,-75,-45,-71,-94,-147,-343,-61,-373,-88,-311],[-1,42,137968,523022,-75,-10,-62,-25,-44,-40,-28,-69,16,-136,145,-320,35,-157,-6,-80,-25,-74,-44,-64,-62,-53,-79,-43,-96,-33,-113,-22,-130,-11,-352,2,-471,44,-117,-4,-108,-18,-95,-31,-102,-52,-86,-61,-230,-201,-95,-57,-129,-58],[29,-1,137968,523022,134,-13,259,-67,146,-23,164,-7,299,7,155,-12,160,-38,156,-63],[33,0,130893,521994,-539,-241,-259,-92,-207,-55],[40,33,130893,521994,603,-133,677,-201,160,-33,86,-5,114,9,317,76,202,36],[19,33,133052,521743,61,-98,26,-89,-4,-75,-58,-209,-10,-80,18,-96,40,-67,63,-54,109,-50,519,-108],[33,9,129888,521606,-79,-132,-10,-111,41,-84,174,-181,15,-59,-26,-58,-259,-224,-76,-92,-117,-179,-77,-68,-133,-56,-301,-67,-128,-37,-109,-49,-112,-70],[-1,19,135615,521449,-252,-96,-322,-145,-144,-49,-165,-36,-373,-45,-210,-54,-191,-89,-85,-62,-57,-56],[-1,33,133816,520817,-63,-99,-148,-390,-76,-136,-84,-86,-208,-147,-91,-82,-232,-315,-256,-255,-247,-307,-117,-89,-128,-59,-158,-40,-374,-68,-189,-17,-161,5,-145,24,-145,48,-95,57,-103,97,-97,124,-164,266,-71,71,-71,48,-84,40,-124,38,-516,95,-178,51,-144,72,-332,231,-166,81,-158,64],[22,-1,133812,546830,-220,-18,-709,-86,-234,-58,-195,-81,-120,-81,-87,-101,-36,-87,-48,-209,-83,-124,-104,-91,-303,-192,-112,-107,-41,-79,-7,-69,20,-88,79,-209,1,-108,-55,-115,-206,-248,-30,-86,2,-72,50,-96,92,-77,117,-62,265,-105,71,-45,56,-73,10,-85,-39,-79,-80,-61,-112,-43,-286,-72,-120,-60,-39,-42,-28,-69,-5,-76,15,-75,177,-309,56,-54,59,-31,392,-98,464,-185,482,-132,132,-53,219,-111,111,-44,160,-37,186,-18,128,3,111,20,83,36,53,50,23,74,-39,207,7,86,57,113,96,96,143,90,213,93,147,45,178,26,363,27,109,24,234,78,106,14,81,-3,74,-16,84,-36,250,-201,167,-120,150,-86,131,-53,152,-31,129,8,105,41,71,67,162,274,40,101,-5,100,-57,91,-250,245,-80,62,-93,54,-183,66,-441,91,-93,32,-98,51,-97,74,-91,99,-67,112,-34,109,-3,76,16,74,37,64,67,69,233,146,423,209,147,109,47,58,30,66,8,52,-10,70,-65,110,-126,100,-172,73,-192,38,-158,10,-164,-5,-752,-81,-462,-28,-129,6,-117,17,-103,26,-113,42,-133,74,-118,104,-85,124,-35,121,8,69,33,64,67,68,215,155,32,58,-2,46,-27,42,-75,40,-105,20,-153,2],[41,-1,137801,541656,-43,-38,19,-66,79,-80,314,-274,60,-74,42,-85,22,-96,3,-103,-18,-120,-73,-238,0,-76,26,-68,72,-66,168,-98,368,-244,175,-182,298,-218,74,-88,41,-84,14,-75,-8,-75,-28,-69,-44,-62,-106,-91,-307,-192,-69,-66,-24,-76,15,-46,33,-42,84,-59,111,-43,108,-17,151,1,181,22,195,38,470,141,160,37,185,22,285,8,593,2,210,8,202,34,129,56,62,51,40,64,26,159,-9,103,-22,74,-89,123,-95,75,-500,341,-353,209,-371,197,-449,283,-166,78,-203,77,-703,199,-162,58,-170,75,-152,86,-177,136,-123,124,-168,207,-73,66,-77,42,-70,20,-100,8,-63,-13]]],"rg-pol":[["p1","p2","p3","p4","p5","p6","p7","p8","p9","p10","p11","p12","p13","p14","p15","p16","p17","p18","p19","p20","p21","p22","p23","p24","p25","p26","p27","p28","p29","p30"],[[29,-1,133200,541962,-55,40,-48,46,-171,203,-69,53,-76,39,-115,38,-297,56,-134,36,-127,51,-242,120,-109,41,-119,24,-215,21,-99,15,-95,28,-71,42,-35,32,-30,45,-52,147,-32,65,-138,180,-43,78,-17,95,24,178,-9,41,-16,31,-37,41,-50,33,-70,32,-195,73,-65,35,-55,42,-35,41,-24,49,-39,195,-34,43,-46,24,-58,13,-65,2,-273,-40,-92,-4,-76,5,-117,24,-184,70,-83,24,-96,17,-111,8,-153,0,-451,-17,-341,9,-497,1,-324,9,-409,-6,-177,8,-185,18,-321,41,-301,33,-170,27,-89,20,-81,26,-72,31,-142,73,-91,26,-52,4,-52,-4,-48,-11,-42,-16,-44,-26,-43,-37,-84,-108,-143,-249,-150,-214,-22,-58,1,-59,14,-32,24,-27,32,-22,41,-18,86,-23,272,-50,94,-28,82,-36,60,-38,46,-45,28,-52,3,-47,-28,-60,-64,-55,-88,-43,-230,-84,-53,-32,-42,-38,-37,-62,-18,-81,7,-85,31,-65,63,-57,106,-53,134,-36,145,-19,93,-1,93,6,357,52,170,15,403,10,95,-3,105,-11,163,-30,153,-46,133,-58,102,-66,56,-51,47,-56,170,-256,79,-173,50,-158,0,-76,-22,-69,-34,-53,-105,-127,-40,-60,-91,-219,-96,-163,-17,-68,6,-51,26,-56,142,-168,44,-68,24,-59,47,-172,33,-75,41,-60,59,-60,70,-53,98,-58,231,-116,308,-135,287,-156,106,-43,106,-33],[28,29,133200,541962,-169,-128,-89,-96,-39,-83,-43,-206,-21,-40,-24,-28,-42,-28,-53,-21,-243,-67,-113,-39,-73,-39,-31,-37,0,-40,29,-39,194,-126,207,-169,16,-24,2,-19,-8,-17,-19,-15,-62,-23,-171,-36,-77,-28,-98,-58,-176,-127,-77,-39,-105,-33,-316,-77,-121,-21,-115,0,-105,19,-160,53,-60,15,-81,8,-84,-6,-401,-88,-246,-76,-201,-49,-74,-30,-66,-46],[-1,28,133200,541962,96,-49,104,-33,107,-21,357,-52,88,-22,74,-30,51,-33,37,-41,92,-208,41,-60,57,-61,68,-54,63,-36,79,-27,82,-13,76,-3,92,5,411,62,488,38,279,36,174,34,132,38,110,41,279,118,138,45,78,14,69,2,65,-7,67,-22,61,-37,150,-122,219,-123,100,-66,261,-204,46,-46,29,-46,14,-43,4,-57,-26,-108,-109,-219,-116,-174,-30,-65,-6,-44,6,-44,17,-41,26,-37,57,-51,79,-48,334,-139,113,-60,321,-242,313,-184,71,-63,39,-60,8,-41,-4,-32,-19,-39,-31,-33,-66,-45,-195,-96,-115,-69,-164,-135,-99,-100,-33,-61,-4,-57,28,-62,53,-52,237,-134,207,-153,86,-54,107,-53,269,-116,242,-131,151,-69,122,-44,158,-44,349,-90,522,-124,144,-31,128,-20,111,-8,154,-1,335,13,152,16,129,29,219,71,107,18,72,1,68,-9,58,-18,53,-32,35,-42,16,-60,-5,-55,-38,-150,11,-85,40,-70,109,-136,39,-72,22,-72,42,-229,42,-113,56,-83,146,-157,29,-47,19,-52,9,-116,-42,-395,8,-77,24,-81,64,-154,43,-80,50,-66,142,-139,59,-71,52,-86,107,-223,40,-115,27,-197,34,-129,43,-102,107,-202,83,-260,88,-193,27,-80],[28,9,129885,540059,120,-86,85,-108,37,-31,63,-26,177,-43,99,-36,70,-43,113,-102,66,-35,71,-21,227,-45,197,-73,72,-18,80,-5,216,12,57,-4,66,-12,71,-21,74,-31,56,-30,49,-34,41,-39,33,-43,16,-38,4,-32,-13,-48,-61,-120,-34,-159,-56,-167,-10,-88,9,-87,25,-59,52,-54,166,-102,104,-55,80,-25,98,-10,236,12,174,0,80,9,45,14,39,18,135,90,239,132,63,25,62,13,97,4,98,-10,88,-21,71,-31,61,-49,34,-63,2,-72,-26,-67,-43,-49,-60,-38,-67,-24,-153,-36,-48,-22,-28,-37,10,-51,126,-134,77,-123,37,-28,66,-15,189,-3,125,-20,73,-22,64,-28,133,-78],[9,29,129885,540059,-189,-15,-102,-14,-313,-78,-104,-33,-170,-69,-184,-60,-101,-47],[9,-1,128722,539743,237,-60,147,-50,128,-61,96,-70,56,-62,44,-79,109,-293,17,-92,-6,-56,-18,-41,-30,-35,-50,-34,-51,-23,-59,-17,-228,-46,-73,-19,-71,-32,-49,-44,-20,-46,4,-50,21,-49,84,-137,13,-49,-2,-42,-17,-48,-31,-43,-161,-137,-46,-56,-21,-71,5,-32,19,-37,46,-46,75,-40,79,-27,204,-59,107,-43,89,-53,168,-133,59,-28,71,-19,78,-8,97,4,95,14,208,47,125,21,166,17,143,4,77,-4,86,-12,218,-50,85,-14,95,-7,240,-6,92,-9,78,-17,61,-27,31,-24,22,-29,13,-68,-22,-67,-69,-85,-112,-103,-104,-76,-102,-56,-240,-102,-59,-39,-36,-41,-21,-69,16,-80,19,-31,32,-33,82,-47,84,-23,98,-9,88,4,230,27,128,-2,66,-11,72,-20,221,-91,106,-32,68,-10,56,-2,56,3,62,14,52,22,50,33,48,46,153,174,83,67,90,53,92,41,101,35,404,110,197,64,162,63,134,68,75,51,62,59,116,174,47,57,63,47,79,38],[28,-1,134404,537437,60,17,67,11,132,3,88,-8,82,-14,144,-42,80,-37,72,-53,52,-54,97,-122,63,-58,82,-47,106,-32,86,-12,109,-3,379,26,156,3,409,-28,268,-10,106,-12,79,-16,66,-25,48,-34,30,-52,-6,-67,-33,-53,-97,-111,-25,-63,1,-34,14,-40,127,-177,21,-51,7,-45,-3,-47,-17,-52,-102,-151,-31,-76,-7,-64,19,-143,-5,-75,-20,-51,-40,-51,-52,-43,-117,-80,-49,-44,-36,-53,-16,-51,-1,-44,10,-44,86,-202,7,-56,-7,-55],[27,-1,136893,534815,-28,-58,-58,-60,-362,-232,-99,-79,-138,-131,-63,-48,-64,-36,-73,-31,-301,-98,-69,-33,-56,-41,-45,-48,-106,-150,-128,-126,-48,-57,-142,-246,-116,-165,-66,-68,-84,-56,-107,-43,-220,-50,-101,-36,-81,-48,-125,-107,-65,-46,-80,-38,-74,-18,-71,-5,-86,6,-77,17,-220,61,-98,15,-124,12,-129,5,-111,-4,-103,-13,-91,-20,-159,-54,-124,-65,-78,-60,-122,-131,-61,-48],[28,27,136893,534815,354,12,99,-1,108,-10,222,-39,121,-5,74,5,67,13,69,22,48,24,37,30,19,28,6,37,-11,29,-39,37,-143,85,-72,53,-47,57,-27,68,-1,84,25,68,22,28,30,21,35,12,28,1,37,-9,41,-23,165,-156,89,-64,92,-41,247,-76,60,-28,49,-35,47,-68,55,-169,36,-64,58,-50,165,-93,47,-45,18,-55,-6,-98,6,-43,32,-42,49,-22,51,-8,71,0,540,44,91,0,107,-6,181,-19,97,-17,81,-26,147,-72,60,-15,67,-6,95,9,108,29,115,49,174,98,56,19,64,9,68,-3,65,-11,238,-81,106,-22,76,-6,79,1,258,25,63,-7,42,-14,46,-36,27,-48,20,-94,11,-130,-6,-58,-19,-63,-89,-149,-57,-74,-71,-74,-188,-155,-233,-160,-516,-311,-94,-71,-51,-64,-11,-33,0,-32,14,-29,20,-19,61,-25,53,-7,58,-1,236,21,103,2,208,-19,278,-47,86,-9,135,1,127,18,70,23,46,25,102,100,48,35,196,86,56,31,52,43,98,102,61,38,96,28,214,33,106,22,96,28,210,78,77,19,114,18],[-1,27,144094,533306,26,-198,32,-109,64,-111,122,-130,39,-52,23,-59,0,-63,-26,-68,-56,-73,-298,-303,-193,-174,-53,-64,-35,-64,-23,-80,-1,-73,18,-71,70,-193,8,-54,-4,-65,-31,-130,-94,-276,-41,-94,-57,-94,-81,-102,-118,-101,-479,-292,-254,-127,-194,-87,-175,-67,-300,-99,-139,-56,-184,-94,-66,-46,-51,-45],[19,-1,123258,533211,-193,44,-323,42,-121,24,-134,48,-220,114,-81,27,-81,15,-124,11,-446,16,-326,-16,-92,0,-129,16,-239,57,-82,5,-65,-8,-57,-18,-57,-29,-152,-123,-105,-108,-93,-158,-40,-51,-76,-61,-104,-55,-357,-161,-87,-33,-139,-35,-228,-34,-107,-22,-108,-31,-216,-85,-105,-34,-118,-25,-213,-33,-90,-21,-87,-33,-200,-106,-111,-40,-76,-18,-84,-11,-72,-3,-87,5,-133,26,-224,69,-113,28,-111,18,-120,7,-171,-8,-176,-22,-141,-33,-123,-45,-386,-186,-61,-38,-49,-45,-31,-46,-16,-54,-3,-69,15,-172,-10,-62,-24,-60,-57,-94,-61,-70,-81,-59,-82,-36,-102,-22,-128,-4,-116,11,-263,45,-132,17,-142,6,-126,-6,-115,-17,-114,-28,-78,-28,-188,-81,-133,-38,-85,-13,-113,-7,-354,6,-129,-6,-69,-12,-46,-15,-37,-21,-25,-26,-14,-38,4,-41,25,-46,46,-47,65,-47,147,-83,147,-95,66,-35,65,-25,74,-19,68,-10,72,-1,72,6,120,22,319,88,109,20,117,13,90,3,74,-3,84,-11,77,-18,121,-45,204,-104,123,-44,116,-26,367,-60,353,-88,119,-36,121,-56,152,-102,83,-47,282,-110,190,-100,97,-39,74,-17,69,-7,243,2,90,-5,94,-17,80,-27,264,-142,262,-101,59,-29,43,-28,40,-41,26,-47,24,-142,25,-57,54,-53,90,-42,527,-157,355,-66,322,-76,314,-47,109,-31],[15,19,123258,533211,-89,-88,-44,-59,-18,-60,5,-63,43,-177,24,-60,61,-81,156,-151,23,-44,3,-37,-13,-37,-34,-41,-237,-189,-51,-61,-7,-39,12,-38,100,-108,33,-56,19,-73,0,-76,-18,-52,-34,-44,-150,-113,-40,-40,-28,-46,-9,-52,10,-52,33,-54,53,-43,135,-69,41,-28,31,-43,5,-41,-13,-40,-36,-41,-51,-34,-131,-71,-66,-57,-41,-71,-8,-44,4,-35,35,-63,74,-62,297,-198,48,-23,55,-16,85,-4,125,25,124,43,171,98,64,13,48,-10,34,-28,18,-53,10,-129,-14,-70,-21,-29,-31,-24,-84,-36,-286,-64,-274,-51,-71,-21,-48,-25,-50,-45,-92,-149,-61,-60,-87,-45,-194,-55,-61,-38,-20,-29,-8,-32,19,-122,-5,-42,-22,-36,-50,-33,-58,-19,-83,-14,-110,-9,-250,-11,-127,-21,-289,-106,-313,-69,-96,-29,-52,-22,-44,-28,-73,-74],[-1,15,123258,533211,447,-150,127,-52,102,-57,177,-129,198,-127,87,-44,90,-32,118,-24,132,-8,121,6,304,29,157,1,178,-20,293,-60,144,-20,143,-6,305,12,76,-4,70,-11,63,-15,65,-26,197,-117,101,-46,108,-32,238,-50,102,-36,77,-50,104,-108,46,-37,57,-30,71,-21,68,-9,72,-2,279,18,150,0,124,-10,242,-37,120,-6,135,10,373,53,93,7,93,1,75,-5,83,-14,209,-56,78,-16],[13,-1,132340,532382,-49,-24,-45,-14,-64,-10,-54,1,-52,7,-60,15,-209,88,-97,27,-68,8,-72,2,-86,-7,-82,-14,-133,-37,-124,-55,-86,-55,-236,-180,-94,-50,-135,-59,-250,-96,-119,-36,-135,-19,-71,0,-69,7],[27,13,132340,532382,75,-78,66,-136,40,-52,52,-34,143,-65,91,-53,146,-116,58,-61,18,-39,2,-42,-58,-228,-5,-67,8,-54,19,-42,33,-44,200,-191,97,-70,160,-76,74,-41,64,-48,103,-99,54,-43,206,-112,50,-34,29,-34,14,-30,12,-145,18,-29,21,-18,74,-31,180,-31,82,-26,163,-85,229,-87,54,-33,120,-89,107,-54],[13,15,129950,531881,-79,-98,-17,-42,-3,-44,9,-34,22,-39,90,-95,26,-36,10,-39,-10,-38,-30,-33,-55,-31,-59,-19,-180,-42,-54,-21,-45,-27,-48,-46,-40,-62,-28,-67,-5,-61,18,-48,38,-41,67,-45,111,-62,62,-27,73,-21,216,-31,75,-19,56,-31,38,-53,14,-77,6,-275,-18,-60,-66,-108,-9,-33,2,-33,19,-37,35,-32,179,-86,61,-49,47,-90,28,-133,-2,-92,-17,-140,-17,-76,-20,-53,-51,-66,-159,-120,-27,-37,-12,-34,-3,-46,13,-54,25,-49,74,-103,11,-52,-21,-31,-46,-20,-66,-9,-167,-6,-70,-10,-72,-21,-52,-33,-34,-45,-58,-125,-12,-50,-4,-91,-23,-44,-44,-37,-157,-88,-146,-106,-125,-76,-55,-52,-16,-32,-7,-44,30,-136,2,-47,-9,-46,-22,-40,-34,-33,-42,-29,-210,-100,-70,-44,-55,-64,-67,-133],[0,13,135139,529865,-65,-90,-39,-31,-37,-20,-118,-37,-275,-39,-113,-29,-339,-172,-47,-34,-27,-41,1,-54,44,-107,31,-46,42,-27,46,-13,53,-4,196,20,82,1,72,-17,50,-32,21,-28,9,-32,-22,-168,27,-161,17,-55,25,-38,37,-32,166,-93,26,-32,6,-30,-12,-48,-58,-125,-32,-46,-42,-39,-47,-26,-58,-19,-333,-69,-101,-36,-63,-48,-148,-159,-31,-45,-21,-77,2,-206,10,-53,50,-129,8,-98,-17,-75,-63,-124,-26,-81,-2,-77,36,-126,5,-53,-62,-223],[27,0,135139,529865,182,30,377,31,464,86,110,10,236,8,104,13,58,18,40,28,20,38,12,109,20,50,43,50,68,34,97,17,211,13,387,36,398,50,111,20,220,60,84,9,74,1,114,-13,83,-24,44,-33,7,-42,-25,-42,-90,-84,-91,-107,-132,-92,-42,-39,-29,-54,-3,-57,19,-46,49,-44,77,-39,134,-49,101,-25,103,-11,126,0,227,18,73,-3,65,-13,73,-30,110,-74,59,-28,61,-15,148,-18,51,-18,35,-31,47,-90,35,-43,54,-31,69,-15,61,3,54,17,123,87,73,31,81,12,169,4,72,7,64,14,154,47,110,20,153,14,125,1,119,-13,178,-36],[-1,0,141543,529592,-41,-51,-26,-49,-18,-63,-5,-69,21,-125,81,-284],[-1,11,141555,528951,5,-94,-28,-88,-51,-77,-124,-141,-37,-73,-4,-45,10,-43,24,-39,37,-31,67,-35,94,-29,109,-21,304,-43,90,-21,93,-31,138,-68,315,-209,172,-91,159,-65,371,-122,186,-82,137,-79,112,-73,174,-133,367,-297,448,-314,123,-66,186,-82,606,-218,197,-87,100,-58,73,-54,124,-120,83,-91,42,-81,2,-84,-23,-61,-110,-182,-18,-54,-6,-56,6,-47,19,-53,98,-158,23,-50,10,-62,-17,-70,-32,-56,-52,-66,-152,-147,-145,-108,-247,-143,-82,-70,-49,-68,-43,-93,-26,-92,-3,-75],[11,0,141555,528951,-108,-4,-74,4,-67,11,-139,33,-97,11,-127,-11,-134,-38,-60,-28,-50,-35,-27,-34,-10,-39,8,-31,29,-34,120,-65,31,-27,7,-19,-4,-18,-38,-32,-42,-16,-66,-13,-301,-34,-122,-7,-242,4,-67,-9,-47,-13,-41,-19,-40,-29,-94,-116,-45,-37,-60,-29,-139,-46,-65,-36,-40,-41,-77,-104,-71,-55,-117,-48,-297,-69,-84,-35,-43,-39,-99,-135,-46,-37,-46,-26,-112,-40,-250,-66,-110,-20,-215,-21,-100,-15,-115,-28,-84,-35,-30,-23,-19,-28,-6,-31,10,-39,198,-376,43,-61,46,-37,39,-18,48,-10,53,-1,53,5,97,26,195,76,83,17,49,-1,33,-7,29,-13,21,-18,19,-31,8,-36,-9,-84,-87,-208,-55,-96,-64,-59,-38,-21,-58,-18,-503,-75,-185,-39,-118,-37,-96,-51,-186,-147,-308,-205,-52,-23,-63,-17,-277,-30,-118,-29,-64,-30,-43,-31,-35,-37,-40,-58],[15,23,121164,528788,118,-133,43,-28,56,-18,66,-5,82,8,89,20,177,54,64,11,53,3,65,-7,59,-16,188,-80,57,-41,44,-60,83,-230,96,-180,36,-97],[23,19,121163,528788,-143,-7,-109,6,-82,14,-159,45,-79,17,-102,12,-92,1,-100,-12,-70,-23,-64,-40,-64,-62],[23,-1,120099,528739,50,-24,40,-30,64,-80,56,-128,53,-195,21,-41,30,-36,84,-57,378,-182,106,-44,95,-29,94,-18,86,-7,74,2,86,10,283,55,74,5,75,-3,68,-12,66,-25,43,-28,38,-41],[6,23,122538,527988,-75,-42,-66,-27,-334,-88],[15,6,122540,527989,217,9,174,1,429,-26,123,8,234,35,68,2,51,-6,76,-25,43,-38,19,-58,-11,-119,12,-61,24,-39,33,-34,43,-28,43,-18,79,-16,94,-5,361,16,189,0,113,-8,192,-23,89,-3,70,8,57,18,41,29,24,37,9,33,-3,43,-48,118,-9,53,15,60,38,51,66,47,78,27,96,11,115,-8,102,-23,211,-76,77,-11,170,-2,67,-8,71,-19,79,-38,65,-47,119,-112,57,-41,68,-35,177,-66,70,-44,24,-29,14,-33,10,-151,10,-34,25,-39,231,-206,71,-43,86,-35,158,-45,195,-44,114,-14,101,1,51,10,42,17,109,75,59,29,252,85],[6,-1,122063,527831,27,-66,5,-83,-5,-221,-36,-192,0,-74,14,-54,32,-67,119,-177,103,-111,56,-42,55,-31,64,-27,73,-20,312,-50,112,-30,51,-23,41,-29,32,-34,23,-41,22,-106,-12,-258,28,-261,-15,-97,-61,-159,-16,-64,2,-76,29,-68,31,-35,45,-38,135,-70,184,-62,264,-57,85,-24,91,-43,79,-61],[13,6,128669,527102,326,52,288,62,101,7,84,-7,75,-18,73,-31,206,-146,300,-143,122,-100,65,-35,60,-15,68,-5,71,4,208,26,66,-2,57,-15,35,-20,27,-27,109,-184,42,-51,50,-45,53,-34,51,-23,242,-74,62,-40,32,-59,25,-124,29,-88],[16,13,134003,526442,-42,-8,-48,-20,-196,-129,-71,-29],[0,16,134003,526442,45,-1,151,-20,53,1,65,10,105,32,105,45,51,34,67,66,33,19,29,9,32,1,32,-4,41,-13,264,-153,36,-31,21,-37,4,-32,-11,-41,-95,-135,-30,-74,1,-78,14,-32,26,-27],[16,20,133646,526256,32,-89,7,-70,-13,-56,-51,-107,-3,-59,35,-61,144,-132],[20,13,133646,526256,-78,-10,-140,3,-121,14,-89,22,-52,22,-50,35,-92,117,-33,31,-51,22,-47,0,-64,-27,-164,-115,-84,-47,-81,-26,-216,-43,-55,-21,-55,-31,-49,-46,-28,-46,-11,-49,5,-108,-11,-24,-17,-13],[21,6,131596,525967,-43,-11,-37,-18,-53,-49,-12,-50,29,-126,-15,-70,-42,-60,-105,-89,-38,-41,-34,-55,-17,-52,2,-58,35,-49,45,-27,142,-54,34,-21,21,-25,6,-26,-13,-34,-88,-83],[13,21,131596,525967,48,2,51,-5,274,-53,58,-3,36,8],[7,16,135042,525981,-129,-78,-64,-64,-25,-67,18,-145,-12,-61,-33,-44,-113,-106,-99,-147],[0,7,135042,525981,71,-32,226,-48,108,-32,80,-38,109,-75],[20,21,132063,525916,194,-235,83,-74,56,-33,64,-28,247,-81],[8,7,135636,525756,-197,-97,-54,-35,-36,-33,-44,-73,-81,-221,0,-45,14,-43,31,-46,94,-106,62,-93,45,-92,26,-104],[0,8,135636,525756,134,-82,107,-108,40,-30,62,-27,129,-29],[10,20,133797,525682,-79,-27,-80,-16,-261,-10,-111,-15,-104,-34,-97,-61],[16,10,133797,525682,88,-45,53,-44,38,-53,69,-132,48,-58,56,-42,78,-39],[2,20,133065,525519,-238,-29,-120,-25],[10,2,133065,525519,60,-41,32,-34,69,-175,197,-240],[11,8,136108,525480,93,-34,99,-58,113,-82,23,-25,11,-28,-1,-29,-14,-28,-104,-118,-48,-80,-70,-159,-4,-36,13,-22],[2,21,132707,525465,-4,-78,-17,-30,-28,-26,-38,-20,-47,-15,-221,-39,-94,-30,-60,-39,-113,-106,-141,-109,-42,-51,-21,-61,1,-65,22,-93],[5,16,134585,525269,-180,16,-178,-16],[7,5,134585,525269,79,-61,39,-53,60,-224],[5,10,134227,525269,-19,-98,-21,-30,-32,-24,-71,-22,-181,-20,-83,-15,-69,-23,-78,-40],[25,2,133423,525029,-92,-194,-105,-132],[10,25,133423,525029,78,-7,172,-25],[5,25,133673,524997,58,-74,73,-42,99,-27,163,-21],[18,-1,124032,524980,44,-60,27,-81,0,-88,-22,-73],[6,18,124032,524980,73,46,57,44,40,42,24,39,11,69,-35,127,4,32,16,30,34,33,54,32,66,25,78,18,149,14,74,-1,55,-7,83,-23,159,-77,104,-34,274,-40,219,-41,136,-12,95,1,89,9,276,61,113,18,359,21,246,42,94,3,71,-16,54,-32,103,-133,121,-100,38,-42,103,-259,3,-159,24,-37,34,-20,34,-10,53,-6,139,3,170,15,209,34,100,4,71,-7,66,-12,253,-74,117,-24,69,-3,55,3,125,29],[21,17,131413,524969,-225,-200,-36,-43,-23,-40,-15,-53,1,-55,16,-53,37,-79,6,-36],[17,6,131413,524969,-207,-37,-122,-35,-71,-44,-91,-107,-64,-48,-98,-37,-64,-10,-53,0,-51,6,-58,17,-92,53,-156,122,-144,163,-73,53,-68,23,-68,9,-88,-2,-117,-14,-124,-22,-89,-22,-68,-24,-56,-31,-55,-43,-119,-113,-160,-131,-37,-42,-29,-48],[7,26,134763,524931,258,-126,76,-30,61,-17,83,-13,90,-3,73,7,92,19],[26,5,134763,524931,-193,-1,-43,-7,-32,-13],[26,12,134495,524910,132,-94,61,-71,19,-65,-14,-137,11,-32,21,-29,82,-58,268,-134,50,-36,34,-34,22,-42,9,-37,-10,-125],[12,5,134495,524910,-156,-3,-91,-10,-101,-26,-81,-38],[12,25,134067,524833,81,-147,18,-82,-13,-84,-73,-194,-7,-47,3,-49,17,-45,27,-32,46,-33,66,-34],[8,26,135501,524771,125,-2,223,11,238,-8,132,9],[11,14,136653,524754,98,128,80,66,51,23,58,15,49,3,60,-8,56,-17,62,-27,148,-84,44,-38,98,-104,108,-87,85,-89,51,-35,67,-24,105,-23,182,-30,101,-5,107,15,200,73,255,63,72,32,137,80,76,30,91,21,136,14,155,3,72,-8,66,-13,267,-76,65,-26,117,-57,74,-18,55,2,61,20,149,103,78,40,83,24,92,12,76,-3,67,-20,44,-26,80,-69,56,-27,72,-8,125,10,490,71,92,20,54,22,42,28,33,35,63,92,47,36,41,16,36,8,51,3,53,-4,99,-23,103,-46,288,-184,64,-48,51,-67,76,-171,18,-62,16,-128,27,-57,27,-27,44,-27,164,-64,57,-31,39,-41,53,-99,52,-44,67,-22,93,-7,79,11,165,38,71,7,58,-1,99,-12,267,-54],[14,26,136653,524754,57,-19,166,-74,248,-66,101,-36,140,-67,31,-24,20,-28,7,-39,-9,-42,-123,-282,-47,-48,-141,-88,-74,-64],[26,11,136653,524754,-67,13,-74,5,-231,-8,-42,6,-20,11],[22,21,131903,524703,-66,-59,-76,-52,-97,-51,-116,-52,-81,-28,-79,-20,-214,-31],[2,22,131904,524703,282,-3,397,-17,498,9,145,11],[25,22,133226,524703,183,-74,100,-60,44,-38,36,-44,45,-92,7,-74,-29,-69,-47,-50,-154,-128],[1,-1,124081,524678,-30,-47,-40,-41,-186,-126,-57,-52,-30,-62,0,-34,14,-41,67,-89,104,-89,93,-52,232,-98,54,-33,46,-37,40,-52,19,-54,6,-71,-6,-192,15,-66,30,-58,51,-57,66,-47,89,-43,183,-74],[18,1,124081,524678,88,-38,56,-45,28,-51,37,-142,28,-30,30,-10,24,2,30,15,82,86,60,40,157,68,155,79,55,17,47,6,47,-3,43,-12,169,-101,67,-24,80,-16,121,-6,187,9,188,3,74,5,195,28,115,2,290,-26,100,-15,48,-14,39,-19,29,-23,13,-21,8,-31,9,-198,-13,-52,-32,-44,-103,-79,-87,-45,-85,-24,-220,-40,-57,-20,-37,-21,-38,-32,-29,-36,-111,-206,-67,-68,-60,-28,-79,-16,-92,-4,-215,8,-69,-8,-60,-16,-77,-40,-199,-152,-209,-127],[17,18,128991,524605,162,-21,117,-27,83,-36,48,-46,17,-39,-1,-52,-67,-161,-15,-98,15,-97,42,-61,60,-40,154,-59,59,-29,47,-37,80,-82,68,-46,282,-144,112,-40,91,-15,81,0,77,13,184,50,114,17,155,10,248,-8,70,7,48,13,41,19,33,24,51,68,45,163,22,123],[22,17,131174,524410,-8,-28,-25,-33,-110,-94,-29,-32,-13,-42,17,-41,32,-31,52,-33,68,-35,77,-29,154,-35,65,-6,60,3],[24,22,133411,524074,-73,-1,-144,-28,-65,-4],[25,24,133411,524074,44,-9,51,-21,352,-187,72,-33,107,-28,49,-4,46,6],[3,25,134232,524086,-16,-44,5,-113,-9,-57,-28,-46,-23,-17,-29,-11],[12,3,134232,524086,46,32,80,26,106,20,96,4,52,-7,55,-19,136,-90,76,-29,98,-10,203,3],[26,3,135180,524016,65,-15,135,-56,83,-24,97,-14,218,-5,87,-10,63,-16,166,-62,219,-52,48,-25,27,-27,22,-41,33,-107,22,-23,30,-9,27,3,36,13,144,94,186,94,53,44,88,99],[18,22,133129,524041,-41,8,-109,33,-51,8,-68,2,-158,-11,-82,5,-72,19,-120,56,-57,19,-67,12,-88,1,-172,-22,-203,-51,-120,-46,-147,-82,-60,-18],[24,18,133129,524041,-33,-88,-36,-60,-175,-198,-91,-77,-159,-91,-50,-35,-42,-40,-72,-87,-47,-37,-61,-28,-89,-22,-91,-10,-197,-11,-86,-13,-91,-32,-69,-45,-38,-42,-63,-93,-91,-103,-14,-46,-1,-97,-25,-57,-61,-50,-207,-113,-78,-62,-38,-53,-47,-114,-39,-64,-185,-236,-78,-73,-87,-56,-163,-87,-501,-241,-303,-120,-59,-39,-20,-34,6,-46,102,-131,63,-103,32,-67,6,-62,-25,-66,-104,-134,-119,-179,-23,-79,-1,-126,-24,-42,-36,-18,-49,-7,-281,6,-78,-5,-85,-14,-87,-24,-100,-39,-93,-44,-84,-50],[-1,4,145410,523955,18,-72,63,-158,84,-243,51,-100,137,-222,95,-248,87,-176],[4,11,145410,523955,-152,-9,-138,-1,-115,6,-291,29,-116,0,-93,-8,-92,-20,-74,-31,-42,-29,-134,-115],[14,3,137029,523877,95,-5,74,-15,60,-29,42,-40,66,-146,89,-108,20,-39,2,-50,-37,-129,8,-42,22,-29,35,-21,59,-16,226,-10,95,-17,43,-17,36,-22,54,-66],[3,24,134132,523798,103,-107,248,-190,98,-51,205,-73,48,-37,23,-40,48,-216,-7,-164,20,-45,64,-87,9,-55,-19,-36,-47,-35,-65,-26,-160,-44,-66,-35,-21,-27,-7,-31,7,-31,19,-30,37,-30,39,-20,46,-13,52,-7,97,4,173,33,87,9,105,-2,94,-18,85,-35,69,-45,113,-107,72,-85,23,-55,-13,-54,-41,-38,-116,-60,-50,-35,-33,-45,-17,-54,-1,-90,27,-103,45,-84,66,-72],[4,14,144163,523777,-21,-147,1,-46,18,-50,62,-90,11,-57,-8,-33,-22,-39,-162,-174,-30,-47,-16,-45,-10,-92,6,-115,25,-62,44,-38,56,-20,88,-11,97,-1,222,11,100,-8,82,-25,110,-63,52,-23,61,-14,70,-4,212,16,144,21,96,29,156,68,75,18,121,8,142,-8],[18,-1,124841,523163,120,-69,67,-68,25,-50,11,-45,0,-47,-13,-53,-33,-56,-49,-46,-70,-45,-189,-92,-55,-43,-37,-43,-27,-60,-31,-146,-27,-81,-110,-217,-83,-234,-37,-65,-42,-52,-69,-56,-98,-49,-119,-37,-151,-28,-136,-14,-125,-2,-108,7,-252,30,-106,3,-115,-12,-96,-29,-70,-34,-56,-42,-41,-51,-20,-51,-3,-54,16,-53,37,-54,50,-46,283,-177,249,-221,102,-80,88,-55,121,-58,249,-99,249,-111,100,-38,153,-37,333,-37,110,-21,102,-25,119,-37,110,-42,316,-147,83,-26,80,-16,136,-14,144,0,122,12,252,41,128,5,137,-18,226,-58,80,-16,88,-9,88,3,92,19,93,41,76,52,178,155,120,91,107,56,117,37,85,14,78,5,176,-8,238,-40,255,-63],[14,-1,138018,523076,112,-27,224,-92,117,-27,152,-11,291,13,132,-1,121,-13,114,-28,109,-43,215,-109,279,-114,98,-49,98,-71,154,-157,77,-52,53,-22,62,-17,132,-15,128,2,134,16,347,83,310,39,111,20,100,26,238,73,156,36,171,27,159,9,161,-8,367,-49,141,-23,115,-28,140,-45,127,-54,95,-51,140,-90,59,-29,69,-24,66,-12,89,-4,89,7,319,67,211,23,165,1,387,-22,124,3,125,21,102,36,94,52,264,166,58,52,29,48,10,63,-13,64],[-1,3,138018,523076,-55,2,-54,-4,-50,-10,-43,-17,-36,-22,-28,-26,-30,-68,-1,-68,18,-75,191,-397,27,-71,15,-67,0,-90,-22,-73,-41,-62,-67,-58,-65,-37,-67,-24,-92,-20,-88,-7,-541,20,-314,37,-93,7,-126,-4,-113,-18,-127,-42,-99,-60,-65,-59,-143,-164,-84,-69,-98,-50,-136,-48],[-1,24,135591,521432,-140,-45,-99,-38,-259,-137,-130,-52,-88,-23,-99,-16,-356,-23,-90,-11,-80,-16,-108,-33,-107,-44,-97,-50,-78,-51,-57,-53,-41,-62,-79,-270,-109,-263,-61,-94,-73,-66,-207,-125,-92,-76,-57,-75,-94,-173,-48,-70,-66,-69,-152,-126,-84,-81,-210,-279,-57,-63,-63,-50,-66,-36,-78,-29,-91,-21,-423,-70,-145,-12,-134,5,-182,18,-113,19,-85,24,-60,29,-48,37,-137,158,-92,131,-85,201,-42,51,-64,49,-113,51,-159,45,-189,38,-334,47,-91,21,-71,23,-62,28,-63,38,-219,173,-120,80,-201,97,-181,64],[29,-1,133774,546824,-764,-86,-155,-24,-113,-27,-103,-34,-105,-43,-105,-52,-116,-78,-40,-39,-30,-45,-27,-86,-2,-130,-11,-62,-28,-65,-48,-65,-61,-58,-71,-52,-229,-127,-85,-54,-60,-48,-49,-54,-38,-70,-9,-78,17,-69,89,-227,13,-72,-7,-63,-20,-49,-34,-53,-182,-185,-67,-86,-35,-80,0,-76,21,-47,35,-42,52,-43,71,-41,132,-48,269,-62,54,-21,45,-25,42,-38,23,-38,13,-53,-2,-55,-18,-51,-30,-45,-51,-43,-55,-30,-55,-20,-75,-19,-325,-50,-81,-26,-55,-30,-62,-58,-50,-85,-22,-75,6,-75,30,-62,112,-154,80,-151,33,-33,46,-25,74,-20,226,-35,113,-28,120,-44,244,-119,117,-46,133,-37,229,-44,102,-24,92,-30,193,-75,94,-29,154,-35,232,-42,128,-19,105,-8,104,5,89,20,75,40,40,47,11,40,-3,43,-78,169,-13,86,12,51,26,57,40,60,50,54,62,48,80,47,320,147,124,42,120,18,87,0,212,-14,116,8,51,11,56,20,158,84,87,33,107,17,57,0,55,-7,72,-19,65,-35,51,-43,116,-120,96,-80,217,-165,61,-38,68,-33,86,-33,83,-25,64,-13,67,-6,66,5,47,12,47,23,34,32,28,47,71,177,104,159,27,56,10,44,-2,45,-13,42,-30,45,-307,290,-85,65,-90,52,-95,38,-97,27,-303,42,-106,21,-101,35,-91,51,-112,91,-89,104,-78,132,-33,111,2,78,22,65,48,66,78,68,111,71,148,80,435,194,61,37,45,36,53,62,30,65,10,72,-15,81,-26,57,-37,51,-55,52,-58,38,-79,37,-79,27,-88,21,-114,17,-172,9,-209,-10,-263,-23,-487,-59,-237,-18,-165,-7,-148,4,-119,14,-116,26,-99,36,-78,37,-76,49,-76,60,-65,66,-49,65,-33,63,-20,61,-5,64,15,71,43,68,83,66,190,97,58,38,42,55,6,30,-7,30,-20,27,-31,22,-42,17,-50,13,-137,12,-182,-3],[28,-1,137785,541692,-84,-23,-50,-32,-24,-41,12,-52,37,-38,154,-108,305,-241,85,-96,46,-98,8,-64,-10,-73,-34,-95,-111,-237,-10,-57,13,-36,18,-19,35,-19,187,-58,79,-38,46,-36,157,-149,184,-112,55,-42,58,-70,61,-143,38,-62,52,-54,124,-95,70,-64,50,-65,34,-73,7,-61,-16,-69,-39,-71,-63,-78,-68,-66,-74,-50,-87,-44,-200,-82,-87,-54,-39,-39,-21,-44,4,-37,23,-34,45,-36,81,-46,63,-27,72,-19,55,-7,75,-2,267,17,243,25,179,31,145,41,233,95,103,34,133,27,155,14,208,3,483,-10,358,10,204,17,80,16,68,23,55,31,41,39,26,46,12,52,-2,266,-24,67,-48,65,-81,68,-605,412,-267,158,-277,153,-294,173,-198,126,-163,92,-133,59,-189,67,-462,117,-199,62,-170,67,-215,105,-185,122,-150,121,-116,121,-153,204,-70,63,-67,34,-72,20,-84,8,-85,-5]]],"rg-pf":[["k1","k2","k3","k4","k5","k6","k7","k8","k9","k10","k11","k12","k13","k14","k15","k16","k17","k18","k19","k20","k21","k22","k23","k24","k25","k26","k27","k28","k29","k30","k31","k32","k33","k34","k35","k36","k37","k38","k39","k40","k41","k42","k43"],[[41,22,131680,542703,-202,-126,-70,-51,-63,-66,-25,-61,4,-37,26,-42,136,-96,40,-50,16,-82,-13,-155,9,-31,24,-36,43,-37,127,-82,108,-94,75,-39,61,-13,83,-5,84,8,220,34,71,1,82,-10,108,-30,98,-47,71,-52,36,-57,1,-30,-9,-22,-17,-20,-32,-21,-53,-22,-201,-60,-153,-57,-64,-34,-29,-38,3,-34,26,-32,190,-117,113,-101,109,-81,22,-24,8,-25,-14,-29,-41,-22,-169,-35,-58,-19,-42,-27,-25,-35,-9,-58,16,-59,33,-53,105,-116,20,-45,2,-41,-18,-56,-47,-65,-49,-45,-112,-81,-37,-41,-20,-63,17,-76,25,-37,30,-24,39,-18,48,-11,96,-1,163,23,81,4,91,-10,79,-25,67,-34,68,-45,224,-183,114,-80,85,-45,157,-65,241,-111,66,-43,19,-40,-12,-35,-35,-29,-98,-56,-38,-47,-6,-32,2,-112,-43,-144,3,-44,20,-48,99,-121,25,-48,10,-63,-14,-72,-43,-69,-59,-50,-74,-30,-150,-38,-47,-23,-26,-32,-2,-38,17,-38,28,-35,158,-172,46,-35,31,-13,50,-11,189,-13,121,-23,142,-48,122,-62],[22,-1,131680,542703,-286,31,-96,17,-98,36,-70,53,-45,68,-44,131,-27,57,-143,188,-43,78,-17,95,24,178,-9,41,-16,31,-37,41,-50,33,-70,32,-195,73,-65,35,-55,42,-35,41,-24,49,-39,195,-34,43,-56,28,-48,9,-65,2,-273,-40,-77,-4,-76,3,-70,10,-62,16,-184,70,-83,24,-96,17,-111,8,-153,0,-468,-17,-324,9,-497,1,-324,9,-409,-6,-224,12,-775,90,-168,27,-100,25,-78,27,-225,108,-46,12,-52,6,-78,-6,-77,-25,-59,-38,-59,-60,-72,-103,-129,-227,-145,-206,-24,-66,5,-59,36,-51,32,-22,41,-18,86,-23,272,-50,94,-28,82,-36,60,-38,46,-45,25,-44,7,-47,-23,-61,-62,-56,-85,-44,-241,-89,-61,-38,-39,-39,-38,-72,-13,-84,13,-83,37,-61,78,-59,103,-44,124,-32,147,-16,94,-1,92,7,327,49,185,17,403,10,186,-12,164,-29,144,-41,136,-56,106,-64,58,-49,54,-63,171,-255,81,-172,53,-167,0,-76,-22,-69,-34,-53,-105,-127,-40,-60,-91,-219,-96,-163,-17,-68,6,-51,26,-56,142,-168,44,-68,24,-59,50,-181,54,-104,41,-50,49,-44,135,-89,250,-126,308,-135,287,-156,151,-58,356,-96,99,-36,81,-37,72,-42,54,-41,46,-47,36,-52,32,-66,108,-294,11,-74,-12,-73,-42,-59,-69,-44,-104,-34,-202,-39,-86,-22,-71,-32,-49,-44,-20,-46,4,-50,21,-49,81,-129,15,-49,0,-41,-14,-49,-35,-51,-161,-137,-54,-71,-13,-48,5,-40,19,-37,38,-40,43,-27,62,-27,261,-78,97,-38,99,-58,168,-133,70,-32,72,-17,80,-6,97,5,399,79,181,19,143,4,77,-4,86,-12,205,-47,83,-15,93,-8,305,-10,85,-13,70,-22,37,-21,28,-25,27,-55,-2,-61,-38,-71,-111,-114,-145,-115,-111,-61,-230,-97,-76,-50,-34,-43,-14,-43,0,-55,18,-51,27,-37,44,-37,58,-29,71,-21,68,-9,72,-2,289,31,72,1,69,-5,65,-12,71,-21,255,-103,74,-18,69,-9,70,0,54,7,58,17,48,24,67,56,119,141,61,59,86,66,103,55,175,66,380,103,175,55,165,61,138,67,94,60,64,58,45,58,77,123,47,57,63,47,79,38],[-1,41,131680,542703,88,-22,77,-28,263,-129,127,-51,134,-36,297,-56,83,-25,62,-26,71,-43,58,-49,132,-163,66,-66,71,-53,87,-43,67,-23,89,-22,426,-64,86,-23,62,-26,51,-33,42,-49,78,-184,34,-54,47,-56,62,-58,57,-40,59,-28,71,-21,99,-13,123,3,426,64,473,37,238,28,191,34,148,39,122,44,301,127,140,44,79,12,82,0,74,-16,59,-27,183,-144,219,-123,108,-72,260,-204,45,-47,27,-47,14,-92,-26,-108,-109,-219,-116,-174,-30,-65,-2,-79,15,-42,24,-38,55,-52,87,-54,334,-139,113,-60,321,-242,313,-184,71,-63,39,-60,8,-41,-4,-32,-19,-39,-31,-33,-66,-45,-195,-96,-98,-58,-109,-83,-147,-135,-39,-50,-20,-47,-2,-49,18,-47,34,-42,45,-36,221,-123,266,-191,124,-64,279,-121,158,-86],[30,41,139450,537882,-126,-28,-93,0,-73,15,-135,57,-57,17,-76,9,-65,-5,-47,-12,-41,-17,-149,-113,-60,-28,-122,-42,-34,-20,-16,-17,-6,-26,12,-25,28,-23,50,-22,86,-23,206,-37,75,-18,75,-30,127,-73,61,-27,89,-22,177,-22,67,-13,52,-20,28,-28,-4,-38,-48,-40,-61,-26,-190,-68,-292,-144,-53,-54,-56,-115,-45,-36,-70,-18,-97,0,-95,15,-244,57,-86,12,-78,6,-132,-2,-431,-22,-233,-3],[-1,30,139450,537882,214,-106,191,-66,434,-113,547,-131,242,-47,125,-11,153,-2,303,10,128,9,153,26,268,84,65,14,56,5,72,-1,66,-11,56,-19,50,-34,32,-44,12,-52,-5,-55,-38,-150,11,-85,40,-70,109,-136,39,-72,22,-72,42,-229,42,-113,56,-83,146,-157,29,-47,19,-52,9,-116,-42,-395,8,-77,24,-81,64,-154,43,-80,50,-66,142,-139,59,-71,52,-86,107,-223,40,-115,27,-197,34,-129,43,-102,107,-202,83,-260,88,-193,27,-80],[41,-1,134404,537437,60,17,67,11,132,3,88,-8,82,-14,144,-42,80,-37,72,-53,52,-54,97,-122,63,-58,82,-47,93,-29,99,-15,109,-3,379,26,156,3,409,-28,330,-16,110,-19,88,-33,33,-23,23,-27,16,-56],[30,-1,137268,536813,-21,-65,-113,-133,-22,-38,-8,-33,1,-34,14,-40,127,-177,21,-51,7,-45,-3,-47,-17,-52,-102,-151,-31,-76,-7,-74,19,-152,-8,-65,-22,-50,-42,-49,-162,-117,-49,-44,-32,-45,-18,-50,-4,-44,11,-53,86,-202,7,-56,-7,-55],[37,-1,136893,534815,-28,-58,-58,-60,-362,-232,-99,-79,-138,-131,-63,-48,-64,-36,-73,-31,-291,-93,-60,-28,-53,-33,-61,-59,-112,-157,-94,-93],[30,37,136893,534815,470,1,111,-9,203,-29,122,-6,74,4,82,14,71,21,60,28,40,28,28,32,9,35,-8,27,-45,41,-136,77,-73,53,-51,55,-30,64,-3,71,25,66,44,42,35,11,28,0,37,-9,42,-24,157,-139,75,-51,84,-35,239,-71,60,-28,40,-29,48,-67,54,-181,34,-64,57,-52,154,-89,46,-47,19,-58,-6,-109,6,-41,31,-40,47,-21,48,-8,53,-1,511,49,123,4,106,-5,176,-22,122,-23,79,-27,159,-76,60,-15,68,-5,110,11,110,29,104,45,170,100,56,19,65,10,70,-1,79,-14,250,-84,130,-26,128,-1,221,28,52,-1,48,-9,55,-29,37,-52,30,-110,11,-106,-9,-65,-29,-78,-49,-89,-67,-98,-109,-117,-158,-118,-310,-210,-365,-209,-161,-107,-56,-52,-36,-51,-12,-46,10,-37,23,-24,26,-15,33,-11,53,-8,87,0,204,22,105,3,148,-14,426,-66,145,-5,140,10,78,18,52,22,39,30,71,86,44,38,56,30,199,84,86,56,58,50],[7,-1,135337,533677,-98,-112,-111,-201,-87,-129,-62,-80,-63,-59,-69,-44,-72,-32,-72,-21,-195,-44,-99,-36,-79,-50,-148,-125,-82,-47,-93,-29,-55,-6,-58,0,-109,15,-232,65,-142,22,-141,10,-114,3,-94,-5,-100,-14,-90,-21,-93,-30,-85,-35,-76,-40,-81,-58,-143,-150,-73,-53],[37,7,135337,533677,95,-38,84,-25,83,-14,245,-24,77,-18,53,-22,49,-34,33,-44,45,-144,25,-49,50,-45,61,-27,90,-17,85,1,80,13,161,41,96,10,94,-9,47,-13,39,-19,45,-37,26,-49,9,-56,-5,-67,-17,-54,-31,-56,-140,-141,-50,-77,-18,-52,-7,-55,8,-43,26,-36,33,-23,52,-22,497,-162,126,-16,258,5,54,-7,47,-14,37,-20,28,-26,61,-124,23,-29,31,-24,40,-19,60,-17,218,-30,75,-20,38,-20,29,-25,52,-87],[-1,18,144094,533306,26,-198,32,-109,64,-111,122,-130,39,-52,23,-59,0,-63,-26,-68,-56,-73,-298,-303,-193,-174,-53,-64,-35,-64,-23,-80,-1,-73,18,-71,67,-184,10,-54,0,-56,-28,-130,-87,-259,-34,-87,-42,-82,-97,-135,-113,-104,-83,-58,-156,-88,-246,-154,-232,-118,-224,-102,-185,-71,-300,-99,-129,-52,-176,-88,-107,-75,-53,-54,-34,-55,-22,-62,-9,-67,16,-126,86,-303],[18,30,144094,533306,-98,-17,-77,-19,-208,-79,-95,-29,-349,-69,-71,-33,-70,-65],[18,37,143126,532995,456,-42,125,-24,61,-28,44,-39,27,-55,1,-51,-11,-33,-26,-36,-37,-31,-48,-25,-82,-26,-244,-46,-149,-40,-237,-93,-46,-25,-26,-24,-11,-20,-2,-29,13,-29,23,-26,46,-36,182,-116,102,-89,39,-72,6,-74,-26,-78,-29,-37,-30,-23,-38,-18,-43,-10,-138,2,-46,-9,-34,-26,-50,-73,-48,-29,-43,-6,-48,3,-224,42,-326,39,-101,5,-67,-6,-68,-20,-113,-60,-56,-21,-67,-13,-200,-19,-51,-13,-30,-13,-32,-25,-26,-38,-43,-134,-28,-58,-29,-34,-39,-21,-38,-5,-50,9,-163,79,-65,23,-59,10,-63,-1,-109,-24,-217,-74,-94,-40,-142,-75,-55,-21,-76,-15,-86,-3,-85,9,-117,25,-268,86,-189,48,-72,32,-122,98,-76,40,-86,24,-216,31,-92,31,-43,27,-36,42,-19,49,-18,124,-25,38,-44,37],[14,26,119135,532744,40,-79,53,-52,64,-35,187,-79,83,-56,27,-34,12,-30,6,-119,19,-47,49,-45,138,-76,35,-45,0,-28,-13,-29,-120,-117,-44,-68,-10,-78,35,-131,1,-51,-27,-53,-97,-97,-9,-28,8,-28,32,-29,63,-25,287,-53,97,-27,77,-39,114,-83,54,-31,66,-25,149,-40,66,-35,31,-44,6,-61,-17,-51,-68,-128,-10,-52,1,-52],[26,-1,119135,532744,-110,-20,-99,-26,-261,-100,-106,-33,-106,-22,-226,-36,-89,-22,-75,-29,-150,-82,-81,-37,-92,-31,-105,-21,-115,-7,-129,11,-103,23,-299,89,-95,18,-102,10,-122,1,-155,-11,-130,-18,-117,-27,-157,-55,-337,-162,-83,-47,-60,-49,-37,-53,-16,-54,-3,-69,15,-172,-8,-54,-22,-60,-50,-87,-59,-72,-68,-56,-75,-40,-108,-30,-69,-8,-72,-1,-130,12,-277,48,-133,15,-159,5,-153,-13,-83,-15,-87,-23,-277,-113,-70,-22,-79,-17,-89,-10,-99,-5,-403,5,-77,-7,-67,-13,-62,-27,-38,-39,-11,-47,20,-56,49,-56,81,-58,138,-78,174,-110,71,-33,81,-26,122,-16,73,1,71,9,105,22,280,78,208,35,164,7,141,-17,76,-19,67,-24,235,-116,134,-49,116,-26,367,-60,353,-88,119,-36,121,-56,152,-102,83,-47,282,-110,190,-100,97,-39,74,-17,69,-7,228,2,90,-4,84,-12,72,-21,93,-41,204,-113,262,-101,59,-29,43,-28,40,-41,26,-47,24,-142,20,-49,43,-49,74,-42,79,-27,467,-139,368,-69,322,-76,327,-50,74,-20,62,-27,70,-55,57,-85,49,-121,47,-177,44,-70,37,-32,54,-32,398,-192,98,-38,83,-25,94,-18,86,-7,74,2,86,10,283,55,74,5,75,-3,68,-12,66,-25,43,-28,38,-41],[-1,14,119135,532744,214,33,148,39,421,187,86,44,66,46,47,47,98,165,78,92,178,150,53,32,54,21,75,13,82,-2,66,-11,187,-48,129,-16,92,0,326,16,510,-20,102,-14,98,-26,73,-32,169,-91,122,-44,118,-26,296,-37,161,-32,145,-41,409,-140,94,-40,76,-40,203,-146,207,-132,88,-44,92,-30,120,-23,118,-6,121,6,304,29,141,2,180,-19,321,-64,145,-20,145,-4,288,12,133,-12,76,-18,65,-26,197,-117,101,-46,108,-32,238,-50,92,-31,80,-48,98,-102],[7,12,132321,532371,86,-94,72,-132,38,-42,41,-29,205,-115,171,-122,49,-45,22,-37,6,-41,-74,-265,2,-63,20,-50,58,-71,207,-198,82,-58,175,-88,31,-30,10,-36,-14,-34,-44,-36,-69,-33,-134,-48,-127,-42,-114,-28,-409,-66,-158,-33,-57,-20,-48,-25,-38,-31,-36,-42,-24,-48,-7,-50,10,-41,35,-78,1,-38,-23,-43,-84,-77,-29,-35,-18,-41,-3,-44,16,-61,79,-189,38,-63,101,-121,16,-40,3,-42,-12,-41,-59,-122,-6,-45,4,-106,-18,-46,-50,-43,-134,-59,-46,-26,-43,-39,-24,-39,-12,-45,2,-56,42,-124],[12,-1,132321,532371,-52,-21,-48,-11,-53,-5,-53,2,-110,25,-198,84,-110,29,-69,7,-72,1,-86,-9,-81,-14,-131,-39,-122,-56,-85,-56,-202,-157,-62,-38,-89,-43,-388,-153,-111,-29,-95,-13,-85,-1,-82,9,-274,70,-83,14,-75,5,-93,-1,-93,-7,-359,-52,-134,-11,-135,6,-242,37,-124,10,-133,0,-251,-17,-103,0,-82,10,-71,21,-57,30,-59,50],[12,14,127569,532048,-136,-26,-114,-7,-100,7,-208,33,-104,2,-55,-7,-47,-14,-35,-21,-24,-28,-21,-74,2,-171,-10,-52,-36,-51,-123,-86,-63,-70,-27,-48,-18,-52,-2,-45,7,-34,17,-32,27,-26,37,-21,35,-11,101,-12,221,-3,54,-7,35,-11,28,-14,19,-19,12,-22,3,-33,-14,-50,-43,-70,-279,-369,-76,-83,-49,-35,-54,-20,-65,-11,-166,-6,-84,-10,-60,-18,-126,-53,-62,-16,-90,-11,-298,-14],[18,7,138534,531797,-93,-62,-53,-22,-48,-12,-95,-11,-255,1,-70,-9,-61,-16,-73,-31,-146,-84,-177,-76,-136,-90,-57,-30,-117,-37,-307,-62,-59,-28,-28,-37,3,-35,32,-39,131,-92,115,-92,75,-41,70,-21,83,-9,235,15,87,-3,96,-15,101,-25,147,-51,136,-68,70,-55,54,-75],[6,7,138194,530585,-85,-56,-56,-20,-66,-14,-429,-53,-397,-41,-207,-16,-81,-15,-60,-29,-45,-47,-26,-59,-20,-124,-27,-34,-36,-20,-48,-13,-73,-11,-302,-11,-123,-12,-448,-86,-302,-33,-94,-18,-74,-31,-136,-91,-101,-46,-114,-29,-276,-38,-116,-37,-349,-178,-59,-50,-49,-79],[18,6,138194,530585,228,-3,140,-12,99,-26,34,-19,16,-18,6,-33,-17,-34,-113,-101,-89,-97,-55,-43,-110,-62,-43,-39,-27,-56,2,-61,16,-32,26,-27,142,-86,42,-48,8,-32,-2,-34,-43,-108,-10,-52,11,-49,33,-42,62,-38,83,-24,85,-10,184,-4,66,-12,30,-13,23,-17,25,-45,0,-49,-20,-57,-185,-276,-77,-83,-162,-118,-48,-54,-13,-38,5,-30,18,-26,32,-22,57,-19,70,-11,95,-3,94,5,99,16,167,39,190,37,74,20,62,27,51,34,175,164,89,65,265,153,67,24,81,16,179,9,162,-8,104,-23,132,-59,56,-16,63,-7,220,-3,68,-11,166,-39,173,-14],[11,26,120520,530564,-104,-34,-70,-33,-59,-40,-46,-47,-22,-47,-1,-50,21,-48,37,-42,49,-34,61,-28,276,-71,55,-21,45,-26,27,-27,21,-41,25,-157,34,-77,54,-53,217,-160,61,-27,64,-12,86,-2,190,12,67,-6,47,-12,58,-28,114,-93,126,-74,38,-39,12,-39,-13,-47,-35,-42,-57,-41,-76,-40,-79,-28,-315,-69,-105,-33,-46,-27,-26,-26,-16,-32,-5,-43,14,-52,35,-54,48,-35,54,-18,66,-5,69,4,94,17,213,51,63,7,51,0,100,-17,116,-37,70,-34,52,-43,49,-79,83,-220,70,-151,12,-53,-5,-43,-33,-54,-61,-40,-93,-32,-234,-61],[14,11,120520,530564,169,-23,72,1,54,7,79,26,145,85,83,36,133,38,139,23,125,6,240,-13,152,-1,351,25,453,18,93,-14,32,-12,33,-23,27,-38,53,-129,30,-36,46,-37,304,-193,60,-28,60,-15,54,-5,71,3,68,10,62,16,81,37,146,95,42,17,48,12,70,6,226,-5,283,9,104,12,184,37,66,6,64,-4,72,-15,209,-78,275,-93],[12,11,125578,530327,-157,-171,-16,-46,12,-54,150,-240,51,-45,139,-88,66,-57,209,-219,31,-45,17,-50,-2,-43,-22,-48,-129,-126,-42,-71,-9,-44,3,-46,53,-157,4,-71,-11,-33,-21,-29,-101,-83,-11,-24,3,-19,13,-18,29,-21,154,-78,153,-156,227,-143,42,-51,23,-62],[15,7,133995,529294,-244,-79,-91,-42,-71,-54,-186,-179,-260,-210,-57,-30,-143,-54,-60,-28,-229,-121,-140,-98,-47,-24,-42,-10,-34,-1,-32,4,-39,15,-46,35,-107,118,-51,35,-87,44],[6,15,133995,529294,62,-48,86,-88,66,-33,47,-8,52,-2,189,24,80,2,72,-14,60,-37,22,-28,13,-40,-20,-146,30,-204,16,-53,53,-76,197,-193,29,-44,10,-37,-11,-36,-29,-32,-43,-27,-63,-27,-113,-29,-390,-67,-82,-25,-54,-33,-169,-179,-30,-45,-12,-51,8,-109,-4,-45,-18,-51,-36,-65],[-1,6,141555,528951,5,-94,-28,-88,-51,-77,-124,-141,-37,-73,-4,-45,10,-43,18,-31,34,-33,76,-41,94,-29,109,-21,304,-43,90,-21,93,-31,138,-68,315,-209,172,-91,159,-65,371,-122,176,-77,147,-84,120,-79,166,-127,359,-291,404,-286,126,-76,172,-80],[15,12,132029,528615,-126,-6,-127,5,-349,37,-126,21,-85,24,-72,32,-171,113,-47,24,-53,17,-59,6,-47,-4,-44,-11,-96,-48,-75,-62,-94,-116,-60,-38,-47,-12,-54,-4,-187,12,-73,0,-83,-11,-58,-17,-34,-21,-25,-35,-22,-177,-23,-61,-30,-47,-33,-34,-40,-30,-206,-113,-115,-103,-61,-72,-37,-64,-70,-238,-40,-74,-34,-33,-42,-29,-207,-102,-78,-50,-57,-63,-55,-118],[23,11,126436,527989,-179,-18,-99,-2,-89,16,-188,68,-115,27,-70,7,-57,-1,-53,-7,-58,-17,-46,-26,-36,-32,-28,-37,-17,-40,0,-60,45,-108,11,-53,-11,-61,-38,-50,-56,-31,-87,-17,-99,1,-248,30,-141,6,-200,-17,-68,-12,-59,-19,-50,-34,-14,-21,-8,-33,4,-44,41,-135,11,-91],[12,23,126436,527989,148,-116,137,-133,55,-42,77,-40,179,-65,63,-37,24,-28,15,-33,5,-44,-5,-108,9,-33,23,-37,47,-46,181,-151,61,-39,71,-32,153,-48,212,-45,130,-17,121,-1,55,8,47,14,174,100,269,97],[11,-1,122063,527831,25,-57,7,-63,-6,-260,-37,-210,4,-55,16,-54,32,-66,55,-86,128,-161,99,-81,57,-30,66,-25],[6,25,134013,527448,64,-58,34,-52,12,-50,2,-92,-21,-96,-109,-191,-12,-41,1,-41,66,-143,5,-46,-8,-91,10,-50,35,-52,94,-93,21,-56,-5,-44,-24,-50,-47,-63,-62,-65],[25,15,134013,527448,-134,-37,-112,-41,-103,-46,-70,-44,-30,-33,-14,-39,22,-104,-1,-29,-21,-32,-34,-20,-74,-19,-170,-16,-70,-12,-61,-18,-132,-60,-81,-27,-95,-18,-298,-37,-63,-16,-46,-23,-21,-24,-4,-33,49,-99,36,-141,55,-126,6,-44,-6,-56],[9,11,124434,527178,-64,-37,-62,-27,-60,-16,-67,-7,-83,5,-154,32,-70,8,-371,12,-57,-3,-53,-9,-56,-19,-55,-31,-164,-139,-78,-50,-74,-31,-223,-80,-234,-103],[23,9,124434,527178,99,-38,67,-35,203,-169,60,-40,59,-27,57,-16,49,-6,169,14,52,-1,45,-9,37,-18,24,-27,14,-43,-4,-202,11,-91,31,-67,53,-44,54,-19,65,-7,70,3,143,18,92,6,92,-4,68,-12,87,-34,118,-80,58,-30,72,-21,184,-29,76,-19,92,-42,63,-48,29,-51,-9,-54,-36,-39,-92,-63,-45,-38,-32,-44,-13,-50,6,-32,22,-38,127,-103,14,-28,-2,-28,-31,-38,-99,-58,-31,-24,-19,-29,-5,-41,16,-50,39,-51,61,-50,133,-82,34,-34,25,-39,34,-87,13,-70,-5,-51,-25,-95,0,-42,17,-39,31,-34,45,-26,44,-15,49,-8,52,0,77,12,240,70,170,36,125,8,54,-5,62,-14,53,-21,43,-28,242,-212,35,-55,33,-111,34,-45,66,-36,98,-27],[15,23,128687,527113,219,30,391,75,113,3,103,-20,54,-20,47,-26,138,-101,71,-43,284,-131,140,-111,58,-29,61,-15,86,-5,216,23,71,2,63,-10,41,-17,55,-52,132,-202,141,-153],[9,-1,122509,526683,101,-26,244,-36,117,-27,91,-42,31,-24,31,-36,24,-51,13,-67,-10,-279,28,-250,-15,-108,-61,-159,-16,-64,0,-67,21,-61,28,-38,42,-39,120,-68,85,-35,106,-34,288,-64,96,-28,106,-56,72,-65,33,-55,20,-74,-1,-79,-18,-64,-28,-48,-46,-49,-186,-126,-57,-52,-30,-62,0,-34,14,-41,67,-89,104,-89,93,-52,232,-98,63,-38,44,-39,33,-45,19,-54,6,-71,-6,-192,15,-66,36,-66,52,-55,68,-46,80,-38,194,-79,109,-64,44,-39,32,-45,21,-52,7,-46,-3,-46,-15,-44,-23,-39,-32,-35,-84,-59,-206,-103,-47,-37,-37,-43,-27,-60,-48,-201,-120,-243,-79,-226,-58,-96,-68,-68,-82,-48,-99,-38,-128,-31,-144,-21,-124,-9,-109,1,-314,34,-106,5,-103,-8,-101,-24,-63,-27,-62,-39,-43,-39,-30,-47,-14,-53,4,-54,21,-51,34,-45,85,-68,242,-148,249,-221,94,-74,96,-61,110,-53,260,-104,249,-111,100,-38,153,-37,333,-37,110,-21,102,-25,119,-37,110,-42,316,-147,83,-26,80,-16,136,-14,144,0,122,12,252,41,128,5,137,-18,226,-58,80,-16,88,-9,88,3,92,19,93,41,76,52,178,155,120,91,107,56,117,37,85,14,78,5,176,-8,238,-40,255,-63],[36,6,144969,526485,-84,-46,-68,-21,-65,-7,-160,1,-73,-5,-78,-15,-53,-22,-33,-23,-29,-37,-63,-157,-50,-78,-71,-66,-36,-20,-42,-14,-46,-6,-59,6,-212,73,-430,72,-94,4,-85,-17,-39,-18,-42,-28,-79,-83,-50,-89,-61,-158,-35,-44,-62,-28,-132,-28,-59,-18,-191,-100,-42,-13,-44,-6,-63,11,-47,33,-28,47,-52,153,-45,71,-59,50,-151,83,-63,48,-48,58,-193,295,-57,52,-83,47,-66,25,-73,19,-66,7,-66,-3,-94,-24,-138,-68,-79,-28,-93,-19,-274,-40],[-1,36,144969,526485,194,-77,497,-176,126,-53,96,-50,126,-87,138,-133,80,-93,33,-75,4,-47,-11,-55,-122,-208,-20,-53,-8,-56,6,-56,19,-53,98,-158,26,-58,6,-63,-20,-69,-33,-55,-53,-66,-153,-146,-147,-107,-230,-132,-77,-62,-47,-58,-37,-65,-33,-89,-17,-74,0,-56,12,-55,72,-184,77,-226,55,-108,137,-222,91,-240,97,-201,7,-65,-18,-62,-41,-52,-63,-48,-313,-192,-86,-35,-89,-21,-87,-11,-93,-2,-420,23,-180,-4,-165,-19,-277,-60,-129,-16,-119,6,-99,25,-72,33,-149,95,-105,56,-128,53,-141,45,-103,24,-112,19,-366,49,-141,11,-163,-4,-162,-21,-186,-39,-275,-84,-128,-30,-381,-51,-267,-67,-109,-21,-120,-12,-128,-1,-130,18,-60,18,-52,23,-81,60,-147,150,-91,65,-88,45,-299,123,-205,104],[4,23,131171,526311,-79,-50,-77,-39,-243,-113,-213,-88,-105,-55,-94,-74,-103,-133,-119,-89,-27,-35,-10,-40,26,-166,-7,-87,-31,-79,-79,-125],[15,4,131171,526311,196,-11,66,-15,51,-23,28,-25,18,-31,15,-98,15,-41,38,-40,56,-31,91,-31,117,-27,115,-17,142,-11],[29,6,140464,526311,-156,101,-186,82,-56,31,-210,144,-127,107,-64,37,-81,27,-98,15,-110,5,-107,-9,-67,-13,-69,-23,-152,-82,-76,-29,-81,-16,-199,-20,-51,-12,-43,-18,-42,-29,-32,-34,-126,-206,-43,-39,-56,-31,-112,-30,-346,-50,-63,-16,-52,-23,-42,-38,-14,-39,11,-59,59,-91,14,-38,-10,-44,-36,-29,-70,-18,-83,-1,-67,10,-177,43,-68,6,-55,-1,-54,-8,-64,-16,-232,-87],[36,29,140464,526311,-42,-83,-60,-50,-85,-36,-253,-62,-52,-31,-17,-33,3,-29,17,-29,106,-107,37,-61,4,-58,-29,-108,15,-53,25,-26,34,-23,140,-55,45,-25,29,-38,-7,-52,-51,-63,-310,-301,-87,-55,-171,-71,-48,-25,-43,-37,-17,-36,2,-31,15,-30,102,-99,38,-53,68,-187,32,-57,52,-55,128,-97,56,-64,25,-49,11,-43,0,-34,-12,-30,-41,-36,-29,-11,-47,-7,-89,5,-98,24,-147,52,-89,44,-55,42,-85,90,-50,35,-91,32,-110,17,-73,3,-56,-3,-52,-10,-43,-17,-36,-21,-34,-34,-46,-91,-10,-105,27,-222,30,-101,22,-30,24,-18,42,-17,51,-9,250,0,219,-34,212,-8,71,-8,62,-15,40,-19,38,-31,24,-39,13,-73,-16,-107,-29,-80,-46,-60,-67,-46,-100,-49,-99,-38,-165,-53,-96,-40],[25,34,132541,526254,34,-28,42,-102,41,-39,81,-37,177,-45,66,-25,60,-39,96,-83,54,-31,83,-20,92,2,95,25,64,37],[34,15,132541,526254,-32,11,-54,6,-117,-7,-99,-26,-73,-43,-51,-55,-26,-64,2,-78,28,-88],[6,5,134069,526074,57,-42,113,-104,60,-40,51,-23,48,-13,52,-7,55,0,90,16,86,34,81,48,217,151,69,33,72,21,98,13,89,0,83,-13,186,-47,68,-6,54,1,99,22,190,79,92,31,93,17,98,0,52,-9,44,-15,67,-46,75,-96,103,-187,42,-39,94,-57,24,-26],[5,25,134069,526074,-72,31,-73,16,-76,1,-56,-15,-37,-20,-47,-36,-182,-182],[34,4,132119,525910,82,-113,40,-41,42,-29,92,-41,198,-54,89,-33,77,-49,30,-48],[5,34,133526,525869,136,-70,75,-47,53,-47,40,-54],[29,5,136771,525770,0,-22,-17,-22,-33,-19,-43,-16,-80,-12,-218,-15,-65,-14,-57,-19,-56,-31,-42,-38,-21,-35,-1,-34],[24,34,133830,525651,-167,-26,-276,3,-111,-11,-62,-15,-55,-21,-46,-26,-48,-36],[5,24,133830,525651,57,-20,124,-68],[10,24,134011,525563,-12,-25,-5,-40,18,-66],[5,10,134011,525563,150,-29,55,-20,34,-22,19,-26,3,-28,-14,-28,-31,-33],[24,20,133065,525519,76,-52,43,-50,68,-187,82,-135],[20,34,133052,525516,-133,-11,-150,-2],[20,4,132769,525502,0,-47,-26,-77,-27,-38,-44,-28],[29,28,136138,525493,15,-26,27,-23,217,-137,28,-33,9,-28,-15,-52,-114,-146,-98,-199,-16,-53,12,-28],[28,5,136138,525493,-102,3,-80,13,-70,24,-128,55,-99,27,-98,13,-98,-4,-60,-15,-54,-32,-32,-36,-75,-128,-43,-40,-60,-39],[1,24,134012,525432,-183,-63,-61,-38,-34,-56,-43,-148],[10,1,134012,525432,214,-54],[5,1,134227,525377,1,-64,17,-33],[28,39,135139,525334,-31,-101,-88,-142,-23,-51,-19,-158,-18,-59],[39,5,135139,525334,-104,1,-83,-9,-63,-15,-174,-56,-122,-19,-129,4,-219,40],[20,2,132672,525312,69,-70,51,-41,232,-125],[2,4,132672,525312,-80,-17,-212,-12,-226,-26],[39,1,134245,525280,-26,-53,1,-46,26,-44,51,-43,72,-44,79,-38,98,-39,217,-74,125,-66],[31,4,132154,525257,-86,7,-145,27,-73,20,-59,29,-26,25,-14,29,-7,110,-17,50,-40,50,-59,40,-79,27,-79,9,-79,-5,-70,-20,-56,-31,-122,-89,-155,-79,-51,-44,-15,-31,-3,-43,46,-184,9,-125,-7,-137,-24,-94,-33,-56,-53,-44,-59,-29,-137,-47,-45,-26],[2,31,132154,525257,-20,-81,-34,-60,-48,-50,-118,-95,-44,-61,-13,-46,-2,-49,7,-49,22,-62],[0,23,130010,525138,-218,-52,-67,-25,-47,-26,-44,-49,-54,-130,-42,-62,-113,-105,-90,-54,-57,-20,-68,-13,-507,-61,-88,-23,-58,-30,-48,-47,-21,-49,-3,-55,17,-145,-7,-48,-22,-62],[4,0,130010,525138,99,-83,115,-139,55,-55,337,-265],[1,38,133691,525127,36,-261],[38,24,133691,525127,-189,-5,-168,-27],[38,20,133334,525095,0,-11],[38,27,133334,525084,27,-92,7,-104,-6,-104,-28,-103],[27,20,133331,525085,-164,-18,-143,9],[27,2,133024,525076,-40,-59,-9,-50,42,-139,12,-103],[13,38,133727,524866,-215,-250],[1,13,133727,524866,321,-33],[1,8,134048,524833,64,38,53,21,62,14,69,5,56,-4,67,-12,188,-58,73,-16,91,-4,117,16],[8,13,134048,524833,126,-261],[39,8,134888,524833,35,0,37,-10],[28,8,134960,524823,36,-44],[32,8,134996,524779,-48,-91,-56,-53,-72,-32,-164,-42],[28,32,134997,524780,150,-39,138,-11,247,12,306,37,365,-11],[29,32,136203,524768,20,-10,41,-6,165,7,85,-5,76,-16,63,-27,38,-30,29,-45,10,-43,8,-146,16,-45,28,-37,40,-30,51,-24,192,-57,77,-29,59,-30,46,-36,25,-35,6,-31,-8,-30,-21,-27,-31,-24,-48,-25,-182,-63],[27,17,133029,524725,51,-24,65,-14,188,-6],[17,2,133029,524725,-222,-10,-203,-24,-94,-6,-359,16,-247,3],[17,31,131904,524704,-42,-40,-21,-42,-9,-39],[38,17,133334,524681,90,-43,88,-22],[31,0,130616,524596,-30,-43,-5,-52,15,-62,35,-65,46,-49,56,-42,56,-31,133,-61],[13,17,133512,524616,92,-173,33,-132],[17,16,131832,524583,148,-73,59,-17,52,-7,110,5,164,38,80,10,94,-7,148,-37,81,-11,84,3,171,28,78,-3,55,-17,42,-28,100,-134],[16,31,131832,524583,-121,-35,-217,-87,-258,-85,-70,-36,-244,-149],[3,13,134174,524572,-68,-162,-1,-51,19,-38,31,-23,42,-18,260,-51,93,-32,71,-35,59,-43,38,-46,27,-53,26,-79],[8,3,134174,524572,282,14,88,-7,112,-18],[32,3,134656,524561,49,-57,54,-44,82,-48,235,-119,50,-35,40,-42,27,-49,11,-57,-26,-213],[35,16,133294,524330,-135,-132,-93,-106],[17,35,133298,524333,75,-9,264,-13],[13,35,133634,524310,79,-49,43,-39,28,-47,10,-55,-11,-56,-27,-42,-43,-33,-76,-38],[16,0,130922,524191,212,-132,82,-37,72,-22,112,-18,109,-4,89,8,73,20],[35,21,133066,524092,308,-29,83,-15,59,-19,61,-27,40,-26,20,-25],[21,16,133066,524092,-121,5,-211,-17,-103,2,-88,19,-113,51,-57,19,-68,11,-89,1,-142,-19,-162,-43,-99,-38,-142,-77],[0,9,128473,524082,19,-154,20,-41,69,-99,23,-62,5,-78,-20,-84,-29,-48,-38,-42,-182,-140,-69,-67,-48,-69,-66,-135,-40,-52,-54,-43,-136,-81,-44,-37,-27,-51,11,-53,37,-38,122,-78,134,-104,57,-31,116,-49,54,-33,28,-27,27,-38,52,-143,42,-62,57,-42,193,-90,126,-98,39,-42,30,-47,53,-153,34,-68,52,-66,63,-49,54,-20,49,-8,65,1,48,11,63,37,68,78,30,26,40,19,51,13,125,7,287,-8],[21,0,131671,524006,91,-38,56,-35,142,-140,65,-49,77,-41,166,-74,82,-49],[40,13,134771,523941,-63,-15,-65,-33,-74,-53,-132,-115,-44,-28,-43,-17,-66,-15,-76,-8,-302,-19,-97,1],[3,40,134771,523941,56,-3,185,-37,166,-4],[13,21,133637,523951,3,-43,-39,-113,12,-58,29,-34,42,-28,63,-25,62,-11],[42,32,136988,523924,-197,-54,-121,-18,-56,2,-64,11,-158,64,-80,15,-70,-6,-143,-46,-59,-11,-221,7,-202,-13],[29,42,136988,523924,142,-38,70,-24,57,-32,41,-42,64,-158,73,-97,20,-39,2,-58,-34,-131,10,-41,22,-27,35,-21,59,-16,220,-14,94,-18,73,-33,69,-58],[32,40,135178,523897,439,-22],[42,40,135617,523875,-29,-72,-35,-46,-39,-31,-117,-73,-57,-53,-86,-144,-37,-43,-62,-39,-158,-57,-60,-29,-54,-43,-48,-69],[40,21,133809,523639,-42,-68,-68,-51,-173,-74,-154,-83,-59,-17,-54,-6,-73,1,-228,16,-259,-17,-93,7,-41,16,-30,25,-62,103,-32,36,-91,53],[40,0,132350,523580,-49,-46,-42,-29,-62,-27,-63,-17,-102,-13,-111,-5,-277,18,-87,-1,-50,-10,-33,-12,-55,-42,-32,-46,-21,-52,-7,-46,5,-58,70,-207,101,-164,8,-40,-7,-31,-25,-36,-37,-31,-233,-120,-79,-61,-32,-46,-64,-147,-155,-201,-61,-137],[19,40,134835,523176,-306,-108,-98,-16,-196,-12,-88,-12,-86,-24,-140,-56,-72,-18,-53,-4,-67,4,-158,38,-61,7,-70,-10,-65,-33,-30,-35,-16,-51,23,-153,-10,-60,-35,-53,-107,-98,-29,-57,-1,-73,52,-128,7,-52,-16,-50,-53,-75,-19,-39,-16,-139,-24,-104],[42,19,134835,523176,39,-41,26,-39,13,-44,14,-139,22,-39,79,-90,11,-29,-2,-29,-22,-34,-52,-32,-71,-22,-159,-34,-64,-26,-29,-24,-13,-21,-5,-32,8,-33,24,-37,40,-30,52,-21,49,-9,94,0,181,26,89,7,106,-4,110,-20,80,-27,67,-35,57,-43,61,-61,55,-64,29,-46,12,-40,-4,-37,-39,-45,-126,-64,-48,-36,-34,-56,-18,-86,4,-81,19,-65,31,-59,70,-103],[-1,42,138005,523077,-56,1,-53,-6,-49,-12,-41,-18,-34,-23,-25,-28,-27,-69,2,-69,21,-73,187,-389,27,-71,15,-67,0,-90,-22,-73,-41,-62,-67,-58,-65,-37,-67,-24,-92,-20,-88,-7,-541,20,-314,37,-93,7,-126,-4,-113,-18,-127,-42,-99,-60,-65,-59,-143,-164,-84,-69,-98,-50,-136,-48],[29,-1,138005,523077,102,-20,224,-92,126,-32,87,-11,79,-3,325,14,146,-5,73,-10,78,-17,145,-54],[33,0,130850,521973,-321,-154,-167,-73,-154,-59,-145,-43],[40,33,130850,521973,160,-33,314,-38,117,-27,417,-138,231,-56,60,-29,125,-88,54,-20,52,-9,68,0,77,14,62,27,108,76,59,30,84,25,263,58],[19,33,133101,521765,51,-46,35,-44,21,-51,7,-46,-7,-56,-21,-62,-115,-182,-25,-68,-1,-54,20,-116,17,-56,19,-32,49,-36,75,-20,79,-8,311,-11,193,-30],[33,9,130063,521644,-47,-47,-58,-42,-196,-99,-42,-27,-32,-38,-3,-34,33,-47,84,-57,145,-75,181,-75,65,-37,33,-32,15,-28,1,-27,-10,-18,-21,-15,-42,-13,-178,-18,-75,-16,-72,-31,-57,-42,-82,-92,-82,-125,-30,-80,-13,-141,-18,-29,-22,-15,-68,-15,-282,4,-79,-5,-71,-11,-87,-24,-135,-51,-82,-39,-74,-46],[-1,19,135591,521432,-228,-79,-91,-43,-189,-103,-74,-32,-83,-26,-92,-20,-88,-12,-387,-26,-97,-17,-86,-24,-110,-42,-109,-54,-89,-55,-59,-52],[-1,33,133809,520847,-55,-87,-68,-243,-108,-263,-47,-81,-38,-43,-53,-45,-207,-125,-92,-76,-57,-75,-94,-173,-48,-70,-66,-69,-152,-126,-84,-81,-210,-279,-50,-56,-97,-73,-60,-29,-57,-20,-105,-24,-423,-69,-160,-10,-212,14,-188,28,-62,16,-54,22,-54,33,-44,39,-151,183,-61,94,-81,193,-42,51,-64,49,-113,51,-159,45,-189,38,-334,47,-91,21,-71,23,-62,28,-63,38,-219,173,-120,80,-201,97,-181,64],[22,-1,133774,546824,-764,-86,-155,-24,-113,-27,-103,-34,-105,-43,-105,-52,-116,-78,-40,-39,-30,-45,-27,-86,-2,-130,-11,-62,-28,-65,-48,-65,-61,-58,-71,-52,-229,-127,-85,-54,-60,-48,-49,-54,-38,-70,-9,-78,17,-69,89,-227,13,-72,-7,-63,-20,-49,-34,-53,-182,-185,-67,-86,-35,-80,0,-76,21,-47,35,-42,52,-43,71,-41,132,-48,269,-62,54,-21,45,-25,42,-38,23,-38,13,-53,-2,-55,-18,-51,-30,-45,-51,-43,-55,-30,-55,-20,-75,-19,-325,-50,-81,-26,-55,-30,-62,-58,-50,-85,-22,-75,6,-75,30,-62,112,-154,80,-151,33,-33,46,-25,74,-20,226,-35,113,-28,120,-44,244,-119,117,-46,133,-37,229,-44,102,-24,92,-30,193,-75,94,-29,154,-35,232,-42,128,-19,105,-8,104,5,89,20,75,40,40,47,11,40,-3,43,-78,169,-13,86,12,51,26,57,40,60,50,54,62,48,80,47,320,147,124,42,120,18,87,0,212,-14,116,8,51,11,56,20,158,84,87,33,107,17,57,0,55,-7,72,-19,65,-35,51,-43,116,-120,96,-80,217,-165,61,-38,68,-33,86,-33,83,-25,64,-13,67,-6,66,5,47,12,47,23,34,32,28,47,71,177,104,159,27,56,10,44,-2,45,-13,42,-30,45,-307,290,-85,65,-90,52,-95,38,-97,27,-303,42,-106,21,-101,35,-91,51,-112,91,-89,104,-78,132,-33,111,2,78,22,65,48,66,78,68,111,71,148,80,435,194,61,37,45,36,53,62,30,65,10,72,-15,81,-26,57,-37,51,-55,52,-58,38,-79,37,-79,27,-88,21,-114,17,-172,9,-209,-10,-263,-23,-487,-59,-237,-18,-165,-7,-148,4,-119,14,-116,26,-99,36,-78,37,-76,49,-76,60,-65,66,-49,65,-33,63,-20,61,-5,64,15,71,43,68,83,66,190,97,58,38,42,55,6,30,-7,30,-20,27,-31,22,-42,17,-50,13,-137,12,-182,-3],[41,-1,137785,541692,-84,-23,-50,-32,-24,-41,12,-52,37,-38,154,-108,305,-241,85,-96,46,-98,8,-64,-10,-73,-34,-95,-111,-237,-10,-57,13,-36,18,-19,35,-19,187,-58,79,-38,46,-36,157,-149,184,-112,55,-42,58,-70,61,-143,38,-62,52,-54,124,-95,70,-64,50,-65,34,-73,7,-61,-16,-69,-39,-71,-63,-78,-68,-66,-74,-50,-87,-44,-200,-82,-87,-54,-39,-39,-21,-44,4,-37,23,-34,45,-36,81,-46,63,-27,72,-19,55,-7,75,-2,267,17,243,25,179,31,145,41,233,95,103,34,133,27,155,14,208,3,483,-10,358,10,204,17,80,16,68,23,55,31,41,39,26,46,12,52,-2,266,-24,67,-48,65,-81,68,-605,412,-267,158,-277,153,-294,173,-198,126,-163,92,-133,59,-189,67,-462,117,-199,62,-170,67,-215,105,-185,122,-150,121,-116,121,-153,204,-70,63,-67,34,-72,20,-84,8,-85,-5]]],"be-pol":[["p3","p6","p8","p9","p11","p13","p17","p21","p22","p23","p26","p27"],[[-1,6,133658,526259,26,9,22,11,23,16,37,32,20,14,22,12,46,21,16,9,19,18,24,34,11,12,14,11,19,7,13,2,10,0,14,-1,16,-4,54,-18,53,-14,23,-8,18,-8,39,-20,18,-8,22,-5,24,-1,13,2,12,3,20,10,14,10,27,30,21,17,37,24,26,11,22,6,26,2,19,0,56,-3,33,1,28,4,26,9,24,12,14,11,7,12,-2,11,-8,8,-14,8,-69,23,-18,8,-16,10,-9,8,-6,9,-1,11,3,10,6,8,10,7,14,8,13,5,70,18,64,26,19,3,20,-2,17,-5,53,-25,14,-8,9,-8,6,-7,3,-11,-1,-40,6,-20,5,-10,9,-11,25,-20,21,-12,28,-13,123,-47,33,-10,57,-9,22,-6,10,-4,8,-6,9,-14,2,-18,-5,-26,-13,-32,-19,-33,-12,-14,-13,-11,-18,-11,-49,-24,-12,-9,-10,-10,-10,-13,-17,-33,-25,-40,-23,-51,-5,-16,-1,-14,1,-12,5,-13,15,-26,45,-62],[7,-1,133658,526259,-46,-13,-21,-3,-22,-3,-38,0,-77,3,-64,-3,-23,1,-44,5,-120,25,-35,8,-23,8,-22,11,-17,14,-12,15,-9,18,-5,22,3,43,-3,25,-10,21,-27,38,-7,20,1,19,10,33,-1,7,-4,5,-7,6,-11,4,-17,3,-19,2,-84,6,-23,-1,-17,-3,-14,-5,-12,-7,-8,-9,-6,-12,-4,-25,3,-41,-1,-14,-6,-26,-9,-16,-16,-13,-21,-8,-21,-4,-74,-9,-18,-6,-12,-6,-10,-10,-7,-14,-2,-12,0,-26,-5,-18,-9,-14,-14,-10,-13,-6,-16,-4,-22,-3,-28,-1,-24,0,-91,4,-111,0,-34,-2,-18,-2,-18,-5,-13,-6,-12,-9,-55,-67,-40,-41,-57,-54,-10,-14,-5,-13,0,-12,2,-12,5,-10,9,-11,30,-28,60,-42,10,-10,7,-9,5,-12,-2,-10,-6,-9,-13,-9],[6,7,133658,526259,17,-18,35,-42,19,-26,14,-24,8,-20,5,-21,0,-17,-5,-16,-7,-15,-12,-19,-31,-39,-20,-20,-43,-36,-20,-15,-17,-9,-21,-6,-40,-8,-14,-5,-9,-7,-2,-4,1,-5,6,-9,11,-9,44,-25,194,-102,76,-32,16,-12,11,-18],[2,6,135055,525966,-36,-11,-82,-33,-34,-14,-22,-12,-15,-10,-13,-11,-40,-41,-12,-17,-4,-11,-2,-15,0,-27,2,-15,3,-8,6,-8,29,-26,8,-11,3,-13,0,-29,4,-14,6,-9,10,-11,40,-24,20,-18,12,-17,1,-16,-6,-12,-6,-4,-7,-4,-13,-3,-37,-4,-21,-4,-16,-6,-34,-16,-17,-5,-19,-5,-42,-5,-16,-3,-13,-6,-7,-6,-4,-13,1,-30,-1,-15,-16,-50,-14,-16,-30,-22,-24,-21,-8,-10,-2,-9,3,-9,11,-9,16,-7,53,-19,14,-8,12,-11],[-1,2,135055,525966,14,-13,13,-9,15,-7,16,-4,36,-5,90,-2,49,-6,55,-10,62,-14,34,-9,36,-11,56,-23,32,-15,21,-12,31,-20,48,-41,21,-14],[8,-1,132138,525893,-11,-4,-13,-3,-32,-2,-42,1,-40,5,-58,14,-126,37,-86,21,-68,22,-20,3,-19,1,-24,-3,-23,-8,-28,-13,-45,-29,-27,-14,-43,-14,-70,-18,-24,-7,-23,-10,-13,-11,-3,-9,-1,-6,3,-13,10,-10,18,-9,16,-4,18,-1,20,0,43,3,24,0,20,-4,17,-9,14,-13,10,-21,3,-23,-1,-26,-9,-24,-30,-52,-6,-19,-9,-45,-5,-11,-7,-9,-18,-12,-21,-6,-23,-1,-48,0,-24,-3,-11,-5,-9,-5,-8,-8,-7,-10,-19,-40,-26,-76,-30,-61,-10,-27,-7,-33,-4,-36,0,-14,3,-11,7,-12,10,-7,13,-6,21,-4,19,-1,21,1,77,7,32,2,32,-2,30,-6,51,-18,88,-36,13,-9,9,-8,5,-10,1,-8,-2,-8,-5,-8,-19,-18,-101,-72,-174,-131,-46,-32,-27,-13,-40,-17,-17,-9,-19,-15,-14,-19,-28,-51,-17,-47,-9,-56,-5,-41,0,-21,4,-19,9,-16,17,-20,42,-40,15,-15,9,-16,2,-15],[7,8,132138,525893,11,-16,12,-43,24,-51,14,-16,30,-25,14,-16,14,-24,28,-62,11,-13,17,-14,51,-28,89,-46,33,-16,28,-10,25,-7,24,-4,99,-8,46,-7],[3,2,135684,525751,-28,-18,-27,-12,-42,-12,-106,-25,-29,-10,-27,-11,-19,-10,-20,-12,-44,-33,-56,-39,-8,-9,-5,-8,-2,-8,0,-10,33,-101,3,-17,-3,-13,-8,-11,-13,-9,-20,-7,-41,-13,-18,-8,-13,-11,-6,-13,0,-14,7,-75,-1,-61,4,-16,6,-7,6,-5,16,-6,17,-3,56,-4,29,-4,20,-7,9,-5,5,-5,4,-9,2,-9,-2,-33,1,-18,8,-24,9,-14,10,-13,33,-26,13,-14,38,-58,11,-21,5,-24,-4,-33,0,-14,27,-64],[-1,3,135684,525751,21,-9,52,-15,24,-9,21,-12,16,-15,9,-11,7,-17,30,-80,16,-55,11,-15,16,-12,24,-10,39,-9,198,-34,114,-15,33,-8,10,-4,7,-6,4,-8,0,-5,-7,-11,-33,-23,-12,-15,-3,-8,1,-8,5,-8,9,-7,19,-8,24,-4,148,-11,30,-4,15,-4,11,-4,8,-6,5,-7,2,-9,-2,-10,-7,-9,-11,-10,-19,-12,-126,-71,-26,-16,-26,-20,-21,-25,-12,-20,-21,-41,-13,-31,-3,-21,5,-41,-2,-9,-4,-11,-8,-11,-9,-11,-71,-63,-12,-14,-7,-15,-5,-19,2,-22,7,-18,12,-12],[6,4,133874,525680,60,-40,15,-15,11,-15,10,-27,10,-56,7,-26,15,-32,17,-32,14,-22,21,-28,9,-16,6,-21,1,-30,5,-12,11,-10,21,-9,70,-20,32,-7],[4,7,133874,525680,-37,-7,-27,-8,-20,-12,-24,-26,-14,-11,-11,-5,-14,-4,-34,-6,-19,-1,-22,2,-57,14,-25,4,-89,6,-64,10,-22,2,-20,0,-19,-2,-77,-15,-57,-14,-77,-16,-27,-8,-18,-8,-17,-11,-18,-16,-26,-31,-13,-22],[0,7,133026,525495,-30,-3,-29,-2,-71,0,-63,2,-53,1,-34,-2,-38,-4],[4,0,133026,525495,42,-7,79,-6,26,-6,18,-7,27,-17,20,-15,16,-15,7,-11,2,-10,-3,-8,-8,-8,-10,-5,-12,-3,-69,-15,-13,-6,-9,-8,-3,-12,7,-24,0,-28,4,-16,9,-16,8,-7,7,-3,16,-3,40,2,17,-2,18,-5,15,-10,10,-10,18,-27,25,-23,7,-11,1,-12,-9,-23,-1,-9,1,-9,5,-10,7,-9,11,-9,49,-28],[0,8,132708,525487,15,-48,5,-32,5,-14,6,-9,8,-9,35,-25,11,-9,4,-8,1,-6,-1,-6,-5,-7,-8,-6,-10,-5,-28,-7,-29,-4,-63,-6,-72,-10,-23,-2,-58,-3,-48,-9,-19,-2,-101,2,-60,-2,-33,-4,-12,-4,-9,-5,-14,-13,-10,-19,-4,-19,-3,-39,-7,-18,-21,-22,-39,-28,-15,-13,-9,-11,-15,-23,-10,-11,-15,-9,-22,-8,-26,-7,-54,-10,-25,-7,-18,-10,-13,-14,-25,-53,-4,-19,2,-16,13,-28,4,-13,-1,-17,-11,-31,-3,-19,5,-29,12,-26],[6,1,134209,525262,25,12,35,9,115,14,18,1,14,-1,19,-4,33,-12,40,-12,16,-6,15,-10,27,-30,11,-7,13,-5,24,-5,28,-1,27,3,27,5],[1,4,134209,525262,16,-15,31,-22,5,-8,4,-8,-2,-18,-17,-39,-3,-13,0,-10,3,-8,18,-25,4,-10,-2,-11,-5,-6,-8,-5,-17,-6,-24,-4,-35,-3,-28,0,-15,2,-16,3,-52,18,-21,6,-21,3,-21,1,-37,-1,-158,-12,-27,-5,-11,-4,-12,-7,-24,-18,-37,-35,-19,-12],[2,1,134696,525213,28,-14,19,-15,10,-18,5,-24,-1,-23,-7,-21,-8,-13,-29,-35,-8,-14,-2,-16,4,-13,6,-7,8,-6,41,-24,43,-28,65,-40,10,-10,9,-14],[10,0,133401,525044,-15,-32,-10,-59,-6,-53,-1,-76,-6,-21,-10,-12,-7,-4,-11,-5,-28,-5,-62,-5,-15,-5,-11,-6,-8,-9,-6,-13,-10,-62],[4,10,133401,525044,33,-2,28,-4,164,-39,52,-9],[1,10,133678,524990,6,-32,5,-10,9,-11,26,-17,9,-8,5,-11,7,-31,5,-7,12,-7,18,-5,23,-2,24,1,49,5,24,0,18,-2,41,-7,19,-2,75,4],[1,11,134402,524905,20,18,15,10,52,26,16,6,17,3,15,2,19,0,25,-4,24,-7,56,-26,72,-25,45,-21,22,-8,20,-4,19,-1,20,1,30,3],[5,1,134402,524905,-45,9,-69,17,-17,2,-14,0,-10,-4,-5,-5,-3,-8,-3,-22,-5,-7,-8,-6,-12,-3,-15,-1,-60,4,-27,-2,-12,-3,-13,-6,-31,-22],[11,5,134402,524905,17,-8,16,-6,51,-13,46,-16,55,-15,16,-7,16,-9,45,-32,22,-20,9,-13,12,-31,8,-14,12,-15,30,-30,11,-15,6,-17,-3,-16,-11,-15,-16,-11,-17,-7,-20,-3,-20,-2,-43,0,-17,-2,-15,-4,-10,-7,-3,-5,-1,-6,5,-14,18,-25,18,-19,21,-14,30,-17,127,-61,90,-46,64,-29,70,-34,23,-11,22,-8,75,-20,13,-5,9,-8,6,-10,10,-27,23,-49,8,-28,1,-22,-4,-19,-9,-19,-12,-15,-30,-32,-7,-10,-5,-14],[2,11,134889,524878,17,-8,27,-19,13,-8,16,-7,34,-12,13,-6,13,-11,28,-31,10,-8,10,-5,11,-4,17,-4,73,-4,37,-7,25,-10,40,-24,18,-8,17,-1,19,3,16,6,35,20,20,7,23,2,60,2,33,4],[5,10,134053,524848,8,-33,8,-14,13,-11,38,-21,8,-6,7,-9,8,-17,12,-39,7,-15,11,-14,26,-23,9,-13,6,-21,3,-25,-2,-12,-4,-8,-43,-47,-11,-18,-12,-23,-21,-47,-31,-79,-50,-103,-12,-36,-21,-33,-2,-15,3,-8,5,-7,8,-6,11,-5,19,-5,54,-5,27,-6,20,-7,31,-12,31,-15],[3,11,135514,524745,31,-6,32,-2,42,1,34,4,28,7,25,10,16,9,33,21,18,8,26,6,36,1,31,-2,25,-7,24,-10,60,-29,34,-15,25,-8,47,-12,25,-4,23,1,20,4,30,11],[-1,11,136179,524733,12,-5,13,-3,14,0,17,3,20,6,44,20,38,15,35,11,26,6,24,2,29,0,23,-3,28,-5,135,-31,43,-12,49,-19,97,-45,23,-8,22,-5,35,-6,33,-1,27,2,44,8,23,1,24,-2,26,-7,45,-18,35,-20,29,-20,61,-53,17,-12,16,-8,25,-10,32,-7,45,-8,81,-11,33,-7,19,-8,14,-7,14,-11,12,-14,9,-14,5,-13,0,-11,-5,-10,-6,-4,-12,-4,-45,-5,-20,-4,-19,-8,-19,-13,-17,-17,-13,-19,-8,-14,-11,-32,-9,-16,-15,-15,-36,-33,-14,-19,-5,-17,3,-19,8,-14,27,-38,7,-20,1,-15,-3,-11,-6,-10,-9,-11,-12,-9,-15,-10,-18,-8,-17,-6,-40,-9,-85,-10,-19,-5,-23,-8,-36,-16,-103,-54,-24,-16,-15,-12,-7,-14,1,-15,9,-13,22,-22,10,-12,7,-15,3,-14,-3,-14,-8,-14,-14,-16,-19,-16,-21,-12,-20,-6,-22,-3,-69,-2,-27,-2,-17,-4,-18,-5,-16,-7,-15,-7,-20,-15,-18,-19,-37,-48,-69,-81,-59,-76,-14,-11,-15,-6,-17,-3,-21,2,-15,4,-13,5,-14,8,-14,11,-18,22,-6,13,-3,11,-1,18,4,30,8,41,8,25,6,13,10,13,38,40,5,10,2,9,0,9,-4,11,-19,31,-17,20,-20,12,-19,8,-68,21,-20,4,-19,2,-23,-1,-21,-3,-21,-6,-45,-14,-23,-5,-14,-1,-16,0,-23,4,-16,7,-13,11,-41,46,-42,37,-32,32,-18,11,-21,6,-23,2,-27,-2,-163,-26,-62,-6,-47,-1,-98,4,-40,2,-26,4,-24,7,-15,9,-9,11,-19,32,-10,10,-16,10,-25,9,-63,19,-30,6,-29,3],[9,8,131891,524715,-13,-19,-18,-47,-13,-22,-13,-13,-27,-22,-16,-12,-14,-8,-26,-9,-64,-13,-41,-16,-22,-10,-27,-17,-45,-32,-22,-14,-22,-11,-22,-8,-37,-8,-83,-9,-43,-7,-52,-9,-51,-13,-30,-4],[0,9,131891,524715,35,-3,55,-10,22,-2,53,1,71,-2,153,4,29,0,33,-4,146,-26,29,-4,27,-1,31,0,100,8,170,21,38,3,35,-2,99,-15,69,-7,60,-3,23,1,26,3],[10,9,133195,524677,37,-13,29,-7,26,0,41,4,19,1,19,-1,15,-4,18,-8,34,-21,62,-46,45,-21,14,-8,18,-17,16,-25,102,-178,6,-13,2,-16,-4,-15,-43,-50,-14,-14,-15,-10,-23,-10,-115,-42,-31,-14,-12,-9,-8,-9,-31,-47],[9,-1,131190,524392,-5,-12,-10,-13,-39,-36,-35,-36,-21,-17,-16,-10,-18,-7,-62,-17,-26,-9,-22,-11,-21,-14,-11,-10,-6,-13,-3,-14,2,-17,4,-11,8,-12,9,-8,10,-8,13,-5,16,-5,72,-13,28,-10,21,-11,48,-34,58,-35,79,-39,34,-21,17,-5,13,-1,13,2,53,13,30,4,32,-1,97,-8,33,0,20,4,12,6,5,8,-1,8,-12,26,0,9,4,10,7,9,12,9,33,15,229,78,42,13,43,9,97,14,128,31,29,5,31,3,84,2,27,-1,32,-4,16,-4,10,-5,17,-12,10,-15,9,-19,14,-49,6,-12,7,-10,11,-9,15,-7,19,-6,25,-3,35,-3,67,-3,33,2,28,4,28,8,25,9,104,51,20,7,22,2,15,0,14,-2,12,-4,12,-6,27,-19,54,-49,17,-14,22,-11,12,-4,13,-2,25,1,29,6,131,48,30,10,17,3,17,1,14,0,13,-2],[-1,10,134217,524090,-9,-17,-1,-9,1,-12,10,-29,44,-120,5,-25,-2,-19,-8,-20,-14,-24,-12,-15,-15,-13,-16,-9,-17,-6,-21,-3,-29,-2,-38,1,-133,9,-29,4,-24,7,-11,7,-11,10,-8,11,-16,34,-10,10,-10,8,-12,6,-12,4,-58,10,-16,5,-10,4,-15,10,-30,31,-21,15,-118,53,-57,30,-61,37,-16,7,-15,4],[5,-1,134217,524090,15,12,27,11,105,26,145,39,45,11,23,5,27,3,23,-1,18,-3,17,-6,14,-7,12,-12,19,-29,66,-126,9,-11,10,-10,11,-7,10,-5,13,-3,15,-2,20,0,25,1,52,6,165,25,34,3,27,0]]],"be-pf":[["k2","k3","k4","k6","k9","k11","k14","k17","k18","k21","k25","k28","k29","k32","k33","k35","k36","k39","k40"],[[-1,3,133501,525866,14,22,13,13,17,11,45,22,21,12,111,90,17,19,11,21,6,18,4,35,6,13,8,9,11,6,15,5,17,3,19,2,20,1,38,-4,28,-7,22,-11,21,-17,46,-62,12,-12,11,-9,17,-9,16,-6,61,-17,18,-6,14,-7,13,-9,15,-16,27,-43,22,-27,43,-39,16,-12,13,-8,17,-7,15,-4,63,-8,24,-4,24,-7,50,-19,16,-3,16,-1,19,3,16,7,12,8,42,35,32,21,26,14,66,28,23,13,21,17,28,35,14,13,22,14,58,24,23,14,13,11,11,12,24,39,11,13,20,15,13,5,15,5,31,6,71,8,35,6,29,6,51,16,23,5,26,2,22,-1,16,-4,17,-6,76,-41,64,-26,90,-32,77,-29,22,-5,23,0,18,4,14,7,43,37,29,17,181,88,51,24,30,11,32,11,28,7,71,11,35,3,49,2,23,0,26,-3,23,-5,18,-8,15,-10,15,-15,21,-28,35,-63,23,-37,60,-75,15,-23,9,-22,0,-29,-3,-16,-15,-34,-4,-16,3,-15,9,-13,16,-12,22,-11,20,-7,60,-15,61,-25,51,-16,17,-6,11,-6,6,-7,4,-11,0,-9,-5,-10,-9,-8,-13,-8,-23,-11,-39,-17,-28,-10,-47,-15,-26,-6,-25,-1,-20,3,-15,7,-33,21,-21,8,-26,4,-37,0,-50,-4,-51,-10,-74,-20,-64,-19,-25,-9,-30,-14,-21,-15,-18,-23,-16,-29,-11,-29,-2,-22,6,-21,5,-8,8,-8],[15,-1,133501,525866,-18,-24,-26,-22,-28,-16,-17,-6,-19,-5,-21,-3,-31,-3,-88,-1,-50,2,-18,2,-17,4,-21,9,-8,6,-6,7,-4,8,-1,8,5,36,-4,14,-12,14,-38,26,-15,15,-8,14,-10,40,-8,20,-14,18,-17,12,-13,5,-12,3,-14,0,-13,-1,-15,-4,-14,-5,-43,-22,-17,-7,-12,-3,-14,-2,-24,2,-27,7,-70,29,-128,46,-26,12,-17,11,-9,11,-2,10,3,10,8,11,10,8,17,11,71,39,10,7,8,9,5,9,-1,9,-6,9,-10,7,-23,8,-27,5,-39,4,-43,1,-183,0,-38,-1,-28,-2,-22,-3,-19,-5,-13,-5,-18,-11,-15,-13,-52,-69,-44,-49,-46,-45,-8,-12,-2,-11,1,-8,4,-11,16,-20,30,-25,64,-45,11,-10,7,-10,4,-10,2,-15,-3,-46,2,-26,8,-30,16,-29,20,-25,36,-35,20,-15,24,-10,26,-6,56,-7,24,-4,28,-8,61,-19,33,-8,39,-3,63,4,20,0,22,-3,17,-6,11,-7,10,-10,8,-11,9,-17,8,-22,4,-16,1,-15,-3,-14],[3,15,133501,525866,37,-9,64,-19,30,-11,30,-15,150,-77,27,-16,12,-9,9,-9,14,-26],[3,10,133874,525675,34,-18,26,-20,12,-13,31,-42],[10,15,133874,525675,-29,-18,-35,-35,-21,-15,-15,-7,-14,-5,-16,-4,-19,-2,-28,0,-23,2,-88,20,-92,12,-90,15,-19,2,-18,0,-18,-2,-21,-4,-70,-17,-117,-24,-18,-5,-17,-6,-25,-14,-22,-20,-21,-25,-17,-28],[5,10,133977,525582,-4,-29,5,-30,14,-38,34,-74],[3,5,133977,525582,39,0,33,-2,31,-3,20,-4,18,-6,33,-17,22,-9,23,-5,66,-12,33,-9,79,-31,18,-8,11,-6,7,-7,4,-7,0,-8,-4,-10,-8,-11,-13,-11,-23,-19,-16,-9,-19,-7,-19,-3,-15,0,-37,4,-24,2],[9,-1,132731,525512,-10,-27,-3,-17,1,-20,7,-37,5,-13,7,-12,9,-11,27,-27,6,-10,1,-8,-3,-11,-10,-10,-18,-8,-22,-5],[15,9,132731,525512,101,-9,110,-12,37,0,42,4],[10,9,133021,525495,41,-7,83,-7,29,-6,19,-8,18,-11,30,-22,17,-17,6,-9,2,-8,-1,-6,-4,-7,-15,-9,-38,-15,-9,-6,-6,-7,-4,-8,-2,-10,3,-25,8,-27,10,-16,14,-10,32,-16,11,-10,4,-13,-4,-30,4,-15,15,-17,36,-30],[12,3,136128,525456,-22,-4,-15,-1,-36,1,-110,18,-46,10,-21,9,-7,6,-4,6,-3,13,1,32,-3,9,-5,10,-14,13,-24,13,-29,10,-33,7,-32,5,-66,6,-28,5,-28,7,-55,18,-39,9,-28,4,-23,0,-13,-2,-15,-5,-18,-8,-17,-9,-86,-59,-19,-15,-10,-13,-6,-18,1,-20,26,-74,5,-21,0,-14,-7,-12,-11,-9,-16,-7,-69,-18,-29,-9],[-1,12,136128,525456,18,-11,20,-7,27,-5,68,-10,19,-5,12,-6,7,-9,2,-10,-4,-10,-14,-24,-2,-15,2,-6,5,-8,8,-6,9,-5,18,-5,25,-4,124,-6,42,-5,19,-5,12,-6,8,-8,4,-10,-1,-7,-4,-8,-12,-12,-23,-13,-70,-33,-58,-35,-23,-17,-20,-17,-17,-17,-13,-16,-25,-40,-11,-26,-7,-20,-2,-24,8,-44,-2,-11,-4,-11,-8,-11,-12,-12,-60,-51,-19,-18,-14,-16,-11,-18,-6,-20,-2,-20,4,-18,9,-16],[0,10,134026,525411,-16,-9,-15,-7,-88,-33,-19,-5,-17,-1,-12,2,-14,5,-37,19,-15,4,-17,2,-25,-2,-30,-7,-22,-8,-15,-10,-6,-11,2,-14,9,-13,22,-27,10,-16,18,-46,18,-36,5,-16,3,-24,-1,-17,-7,-18,-12,-16],[5,0,134026,525411,75,1,49,-4,32,-5,23,-5,17,-6,14,-8],[3,0,134236,525384,-52,-90,-2,-9,0,-8,9,-15],[12,18,135174,525349,7,-31,-1,-16,-9,-25,-17,-28,-28,-40,-49,-60,-70,-82,-60,-64,-7,-9,-5,-10,-1,-10,2,-8,7,-8,11,-7,26,-12,70,-25,41,-16,24,-12,11,-11,2,-7,-2,-5,-5,-5,-9,-5,-14,-4,-51,-10,-34,-12],[18,3,135174,525349,-46,4,-51,1,-147,-9,-27,-3,-20,-3,-17,-7,-11,-9,-8,-12,-9,-27,-7,-14,-15,-16,-18,-11,-14,-5,-13,-3,-19,-2,-20,0,-39,3,-71,10,-14,0,-13,-2,-14,-5,-9,-8,-3,-9,-5,-21,-4,-9,-11,-6,-15,-4,-11,0,-13,2,-12,4,-9,4,-14,11,-36,38,-24,21,-24,15,-13,6,-12,3,-17,3,-18,0,-27,-1,-26,-3,-34,-6,-53,-17],[1,-1,132728,525296,-137,-17,-48,-3,-25,1,-22,3,-58,13,-21,4,-22,1,-20,0,-22,-3,-20,-3,-62,-17,-36,-8,-25,-4,-25,-1],[9,1,132728,525296,9,-18,4,-16,1,-46,2,-11,17,-31,10,-23,10,-11,16,-6,24,-4,27,1,115,5,37,-1,25,-4,8,-3,9,-6,11,-12,7,-15,10,-34],[1,13,132185,525262,-4,-41,8,-42,0,-18,-4,-16,-9,-14,-13,-11,-35,-24,-15,-13,-11,-12,-19,-30,-15,-13,-17,-8,-25,-9,-23,-5,-55,-11,-26,-8,-14,-8,-11,-9,-9,-11,-10,-16,-13,-28,-4,-20,3,-17,12,-30,4,-14,-1,-14,-8,-33,-2,-15,1,-18,7,-39],[13,-1,132185,525262,-42,1,-72,8,-33,5,-54,10,-26,3,-28,2,-65,2,-42,4,-34,6,-29,7,-23,8,-16,9,-17,17,-11,20,-3,25,2,13,3,8,10,11,16,7,16,3,53,6,12,4,12,6,11,9,7,12,3,16,-3,14,-7,12,-13,11,-13,8,-43,20,-13,9,-9,8,-6,10,-4,11,-7,45,-4,8,-8,9,-14,7,-20,7,-74,18,-30,6,-22,3,-76,5,-56,7,-24,2,-34,-2,-30,-7,-13,-5,-14,-8,-23,-19,-13,-14,-46,-61,-42,-51,-32,-32,-11,-10,-13,-8,-25,-9,-16,-4,-15,-2,-27,1,-62,5,-31,-1,-26,-6,-10,-4,-11,-7,-13,-14,-9,-22,-5,-24,2,-22,9,-22,40,-55,19,-34,13,-33,8,-28,9,-35,6,-35,0,-192,-19,-171,-4,-33,-4,-14,-10,-15,-17,-14,-27,-14,-42,-15,-88,-28,-49,-14,-41,-8,-68,-7,-16,-4,-11,-4,-15,-10,-14,-16,-9,-19,-4,-20,3,-16,6,-12,11,-12,29,-26,8,-9,3,-8,0,-11,-4,-11,-24,-26,-5,-9,1,-13,7,-11,17,-12,72,-38,25,-17,25,-20,42,-45,18,-14,25,-12,70,-23,15,-7,11,-7],[18,0,134191,525262,-8,-17,-24,-34,-3,-11,-1,-11,5,-14,10,-13,14,-13,22,-14,157,-81,66,-31,63,-27,54,-21,130,-44,84,-30,44,-11,62,-9,23,-5,10,-5,10,-7,5,-8,6,-13],[17,9,133320,525123,1,-41,4,-16],[10,17,133320,525123,31,-6,43,-11,13,-2,14,0,13,2,11,4,42,23,22,8,28,5,41,1,24,-2,27,-5,71,-22,45,-11],[0,17,133745,525107,-1,-25,-18,-54,-8,-55,0,-54,7,-42,2,-20],[17,11,133325,525066,53,-14,15,-4,9,-6,5,-5,4,-12,-6,-19,-21,-39,-8,-17,-6,-21,-4,-29,-1,-46,3,-28,7,-23,16,-28,1,-15,-4,-8,-7,-9,-45,-43,-6,-10,-5,-13],[11,9,133325,525066,-21,-7,-19,-4,-22,-3,-24,-2,-119,5,-50,6],[11,1,133070,525061,-49,-14,-80,-14,-29,-7,-11,-4,-9,-5,-7,-7,-3,-8,1,-12,11,-15,107,-87,66,-60,8,-9,6,-9,1,-12,-6,-11,-10,-9,-27,-20,-12,-14,-5,-13,-10,-38],[6,17,133727,524857,-22,-17,-16,-20,-15,-24,-23,-43,-9,-11,-25,-25,-12,-15,-28,-45,-25,-48,-13,-16],[0,6,133727,524857,50,-5,87,-2,73,-4,62,-6,49,-8],[4,0,134920,524843,-24,-8,-21,-9,-85,-43,-20,-9,-24,-7,-13,-1,-10,1,-12,3,-13,6,-27,16,-57,36,-21,12,-27,10,-64,22,-131,37,-105,34,-23,5,-21,2,-10,-1,-13,-2,-18,-8,-11,-10,-33,-31,-12,-9,-43,-26,-19,-15,-15,-16],[18,4,134920,524843,14,-5,21,-11],[4,6,134048,524832,8,-20,10,-13,12,-9,33,-15,14,-11,8,-13,8,-23,7,-28,0,-16,-6,-15,-19,-24,-7,-15,-3,-16,3,-16,7,-9,11,-7,57,-19],[14,4,134955,524827,-3,-15,-1,-18,4,-52,0,-27,-7,-49,5,-18,19,-26,5,-10,-2,-11,-8,-8,-16,-6,-27,-2,-39,0,-104,5,-103,0,-52,-1,-46,-5],[18,14,134955,524827,58,0],[12,14,135013,524827,34,-48,29,-31,22,-20,16,-12,12,-6,15,-3,9,0,12,2,39,14,12,3,11,0,13,0,13,-3,47,-15,13,-1,13,0,19,6,39,23,15,7,19,5,19,1,23,-1,22,-5,15,-7,29,-18,13,-6,15,-2,16,0,17,6,26,14,13,6,57,14,22,8,23,11,38,23,16,7,22,5,26,3,31,-2,29,-7,143,-63,42,-14,20,-4,18,-2,18,1,26,3],[-1,14,136154,524719,14,-11,19,-7,19,-2,22,3,12,4,12,6,50,32,65,28,19,7,19,5,22,3,20,1,28,-2,30,-6,91,-29,26,-6,51,-9,26,-7,26,-8,20,-10,12,-9,11,-12,7,-12,2,-15,0,-21,-4,-24,-10,-46,-23,-87,-6,-37,2,-26,8,-38,11,-29,12,-20,12,-11,13,-9,15,-7,21,-6,28,-5,67,-6,29,-3,83,-18,65,-12,26,-7,22,-8,25,-12,91,-48,26,-17,30,-25,24,-26,14,-21,4,-19,-2,-20,-9,-16,-18,-17,-13,-8,-13,-5,-31,-9,-95,-12,-78,-16,-78,-7,-18,-3,-19,-4,-140,-51,-24,-13,-58,-38,-22,-11,-27,-11,-26,-8,-29,-7,-28,-5,-26,-1,-26,1,-23,5,-20,7,-18,10,-17,12,-15,15,-43,64,-13,14,-15,13,-21,14,-28,12,-26,9,-27,6,-28,1,-24,-3,-26,-8,-23,-14,-35,-30,-22,-25,-10,-18,-10,-38,-6,-10,-7,-9,-11,-9,-13,-6,-15,-4,-14,-2,-14,1,-15,4,-14,6,-26,14,-16,9,-18,13,-32,30,-12,9,-15,7,-19,5,-24,1,-26,-3,-148,-27,-33,-4,-36,-3,-33,0,-89,3,-61,4,-33,4,-24,7,-16,10,-10,13,-19,32,-10,10,-14,8,-22,8,-65,18,-30,6,-26,3],[8,13,131877,524715,-12,-17,-8,-20,-25,-69,-4,-27],[1,8,131877,524715,89,-14,59,-4,151,2,99,4,33,-1,45,-5,77,-15,64,-10,55,-5,41,0,43,4,33,5,20,4,16,6,11,7,8,11,13,39,7,12,7,6,7,4,8,2,12,1,18,-2,16,-6,18,-10,41,-27,14,-8,17,-6,25,-7,31,-5,27,-3,30,-1],[11,8,133012,524693,27,-8,23,-5,95,-12,65,-13,20,-2,17,0,15,3,51,21],[17,8,133325,524677,28,-10,16,-10,9,-10,15,-34,9,-9,9,-5,16,-4,19,-2,93,0],[6,8,133539,524593,10,-19,23,-51,106,-178,8,-19,1,-19],[7,13,131828,524582,-46,-16,-53,-11,-21,-6,-45,-17,-41,-21,-79,-55,-22,-11,-19,-8,-18,-5,-21,-4,-95,-10,-51,-7,-39,-9,-34,-12,-20,-10,-25,-14,-36,-27,-14,-16,-15,-27,-8,-11,-12,-12,-14,-10,-14,-8,-17,-6,-48,-12,-20,-7,-66,-32,-44,-19],[8,7,131828,524582,58,-25,22,-11,13,-8,16,-13,17,-16,39,-50,13,-9,17,-5,15,-1,44,1,50,-3,14,1,16,3,46,15,44,12,19,7,25,13,45,29,20,10,22,8,38,13,37,9,27,6,22,1,15,0,16,-4,14,-5,14,-8,25,-20,66,-60,29,-21,12,-6,15,-5,13,-2,13,-1,21,2,31,7,17,3,16,-1,30,-5,20,0,29,6,34,13,16,9,8,8,4,9,5,24,4,11,8,14,13,14,17,14,14,8,16,4,15,0,8,-2,9,-5,28,-23,18,-11,23,-8,47,-9,18,-6,28,-15,22,-17,7,-9,4,-7,2,-8,-1,-6,-9,-13,-26,-25,-11,-13,-6,-11,0,-12,7,-11,14,-11,28,-12,44,-17],[14,2,134580,524584,13,-25,19,-23,45,-38,34,-23,267,-131,81,-38,35,-14,61,-20,19,-8,16,-9,13,-11,10,-11,8,-13,22,-47,11,-32,2,-25,-3,-17,-7,-15,-12,-17,-28,-33,-14,-26],[2,4,134580,524584,-32,8,-25,4,-24,1,-29,0,-80,-8,-104,-16,-69,-7,-26,-3],[2,6,134191,524563,-50,-89,-65,-143,-4,-17,1,-14,4,-14,10,-13,20,-15,24,-10,27,-5,32,-1,35,3,29,5,21,5,47,18,27,8,30,6,23,0,21,-5,17,-12,16,-17,25,-42,9,-8,9,-5,12,-3,17,0,62,10,26,2,22,-1,22,-6,15,-10,12,-14,59,-101,28,-57,9,-25,5,-20],[16,7,133311,524326,-13,-17,-15,-13,-91,-64,-35,-30,-30,-37,-53,-83,-24,-27],[8,16,133311,524326,93,3,61,6,14,0,14,-2,17,-6,12,-9,8,-11,15,-24,9,-11,12,-6,14,-3,12,1,11,4,29,20,17,9,15,4,23,6],[6,16,133687,524307,14,-10,25,-21,16,-9,20,-10,78,-31,17,-9,10,-10,3,-9,-4,-12,-10,-10,-22,-16,-9,-8,-8,-12,-1,-10,2,-11,5,-12,39,-67,5,-20,-3,-13,-9,-11,-12,-8,-21,-10,-23,-8,-23,-5,-70,-11,-32,-6],[7,-1,130891,524179,16,-14,26,-34,17,-14,13,-5,16,-4,19,-2,50,-3,14,-2,14,-5,18,-11,33,-34,23,-19,45,-27,30,-14,19,-8,21,-6,28,-5,104,-10,63,-5,70,-9,27,-3,25,0,24,1,17,3,12,6,3,4,1,8,-12,21,-2,11,1,9,3,8,10,11,12,9,20,9,28,11,189,62,78,23,33,7,102,17,97,25,40,9,35,5,43,4,44,2,32,-1,28,-5,12,-3,10,-5,13,-11,10,-13,24,-59,14,-21,9,-9,11,-6,13,-6,19,-5,70,-11,34,-4,30,-1,33,3,30,6,26,9,31,13,57,28,22,9,21,6,26,1,25,-3,11,-4,12,-6,22,-16,45,-41],[16,-1,133050,524055,27,-22,19,-10,22,-6,26,0,20,3,22,6,110,42,41,13,16,4,18,2,15,0,14,-2,18,-5,19,-8,23,-13,32,-21,47,-26,54,-27,58,-24,23,-13],[-1,2,135172,524008,-33,1,-35,-3,-164,-23,-56,-6,-28,-2,-68,-2],[-1,6,134788,523973,-19,-3,-16,-4,-17,-5,-18,-9,-67,-40,-38,-26,-28,-24,-28,-27,-96,-102,-17,-22,-21,-39,-12,-15,-12,-9,-16,-7,-16,-3,-19,-1,-25,0,-35,4,-93,14,-40,2,-42,-1,-96,-9,-86,-5,-52,0,-88,3,-48,4,-28,4,-31,9,-32,13,-22,11,-29,18,-30,22,-11,13,-8,11,-5,13,-1,12,3,11,6,12,9,11,10,10,31,22,64,38,10,7,8,9,6,15,0,14,-6,12,-13,12]]]};
const GEOM = (() => {
  const src = (v, k) => D[k === 'reg' ? (v === 'pol' ? 'regPol' : 'regPf') : v].features, idx = fs => Object.fromEntries(fs.map(f => [f.properties.key, f]));
  const dec = k => { const [keys, A] = GEO[k]; return { keys, arcs: A.map(a => { const c = [[a[2] / 1e4, a[3] / 1e4]]; let x = a[2], y = a[3]; for (let i = 4; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; c.push([x / 1e4, y / 1e4]); } return { l: a[0], r: a[1], c }; }) }; };
  const area = r => { let s = 0; for (let i = 1; i < r.length; i++) s += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return s / 2; };
  const hit = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  function join(list) {                    // arcs → lines as long as possible, closed ones closed
    const key = p => p[0] + ',' + p[1], at = new Map(), used = new Set(), out = [];
    list.forEach((c, i) => [c[0], c[c.length - 1]].forEach(p => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
    const next = k => { const a = at.get(k); return a.length === 2 ? a.find(i => !used.has(i)) : undefined; };
    list.forEach((c0, i) => { if (used.has(i)) return; used.add(i); let c = c0.slice();
      for (const back of [false, true]) { if (back) c.reverse(); for (let n; key(c[0]) !== key(c[c.length - 1]) && (n = next(key(c[c.length - 1]))) !== undefined;) { used.add(n); const q = key(list[n][0]) === key(c[c.length - 1]) ? list[n] : list[n].slice().reverse(); c = c.concat(q.slice(1)); } }
      out.push(c); });
    return out;
  }
  function shape(set, inside) {            // the area made of all parts for which inside(index) holds
    const rings = join(set.arcs.filter(a => inside(a.l) !== inside(a.r)).map(a => a.c)).filter(r => r.length > 4).map(r => [r, Math.abs(area(r))]).sort((a, b) => b[1] - a[1]), polys = [];
    for (const [r] of rings) { const h = polys.find(p => hit(r[0], p[0]) && !p.slice(1).some(q => hit(r[0], q))); if (h) h.push(r); else polys.push([r]); }
    return { type: 'MultiPolygon', coordinates: polys };
  }
  const box = g => { const b = [1e9, 1e9, -1e9, -1e9]; g.coordinates.forEach(p => p[0].forEach(c => { b[0] = Math.min(b[0], c[0]); b[1] = Math.min(b[1], c[1]); b[2] = Math.max(b[2], c[0]); b[3] = Math.max(b[3], c[1]); })); return b; };
  const like = (f, g) => Object.assign({}, f, { properties: Object.assign({}, f.properties, { bbox: box(g) }), geometry: g });
  const feat = g => ({ type: 'Feature', properties: {}, geometry: g }), fc = fs => ({ type: 'FeatureCollection', features: fs });
  const OV = {}, FINE = { d: {}, r: {} }, BLOB = {}, SET = {};
  for (const v of ['pol', 'pf']) {
    const reg = Object.fromEntries(src(v).map(f => [f.properties.key, f.properties.region])), o = dec('ov-' + v), rg = dec('rg-' + v), be = dec('be-' + v), R = s => i => i < 0 ? '' : reg[s.keys[i]]; SET[v] = { berlin: be, other: rg };
    const ro = R(o), rr = R(rg), all = i => i >= 0;
    const lines = (s, f) => feat({ type: 'MultiLineString', coordinates: join(s.arcs.filter(f).map(a => a.c)) });
    OV[v] = { outline: like(feat(null), shape(o, all)), regions: fc(src(v, 'reg').map(f => like(f, shape(o, i => ro(i) === f.properties.key)))),
      lines: lines(o, a => a.l >= 0 && a.r >= 0 && ro(a.l) === ro(a.r) && ro(a.l) !== 'berlin'), regLines: lines(o, a => a.l >= 0 && a.r >= 0 && ro(a.l) !== ro(a.r) && ro(a.l) !== 'berlin' && ro(a.r) !== 'berlin') };
    BLOB[v] = OV[v].regions.features.find(f => f.properties.key === 'berlin');
    FINE[v] = fc(src(v).map(f => { const s = f.properties.region === 'berlin' ? be : rg, k = s.keys.indexOf(f.properties.key); return like(f, shape(s, i => i === k)); }));
    FINE[v + '-reg'] = fc(src(v, 'reg').map(f => { const b = f.properties.key === 'berlin'; return like(f, b ? shape(be, all) : shape(rg, i => rr(i) === f.properties.key)); }));
    FINE.d[v] = idx(FINE[v].features); FINE.r[v] = idx(FINE[v + '-reg'].features);
  }
  /* the borders between an area's neighbours, without its own */
  const around = (v, key) => { const s = SET[v].berlin.keys.includes(key) ? SET[v].berlin : SET[v].other, k = s.keys.indexOf(key), rr = i => src(v).find(f => f.properties.key === s.keys[i]).properties.region, own = rr(k); return feat({ type: 'MultiLineString', coordinates: s.arcs.filter(a => a.l >= 0 && a.r >= 0 && a.l !== k && a.r !== k && rr(a.l) === own && rr(a.r) === own).map(a => a.c) }); };
  /* the borders inside a region, without its outer edge */
  const within = (v, region) => { const s = region === 'berlin' ? SET[v].berlin : SET[v].other, rr = i => i < 0 ? '' : src(v).find(f => f.properties.key === s.keys[i]).properties.region; return feat({ type: 'MultiLineString', coordinates: s.arcs.filter(a => rr(a.l) === region && rr(a.r) === region).map(a => a.c) }); };
  return { OV, BLOB, FINE, around, within };
})();
const clamp = (a, x, b) => Math.max(a, Math.min(b, x));
const { OV, BLOB, FINE } = GEOM, BB = OV.pol.outline.properties.bbox;
/* an area drawn on its own also loses the corners where its neighbours met it */
const rounded = new WeakMap();
function soften(f) {
  if (f.properties.key === 'berlin') return f; let o = rounded.get(f); if (o) return o;
  const ring = r => { const L = [0], K = 0.6; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + Math.hypot((r[i][0] - r[i - 1][0]) * K, r[i][1] - r[i - 1][1]));
    const n = clamp(120, Math.round(r.length * 3), 1500), T = L[L.length - 1], q = []; for (let k = 0, i = 1; k < n; k++) { const t = T * k / n; while (L[i] < t) i++; const u = (t - L[i - 1]) / (L[i] - L[i - 1] || 1); q.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * u, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * u]); }
    const s = clamp(1.5, n * 0.005, 5), m = Math.ceil(3 * s), w = []; let sum = 0; for (let j = -m; j <= m; j++) { const g = Math.exp(-j * j / (2 * s * s)); w.push(g); sum += g; }
    const out = q.map((_, k) => { let x = 0, y = 0; for (let j = -m; j <= m; j++) { const p = q[(k + j + n * 4) % n]; x += p[0] * w[j + m]; y += p[1] * w[j + m]; } return [x / sum, y / sum]; }); out.push(out[0]); return out; };
  o = Object.assign({}, f, { geometry: { type: 'MultiPolygon', coordinates: f.geometry.coordinates.map(p => p.map(ring)) } }); rounded.set(f, o); return o;
}
const areaShape = () => S.district ? soften(FINE.d[S.view][S.district]) : S.region ? soften(FINE.r[S.view][S.region]) : OV[S.view].outline;   // what is open now, as drawn
/* ------------------------------------------------------------------ map style: a soft body on a white page
   Stage 1 is the whole Erzbistum with Berlin as one red shape. From stage 2 on the open area is cut out of the page
   (source "cut": white everywhere else), with water, then streets, inside it. All words on the map are DOM (see "words on the map"). */
const fcOf = f => ({ type: 'FeatureCollection', features: f ? [].concat(f) : [] });
function cutOf(f) {                      // the world without one area
  const rings = [[[-40, 20], [60, 20], [60, 80], [-40, 80], [-40, 20]]], g = f.geometry;
  for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) rings.push(p[0]);
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: [rings].concat(g.coordinates.flatMap(p => p.slice(1).map(r => [r]))) } };   // Berlin inside Brandenburg is outside too
}
function baseStyle(prov) {
  const z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
  const K = ['get', 'kind'], KD = ['get', 'kind_detail'], lit = a => ['literal', a], T = Tiles.ok;
  const gj = data => ({ type: 'geojson', data, tolerance: 0.06 });   // keep the round corners
  const src = {
    pol: gj(FINE.pol), pf: gj(FINE.pf), land: gj(OV[S.view].outline), cut: gj(fcOf()),
    locs: gj(locFC()), ovd: gj(dotFC()), nb: gj(fcOf()), act: gj(actFC()),
  };
  for (const v of ['pol', 'pf']) { src['ov-' + v] = gj(OV[v].regions); src['ov-' + v + '-b'] = gj(fcOf(BLOB[v])); src['ov-' + v + '-l'] = gj(fcOf(OV[v].lines)); src['ov-' + v + '-r'] = gj(fcOf(OV[v].regLines)); }
  const L = [{ id: 'bg', type: 'background', paint: { 'background-color': BG } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': LAND } }];
  const style = { version: 8, sources: src, layers: L, glyphs: 'bxg://{fontstack}/{range}.pbf', transition: { duration: 300, delay: 0 } };
  S.base = [];                     // [layer id, opacity property, strength at stage 1, 2, 3]
  const add = (layer, prop, k1, k2, k3) => { layer.paint = Object.assign({ [prop]: 0 }, layer.paint); L.push(layer); const cp = prop === 'fill-opacity' ? 'fill-color' : 'line-color'; S.base.push([layer.id, prop, k1, k2 == null ? 1 : k2, k3 == null ? 1 : k3, cp, layer.paint[cp]]); };
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  if (T) {
    src.osm = { type: 'vector', tiles: ['bxt://{z}/{x}/{y}'], minzoom: Tiles.man.minzoom, maxzoom: Tiles.man.maxzoom, attribution: Tiles.man.attribution };
    const o = (id, sl, extra) => Object.assign({ id, source: 'osm', 'source-layer': sl }, extra);
    const WF = ['match', K, 'river', 1, 'canal', 0.7, 0.45];
    add(o('o-green', 'landuse', { type: 'fill', filter: ['in', K, lit(['forest', 'wood', 'park', 'cemetery', 'allotments', 'garden', 'golf_course', 'recreation_ground', 'zoo', 'village_green'])], paint: { 'fill-color': C.green, 'fill-antialias': false } }), 'fill-opacity', 0, 0, 1);
    add(o('o-water', 'water', { type: 'fill', filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['!=', K, 'ocean']], paint: { 'fill-color': C.water } }), 'fill-opacity', 0, 1, 1);
    add(o('o-waterline', 'water', { type: 'line', filter: ['==', ['geometry-type'], 'LineString'], layout: round, paint: { 'line-color': C.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, ['*', WF, 0.8], 11, ['*', WF, 1.6], 14, ['*', WF, 4], 17, ['*', WF, 10]] } }), 'line-opacity', 0, 0, 1);
    const road = (id, filter, color, stops, minzoom) =>
      add(o(id, 'roads', { type: 'line', minzoom, filter, layout: round, paint: { 'line-color': color, 'line-width': z(...stops) } }), 'line-opacity', 0, 0, 1);
    road('o-minor', ['in', K, lit(['minor_road', 'other'])], C.minor, [12, 0.8, 14, 2.2, 17, 9], 12);
    add(o('o-rail', 'roads', { type: 'line', minzoom: 8, filter: ['==', K, 'rail'], paint: { 'line-color': C.rail, 'line-width': z(8, 0.5, 13, 1, 16, 2) } }), 'line-opacity', 0, 0, 1);
    road('o-mid', ['all', ['==', K, 'major_road'], ['in', KD, lit(['secondary', 'tertiary', 'secondary_link', 'tertiary_link'])]], C.mid, [9, 0.8, 12, 1.8, 14, 3.4, 17, 11], 9);
    road('o-main', ['all', ['==', K, 'major_road'], ['in', KD, lit(['trunk', 'primary', 'trunk_link', 'primary_link'])]], C.main, [6, 0.8, 9, 1.4, 12, 2.8, 14, 4.6, 17, 13], 5);
    road('o-mw', ['==', K, 'highway'], C.mw, [5, 1, 8, 1.8, 11, 3.2, 14, 5.4, 17, 14], 5);
  } else {
    for (const k of ['roads', 'rails', 'water', 'rivers']) src[k] = gj(D[k]);
    add({ id: 'water', type: 'fill', source: 'water', paint: { 'fill-color': C.water } }, 'fill-opacity', 0, 1, 1);
    add({ id: 'rivers', type: 'line', source: 'rivers', layout: round, paint: { 'line-color': C.water, 'line-width': z(6, 1, 12, 4) } }, 'line-opacity', 0, 0, 1);
    add({ id: 'rails', type: 'line', source: 'rails', paint: { 'line-color': C.rail, 'line-width': 0.8 } }, 'line-opacity', 0, 0, 1);
    add({ id: 'roads3', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 3], layout: round, paint: { 'line-color': C.mid, 'line-width': z(7, 0.5, 12, 1.6) } }, 'line-opacity', 0, 0, 1);
    add({ id: 'roads2', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 2], layout: round, paint: { 'line-color': C.main, 'line-width': z(7, 0.8, 12, 2.2) } }, 'line-opacity', 0, 0, 1);
    add({ id: 'roads1', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 1], layout: round, paint: { 'line-color': C.mw, 'line-width': z(7, 1.2, 12, 3.4) } }, 'line-opacity', 0, 0, 1);
  }
  src.pl = gj({ type: 'FeatureCollection', features: D.places.map(p => ({ type: 'Feature', properties: { name: p.n, kind: 'locality', kind_detail: p.t <= 2 ? 'town' : p.t === 3 ? 'village' : 'suburb', population_rank: [0, 8, 6, 4, 3][p.t] }, geometry: { type: 'Point', coordinates: p.c } })) });
  S.providerLayers = []; S.provGlyphs = '';
  if (prov && prov.kind === 'raster') {
    src.bm = { type: 'raster', tiles: [prov.url], tileSize: 256, maxzoom: 18, attribution: prov.attribution || '' };
    L.push({ id: 'bm-raster', type: 'raster', source: 'bm', layout: { visibility: 'none' }, paint: { 'raster-saturation': -1, 'raster-contrast': -0.08, 'raster-brightness-min': 0.12, 'raster-fade-duration': 250 } });
    S.providerLayers.push('bm-raster');
  } else if (prov && prov.kind === 'vector') {
    for (const k in prov.style.sources) src['bm-' + k] = prov.style.sources[k];
    S.provGlyphs = prov.style.glyphs || '';
    if (prov.style.sprite) style.sprite = prov.style.sprite;
    for (const l of prov.style.layers) {
      if (l.type === 'background' || !l.source) continue;
      const c = Object.assign({}, l, { id: 'bm-' + l.id, source: 'bm-' + l.source, layout: Object.assign({}, l.layout, { visibility: 'none' }) });
      L.push(c); S.providerLayers.push(c.id);
    }
  }
  if (T) L.push({ id: 'o-road-name', type: 'symbol', source: 'osm', 'source-layer': 'roads', minzoom: 13, filter: ['step', ['zoom'], ['all', ['has', 'name'], ['in', K, lit(['highway', 'major_road'])]], 14.8, ['has', 'name']],
    layout: { visibility: 'none', 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Inter Regular'], 'text-size': 12, 'symbol-spacing': 360, 'text-max-angle': 28, 'text-padding': 8 },
    paint: { 'text-color': '#6b6764', 'text-halo-color': LAND, 'text-halo-width': 1.6 } });
  const hot = (a, b) => ['case', ['boolean', ['feature-state', 'hover'], false], a, b];
  // the invisible exact areas answer the pointer at every stage; at stage 1 the softened regions show the answer
  for (const v of ['pol', 'pf']) {
    const vis = { visibility: S.view === v ? 'visible' : 'none' };
    L.push({ id: v + '-ov-fill', type: 'fill', source: 'ov-' + v, layout: vis, paint: { 'fill-color': INK, 'fill-opacity': hot(0.06, 0) } },
      { id: v + '-d-fill', type: 'fill', source: v, layout: vis, paint: { 'fill-color': INK, 'fill-opacity': hot(0.06, 0) } });
  }
  L.push({ id: 'cut', type: 'fill', source: 'cut', paint: { 'fill-color': BG, 'fill-antialias': false, 'fill-opacity': 1 } });
  for (const v of ['pol', 'pf']) {
    const vis = { visibility: S.view === v ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' };
    L.push(
      { id: v + '-ov-l', type: 'line', source: 'ov-' + v + '-l', layout: vis, paint: { 'line-color': '#d6d1ce', 'line-width': 1 } },
      { id: v + '-ov-r', type: 'line', source: 'ov-' + v + '-r', layout: vis, paint: { 'line-color': '#a39d99', 'line-width': 1.2 } },
      { id: v + '-ov-berlin', type: 'fill', source: 'ov-' + v + '-b', layout: { visibility: vis.visibility }, paint: { 'fill-color': hot(RED_D, RED) } });
  }
  L.push({ id: 'nb-line', type: 'line', source: 'nb', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#e2dedb', 'line-width': 1 } });
  L.push({ id: 'edge', type: 'line', source: 'land', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': LINE, 'line-width': 1.5 } });
  const none = ['==', ['get', 'id'], '_'], live = ['case', ['boolean', ['feature-state', 'off'], false], 0, 1], T0 = { duration: 0, delay: 0 };
  L.push(
    { id: 'loc-ov', type: 'circle', source: 'ovd', paint: { 'circle-radius': 3, 'circle-color': RED, 'circle-stroke-color': LAND, 'circle-stroke-width': 1.5 } },
    { id: 'loc-pins-in', type: 'circle', source: 'locs', filter: none, layout: { 'circle-sort-key': ['get', 'n'] }, paint: { 'circle-radius': 8, 'circle-color': RED, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-opacity': live, 'circle-stroke-opacity': live, 'circle-radius-transition': T0, 'circle-opacity-transition': { duration: 180, delay: 0 }, 'circle-stroke-opacity-transition': { duration: 180, delay: 0 } } },
    { id: 'loc-n', type: 'symbol', source: 'locs', filter: none, layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Inter SemiBold'], 'text-size': 13, 'text-allow-overlap': true, 'text-ignore-placement': true, 'symbol-sort-key': ['get', 'n'] }, paint: { 'text-color': '#ffffff', 'text-opacity': live } },
    { id: 'loc-act-halo', type: 'circle', source: 'act', paint: { 'circle-radius': ['+', ['get', 'r'], 7], 'circle-color': '#ffffff', 'circle-stroke-color': INK, 'circle-stroke-width': 2, 'circle-radius-transition': T0 } },
    { id: 'loc-act', type: 'circle', source: 'act', paint: { 'circle-radius': ['+', ['get', 'r'], 2], 'circle-color': RED, 'circle-radius-transition': T0 } },
    { id: 'loc-act-n', type: 'symbol', source: 'act', filter: ['>', ['get', 'n'], 1], layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Inter SemiBold'], 'text-size': 13, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#ffffff' } }
  );
  return style;
}
function probeImage(url) {
  return new Promise(res => {
    const im = new Image(), t = setTimeout(() => { im.src = ''; res(false); }, 6000);
    im.onload = () => { clearTimeout(t); res(true); }; im.onerror = () => { clearTimeout(t); res(false); };
    im.src = url.replace('{z}', '10').replace('{x}', '550').replace('{y}', '335').replace('{bbox-epsg-3857}', '1487158,6887893,1526294,6927029');
  });
}
async function probe(p) {
  if (p.type === 'builtin') return { ok: true };
  const url = p.key ? p.url.replace('{key}', encodeURIComponent(p.key)) : p.url;
  if (p.type === 'raster') { const ok = await probeImage(url); return ok ? { ok, prov: { kind: 'raster', url, attribution: p.attribution } } : { ok }; }
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const style = await r.json();
    if (!style.layers || !style.sources) throw new Error('kein Kartenstil');
    return { ok: true, prov: { kind: 'vector', style } };
  } catch (e) { return { ok: false }; }
}
async function resolveProvider() {
  const sel = activeProvider();
  S.provider = sel; S.providerOk = false; S.used = null;
  if (sel.type === 'builtin' || (sel.type === 'auto' && Tiles.ok)) return null;
  const chain = sel.type === 'auto' ? AUTO_CHAIN.map(id => BUILTIN_PROVIDERS.find(p => p.id === id)) : [sel];
  for (const p of chain) {
    const r = await probe(p);
    S.provStatus[p.id] = r.ok;
    if (r.ok) { S.providerOk = true; S.used = p; return r.prov; }
  }
  return null;
}

const mercY = a => -Math.log(Math.tan(Math.PI / 4 + a * Math.PI / 360)) * 180 / Math.PI;
/* ------------------------------------------------------------------ the page: where column, title, sheet and drawing stand
   "col": the text column stands left of the drawing (desk, laptop, phone on its side).
   "sheet": title on top, drawing below it, a ruled sheet from the bottom edge (phone, tablet upright, narrow columns). */
const P = { W: 0, H: 0, layout: 'col', m: 48, col: 380, top: 48 };
const isCol = () => P.layout === 'col';
const ASPECT = (BB[2] - BB[0]) / (mercY(BB[1]) - mercY(BB[3]));   // width : height of the Erzbistum on the map
const small = () => P.W < 480 || P.H < 480;
function measurePage() {
  const W = P.W = root.clientWidth, H = P.H = root.clientHeight;
  P.layout = (W >= 900 && W / H > 0.95) || (W >= 700 && W / H > 1.2) || (W >= 560 && H < 480) ? 'col' : 'sheet';
  P.short = H < 480;
  P.m = P.short ? 24 : W < 480 ? 16 : W < 900 ? 32 : W < 1700 ? 48 : 64;
  P.top = isCol() ? (P.short ? 48 : 64) : (W < 480 ? 48 : 64);
  P.col = isCol() ? Math.round(P.short ? clamp(256, W * 0.34, 304) : clamp(296, W * 0.265, 416)) : W - 2 * P.m;
  for (const [k, v] of [['--m', P.m], ['--top', P.top], ['--col', P.col]]) root.style.setProperty(k, v + 'px');
}
/* stage 1: the drawing's box in px, and the axis on which the three numbers stand */
function homeBox(held) {                   // held: with the sheet where it stands now
  const { W, H, m } = P; let t, b, right, ax, w, h;
  if (isCol()) {
    t = P.top; b = H - (P.short ? 8 : 24); right = W - m - (P.short ? 48 : clamp(0, (W - 1180) * 0.25, 160)); ax = m + P.col + (P.short ? 24 : clamp(32, W * 0.034, 64));
    h = b - t; w = h * ASPECT; const most = (right - ax) / 1.16; if (w > most) { w = most; h = w / ASPECT; }
    return { x: right - w, y: t + Math.max(0, (b - t - h) / 2), w, h, ax };
  }
  const big = W >= 560, gap = big ? 24 : 12, bar = barHeight(); t = mastBottom(true) + (big ? 16 : 8); ax = m; right = W - (big ? m : 16);
  w = big ? (right - m) / 1.22 : right - 14; h = w / ASPECT; const half = held && sheet.active && P.snaps[sheet.index] === 'half', most = H - t - (half ? sheet.px : bar) - gap; if (h > most) { h = most; w = h * ASPECT; }
  const rest = H - t - h - gap, low = half ? sheet.px : clamp(bar, rest, Math.max(bar, H * (big ? 0.34 : 0.36)));
  if (W - w > 2 * m + w * 0.5) right -= Math.min(W * 0.06, (W - w - 2 * m) * 0.12);
  return { x: right - w, y: t + Math.max(0, (rest - low) / 2), w, h, ax, sheet: low };
}
const mastBottom = () => { const e = $('#mast'); return e.offsetTop + e.offsetHeight; };

/* the title fits its column: one line as large as possible, long names in two */
const widthCache = new Map();
function textWidth(text, size, weight, track) {   // measured once at 100 px in the page's own font
  const k = text + '|' + weight + '|' + (track || 0) + '|' + (size > 30 ? 'd' : 't'); let v = widthCache.get(k);
  if (v == null) { const s = h('span', { style: `position:absolute;visibility:hidden;white-space:nowrap;font-weight:${weight};letter-spacing:${track || 0}em;font-size:${size > 30 ? 100 : 16}px;font-variant-numeric:tabular-nums` }, text); $('#ann').append(s); v = s.getBoundingClientRect().width / (size > 30 ? 100 : 16); s.remove(); widthCache.set(k, v); }
  return v * size;
}
const softHyphens = s => s.replace(/ - /g, ' – ');
const TW = 640, TT = -0.035;               // weight and tracking of the titles
function fitTitle() {                      // one display size per page; a longer name shrinks in two steps before it breaks into lines
  const el = $('#stitle'), text = el.textContent, st = stage(), slim = small(), one = (t, s) => textWidth(t, s, TW, TT); let size, wrap = false;
  const top = isCol() ? (P.short ? 28 : Math.round(clamp(48, P.W * 0.0417, 64))) : slim ? 36 : P.H < 840 ? 44 : 60;
  if (st === 1) { size = top; if (!isCol()) { const long = Math.max(...text.split('\n').map(t => one(t, 100))) / 100; size = Math.min(top, Math.floor((P.W - 2 * P.m) / long)); } wrap = true; }
  else {
    const room = isCol() ? P.col : P.W - 2 * P.m - (slim ? 60 : 92), long = Math.max(...text.split(/(?<=[-\s/])/).map(t => one(t.trim(), 100))) / 100;
    size = [top, 44, 36, 28].filter(s => s <= top).find(s => one(text, s) <= room); if (!size || size < 36 && top > 36) { size = [44, 36, 28].filter(s => s <= top).find(s => long * s <= room && one(text, s) <= room * 1.8) || 20; wrap = one(text, size) > room; }
  }
  el.style.fontSize = size + 'px'; el.style.lineHeight = size > 40 ? 1.04 : 1.12; el.style.whiteSpace = wrap ? 'pre-line' : 'nowrap';
}

/* ------------------------------------------------------------------ camera */
const boxAspect = b => (b[2] - b[0]) / (mercY(b[1]) - mercY(b[3]));   // width : height
function padding() {
  const { W, H, m } = P;
  if (stage() === 1) { const b = homeBox(true); return { left: b.x, right: W - b.x - b.w, top: b.y, bottom: H - b.y - b.h }; }
  if (isCol()) return { left: m + P.col + (P.short ? 24 : 64), right: m + (P.short ? 48 : 16), top: P.top + (P.short ? 8 : 24), bottom: P.short ? 16 : 48 };
  const g = small() ? 10 : 20; return { left: Math.min(m, 20), right: Math.min(m, 20), top: mastBottom() + g, bottom: Math.min(H * 0.62, sheet.active ? sheet.px : 0) + g + 6 };
}
function camFor(bbox, extra) {
  const e = Object.assign({}, extra); delete e.tight;
  return map.cameraForBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], Object.assign({ padding: padding() }, e));
}
const EASE = t => 1 - Math.pow(1 - t, 3.2);
let landed = [];
function moveTo(cam, instant) {
  const dz = Math.abs(cam.zoom - map.getZoom());
  flying = true; root.classList.add('flying');
  map.once('moveend', () => { flying = false; turn(); root.classList.remove('flying'); drawWords(true); landed.splice(0).forEach(f => f()); });
  if (reduceMotion() || instant) map.jumpTo(cam);
  else map.flyTo(Object.assign(cam, { duration: Math.min(880, 480 + dz * 130), curve: 1.2, easing: EASE, essential: true }));
}
function fly(bbox, opt) {
  const cam = camFor(bbox, opt && opt.maxZoom ? { maxZoom: opt.maxZoom } : null); if (!cam) return;
  moveTo(cam, opt && opt.instant);
}
function refit(instant) {
  const all = BB, b = homeBox(true), c = map.cameraForBounds([[all[0], all[1]], [all[2], all[3]]], { padding: { left: b.x, right: P.W - b.x - b.w, top: b.y, bottom: P.H - b.y - b.h } }); if (!c) return;
  if (stage() === 1 && Math.abs(homeBox().w - (S.dotW || 0)) > 8 && map.getSource('ovd')) updateLocSource();   // another size, other dots fit beside each other
  const was = settling; settling = true;   // new limits may push the map: nobody moved it
  fitZoom.all = c.zoom;
  map.setMinZoom(Math.max(0, c.zoom - 0.2));
  // room to pan, and always at least what the whole Bistum needs in this container (flat phone screens, narrow columns)
  const pad = 1.4, deg = 360 / (512 * Math.pow(2, c.zoom - 0.2)), mx = (all[0] + all[2]) / 2, my = (all[1] + all[3]) / 2;
  const hx = Math.max((all[2] - all[0]) / 2 + pad * 2.2, P.W * deg), hy = Math.max((all[3] - all[1]) / 2 + pad, P.H * deg * 0.6);
  map.setMaxBounds([[mx - hx, Math.max(-84, my - hy)], [mx + hx, Math.min(84, my + hy)]]); settling = was;
  if (S.region) fitZoom.region = (camFor(FINE.r[S.view][S.region].properties.bbox) || c).zoom;
  if (S.district) fitZoom.district = (camFor(FINE.d[S.view][S.district].properties.bbox, { maxZoom: 14.5 }) || c).zoom;
  if (instant !== undefined) goCamera(instant);
}
function goCamera(instant) {
  if (S.sticky && S.district) { const c = locCam(S.sticky); if (c) { moveTo(c, instant); return; } }
  if (S.district) fly(FINE.d[S.view][S.district].properties.bbox, { maxZoom: 14.5, instant });
  else if (S.region) fly(FINE.r[S.view][S.region].properties.bbox, { instant });
  else fly(BB, { instant });
}
/* a chosen location: the open district stays in view if it is small enough, otherwise the map moves close to the location */
function locCam(l) {
  const fit = camFor(FINE.d[S.view][S.district].properties.bbox, { maxZoom: 14.5 }), min = P.short ? 9.8 : isCol() ? 11 : 12.4; if (!fit) return null;
  if (fit.zoom >= min) return fit;
  return map.cameraForBounds([[l.lng, l.lat], [l.lng, l.lat]], { padding: padding(), maxZoom: min });
}

/* ------------------------------------------------------------------ stage logic */
const stage = () => S.district ? 3 : S.region ? 2 : 1;
function setScope(region, district, opt) {
  opt = opt || {};
  if (district) region = distIdx[S.view][district].properties.region;
  const before = S.region + '|' + S.district, pd = S.district;
  S.region = region || null; S.district = district || null;
  if (!opt.keepCard) closeCard(true, true);
  if (before !== S.region + '|' + S.district && !opt.keepSec) S.sec = stage() === 1 ? 'cats' : stage() === 2 ? 'areas' : 'list';
  if (S.cats.size && !opt.keepSec && stage() !== 2) S.sec = 'list';
  const none = noneHere();
  applyStage();
  if (!isCol()) moveSheet(none ? 'half' : 'fit');
  if (S.district && S.district !== pd) dropPins(opt.camera === false ? 0 : 420);
  if (opt.camera !== false) { refit(); goCamera(); } else { refit(); turn(); drawWords(true); }
}
function setView(v) {
  if (v === S.view) return;
  const c = map.getCenter(), wasDistrict = !!S.district;
  S.view = v;
  root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  for (const x of ['pol', 'pf']) for (const s of ['-ov-fill', '-d-fill', '-ov-l', '-ov-r', '-ov-berlin'])
    if (map.getLayer(x + s)) map.setLayoutProperty(x + s, 'visibility', x === v ? 'visible' : 'none');
  updateLocSource();
  let d = null;
  if (wasDistrict) { const anchor = S.sticky || { lng: c.lng, lat: c.lat }; d = districtAt(v, anchor.lng, anchor.lat).properties.key; }
  setScope(S.region, d, { keepCard: !!S.sticky, keepSec: true });
}
function tint(hex, k) { const n = parseInt(hex.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), f = c => Math.round(255 - (255 - c) * k); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
const FEW = () => compact() ? 32 : 60;    // so few locations can be read as single dots inside Berlin
function applyStage() {
  const st = stage(), v = S.view, slim = small();
  root.dataset.stage = st; root.dataset.sec = S.sec; root.dataset.filter = S.cats.size ? '1' : '0';
  const provOn = st === 3 && S.providerOk && S.providerLayers.length > 0;
  const op = (id, prop, val) => map.getLayer(id) && map.setPaintProperty(id, prop, val);
  // a fractional strength lightens the colour instead of making the layer translucent (translucent tiles would show their seams)
  for (const [id, prop, k1, k2, k3, cp, col] of S.base) {
    const k = provOn ? 0 : [k1, k2, k3][st - 1];
    op(id, prop, k > 0 ? 1 : 0); if (k > 0) op(id, cp, k < 1 ? tint(col, k) : col);
  }
  for (const id of S.providerLayers) map.getLayer(id) && map.setLayoutProperty(id, 'visibility', provOn ? 'visible' : 'none');
  if (map.getLayer('o-road-name')) map.setLayoutProperty('o-road-name', 'visibility', st === 3 && !provOn ? 'visible' : 'none');
  // the open area is cut out of the page: white all around it
  map.getSource('land').setData(areaShape()); if (st > 1) map.getSource('cut').setData(cutOf(areaShape())); op('cut', 'fill-opacity', st > 1 ? 1 : 0);
  op('edge', 'line-width', slim ? 1.25 : P.W > 1700 ? 1.8 : 1.5);
  op(v + '-ov-l', 'line-opacity', st === 1 ? 1 : 0); op(v + '-ov-r', 'line-opacity', st === 1 ? 1 : 0); op(v + '-ov-berlin', 'fill-opacity', st === 1 ? 1 : 0);
  op(v + '-ov-r', 'line-width', slim ? 1 : 1.2); op(v + '-ov-l', 'line-width', slim ? 0.8 : 1);
  const few = visibleLocs().filter(l => l._r[v] === 'berlin').length <= FEW();
  op(v + '-ov-berlin', 'fill-color', few ? ['case', ['boolean', ['feature-state', 'hover'], false], '#f6d3cf', '#fae3e0'] : ['case', ['boolean', ['feature-state', 'hover'], false], RED_D, RED]);
  map.getSource('nb').setData(st === 2 ? GEOM.within(v, S.region) : st === 3 && !slim ? GEOM.around(v, S.district) : fcOf());
  op('nb-line', 'line-color', st === 2 ? '#bdb7b4' : '#e2dedb'); op('nb-line', 'line-width', st === 2 ? slim ? 1 : 1.25 : 1);
  updateLocLayers(); renderHead(); renderPanel(); clearHover(); drawLocator();
  say(scopeName() + ', ' + plural(countIn(), 'Standort', 'Standorte'));
}
function stepUp() { if (S.sticky) closeCard(true); else if (S.district) setScope(S.region, null); else if (S.region) setScope(null, null); }

/* manual zooming moves between stages too */
let settling = false;                    // the frame is changing, not the person
let nudge = false; const glide = fn => { nudge = true; map.once('moveend', () => { nudge = false; }); fn(); };   // small moves the app makes itself
/* An area opens and closes at different zooms, and the closing one can lie above the opening one (Berlin opens at 8.2, its own frame closes at 9.1).
   So a step out also needs the person to have zoomed out since the area opened, and a step in to have zoomed in. */
let peak = 0, dip = 0; const turn = () => { peak = dip = map.getZoom(); };
const goesOut = limit => map.getZoom() < Math.max(fitZoom.all - 0.14, Math.min(limit, peak - 0.3)), goesIn = limit => map.getZoom() > Math.max(limit, dip + 0.3);
let lastPoint = null;                    // where the person zooms; null after buttons and keys
function freeBox() { const p = padding(), W = P.W, H = P.H; return { l: p.left, t: p.top, r: Math.max(p.left + 40, W - p.right), b: Math.max(p.top + 40, H - p.bottom) }; }
/* the region or district that fills most of the visible map; the place under the pointer counts extra */
function areaInView(level) {
  const v = S.view, b = freeBox(), n = 9, votes = new Map(), add = (x, y, w) => { const q = map.unproject([x, y]), f = D[v].features.find(f => inFeature(q.lng, q.lat, f)); if (f) { const k = level === 'region' ? f.properties.region : f.properties.key; votes.set(k, (votes.get(k) || 0) + w); } };
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) add(b.l + (b.r - b.l) * (i + .5) / n, b.t + (b.b - b.t) * (k + .5) / n, 1);
  const m = lastPoint || [(b.l + b.r) / 2, (b.t + b.b) / 2]; add(m[0], m[1], n * n * (lastPoint ? 1 : .35));
  if (level === 'region') { const q = [13.405, 52.52], p = map.project(q); if (p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b && map.getZoom() > fitZoom.all + 1.6) votes.set('berlin', (votes.get('berlin') || 0) + n * n * .3); }   // Berlin is small but usually what is meant
  let best = null, bv = 0; votes.forEach((w, k) => { if (w > bv) { bv = w; best = k; } }); return best;
}
function onUserMoveEnd() {
  if (flying || picking || settling) return;
  const zm = map.getZoom(), st = stage(), was = S.region + '|' + S.district; peak = Math.max(peak, zm); dip = Math.min(dip, zm);
  const home = Math.max(fitZoom.region - 0.8, Math.min(fitZoom.all + 0.12, fitZoom.region - 0.2));   // one long gesture may pass both levels: at the end of the zoom range no further move would come
  if (st === 1 && goesIn(fitZoom.all + 1.25)) { const r = areaInView('region'); if (r) { setScope(r, null, { camera: false }); const k = zm > fitZoom.region + 1.6 && areaInView('district'); if (k) setScope(null, k, { camera: false }); } }
  else if (st === 2) {
    if (goesOut(home)) setScope(null, null);   // the overview is one composed picture: the map settles into it
    else if (goesIn(fitZoom.region + 1.6)) { const k = areaInView('district'); if (k) setScope(null, k, { camera: false }); }
    else { const r = areaInView('region'); if (r && r !== S.region) setScope(r, null, { camera: false }); }
  } else if (st === 3) {
    if (goesOut(home)) setScope(null, null);
    else if (goesOut(fitZoom.district - 1.3)) setScope(S.region, null, { camera: false });
    else { const k = areaInView('district'); if (k && k !== S.district) setScope(null, k, { camera: false, keepCard: true }); }
  }
  if (was === S.region + '|' + S.district) drawWords(true);
}

/* ------------------------------------------------------------------ locations (drawn by the map renderer, not as DOM nodes) */
const locById = new Map();
const reduceMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const isPin = l => stage() === 3 && l._d[S.view] === S.district;
const leadCat = l => l.cats.find(c => S.cats.has(c)) || l.cats[0];   // the service that was asked for, else the first
const siteOf = l => l && l._site && l._site.locs.includes(l) && shown(l) ? l._site : null;
const pinR = n => (n > 1 ? 10 : 6.5) - (small() ? 1 : 0);
function locFC() {
  const v = S.view; locById.clear(); S.locs.forEach((l, i) => { l._i = i; locById.set(l.id, l); });
  const sites = new Map();
  for (const l of visibleLocs()) {
    const k = l.lat.toFixed(5) + ',' + l.lng.toFixed(5); let s = sites.get(k);
    if (!s) sites.set(k, s = { key: k, lead: l, locs: [] });
    s.locs.push(l); l._site = s;
  }
  for (const s of sites.values()) { s.locs.sort((a, b) => a.name.localeCompare(b.name, 'de')); s.lead = s.locs[0]; for (const l of s.locs) l._site = s; }
  S.sites = sites;
  // the overview shows one dot per place: dots that would lie on each other are left out (the number says how many)
  S.dotW = P.W ? homeBox().w : 0; const kmPx = P.W ? S.dotW / 230 : 2, gap = (small() ? 6.4 : 7.6) / kmPx, kept = [];
  const ring = ringsOf(BLOB[S.view]);   // a dot on the edge of the red shape would read as a flaw
  for (const s of sites.values()) { const c = [s.lead.lng, s.lead.lat]; s.solo = !kept.some(k => km(k, c) < gap) && (s.lead._r[S.view] === 'berlin' || !inFeature(c[0], c[1], BLOB[S.view]) && kmLine(c, ring) >= gap * 0.75); if (s.solo) kept.push(c); }
  return fcOf([...sites.values()].map(s => { const l = s.lead;
    return { type: 'Feature', id: l._i, properties: { id: l.id, r: l._r[v], d: l._d[v], n: s.locs.length, o: s.solo }, geometry: { type: 'Point', coordinates: [l.lng, l.lat] } }; }));
}
/* overview and region are drawings: a dot that would sit on the line of the coast stands a little inside it */
function kmLine(p, rings) {                 // distance to the nearest line, in km
  const kx = 111.3 * Math.cos(p[1] * Math.PI / 180), ky = 111.3; let m = 1e9;
  for (const r of rings) for (let i = 1; i < r.length; i++) { const ax = (r[i - 1][0] - p[0]) * kx, ay = (r[i - 1][1] - p[1]) * ky, dx = (r[i][0] - r[i - 1][0]) * kx, dy = (r[i][1] - r[i - 1][1]) * ky, t = clamp(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1), 1), d = Math.hypot(ax + dx * t, ay + dy * t); if (d < m) m = d; }
  return m;
}
function dotFC() {
  const st = stage(), v = S.view, vl = visibleLocs(), n = r => vl.filter(l => l._r[v] === r).length; S.dots = []; if (!S.sites || st === 3 || st === 2 && n(S.region) > FEW()) return fcOf();
  const f = areaShape(), rings = ringsOf(f), px = !P.W ? 0.5 : st === 1 ? 230 / homeBox().w : 47000 / 512 / Math.pow(2, fitZoom.region || 8) * 0.52, need = (small() ? 5 : 7) * px, all = n('berlin') <= FEW();
  const ok = c => inFeature(c[0], c[1], f) && kmLine(c, rings) >= need;
  S.dots = [...S.sites.values()].filter(s => st === 1 ? s.solo && (all || s.lead._r[v] !== 'berlin') : s.lead._r[v] === S.region).map(s => { const c = [s.lead.lng, s.lead.lat];
    if (!ok(c) && !(st === 1 && s.lead._r[v] === 'berlin')) for (let d = 0.25, hit = null; d <= 4 && !hit; d += 0.25) for (let a = 0; a < 16 && !hit; a++) { const q = [c[0] + Math.cos(a * Math.PI / 8) * d * need / 67, c[1] + Math.sin(a * Math.PI / 8) * d * need / 111]; if (ok(q)) { hit = q; return { s, c: q }; } }
    return { s, c }; });
  if (st === 1) S.dots = S.dots.filter((d, i) => !S.dots.slice(0, i).some(o => km(o.c, d.c) < need * 0.9));
  return fcOf(S.dots.map(({ s, c }) => ({ type: 'Feature', properties: { id: s.lead.id }, geometry: { type: 'Point', coordinates: c } })));
}
function actFC() {
  const l = S.active, s = siteOf(l), n = s ? s.locs.length : 1;
  return fcOf(l && shown(l) ? [{ type: 'Feature', properties: { id: l.id, n: isPin(l) ? n : 1, r: isPin(l) ? pinR(n) : 4 }, geometry: { type: 'Point', coordinates: [l.lng, l.lat] } }] : []);
}
function setActive(l) { if (S.active === l) return; S.active = l; if (map.getSource('act')) map.getSource('act').setData(actFC()); }
function updateLocSource() { if (map.getSource('locs')) { map.getSource('locs').setData(locFC()); map.getSource('ovd').setData(dotFC()); } }
function updateLocLayers() {
  if (!map.getLayer('loc-ov')) return;
  const st = stage(), v = S.view, none = ['==', ['get', 'id'], '_'], inDist = ['==', ['get', 'd'], S.district || '_'], multi = ['>', ['get', 'n'], 1];
  // Berlin's 214 stand as one shape; single dots only where few enough to be read
  map.getSource('ovd').setData(dotFC()); map.setPaintProperty('loc-ov', 'circle-radius', st === 1 ? (small() ? 2.5 : 3.5) : small() ? 3 : 4.5);
  map.setFilter('loc-pins-in', st === 3 ? inDist : none); map.setFilter('loc-n', st === 3 ? ['all', inDist, multi] : none);
  calmPins(); map.getSource('act').setData(actFC());
}
function calmPins() {                      // while one location is open, the others step back
  const on = !!S.sticky, multi = ['>', ['get', 'n'], 1], p = (k, v) => map.getLayer('loc-pins-in') && map.setPaintProperty('loc-pins-in', k, v);
  p('circle-radius', on ? (small() ? 3.5 : 4.5) : ['case', multi, pinR(2), pinR(1)]); p('circle-stroke-width', small() || on ? 1.5 : 2);
  if (map.getLayer('loc-n')) map.setPaintProperty('loc-n', 'text-opacity', on ? 0 : ['case', ['boolean', ['feature-state', 'off'], false], 0, 1]);
}
function locAt(point, tol) {
  const fs = map.queryRenderedFeatures([[point.x - tol, point.y - tol], [point.x + tol, point.y + tol]], { layers: ['loc-act', 'loc-pins-in', 'loc-ov'] });
  let best = null, bd = 1e9;
  for (const f of fs) { const l = locById.get(f.properties.id); if (!l) continue; const p = map.project([l.lng, l.lat]), d = Math.hypot(p.x - point.x, p.y - point.y); if (d < bd) { bd = d; best = l; } }
  return best;
}
/* pins appear one after another when a district opens, from its middle outwards */
let dropT = [];
function dropPins(delay) {
  dropT.forEach(clearTimeout); dropT = []; map.removeFeatureState({ source: 'locs' });
  if (reduceMotion() || !map.getLayer('loc-pins-in')) return;
  const c = distIdx[S.view][S.district].properties.lp, far = l => Math.hypot(l.lng - c[0], (l.lat - c[1]) * 1.6);
  const ls = [...S.sites.values()].map(s => s.lead).filter(isPin).sort((a, b) => far(a) - far(b));
  for (const l of ls) map.setFeatureState({ source: 'locs', id: l._i }, { off: true });
  ls.forEach((l, i) => dropT.push(setTimeout(() => { if (map && map.getSource('locs')) map.setFeatureState({ source: 'locs', id: l._i }, { off: false }); }, delay + 320 * i / ls.length)));
}
/* ------------------------------------------------------------------ words on the map: real buttons in the page's own type
   Every word gets a free place measured in pixels: inside its area, off the pins, off other words, never cut by an edge.
   Places are found when the map stands still and carried along while it moves. */
let onMap = [];
const rect = (x, y, w, h) => ({ x, y, w, h }), meets = (a, b, g) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
const shortName = s => softHyphens(s).split(/ – |, | \/ | \(/)[0].replace(/^Berlin-(?=[A-Z])/, '');
function lines2(s) {                       // two lines of similar length; a break at a space beats one after a hyphen
  const cut = [...s.matchAll(/[-\s]/g)].map(m => [m.index + 1, m[0] === '-' ? 5 : 0]); if (!cut.length) return null; const worst = ([c, x]) => Math.max(c, s.length - c) + x, c = cut.reduce((a, b) => worst(b) < worst(a) ? b : a)[0]; return [s.slice(0, c).trim(), s.slice(c).trim()]; }
/* the free pixels of one area: a small bitmap with running sums, so a box is tested in one step */
const maskC = document.createElement('canvas');
function areaMask(f, clip, q) {
  const g = f.geometry, polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p.map(r => r.map(c => map.project(c))));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; polys.forEach(p => p[0].forEach(c => { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }));
  x0 = Math.max(x0, clip.x); y0 = Math.max(y0, clip.y); x1 = Math.min(x1, clip.x + clip.w); y1 = Math.min(y1, clip.y + clip.h); if (x1 - x0 < q * 3 || y1 - y0 < q * 3) return null;
  const w = Math.ceil((x1 - x0) / q), hh = Math.ceil((y1 - y0) / q); maskC.width = w; maskC.height = hh;
  const c = maskC.getContext('2d', { willReadFrequently: true }); c.setTransform(1 / q, 0, 0, 1 / q, -x0 / q, -y0 / q); c.beginPath();
  polys.forEach(p => p.forEach(r => { r.forEach((a, i) => i ? c.lineTo(a.x, a.y) : c.moveTo(a.x, a.y)); c.closePath(); })); c.fill('evenodd');
  const d = c.getImageData(0, 0, w, hh).data, sat = new Int32Array((w + 1) * (hh + 1)); let sum = 0, sx = 0, sy = 0;
  for (let y = 0; y < hh; y++) { let row = 0; for (let x = 0; x < w; x++) { const on = d[(y * w + x) * 4 + 3] > 200 ? 1 : 0; row += on; if (on) { sum++; sx += x; sy += y; } sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row; } }
  return { x0, y0, q, w, h: hh, sat, n: sum, cx: x0 + sx / sum * q, cy: y0 + sy / sum * q };
}
function findSpot(m, bw, bh, cx, cy, block, gap) {   // the place nearest to cx,cy where a box of bw × bh lies wholly inside
  const q = m.q, w = Math.ceil(bw / q), hh = Math.ceil(bh / q), W1 = m.w + 1; let best = null, bd = 1e9; if (w > m.w || hh > m.h) return null;
  for (let y = 0; y + hh <= m.h; y++) for (let x = 0; x + w <= m.w; x++) {
    const px = m.x0 + x * q, py = m.y0 + y * q, d = Math.hypot(px + bw / 2 - cx, (py + bh / 2 - cy) * 1.15); if (d >= bd) continue;
    if (m.sat[(y + hh) * W1 + x + w] - m.sat[y * W1 + x + w] - m.sat[(y + hh) * W1 + x] + m.sat[y * W1 + x] < w * hh) continue;
    const r = rect(px, py, bw, bh); if (block && block.some(o => meets(r, o, gap || 0))) continue; best = r; bd = d;
  }
  return best;
}
const atPx = (el, x, y) => { onMap.push({ el, ll: map.unproject([x, y]), x, y }); $('#ann').append(el); };
function placeWords() {
  for (const w of onMap) { const p = map.project(w.ll); w.el.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px)`; if (w.to) w.el.style.width = Math.max(0, map.project(w.to).x - p.x) + 'px'; }
  drawConnector();
}
let wordsOnce = '';
function drawWords(fresh) {
  if (!map || !map.getSource('locs') || flying || !P.W) return;
  const box = $('#ann'); keepFocus(box, () => { box.textContent = ''; onMap = []; [callouts, areaWords, pinWords][stage() - 1](); });
  placeWords();
  if (fresh && !reduceMotion()) { box.classList.remove('enter'); void box.offsetWidth; box.classList.add('enter'); }
}
const clipBox = () => { const g = small() ? 6 : 14, l = isCol() ? P.m + P.col + 24 : g, t = isCol() ? P.top + g : mastBottom() + 4, b = P.H - (isCol() ? (P.short ? 6 : 40) : (sheet.active ? Math.min(sheet.px, P.H * 0.62) : 0) + 6); return rect(l, t, P.W - g - l, b - t); };

/* stage 1: three figures on one axis; each stands on a rule that runs on into its region and ends on its edge.
   The heavy start of the rule is its share of all locations, measured with the same unit for all three. */
const ringsOf = f => f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.map(p => p[0]);
const leftEdge = (() => {                    // west edge of the drawing for every hundredth of its height
  const y0 = mercY(BB[3]), y1 = mercY(BB[1]), o = new Array(101).fill(1);
  for (const p of ringsOf(OV.pol.outline)) for (let i = 1; i < p.length; i++) { const a = p[i - 1], c = p[i], n = 6;
    for (let k = 0; k <= n; k++) { const x = a[0] + (c[0] - a[0]) * k / n, y = (mercY(a[1] + (c[1] - a[1]) * k / n) - y0) / (y1 - y0), j = clamp(0, Math.round(y * 100), 100); o[j] = Math.min(o[j], (x - BB[0]) / (BB[2] - BB[0])); } }
  return o;
})();
const WEST = leftEdge.indexOf(Math.min(...leftEdge)) / 100;   // height of the westernmost tip: Brandenburg's rule meets it
function enters(f, lat) {                    // where a line running east at this latitude first meets the area
  let x = null; for (const p of ringsOf(f)) for (let i = 1; i < p.length; i++) { const a = p[i - 1], c = p[i]; if ((a[1] > lat) === (c[1] > lat)) continue; const q = a[0] + (c[0] - a[0]) * (lat - a[1]) / (c[1] - a[1]); if (x == null || q < x) x = q; } return x;
}
const NW = 620, NT = -0.05;                  // weight and tracking of the figures
/* On compact pages the text would run into that tip. The rule then goes a little higher, still to Brandenburg's own north-western shore:
   the height nearest to 0.505 at which the words are clear of the land and the end is well away from Vorpommern. */
function brandenburgAt(v, p0, w, hgt, ax, wide, high) {
  const f = OV[v].regions.features.find(f => f.properties.key === 'brandenburg'), other = ringsOf(OV[v].regions.features.find(f => f.properties.key === 'vorpommern')).map(q => q.map(c => map.project(c)));
  const far = (x, y) => { let m = 1e9; for (const q of other) for (let i = 1; i < q.length; i++) { const a = q[i - 1], dx = q[i].x - a.x, dy = q[i].y - a.y, t = clamp(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 1); m = Math.min(m, Math.hypot(a.x + dx * t - x, a.y + dy * t - y)); } return m; };
  const shore = t => p0.x + leftEdge[clamp(0, Math.round(t * 100), 100)] * w, clear = t => { for (let u = t - high / hgt; u < t; u += 0.01) { const y = (t - u) * hgt, need = wide.find(([to]) => y <= to); if (need && shore(u) < ax + need[1] + 8) return false; } return true; };
  const list = []; for (let t = 0.48; t <= WEST + 0.001; t += 0.005) list.push(t); list.sort((a, b) => Math.abs(a - 0.505) - Math.abs(b - 0.505));
  for (const t of list) { const y = p0.y + t * hgt, lat = map.unproject([0, y]).lat, x = enters(f, lat); if (x == null) continue; const e = map.project([x, lat]).x; if (e - ax >= 40 && far(e, y) >= 24 && clear(t)) return t; }
  return null;
}
function callouts() {
  const v = S.view, hb = homeBox(true), b = BB, p0 = map.project([b[0], b[3]]), p1 = map.project([b[2], b[1]]), w = p1.x - p0.x, hgt = p1.y - p0.y, k = w / hb.w, ax = p0.x - (hb.x - hb.ax) * k, slim = small();
  const vl = visibleLocs(), n = r => vl.filter(l => l._r[v] === r).length, total = Math.max(1, vl.length), most = Math.max(1, ...REGIONS.map(n)), pad = slim ? 8 : 12;
  const nm = slim ? 14 : P.short || hgt < 620 ? 16 : 20, nameW = textWidth(REGION_NAME.brandenburg, nm, 600, -0.01), figW = textWidth(String(n('brandenburg')), 36, NW, NT);
  // little height: figure and name share one line; where that would run into the land, the name goes on top
  const low = hgt < 440, at = row => brandenburgAt(v, p0, w, hgt, ax, row ? [[44, figW + 8 + nameW]] : [[36, figW], [64, nameW]], row ? 44 : 64), tRow = low ? at(true) : null, tUp = slim && !low || low && tRow == null ? at(false) : null, tight = low && (tRow != null || tUp == null), up = !tight && (slim || low);
  const AT = slim || low ? {   // tight: name and figure on one line
     vorpommern: 0.235, brandenburg: tRow != null ? tRow : tUp != null ? tUp : WEST, berlin: 0.785 } : { vorpommern: 0.275, brandenburg: WEST, berlin: 0.8 }, em = textWidth('214', 100, NW, NT) / 100;
  let big = Math.min(w * 0.34, 176);        // as large as the white space beside the drawing allows
  if (tight) big = Math.min(big, ((AT.berlin - AT.brandenburg) * hgt - 24) / 0.76); else if (!slim) big = Math.min(big, ((AT.berlin - AT.brandenburg) * hgt - pad * 2 - 25 - 32) / 0.76);   // clear of the name above
  for (; big > 34; big -= 2) { const top = Math.floor((AT.berlin - big * 0.76 / hgt) * 100) - (slim && hgt > 420 ? 0 : 3), edge = Math.min(...leftEdge.slice(Math.max(0, top), Math.round(AT.berlin * 100))); if (ax + big * em + (tight ? 56 : slim ? 8 : 32) < p0.x + edge * w) break; }
  const tb = $('#stitle').getBoundingClientRect(), rb = root.getBoundingClientRect(), floor = isCol() && tb.right - rb.left > ax ? tb.bottom - rb.top + 8 : isCol() ? P.top : mastBottom();
  const rows = ['vorpommern', 'brandenburg', 'berlin'].map(r => {
    const f = r === 'berlin' ? BLOB[v] : OV[v].regions.features.find(f => f.properties.key === r), y = Math.round(p0.y + AT[r] * hgt), lat = map.unproject([0, y]).lat, x = enters(f, lat);
    return { r, c: n(r), y, end: map.project([x == null ? f.properties.bbox[0] : x, lat]).x }; });
  const unit = Math.min(P.col, ...rows.filter(o => o.c).map(o => (o.end - ax - 16) * total / o.c));   // px for all locations together
  for (const { r, c, y, end } of rows) {
    const cap = r === 'berlin' ? big : tight ? Math.min(big * 0.5, 36) : Math.min(big * 0.5, ((AT.brandenburg - AT.vorpommern) * hgt - nm * 1.3 - pad * 2 - 8) / 0.76, r === 'vorpommern' ? (y - floor - pad * 2 - (slim ? nm * 1.25 : 0)) / 0.76 : 999), least = slim || tight ? 28 : 36, s = Math.round(clamp(least, big * Math.sqrt(c / most), Math.max(least, cap))), nh = Math.round(s * 0.76);
    const line = h('div', { class: 'lead', 'aria-hidden': 'true' }, c ? h('i', { style: `width:${Math.max(4, c / total * unit).toFixed(1)}px` }) : null, h('b'));
    atPx(line, ax, y); onMap[onMap.length - 1].to = map.unproject([end, y]);
    const wNum = textWidth(String(c), s, NW, NT), wName = textWidth(REGION_NAME[r], nm, 600, -0.01), bw = (tight ? wNum + 8 + wName : Math.max(44, wNum, wName)) + 12, bh = tight ? Math.max(44, nh + 16) : nh + pad * (up ? 1 : 2) + nm * 1.25 + (up ? 4 : 0);   // on phones the name stands above the figure: below the rule the land begins
    const btn = h('button', { class: 'co' + (tight ? ' row' : up ? ' up' : ''), 'data-k': 'w-' + r, 'data-a': r, style: `width:${Math.ceil(bw)}px;height:${Math.ceil(bh)}px`, onclick: () => openArea(r, null) },
      h('span', { class: 'n' + (c ? '' : ' zero'), style: `font-size:${s}px;height:${nh}px` }, String(c)), h('span', { class: 'sr' }, c === 1 ? ' Standort in ' : ' Standorte in '), h('span', { class: 'nm', style: `font-size:${nm}px` }, REGION_NAME[r]));
    hoverable(btn, { kind: 'region', key: r }); atPx(btn, ax, Math.round(tight || up ? y - bh : y - nh - pad));
  }
}
/* opened on the map: the place's name is the new headline, so the keyboard and the reader continue there */
function openArea(region, district) { setScope(region, district); $('#stitle').focus({ preventScroll: true }); }
function hoverable(el, a) { el.addEventListener('mouseenter', () => { if (!touchMode) setHover(a); }); el.addEventListener('mouseleave', clearHover); el.addEventListener('focus', () => { if (el.matches(':focus-visible')) setHover(a); }); el.addEventListener('blur', clearHover); }

/* stage 2: every district shows its number, set in a size that follows the number; the name stands under it where it fits */
const uiRects = () => ['#home', '#ctl'].map(q => { const e = $(q); return e.offsetWidth ? rect(e.offsetLeft - 8, e.offsetTop - 8, e.offsetWidth + 16, e.offsetHeight + 16) : null; }).filter(Boolean);   // corners that are taken
function areaWords() {
  const v = S.view, clip = clipBox(), slim = small(), q = slim ? 2 : 4, vl = visibleLocs().filter(l => l._r[v] === S.region), cnt = k => vl.filter(l => l._d[v] === k).length;
  const fs = D[v].features.filter(f => f.properties.region === S.region), most = Math.max(1, ...fs.map(f => cnt(f.properties.key)));
  const dots = S.dots.length ? S.dots.map(d => { const p = map.project(d.c), r = slim ? 4 : 6; return rect(p.x - r, p.y - r, 2 * r, 2 * r); }) : [];
  const top = slim ? 28 : clamp(36, P.W * 0.036, 64), low = slim ? 16 : 20, ns = slim ? 12 : P.W > 1700 ? 16 : 14, block = uiRects();
  const items = fs.map(f => ({ f, m: areaMask(FINE.d[v][f.properties.key], clip, q), n: cnt(f.properties.key) })).filter(x => x.m && x.m.n).sort((a, b) => a.m.n - b.m.n), near = block.concat(dots);
  for (const x of items) { const p = map.project(x.f.properties.lp), inClip = p.x > clip.x && p.x < clip.x + clip.w && p.y > clip.y && p.y < clip.y + clip.h; x.cx = inClip ? p.x : x.m.cx; x.cy = inClip ? p.y : x.m.cy; const name = shortName(x.f.properties.name), two = lines2(name); x.forms = [[name]].concat(two ? [two] : []); }
  /* figure and name lie wholly inside their own area and off its dots; without room for the name the figure stands alone (the list has the name) */
  const fit = (x, s, ls, px, py) => { const bw = Math.max(textWidth(String(x.n), s, NW, -0.04), ...ls.map(t => textWidth(t, ns, 500, 0))) + px, bh = s * 0.76 + (ls.length ? 4 + ls.length * ns * 1.2 : 0) + py, r = findSpot(x.m, bw, bh, x.cx, x.cy, near, 2); return r && { s, ls, r }; };
  const wide = slim ? [4, 4] : [12, 8], lay = g => items.map(x => { const s = x.n ? Math.max(low, top * g * Math.sqrt(x.n / most)) : low; let hit = null;
    for (const p of [wide, [2, 2]]) for (const ls of x.forms) if (hit = hit || fit(x, s, ls, ...p)) break;
    for (const [z, p] of [[s, [4, 4]], [s * 0.8, [4, 4]], [low, [2, 2]], [14, [0, 0]]]) hit = hit || fit(x, z, [], ...p); return hit; });
  /* one scale for all figures, so equal numbers look equal: as large as still leaves room for most names */
  let hits = null, bs = -1; for (const g of [1, 0.88, 0.76]) { const l = lay(g), c = l.reduce((a, t) => a + (t ? t.ls.length ? 1 : 0 : -1), 0) + g * 4; if (c > bs) { bs = c; hits = l; } }
  for (const [i, { f, m, n }] of items.entries()) {
    let hit = hits[i];
    if (!hit) { if (dots.length) continue; const bw = textWidth(String(n), 14, NW, -0.04), bh = 11; hit = { s: 14, ls: [], r: rect(m.cx - bw / 2, m.cy - bh / 2, bw, bh) }; }
    block.push(hit.r); const { s, ls, r } = hit, W = Math.max(r.w, slim ? 44 : 32), H = Math.max(r.h, slim ? 44 : 32);
    const btn = h('button', { class: 'aw', 'data-k': 'w-' + f.properties.key, 'data-a': f.properties.key, 'data-name': ls.length ? null : '1', style: `width:${Math.ceil(W)}px;height:${Math.ceil(H)}px`, onclick: () => openArea(null, f.properties.key) },
      h('span', { class: 'n' + (n ? '' : ' zero'), style: `font-size:${s.toFixed(1)}px` }, String(n)), h('span', { class: 'sr' }, (n === 1 ? ' Standort in ' : ' Standorte in ') + (ls.length ? '' : f.properties.name)), ls.length ? h('span', { class: 'nm', style: `font-size:${ns}px` }, ls[0], ls[1] ? h('br') : null, ls[1] || null) : null);
    hoverable(btn, { kind: 'district', key: f.properties.key }); atPx(btn, r.x + r.w / 2 - Math.ceil(W) / 2, r.y + r.h / 2 - Math.ceil(H) / 2);
  }
  block.push(rect(P.W - P.m + 12, 0, P.m, P.H));
  if (!slim) for (const r of REGIONS) if (r !== S.region) { const m = areaMask(FINE.r[v][r], clip, 8), t = REGION_NAME[r], w = textWidth(t, 16, 560, 0) + 24; if (!m) continue;
    const c = map.project(regIdx[v][S.region].properties.lp), s = findSpot(m, w + 24, 56, c.x + clip.w, c.y + (r === 'vorpommern' ? -clip.h : clip.h * 0.3), block, 10); if (!s) continue; block.push(s);
    atPx(h('button', { class: 'nb', 'data-k': 'w-' + r, onclick: () => openArea(r, null) }, t), s.x + s.w / 2 - w / 2, s.y + 10); }
}

/* stage 3: a few names of quarters for orientation, the neighbours outside, and names beside pins that have room */
let placeKey = '';
function quarters() {                      // the names people know; close up also the small quarters from the tiles
  const f = distIdx[S.view][S.district], out = new Map();
  for (const p of D.places) if (inFeature(p.c[0], p.c[1], f) && p.n !== f.properties.name && p.n !== 'Berlin') out.set(p.n, { name: p.n, c: p.c, k: 90 - p.t });
  if (Tiles.ok && map.getSource('osm') && map.getZoom() > fitZoom.district + 0.9) for (const p of map.querySourceFeatures('osm', { sourceLayer: 'places' })) {
    const a = p.properties, c = p.geometry.coordinates; if (a.name && a.kind !== 'country' && !out.has(a.name) && a.name !== f.properties.name && a.name !== 'Berlin' && inFeature(c[0], c[1], f)) out.set(a.name, { name: a.name, c, k: (a.population_rank || 0) - (a.min_zoom || 0) });
  }
  return [...out.values()].sort((a, b) => b.k - a.k || a.name.localeCompare(b.name, 'de'));
}
function pinWords() {
  const v = S.view, clip = clipBox(), slim = small(), f = distIdx[v][S.district], mask = areaMask(areaShape(), clip, 4), within = r => { if (!mask) return true; const q = 4, x = Math.floor((r.x - mask.x0) / q), y = Math.floor((r.y - mask.y0) / q), w = Math.ceil(r.w / q), hh = Math.ceil(r.h / q), W1 = mask.w + 1; return x >= 0 && y >= 0 && x + w <= mask.w && y + hh <= mask.h && mask.sat[(y + hh) * W1 + x + w] - mask.sat[y * W1 + x + w] - mask.sat[(y + hh) * W1 + x] + mask.sat[y * W1 + x] >= w * hh; }, sites = [...S.sites.values()].filter(s => s.lead._d[v] === S.district), fs = slim ? 12 : 14;
  const inC = r => r.x >= clip.x && r.y >= clip.y && r.x + r.w <= clip.x + clip.w && r.y + r.h <= clip.y + clip.h;
  const pts = sites.map(s => { const p = map.project([s.lead.lng, s.lead.lat]), r = pinR(s.locs.length) + 2; return { s, p, r, box: rect(p.x - r, p.y - r, 2 * r, 2 * r) }; }), pins = pts.map(t => t.box), block = uiRects(), wire = connPath();
  if (wire) wire.pts.slice(1).forEach(([x, y], i) => { const [a, b] = wire.pts[i]; block.push(rect(Math.min(a, x) - 2, Math.min(b, y) - 2, Math.abs(x - a) + 4, Math.abs(y - b) + 4)); });
  const beside = (t, text, weight, wrap, gap, extra) => {
    const one = textWidth(text, fs, weight, 0), two = one > wrap ? lines2(text) : null, ls = two || [text], lw = ls.map(l => textWidth(l, fs, weight, 0) + 2), w = Math.max(...lw), hh = ls.length * fs * 1.2, g = t.r + (extra || 0) + 5;
    for (const [x, y, al] of [[t.p.x + g, t.p.y - hh / 2, 'left'], [t.p.x - g - w, t.p.y - hh / 2, 'right'], [t.p.x - w / 2, t.p.y + g - 1, 'center'], [t.p.x - w / 2, t.p.y - g - hh + 1, 'center']]) {
      const r = rect(x, y, w, hh); const rows = lw.map((v, i) => rect(al === 'left' ? x : al === 'right' ? x + w - v : x + (w - v) / 2, y + i * fs * 1.2, v, fs * 1.2));   // a short second line leaves room for a pin
      if (inC(r) && within(r) && !pins.some(o => o !== t.box && rows.some(q => meets(q, o, 3))) && !block.some(o => meets(r, o, gap))) return { r, ls, al }; } return null; };
  const put = (hit, cls, open) => { block.push(hit.r); const el = h(open ? 'button' : 'span', { class: cls, style: `width:${Math.ceil(hit.r.w)}px;font-size:${fs}px;text-align:${hit.al || 'center'}`, 'aria-hidden': open ? 'true' : null, tabindex: open ? '-1' : null, onclick: open }, hit.ls[0], hit.ls[1] ? h('br') : null, hit.ls[1] || null); atPx(el, hit.r.x, hit.r.y); return el; };
  const siteName = s => s.locs.length > 1 ? s.lead.street || s.lead.name : s.lead.name;
  const act = S.sticky && siteOf(S.sticky), ta = act && pts.find(t => t.s === act);
  if (ta) { ta.box = Object.assign(ta.box, rect(ta.box.x - 6, ta.box.y - 6, ta.box.w + 12, ta.box.h + 12)); const hit = beside(ta, siteName(act), 600, 170, 2, 6) || beside(ta, siteName(act), 600, 60, 2, 6); if (hit) put(hit, 'pw on', () => openCard(act.lead, true)); }
  // quarters: near their place, moved a little when a pin stands there
  const qs = quarters(); placeKey = qs.map(q => q.name).join(); let left = slim ? 5 : 9;
  for (const q of qs) { if (!left) break; const p = map.project(q.c), name = q.name, w = textWidth(name, fs, 500, 0) + 2, hh = fs * 1.2;
    for (const [dx, dy] of [[0, 0], [0, -16], [0, 16], [-14, 0], [14, 0], [-28, 0], [28, 0], [0, -30], [0, 30]]) { const r = rect(p.x - w / 2 + dx, p.y - hh / 2 + dy, w, hh); if (inC(r) && within(r) && !pins.some(o => meets(r, o, 2)) && !block.some(o => meets(r, o, slim ? 14 : 22))) { put({ r, ls: [name] }, 'qw'); left--; break; } } }
  const c = map.project(f.properties.lp);
  if (!slim && map.getZoom() < fitZoom.district + 0.8) for (const g of D[v].features) if (g !== f && (g.properties.region === S.region || S.region !== 'berlin')) { const m = areaMask(FINE.d[v][g.properties.key], clip, 8); if (!m) continue; const t = shortName(g.properties.name), w = textWidth(t, 14, 500, 0) + 2, s = findSpot(m, w + 28, 44, c.x, c.y, block, 8); if (!s) continue;
    const r = rect(s.x + 14, s.y + 13, w, 18); block.push(r); atPx(h('button', { class: 'nb s', 'data-k': 'w-' + g.properties.key, onclick: () => openArea(null, g.properties.key) }, t), r.x, r.y); }
  // the loneliest pins first: they have the most room
  const near = t => pts.reduce((m, o) => o === t ? m : Math.min(m, Math.hypot(o.p.x - t.p.x, o.p.y - t.p.y)), 1e9);
  if (!S.sticky) pts.map(t => [near(t), t]).sort((a, b) => b[0] - a[0]).forEach(([, t]) => { if (t.s === act) return; const hit = beside(t, siteName(t.s), 560, slim ? 92 : 150, slim ? 10 : 12); if (hit) put(hit, 'pw', () => openCard(t.s.lead, true)).dataset.l = t.s.lead.id; });
}

/* the chosen location is tied to its text: the rule under the headline runs on to the pin, round the other pins */
function connPath() {
  const l = S.sticky; if (!l || !isCol() || P.short || stage() !== 3 || flying || !siteOf(l)) return null;
  const p = map.project([l.lng, l.lat]), y = $('#side').offsetTop + $('#panel').offsetTop + $('#card').offsetTop + $('#chead').offsetHeight - 1, x0 = P.m + P.col, r = pinR(siteOf(l).locs.length) + 8;
  if (p.x < x0 + 32 || p.x > P.W || p.y < P.top || p.y > P.H) return null;
  if (Math.abs(p.y - y) < r + 2) return { x0, y, p, r, pts: [[x0, y], [p.x - r, y]] };
  const v = S.view, pins = [...S.sites.values()].filter(s => s.lead._d[v] === S.district && s !== siteOf(l)).map(s => map.project([s.lead.lng, s.lead.lat]));
  const ways = [[[x0, y], [p.x, y], [p.x, p.y > y ? p.y - r : p.y + r]]];
  for (let x = p.x - r - 16; x > x0 + 24; x -= 12) ways.push([[x0, y], [x, y], [x, p.y], [p.x - r, p.y]]);
  const cost = w => { let c = w.length > 3 ? 1 : 0; for (const o of pins) for (let i = 1; i < w.length; i++) { const [ax, ay] = w[i - 1], [bx, by] = w[i], dx = Math.max(Math.min(ax, bx) - o.x, 0, o.x - Math.max(ax, bx)), dy = Math.max(Math.min(ay, by) - o.y, 0, o.y - Math.max(ay, by)); const d = Math.hypot(dx, dy); if (d < 12) { c += d < 7 ? 100 : 10; break; } } return c; };
  let best = ways[0], bc = 1e9; for (const w of ways) { const c = cost(w); if (c < bc) { bc = c; best = w; } }
  return { x0, y, p, r, pts: best };
}
function drawConnector() {
  const w = connPath(); let c = $('.conn'); if (!w) { if (c) c.remove(); return; }
  if (!c) { c = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); c.setAttribute('class', 'conn'); c.setAttribute('aria-hidden', 'true'); c.append(document.createElementNS('http://www.w3.org/2000/svg', 'path')); $('#ann').prepend(c); }
  const P0 = w.pts.map(([x, y]) => [Math.round(x) + .5, Math.round(y) + .5]); let d = 'M' + P0[0];
  for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i], n = P0[i + 1]; if (!n) { d += 'L' + b; break; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(n[0] - b[0], n[1] - b[1]), q = Math.min(12, la / 2, lb / 2), to = (p, l) => [b[0] + (p[0] - b[0]) / l * q, b[1] + (p[1] - b[1]) / l * q]; d += 'L' + to(a, la || 1) + 'Q' + b + ' ' + to(n, lb || 1); }
  c.firstChild.setAttribute('d', d);
}

/* a small locator, as beside a newspaper map: where the open area lies; it leads back to the whole */
const LOC = (() => { const y0 = mercY(BB[3]), k = 100 / (BB[2] - BB[0]), pt = c => ((c[0] - BB[0]) * k).toFixed(1) + ' ' + ((mercY(c[1]) - y0) * k).toFixed(1), path = f => ringsOf(f).map(r => 'M' + r.map(pt).join('L') + 'Z').join('');
  return { edge: path(OV.pol.outline), path, pt }; })();
function drawLocator() {
  const v = S.view, a = S.district ? distIdx[v][S.district] : S.region ? OV[v].regions.features.find(f => f.properties.key === S.region) : null; if (!a) return;
  const b = a.properties.bbox, tiny = (b[2] - b[0]) < 0.42, c = LOC.pt(a.properties.lp).split(' ');
  $('#home').innerHTML = `<svg viewBox="-3 -3 106 146" fill="none" aria-hidden="true"><path d="${LOC.edge}" fill="${LAND}" stroke="#8f8a87" stroke-width="1" vector-effect="non-scaling-stroke"/>${tiny ? `<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="${INK}"/>` : `<path d="${LOC.path(a.properties.region ? FINE.d[v][S.district] : a)}" fill="${INK}"/>`}</svg>`;
}

/* ------------------------------------------------------------------ hover on areas and pins */
let hov = null, hovId = null;
const tip = $('#tip');
const markWords = (key, on) => root.querySelectorAll(`[data-a="${CSS.escape(key)}"],[data-k="d-${CSS.escape(key)}"]`).forEach(e => e.classList.toggle('hot', on));
function clearHover() { if (hov) { if (map.getSource(hov.source)) for (const src of [hov.source, hov.source + '-b']) if (map.getSource(src)) map.setFeatureState({ source: src, id: hov.id }, { hover: false }); markWords(hov.key, false); } hov = null; tip.classList.remove('on'); map.getCanvas().style.cursor = ''; }
function setHover(a) {
  if (hov && hov.key === a.key && hov.kind === a.kind) return; clearHover();
  const f = a.kind === 'region' ? OV[S.view].regions.features.find(f => f.properties.key === a.key) : distIdx[S.view][a.key], source = a.kind === 'region' ? 'ov-' + S.view : S.view;
  hov = { source, id: f.id, key: a.key, kind: a.kind }; if (a.kind === 'district' || stage() === 1) { map.setFeatureState({ source, id: f.id }, { hover: true }); if (a.key === 'berlin' && stage() === 1) map.setFeatureState({ source: source + '-b', id: f.id }, { hover: true }); } markWords(a.key, true);
}
function areaAt(point) {
  const v = S.view, st = stage(), fs = map.queryRenderedFeatures(point, { layers: [v + '-d-fill'] }); if (!fs.length) return null;
  const p = fs[0].properties; return st === 1 || (st === 2 && p.region !== S.region) ? { kind: 'region', key: p.region } : { kind: 'district', key: p.key, name: p.name };
}
function countFor(a) { const v = S.view; return visibleLocs().filter(l => a.kind === 'region' ? l._r[v] === a.key : l._d[v] === a.key).length; }
function showTip(html, x, y) { tip.innerHTML = html; const w = tip.offsetWidth; tip.style.left = clamp(8, x + 14, P.W - w - 12) + 'px'; tip.style.top = clamp(8, y + 16, P.H - 50) + 'px'; tip.classList.add('on'); }
const onWord = e => { const t = e.originalEvent && e.originalEvent.target; return !!(t && t.closest && t.closest('.co,.aw,.nb,.pw')); };   // words lie inside the map, so wheel and drag go through them; not '.ann button': the word that was clicked may already be gone from the page
function onMapMove(e) {
  if (touchMode || flying || picking || onWord(e)) return;
  const hl = locAt(e.point, 5);
  if (hl) { clearHover(); map.getCanvas().style.cursor = 'pointer'; hovId = hl.id; const s = siteOf(hl); setActive(hl);
    showTip(esc(s && s.locs.length > 1 ? hl.street || hl.name : hl.name) + '<small>' + esc(s && s.locs.length > 1 ? s.locs.length + ' Dienste' : catName(leadCat(hl))) + '</small>', e.point.x, e.point.y); return; }
  if (hovId) { hovId = null; setActive(S.sticky); tip.classList.remove('on'); }
  const a = areaAt(e.point);
  if (!a || (a.kind === 'district' && a.key === S.district)) { clearHover(); return; }
  setHover(a); map.getCanvas().style.cursor = 'pointer';
  const w = root.querySelector(`#ann [data-a="${CSS.escape(a.key)}"]`);   // the name is shown only where the map does not say it already
  if (stage() === 1 || (w && !w.dataset.name)) tip.classList.remove('on'); else showTip(esc(a.kind === 'region' ? REGION_NAME[a.key] : a.name) + '<small>' + plural(countFor(a), 'Standort', 'Standorte') + '</small>', e.point.x, e.point.y);
}
function onMapClick(e) {
  if (picking) { pickDone(e.lngLat); return; }
  if (onWord(e)) return;                   // the word answers itself
  const hl = locAt(e.point, touchMode ? 16 : 6), st = stage();
  if (hl && (st === 3 || (st === 2 && !touchMode) || (st === 1 && !touchMode && hl._r[S.view] !== 'berlin'))) { tip.classList.remove('on'); if (st === 3 && isPin(hl)) openCard(hl, true); else focusLocation(hl); return; }   // a click opens what the pointer showed
  const a = areaAt(e.point);
  if (S.sticky && a && a.key === S.district) { closeCard(true); return; }
  if (!a) return;
  if (a.kind === 'region') openArea(a.key, null); else if (a.key !== S.district) openArea(null, a.key);
}
/* ------------------------------------------------------------------ a location: an article in the column, or in the sheet on phones */
const card = $('#card');
let cardLoc = null, touchMode = false, cardFrom = null;
const addrLine = l => [l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function routeHref(l) {   // the address alone finds the place most reliably; demo entries use their coordinates
  const a = addrLine(l);
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l.demo || !l.street ? l.lat + ',' + l.lng : a);   // without a street, the pin itself
}
const telHref = l => 'tel:' + l.phone.replace(/[^\d+]/g, '');
const webName = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
function openCard(loc, picked, back) {
  const prev = S.sticky, site = siteOf(loc), many = site && site.locs.length > 1, c = $('#cbody'), head = $('#chead');
  if (!prev) { S.back = back || null; const a = activeEl(); cardFrom = a && a.dataset && a.dataset.k || null; P.before = isCol() ? null : sheet.index; }
  S.sticky = cardLoc = loc; root.dataset.art = '1';
  const title = many ? loc.street || loc.name : loc.name, place = [loc.zip, loc.city].filter(Boolean).join(' '), sub = many ? place : addrLine(loc);
  const label = S.back ? 'Zurück zur Liste' : scopeName();
  head.innerHTML = `<div class="crumb"><button class="back" data-k="cback">${ICON.back}<span>${esc(label)}</span></button></div><button class="x" aria-label="Schließen">${ICON.x}</button>
    <p class="kick">${many ? site.locs.length + ' Dienste an dieser Adresse' : esc(loc.cats.map(catName).join(', '))}</p><h2 id="cardt" tabindex="-1">${esc(title)}<i>.</i></h2>
    <p class="where">${esc(sub)}${loc.extra ? '<br>' + esc(loc.extra) : ''}</p>`;
  const phone = !many && loc.phone, dl = [];
  if (!many) {
    if (loc.hours) dl.push(['Sprechzeiten', esc(loc.hours)]);
    if (loc.phone) dl.push(['Telefon', `<a href="${telHref(loc)}">${esc(loc.phone)}</a>`]);
    if (loc.email) dl.push(['E-Mail', `<a href="mailto:${esc(loc.email)}">${esc(loc.email).replace('@', '<wbr>@')}</a>`]);
    if (loc.web) dl.push(['Internet', `<a href="${esc(loc.web)}" target="_blank" rel="noopener">${esc(webName(loc.web))}</a>`]);
  }
  c.innerHTML = `<div class="acts"><a class="btnr" href="${routeHref(loc)}" target="_blank" rel="noopener">Route planen<span class="sr"> (öffnet Google Maps)</span></a>${phone ? `<a class="btno" href="${telHref(loc)}">Anrufen</a>` : ''}</div>` +
    (many ? `<ul class="svc">${site.locs.map(l => `<li${picked && l === loc ? ' class="on"' : ''}><b>${esc(l.name)}</b><small>${esc(l.cats.map(catName).join(', '))}</small>${l.hours ? `<small>${esc(l.hours)}</small>` : ''}<span class="lk">${[l.phone && `<a href="${telHref(l)}">${esc(l.phone)}</a>`, l.email && `<a href="mailto:${esc(l.email)}">E-Mail</a>`, l.web && `<a href="${esc(l.web)}" target="_blank" rel="noopener">Internet</a>`].filter(Boolean).join('')}</span></li>`).join('')}</ul>`
      : `<dl>${dl.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>${loc.desc ? `<p class="desc">${esc(loc.desc)}</p>` : ''}`);
  const near = [...S.sites.values()].filter(s => s !== site).map(s => [km([loc.lng, loc.lat], [s.lead.lng, s.lead.lat]), s]).sort((a, b) => a[0] - b[0]).slice(0, 3);
  if (near.length) c.append(h('h3', { class: 'sh' }, 'In der Nähe'), ...near.map(([d, s]) => h('button', { class: 'lr km', 'data-k': 'n-' + s.lead.id, onclick: () => s.lead._d[S.view] === S.district ? openCard(s.lead, true) : focusLocation(s.lead) },
    h('span', { class: 't' }, h('b', {}, s.locs.length > 1 ? s.lead.street || s.lead.name : s.lead.name), h('small', {}, s.locs.length > 1 ? s.locs.length + ' Dienste' : catName(leadCat(s.lead)))), h('span', { class: 'd' }, kmText(d)))));
  if (loc.demo) c.append(h('p', { class: 'note' }, 'Beispieldaten, kein echter Standort'));
  head.querySelector('.x').onclick = head.querySelector('.back').onclick = () => closeCard(true);
  card.inert = false; for (const e of ['#hold', '#body'].concat(isCol() ? '#mast' : [])) $(e).inert = true;
  c.scrollTop = 0; fitArticle(); setActive(loc); renderHead(); calmPins();
  moveSheet('fit');
  requestAnimationFrame(() => { const t = $('#cardt'); if (t && S.sticky === loc) t.focus({ preventScroll: true }); });
  const on = c.querySelector('.svc li.on'); if (on && isCol()) on.scrollIntoView({ block: 'nearest' });
  say(title + ', ' + sub);
  if (!flying) revealPin(loc);
}
const kmText = d => d < 0.95 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : (d < 9.95 ? d.toFixed(1).replace('.', ',') : Math.round(d)) + ' km';
function fitArticle() {   // the location's name: as large as three lines allow
  const t = $('#cardt'); if (!t) return; if (!isCol() || P.short) { t.style.fontSize = ''; return; }
  const text = t.textContent, one = textWidth(text, 100, TW, -0.03) / 100, long = Math.max(...text.split(/(?<=[-\s])/).map(p => textWidth(p.trim(), 100, TW, -0.03) / 100));
  t.style.fontSize = long * 36 <= P.col - 4 && one * 36 <= P.col * 2.4 ? '36px' : '';
}
function revealPin(l) {   // keep the chosen pin in the free part of the map
  const b = freeBox(), p = map.project([l.lng, l.lat]);
  const go = f => { map.once('moveend', () => drawWords(false)); glide(f); }, calm = reduceMotion();
  if (!isCol()) { const cam = locCam(l); if (cam) go(() => calm ? map.jumpTo(cam) : map.easeTo(Object.assign(cam, { duration: 320 }))); return; }
  const dx = p.x < b.l + 20 ? p.x - b.l - 40 : p.x > b.r - 20 ? p.x - b.r + 40 : 0, dy = p.y < b.t + 20 ? p.y - b.t - 40 : p.y > b.b - 20 ? p.y - b.b + 40 : 0;
  if (dx || dy) go(() => map.panBy([dx, dy], { duration: calm ? 0 : 320 })); else drawWords(false);
}
function closeCard(force, quiet) {
  if (!S.sticky) return; const inside = card.contains(activeEl()), back = S.back, l = S.sticky;
  S.sticky = cardLoc = null; S.back = null; delete root.dataset.art; card.inert = true; for (const e of ['#hold', '#body', '#mast']) $(e).inert = false; setActive(null); calmPins();
  const cn = $('.conn'); if (cn) cn.remove();
  if (!isCol() && !quiet && !back) moveSheet(P.before == null ? 1 : P.before);
  if (q.value === l.name) { q.value = ''; $('#search').classList.remove('has'); }
  if (quiet) return;
  if (back) { S.region = back.region; S.district = back.district; S.sec = back.sec; applyStage(); moveSheet(P.before == null ? 1 : P.before); refit(); goCamera(); $('#body').scrollTop = back.top; }
  else { renderHead(); renderPanel(); if (!isCol()) refit(false); else drawWords(false); }
  const k = cardFrom || 'l-' + l.id, b = [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === k); if (inside && b) b.focus({ preventScroll: true }); cardFrom = null;
}
function focusLocation(loc, opt) {
  const dk = loc._d[S.view], here = S.district === dk && shown(loc), back = opt && opt.list ? { region: S.region, district: S.district, sec: S.sec, top: $('#body').scrollTop } : null;
  if (!shown(loc)) { S.cats.clear(); updateLocSource(); LS.set('bx.cats', []); say('Auswahl der Angebote aufgehoben'); }
  if (here) { openCard(loc, true); return; }
  const from = activeEl(), key = from && from.dataset ? from.dataset.k : null;
  if (S.sticky) closeCard(true, true);
  S.region = loc._r[S.view]; S.district = dk; S.sec = 'list';
  applyStage(); flying = true; openCard(loc, true, back); if (key) cardFrom = key; refit();
  const cam = locCam(loc); flying = false; if (cam) moveTo(cam); 
}

/* ------------------------------------------------------------------ header and panel */
const scopeName = () => S.district ? distIdx[S.view][S.district].properties.name : S.region ? REGION_NAME[S.region] : 'Erzbistum Berlin';
const inScope = l => !!l._d.pol && (S.district ? l._d[S.view] === S.district : S.region ? l._r[S.view] === S.region : true);
const countIn = () => S.locs.filter(l => shown(l) && inScope(l)).length;
const chosenNames = () => picks().map(p => p.name);
function areaNoun(n) { const v = S.view, r = S.region; if (v === 'pf') return n === 1 ? 'Pfarrei' : 'Pfarreien'; return r === 'berlin' ? (n === 1 ? 'Bezirk' : 'Bezirke') : 'Kreise'; }
function renderHead() {
  const st = stage(), n = countIn(), cr = $('#crumb'), title = st === 1 ? 'Caritas im\nErzbistum Berlin' : softHyphens(scopeName());
  const up = S.sticky ? (S.back ? 'Zurück zur Liste' : softHyphens(scopeName())) : st === 3 ? REGION_NAME[S.region] : 'Erzbistum Berlin';
  cr.textContent = '';
  if (st > 1) cr.append(h('button', { class: 'back', 'data-k': 'back', html: ICON.back + (S.back && S.sticky ? '' : '<span class="sr">Zurück: </span>') + '<span>' + up + '</span>', onclick: stepUp }), h('p', { class: 'here', 'aria-hidden': 'true' }, h('b', {}, title), ' ' + n));
  $('#stitle').firstChild.textContent = title;
  renderDek();
  fitTitle();
}
function renderDek() {                     // in the column the line also says what is counted, if that fits on one line
  const n = countIn(), noun = n === 1 ? 'Standort' : 'Standorte', names = chosenNames(), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1] : names[0] || '', size = 20;
  const long = ` ${noun} für ${list}`, wide = t => textWidth(String(n), size, 600, -0.01) + textWidth(t, size, 400, -0.01) + 4, full = !!list && isCol() && !P.short && wide(long) <= P.col, demo = stage() === 1 && S.locs.some(l => l.demo);
  $('#dek').innerHTML = `<b>${n}</b>${esc(full ? long : ' ' + noun)}` + (demo ? `<span class="demo${full && wide(long) + 112 > P.col ? ' below' : ''}">Beispieldaten</span>` : '');
}
function renderPanel() { renderTabs(); renderChosen(); renderCats(); renderAreas(); renderList(); renderFoot(); }
function renderChosen() {
  const c = $('#chosen'); keepFocus(c, () => { c.textContent = ''; if (!S.cats.size) return;
    for (const p of picks()) c.append(h('button', { class: 'tok', 'data-k': 't-' + p.keys[0], 'aria-label': p.name + ' entfernen', onclick: () => setCats([...S.cats].filter(k => !p.keys.includes(k))) }, h('span', {}, p.name), h('i', { html: ICON.x })));
    c.append(h('button', { class: 'all', 'data-k': 'reset', onclick: resetCats }, 'Auswahl aufheben')); }, () => $('#ptabs [aria-selected="true"]'));   // not the search field: on a phone that would open the keyboard
}
function renderTabs() {
  const st = stage(), t = $('#ptabs'), n = countIn(), cats = S.categories.filter(c => S.locs.some(l => l.active !== false && inScope(l) && l.cats.includes(c.key))).length;
  const areas = st === 2 ? D[S.view].features.filter(f => f.properties.region === S.region).length : 0;
  const list = st === 1 ? [['cats', 'Angebote', cats], ['list', 'Standorte', n]] : st === 2 ? [['areas', areaNoun(areas), areas], ['cats', 'Angebote', cats], ['list', 'Standorte', n]] : [['list', 'Standorte', n], ['cats', 'Angebote', cats]];
  if (!list.some(x => x[0] === S.sec)) S.sec = list[0][0];
  keepFocus(t, () => { t.textContent = ''; list.forEach(([k, name, c]) => t.append(h('button', { role: 'tab', 'data-tab': k, 'data-k': 'tab-' + k, 'aria-selected': S.sec === k, 'aria-controls': k, tabindex: S.sec === k ? '0' : '-1', onclick: () => setSec(k, true) }, name, h('small', {}, String(c))))); });
  root.dataset.sec = S.sec;
}
function setSec(k, open) {
  const h0 = isCol() ? 0 : barHeight();
  S.sec = k; root.dataset.sec = k; root.querySelectorAll('#ptabs button').forEach(b => { b.setAttribute('aria-selected', b.dataset.tab === k); b.tabIndex = b.dataset.tab === k ? 0 : -1; });
  renderList(); renderFoot(); $('#body').scrollTop = 0;
  if (!isCol() && barHeight() !== h0) moveSheet(P.snaps[sheet.index]);   // the icons of the services stand in the fixed part of the sheet
  if (open && !isCol()) sheet.to(Math.max(sheet.index, stage() === 1 ? sheetIndex('half') : 1));
}
const setTab = k => setSec(k === 'cats' ? 'cats' : 'list');
/* six situations in life lead to the services. The services keep their own names; one added later finds its group by its name */
const GROUPS = [
  { key: 'familie', name: 'Familie und Kinder', short: 'Familie', icon: 'familie', cats: ['kitas', 'familie', 'kinderschutz', 'adoption', 'vormundschaft', 'frauen', 'schwanger'] },
  { key: 'alter', name: 'Alter und Pflege', short: 'Pflege', icon: 'alter', cats: ['alter', 'hospiz'] },
  { key: 'geld', name: 'Geld und Wohnen', short: 'Geld', icon: 'schulden', cats: ['schulden', 'wohnungsnot', 'stromspar', 'carisatt'] },
  { key: 'krise', name: 'Krise und Sucht', short: 'Krise', icon: 'krisen', cats: ['krisen', 'sucht'] },
  { key: 'flucht', name: 'Flucht und Migration', short: 'Flucht', icon: 'migration', cats: ['migration'] },
  { key: 'rat', name: 'Teilhabe und Beratung', short: 'Beratung', icon: 'asb', cats: ['asb', 'behinderungen', 'betreuungen', 'bezirk'] }];
const groupOf = k => GROUPS.find(g => g.cats.includes(k)) || GROUPS.find(g => g.cats.includes(iconOf(k))) || GROUPS[5];
const usedCats = () => { const u = new Set(S.locs.flatMap(l => l.active !== false ? l.cats : [])); return S.categories.map(c => c.key).filter(k => u.has(k) || S.cats.has(k)); };
const groupCats = g => usedCats().filter(k => groupOf(k) === g);
const full = g => { const c = groupCats(g); return c.length > 0 && c.every(k => S.cats.has(k)); }, whole = g => full(g) && groupCats(g).length === S.cats.size;
/* what is chosen, in words: a group with all its services counts as one */
function picks() {
  const out = [], seen = new Set();
  for (const k of S.cats) { if (seen.has(k)) continue; const g = groupOf(k), ks = groupCats(g); if (ks.length > 1 && full(g)) { ks.forEach(x => seen.add(x)); out.push({ name: g.name, keys: ks }); } else out.push({ name: catName(k), keys: [k] }); }
  return out;
}
function setCats(ks) { S.cats.clear(); ks.forEach(k => S.cats.add(k)); filterChanged(); }
function hereCounts() {                    // locations in the open area for every service and every group; a location counts once per group
  const m = new Map(), add = k => m.set(k, (m.get(k) || 0) + 1);
  for (const l of S.locs) if (l.active !== false && inScope(l)) { l.cats.forEach(add); new Set(l.cats.map(k => 'g-' + groupOf(k).key)).forEach(add); }
  return m;
}
const roomy = () => isCol() && P.H >= 680, asTiles = () => roomy() && !S.cats.size && !S.allCats;
function renderCats() { keepFocus($('#groups'), drawGroups); keepFocus($('#cats'), drawCats, () => $('#groups button')); }
function drawGroups() {                    // tiles while nothing is chosen and the column has room, else one strip. A tap replaces what was chosen
  const box = $('#groups'), cnt = hereCounts(), tiles = asTiles(); box.textContent = ''; box.className = 'groups ' + (tiles ? 'tiles' : 'strip');
  root.dataset.whole = GROUPS.some(whole) ? '1' : '0';
  for (const g of GROUPS) { const ks = groupCats(g); if (!ks.length) continue; const n = cnt.get('g-' + g.key) || 0, on = ks.some(k => S.cats.has(k));
    box.append(h('button', { 'data-k': 'g-' + g.key, class: (on ? 'on' : '') + (n ? '' : ' zero'), 'aria-pressed': on, 'aria-label': g.name + ' ' + plural(n, 'Standort', 'Standorte'), title: tiles ? null : g.name, onclick: () => { S.allCats = false; setCats(whole(g) ? [] : ks); $('#body').scrollTop = 0; } },
      h('i', { html: catIcon(g.icon) }), h('span', {}, tiles ? g.name + ' ' : g.short), tiles ? h('small', {}, String(n)) : null)); }
}
function drawCats() {                      // under the icons: the services of the chosen group, or all of them by group
  const box = $('#cats'), cnt = hereCounts(), listed = usedCats().filter(k => cnt.get(k) || S.cats.has(k)), all = S.allCats || !S.cats.size && !asTiles(); box.textContent = '';
  const row = (key, icon, name, n, on, fn) => h('button', { 'data-k': key, class: 'cat' + (on ? ' on' : ''), 'aria-pressed': on, onclick: fn }, h('i', { html: catIcon(icon) }), h('span', {}, name), h('small', {}, String(n)), h('i', { class: 'ok', html: on ? ICON_OK : '' }));
  const open = GROUPS.filter(g => all || groupCats(g).some(k => S.cats.has(k)));
  for (const g of open) {
    const ks = listed.filter(k => groupOf(k) === g).sort((a, b) => (cnt.get(b) || 0) - (cnt.get(a) || 0) || catName(a).localeCompare(catName(b), 'de')), one = !all && open.length === 1; if (!ks.length || one && groupCats(g).length < 2) continue;
    const sec = h('section', { 'aria-label': g.name }); if (!one) sec.append(h('h2', { class: 'sh' }, g.name));
    if (one) sec.append(row('c-all', g.icon, 'Alle', cnt.get('g-' + g.key) || 0, whole(g), () => { if (!whole(g)) setCats(groupCats(g)); }));
    for (const k of ks) sec.append(row('c-' + k, k, catName(k), cnt.get(k) || 0, S.cats.has(k) && !(one && whole(g)), () => {
      if (one && whole(g)) setCats([k]);                                          // from the whole group to one service
      else if (one && S.cats.has(k) && S.cats.size === 1) setCats(groupCats(g));   // the last one taken away: the whole group again
      else { if (all) S.allCats = true; toggleCat(k); } }));   // the full list stays open, so a second service can follow
    box.append(sec);
  }
  if (S.allCats ? S.cats.size || roomy() : !all) box.append(h('button', { class: 'more', 'data-k': 'allcats', 'aria-expanded': all, onclick: () => { S.allCats = !S.allCats; renderCats(); $('#body').scrollTop = 0; if (S.allCats) { const n = $('#cats .cat'); if (n) n.focus({ preventScroll: true }); } } }, S.allCats ? 'Weniger anzeigen' : 'Alle ' + listed.length + ' Angebote'));
  const n = countIn(), s = $('#show'); s.dataset.on = S.cats.size && n ? '1' : ''; s.textContent = plural(n, 'Standort', 'Standorte') + ' anzeigen';
  renderFoot();
}
const ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
/* nothing found here: the list with the nearest locations opens by itself */
function noneHere() { if (S.cats.size && !countIn() && S.sec !== 'list') { S.sec = 'list'; root.dataset.sec = 'list'; return true; } return false; }
function toggleCat(k) { S.cats.has(k) ? S.cats.delete(k) : S.cats.add(k); filterChanged(); }
function resetCats() { S.cats.clear(); filterChanged(); }
function filterChanged() {
  const b = $('#body'), top = b.scrollTop, h0 = isCol() ? 0 : barHeight();
  if (S.sticky && !shown(S.sticky)) closeCard(true);
  root.dataset.filter = S.cats.size ? '1' : '0';
  updateLocSource(); const none = noneHere(); applyStage(); b.scrollTop = none ? 0 : top;
  if (!isCol() && none) { moveSheet('half'); refit(false); }
  else if (!isCol() && barHeight() !== h0) { moveSheet(P.snaps[sheet.index]); if (P.snaps[sheet.index] !== 'full') refit(false); }
  drawWords(true);
  say(plural(countIn(), 'Standort', 'Standorte') + ' in ' + scopeName());
  LS.set('bx.cats', [...S.cats]);
}
function renderAreas() { keepFocus($('#areas'), drawAreas); }
function drawAreas() {                     // most first; the heavy start of each rule is the share of all locations in the headline above
  const box = $('#areas'), v = S.view, vl = visibleLocs(); box.textContent = ''; if (stage() !== 2) return;
  const fs = D[v].features.filter(f => f.properties.region === S.region).map(f => [f, vl.filter(l => l._d[v] === f.properties.key).length]).sort((a, b) => b[1] - a[1] || a[0].properties.name.localeCompare(b[0].properties.name, 'de')), total = Math.max(1, countIn());
  for (const [f, n] of fs) { const row = h('button', { 'data-k': 'd-' + f.properties.key, class: 'ar' + (n ? '' : ' zero'), style: `--p:${(n / total * 100).toFixed(1)}%`, onclick: () => openArea(null, f.properties.key) }, h('b', {}, softHyphens(f.properties.name)), h('span', {}, String(n)));
    hoverable(row, { kind: 'district', key: f.properties.key }); box.append(row); }
}
function renderList() { if (S.sec === 'list') keepFocus($('#list'), drawList, () => $('#ptabs button')); else $('#list').textContent = ''; }
function locRow(l, dist) {
  const row = h('button', { 'data-k': 'l-' + l.id, class: 'lr' + (dist != null ? ' km' : ''), onclick: () => focusLocation(l, { list: true }) },
    h('span', { class: 't' }, h('b', {}, l.name), h('small', {}, [stage() === 3 && dist == null ? l.cats.map(catName).join(', ') : null, l.street && l.street.replace(/ /g, '\u00a0'), dist != null || stage() < 3 ? l.city : null].filter(Boolean).join(' · '))), dist != null ? h('span', { class: 'd' }, kmText(dist)) : null);
  row.addEventListener('mouseenter', () => { if (stage() === 3) setActive(l); }); row.addEventListener('mouseleave', () => setActive(S.sticky)); return row;
}
function drawList() {
  const st = stage(), v = S.view, list = $('#list'), ls = visibleLocs().filter(inScope), byName = (a, b) => a.name.localeCompare(b.name, 'de'); list.textContent = '';
  if (!ls.length) { drawNone(list); return; }
  if (st === 3) { ls.sort(byName).forEach(l => list.append(locRow(l))); return; }
  const groups = new Map(); for (const l of ls) { const k = l._d[v]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); }
  const name = k => distIdx[v][k].properties.name, rk = k => REGIONS.indexOf(distIdx[v][k].properties.region);
  [...groups].sort((a, b) => rk(a[0]) - rk(b[0]) || name(a[0]).localeCompare(name(b[0]), 'de')).forEach(([k, g]) => {
    list.append(h('h3', { class: 'sh' }, softHyphens(name(k)), h('small', {}, String(g.length)))); g.sort(byName).forEach(l => list.append(locRow(l))); });
}
/* distance to the open area itself, not to its middle */
const kmFrom = (f, l) => inFeature(l.lng, l.lat, f) ? 0 : kmLine([l.lng, l.lat], ringsOf(f));
function drawNone(list) {                  // "0 in Spandau, 5 im Erzbistum", the nearest ones and a way on
  const all = visibleLocs(), names = chosenNames();
  if (!S.cats.size) { list.append(h('div', { class: 'none' }, h('p', {}, 'In ' + scopeName() + ' gibt es keinen Standort.'))); return; }
  list.append(h('div', { class: 'none' }, h('p', {}, h('b', {}, '0'), ' in ' + softHyphens(scopeName()) + ', ', h('b', {}, String(all.length)), ' im Erzbistum'), h('small', {}, names.join(', '))));
  if (stage() > 1 && all.length) { const f = areaShape(); list.append(h('h3', { class: 'sh' }, 'Am nächsten')); all.map(l => [kmFrom(f, l), l]).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([d, l]) => list.append(locRow(l, d))); }
  if (all.length > 4) list.append(h('button', { class: 'more', 'data-k': 'more', onclick: () => { setScope(null, null); } }, 'Alle ' + all.length + ' im Erzbistum anzeigen'));
  list.append(h('button', { class: 'more', 'data-k': 'more2', onclick: resetCats }, 'Auswahl aufheben'));
}
function renderFoot() { const s = $('#show'); s.hidden = P.short || !(S.sec === 'cats' && s.dataset.on); root.dataset.show = s.hidden ? '0' : '1'; }
$('#show').addEventListener('click', () => {   // on a phone: list below, map with the result above
  setSec('list'); if (!isCol()) { moveSheet('half'); refit(false); } const r = $('#list button'); if (r) r.focus({ preventScroll: true }); });
$('#ptabs').addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const b = [...$('#ptabs').children], i = b.indexOf(activeEl()); if (i < 0) return; const n = b[(i + d + b.length) % b.length]; e.preventDefault(); n.click(); n.focus(); });

/* ------------------------------------------------------------------ the ruled sheet (phone, tablet upright) */
const safeB = () => parseFloat(getComputedStyle($('#panel')).paddingBottom) || 0;
let lastBar = 128;
function barHeight() { const e = $('#hold'); if (e.offsetHeight) lastBar = e.offsetHeight; return lastBar + (root.dataset.show === '1' ? 64 : 0) + safeB(); }   // with the red button in it, once something is chosen
/* rest positions: bar (search and tabs), fit (the drawing above stays whole), half, full */
function snaps() {
  const H = P.H, st = stage(), full = H - P.top - (st > 1 ? 46 : small() ? 0 : 24), out = [], add = (n, px) => { px = Math.round(px); if (!out.length || px > out[out.length - 1][1] + 44) out.push([n, px]); else if (n === 'full') out[out.length - 1] = [n, px]; };
  if (S.sticky) { const need = $('#chead').offsetHeight + $('#cbody').scrollHeight + safeB(); add('out', 1); add('fit', clamp(Math.min(280, H * 0.5), Math.min(need, H * 0.52), H * 0.56)); add('full', full); }
  else { const bar = barHeight(); add('bar', bar);
    if (st === 1) { add('fit', homeBox().sheet); add('half', H * 0.5); }
    else { const bb = areaShape().properties.bbox, w = P.W - 2 * Math.min(P.m, 20), need = w / boxAspect(bb), fit = clamp(H * (st === 2 ? 0.3 : 0.4), H - mastBottom() - need - (small() ? 32 : 48), H * 0.56); if (fit - bar >= 96) add('fit', fit); if (H * 0.5 - out[out.length - 1][1] > 96) add('half', H * 0.5); }
    add('full', full); }
  P.snaps = out.map(x => x[0]); return out.map(x => x[1]);
}
const sheetIndex = n => { const i = P.snaps.indexOf(n); return i >= 0 ? i : n === 'full' ? P.snaps.length - 1 : n === 'half' ? sheetIndex('fit') : 0; };
const sheet = window.BX_SHEET($('#panel'), { snaps, handles: [$('#hold'), $('#chead')], scroller: $('#body'), resetScroll: false, start: 0, onSnap: (i, px) => {
  sheetVars(px); root.dataset.snap = P.snaps[i]; lowBody(); if (S.sticky && P.snaps[i] === 'out') { closeCard(true); return; }
  if (map && P.snaps[i] !== 'full' && !flying && !P.quiet) { clearTimeout(P.t); P.t = setTimeout(() => { if (!flying) refit(false); }, 30); } } });
function sheetVars(px) { const m = P.snaps && parseFloat($('#panel').style.height) || px; root.style.setProperty('--hid', Math.max(0, m - px) + 'px'); root.style.setProperty('--sheet', px + 'px'); }
P.snaps = ['bar'];
/* a strip of the list too low to read anything in is not shown */
function lowBody() { root.dataset.low = !isCol() && !S.sticky && sheet.px - barHeight() < 88 ? '1' : '0'; }
function moveSheet(name, instant) {        // the rest positions change with the content: measure again, then glide from where it stands
  if (isCol()) return; const e = $('#panel'), was = sheet.px; sheet.refresh(); const i = typeof name === 'number' ? clamp(0, name, P.snaps.length - 1) : sheetIndex(name);
  if (!instant) { e.style.transform = `translate3d(0,${parseFloat(e.style.height) - was}px,0)`; void e.offsetHeight; }
  P.quiet = true; sheet.to(i, instant); P.quiet = false; sheetVars(sheet.px); root.dataset.snap = P.snaps[i]; lowBody();
}
function openSheet() { if (!isCol()) sheet.to(sheetIndex('half')); }
function closeSheet() { if (!isCol() && sheet.active && !S.sticky) sheet.to(0); }


/* a list that goes on below the edge ends in a soft fade, not in a cut line */
let fadeT = 0;
function fadeEnd() { cancelAnimationFrame(fadeT); fadeT = requestAnimationFrame(() => {
  const b = S.sticky ? $('#cbody') : $('#body'), hid = isCol() ? 0 : parseFloat(getComputedStyle(root).getPropertyValue('--hid')) || 0, end = b.scrollHeight - (parseFloat(getComputedStyle(b).paddingBottom) || 0);
  const more = end > b.scrollTop + b.clientHeight - hid - (root.dataset.show === '1' && !isCol() && !S.sticky ? 72 : 0) + 4; root.dataset.more = more && root.dataset.low !== '1' ? '1' : '0'; }); }
for (const e of ['#body', '#cbody']) $(e).addEventListener('scroll', fadeEnd, { passive: true });
new MutationObserver(fadeEnd).observe($('#panel'), { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
new MutationObserver(fadeEnd).observe(root, { attributes: true, attributeFilter: ['data-sec', 'data-art', 'data-find', 'data-show', 'data-low', 'data-layout', 'data-snap', 'data-size'] });
/* ------------------------------------------------------------------ search */
const q = $('#q'), sres = $('#sres');
let sItems = [], sCur = 0;
/* one typing error is forgiven from five letters on */
function near1(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const r = (x, y) => x === y; return r(a.slice(i + 1), b.slice(i + 1)) || r(a.slice(i + 1), b.slice(i)) || r(a.slice(i), b.slice(i + 1)) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(a.slice(i + 2), b.slice(i + 2))); }
const fold = s => norm(s).replace(/([aou])e/g, '$1');   // Neukoelln = Neukölln
const words = s => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
function hit(tok, text) {   // 3 start of a word, 1 inside a word, 0.5 with a typing error, -1 not at all
  const ws = words(text); if (ws.some(w => w.startsWith(tok))) return 3; if (tok.length > 2 && fold(text).includes(tok)) return 1;
  if (ws.some(w => w.length > 4 && tok.startsWith(w))) return 2;   // "Suchtberatung" finds "Sucht"
  return tok.length > 4 && ws.some(w => near1(tok, w.slice(0, tok.length)) || near1(tok, w)) ? 0.5 : -1;
}
const scoreAll = (toks, text) => { let sc = 0; for (const k of toks) { const v = hit(k, text); if (v < 0) return -1; sc += v; } return sc; };
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.3 * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180), (a[1] - b[1]) * 111.3);
const STOP = new Set(['in', 'im', 'am', 'an', 'der', 'die', 'das', 'bei', 'nahe', 'und', 'fur', 'mit', 'berlin-']);
/* → [{ kind, title, sub, group, … }]; used by the search box, and free for other lists */
function findAll(text) {
  const toks = fold(text).split(/[\s,;/]+/).filter(t => t && !STOP.has(t)); if (!toks.length) return [];
  const live = S.locs.filter(l => l.active !== false && l._d.pol), out = [];
  const areas = [];
  for (const r of REGIONS) areas.push({ kind: 'region', key: r, name: REGION_NAME[r], sub: 'Region', in: l => l._r[S.view] === r });
  for (const v of [S.view, S.view === 'pol' ? 'pf' : 'pol']) for (const f of D[v].features) areas.push({ kind: 'district', view: v, key: f.properties.key, name: f.properties.name, c: f.properties.lp, sub: (v === 'pf' ? 'Pfarrei' : f.properties.kind) + ' · ' + REGION_NAME[f.properties.region], in: l => l._d[v] === f.properties.key });
  for (const p of D.places) if (!areas.some(a => a.name === p.n && a.kind !== 'place')) areas.push({ kind: 'place', p, name: p.n, c: p.c, sub: 'Ort · ' + REGION_NAME[p.r], in: l => norm(l.city) === norm(p.n) });
  const catScore = (ts, c) => { const more = words(CAT_WORDS[iconOf(c.key)] || ''); let sc = 0; for (const t of ts) { const v = Math.max(hit(t, c.name), t.length > 2 && more.some(w => w.startsWith(t) || (t.length > 5 && near1(t, w))) ? 2 : -1); if (v < 0) return -1; sc += v; } return sc; };
  const areaScore = (ts, a) => { const v = scoreAll(ts, a.name); return v > 0 && words(a.name).join(' ') === ts.join(' ') ? v + 6 : v; };   // the exact name wins
  const cats = S.categories.map(c => [catScore(toks, c), c, live.filter(l => l.cats.includes(c.key))]).filter(x => x[0] > 0 && x[2].length).sort((a, b) => b[0] - a[0]);
  // service + place: "Kita Neukölln", "Schulden Eberswalde"
  const combos = [];
  if (toks.length > 1) for (const c of S.categories) {
    const own = toks.filter(t => catScore([t], c) > 0), rest = toks.filter(t => !own.includes(t)); if (!own.length || !rest.length) continue;
    for (const a of areas) { const sc = areaScore(rest, a); if (sc <= 0) continue;
      const all = live.filter(l => l.cats.includes(c.key)), inside = all.filter(a.in); if (!all.length) continue;
      combos.push([sc + own.length * 3 + (inside.length ? 2 : 0) + (a.kind === 'place' ? -0.5 : 0), { kind: 'combo', cat: c.key, area: a, n: inside.length, all }]); }
  }
  combos.sort((a, b) => b[0] - a[0]);
  const top = combos.slice(0, 3).map(x => x[1]);
  for (const x of top.filter(x => x.n)) out.push(Object.assign(x, { group: 'Angebote', title: catName(x.cat) + ' in ' + x.area.name, sub: plural(x.n, 'Standort', 'Standorte') }));
  for (const [, c, ls] of cats.slice(0, 3)) out.push({ kind: 'cat', key: c.key, group: 'Angebote', title: c.name, sub: plural(ls.length, 'Standort', 'Standorte') + ' im Erzbistum' });
  const found = areas.map(a => [areaScore(toks, a), a]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || (a[1].kind === 'place') - (b[1].kind === 'place'));
  const addAreas = l => l.forEach(([, a]) => out.push(Object.assign({}, a, { group: 'Orte und Gebiete', title: a.name })));
  const direct = found.filter(x => x[0] >= 3 * toks.length || (toks.length === 1 && x[0] === 0.5)).slice(0, 3); addAreas(direct);   // a place typed by its name comes before the locations in it
  const locs = live.map(l => [scoreAll(toks, l._s) + (norm(l.name).startsWith(norm(text)) ? 5 : 0), l]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name, 'de')).slice(0, 6);
  for (const [, l] of locs) out.push({ kind: 'loc', l, group: 'Standorte', title: l.name, sub: [l.street, l.city].filter(Boolean).join(', ') });
  const none = top.find(x => !x.n && x.area.c);   // nothing in that place: the nearest ones instead
  if (none && !locs.length) none.all.map(l => [km(none.area.c, [l.lng, l.lat]), l]).sort((a, b) => a[0] - b[0]).slice(0, 4)
    .forEach(([d, l]) => out.push({ kind: 'loc', l, km: d, group: 'In der Nähe von ' + none.area.name, title: l.name, sub: [l.city, Math.max(1, Math.round(d)) + ' km entfernt'].filter(Boolean).join(' · ') }));
  if (!direct.length) addAreas(found.slice(0, 5));
  return out;
}
/* everyday words people type for a service */
const CAT_WORDS = { asb: 'beratung hilfe sozialberatung', alter: 'pflege senioren seniorenheim pflegeheim altenheim sozialstation krankheit wohnen', migration: 'flucht migration integration asyl gefluchtete', schulden: 'schuldnerberatung insolvenz geld', sucht: 'alkohol drogen suchthilfe abhangigkeit', kitas: 'kita kindergarten kindertagesstatte', familie: 'familienberatung jugendhilfe erziehungsberatung eltern', wohnungsnot: 'obdachlos wohnungslos wohnungslosenhilfe notubernachtung', carisatt: 'lebensmittel laden tafel', krisen: 'krisendienst notfall suizid', stromspar: 'energie strom', hospiz: 'sterben trauer hospiz', behinderungen: 'inklusion teilhabe behinderung', frauen: 'frauenhaus gewalt', schwanger: 'schwangerschaft schwangerenberatung', betreuungen: 'rechtliche betreuung', kinderschutz: 'kinderschutz' };
function runSearch() {                     // the results take the place of the column, nothing floats
  const text = q.value.trim();
  $('#search').classList.toggle('has', !!q.value);
  if (norm(text).length < 2) { endSearch(); return; }
  const items = findAll(text); sItems = []; sres.textContent = '';
  let group = '';
  for (const it of items) {
    if (it.group !== group) { group = it.group; sres.append(h('h3', { class: 'sh', role: 'presentation' }, group)); }
    const b = h('button', { role: 'option', class: 'lr' + (it.km != null ? ' km' : ''), id: 'sopt' + sItems.length, tabindex: '-1', onmousedown: e => e.preventDefault(), onclick: () => pick(it) }, h('span', { class: 't' }, h('b', {}, marked(it.title, text)), it.sub ? h('small', {}, it.sub) : null));
    sres.append(b); sItems.push({ item: it, b });
  }
  if (!sItems.length) sres.append(h('div', { class: 'none', role: 'status' }, h('p', {}, 'Nichts gefunden für „' + text + '“.'), h('small', {}, 'Suchen Sie nach einem Angebot, einem Ort oder einer Postleitzahl.')),
    h('button', { class: 'more', onmousedown: e => e.preventDefault(), onclick: () => { q.value = ''; endSearch(); q.blur(); S.allCats = true; renderCats(); setSec('cats', true); } }, 'Alle Angebote ansehen'));
  sCur = 0; markCur(); root.dataset.find = '1'; $('#body').scrollTop = 0; q.setAttribute('aria-expanded', 'true');
  if (!isCol()) sheet.to(sheetIndex('full'));
}
function marked(title, text) {              // the typed part stands out
  const t = norm(title), k = norm(text), i = t.length === title.length ? t.indexOf(k) : -1; return i < 0 ? [title] : [title.slice(0, i), h('mark', {}, title.slice(i, i + k.length)), title.slice(i + k.length)];
}
function endSearch() { delete root.dataset.find; sres.textContent = ''; sItems = []; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
function markCur() { sItems.forEach((s, i) => { s.b.classList.toggle('cur', i === sCur); s.b.setAttribute('aria-selected', i === sCur); }); if (sItems[sCur]) { if (sCur) sItems[sCur].b.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', sItems[sCur].b.id); } }
function pickArea(a) {
  if (a.kind === 'region') setScope(a.key, null);
  else if (a.kind === 'district') { if (a.view !== S.view) { S.region = null; S.district = null; setView(a.view); } setScope(null, a.key); }
  else { const f = districtAt(S.view, a.p.c[0], a.p.c[1]); setScope(null, f.properties.key); }
}
function pick(it) {
  q.value = ''; endSearch(); q.blur(); $('#search').classList.remove('has');
  const one = k => { S.cats.clear(); S.cats.add(k); LS.set('bx.cats', [...S.cats]); updateLocSource(); };
  if (it.kind === 'loc') focusLocation(it.l);
  else if (it.kind === 'cat') { one(it.key); S.region = S.district = null; S.sec = 'list'; closeCard(true, true); applyStage(); refit(false); moveSheet('half'); }
  else if (it.kind === 'combo') { one(it.cat); pickArea(it.area); setSec('list'); moveSheet('fit'); }
  else { pickArea(it); moveSheet('fit'); }
}
q.addEventListener('input', runSearch);
q.addEventListener('focus', () => { if (q.value.trim().length >= 2) runSearch(); });
q.addEventListener('focus', () => { if (!isCol() && sheet.index < sheetIndex('half')) sheet.to(sheetIndex('half')); });
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); sCur = Math.min(sItems.length - 1, sCur + 1); markCur(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sCur = Math.max(0, sCur - 1); markCur(); }
  else if (e.key === 'Enter' && sItems[sCur]) { e.preventDefault(); pick(sItems[sCur].item); }
  else if (e.key === 'Escape') { e.stopPropagation(); q.value = ''; runSearch(); q.blur(); }
});
$('#qclr').addEventListener('click', () => { q.value = ''; runSearch(); q.focus(); });

/* ------------------------------------------------------------------ admin */
const adm = $('#adm');
let admTab = 'loc', editing = null, picking = null, admQ = '';
const mayAdmin = () => !!CONFIG.adminEnabled && (Store.isEditor || (Store.mode !== 'sharepoint' && CONFIG.adminLocal === true));
function openAdmin() { if (!mayAdmin()) return; closeSheet(); closeCard(true); adm.classList.add('on'); renderAdmin(); }
function closeAdmin() { adm.classList.remove('on'); editing = null; }
function renderAdmin() {
  if (admTab === 'imp' && !adm.classList.contains('on')) admTab = 'loc';
  adm.textContent = '';
  const body = h('div', { class: 'body' });
  const tab = (k, t, also) => h('button', { role: 'tab', 'aria-selected': admTab === k || (also || []).includes(admTab), onclick: () => { admTab = k; editing = null; imp = null; renderAdmin(); } }, t);
  adm.append(h('div', { class: 'win' },
    h('header', {}, h('h2', {}, 'Verwaltung'), h('span', { class: 'mode' + (Store.mode === 'sharepoint' ? ' sp' : '') }, Store.mode === 'sharepoint' ? 'SharePoint verbunden' : 'Lokaler Testmodus'),
      h('button', { class: 'x', 'aria-label': 'Schließen', html: ICON.x, onclick: closeAdmin })),
    h('div', { class: 'tabs', role: 'tablist' }, tab('loc', 'Standorte', ['imp']), tab('map', 'Basiskarte'), tab('sp', 'SharePoint')), body));
  if (admTab === 'loc') editing ? admForm(body) : admList(body);
  else if (admTab === 'imp') admImport(body);
  else if (admTab === 'map') admMap(body);
  else admSp(body);
}
/* ---------- import from Excel (.xlsx), CSV or JSON: read in the browser, check, then write into the list */
async function unzipXml(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), files = {};
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Die Datei ist keine Excel-Datei (.xlsx).');
  let p = dv.getUint32(e + 16, true);
  for (let i = 0, n = dv.getUint16(e + 10, true); i < n; i++) {
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    files[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl))] = { method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nl + xl + cl;
  }
  return async name => {
    const f = files[name.replace(/^\//, '')]; if (!f) return null;
    const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), data = u8.subarray(start, start + f.size);
    const raw = f.method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return new DOMParser().parseFromString(new TextDecoder().decode(raw), 'application/xml');
  };
}
async function readXlsx(buf) {
  const get = await unzipXml(buf), wbx = await get('xl/workbook.xml'), rels = await get('xl/_rels/workbook.xml.rels');
  if (!wbx) throw new Error('Die Datei ist keine Excel-Datei (.xlsx).');
  const sheets = [...wbx.getElementsByTagName('sheet')].map(x => ({ name: x.getAttribute('name'), rid: x.getAttribute('r:id') }));
  const sheet = sheets.find(x => norm(x.name) === 'import') || sheets.find(x => norm(x.name) !== 'hinweise') || sheets[0];
  const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === sheet.rid);
  const target = rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '');
  const sst = await get('xl/sharedStrings.xml');
  const strings = sst ? [...sst.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const xml = await get('xl/' + target), rows = [];
  for (const r of xml.getElementsByTagName('row')) {
    const row = [];
    for (const c of r.getElementsByTagName('c')) {
      const ref = c.getAttribute('r') || '', col = ref.replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = c.getAttribute('t');
      const v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
      row[col < 0 ? row.length : col] = t === 's' ? strings[+v.textContent] : t === 'inlineStr' ? (is ? [...is.getElementsByTagName('t')].map(x => x.textContent).join('') : '') : v ? (t === 'str' || t === 'e' ? v.textContent : t === 'b' ? v.textContent === '1' : +v.textContent) : '';
    }
    rows[+r.getAttribute('r') - 1] = row;
  }
  return { sheet: sheet.name, rows: Array.from(rows, r => r || []) };
}
function readCsv(text) {
  const first = text.split(/\r?\n/)[0], sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',', rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return { sheet: 'CSV', rows };
}
const IMPORT_COLS = { name: ['name', 'titel', 'title', 'bezeichnung'], cats: ['kategorien', 'kategorie', 'zuordnung'], street: ['strasse', 'str'], zip: ['plz', 'postleitzahl'], city: ['ort', 'stadt'],
  address: ['adresse', 'anschrift'], extra: ['adresszusatz', 'zusatz'], lat: ['breitengrad', 'lat', 'latitude', 'breite'], lng: ['langengrad', 'lng', 'lon', 'longitude', 'lange'], active: ['aktiv', 'sichtbar'],
  phone: ['telefon', 'tel'], email: ['email', 'emailadresse', 'mail'], web: ['website', 'web', 'internet', 'url'], hours: ['offnungszeiten', 'sprechzeiten'], desc: ['beschreibung'] };
function rowsToLocations(rows) {
  const key = h => { const n = norm(h).replace(/[^a-z0-9]/g, ''); return Object.keys(IMPORT_COLS).find(k => IMPORT_COLS[k].includes(n)); };
  const hi = rows.findIndex(r => r && r.some(c => key(String(c == null ? '' : c)) === 'name'));
  if (hi < 0) throw new Error('Keine Spalte „Name“ gefunden. Die erste Zeile der Tabelle braucht Spaltenüberschriften.');
  const cols = rows[hi].map(c => key(String(c == null ? '' : c))), out = [], skipped = [];
  const num = v => typeof v === 'number' ? v : v == null || String(v).trim() === '' ? NaN : parseFloat(String(v).replace(',', '.'));
  rows.slice(hi + 1).forEach((r, i) => {
    if (!r || !r.some(c => c != null && String(c).trim() !== '')) return;
    const o = {}; cols.forEach((k, j) => { if (k && o[k] == null) o[k] = r[j]; });
    const name = String(o.name == null ? '' : o.name).replace(/\s*\n\s*/g, ' ').trim();
    if (!name || name.startsWith('=')) { skipped.push(hi + i + 2); return; }
    let street = String(o.street == null ? '' : o.street).trim(), zip = o.zip == null ? '' : String(o.zip).trim(), city = String(o.city == null ? '' : o.city).trim();
    if (!street && o.address) {   // a single address cell, e.g. "Große Hamburger Straße 18↵10115 Berlin"
      const m = String(o.address).replace(/\s+/g, ' ').trim().match(/^(.*?)[\s,]+(\d{5})\s+(.+)$/);
      if (m) { street = m[1].trim(); zip = m[2]; city = m[3].trim(); } else street = String(o.address).replace(/\s+/g, ' ').trim();
    }
    if (/^\d{4}$/.test(zip)) zip = '0' + zip;
    const act = o.active == null || o.active === '' ? true : !/^(nein|no|false|0|falsch)$/i.test(String(o.active).trim());
    out.push({ name, cats: String(o.cats == null ? '' : o.cats).split(/[;\n\/]+/).map(x => x.trim()).filter(Boolean), street, zip, city: city || (zip ? 'Berlin' : ''), extra: String(o.extra == null ? '' : o.extra).trim(),
      lat: num(o.lat), lng: num(o.lng), active: act, phone: String(o.phone == null ? '' : o.phone).trim(), email: String(o.email == null ? '' : o.email).trim(), web: String(o.web == null ? '' : o.web).trim(),
      hours: String(o.hours == null ? '' : o.hours).trim(), desc: String(o.desc == null ? '' : o.desc).trim(), _row: hi + i + 2 });
  });
  return { locs: out, skipped };
}
async function geocodeAddress(adr) {   // first service that answers; 'unreachable' when none can be reached from this page
  let reached = false;
  for (const tpl of [S.settings.geocoder || CONFIG.geocoder].concat(GEOCODERS.filter(g => g !== (S.settings.geocoder || CONFIG.geocoder)))) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 7000);
      const r = await fetch(tpl.replace('{q}', encodeURIComponent(adr)), { headers: { Accept: 'application/json' }, signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) continue; reached = true;
      const j = await r.json(), hit = Array.isArray(j) ? j[0] : (j.features && j.features[0]);
      if (hit) return { lat: +(+(hit.lat || hit.geometry.coordinates[1])).toFixed(6), lng: +(+(hit.lon || hit.geometry.coordinates[0])).toFixed(6) };
    } catch (e) {}
  }
  return reached ? null : 'unreachable';
}
async function pool(items, n, fn, step) { let i = 0, done = 0; const errs = [];
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const it = items[i++]; try { await fn(it); } catch (e) { errs.push([it, e]); } step && step(++done); } }));
  return errs; }
let imp = null, admNote = null;
function admImport(body) {
  const msg = h('div', { class: 'msg' }), say = (t, cls) => { msg.textContent = t; msg.className = 'msg ' + (cls || ''); };
  const file = h('input', { type: 'file', accept: '.xlsx,.csv,.json', id: 'bx-imp-file', style: 'font-size:13px' });
  const back = h('button', { class: 'btn', onclick: () => { imp = null; admTab = 'loc'; renderAdmin(); } }, 'Zurück');
  body.append(h('h4', {}, 'Standorte aus Excel übernehmen'),
    h('p', { class: 'hint' }, 'Gelesen wird das Blatt „Import“ (sonst das erste Blatt). Erkannte Spalten: Name, Kategorien oder Zuordnung, Straße, PLZ, Ort oder eine Spalte Adresse, Adresszusatz, Breitengrad, Längengrad, Aktiv; dazu Telefon, E-Mail, Website, Öffnungszeiten, Beschreibung. Mehrere Kategorien mit „;“ trennen.'),
    h('div', { class: 'tb' }, h('label', { for: 'bx-imp-file', class: 'fl', style: 'display:flex;align-items:center;gap:10px' }, 'Datei', file), back), msg);
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    say('Datei wird gelesen …');
    try {
      let src;
      if (/\.json$/i.test(f.name)) { const arr = JSON.parse(await f.text()); src = { sheet: 'JSON', locs: arr.map(l => Object.assign({ cats: [], active: true }, l, { lat: +l.lat, lng: +l.lng })), skipped: [] }; }
      else { const t = /\.csv$/i.test(f.name) ? readCsv(await f.text()) : await readXlsx(await f.arrayBuffer()); src = Object.assign({ sheet: t.sheet }, rowsToLocations(t.rows)); }
      imp = { file: f.name, sheet: src.sheet, locs: src.locs, skipped: src.skipped, mode: S.locs.some(l => !l.demo) ? 'update' : 'replace' };
      renderAdmin();
    } catch (e) { say(e.message || 'Die Datei ließ sich nicht lesen.', 'err'); }
  });
  if (!imp) return;
  const L = imp.locs, noPos = L.filter(l => !hasPos(l)), hidden = L.filter(l => !l.active), known = new Set(S.categories.map(c => norm(c.name)));
  const catNames = [...new Set(L.flatMap(l => l.cats))], fresh = catNames.filter(c => !known.has(norm(c)) && !S.categories.some(k => k.key === c));
  const existing = S.locs.filter(l => !l.demo || Store.mode === 'sharepoint').length;
  const facts = h('div', { class: 'facts' },
    h('span', {}, h('b', {}, String(L.length)), ' Einträge aus „' + imp.sheet + '“'),
    h('span', {}, h('b', {}, String(L.length - hidden.length)), ' sichtbar'),
    hidden.length ? h('span', {}, h('b', {}, String(hidden.length)), ' ausgeblendet') : null,
    h('span', { class: noPos.length ? 'warn' : '' }, h('b', {}, String(noPos.length)), ' ohne Position'),
    h('span', {}, h('b', {}, String(catNames.length)), ' Kategorien' + (fresh.length ? ', davon ' + fresh.length + ' neu' : '')));
  const mode = (val, title, hint) => { const rb = h('input', { type: 'radio', name: 'impmode' }); rb.checked = imp.mode === val; rb.addEventListener('change', () => { imp.mode = val; renderAdmin(); });
    return h('label', { class: 'prov' + (imp.mode === val ? ' sel' : '') }, rb, h('span', { class: 't' }, h('b', {}, title), h('small', {}, hint))); };
  body.append(...[facts,
    imp.skipped.length ? h('p', { class: 'hint' }, 'Ohne Namen übersprungen: Zeile ' + imp.skipped.join(', ') + '.') : null,
    noPos.length ? h('p', { class: 'hint' }, noPos.length + ' Einträge haben keine Position. Sie werden ausgeblendet übernommen, bis eine Position feststeht.') : null,
    h('h4', {}, 'Wie übernehmen?'),
    mode('replace', 'Liste ersetzen', existing ? 'Die ' + existing + ' Einträge, die jetzt in der Liste stehen, werden gelöscht. Danach stehen nur die Einträge aus der Datei in der Liste.' : 'Die Liste ist leer oder enthält nur Beispieldaten.'),
    mode('update', 'Ergänzen und aktualisieren', 'Einträge mit gleichem Namen und gleicher Straße werden überschrieben, alle anderen kommen hinzu. Nichts wird gelöscht.')].filter(Boolean));
  const tb = h('tbody');
  for (const l of L.slice(0, 200)) tb.append(h('tr', {}, h('td', {}, l.name, !l.active ? h('small', {}, ' · ausgeblendet') : null), h('td', { class: 'hide-s' }, h('small', {}, l.cats.join(', '))),
    h('td', {}, h('small', {}, [l.street, l.zip].filter(Boolean).join(', '))), h('td', {}, hasPos(l) ? h('small', {}, 'ja') : h('small', { style: 'color:var(--red)' }, 'fehlt'))));
  const geoBtn = noPos.length ? h('button', { class: 'btn', onclick: async () => {
    geoBtn.disabled = true; let found = 0;
    for (const [i, l] of noPos.entries()) {
      say('Positionen werden gesucht … ' + (i + 1) + ' / ' + noPos.length);
      const r = await geocodeAddress([l.street, l.zip, l.city].filter(Boolean).join(' '));
      if (r === 'unreachable') { say('Diese Seite erreicht keinen Adressdienst. Die Einträge bleiben ohne Position und werden ausgeblendet übernommen.', 'err'); geoBtn.disabled = false; return; }
      if (r) { Object.assign(l, r); found++; }
      await new Promise(res => setTimeout(res, 1100));   // the free address services allow one request per second
    }
    say(found + ' von ' + noPos.length + ' Positionen gefunden.', found ? 'ok' : 'err'); renderAdmin();
  } }, 'Fehlende Positionen suchen') : null;
  const go = h('button', { class: 'btn pri', onclick: async () => {
    if (imp.mode === 'replace' && existing && go.dataset.sure !== '1') { go.dataset.sure = '1'; go.textContent = 'Wirklich ' + existing + ' Einträge ersetzen?'; return; }
    go.disabled = true; if (geoBtn) geoBtn.disabled = true;
    const recs = L.map(l => { const r = Object.assign({}, l); delete r._row; if (!hasPos(r)) { r.active = false; r.lat = NaN; r.lng = NaN; } return r; });
    recs.forEach(r => { r.cats = [...new Set(r.cats.map(catKeyFor).filter(Boolean))]; });
    try {
      if (Store.mode === 'sharepoint') {
        if (imp.mode === 'replace') { const old = S.locs.filter(l => l.spId);
          const e1 = await pool(old, 4, l => Store.sp(Store.list(Store.cfg.locationsList) + '/items(' + l.spId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'DELETE' } }), n => say('Bisherige Einträge werden gelöscht … ' + n + ' / ' + old.length));
          if (e1.length) throw new Error(e1.length + ' Einträge ließen sich nicht löschen: ' + e1[0][1].message); }
        else { const idx = new Map(S.locs.filter(l => l.spId).map(l => [norm(l.name) + '|' + norm(l.street), l])); for (const r of recs) { const o = idx.get(norm(r.name) + '|' + norm(r.street)); if (o) { r.spId = o.spId; r.id = o.id; } } }
        const errs = await pool(recs, 4, r => Store.saveLocation(r), n => say('Einträge werden geschrieben … ' + n + ' / ' + recs.length));
        S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l));
        S.locs.forEach(assign); dataChanged(); imp = null; admTab = 'loc';
        admNote = errs.length ? [(recs.length - errs.length) + ' Einträge in die Liste geschrieben, ' + errs.length + ' mit Fehler: ' + errs[0][1].message, 'err'] : [recs.length + ' Einträge in die Liste geschrieben.', 'ok']; renderAdmin();
        
      } else {
        recs.forEach(r => { r.id = r.id || 'loc-' + Math.random().toString(36).slice(2, 10); });
        if (imp.mode === 'replace') S.locs = recs;
        else { const idx = new Map(S.locs.map(l => [norm(l.name) + '|' + norm(l.street), l])); for (const r of recs) { const o = idx.get(norm(r.name) + '|' + norm(r.street)); if (o) Object.assign(o, r, { id: o.id }); else S.locs.push(r); } S.locs = S.locs.filter(l => !l.demo); }
        S.locs.forEach(assign); LS.set('bx.locations', S.locs.map(clean)); dataChanged(); imp = null; admTab = 'loc';
        admNote = [recs.length + ' Einträge übernommen. Ohne SharePoint-Verbindung bleiben sie nur in diesem Browser.', 'ok']; renderAdmin();

      }
    } catch (e) { say(e.message, 'err'); go.disabled = false; if (geoBtn) geoBtn.disabled = false; }
  } }, L.length + ' Einträge übernehmen');
  body.append(h('div', { class: 'actions' }, go, geoBtn || null, h('span', { class: 'sp' }), h('small', { class: 'hint', style: 'margin:0;align-self:center' }, Store.mode === 'sharepoint' ? 'Ziel: Liste „' + Store.cfg.locationsList + '“' : 'Ziel: dieser Browser (keine SharePoint-Verbindung)')),
    h('h4', {}, 'Vorschau'), h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Name'), h('th', { class: 'hide-s' }, 'Kategorien'), h('th', {}, 'Adresse'), h('th', {}, 'Position'))), tb));
}
function admList(body) {
  if (admNote) { body.append(h('div', { class: 'msg ' + admNote[1] }, admNote[0])); admNote = null; }
  const inp = h('input', { class: 'in', type: 'search', placeholder: 'Standorte durchsuchen', value: admQ });
  const tb = h('tbody');
  const fill = () => {
    tb.textContent = ''; const t = norm(admQ);
    const ls = S.locs.filter(l => !t || l._s.includes(t)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    for (const l of ls.slice(0, 400)) tb.append(h('tr', { tabindex: '0', onclick: () => { editing = Object.assign({}, clean(l), { cats: l.cats.slice() }); renderAdmin(); } },
      h('td', {}, l.name, l.active === false ? h('small', {}, ' · ausgeblendet') : null, !hasPos(l) ? h('small', { style: 'color:var(--red)' }, ' · ohne Position') : null), h('td', { class: 'hide-s' }, h('small', {}, l.cats.map(catName).join(', '))), h('td', {}, h('small', {}, [l.zip, l.city].filter(Boolean).join(' ')))));
    if (!ls.length) tb.append(h('tr', {}, h('td', { colspan: '3' }, h('small', {}, 'Keine Treffer.'))));
  };
  inp.addEventListener('input', () => { admQ = inp.value; fill(); });
  body.append(h('div', { class: 'tb' }, inp, h('button', { class: 'btn', onclick: () => { admTab = 'imp'; renderAdmin(); } }, 'Aus Excel importieren'), h('button', { class: 'btn pri', onclick: () => { editing = { id: null, name: '', cats: [], street: '', zip: '', city: '', extra: '', phone: '', email: '', web: '', hours: '', desc: '', lat: null, lng: null, active: true }; renderAdmin(); } }, 'Neuer Standort')),
    h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, h('th', {}, S.locs.length + ' Standorte'), h('th', { class: 'hide-s' }, 'Angebot'), h('th', {}, 'Ort'))), tb));
  fill();
}
function admForm(body) {
  const e = editing, msg = h('div', { class: 'msg' });
  const f = (key, label, cls, attrs) => { const i = h(attrs && attrs.area ? 'textarea' : 'input', Object.assign({ class: 'in', value: e[key] == null ? '' : e[key] }, attrs && attrs.area ? { rows: 3 } : {}, attrs || {}));
    if (attrs && attrs.area) i.value = e[key] || ''; i.addEventListener('input', () => e[key] = i.value); return h('label', { class: cls || '' }, label, i); };
  const chips = h('div', { class: 'chips' });
  const used = new Set(S.locs.flatMap(l => l.cats).concat(e.cats));
  const chip = c => { const b = h('button', { type: 'button', 'aria-pressed': e.cats.includes(c.key), onclick: () => { const i = e.cats.indexOf(c.key); i < 0 ? e.cats.push(c.key) : e.cats.splice(i, 1); b.setAttribute('aria-pressed', i < 0); } }, c.name); return b; };
  for (const c of S.categories.filter(c => used.has(c.key)).sort((a, b) => a.name.localeCompare(b.name, 'de'))) chips.append(chip(c));
  const newCat = h('input', { class: 'in', placeholder: 'Weitere Kategorie', style: 'width:200px;height:30px;font-size:12.5px' });
  newCat.addEventListener('keydown', ev => { if (ev.key !== 'Enter') return; ev.preventDefault(); const k = catKeyFor(newCat.value); if (!k) return; if (!e.cats.includes(k)) e.cats.push(k); newCat.value = ''; renderAdmin(); });
  chips.append(newCat);
  const lat = h('input', { class: 'in', inputmode: 'decimal', placeholder: 'Breite', value: e.lat == null ? '' : e.lat, 'aria-label': 'Breitengrad' });
  const lng = h('input', { class: 'in', inputmode: 'decimal', placeholder: 'Länge', value: e.lng == null ? '' : e.lng, 'aria-label': 'Längengrad' });
  lat.addEventListener('input', () => e.lat = parseFloat(lat.value.replace(',', '.'))); lng.addEventListener('input', () => e.lng = parseFloat(lng.value.replace(',', '.')));
  const say = (t, cls) => { msg.textContent = t; msg.className = 'msg ' + (cls || ''); };
  const geoBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    const adr = [e.street, e.zip, e.city].filter(Boolean).join(' ');
    if (!adr.trim()) return say('Bitte zuerst Straße und Ort eintragen.', 'err');
    geoBtn.disabled = true; say('Adresse wird gesucht …');
    let hit = null, reached = false;
    for (const tpl of [S.settings.geocoder || CONFIG.geocoder].concat(GEOCODERS.filter(g => g !== (S.settings.geocoder || CONFIG.geocoder)))) {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 7000);
        const r = await fetch(tpl.replace('{q}', encodeURIComponent(adr)), { headers: { Accept: 'application/json' }, signal: ctl.signal }); clearTimeout(t);
        if (!r.ok) continue;
        reached = true;
        const j = await r.json(); hit = Array.isArray(j) ? j[0] : (j.features && j.features[0]);
        if (hit) break;
      } catch (err) {}
    }
    if (hit) {
      e.lat = +(+(hit.lat || hit.geometry.coordinates[1])).toFixed(6); e.lng = +(+(hit.lon || hit.geometry.coordinates[0])).toFixed(6); lat.value = e.lat; lng.value = e.lng;
      say(inFeature(e.lng, e.lat, { properties: D.bistum.properties, geometry: D.bistum.geometry }) ? 'Position gefunden.' : 'Position gefunden – sie liegt außerhalb des Erzbistums.', 'ok');
    } else if (reached) say('Adresse nicht gefunden. Bitte Schreibweise prüfen oder die Position auf der Karte setzen.', 'err');
    else say('Diese Umgebung lässt keine Verbindung zu den Adressdiensten zu (z. B. in einer Vorschau). Bitte die Position auf der Karte setzen.', 'err');
    geoBtn.disabled = false;
  } }, 'Position aus Adresse ermitteln');
  const pickBtn = h('button', { class: 'btn', type: 'button', onclick: () => startPick() }, 'Auf Karte setzen');
  const act = h('input', { type: 'checkbox' }); act.checked = e.active !== false; act.addEventListener('change', () => e.active = act.checked);
  const del = h('button', { class: 'btn danger', type: 'button', onclick: async () => {
    if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Wirklich löschen?'; return; }
    const orig = S.locs.find(l => l.id === e.id); S.locs = S.locs.filter(l => l !== orig);
    try { await Store.deleteLocation(orig, S.locs); } catch (err) { S.locs.push(orig); return say('Löschen fehlgeschlagen: ' + err.message, 'err'); }
    editing = null; dataChanged(); renderAdmin();
  } }, 'Löschen');
  const save = h('button', { class: 'btn pri', type: 'button', onclick: async () => {
    if (!e.name.trim()) return say('Bitte einen Namen eintragen.', 'err');
    if (!e.cats.length) return say('Bitte mindestens ein Angebot auswählen.', 'err');
    if (!isFinite(e.lat) || !isFinite(e.lng) || e.lat == null) return say('Bitte die Position ermitteln oder auf der Karte setzen.', 'err');
    save.disabled = true; say('Wird gespeichert …');
    const prev = S.locs.slice(); let rec = S.locs.find(l => l.id === e.id);
    if (rec) Object.assign(rec, e, { demo: false }); else { rec = Object.assign({}, e, { id: 'loc-' + Date.now().toString(36) }); S.locs.push(rec); }
    delete rec.demo;
    try { await Store.saveLocation(rec, S.locs); } catch (err) { S.locs = prev; save.disabled = false; return say('Speichern fehlgeschlagen: ' + err.message, 'err'); }
    assign(rec); editing = null; dataChanged(); renderAdmin();
  } }, 'Speichern');
  body.append(h('div', { class: 'form' },
    f('name', 'Name', 'full'),
    h('div', { class: 'full fl' }, 'Angebote', chips),
    f('street', 'Straße und Hausnummer'), h('div', { style: 'display:grid;grid-template-columns:110px 1fr;gap:10px' }, f('zip', 'PLZ'), f('city', 'Ort')),
    f('extra', 'Adresszusatz (z. B. Haus M, Eingang L)', 'full'),
    h('div', { class: 'full fl' }, 'Position', h('div', { class: 'geo', style: 'margin-top:6px' }, geoBtn, pickBtn, lat, lng)),
    h('div', { class: 'full' }, msg),
    f('phone', 'Telefon'), f('email', 'E-Mail'), f('web', 'Website'), f('hours', 'Öffnungszeiten'),
    f('desc', 'Beschreibung', 'full', { area: true }),
    h('label', { class: 'full', style: 'display:flex;gap:8px;align-items:center;font-size:13px;font-weight:400' }, act, 'Auf der Karte anzeigen')),
    h('div', { class: 'actions' }, save, h('button', { class: 'btn', onclick: () => { editing = null; renderAdmin(); } }, 'Abbrechen'), h('span', { class: 'sp' }), e.id ? del : null));
}
let pickMarker = null;
function startPick() {
  picking = editing; adm.classList.remove('on'); root.classList.add('picking'); $('#pickbar').classList.add('on');
  if (isFinite(picking.lat) && picking.lat != null) { pickMarker = new maplibregl.Marker({ color: '#a91715' }).setLngLat([picking.lng, picking.lat]).addTo(map); }
}
function pickDone(ll) {
  if (ll) { picking.lat = +ll.lat.toFixed(6); picking.lng = +ll.lng.toFixed(6); }
  if (pickMarker) { pickMarker.remove(); pickMarker = null; }
  picking = null; root.classList.remove('picking'); $('#pickbar').classList.remove('on'); adm.classList.add('on'); renderAdmin();
}
$('#pickx').addEventListener('click', () => pickDone(null));
function dataChanged() { updateLocSource(); renderCats(); applyStage(); }

function admMap(body) {
  const cur = activeProvider().id;
  const anyTested = Object.keys(S.provStatus).length > 0, allBad = anyTested && !Object.values(S.provStatus).some(Boolean);
  body.append(h('h4', {}, 'Detailkarte für die dritte Zoomstufe'),
    h('p', { class: 'hint' }, 'Übersicht und Regionen zeichnet der Explorer immer mit der integrierten Karte. Erst beim Zoom in einen Bezirk oder eine Pfarrei lädt er zusätzlich die hier gewählte Detailkarte.' + (S.used ? ' Gerade aktiv: ' + S.used.name + '.' : '')));
  if (Tiles.ok) body.append(h('p', { class: 'hint', style: 'color:#1f6b3a' }, 'Die mitgelieferte OpenStreetMap-Karte (Stand ' + Tiles.man.osm + ') liegt neben der Seite und wird verwendet. Mit „Automatisch“ ist kein Online-Dienst nötig; ein gezielt gewählter Dienst ersetzt sie in der dritten Zoomstufe.'));
  if (allBad && !Tiles.ok) body.append(h('p', { class: 'hint', style: 'color:var(--red-d)' }, 'Von dieser Seite aus ist gerade kein externer Kartendienst erreichbar. In geschützten Vorschauen (zum Beispiel der Claude-Vorschau) ist das immer so, weil sie jede Verbindung nach außen sperren. Die integrierte Karte bleibt sichtbar.'));
  for (const p of providers()) {
    const rb = h('input', { type: 'radio', name: 'prov' }); rb.checked = p.id === cur;
    let st = null;
    if (p.type !== 'builtin' && p.type !== 'auto' && p.id in S.provStatus) st = h('span', { class: 'st ' + (S.provStatus[p.id] ? 'good' : 'bad') }, S.provStatus[p.id] ? (S.used === p ? 'aktiv' : 'erreichbar') : 'nicht erreichbar');
    const row = h('label', { class: 'prov' + (p.id === cur ? ' sel' : '') }, rb, h('span', { class: 't' }, h('b', {}, p.name), h('small', {}, p.note || p.url)), st,
      p.builtin ? null : h('button', { class: 'del', onclick: async ev => { ev.preventDefault(); S.settings.customProviders = S.settings.customProviders.filter(x => x.id !== p.id); if (S.settings.provider === p.id) S.settings.provider = 'auto'; await saveSettings(); await reloadProvider(); renderAdmin(); } }, 'Entfernen'));
    rb.addEventListener('change', async () => { S.settings.provider = p.id; await saveSettings(); await reloadProvider(); renderAdmin(); });
    body.append(row);
  }
  const test = h('button', { class: 'btn', onclick: async () => { test.disabled = true; test.textContent = 'Wird geprüft …';
    await Promise.all(providers().filter(p => p.type !== 'builtin' && p.type !== 'auto').map(async p => { S.provStatus[p.id] = (await probe(p)).ok; })); renderAdmin(); } }, 'Alle Dienste prüfen');
  body.append(h('div', { class: 'actions', style: 'margin-top:12px' }, test));
  const n = { name: '', type: 'vector', url: '', attribution: '', key: '' };
  const inp = (k, ph) => { const i = h('input', { class: 'in', placeholder: ph }); i.addEventListener('input', () => n[k] = i.value.trim()); return i; };
  const sel = h('select', {}, h('option', { value: 'vector' }, 'Vektor (Style-JSON-Adresse)'), h('option', { value: 'raster' }, 'Raster (Kachel-Adresse mit {z}/{x}/{y} oder WMS mit {bbox-epsg-3857})'));
  sel.addEventListener('change', () => n.type = sel.value);
  const msg = h('div', { class: 'msg' });
  body.append(h('h4', {}, 'Eigene Basiskarte hinzufügen'),
    h('div', { class: 'form' }, h('label', {}, 'Name', inp('name', 'z. B. Stadtplan hell')), h('label', {}, 'Art', sel),
      h('label', { class: 'full' }, 'Adresse', inp('url', 'https://…')), h('label', {}, 'Quellenangabe', inp('attribution', '© …')),
      h('label', {}, 'API-Schlüssel (nur falls nötig, ersetzt {key} in der Adresse)', inp('key', ''))),
    h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: async () => {
      if (!n.name || !/^https:\/\//.test(n.url)) { msg.textContent = 'Bitte Name und eine https-Adresse angeben.'; msg.className = 'msg err'; return; }
      (S.settings.customProviders = S.settings.customProviders || []).push(Object.assign({ id: 'c-' + Date.now().toString(36) }, n));
      await saveSettings(); renderAdmin();
    } }, 'Hinzufügen'), msg));
  const geo = h('input', { class: 'in', value: S.settings.geocoder || CONFIG.geocoder });
  geo.addEventListener('change', async () => { S.settings.geocoder = geo.value.trim(); await saveSettings(); });
  body.append(h('h4', {}, 'Adresssuche'), h('p', { class: 'hint' }, 'Dienst, der im Standort-Formular aus einer Adresse die Position ermittelt. Voreingestellt ist Nominatim von OpenStreetMap; antwortet er nicht, fragt der Explorer Photon (Komoot). Beide ohne API-Schlüssel. {q} steht für die Adresse.'), geo);
}
async function saveSettings() { try { await Store.saveSettings(S.settings); } catch (e) { Store.error = e.message; } }
async function reloadProvider() {
  const prov = await resolveProvider();
  map.setStyle(baseStyle(prov), { diff: false });
  map.once('styledata', () => { applyStage(); });
}
function admSp(body) {
  const c = Store.cfg, msg = h('div', { class: 'msg' + (Store.error ? ' err' : '') }, Store.mode === 'sharepoint' ? 'Verbunden mit ' + Store.siteUrl() : Store.error ? 'Keine Verbindung: ' + Store.error : '');
  const say = (t, cls) => { msg.textContent = t; msg.className = 'msg ' + (cls || ''); };
  const inp = (k, label, ph) => { const i = h('input', { class: 'in', value: c[k] || '', placeholder: ph || '' }); i.addEventListener('input', () => c[k] = i.value.trim()); return h('label', {}, label, i); };
  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { say(e.message, 'err'); } btn.disabled = false; };
  const connect = h('button', { class: 'btn pri', onclick: () => busy(connect, async () => {
    LS.set('bx.sp', c); say('Verbindung wird geprüft …'); await Store.init();
    if (Store.mode !== 'sharepoint') return say(Store.siteUrl() ? 'Keine Verbindung: ' + Store.error : 'Bitte die Adresse der SharePoint-Website eintragen.', 'err');
    S.settings = await Store.loadSettings(); S.locs = await Store.loadLocations(); S.locs.forEach(assign); dataChanged(); renderAdmin();
  }) }, 'Verbinden');
  const prov = h('button', { class: 'btn', onclick: () => busy(prov, async () => { LS.set('bx.sp', c); say('Listen werden angelegt …'); await Store.provision(); await Store.init(); say('Listen sind bereit.', 'ok'); renderAdmin(); }) }, 'Listen anlegen');
  const seed = h('button', { class: 'btn', onclick: () => busy(seed, async () => {
    if (Store.mode !== 'sharepoint') return say('Bitte zuerst verbinden.', 'err');
    let i = 0; for (const l of D.locations) { const r = Object.assign({}, l); delete r.id; await Store.saveLocation(r); say('Beispieldaten werden geschrieben … ' + (++i) + ' / ' + D.locations.length); }
    S.locs = await Store.loadLocations(); S.locs.forEach(assign); dataChanged(); say('Beispieldaten geschrieben.', 'ok');
  }) }, 'Beispieldaten in die Liste schreiben');
  const ta = h('textarea', { rows: 5, placeholder: 'JSON hier einfügen …', spellcheck: 'false' });
  body.append(h('h4', {}, 'Verbindung'),
    h('p', { class: 'hint' }, 'Liegt die Seite in SharePoint, erkennt der Explorer die Website selbst. Standorte und Einstellungen liest und schreibt er dann über die beiden Listen; wer was ändern darf, regeln die Berechtigungen der Listen. Ohne Verbindung bleiben Änderungen in diesem Browser.'),
    h('div', { class: 'form' }, h('div', { class: 'full' }, inp('siteUrl', 'Adresse der SharePoint-Website', Store.siteUrl() || 'https://…sharepoint.com/sites/…')), inp('locationsList', 'Liste für Standorte'), inp('settingsList', 'Liste für Einstellungen')),
    h('div', { class: 'actions' }, connect, prov, seed), h('div', { style: 'margin-top:10px' }, msg),
    h('h4', {}, 'Spalten der Standortliste'),
    h('p', { class: 'hint', html: '<code>Title</code> (Name) · ' + SP_FIELDS.map(f => '<code>' + f[0] + '</code>').join(' · ') + '<br>Kategorien stehen als Namen, mit Semikolon getrennt, z. B. <code>Suchthilfe; Wohnungslosenhilfe</code>. Eine neue Kategorie entsteht, sobald ein Name zum ersten Mal vorkommt. Die Einstellungsliste braucht <code>Title</code> und <code>Wert</code> (mehrzeiliger Text).' + (Store.mode === 'sharepoint' && Store.fields && !Store.fields.has('Adresszusatz') ? '<br><b>Der Liste fehlt die Spalte <code>Adresszusatz</code>.</b> „Listen anlegen“ ergänzt sie, ohne Einträge zu ändern.' : '') }),
    h('h4', {}, 'Daten übertragen'),
    h('div', { class: 'actions', style: 'margin-top:0' },
      h('button', { class: 'btn', onclick: async ev => { const t = JSON.stringify(S.locs.map(clean)); ta.value = t; try { await navigator.clipboard.writeText(t); ev.target.textContent = 'Kopiert'; } catch (e) { ta.select(); } } }, 'Alle Standorte als JSON kopieren'),
      h('button', { class: 'btn', onclick: async () => { try { const arr = JSON.parse(ta.value); if (!Array.isArray(arr)) throw 0;
        const ok = arr.filter(l => l && l.name && isFinite(l.lat) && isFinite(l.lng)).map(l => Object.assign({ cats: [], id: 'loc-' + Math.random().toString(36).slice(2, 9) }, l));
        if (Store.mode === 'sharepoint') { for (const l of ok) { delete l.spId; await Store.saveLocation(l); } S.locs = await Store.loadLocations(); } else { S.locs = ok; LS.set('bx.locations', ok); }
        S.locs.forEach(assign); dataChanged(); say(ok.length + ' Standorte übernommen.', 'ok'); } catch (e) { say('Das ist kein gültiges Standort-JSON.', 'err'); } } }, 'JSON einlesen'),
      Store.mode === 'local' && LS.get('bx.locations', null) ? h('button', { class: 'btn danger', onclick: () => { LS.del('bx.locations'); S.locs = D.locations.map(l => Object.assign({}, l)); S.locs.forEach(assign); dataChanged(); renderAdmin(); } }, 'Auf Beispieldaten zurücksetzen') : null),
    h('div', { style: 'margin-top:10px' }, ta));
}


/* ------------------------------------------------------------------ responsive shell */
function onResize() {
  if (!root.clientWidth || !root.clientHeight) return;
  measurePage();
  const { W, H, layout } = P, size = isCol() && W >= 900 && H >= 480 ? 'wide' : 'compact', changed = root.dataset.layout !== layout || root.dataset.size !== size || !onResize.done;
  root.dataset.size = size; root.dataset.layout = layout; root.dataset.short = P.short ? '1' : '0'; root.dataset.narrow = W < 480 ? '1' : '0'; root.dataset.big = layout === 'sheet' && W >= 560 ? '1' : '0';
  { const a = $('#admbtn'); if (a) (W >= 480 ? $('#top') : $('#bfoot')).append(a); }
  { const g = $('#groups'), at = P.short ? $('#body') : $('#hold'); if (g.parentNode !== at) P.short ? at.prepend(g) : at.append(g); }   // on a phone on its side the icons scroll with the list
  if (changed) {
    onResize.done = true;
    if (isCol()) sheet.off(); else { sheet.on(); sheet.refresh(); }
    if (map) { attribution(); if (map.getLayer('loc-ov')) updateLocLayers(); }
  }
  if (S.locs.length) { renderCats(); fitTitle(); renderDek(); fadeEnd(); if (S.sticky) fitArticle(); }
  if (!isCol()) moveSheet(changed && S.sticky ? 'fit' : sheet.index, true);
  if (map) { settling = true; map.resize(); clearTimeout(onResize.t); onResize.t = setTimeout(() => { moveSheet(changed && S.sticky ? 'fit' : sheet.index, true); refit(true); settling = false; }, 100); }
}
let attr = null;
function attribution() {
  if (attr) map.removeControl(attr);
  attr = new maplibregl.AttributionControl({ compact: !isCol() || P.short || P.W < 1360, customAttribution: 'Grenzen: Erzbistum Berlin, © GeoBasis-DE / BKG' + (Tiles.ok ? '' : ' · Natural Earth') });
  map.addControl(attr, 'bottom-right'); const e = $('.maplibregl-ctrl-attrib'); if (e) { e.classList.remove('maplibregl-compact-show'); e.removeAttribute('open'); }
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  onResize();
  await Store.init();
  S.settings = await Store.loadSettings();
  if (S.settings.categories) S.categories = S.settings.categories.map(c => Object.assign({}, c));
  try { S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l)); } catch (e) { Store.error = e.message; S.locs = D.locations.map(l => Object.assign({}, l)); }
  S.locs.forEach(assign);
  (LS.get('bx.cats', []) || []).forEach(k => S.categories.some(c => c.key === k) && S.cats.add(k));
  await Tiles.init();
  await setupWorker();
  const prov = await resolveProvider();
  const bb = BB;
  renderHead(); renderPanel(); moveSheet('fit', true);
  map = new maplibregl.Map({ trackResize: false, locale: { 'Map.Title': 'Karte. Alle Standorte stehen auch in der Liste.' }, container: $('#map'), style: baseStyle(prov), bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], fitBoundsOptions: { padding: padding() },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 17, renderWorldCopies: false, fadeDuration: 200 });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  map.getCanvasContainer().append($('#ann'));   // words are part of the map: wheel and drag reach it through them
  attribution();
  window.__bx = { map, S, setScope, setView, focusLocation, openAdmin, Store, Tiles, root, findAll };
  // a detail map is only dropped when its tiles fail and none has ever loaded (single missing tiles at the coverage edge are normal)
  let bmOk = 0, bmErr = 0;
  map.on('sourcedata', e => { if (e.tile && String(e.sourceId).startsWith('bm')) bmOk++; });
  map.on('styledata', () => { bmOk = 0; bmErr = 0; });
  map.on('error', e => { if (e && e.error && (!e.sourceId || window.BX_DEBUG)) console.warn('[Bistumsexplorer]', e.error.message || e.error);
    if (e && e.sourceId && String(e.sourceId).startsWith('bm') && S.providerOk && ++bmErr >= 6 && !bmOk) { S.providerOk = false; S.provStatus[(S.used || {}).id] = false; applyStage(); } });
  map.on('load', () => {
    applyStage(); moveSheet('fit', true);
    refit(true); drawWords(true); $('#boot').classList.add('done'); setTimeout(() => $('#boot').remove(), 400);
    if (location.hash === '#verwaltung') openAdmin();
  });
  map.on('idle', () => { if (stage() === 3 && !flying && quarters().map(q => q.name).join() !== placeKey) drawWords(false); });   // names of quarters arrive with the tiles
  map.on('move', () => { if (!flying) placeWords(); });
  map.on('moveend', () => { if (!flying && !nudge) onUserMoveEnd(); });
  map.on('wheel', e => { const o = e.originalEvent, r = map.getCanvas().getBoundingClientRect(); lastPoint = [o.clientX - r.left, o.clientY - r.top]; }); map.on('dragstart', () => { lastPoint = null; }); map.on('dblclick', e => { lastPoint = [e.point.x, e.point.y]; });
  map.on('mousemove', onMapMove);
  map.on('mouseout', () => { clearHover(); if (hovId) { hovId = null; setActive(S.sticky); } });
  map.on('click', onMapClick);
  root.addEventListener('touchstart', () => { touchMode = true; }, { passive: true, capture: true });
  root.addEventListener('mousemove', e => { if (e.movementX || e.movementY) touchMode = touchMode && e.sourceCapabilities ? e.sourceCapabilities.firesTouchEvents : false; }, { passive: true, capture: true });
  $('#zin').onclick = () => { lastPoint = null; map.zoomIn({ duration: 250 }); };
  $('#zout').onclick = () => { lastPoint = null; map.zoomOut({ duration: 250 }); };
  $('#home').onclick = () => setScope(null, null);
  root.querySelectorAll('#seg button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#admbtn').addEventListener('click', openAdmin);
  if (!mayAdmin()) $('#admbtn').remove();
  // link to the data explorer draft: next to the page where plain HTML files open, otherwise only if an address is configured
  const onSp = /\.sharepoint\.(com|de)$/.test(location.hostname);
  const dxUrl = CONFIG.dataExplorerUrl != null ? CONFIG.dataExplorerUrl : (typeof BX_DX_URL === 'string' && BX_DX_URL) || (onSp || location.protocol === 'file:' ? '' : (typeof BX_BASE === 'string' ? BX_BASE : '') + 'datenexplorer.html');
  if (dxUrl && CONFIG.dataExplorerUrl) { const l = $('#dxlink'); l.href = dxUrl; l.hidden = false; if (/^https?:/.test(dxUrl) && new URL(dxUrl).origin !== location.origin) { l.target = '_blank'; l.rel = 'noopener'; } }
  $('#grab').addEventListener('click', () => { if (!isCol()) sheet.to(sheet.index >= P.snaps.length - 1 ? 1 : sheet.index + 1); });
  adm.addEventListener('mousedown', e => { if (e.target === adm) closeAdmin(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (document.activeElement !== document.body && !e.composedPath().includes(root))) return;
    if (picking) pickDone(null); else if (adm.classList.contains('on')) { if (editing) { editing = null; renderAdmin(); } else closeAdmin(); }
    else if (root.dataset.find) { q.value = ''; runSearch(); } else if (S.sticky) closeCard(true); else if (!isCol() && P.snaps[sheet.index] === 'full') sheet.to(sheetIndex('fit')); else stepUp();
  });
  new ResizeObserver(onResize).observe(root);
}
const start = () => boot().catch(e => { $('#boot').textContent = 'Die Karte konnte nicht geladen werden. Bitte laden Sie die Seite neu.'; console.error(e); });
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('640 96px "Klar Inter"'), document.fonts.load('400 14px "Klar Inter"')]), new Promise(r => setTimeout(r, 2500))]).then(start, start); else start();
return { setScope, setView, openAdmin, destroy() { try { if (map) map.remove(); } catch (e) {} map = null; } };
}


function mount(el, cfg) {
  cfg = cfg || {};
  if (cfg.baseUrl) BX_BASE = cfg.baseUrl.replace(/\/?$/, '/');
  if (!BX_BASE && BX_WORKER_FILE) { var sc = document.querySelector('script[src*="bistumsexplorer.js"]'); if (sc) BX_BASE = sc.src.replace(/[^\/]*$/, ''); }
  if (!document.querySelector('style[data-bx-fonts]')) { var f = document.createElement('style'); f.setAttribute('data-bx-fonts', ''); f.textContent = BX_FONTS; document.head.appendChild(f); }
  // everything lives in a shadow root: styles of the surrounding page cannot leak in, and ours cannot leak out
  var host = el.shadowRoot || el.attachShadow({ mode: 'open' });
  host.innerHTML = '<style>' + BX_CSS + '</style>' + BX_TEMPLATE;
  if (!el.style.display) el.style.display = 'block';
  if (el.clientHeight < 80) el.style.height = cfg.height || '720px';
  return BX_START(host.querySelector('.bx'), cfg);
}
/* placeholders written into a page: <div data-bistumsexplorer data-base="…/" [data-height="720px"] [data-fullpage]></div> */
function mountPlaceholder(ph) {
  ph.setAttribute('data-bx-mounted', '');
  var cfg = Object.assign({}, window.BX_CONFIG);
  if (ph.getAttribute('data-base')) cfg.baseUrl = ph.getAttribute('data-base');
  if (ph.getAttribute('data-tiles')) cfg.tilesUrl = ph.getAttribute('data-tiles');
  if (ph.getAttribute('data-height')) cfg.height = ph.getAttribute('data-height');
  if (ph.getAttribute('data-site')) cfg.sharepoint = Object.assign({}, cfg.sharepoint, { siteUrl: ph.getAttribute('data-site') });
  if (ph.getAttribute('data-datenexplorer-url')) cfg.dataExplorerUrl = ph.getAttribute('data-datenexplorer-url');
  if (ph.getAttribute('data-bistumsexplorer-url')) cfg.explorerUrl = ph.getAttribute('data-bistumsexplorer-url');
  if (ph.hasAttribute('data-standalone')) cfg.standalone = true;
  var editing = /[?&]Mode=Edit/i.test(location.search);
  if (!ph.hasAttribute('data-fullpage') || editing) {
    if (ph.hasAttribute('data-fullpage')) cfg.height = '600px';   // while the page is being edited the map stays inside its web part
    return mount(ph, cfg);
  }
  // full page: the map covers the whole window, including the surrounding page's own interface, until that page is left
  var layer = document.createElement('div');
  layer.setAttribute('data-bx-layer', '');
  layer.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#fff';
  document.body.appendChild(layer);
  var path = location.pathname, overflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  var watch = setInterval(function () {
    if (ph.isConnected && location.pathname === path && !/[?&]Mode=Edit/i.test(location.search)) return;
    clearInterval(watch); try { app.destroy(); } catch (e) {} layer.remove(); document.documentElement.style.overflow = overflow; ph.removeAttribute('data-bx-mounted');
    if (ph.isConnected && location.pathname === path) mountPlaceholder(ph);   // same page, now in edit mode: continue inside the web part
  }, 400);
  var app = mount(layer, cfg);
  return app;
}
function scan() { var all = document.querySelectorAll('[data-bistumsexplorer]:not([data-bx-mounted])'); for (var i = 0; i < all.length; i++) mountPlaceholder(all[i]); }
window.Bistumsexplorer = { mount: mount, scan: scan };
scan();
