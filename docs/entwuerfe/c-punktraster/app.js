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
const RED = '#cc1517', INK = '#16181c';
const C = { water: '#dfe9ef', green: '#eef3ec', minor: '#ececef', mid: '#dfe1e5', main: '#cdd0d5', mw: '#b9bdc3', rail: '#dcdee2' };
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
            provider: null, providerOk: false, providerMsg: '', provStatus: {}, used: null, ptab: 'cats', active: null, provGlyphs: '', hover: null, preview: null, lastIn: {}, cam: null };
const LOOK_DEFAULT = { stage2: 'counts', context: 'ghost', pins: 'icons' };
const look = k => (S.settings.look || {})[k] || LOOK_DEFAULT[k];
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

/* ------------------------------------------------------------------ map style: white, and streets only inside an opened district */
function baseStyle(prov) {
  const z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
  const K = ['get', 'kind'], KD = ['get', 'kind_detail'], lit = a => ['literal', a], T = Tiles.ok;
  const src = { hole: { type: 'geojson', data: noFC() }, locs: { type: 'geojson', data: noFC() }, act: { type: 'geojson', data: noFC() }, edge: { type: 'geojson', data: noFC() } };
  const L = [{ id: 'bg', type: 'background', paint: { 'background-color': '#ffffff' } }];
  const style = { version: 8, sources: src, layers: L, glyphs: 'bxg://{fontstack}/{range}.pbf', transition: { duration: 350, delay: 0 } };
  S.base = [];                     // [layer id, opacity property]
  const add = (layer, prop) => { layer.paint = Object.assign({ [prop]: 0 }, layer.paint); layer.layout = Object.assign({ visibility: 'none' }, layer.layout); L.push(layer); S.base.push([layer.id, prop]); };
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  if (T) {
    src.osm = { type: 'vector', tiles: ['bxt://{z}/{x}/{y}'], minzoom: Tiles.man.minzoom, maxzoom: Tiles.man.maxzoom };
    const o = (id, sl, extra) => Object.assign({ id, source: 'osm', 'source-layer': sl }, extra);
    const WF = ['match', K, 'river', 1, 'canal', 0.7, 0.45];
    add(o('o-green', 'landuse', { type: 'fill', filter: ['in', K, lit(['forest', 'wood', 'park', 'cemetery', 'allotments', 'garden', 'golf_course', 'recreation_ground', 'zoo', 'village_green'])], paint: { 'fill-color': C.green, 'fill-antialias': false } }), 'fill-opacity');
    add(o('o-water', 'water', { type: 'fill', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.water } }), 'fill-opacity');
    add(o('o-waterline', 'water', { type: 'line', filter: ['==', ['geometry-type'], 'LineString'], layout: round, paint: { 'line-color': C.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, ['*', WF, 0.8], 11, ['*', WF, 1.6], 14, ['*', WF, 4], 17, ['*', WF, 10]] } }), 'line-opacity');
    const road = (id, filter, color, stops, minzoom) => add(o(id, 'roads', { type: 'line', minzoom, filter, layout: round, paint: { 'line-color': color, 'line-width': z(...stops) } }), 'line-opacity');
    road('o-minor', ['in', K, lit(['minor_road', 'other'])], C.minor, [12, 0.5, 14, 1.3, 17, 8], 12);
    add(o('o-rail', 'roads', { type: 'line', minzoom: 9, filter: ['==', K, 'rail'], paint: { 'line-color': C.rail, 'line-width': z(9, 0.6, 13, 1, 16, 2) } }), 'line-opacity');
    road('o-mid', ['all', ['==', K, 'major_road'], ['in', KD, lit(['secondary', 'tertiary', 'secondary_link', 'tertiary_link'])]], C.mid, [9, 0.4, 12, 1.2, 14, 2.6, 17, 10], 9);
    road('o-main', ['all', ['==', K, 'major_road'], ['in', KD, lit(['trunk', 'primary', 'trunk_link', 'primary_link'])]], C.main, [6, 0.4, 9, 1, 12, 2, 14, 3.6, 17, 12], 6);
    road('o-mw', ['==', K, 'highway'], C.mw, [6, 0.7, 9, 1.3, 11, 2.2, 14, 4.2, 17, 13], 6);
  } else {
    for (const k of ['roads', 'rails', 'water', 'rivers']) src[k] = { type: 'geojson', data: D[k] };
    add({ id: 'water', type: 'fill', source: 'water', paint: { 'fill-color': C.water } }, 'fill-opacity');
    add({ id: 'rivers', type: 'line', source: 'rivers', layout: round, paint: { 'line-color': C.water, 'line-width': z(6, 1, 12, 4) } }, 'line-opacity');
    add({ id: 'rails', type: 'line', source: 'rails', paint: { 'line-color': C.rail, 'line-width': 0.8 } }, 'line-opacity');
    add({ id: 'roads', type: 'line', source: 'roads', layout: round, paint: { 'line-color': ['match', ['get', 'c'], 1, C.mw, 2, C.main, C.mid], 'line-width': z(7, 0.8, 12, 2.4) } }, 'line-opacity');
  }
  src.pl = { type: 'geojson', data: { type: 'FeatureCollection', features: D.places.map(p => ({ type: 'Feature', properties: { name: p.n, kind: 'locality', kind_detail: p.n === 'Berlin' ? 'city' : p.t <= 2 ? 'town' : p.t === 3 ? 'village' : 'suburb', population_rank: p.n === 'Berlin' ? 12 : [0, 8, 6, 4, 3][p.t], min_zoom: [0, 5, 8, 9.5, 10.5][p.t] }, geometry: { type: 'Point', coordinates: p.c } })) } };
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
  const halo = { 'text-halo-color': '#ffffff', 'text-halo-width': 1.6, 'text-halo-blur': 0.4 }, off = { visibility: 'none' };
  L.push({ id: 'hole', type: 'fill', source: 'hole', paint: { 'fill-color': '#ffffff' } });   // white outside the opened district

  if (T) L.push({ id: 'o-road-name', type: 'symbol', source: 'osm', 'source-layer': 'roads', minzoom: 12.6, filter: NONE,
    layout: Object.assign({ 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Inter Regular'], 'text-size': 12, 'text-letter-spacing': 0.02, 'symbol-spacing': 420, 'text-max-angle': 28, 'text-padding': 10 }, off),
    paint: Object.assign({ 'text-color': '#6c7077' }, halo) });
  if (T) L.push({ id: 'o-quarter', type: 'symbol', source: 'osm', 'source-layer': 'places', minzoom: 10.5, filter: NONE,
    layout: Object.assign({ 'text-field': ['get', 'name'], 'text-font': ['Inter Medium'], 'text-size': 12, 'text-max-width': 7, 'text-padding': 10 }, off),
    paint: Object.assign({ 'text-color': '#6c7077' }, halo) });
  L.push({ id: 'o-place', type: 'symbol', source: T ? 'osm' : 'pl', filter: NONE,
    layout: Object.assign({ 'text-field': ['get', 'name'], 'text-font': ['Inter Medium'], 'text-size': 12, 'symbol-sort-key': ['-', 0, ['coalesce', ['get', 'population_rank'], 0]],
      'text-variable-anchor': ['center', 'left', 'right', 'top', 'bottom'], 'text-radial-offset': 1.7, 'text-justify': 'auto', 'text-max-width': 8, 'text-padding': 6 }, off),
    paint: Object.assign({ 'text-color': '#6c7077' }, halo) });
  if (T) L[L.length - 1]['source-layer'] = 'places';
  const live = ['case', ['boolean', ['feature-state', 'off'], false], 0, 1], T0 = { duration: 0, delay: 0 };
  L.push(
    { id: 'edge', type: 'symbol', source: 'edge', layout: { 'icon-image': 'edge', 'icon-allow-overlap': true, 'icon-padding': 2 } },   // invisible: keeps names off the outline
    { id: 'pin-name', type: 'symbol', source: 'locs', filter: ['!=', ['get', 'on'], true],
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Inter Medium'], 'text-size': 12, 'text-variable-anchor': ['left', 'right', 'bottom', 'top'], 'text-radial-offset': 1.65, 'text-justify': 'auto', 'text-max-width': 12, 'text-line-height': 1.15, 'text-padding': 1 },
      paint: Object.assign({ 'text-color': INK, 'text-opacity': live, 'text-opacity-transition': { duration: 200, delay: 0 } }, halo, { 'text-halo-width': 2 }) },
    { id: 'pins', type: 'symbol', source: 'locs',
      layout: { 'icon-image': ['concat', 'pin|', ['get', 'c']], 'icon-allow-overlap': true, 'icon-padding': 2, 'symbol-z-order': 'viewport-y' },
      paint: { 'icon-opacity': live, 'icon-opacity-transition': { duration: 200, delay: 0 } } },
    { id: 'pin-act', type: 'symbol', source: 'act', layout: { 'icon-image': ['concat', 'act|', ['get', 'c']], 'icon-allow-overlap': true, 'icon-ignore-placement': true }, paint: { 'icon-opacity-transition': T0 } },
    { id: 'act-name', type: 'symbol', source: 'act',
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Inter SemiBold'], 'text-size': 14, 'text-anchor': ['get', 'an'], 'text-offset': ['match', ['get', 'an'], 'left', lit([1.75, 0]), 'right', lit([-1.75, 0]), 'top', lit([0, 1.75]), lit([0, -1.75])], 'text-justify': 'auto', 'text-max-width': 11, 'text-line-height': 1.2, 'text-allow-overlap': true, 'text-padding': 0 },
      paint: Object.assign({ 'text-color': INK }, halo, { 'text-halo-width': 2.6 }) }
  );
  return style;
}
const NONE = ['==', ['get', 'kind'], '_'];
function noFC() { return { type: 'FeatureCollection', features: [] }; }
const ringsOf = f => { const g = f.geometry; return g.type === 'Polygon' ? [g.coordinates] : g.coordinates; };
function holeOf(rings) { return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-40, 20], [60, 20], [60, 80], [-40, 80], [-40, 20]]].concat(rings) } }; }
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

/* ------------------------------------------------------------------ plane: everything below works in Web Mercator, 0…1 */
const mX = lng => (lng + 180) / 360, mY = lat => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2;
const lngOf = x => x * 360 - 180, latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
const boxM = b => [mX(b[0]), mY(b[3]), mX(b[2]), mY(b[1])];
const reduceMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const EASE = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, OUT = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* camera that puts a box into a rectangle of the screen */
function camIn(m, r, maxZoom) {
  const W = root.clientWidth, H = root.clientHeight; let s = Math.min(r.w / (m[2] - m[0]), r.h / (m[3] - m[1])); if (!(s > 0)) return null;
  if (maxZoom) s = Math.min(s, 512 * Math.pow(2, maxZoom));
  return { s, x: (m[0] + m[2]) / 2 - (r.x + r.w / 2 - W / 2) / s, y: (m[1] + m[3]) / 2 - (r.y + r.h / 2 - H / 2) / s };
}
const toCam = c => ({ center: [lngOf(c.x), latOf(c.y)], zoom: Math.log2(c.s / 512) });
const nowCam = () => { const c = map.getCenter(); return { s: 512 * Math.pow(2, map.getZoom()), x: mX(c.lng), y: mY(c.lat) }; };
const at = (c, mx, my) => [(mx - c.x) * c.s + root.clientWidth / 2, (my - c.y) * c.s + root.clientHeight / 2];

/* ------------------------------------------------------------------ the grid. Every area is softened first; its edge becomes an even row of dots, a hexagonal lattice fills the inside.
   Between two areas one row stays empty, so every shape reads without a line. */
const pathM = new WeakMap();
function ringsM(f) { let p = pathM.get(f); if (!p) { p = ringsOf(f).map(poly => poly.map(r => { const o = new Float64Array(r.length * 2); r.forEach((q, i) => { o[2 * i] = mX(q[0]); o[2 * i + 1] = mY(q[1]); }); return o; })); pathM.set(f, p); } return p; }
/* areas painted as flat colours, one pixel per screen pixel: which area a point lies in is then a look-up */
function raster(shapes, box, scale) {
  const k = Math.min(1, 2200 / (Math.max(box[2] - box[0], box[3] - box[1]) * scale)), q = scale * k, W = Math.ceil((box[2] - box[0]) * q) + 4, H = Math.ceil((box[3] - box[1]) * q) + 4;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  shapes.forEach((polys, i) => { const p = new Path2D(); for (const poly of polys) for (const r of poly) { for (let i = 0; i < r.length; i += 2) { const px = (r[i] - box[0]) * q + 2, py = (r[i + 1] - box[1]) * q + 2; i ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath(); } x.fillStyle = `rgb(${i + 1},${200 - i * 3},${(i * 37 + 11) % 256})`; x.fill(p, 'evenodd'); });
  const d = x.getImageData(0, 0, W, H).data;
  return (mx, my) => { const px = Math.round((mx - box[0]) * q + 1.5), py = Math.round((my - box[1]) * q + 1.5); if (px < 0 || py < 0 || px >= W || py >= H) return -1; const i = (py * W + px) * 4, id = d[i] - 1;
    return d[i + 3] === 255 && id >= 0 && id < shapes.length && d[i + 1] === 200 - id * 3 && d[i + 2] === (id * 37 + 11) % 256 ? id : -1; };
}
function blurred(m, w, h, s) {
  const R = Math.ceil(s * 2.6), k = []; let sum = 0; for (let i = -R; i <= R; i++) { const v = Math.exp(-i * i / 2 / s / s); k.push(v); sum += v; } const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = m[y * w + x]; if (v) for (let i = Math.max(-R, -x); i <= R && x + i < w; i++) t[y * w + x + i] += v * k[i + R]; }
  for (let y = 0; y < h; y++) for (let i = Math.max(-R, -y); i <= R && y + i < h; i++) { const q = k[i + R] / sum / sum, a = y * w, b = (y + i) * w; for (let x = 0; x < w; x++) o[b + x] += t[a + x] * q; }
  return o;
}
/* closed lines where a field crosses zero */
const TURN = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3] };
function zeroLines(G, w, h) {
  const next = new Map(), pt = new Map(), P = (x, y) => G[y * w + x];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const a = P(x, y), b = P(x + 1, y), c = P(x + 1, y + 1), d = P(x, y + 1), t = TURN[(a > 0) + 2 * (b > 0) + 4 * (c > 0) + 8 * (d > 0)]; if (!t) continue;
    const id = [2 * (y * w + x), 2 * (y * w + x + 1) + 1, 2 * ((y + 1) * w + x), 2 * (y * w + x) + 1], xy = [() => [x + a / (a - b), y], () => [x + 1, y + b / (b - c)], () => [x + d / (d - c), y + 1], () => [x, y + a / (a - d)]];
    for (let i = 0; i < t.length; i += 2) { next.set(id[t[i]], id[t[i + 1]]); for (const e of [t[i], t[i + 1]]) if (!pt.has(id[e])) pt.set(id[e], xy[e]()); }
  }
  const out = []; while (next.size) { const s = next.keys().next().value, l = []; let e = s; while (next.has(e)) { l.push(pt.get(e)); const n = next.get(e); next.delete(e); e = n; } if (l.length > 3) out.push(l); } return out;
}
const SOFT = 0.6;                          // strength of the softening, in dot distances: the same for coast, regions and districts
/* → for every area: field (inside > 0) and its closed lines, in Mercator */
function softAreas(look, n, box, scale, px, gap) {
  const u = px / 4, pad = 9, W = Math.ceil((box[2] - box[0]) * scale / u) + 2 * pad, H = Math.ceil((box[3] - box[1]) * scale / u) + 2 * pad, lab = new Int16Array(W * H).fill(-1), X = i => box[0] + (i - pad + 0.5) * u / scale, Y = j => box[1] + (j - pad + 0.5) * u / scale, B = Array.from({ length: n }, () => [W, H, 0, 0]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let k = look(X(i), Y(j)); if (k < 0) for (const o of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) if ((k = look(X(i + o[0]), Y(j + o[1]))) >= 0) break; if (k < 0) continue; lab[j * W + i] = k; const b = B[k]; if (i < b[0]) b[0] = i; if (j < b[1]) b[1] = j; if (i > b[2]) b[2] = i; if (j > b[3]) b[3] = j; }
  const s = SOFT * 4, all = gap ? blurred(Float32Array.from(lab, v => v >= 0 ? 1 : 0), W, H, s) : null, z = 1 / (1 + Math.exp(-1.702 * gap / SOFT)), push = gap ? (z - 0.5) / (1 - z) : 0;
  return B.map((b, a) => {
    if (b[2] < b[0]) return null; const x0 = Math.max(0, b[0] - pad), y0 = Math.max(0, b[1] - pad), w = Math.min(W, b[2] + pad + 1) - x0, h = Math.min(H, b[3] + pad + 1) - y0, m = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (lab[(j + y0) * W + i + x0] === a) m[j * w + i] = 1;
    const F = blurred(m, w, h, s), G = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; G[k] = i && j && i < w - 1 && j < h - 1 ? F[k] - 0.5 - (all ? push * Math.max(0, all[(j + y0) * W + i + x0] - F[k]) : 0) || -1e-6 : -0.5; }
    const lines = zeroLines(G, w, h).map(l => { let A = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; A += p[0] * q[1] - q[0] * p[1]; } return { p: l.map(q => [X(q[0] + x0), Y(q[1] + y0)]), area: A / 32 }; });   // area in dot distances squared
    return { lines, at: (mx, my) => { const fx = (mx - box[0]) * scale / u + pad - 0.5 - x0, fy = (my - box[1]) * scale / u + pad - 0.5 - y0, i = Math.floor(fx), j = Math.floor(fy); if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return -1; const p = fx - i, q = fy - j, k = j * w + i; return (G[k] * (1 - p) + G[k + 1] * p) * (1 - q) + (G[k + w] * (1 - p) + G[k + w + 1] * p) * q; } };
  });
}
/* points at an even distance along a closed line */
function evenly(l, step) {
  const L = [0]; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const T = L[l.length], n = Math.max(3, Math.round(T / step)), out = [];
  for (let k = 0, i = 0; k < n; k++) { const t = T * k / n; while (L[i + 1] < t) i++; const p = l[i], q = l[(i + 1) % l.length], f = (t - L[i]) / (L[i + 1] - L[i] || 1); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } return out;
}
const HEX = Math.sqrt(3) / 2, RIM = 0.88;
function makeGrid(feats, box, scale, px, opt) {
  opt = opt || {}; const sm = px / scale, ry = sm * HEX, parts = [], own = [];
  feats.forEach((f, a) => { const P = ringsM(f), size = P.map(p => { const r = p[0]; let s = 0; for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) s += r[k] * r[i + 1] - r[i] * r[k + 1]; return Math.abs(s / 2); }), top = Math.max(...size), rest = [];
    P.forEach((p, i) => { if (size[i] < top && size[i] > 24 * sm * sm) { parts.push([p]); own.push(a); } else rest.push(p); }); parts.push(rest); own.push(a); });     // a large island stands on its own, with water around it
  const look = raster(parts, box, scale), A = softAreas(look, parts.length, box, scale, px, parts.length > 1 ? RIM : 0), mine = feats.map((f, a) => A.filter((s, k) => s && own[k] === a)), g = { sm, scale, px, feats, in: (a, x, y) => mine[a].some(s => s.at(x, y) > 0), x: [], y: [], a: [], rim: [], bin: new Map() };
  const key = (x, y) => Math.floor(x / sm) * 1048576 + Math.floor(y / sm), near = (x, y, r, fn) => { const k = Math.ceil(r); for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const b = g.bin.get(key(x + i * sm, y + j * sm)); if (b) for (const q of b) { const d = Math.hypot(g.x[q] - x, g.y[q] - y) / sm; if (d <= r) fn(q, d); } } };
  const add = (x, y, a, rim) => { const k = key(x, y), b = g.bin.get(k); if (b) b.push(g.x.length); else g.bin.set(k, [g.x.length]); g.x.push(x); g.y.push(y); g.a.push(a); g.rim.push(rim); };
  const free = (x, y, r, from) => { let ok = true; near(x, y, r, q => { if (q >= from) ok = false; }); return ok; };
  A.forEach((s, k) => { const a = own[k]; if (!s || a === opt.drop) return;
    const tiny = [], lines = []; for (const l of s.lines) (Math.abs(l.area) < 2.4 ? tiny : lines).push(l); const b = [9, 9, 0, 0], first = g.x.length;
    for (const l of lines) for (const p of l.p) { if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; }
    for (const l of lines) { const E = evenly(l.p, sm); E.forEach(p => { if (free(p[0], p[1], 0.66, first)) add(p[0], p[1], a, 1); }); }
    const islets = tiny.filter(l => l.area > 0).flatMap(l => l.p), move = [];
    for (let j = Math.floor(b[1] / ry) - 1; j * ry <= b[3] + ry; j++) { const off = j & 1 ? 0.5 : 0; for (let i = Math.floor(b[0] / sm - off) - 1; (i + off) * sm <= b[2] + sm; i++) { const x = (i + off) * sm, y = j * ry; const v = s.at(x, y); if (v <= 0 || islets.some(p => Math.hypot(p[0] - x, p[1] - y) < sm)) continue;
      let d = 9; if (v < 0.4985) near(x, y, 2.2, (q, e) => { if (g.rim[q] && q >= first && e < d) d = e; }); if (d < 0.7) continue; add(x, y, a, 0); if (d < 2.1) move.push(g.x.length - 1); } }
    // the rows next to the edge give way a little, so that the filling meets the edge without holes or clumps
    const ox = move.map(i => g.x[i]), oy = move.map(i => g.y[i]);
    for (let r = 0; r < 14; r++) move.forEach((i, k) => { let vx = 0, vy = 0; near(g.x[i], g.y[i], 1.02, (q, d) => { if (q === i || q < first) return; const f = (1.02 - d) * 0.42 / Math.max(d, 0.05); vx += (g.x[i] - g.x[q]) * f; vy += (g.y[i] - g.y[q]) * f; }); g.x[i] += vx + (ox[k] - g.x[i]) * 0.05; g.y[i] += vy + (oy[k] - g.y[i]) * 0.05; });
  });
  g.n = g.x.length; g.near = near; g.bin.clear(); for (let i = 0; i < g.n; i++) { const k = key(g.x[i], g.y[i]), b = g.bin.get(k); if (b) b.push(i); else g.bin.set(k, [i]); }
  return g;
}
/* nearest dot of the grid to a point, in the same area if possible */
function cellNear(g, mx, my, area) {
  let best = -1, bd = 1e9; g.near(mx, my, 6, (q, d) => { if (area >= 0 && g.a[q] !== area) d += 20; if (d < bd) { bd = d; best = q; } }); return best;
}
/* one area as a softened outline: for the white around an opened district */
const softCache = new Map();
function softShape(f, scale) {
  const id = S.view + f.properties.key + Math.round(Math.log2(scale) * 4); let r = softCache.get(id); if (r) return r;
  const box = boxM(f.properties.bbox), A = softAreas(raster([ringsM(f)], box, scale), 1, box, scale, 11, 0)[0], ring = l => { const p = l.p.map(q => [lngOf(q[0]), latOf(q[1])]); p.push(p[0]); return p; }, own = A.lines.filter(l => Math.abs(l.area) > 3);
  r = { rings: own.map(ring), lines: own.map(l => l.p) }; softCache.set(id, r); return r;
}

/* ------------------------------------------------------------------ the dots: one draw call per grid; radius and colour change on the graphics card */
const O0 = [mX(13.4), mY(52.52)];         // origin near Berlin keeps the numbers small and exact
const RECTS = 28;
const Field = {
  sets: [], gl: null, prog: null, rects: [], k: 1, kFrom: 1, kTo: 1, kT: 0,
  layer: { id: 'dots', type: 'custom', renderingMode: '2d', onAdd(m, gl) { Field.init(gl); }, onRemove() { Field.sets.forEach(s => { s.buf = null; }); }, render(gl) { Field.draw(gl); } },
  init(gl) {
    this.gl = gl; const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = this.prog = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, `precision highp float;attribute vec2 p;attribute vec3 r;attribute vec4 a,b;uniform vec2 uC,uP,uW;uniform float uS,uT,uD,uR,uX,uK;uniform vec4 uB[${RECTS}];uniform vec2 uBr[${RECTS}];varying vec4 vC;varying float vR;
      void main(){float t=clamp((uT-r.z)/uD,0.,1.);t=1.-pow(1.-t,3.);float q=mix(r.x,r.y,t)*uR;vec2 s=(p-uC)*uS+uP;
      for(int i=0;i<${RECTS};i++){vec2 d=abs(s-uB[i].xy)-uB[i].zw+uBr[i].x;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-uBr[i].x;float w=smoothstep(0.,uBr[i].y,e);w=w<.6?0.:w;q*=mix(1.,w,uK);}
      vR=q;vC=mix(a,b,t);gl_PointSize=q<.12?0.:(q*2.+2.)*uX;gl_Position=q<.12?vec4(2.,2.,0.,1.):vec4(s.x/uW.x*2.-1.,1.-s.y/uW.y*2.,0.,1.);}`));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, `precision highp float;varying vec4 vC;varying float vR;uniform float uX;void main(){float d=length(gl_PointCoord-.5)*(vR*2.+2.);float a=clamp((vR-d)*uX+.5,0.,1.)*vC.a;gl_FragColor=vec4(vC.rgb*a,a);}`));
    gl.linkProgram(p); this.at = {}; for (const n of ['p', 'r', 'a', 'b']) this.at[n] = gl.getAttribLocation(p, n); this.un = {}; for (const n of ['uC', 'uP', 'uW', 'uS', 'uT', 'uD', 'uR', 'uX', 'uK', 'uB', 'uBr']) this.un[n] = gl.getUniformLocation(p, n);
    this.sets.forEach(s => { s.buf = null; });
  },
  /* view: null = the map's own camera, or a function that returns { x, y, s, px, py } */
  add(g, view) {
    const n = g.n, ab = new ArrayBuffer(n * 28), s = { g, n, ab, f: new Float32Array(ab), u: new Uint8Array(ab), view, t0: 0, dur: 1, max: 0, dirty: true, buf: null, rects: true };
    for (let i = 0; i < n; i++) { s.f[i * 7] = g.x[i] - O0[0]; s.f[i * 7 + 1] = g.y[i] - O0[1]; }
    this.sets.push(s); return s;
  },
  /* move every dot from where it is now to a new radius and colour */
  paint(s, look, dur, delay) {
    const now = performance.now(), t = now - s.t0, q = reduceMotion(); let max = 0; const o = [0, 0, 0, 0, 0];
    for (let i = 0; i < s.n; i++) {
      const f = i * 7, u = i * 28, k = s.t0 ? OUT(clamp((t - s.f[f + 4]) / s.dur, 0, 1)) : 1; look(i, o);
      s.f[f + 2] = s.f[f + 2] + (s.f[f + 3] - s.f[f + 2]) * k; s.f[f + 3] = o[0]; const w = delay && !q ? delay(i) : 0; s.f[f + 4] = w; if (w > max) max = w;
      const empty = s.f[f + 2] < 0.05;
      for (let c = 0; c < 4; c++) { s.u[u + 20 + c] = empty ? o[c + 1] : s.u[u + 20 + c] + (s.u[u + 24 + c] - s.u[u + 20 + c]) * k; s.u[u + 24 + c] = o[c + 1]; }
    }
    s.t0 = now; s.dur = q ? 1 : dur || 300; s.max = max; s.dirty = true; map && map.triggerRepaint();
  },
  leave(s, dur, delay) { if (!s || s.gone) return; s.gone = true; this.paint(s, (i, o) => { const u = i * 28 + 24; o[0] = 0; o[1] = s.u[u]; o[2] = s.u[u + 1]; o[3] = s.u[u + 2]; o[4] = s.u[u + 3]; }, dur, delay); },
  room(rects, dur) { const now = performance.now(); if (rects) this.rects = rects; const to = rects ? 1 : 0; this.kFrom = this.kNow(now); this.kTo = to; this.kT = now; this.kD = reduceMotion() ? 1 : dur || 220; map && map.triggerRepaint(); },   // type gets room: dots under it shrink away
  kNow(now) { return this.kFrom + (this.kTo - this.kFrom) * OUT(clamp((now - this.kT) / (this.kD || 1), 0, 1)); },
  draw(gl) {
    const now = performance.now(), W = root.clientWidth, H = root.clientHeight, X = gl.drawingBufferWidth / W, cam = nowCam(); let busy = now < this.kT + (this.kD || 0) + 20;
    this.sets = this.sets.filter(s => { if (s.gone && now > s.t0 + s.dur + s.max + 40) { if (s.buf) gl.deleteBuffer(s.buf); return false; } return true; });
    if (!this.sets.length) return;
    gl.useProgram(this.prog); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const U = this.un, B = new Float32Array(RECTS * 4).fill(-1e5), R = new Float32Array(RECTS * 2).fill(1);
    this.rects.slice(0, RECTS).forEach((r, i) => { const p = r.m ? at(cam, r.m[0], r.m[1]) : [r.x, r.y]; B.set([p[0], p[1], r.hw, r.hh], i * 4); R.set([r.r || 0.01, r.soft || 8], i * 2); });
    gl.uniform2f(U.uW, W, H); gl.uniform1f(U.uX, X); gl.uniform1f(U.uK, this.kNow(now));
    for (const s of this.sets) {
      if (s.wait) { s.wait = false; s.t0 = now; } if (!s.buf) { s.buf = gl.createBuffer(); s.dirty = true; }
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); if (s.dirty) { gl.bufferData(gl.ARRAY_BUFFER, s.ab, gl.DYNAMIC_DRAW); s.dirty = false; }
      const v = s.view ? s.view(now, cam) : { x: cam.x, y: cam.y, s: cam.s, px: W / 2, py: H / 2 }; if (v.busy) busy = true;
      const A = this.at, one = (l, n, t, z, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, 28, o); if (gl.vertexAttribDivisor) gl.vertexAttribDivisor(l, 0); };
      one(A.p, 2, gl.FLOAT, false, 0); one(A.r, 3, gl.FLOAT, false, 8); one(A.a, 4, gl.UNSIGNED_BYTE, true, 20); one(A.b, 4, gl.UNSIGNED_BYTE, true, 24);
      gl.uniform2f(U.uC, v.x - O0[0], v.y - O0[1]); gl.uniform2f(U.uP, v.px, v.py); gl.uniform1f(U.uS, v.s); gl.uniform1f(U.uT, now - s.t0); gl.uniform1f(U.uD, s.dur); gl.uniform1f(U.uR, Math.min(s.cap || 1e9, v.s / s.g.scale));
      if (s.rects) { gl.uniform4fv(U.uB, B); gl.uniform2fv(U.uBr, R); } else { gl.uniform4fv(U.uB, new Float32Array(RECTS * 4).fill(-1e5)); gl.uniform2fv(U.uBr, new Float32Array(RECTS * 2).fill(1)); }
      gl.drawArrays(gl.POINTS, 0, s.n); if (now < s.t0 + s.dur + s.max + 40) busy = true;
    }
    if (busy) map.triggerRepaint();
  },
};

/* ------------------------------------------------------------------ layout: where the type stands and what is left for the picture */
const PX = () => { const W = root.clientWidth, H = root.clientHeight; return compact() ? { start: W >= 700 ? 10.5 : clamp(W / 52, 6.2, 8.4), region: W >= 760 ? 11 : clamp(W / 68, 5, 7) } : { start: H < 520 ? 6.4 : clamp(H / 88, 7.6, 12), lens: H < 520 ? 7 : clamp(H / 76, 9, 13), region: H < 520 ? 7 : clamp(H / 76, 8, 14) }; };
function rel(e) { const a = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
const colRight = () => compact() ? 0 : parseFloat(root.style.getPropertyValue('--m')) + parseFloat(root.style.getPropertyValue('--col'));
const cardUp = () => compact() && card.classList.contains('on') && S.sticky;
const floorY = () => root.clientHeight - (cardUp() && cardSheet ? cardSheet.px : sheet && sheet.active ? sheet.px : 0);
/* the free rectangle for a region or a district */
function freeRect() {
  const W = root.clientWidth, H = root.clientHeight;
  if (compact()) { const h = rel($('#head')), t = h.y + h.h + 14, b = floorY() - 18; return { x: 14, y: t, w: W - 28, h: Math.max(80, b - t) }; }
  const x = colRight() + clamp(W * 0.035, 24, 64), low = H < 520, y = low ? 16 : 44, r = low ? 64 : clamp(W * 0.035, 28, 64); return { x, y, w: Math.max(120, W - x - r), h: Math.max(120, H - y - (low ? 24 : 52)) };
}
let samples = null;
function samplePts() { if (!samples) { const b = boxM(D.bistum.properties.bbox), g = makeGrid([D.bistum], b, 900 / (b[3] - b[1]), 15); samples = { pts: g.x.map((x, i) => [(x - b[0]) / (b[2] - b[0]), (g.y[i] - b[1]) / (b[2] - b[0])]), a: (b[3] - b[1]) / (b[2] - b[0]) }; } return samples; }
let berC = null;
function BER() {                          // smallest circle around Berlin, found by stepping towards the farthest point
  if (berC) return berC; const P = []; for (const poly of ringsM(regIdx.pol.berlin)) { const r = poly[0]; for (let i = 0; i < r.length; i += 2) P.push([r[i], r[i + 1]]); }
  let x = P[0][0], y = P[0][1], far = 0; for (let k = 1; k < 400; k++) { let q = P[0], d = 0; for (const p of P) { const e = Math.hypot(p[0] - x, p[1] - y); if (e > d) { d = e; q = p; } } far = d; x += (q[0] - x) / (k + 1); y += (q[1] - y) / (k + 1); }
  return berC = { x, y, r: far * 1.035 };
}
/* the first screen: the largest silhouette that leaves the type alone; beside it, where there is room, Berlin once more, enlarged */
function solveStart() {
  if (compact() && S.cats.size && stage() === 1 && !(sheet && sheet.active && sheet.index > 0)) { const c = S.cats, p = S.preview; S.cats = new Set(); S.preview = null; renderHead(); const o = solveStart(); S.cats = c; S.preview = p; renderHead(); return o; }
  const W = root.clientWidth, H = root.clientHeight, m = boxM(D.bistum.properties.bbox), P = samplePts(), mw = m[2] - m[0], out = { lens: null };
  const camAt = (x, y, w) => ({ s: w / mw, x: m[0] + (W / 2 - x) / (w / mw), y: m[1] + (H / 2 - y) / (w / mw) });
  if (!compact()) {
    const f = freeRect(), low = H < 520, top = low ? 14 : clamp(H * 0.04, 24, 44), h = H - 2 * top, gap = clamp(W * 0.024, 24, 48), x0 = colRight() + clamp(W * 0.03, 20, 72), r = clamp(W * 0.03, 20, 56), aw = W - x0 - r;
    const bm = boxM(regIdx[S.view].berlin.properties.bbox), b = BER(), wide = (bm[2] - bm[0]) / (bm[3] - bm[1]), L = low ? 0.62 : 0.52;     // width of the enlarged Berlin, measured in silhouette heights
    let sh = Math.min(h, (aw - gap) / (1 / P.a + L)), d = Math.min(sh * L, 480), lens = d > 150; if (!lens) { sh = Math.min(h, aw * P.a); d = 0; }
    const sw = sh / P.a, tot = sw + (lens ? gap + d : 0), x = x0 + Math.max(0, aw - tot) * (lens ? 0.42 : 0.5), y = (H - sh) / 2; out.cam = camAt(x, y, sw);
    if (lens) { const s = d / (bm[2] - bm[0]), dh = d / wide, x1 = x + sw + gap, y1 = clamp(at(out.cam, b.x, b.y)[1] - dh * 0.5, 110, H - (low ? 24 : 56) - dh); out.lens = { s, x: x1 + (b.x - bm[0]) * s, y: y1 + (b.y - bm[1]) * s, box: [x1, y1, x1 + d, y1 + dh] }; }
    return out;
  }
  const hd = rel($('#head')), pad = 14, avoid = [{ x: hd.x - 10, y: 0, w: headW() + 18 + hd.x, h: hd.y + hd.h + 12 }, { x: 0, y: rel($('.say')).y, w: hd.x + (W >= 600 ? 320 : 208), h: (W >= 600 ? 84 : 60) + 8 }], bot = floorY() - (W < 600 ? 14 : 24), need = W >= 600 ? 0 : 36;
  let best = null;
  for (let w = Math.min(W - 2 * pad, (bot - 14) / P.a); w > 90 && !best; w *= 0.975) {
    const hgt = w * P.a, slack = W - 2 * pad - w;
    for (const k of W >= 600 ? [0.55, 0.7, 0.85, 1] : [1, 0.8]) { const x = pad + slack * k;
      for (let y = Math.max(16, hd.y); y + hgt + need * (w < W * 0.8 ? 0.4 : 1) <= bot; y += 6) if (P.pts.every(p => avoid.every(a => { const q = x + p[0] * w, r = y + p[1] * w; return q < a.x || q > a.x + a.w || r < a.y || r > a.y + a.h; }))) { const lost = bot - need - y - hgt; best = camAt(x, y + Math.max(0, lost) * 0.35, w); break; }
      if (best) break; } }
  out.cam = best || camAt(pad, hd.y + hd.h, Math.max(90, (bot - hd.y - hd.h) / P.a)); return out;
}
/* the head is as wide as its longest line, not as its box */
function headW() { const hd = $('#head'), x0 = hd.getBoundingClientRect().left; let r = 0; hd.querySelectorAll('#num,.say span').forEach(e => { if (e.offsetParent !== null) { const b = e.getBoundingClientRect(); if (b.width) r = Math.max(r, b.right - x0); } }); return r; }

/* ------------------------------------------------------------------ camera */
let start1 = null;                          // solution for the first screen
function targetCam() {
  if (S.district) return camIn(boxM(distIdx[S.view][S.district].properties.bbox), freeRect(), 14.4);
  if (S.region) return camIn(boxM(regIdx[S.view][S.region].properties.bbox), freeRect());
  return (start1 = solveStart()).cam;
}
let flyT = 0;
function fly(cam, opt) {
  opt = opt || {}; if (!cam) return; const c = toCam(cam);
  flying = true; root.classList.add('flying'); clearTimeout(flyT);
  const done = () => { flying = false; root.classList.remove('flying'); landed(); if (opt.then) opt.then(); };
  if (opt.instant || reduceMotion()) { map.jumpTo(c); done(); return; }
  if (opt.view) { map.jumpTo(c); flyT = setTimeout(done, opt.view); return; }   // the dots travel by themselves
  const dz = Math.abs(c.zoom - map.getZoom()); let ok = false; const once = () => { if (!ok) { ok = true; done(); } };
  map.stop(); map.flyTo(Object.assign(c, { duration: clamp(520 + dz * 130, 520, 900), curve: 1.2, easing: EASE, essential: true })); map.once('moveend', once);
}
function limits() {
  const all = D.bistum.properties.bbox, c = compact() || !S.region ? (start1 || solveStart()).cam : (start1 || solveStart()).cam; if (!c) return;
  fitZoom.all = Math.log2(c.s / 512); map.setMinZoom(Math.max(0, fitZoom.all - 0.35));
  const deg = 360 / (512 * Math.pow(2, fitZoom.all - 0.35)), mx = (all[0] + all[2]) / 2, my = (all[1] + all[3]) / 2, hx = root.clientWidth * deg * 1.1 + 2, hy = root.clientHeight * deg * 0.62 * 1.1 + 1;
  map.setMaxBounds([[mx - hx, my - hy], [mx + hx, my + hy]]);
  if (S.region) fitZoom.region = Math.log2(camIn(boxM(regIdx[S.view][S.region].properties.bbox), freeRect()).s / 512);
  if (S.district) fitZoom.district = Math.log2(targetCam().s / 512);
}
function landed() { drawOver(); if (S.after) { const f = S.after; S.after = null; f(); } }

/* ------------------------------------------------------------------ stage logic */
const stage = () => S.district ? 3 : S.region ? 2 : 1;
let main = null, lens = null, stageKey = '';
function setScope(region, district, opt) {
  opt = opt || {};
  if (district) region = distIdx[S.view][district].properties.region;
  const was = { st: stage(), region: S.region, district: S.district, cam: map && nowCam(), lens: start1 && start1.lens };
  S.region = region || null; S.district = district || null; S.hover = null; S.preview = null;
  if (!opt.keepCard) { closeCard(true, true); S.origin = null; }
  if (stage() !== was.st || S.region !== was.region || S.district !== was.district) { clearSearch(); if (!opt.tab) setTab(stage() === 3 || (S.cats.size && S.ptab === 'list') ? 'list' : stage() === 2 ? 'list' : 'cats'); }
  root.dataset.stage = stage(); renderHead(); renderPanel();
  if (sheet && sheet.active && opt.sheet !== false) { const i = stage() === 2 && root.clientHeight >= 700 && root.clientWidth < 600 ? 1 : 0; if (i) { setTab('list'); renderPanel(); } S.quiet = true; sheet.refresh(); sheet.to(i); S.quiet = false; }   // a region on a phone: map above, its districts below
  applyStage(was, opt);
}
function setView(v) {
  if (v === S.view) return;
  const c = map.getCenter(), wasDistrict = !!S.district;
  if (wasDistrict) S.lastIn[S.view] = S.district;
  S.view = v; 
  let d = null;
  if (wasDistrict) { const a = S.sticky || { lng: c.lng, lat: c.lat }, last = S.lastIn[v] && distIdx[v][S.lastIn[v]]; d = last && inFeature(a.lng, a.lat, last) ? S.lastIn[v] : districtAt(v, a.lng, a.lat).properties.key; }
  stageKey = ''; setScope(S.region, d, { keepCard: !!S.sticky, tab: true, sheet: false });
}
/* build the picture for the current stage and move the camera there */
function applyStage(was, opt) {
  opt = opt || {}; if (!map || !map.getSource('locs')) return;
  root.dataset.stage = stage();
  const st = stage(), v = S.view, cam = opt.camera === false ? nowCam() : targetCam(), key = [st, v, S.region, S.district, root.clientWidth, root.clientHeight, compact(), Math.round(cam.s)].join('|'), again = key === stageKey; stageKey = key;
  S.cam = cam; streets(st === 3); updateLocSource(cam.s); say(headline());
  if (again) { paint(260); limits(); if (opt.camera !== false) fly(cam, opt); else landed(); return; }
  const instant = opt.instant || reduceMotion() || !was, dur = instant ? 1 : 260, old = main, oldLens = lens, from = was && was.cam;
  const viaLens = !instant && !compact() && was && ((was.st === 1 && was.lens && st === 2 && S.region === 'berlin') || (was.st === 2 && was.region === 'berlin' && st === 1 && start1 && start1.lens)) && opt.camera !== false;
  $('#over').classList.remove('on'); root.classList.remove('wired'); Field.room(null, 120);
  const b = BER(); main = lens = null;
  if (st === 1) buildStart(cam); else if (st === 2) buildRegion(cam); else buildNear(cam);
  if (viaLens) {                         // Berlin opens out of the lens, and closes back into it
    const l = st === 2 ? was.lens : start1.lens, W = root.clientWidth, H = root.clientHeight, T = 760, t0 = performance.now(), small = { x: b.x, y: b.y, s: l.s, px: l.x, py: l.y }, bigCam = st === 2 ? cam : from, big = { x: b.x, y: b.y, s: bigCam.s, px: at(bigCam, b.x, b.y)[0], py: at(bigCam, b.x, b.y)[1] };
    const move = now => { let k = EASE(clamp((now - t0) / T, 0, 1)); if (st === 1) k = 1 - k; const s = small.s * Math.pow(big.s / small.s, k), e = (s - small.s) / (big.s - small.s); return { x: b.x, y: b.y, s, px: small.px + (big.px - small.px) * e, py: small.py + (big.py - small.py) * e, busy: now - t0 < T }; };
    const frozen = () => ({ x: from.x, y: from.y, s: from.s, px: W / 2, py: H / 2 });
    if (st === 2) { if (old) { old.view = frozen; Field.leave(old, 260); } if (oldLens) { oldLens.view = move; Field.leave(oldLens, 420); } main.view = move; dress(main, 460, i => 120 + near(main.g, i, b) * 160); setTimeout(() => { if (main) main.view = null; }, T + 40); }
    else { if (old) { old.view = move; Field.leave(old, 460); } const rest = lens.view; lens.view = move; dress(lens, 360, () => 240); setTimeout(() => { if (lens) lens.view = rest; }, T + 40); dress(main, 420, i => 260 + near(main.g, i, b) * 260); }
    limits(); fly(cam, { view: T }); return;
  }
  Field.leave(old, dur); Field.leave(oldLens, dur);
  const c = [cam.x, cam.y], first = !was || opt.intro;
  if (opt.intro && !reduceMotion()) { dress(main, 280, i => near(main.g, i, b) * 340 + (cellOn(main, i) ? 240 : 0)); if (lens) dress(lens, 280, i => 120 + near(lens.g, i, b) * 200 + (cellOn(lens, i) ? 260 : 0)); for (const s of [main, lens]) if (s) s.wait = true; }   // once, from Berlin outwards, locations last: 860 ms
  else { dress(main, first ? 1 : 420, first ? null : i => (opt.camera === false ? 60 : 300) + near(main.g, i, { x: c[0], y: c[1], r: 1 }) * 180); if (lens) dress(lens, first ? 1 : 420, () => 320); }
  if (st === 3 && !instant && (was.st !== 3 || was.district !== S.district)) dropPins(opt.camera === false ? 60 : 380);
  limits(); if (opt.camera === false) landed(); else fly(cam, { instant, then: opt.then });
}
function near(g, i, b) { if (!g.far) { let m = 0; g.dist = g.x.map((x, k) => { const d = Math.hypot(x - b.x, g.y[k] - b.y); if (d > m) m = d; return d; }); g.far = m || 1; } return g.dist[i] / g.far; }
function stepUp() { if (S.sticky) { closeCard(true); return; } if (S.district) setScope(S.region, null); else if (S.region) setScope(null, null); }

/* streets, water and names, only for an opened district */
function streets(on) {
  const provOn = on && S.providerOk && S.providerLayers.length > 0, f = on ? distIdx[S.view][S.district] : null;
  for (const [id, prop] of S.base) if (map.getLayer(id)) { map.setLayoutProperty(id, 'visibility', on && !provOn ? 'visible' : 'none'); map.setPaintProperty(id, prop, on && !provOn ? 1 : 0); }
  for (const id of S.providerLayers) map.getLayer(id) && map.setLayoutProperty(id, 'visibility', provOn ? 'visible' : 'none');
  map.getSource('hole').setData(f ? holeOf(softShape(f, S.cam.s).rings) : noFC());
  const inside = f ? ['within', f.geometry] : true, loc = ['==', ['get', 'kind'], 'locality'], berlin = S.region === 'berlin';
  const set = (id, flt) => { if (!map.getLayer(id)) return; const s = on && !provOn && flt; map.setLayoutProperty(id, 'visibility', s ? 'visible' : 'none'); if (s) map.setFilter(id, flt); };
  set('o-road-name', ['all', ['has', 'name'], inside]);
  set('o-quarter', berlin && ['all', ['in', ['get', 'kind'], ['literal', ['macrohood', 'neighbourhood']]], inside]);
  set('o-place', ['all', loc, ['!=', ['get', 'name'], 'Berlin'], ['any', ['>=', ['coalesce', ['get', 'population_rank'], 0], 5], ['>=', ['zoom'], 10.5]], inside]);
}

/* manual zooming moves between stages too */
let nudge = false; const glide = fn => { nudge = true; map.once('moveend', () => { nudge = false; }); fn(); };   // small moves the app makes itself
let lastPoint = null;                    // where the person zooms; null after buttons and keys
/* the region or district that fills most of the visible map; the place under the pointer counts extra */
function areaInView(level) {
  const v = S.view, r = freeRect(), b = { l: r.x, t: r.y, r: r.x + r.w, b: r.y + r.h }, n = 9, votes = new Map(), add = (x, y, w) => { const q = map.unproject([x, y]), f = D[v].features.find(f => inFeature(q.lng, q.lat, f)); if (f) { const k = level === 'region' ? f.properties.region : f.properties.key; votes.set(k, (votes.get(k) || 0) + w); } };
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) add(b.l + (b.r - b.l) * (i + .5) / n, b.t + (b.b - b.t) * (k + .5) / n, 1);
  const m = lastPoint || [(b.l + b.r) / 2, (b.t + b.b) / 2]; add(m[0], m[1], n * n * (lastPoint ? 1 : .35));
  if (level === 'region') { const q = [13.405, 52.52], p = map.project(q); if (p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b && map.getZoom() > fitZoom.all + 0.8) votes.set('berlin', (votes.get('berlin') || 0) + n * n * .3); }   // Berlin is small but usually what is meant
  let best = null, bv = 0; votes.forEach((w, k) => { if (w > bv) { bv = w; best = k; } }); return best;
}
function onUserMoveEnd() {               // a clear zoom is taken as "open this" or "go back": the picture settles on the next step
  if (flying || picking || !S.ready) return;
  const zm = map.getZoom(), st = stage();
  if (st === 1) { if (zm > fitZoom.all + 0.9) { setScope(areaInView('region'), null); } }
  else if (st === 2) {
    if (zm < fitZoom.region - 0.45) setScope(null, null);
    else if (zm > fitZoom.region + 1) { const k = areaInView('district'); if (k) setScope(null, k); else setScope(S.region, null); }
    else if (!areaInView('district')) setScope(S.region, null); else drawOver();
  } else if (zm < fitZoom.district - 0.8) setScope(S.region, null, { keepCard: false });
  else { const k = areaInView('district'); if (!k) setScope(null, S.district, { keepCard: true }); else if (k !== S.district && distIdx[S.view][k].properties.region === S.region) setScope(null, k, { camera: false, keepCard: true }); }
}

/* ------------------------------------------------------------------ the three pictures */
const GREY = [164, 171, 180, 255], DARK = [104, 111, 121, 255], EDGE = [127, 132, 140, 255], REDC = [204, 21, 23, 255];
const areaFeats = () => D[S.view === 'pol' ? 'regPol' : 'regPf'].features;
const lit = l => l.active !== false && !!l._d.pol && (() => { const c = catsOn(); return !c.size || l.cats.some(k => c.has(k)); })();
const catsOn = () => S.preview && !S.cats.has(S.preview) ? new Set([S.preview]) : S.cats;   // what the pointer is on is shown as if it were chosen
const put = (o, r, c) => { o[0] = r; o[1] = c[0]; o[2] = c[1]; o[3] = c[2]; o[4] = c[3]; };
const cellOn = (s, i) => s.cells && s.cells[i] && s.cells[i].some(lit);
/* every location colours the dot it stands on, never another one */
function fill(s, locs, areaOf, reach) { s.cells = {}; for (const l of locs) { const x = mX(l.lng), y = mY(l.lat), k = cellNear(s.g, x, y, areaOf(l)); if (k >= 0 && !(reach && Math.hypot(s.g.x[k] - x, s.g.y[k] - y) > reach * s.g.sm)) (s.cells[k] = s.cells[k] || []).push(l); } }
/* Berlin on the land: a ring where the enlarged Berlin stands beside it, else a red disc that carries number and name */
const berR = cam => { const r = BER().r * cam.s; return start1 && start1.lens ? r * 0.62 : Math.max(r, 27); };
function buildStart(cam) {
  const F = areaFeats(), by = k => F.find(f => f.properties.key === k), b = BER(), R = berR(cam) / cam.s, bb = by('brandenburg'), px = PX().start, keys = ['brandenburg', 'vorpommern', 'berlin'];
  const ring = Array.from({ length: 73 }, (_, i) => [lngOf(b.x + R * Math.cos(i * Math.PI / 36)), latOf(b.y + R * Math.sin(i * Math.PI / 36))]);
  const land = [{ properties: bb.properties, geometry: { type: 'MultiPolygon', coordinates: ringsOf(bb).map((p, i) => i ? p : p.concat(ringsOf(by('berlin')).map(q => q[0]))) } }, by('vorpommern'), { properties: { bbox: [lngOf(b.x - R), latOf(b.y + R), lngOf(b.x + R), latOf(b.y - R)] }, geometry: { type: 'Polygon', coordinates: [ring] } }];
  const live = S.locs.filter(l => l.active !== false && hasPos(l)), g = makeGrid(land, boxM(D.bistum.properties.bbox), cam.s, px, { drop: 2 });
  main = Field.add(g, null); main.key = i => keys[g.a[i]]; fill(main, live.filter(l => l._r[S.view] !== 'berlin'), l => keys.indexOf(l._r[S.view]), 1.8);   // what lies under Berlin's disc stays there
  const l = start1.lens; if (!l) return;
  const lg = makeGrid([by('berlin')], boxM(by('berlin').properties.bbox), l.s, PX().lens); lens = Field.add(lg, () => ({ x: b.x, y: b.y, s: l.s, px: l.x, py: l.y })); lens.rects = false; lens.key = () => 'berlin'; fill(lens, live.filter(x => x._r[S.view] === 'berlin'), () => 0);
  // the line from one Berlin to the other: as short as possible, never through a location; the dots under it step back
  const c = at(cam, b.x, b.y), r = R * cam.s, red = Object.keys(main.cells).map(k => at(cam, g.x[k], g.y[k])); let bc = 1e9;
  const off = (p, a, e) => { const dx = e[0] - a[0], dy = e[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  for (let i = 0; i < lg.n; i++) if (lg.rim[i]) { const q = [l.x + (lg.x[i] - b.x) * l.s, l.y + (lg.y[i] - b.y) * l.s], d = Math.hypot(q[0] - c[0], q[1] - c[1]), u = [(q[0] - c[0]) / d, (q[1] - c[1]) / d], a = [c[0] + u[0] * r, c[1] + u[1] * r], e = [q[0] - u[0] * 12, q[1] - u[1] * 12];
    const cost = d - r + Math.abs(u[1]) * 60 + red.reduce((s, p) => s + Math.max(0, px * 1.5 - off(p, a, e)) * 40, 0); if (cost < bc) { bc = cost; l.from = a; l.to = e; } }
  main.block = new Uint8Array(g.n); for (let i = 0; i < g.n; i++) if (off(at(cam, g.x[i], g.y[i]), l.from, l.to) < px * 0.62) main.block[i] = 1;
}
/* a region: every location on its own dot. Where the areas are too small for that, the grid counts: the more locations, the larger and redder the dots of an area */
const byTint = () => freeRect().w < 720 || root.clientHeight < 520 || S.view === 'pf';
const grids = new Map();                  // the last grids of regions, so that coming back costs nothing
function regionGrid(r, cam) {
  const v = S.view, px = PX().region, id = [v, r, px.toFixed(2), Math.round(Math.log2(cam.s) * 200)].join(); let e = grids.get(id);
  if (!e) { const F = D[v].features.filter(f => f.properties.region === r); e = { F, g: makeGrid(F, boxM(regIdx[v][r].properties.bbox), cam.s, px) }; if (grids.size > 7) grids.delete(grids.keys().next().value); grids.set(id, e); } return e;
}
/* Berlin is what most people open first: its grid is made while nothing else happens */
function warm() { if (map && stage() === 1 && !flying) regionGrid('berlin', camIn(boxM(regIdx[S.view].berlin.properties.bbox), freeRect())); }
function buildRegion(cam) {
  const v = S.view, { F, g } = regionGrid(S.region, cam), keys = F.map(f => f.properties.key);
  main = Field.add(g, null); main.key = i => keys[g.a[i]]; main.tint = byTint(); const live = S.locs.filter(l => l.active !== false && l._r[v] === S.region); fill(main, live, l => keys.indexOf(l._d[v]));
  main.block = placeAreaLabels(cam, F, g, live, main.tint ? [] : Object.keys(main.cells).map(k => at(cam, g.x[k], g.y[k])));
}
/* an opened district: its softened outline, drawn as one row of dots */
function buildNear(cam) {
  const P = softShape(distIdx[S.view][S.district], cam.s).lines.flatMap(l => evenly(l, 8 / cam.s)), g = { n: P.length, x: P.map(p => p[0]), y: P.map(p => p[1]), a: P.map(() => 0), scale: cam.s, px: 8 };
  map.getSource('edge').setData({ type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: P.filter((p, i) => i % 2 === 0).map(p => [lngOf(p[0]), latOf(p[1])]) } });
  main = Field.add(g, null); main.cap = 1.4; main.key = () => S.district; main.own = (i, o) => put(o, 1.9, EDGE);
}
/* radius and colour of every dot, from what is chosen and what the pointer is on */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function dress(s, dur, delay) {
  if (s.own) return Field.paint(s, s.own, dur, delay); const px = s.g.px, hot = i => S.hover && S.hover === s.key(i), gone = i => s.block && s.block[i];
  if (s.tint) {
    const N = {}; let top = 1; for (const l of S.locs) if (lit(l) && l._r[S.view] === S.region) { const k = l._d[S.view]; N[k] = (N[k] || 0) + 1; if (N[k] > top) top = N[k]; } top = Math.max(top, catsOn().size ? 8 : 30);
    return Field.paint(s, (i, o) => { const n = N[s.key(i)] || 0, t = Math.pow(n / top, 0.8); if (gone(i)) return put(o, 0, GREY); if (!n) return put(o, px * (hot(i) ? 0.26 : 0.2), hot(i) ? DARK : GREY); put(o, px * (0.2 + 0.23 * t + (hot(i) ? 0.04 : 0)), mix([236, 150, 148, 255], REDC, t)); }, dur, delay);
  }
  const few = catsOn().size > 0, counts = {}; let top = few ? 3 : 6; for (const k in s.cells) { counts[k] = s.cells[k].filter(lit).length; top = Math.max(top, counts[k]); }
  Field.paint(s, (i, o) => { const n = counts[i]; if (n) put(o, px * ((few ? 0.52 : 0.47) + 0.15 * Math.sqrt((n - 1) / (top - 1))), REDC); else put(o, gone(i) ? 0 : px * 0.355, hot(i) ? DARK : GREY); }, dur, delay);
}
const wave = s => { const b = S.region ? { x: S.cam.x, y: S.cam.y } : BER(); return i => near(s.g, i, b) * 60; };   // a new choice spreads from the middle outwards
function paint(dur, soft) { for (const s of [main, lens]) if (s) dress(s, dur, soft ? wave(s) : null); }

/* ------------------------------------------------------------------ type on the picture */
const over = $('#over'), wires = $('#wires');
let labs = [];
const measure = (html, cls) => { const e = h('div', { class: 'lab ' + cls, html, style: 'visibility:hidden' }); over.append(e); const r = [e.offsetWidth, e.offsetHeight, [...e.children].map(c => [c.offsetLeft, c.offsetTop, c.offsetWidth, c.offsetHeight, c.tagName === 'B'])]; e.remove(); return r; };
const nIn = fn => S.locs.filter(l => lit(l) && fn(l)).length;
/* a place for every area's number, with its name where that fits inside; never over a location, a border or another area. Returns the dots that step back */
function placeAreaLabels(cam, F, g, live, reds) {
  labs = []; const v = S.view, W = root.clientWidth, H = root.clientHeight, block = new Uint8Array(g.n), pts = g.x.map((x, i) => at(cam, x, g.y[i])), of = F.map(() => []); g.a.forEach((k, i) => of[k].push(i)); const many = of.map(l => l.length);
  const inside = (x, y, a) => g.in(a, cam.x + (x - W / 2) / cam.s, cam.y + (y - H / 2) / cam.s);
  /* crowded areas: the spot with a full free cell between the number and every location, inside or on the white right beside its own dots */
  const roomFor = (a, w, hh, p, cls, c, close) => {
    const own = of[a].map(i => pts[i]), xs = own.map(q => q[0]), ys = own.map(q => q[1]), u = g.px, x0 = Math.min(...xs) - 2.5 * u, x1 = Math.max(...xs) + 2.5 * u, y0 = Math.min(...ys) - 2.5 * u, y1 = Math.max(...ys) + 2.5 * u, rest = pts.filter((q, i) => g.a[i] !== a && q[0] > x0 - 3 * u && q[0] < x1 + 3 * u && q[1] > y0 - 3 * u && q[1] < y1 + 3 * u); let best = null, bc = 1e9;
    const ink = p[3] * 0.16, gap = (qs, X, Y) => { let d = 1e9; for (const q of qs) { const ex = Math.max(X - q[0], 0, q[0] - X - p[2]), ey = Math.max(Y + ink - q[1], 0, q[1] - Y - p[3] + ink), e = ex * ex + ey * ey; if (e < d) d = e; } return Math.sqrt(d) / u; };
    for (let y = y0; y <= y1; y += u / 3) for (let x = x0; x <= x1; x += u / 3) {
      if (x - w / 2 < 4 || x + w / 2 > W - 4 || labs.some(o => Math.abs(o.s[0] - x) < (o.w + w) / 2 + 4 && Math.abs(o.s[1] - y) < (o.h + hh) / 2 + 2)) continue;
      const X = x - w / 2 + p[0], Y = y - hh / 2 + p[1], o = gap(rest, X, Y); if (o < 0.9) continue; const m = gap(own, X, Y); if (m > 1.2 || m > o) continue;
      const free = gap(close, X, Y), cost = Math.max(0, 1.6 - free) * 200 + (inside(x, y, a) ? 0 : 12 + 14 * m) + Math.hypot(x - c[0], y - c[1]) / u; if (cost < bc) { bc = cost; best = { p: [x, y], w, h: hh, cls, parts: [p], hit: Math.max(0, 1.6 - free), out: inside(x, y, a) ? 0 : 1 }; } }
    return best;
  };
  F.map((f, a) => [f, a]).sort((x, y) => many[x[1]] - many[y[1]]).forEach(([f, a]) => {   // the small ones choose first
    const c = at(cam, mX(f.properties.lp[0]), mY(f.properties.lp[1])), size = Math.sqrt(many[a]) * g.px || 1, name = shortName(f), n = live.filter(l => l._d[v] === f.properties.key).length, br = name.length > 9 && broken(name), num = `<b>${n}</b>`;
    const one = ['', num + `<span>${esc(name)}</span>`], two = br && ['two', num + `<span>${br}</span>`], tries = (two ? (name.length > 13 ? [two, one] : [one, two]) : [one]).concat([['num', num, 1], ['num sm', num, 3], ['num sm', num, 99]]), close = reds.filter(q => Math.abs(q[0] - c[0]) < size * 2 && Math.abs(q[1] - c[1]) < size * 2); let pick = null;
    for (const [cls, html, loose] of tries) {
      const [w, hh, parts] = measure(html, 'area ' + cls), any = loose === 99; let bc = 1e9;
      if (any) { pick = roomFor(a, w, hh, parts[0], cls, c, close); break; }
      for (let n = 0, step = Math.ceil(many[a] / 160); n < many[a]; n += step) { const i = of[a][n], x = pts[i][0] - w / 2, y = pts[i][1] - hh / 2; if (x < 4 || x + w > W - 4) continue; let out = 0, hit = 0; const far = Math.hypot(pts[i][0] - c[0], pts[i][1] - c[1]) / size * 10, most = any ? 99 : loose || 0; if (far >= bc) continue;
        for (const p of parts) { if (out > most || (hit && !any)) break; for (const q of close) { const ex = Math.max(x + p[0] - q[0], 0, q[0] - x - p[0] - p[2]), air = p[4] ? p[3] * 0.13 : 0, ey = Math.max(y + p[1] + air - q[1], 0, q[1] - y - p[1] - p[3] + air); const d = Math.hypot(ex, ey) / g.px; if (d < (p[4] ? 1.6 : 1.1)) hit += p[4] && any ? 1.6 - d : 1; }
          if (!hit || any) for (const dx of [0, 1, 0.5, 0.25, 0.75]) for (const dy of [0, 1, 0.5]) if (out <= most && !inside(x + p[0] - 2 + dx * (p[2] + 4), y + p[1] + dy * p[3], a)) out++; }
        if (out > most || (hit && !any)) continue; if (labs.some(o => Math.abs(o.s[0] - pts[i][0]) < (o.w + w) / 2 + 4 && Math.abs(o.s[1] - pts[i][1]) < (o.h + hh) / 2 + 2)) continue;
        const cost = hit * 400 + out * 30 + far; if (cost < bc) { bc = cost; pick = { p: pts[i], w, h: hh, cls, parts, hit, out }; } }
      if (pick) break; }
    if (!pick) return; const s = pick.p, x0 = s[0] - pick.w / 2, y0 = s[1] - pick.h / 2;
    pts.forEach((p, i) => { for (const q of pick.parts) if (p[0] > x0 + q[0] - g.px * 0.45 && p[0] < x0 + q[0] + q[2] + g.px * 0.45 && p[1] > y0 + q[1] - g.px * 0.3 && p[1] < y0 + q[1] + q[3] + g.px * 0.3) block[i] = 1; });
    labs.push({ kind: 'area', key: f.properties.key, name, cls: pick.cls, s, w: pick.w, h: pick.h, hit: +pick.hit.toFixed(2), out: pick.out, m: [cam.x + (s[0] - W / 2) / cam.s, cam.y + (s[1] - H / 2) / cam.s] });
  });
  return block;
}
const shortName = f => S.view === 'pf' ? f.properties.name.split(/ - |, | \/ /)[0].replace(/ in Berlin.*$/, '').replace(/ Berlin[- ].*$|-Berliner .*$/, '') : f.properties.name.replace(/ \(Raum.*\)/, '').replace(' an der Havel', ' a. d. Havel');
function broken(name) {                  // two lines of about the same length
  let best = -1, bd = 1e9; for (let i = 3; i < name.length - 3; i++) if (/[\s-]/.test(name[i])) { const d = Math.abs(i - name.length / 2); if (d < bd) { bd = d; best = i; } } return best < 0 ? null : esc(name.slice(0, best + 1).trim()) + '<br>' + esc(name.slice(best + 1));
}
/* the three regions beside the silhouette, each as close to its own dots as white space allows */
function placeRegionLabels() {
  const g = main.g, cam = S.cam, W = root.clientWidth, H = root.clientHeight, pts = []; for (let i = 0; i < g.n; i++) { const p = at(cam, g.x[i], g.y[i]); pts.push([p[0], p[1], main.key(i)]); }
  const c = compact(), keep = [], out = [], top = c ? 8 : 24, left = c ? 12 : colRight() + 48, bottom = c ? floorY() - 8 : H - 24, low = !c && H < 520, L = start1.lens, B = BER(), bc = at(cam, B.x, B.y), br = berR(cam) + 6;
  if (c) { const r = rel($('#head')); keep.push([0, 0, r.x + headW() + 12, r.y + r.h + 10], [W - 48, 0, W, 48]); } else keep.push([W - 200, 0, W, 72]);
  keep.push([bc[0] - br, bc[1] - br, bc[0] + br, bc[1] + br]);
  const hits = (x, y, w, hh, pad) => pts.some(p => p[0] > x - pad && p[0] < x + w + pad && p[1] > y - pad && p[1] < y + hh + pad) || keep.some(k => x < k[2] && x + w > k[0] && y < k[3] && y + hh > k[1]);
  const html = r => `<b>${nIn(l => l._r[S.view] === r)}</b> <span>${REGION_NAME[r]}</span>`, size = (r, cls) => measure(`<b>${r === 'berlin' ? 214 : 88}</b> <span>${REGION_NAME[r]}</span>`, 'reg ' + cls);
  if (L) { const [w, hh] = size('berlin', ''), P = []; for (let i = 0; i < lens.g.n; i++) P.push([l2x(lens.g.x[i]), l2y(lens.g.y[i])]); const x = L.box[0] + (L.box[2] - L.box[0]) * 0.12, y = Math.min(...P.filter(p => p[0] > x - 12 && p[0] < x + w + 12).map(p => p[1])) - 16 - hh; out.push({ key: 'berlin', x, y: Math.max(top, y), w, h: hh, side: 'r', cls: '' }); keep.push([L.box[0] - 12, Math.min(y - 8, L.box[1] - 12), L.box[2] + 12, L.box[3] + 12]); }
  else out.push({ key: 'berlin', cls: br > 46 ? 'disc big' : 'disc', w: 2 * (br - 6), h: 2 * (br - 6), side: 'r', x: bc[0], y: bc[1], m: [B.x, B.y] });
  function l2x(x) { return L.x + (x - B.x) * L.s; } function l2y(y) { return L.y + (y - B.y) * L.s; }
  for (const r of ['vorpommern', 'brandenburg']) { let best = null, bcst = 1e9;
    const mine = pts.filter(p => p[2] === r), cy = mine.reduce((s, p) => s + p[1], 0) / mine.length, hgt = Math.max(...mine.map(p => p[1])) - Math.min(...mine.map(p => p[1]));
    for (const [cls, gap] of c ? [['', 12], ['one', 12], ['one', 8]] : [['', 24], ['', 16]]) { const [w, hh] = size(r, cls);
      for (let y = top; y + hh <= bottom; y += 5) for (const side of ['l', 'r']) { const band = pts.filter(p => p[1] > y - 6 && p[1] < y + hh + 6); if (!band.length) continue; const e = band.reduce((a, p) => side === 'l' ? (p[0] < a[0] ? p : a) : (p[0] > a[0] ? p : a)); if (e[2] !== r) continue;
        const x = side === 'l' ? e[0] - gap - w : e[0] + gap; if (x < left || x + w > W - 12 || hits(x, y, w, hh, 8)) continue; const cost = Math.abs(y + hh / 2 - cy) / hgt + (side === 'l' ? 0 : r === 'vorpommern' && !low && W >= 600 ? -0.12 : 0.18); if (cost < bcst) { bcst = cost; best = { x, y, side, w, h: hh, cls }; } }
      if (!best) for (let y = top; y + hh <= bottom; y += 6) for (let x = left; x + w <= W - 12; x += 6) { if (hits(x, y, w, hh, 8)) continue; let d = 1e9, o = null; for (const p of pts) { const e = Math.hypot(Math.max(x - p[0], 0, p[0] - x - w), Math.max(y - p[1], 0, p[1] - y - hh)); if (e < d) { d = e; o = p; } } if (o[2] === r && d < bcst) { bcst = d; best = { x, y, side: 'r', w, h: hh, cls }; } }
      if (best) break; }
    if (best) { out.push(Object.assign({ key: r }, best)); keep.push([best.x - 8, best.y - 6, best.x + best.w + 8, best.y + best.h + 6]); } }
  return out.map(o => Object.assign(o, { kind: 'reg', html: html(o.key), m: o.m || (o.key === 'berlin' ? null : [cam.x + (o.x - W / 2) / cam.s, cam.y + (o.y - H / 2) / cam.s]) }));
}
/* draw labels, ring and line for the current stage; dots make room for the head and the buttons */
function drawOver() {
  const st = stage(); if (!main || flying) return; const rects = [];
  for (const id of ['.ctl', '#srcw']) { const e = $(id); if (e && e.offsetWidth && !compact()) { const r = rel(e); rects.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, hw: r.w / 2 + 4, hh: r.h / 2 + 4, soft: 12, r: 8 }); } }
  over.querySelectorAll('.lab,.lens').forEach(e => e.remove()); wires.innerHTML = '';
  if (compact()) { for (const id of ['#num', '#what', '#where']) { const e = $(id); if (e.offsetWidth) { const r = rel(e); rects.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, hw: r.w / 2 + 8, hh: r.h / 2 + 3, soft: 8, r: 6 }); } } } else rects.push({ x: colRight() / 2 - 20, y: root.clientHeight / 2, hw: colRight() / 2 + 20, hh: 4000, soft: 32 });
  if (st === 1) {
    labs = placeRegionLabels(); const L = start1.lens;
    for (const o of labs) { const e = h('button', { class: 'lab reg ' + o.side + ' ' + o.cls, 'data-k': 'm-' + o.key, 'data-r': o.key, html: o.html, style: o.cls.startsWith('disc') ? `width:${o.w}px;height:${o.h}px` : `width:${o.w}px`, onclick: () => { setScope(o.key, null); toTitle(); } }); e.addEventListener('mouseenter', () => hoverArea(o.key)); e.addEventListener('mouseleave', () => hoverArea(null)); o.e = e; over.append(e); }
    if (L) { const e = h('button', { class: 'lens', tabindex: '-1', 'aria-hidden': 'true', style: `left:${L.box[0]}px;top:${L.box[1]}px;width:${L.box[2] - L.box[0]}px;height:${L.box[3] - L.box[1]}px`, onwheel: e => { e.preventDefault(); if (e.deltaY < 0 && stage() === 1) setScope('berlin', null); }, onclick: () => { setScope('berlin', null); toTitle(); } }); e.addEventListener('mouseenter', () => hoverArea('berlin')); e.addEventListener('mouseleave', () => hoverArea(null)); over.append(e); }
  } else if (st === 2) for (const o of labs) { const n = nIn(l => l._d[S.view] === o.key), e = h('div', { class: 'lab area ' + o.cls + (n ? '' : ' zero'), 'data-a': o.key, html: `<b>${n}</b>` + (o.cls.startsWith('num') ? '' : `<span>${o.cls === 'two' ? broken(o.name) : esc(o.name)}</span>`) }); o.e = e; over.append(e); }
  moveOver(); over.classList.add('on'); root.classList.toggle('wired', st === 1); Field.room(rects);
}
function moveOver() {
  const cam = nowCam(), st = stage();
  for (const o of labs) if (o.e) { const p = o.m ? at(cam, o.m[0], o.m[1]) : [o.x, o.y]; o.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)` + (o.kind === 'area' || o.cls.startsWith('disc') ? ' translate(-50%,-50%)' : ''); }
  const L = st === 1 && main && start1.lens; if (!L || !L.to) { wires.innerHTML = ''; return; }
  const b = BER(), c = at(cam, b.x, b.y), r = berR(cam), d = Math.hypot(L.to[0] - c[0], L.to[1] - c[1]) / r; wires.innerHTML = `<circle cx="${c[0]}" cy="${c[1]}" r="${r}"/><path d="M${c[0] + (L.to[0] - c[0]) / d} ${c[1] + (L.to[1] - c[1]) / d}L${L.to[0]} ${L.to[1]}"/>`;
}
/* numbers follow the filter without moving anything */
function updateLabels() { for (const o of labs) if (o.e) { const n = nIn(l => o.kind === 'reg' ? l._r[S.view] === o.key : l._d[S.view] === o.key), b = o.e.querySelector('b'); if (b) b.textContent = n; o.e.classList.toggle('zero', !n); } }

/* ------------------------------------------------------------------ locations in an opened district: red dots with the service's icon */
const locById = new Map();
/* on phones a location is a plain dot until it is selected or the map is close enough for icons */
const bigPins = () => !(compact() || root.clientHeight < 520) || S.near, pinD = s => bigPins() ? (compact() ? 26 : 30) : s.locs.length > 1 ? 20 : 12;
function pinImage(kind, cat) {
  const act = kind === 'act', pr = 3, num = /^[ns]\d+$/.test(cat), d = act ? 36 : cat === 'dot' ? 12 : cat[0] === 's' && num ? 20 : compact() ? 26 : 30, w = d + (act ? 14 : 6), c = document.createElement('canvas'); c.width = c.height = w * pr;
  const x = c.getContext('2d'); x.scale(pr, pr); const m = w / 2, disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill(); };
  if (act) { disc(d / 2 + 6.5, RED); disc(d / 2 + 4, '#fff'); } else disc(d / 2 + 2, '#fff'); disc(d / 2, RED);
  if (num) { const n = +cat.slice(1); x.fillStyle = '#fff'; x.font = '600 ' + (d > 24 && n < 10 ? 14 : 12) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), m, m + 0.5); }
  else if (CAT_ICON[cat]) { const box = d * 0.6; x.save(); x.translate(m - box / 2, m - box / 2); x.scale(box / 24, box / 24); x.strokeStyle = '#fff'; x.lineWidth = 2.1; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(CAT_ICON[cat])); x.restore(); }
  else if (cat !== 'dot') disc(d * 0.16, '#fff');
  const q = x.getImageData(0, 0, c.width, c.height); return [{ width: q.width, height: q.height, data: q.data }, { pixelRatio: pr }];
}
function addPinImage(id) { if (id === 'edge' && !map.hasImage(id)) map.addImage(id, { width: 4, height: 4, data: new Uint8Array(64) }); const m = /^(pin|act)\|(.*)$/.exec(id); if (m && !map.hasImage(id)) map.addImage(id, ...pinImage(m[1], m[2])); }
const isPin = l => stage() === 3 && l._d[S.view] === S.district;
const leadCat = l => l.cats.find(c => S.cats.has(c)) || l.cats[0];   // the service that was asked for, else the first
const pinCat = l => look('pins') === 'icons' && iconOf(leadCat(l)) ? iconOf(leadCat(l)) : 'x';
const siteIcon = (s, big) => s.locs.length > 1 ? (big ? 'n' : 's') + s.locs.length : big ? pinCat(s.lead) : 'dot';
const siteOf = l => l && l._site && l._site.locs.includes(l) && shown(l) ? l._site : null;
const siteName = s => s.locs.length > 1 ? (s.lead.street || s.lead.name) : s.lead.name;
function groupSites() {
  locById.clear(); S.locs.forEach((l, i) => { l._i = i; locById.set(l.id, l); }); const sites = new Map();
  for (const l of visibleLocs()) { const k = l.lat.toFixed(5) + ',' + l.lng.toFixed(5); let s = sites.get(k); if (!s) sites.set(k, s = { key: k, locs: [] }); s.locs.push(l); }
  for (const s of sites.values()) { s.locs.sort((a, b) => a.name.localeCompare(b.name, 'de')); s.lead = s.locs[0]; s.x = mX(s.lead.lng); s.y = mY(s.lead.lat); for (const l of s.locs) l._site = s; }
  S.sites = sites;
}
/* locations that would cover each other step aside by a few pixels, only as far as this zoom needs */
function relax(scale) {
  const P = [...S.sites.values()].filter(s => isPin(s.lead)).map(s => ({ s, x: s.x * scale, y: s.y * scale, ox: s.x * scale, oy: s.y * scale, d: pinD(s) + 3 }));
  for (let k = 0; k < 40; k++) { let moved = false; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), d0 = (a.d + b.d) / 2; if (d >= d0) continue; if (d < 0.01) { dx = 1; dy = 0.3; d = 1; } const q = (d0 - d) / d / 2; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; moved = true; }
    for (const p of P) { p.x += (p.ox - p.x) * 0.04; p.y += (p.oy - p.y) * 0.04; } if (!moved) break; }
  for (const p of P) { p.s.px = p.x / scale; p.s.py = p.y / scale; }
}
function locFC() { const on = siteOf(S.active), few = [...S.sites.values()].filter(s => isPin(s.lead)).length > 14; return { type: 'FeatureCollection', features: [...S.sites.values()].filter(s => isPin(s.lead)).map(s => ({ type: 'Feature', id: s.lead._i, properties: { id: s.lead.id, c: siteIcon(s, bigPins()), name: compact() || few ? '' : siteName(s), on: s === on }, geometry: { type: 'Point', coordinates: [lngOf(s.px), latOf(s.py)] } })) }; }
/* the name of the selected location stands on the side with the fewest neighbours; on small screens its card is name enough */
function actFC() {
  const s = siteOf(S.active); if (!s || !isPin(s.lead)) return noFC(); const c = nowCam(), p = at(c, s.px, s.py), name = siteName(s), w = Math.min(154, name.length * 7.6), hh = name.length * 7.6 > 154 ? 36 : 18, r = 25; let best = 'left', bc = 1e9;
  for (const [an, x, y] of [['left', p[0] + r, p[1] - hh / 2], ['right', p[0] - r - w, p[1] - hh / 2], ['bottom', p[0] - w / 2, p[1] - r - hh], ['top', p[0] - w / 2, p[1] + r]]) { let n = x < colRight() + 10 || x + w > root.clientWidth - 8 ? 3 : 0; for (const o of S.sites.values()) if (o !== s && isPin(o.lead)) { const q = at(c, o.px, o.py), d = pinD(o) / 2 + 2; if (q[0] > x - d && q[0] < x + w + d && q[1] > y - d && q[1] < y + hh + d) n++; } if (n < bc) { bc = n; best = an; } }
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { c: siteIcon(s, true), an: best, name: compact() || root.dataset.low === '1' ? '' : name }, geometry: { type: 'Point', coordinates: [lngOf(s.px), latOf(s.py)] } }] };
}
function setActive(l) { if (S.active === l) return; S.active = l; if (map && map.getSource('act')) { map.getSource('act').setData(actFC()); if (stage() === 3) map.getSource('locs').setData(locFC()); } }
function updateLocSource(scale) { groupSites(); if (!map.getSource('locs')) return; if (stage() === 3) { scale = scale || (flying && S.cam ? S.cam : nowCam()).s; S.near = scale > 1.8 * camIn(boxM(distIdx[S.view][S.district].properties.bbox), freeRect()).s; relax(scale); } map.getSource('locs').setData(locFC()); map.getSource('act').setData(actFC()); }
function siteAt(p, tol) { if (stage() !== 3) return null; const c = nowCam(); let best = null, bd = 1e9; for (const s of S.sites.values()) if (isPin(s.lead)) { const q = at(c, s.px, s.py), d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < pinD(s) / 2 + tol && d < bd) { bd = d; best = s; } } return best; }
/* pins appear after the landing, from the middle outwards */
function dropPins(delay) {
  if (reduceMotion()) return; const c = distIdx[S.view][S.district].properties.lp, P = [...S.sites.values()].map(s => s.lead).filter(isPin).sort((a, b) => Math.hypot(a.lng - c[0], (a.lat - c[1]) * 1.6) - Math.hypot(b.lng - c[0], (b.lat - c[1]) * 1.6));
  P.forEach(l => map.setFeatureState({ source: 'locs', id: l._i }, { off: true })); const total = Math.min(260, P.length * 14);
  P.forEach((l, i) => setTimeout(() => { if (map && map.getSource('locs')) map.setFeatureState({ source: 'locs', id: l._i }, { off: false }); }, delay + total * i / P.length));
}

/* ------------------------------------------------------------------ pointer on the map */
const tip = $('#tip'); let hovSite = null, touchMode = false;
function hoverArea(key) {
  if (S.hover === key) return; S.hover = key; paint(140);
  over.querySelectorAll('.lab').forEach(e => e.classList.toggle('hot', !!key && (e.dataset.r === key || e.dataset.a === key)));
  $('#panel').querySelectorAll('[data-area]').forEach(e => e.classList.toggle('hot', !!key && e.dataset.area === key));
}
function areaAt(point) {
  if (!compact() && point.x < colRight()) return null; const q = map.unproject(point), f = D[S.view].features.find(f => inFeature(q.lng, q.lat, f)); if (!f) return null; const p = f.properties, st = stage();
  if (st === 1 || (st === 2 && p.region !== S.region)) return { kind: 'region', key: p.region }; return { kind: 'district', key: p.key, name: p.name, region: p.region };
}
const canOpen = a => a.key !== S.district && !(stage() === 2 && a.kind === 'region') && !(stage() === 3 && compact());   // on phones an opened district ends at its outline
function onMapMove(e) {
  if (touchMode || flying || picking) return; const cv = map.getCanvas(), s = siteAt(e.point, 4);
  if (s !== hovSite) { hovSite = s; if (!S.sticky) setActive(s ? s.lead : null); }
  if (s) { hoverArea(null); cv.style.cursor = 'pointer'; tip.classList.remove('on'); return; }
  const a = areaAt(e.point), st = stage();
  if (!a || !canOpen(a)) { hoverArea(null); cv.style.cursor = ''; tip.classList.remove('on'); return; }
  hoverArea(a.key); cv.style.cursor = 'pointer';
  const lab = labs.find(o => o.key === a.key);
  if (st === 1 || (st === 2 && lab && !lab.cls.startsWith('num'))) { tip.classList.remove('on'); return; }   // the name already stands there
  tip.innerHTML = esc(a.name) + '<small>' + nIn(l => l._d[S.view] === a.key) + '</small>'; tip.style.left = Math.min(e.point.x, root.clientWidth - tip.offsetWidth - 20) + 'px'; tip.style.top = e.point.y + 'px'; tip.classList.add('on');
}
function leaveMap() { hoverArea(null); tip.classList.remove('on'); if (hovSite) { hovSite = null; if (!S.sticky) setActive(null); } }
function onMapClick(e) {
  if (picking) { pickDone(e.lngLat); return; } if (flying) return;
  const s = siteAt(e.point, touchMode ? 16 : 5); if (s) { openCard(s.lead, true); return; }
  tip.classList.remove('on'); const a = areaAt(e.point);
  if (S.sticky) { closeCard(true); return; }
  if (a && canOpen(a)) { setScope(a.kind === 'region' ? a.key : null, a.kind === 'region' ? null : a.key); toTitle(); return; }
  if (sheet && sheet.active && sheet.index > 0) sheet.to(0);       // only the empty map lowers the list
}
/* after an area has been opened, reading goes on at its title */
const toTitle = () => $('#stitle').focus({ preventScroll: true });

/* ------------------------------------------------------------------ one location: in the column on wide screens, in a sheet on phones */
const card = $('#card'); let cardFrom = null, cardSheet = null;
const addrLine = l => [l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function routeHref(l) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l.demo || !l.street ? l.lat + ',' + l.lng : addrLine(l)); }
const telHref = l => 'tel:' + l.phone.replace(/[^\d+]/g, '');
function contactRows(l) {
  const rows = [];
  if (l.hours) rows.push([ICON.clock, esc(l.hours)]);
  if (l.phone) rows.push([ICON.phone, `<a href="${esc(telHref(l))}">${esc(l.phone)}</a>`]);
  if (l.email) rows.push([ICON.mail, `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`]);
  if (l.web) rows.push([ICON.web, `<a href="${esc(l.web)}" target="_blank" rel="noopener">${esc(l.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`]);
  return rows;
}
const hereLabel = () => scopeName() + ', ' + plural(visibleLocs().filter(inScope).length, 'Standort', 'Standorte');
function openCard(loc, sticky, picked, from) {
  if (!sticky) { setActive(loc); return; }
  const site = siteOf(loc), many = site && site.locs.length > 1, same = S.sticky; S.sticky = loc;
  const a = activeEl(); cardFrom = from || (a && a.dataset && a.dataset.k) || cardFrom; S.cardList = S.cardList || (sheet && sheet.active && sheet.index > 0 ? sheet.index : 0);
  const extra = loc.extra ? `<br><span class="extra">${esc(loc.extra)}</span>` : '', phone = many ? (site.locs.find(l => l.phone) || {}) : loc;
  const acts = `<div class="acts"><a class="go" href="${routeHref(loc)}" target="_blank" rel="noopener">${ICON.route}Route planen<span class="sr"> (öffnet Google Maps)</span></a>${phone.phone ? `<a class="call" href="${esc(telHref(phone))}">${ICON.phone}Anrufen</a>` : ''}</div>`;
  const rows = [], addr = addrLine(loc); if (addr) rows.push([ICON.pin, [loc.street, [loc.zip, loc.city].filter(Boolean).join(' ')].filter(Boolean).map(esc).join('<br>') + extra]);
  const back = S.origin ? S.origin.label : hereLabel();
  card.innerHTML = `<div class="ctop"><button class="grab" aria-hidden="true" tabindex="-1"><i></i></button><button class="back" data-k="cback">${ICON.back}<span>${esc(back)}</span></button><button class="x" aria-label="Schließen">${ICON.x}</button></div><div class="cbody">` + (many
    ? `<i class="dot num">${site.locs.length}</i><h3>${esc(loc.street || loc.name)}</h3><p class="cat">${site.locs.length} Dienste an dieser Adresse</p>${acts}<ul class="svc">${site.locs.map(l => `<li${picked && l === loc ? ' class="on"' : ''}><i>${catIcon(leadCat(l))}</i><span><b>${esc(l.name)}</b><small>${esc(l.cats.map(catName).join(', '))}</small>${contactRows(l).map(r => `<small>${r[1]}</small>`).join('')}</span></li>`).join('')}</ul>`
    : `<i class="dot">${catIcon(leadCat(loc))}</i><h3>${esc(loc.name)}</h3><p class="cat">${esc(loc.cats.map(catName).join(', '))}</p>${acts}<dl>${rows.concat(contactRows(loc)).map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>${loc.desc ? `<p class="desc">${esc(loc.desc)}</p>` : ''}`)
    + (loc.demo ? '<p class="demo">Beispieldaten, kein echter Standort</p>' : '') + '</div>';
  card.querySelector('.x').onclick = card.querySelector('.back').onclick = () => closeCard(true);
  const h3 = card.querySelector('h3'); h3.id = 'cardt'; h3.tabIndex = -1; card.setAttribute('aria-labelledby', 'cardt');
  card.inert = false; card.classList.add('on'); root.classList.add('hascard'); setActive(loc); if (!same) card.scrollTop = 0;
  if (compact()) {
    if (sheet && sheet.index > 0) sheet.to(0); card.style.height = ''; card.style.transform = 'none';
    const hgt = () => Math.min(card.querySelector('.ctop').offsetHeight + card.querySelector('.cbody').scrollHeight, root.clientHeight - 90);
    cardSheet = window.BX_SHEET(card, { snaps: () => { const H = Math.round(hgt()), d = card.querySelectorAll('dt')[2], mid = d ? d.offsetTop - 2 : 0; return mid && mid < H - 60 ? [0, mid, H] : [0, H]; }, handles: [card.querySelector('.ctop')], scroller: card.querySelector('.cbody'), start: 1, onSnap: i => { if (i === 0) closeCard(true); } });
    cardSheet.on(); if (!same && !reduceMotion()) { const t = card.style.transform; card.style.transition = 'none'; card.style.transform = `translate3d(0,${card.offsetHeight}px,0)`; card.offsetHeight; card.style.transition = 'transform .28s cubic-bezier(.22,.8,.24,1)'; card.style.transform = t; }
  }
  syncInert(); requestAnimationFrame(() => h3.focus({ preventScroll: true })); if (!flying) { if (compact() && map.getZoom() < fitZoom.district + 0.4) settle(); else revealPin(loc); } renderList();
}
/* the district moves into the space the card leaves */
function settle() { const c = targetCam(); S.cam = c; glide(() => map.easeTo(Object.assign(toCam(c), { duration: reduceMotion() ? 0 : 320, easing: OUT }))); }
function revealPin(loc) {
  const s = siteOf(loc) || { px: mX(loc.lng), py: mY(loc.lat) }, p = at(nowCam(), s.px, s.py), W = root.clientWidth, H = root.clientHeight, l = compact() ? 40 : colRight() + 60, r = W - (compact() ? 40 : 180), t = compact() ? 90 : 70, b = compact() ? floorY() - 44 : H - 70;
  const dx = p[0] < l ? p[0] - l : p[0] > r ? p[0] - r : 0, dy = p[1] < t || p[1] > b ? p[1] - (t + b) / 2 : 0; if (dx || dy) glide(() => map.panBy([dx, dy], { duration: reduceMotion() ? 0 : 300 }));
}
function closeCard(force, quiet) {
  if (!S.sticky) return; const inside = card.contains(activeEl()), back = S.cardList, o = quiet ? null : S.origin; if (!quiet) S.origin = null;
  S.sticky = null; S.cardList = 0; card.classList.remove('on'); card.inert = true; root.classList.remove('hascard'); setActive(null);
  if (cardSheet) { cardSheet.off(); cardSheet = null; } if (compact()) { card.style.transition = reduceMotion() ? 'none' : 'transform .24s cubic-bezier(.4,0,.7,.2)'; card.style.transform = 'translate3d(0,105%,0)'; }
  syncInert(); renderList(); if (quiet) { cardFrom = null; return; }
  if (o) {                               // back to the list it was opened from, with its picture
    if (sheet && sheet.active) { S.quiet = true; sheet.to(back || 1); S.quiet = false; } setTab('list'); setScope(o.region, o.district, { tab: true, sheet: false }); $('#list').scrollTop = o.top;
    const b = inside && [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === o.key); if (b) b.focus({ preventScroll: true }); else if (inside) $('#stitle').focus({ preventScroll: true }); cardFrom = null; return;
  }
  if (compact() && !back && !flying && map.getZoom() < fitZoom.district + 0.4) settle();
  if (compact() && back && sheet && sheet.active) { setTab('list'); sheet.to(back); }   // back to the list it was opened from
  if (inside) { const b = cardFrom && [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === cardFrom); if (b && !b.closest('[inert]')) b.focus({ preventScroll: true }); else $('#stitle').focus({ preventScroll: true }); } cardFrom = null;
}
function focusLocation(loc, from) {
  const list = sheet && sheet.active && sheet.index > 0 ? sheet.index : 0, a = activeEl(); from = from || (a && a.dataset && a.dataset.k);
  if (!shown(loc)) { S.cats.clear(); LS.set('bx.cats', []); }
  const dk = loc._d[S.view]; S.cardList = list;
  if (S.district === dk) { renderHead(); renderPanel(); updateLocSource(); openCard(loc, true, true, from); return; }
  const o = from && from.startsWith('l-') && S.ptab === 'list' ? { region: S.region, district: S.district, top: $('#list').scrollTop, key: from, label: hereLabel() } : null;
  S.sticky = null; const keep = list; setTab('list'); setScope(null, dk, { tab: true, then: () => { S.cardList = keep; S.origin = o; openCard(loc, true, true, from); } });
}

/* ------------------------------------------------------------------ head: how many, of what, where */
const scopeName = () => S.district ? distIdx[S.view][S.district].properties.name : S.region ? REGION_NAME[S.region] : 'Erzbistum Berlin';
const inScope = l => !!l._d.pol && (S.district ? l._d[S.view] === S.district : S.region ? l._r[S.view] === S.region : true);
function wherePhrase() {
  if (!S.district) return S.region ? 'in ' + REGION_NAME[S.region] : 'im Erzbistum Berlin'; const p = distIdx[S.view][S.district].properties;
  return S.view === 'pf' ? 'in der Pfarrei ' + p.name : p.kind === 'Landkreis' ? 'im Landkreis ' + p.name : 'in ' + p.name;
}
const prePhrase = n => !catsOn().size ? '' : n === 1 ? 'Standort für' : 'Standorte für';
function whatPhrase(n) { const c = [...catsOn()]; return !c.length ? (n === 1 ? 'Caritas-Standort' : 'Caritas-Standorte') : c.length < 3 ? c.map(catName).join(' und ') : c.length + ' Angebote'; }
const headline = () => { const n = S.locs.filter(l => lit(l) && inScope(l)).length; return [n, prePhrase(n), whatPhrase(n), wherePhrase()].filter(v => v !== '').join(' '); };
/* the sentence has at most three lines: one phrase each, or running on where a service has a long name */
function fitHead() {
  const t = root.querySelector('.say'), a = $('#what'), first = compact() && stage() === 1, x = rel(t).x, avail = first ? Math.min(root.clientWidth - x - 60, root.clientWidth >= 600 ? 320 : 208) : compact() ? root.clientWidth - x - 60 : colRight() - x; t.className = 'say'; t.style.maxWidth = '';
  const lines = () => Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight)); a.style.whiteSpace = 'nowrap'; const wide = a.getBoundingClientRect().width > avail; a.style.whiteSpace = ''; if (!wide) return;
  t.style.maxWidth = avail + 'px'; t.classList.add('run'); if (lines() > 3) t.classList.add('tight'); if (lines() > 3 && catsOn().size === 2) { a.textContent = '2 Angebote'; t.className = 'say'; } else if (lines() > 3) $('#pre').textContent = '';
}
function renderHead() {
  const n = S.locs.filter(l => lit(l) && inScope(l)).length, all = S.locs.filter(l => l.active !== false && inScope(l)).length, st = stage(), c = $('#crumb');
  $('#num').textContent = n; $('#num').style.marginLeft = -[72, 42, 80, 79, 56, 64, 72, 46, 72, 72][+String(n)[0]] / 2048 + 'em'; $('#pre').textContent = prePhrase(n); $('#what').textContent = whatPhrase(n); $('#where').textContent = wherePhrase(); $('#stitle').setAttribute('aria-label', headline()); fitHead();
  root.dataset.digits = String(n).length; c.hidden = st === 1; const up = st === 3 ? REGION_NAME[S.region] : 'Erzbistum'; c.querySelector('span').textContent = up; c.setAttribute('aria-label', 'Zurück: ' + up);
  renderWay();
  $('#src').textContent = (S.locs.some(l => l.demo) ? 'Beispieldaten · ' : '') + 'Grenzen: Erzbistum Berlin, © GeoBasis-DE / BKG' + (st === 3 ? ' · Karte: ' + ((S.providerOk && S.used && S.used.attribution) || '© OpenStreetMap-Mitwirkende, Protomaps') : '');
}

/* the button beside the search on phones: from the picture to the result and back */
function renderWay() {
  const go = $('#tolist'), open = sheet && sheet.active && sheet.index > 0, n = visibleLocs().filter(inScope).length, back = open && (S.ptab === 'list' || !S.cats.size), hit = !back && !!S.cats.size;
  go.hidden = !back && !hit; go.dataset.to = back ? 'map' : 'list'; go.classList.toggle('hit', hit); $('#q').placeholder = hit && compact() && root.clientWidth < 520 ? 'Suchen' : 'Angebot oder Ort suchen'; go.innerHTML = back ? 'Karte<span class="sr"> zeigen</span>' : plural(n, 'Standort', 'Standorte') + '<span class="sr"> als Liste</span>';
}

/* ------------------------------------------------------------------ panel: services and lists */
const strip = n => h('span', { class: 'dots', style: `--n:${n}`, 'aria-hidden': 'true' });
/* one service at a time; a second one only with the plus */
function chooseCat(k, more) { clearTimeout(S.pt); S.preview = null; S.held = k; const on = S.cats.has(k), only = on && S.cats.size === 1; if (more) on ? S.cats.delete(k) : S.cats.add(k); else { S.cats.clear(); if (!only) S.cats.add(k); } filterChanged(); }
function toggleCat(k) { chooseCat(k, true); }
function preview(k) { if (touchMode || S.preview === k) return; S.preview = k; paint(200); renderHead(); updateLabels(); }
function serviceRows() { const vl = S.locs.filter(l => l.active !== false && inScope(l)); return S.categories.map(c => [c, vl.filter(l => l.cats.includes(c.key)).length]).filter(([c, k]) => k || S.cats.has(c.key)).sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name, 'de')); }
function renderCats() { const box = $('#cats'), sc = box.scrollTop; keepFocus(box, drawCats); box.scrollTop = sc; const s = $('#chips'), sl = s.scrollLeft; keepFocus(s, drawChips); s.scrollLeft = sl; }
const X_ICON = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>', PLUS = '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>';
function drawCats() {
  const box = $('#cats'), any = S.cats.size > 0; box.textContent = ''; box.classList.toggle('any', any);
  for (const [c, k] of serviceRows()) { const on = S.cats.has(c.key), b = h('button', { 'data-k': 'c-' + c.key, class: 'line svcr' + (on ? ' on' : '') + (k ? '' : ' zero'), 'aria-pressed': on, onclick: e => chooseCat(c.key, e.ctrlKey || e.metaKey) }, h('i', { html: catIcon(c.key) }), h('b', {}, c.name), h('em', {}, String(k)), strip(k));
    const row = h('div', { class: 'row' }, b, any ? h('button', { 'data-k': 'x-' + c.key, class: 'more', title: on ? 'Entfernen' : 'Dazunehmen', 'aria-label': c.name + (on ? ' entfernen' : ' dazunehmen'), html: on ? X_ICON : PLUS, onclick: () => chooseCat(c.key, true) }) : null);
    b.addEventListener('mouseenter', () => { clearTimeout(S.pt); if (S.held === c.key) return; S.held = null; S.pt = setTimeout(() => preview(c.key), 40); }); b.addEventListener('mouseleave', () => { clearTimeout(S.pt); if (S.preview) S.pt = setTimeout(() => preview(null), 60); }); box.append(row); }
}
$('#cats').addEventListener('mouseleave', () => { clearTimeout(S.pt); S.held = null; if (S.preview) preview(null); });
function drawChips() { const box = $('#chips'); box.textContent = ''; for (const [c, k] of serviceRows()) { const on = S.cats.has(c.key); box.append(h('button', { 'data-k': 'h-' + c.key, class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on, onclick: () => chooseCat(c.key) }, h('i', { html: catIcon(c.key) }), c.name, h('em', {}, String(k)), on ? h('i', { class: 'off', html: X_ICON }) : null)); } }
/* what is chosen, each with its own way out: on top of the results */
function chosen() { return h('div', { class: 'chosen', role: 'group', 'aria-label': 'Gewählte Angebote' }, [...S.cats].map(k => h('button', { 'data-k': 'o-' + k, class: 'chip on', onclick: () => { chooseCat(k, true); if (!S.cats.size) toTitle(); } }, h('i', { html: catIcon(k) }), catName(k), h('i', { class: 'off', html: X_ICON }), h('span', { class: 'sr' }, ' entfernen')))); }
function setTab(t) { S.ptab = t; root.dataset.ptab = t; root.querySelectorAll('#ptabs button').forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); renderWay(); }
function filterChanged() {
  if (S.sticky && !shown(S.sticky)) closeCard(true, true);
  renderHead(); renderPanel(); const on = $('#chips .on'); if (on && !(activeEl() && $('#chips').contains(activeEl()))) $('#chips').scrollLeft = on.offsetLeft - 16; updateLocSource(); paint(200, true); updateLabels(); if (compact() && !flying) drawOver(); say(headline()); LS.set('bx.cats', [...S.cats]);
}
function renderPanel() {
  const n = visibleLocs().filter(inScope).length, asLocs = stage() === 3 || S.cats.size; $('#listtab').textContent = asLocs ? (compact() ? 'Standorte' : plural(n, 'Standort', 'Standorte')) : 'Gebiete'; { const t = $('#tabrow') || root.querySelector('.tabrow'); if (t.scrollWidth > t.clientWidth + 9 && asLocs) $('#listtab').textContent = 'Standorte'; }
  $('#view [data-view=pol]').textContent = S.region && S.region !== 'berlin' ? 'Kreise' : 'Bezirke'; root.querySelectorAll('#view button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === S.view)); renderCats(); renderList();
}
function renderList() { const box = $('#list'), sc = box.scrollTop; keepFocus(box, drawList, () => $('#stitle')); box.scrollTop = sc; }
function drawList() {
  const st = stage(), v = S.view, vl = visibleLocs(), list = $('#list'); list.textContent = '';
  const locRow = (l, km) => {
    const on = S.sticky && (S.sticky === l || (siteOf(l) && siteOf(l) === siteOf(S.sticky))), row = h('button', { 'data-k': 'l-' + l.id, class: 'line loc' + (on ? ' hot' : ''), onclick: () => focusLocation(l, 'l-' + l.id) }, h('i', { html: catIcon(leadCat(l)) }), h('b', {}, l.name), h('small', {}, km ? [l.city, km].filter(Boolean).join(', ') : [l.street, l.city].filter(Boolean).join(', ')));
    row.addEventListener('mouseenter', () => { if (!touchMode && !S.sticky) setActive(l); }); row.addEventListener('mouseleave', () => { if (!touchMode && !S.sticky) setActive(null); }); return row;
  };
  const areaRow = f => { const n = vl.filter(l => l._d[v] === f.properties.key).length, row = h('button', { 'data-k': 'd-' + f.properties.key, 'data-area': f.properties.key, class: 'line area' + (n ? '' : ' zero'), onclick: () => { setScope(null, f.properties.key); toTitle(); } }, h('b', {}, f.properties.name), h('em', {}, String(n)), strip(n));
    row.addEventListener('mouseenter', () => { if (!touchMode && st === 2) hoverArea(f.properties.key); }); row.addEventListener('mouseleave', () => { if (!touchMode && st === 2) hoverArea(null); }); return row; };
  const count = {}; for (const l of vl) count[l._d[v]] = (count[l._d[v]] || 0) + 1; const byN = (a, b) => (count[b.properties.key] || 0) - (count[a.properties.key] || 0) || a.properties.name.localeCompare(b.properties.name, 'de'), found = vl.filter(inScope);
  if (S.cats.size) list.append(chosen());
  if (S.cats.size && !found.length) {   // nothing here: say so, and name the way on
    const f = S.district ? distIdx[v][S.district] : S.region ? regIdx[v][S.region] : null, c = f && f.properties.lp, names = [...S.cats].map(k => '„' + catName(k) + '“').join(' oder ');
    list.append(h('p', { class: 'none' }, `Kein Standort zu ${names} ${wherePhrase()}.`)); if (!vl.length || !c) { list.append(h('button', { class: 'btn2', onclick: () => { S.cats.clear(); filterChanged(); toTitle(); } }, 'Alle Angebote zeigen')); return; }
    list.append(h('button', { class: 'btn2', onclick: () => { setScope(null, null); toTitle(); } }, vl.length + ' im Erzbistum zeigen'), h('h4', {}, 'Am nächsten'));
    vl.map(l => [km(c, [l.lng, l.lat]), l]).sort((a, b) => a[0] - b[0]).slice(0, 5).forEach(([d, l]) => list.append(locRow(l, 'etwa ' + Math.max(1, Math.round(d)) + ' km'))); return;
  }
  if (st < 3 && S.cats.size) {   // with a filter set, the result is the list of locations, grouped by area
    const groups = new Map(); for (const l of found) { const k = l._d[v]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); }
    [...groups].sort((a, b) => byN(distIdx[v][a[0]], distIdx[v][b[0]])).forEach(([k, g]) => { list.append(h('h4', {}, distIdx[v][k].properties.name, h('em', {}, String(g.length)))); g.sort((a, b) => a.name.localeCompare(b.name, 'de')).forEach(l => list.append(locRow(l))); });
  } else if (st === 1) for (const r of REGIONS) {
    const n = vl.filter(l => l._r[v] === r).length, b = h('button', { 'data-k': 'r-' + r, 'data-area': r, class: 'line reg', onclick: () => { setScope(r, null); toTitle(); } }, h('b', {}, REGION_NAME[r]), h('em', {}, String(n))); b.addEventListener('mouseenter', () => { if (!touchMode) hoverArea(r); }); b.addEventListener('mouseleave', () => { if (!touchMode) hoverArea(null); });
    list.append(b); D[v].features.filter(f => f.properties.region === r).sort(byN).forEach(f => list.append(areaRow(f)));
  } else if (st === 2) D[v].features.filter(f => f.properties.region === S.region).sort(byN).forEach(f => list.append(areaRow(f)));
  else found.sort((a, b) => a.name.localeCompare(b.name, 'de')).forEach(l => list.append(locRow(l)));
  if (!list.querySelector('.line')) list.append(h('p', { class: 'none' }, 'In diesem Gebiet gibt es keinen Standort.'));
}
let sheet = null;
function syncInert() { const c = compact(), up = !!S.sticky; $('#panel').inert = up; $('#head').inert = up && !c; const m = $('#map'); if (m) m.inert = false; const open = c && sheet && sheet.active && sheet.index > 0; root.classList.toggle('open', !!open); root.classList.toggle('full', !!open && sheet.index === 2); renderWay(); $('#chips').inert = !!open; for (const id of ['#cats', '.scope']) $(id).inert = c && !open; }
function halfSnap(pk) { const H = root.clientHeight, max = Math.round(H * (H < 700 ? 0.56 : 0.5)); if (stage() !== 2 || S.ptab !== 'list') return Math.max(pk + 120, max); let c = 0; for (const e of $('#list').children) c = Math.max(c, e.offsetTop + e.offsetHeight - $('#list').offsetTop); return clamp($('#handle').offsetHeight + $('#tabrow').offsetHeight + c + 24, pk + 120, max); }
function openSheet(i) { if (sheet && sheet.active) sheet.to(i || 1); }
function closeSheet() { if (sheet && sheet.active) sheet.to(0); }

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
/* nothing found: the closest word that would have led somewhere */
let vocab = null;
function distance(a, b, max) {            // letters to change, swapped neighbours count once
  if (Math.abs(a.length - b.length) > max) return 9; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; } return p[b.length];
}
function closest(text) {
  if (!vocab) { vocab = new Map(); const add = (s, w) => String(s).split(/[\s,()\/-]+/).forEach(x => { const k = fold(x); if (k.length > 2 && !STOP.has(k) && !vocab.has(k)) vocab.set(k, [x, w]); }); S.categories.forEach(c => add(c.name, 0)); for (const k in CAT_WORDS) add(CAT_WORDS[k], 0.4); D.places.forEach(p => add(p.n, 0.1)); for (const v of ['pol', 'pf']) D[v].features.forEach(f => add(f.properties.name, 0.2)); S.locs.forEach(l => add(l.name, 0.6)); }
  let changed = false; const out = text.split(/\s+/).map(t => { const f = fold(t); if (f.length < 3 || [...vocab.keys()].some(k => k.startsWith(f))) return t; const max = f.length < 5 ? 1 : f.length < 8 ? 2 : 3; let best = null, bd = max + 0.9; vocab.forEach(([word, w], k) => { const d = Math.min(distance(f, k, max), k.length > f.length + 1 ? distance(f, k.slice(0, f.length), max) + 0.5 : 9) + w; if (d < bd) { bd = d; best = word; } }); if (best) changed = true; return best || (findAll(t).length ? t : ''); }).filter(Boolean).join(' ');
  return changed && findAll(out).length ? out[0].toUpperCase() + out.slice(1) : null;
}
function runSearch() {
  const text = q.value.trim(), on = norm(text).length >= 2;
  $('#search').classList.toggle('has', !!q.value); root.classList.toggle('searching', on); sres.textContent = ''; sItems = [];
  if (!on) { q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); return; }
  let group = '', items = findAll(text); const none = $('#sno'); none.textContent = '';
  if (!items.length) {
    const c = closest(text), zip = /^\d{4,5}$/.test(text) && S.locs.filter(l => l.active !== false && l._d.pol && l.zip).sort((a, b) => Math.abs(a.zip - text) - Math.abs(b.zip - text)).slice(0, 3);
    if (c) items = findAll(c).slice(0, 4).map(i => Object.assign(i, { group: 'Meinten Sie „' + c + '“?' })); else if (zip) items = zip.map(l => ({ kind: 'loc', l, group: 'Nächste Postleitzahlen', title: l.name, sub: [l.zip, l.city].join(' ') }));
    const go = (t, f) => h('button', { class: 'btn2', onclick: f }, t);
    none.append(h('p', { class: 'none', role: 'status' }, 'Nichts gefunden für „' + text + '“.'), h('div', { class: 'ways' }, go('Alle Angebote', () => toTab('cats')), go('Alle Gebiete', () => { if (S.cats.size) { S.cats.clear(); filterChanged(); } toTab('list'); })));
  }
  for (const it of items) {
    if (it.group !== group) { group = it.group; sres.append(h('h4', { role: 'presentation' }, group)); }
    const ic = it.kind === 'loc' ? catIcon(leadCat(it.l)) : it.kind === 'cat' ? catIcon(it.key) : it.kind === 'combo' ? catIcon(it.cat) : ICON.pin;
    const b = h('button', { class: 'line loc', role: 'option', id: 'sopt' + sItems.length, tabindex: '-1', onmousedown: e => e.preventDefault(), onclick: () => pick(it) }, h('i', { html: ic }), h('b', {}, it.title), it.sub ? h('small', {}, it.sub) : null);
    sres.append(b); sItems.push({ item: it, b });
  }
  sCur = 0; markCur(); sres.scrollTop = 0; q.setAttribute('aria-expanded', String(!!sItems.length)); if (sItems.length) say(plural(sItems.length, 'Vorschlag', 'Vorschläge'));
}
function markCur() { sItems.forEach((s, i) => { s.b.classList.toggle('cur', i === sCur); s.b.setAttribute('aria-selected', i === sCur); }); if (sItems[sCur]) { if (sCur) sItems[sCur].b.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', sItems[sCur].b.id); } }
function toTab(t) { clearSearch(); setTab(t); renderPanel(); if (sheet && sheet.active) sheet.to(1); $('#ptabs [data-tab=' + t + ']').focus({ preventScroll: true }); }
function clearSearch() { if (q.value || root.classList.contains('searching')) { q.value = ''; runSearch(); } }
function pickArea(a) {
  if (a.kind === 'region') setScope(a.key, null);
  else if (a.kind === 'district') { if (a.view !== S.view) { S.region = null; S.district = null; S.view = a.view; stageKey = ''; } setScope(null, a.key); }
  else { const f = districtAt(S.view, a.p.c[0], a.p.c[1]); setScope(null, f.properties.key); }
}
function pick(it) {
  q.blur(); const only = k => { S.cats.clear(); S.cats.add(k); LS.set('bx.cats', [...S.cats]); };
  if (it.kind === 'loc') { clearSearch(); focusLocation(it.l); if (sheet && sheet.active) sheet.to(0); }
  else if (it.kind === 'cat') { clearSearch(); only(it.key); setTab('list'); filterChanged(); if (sheet && sheet.active) sheet.to(1); }   // a service leads to its locations
  else if (it.kind === 'combo') { clearSearch(); only(it.cat); setTab('list'); pickArea(it.area); filterChanged(); if (sheet && sheet.active) sheet.to(0); }
  else { clearSearch(); pickArea(it); }
  if (it.kind !== 'loc') $('#stitle').focus({ preventScroll: true });
}
q.addEventListener('input', runSearch);
q.addEventListener('focus', () => { if (sheet && sheet.active && sheet.index < 2) sheet.to(2); });
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); sCur = Math.min(sItems.length - 1, sCur + 1); markCur(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sCur = Math.max(0, sCur - 1); markCur(); }
  else if (e.key === 'Enter' && sItems[sCur]) { e.preventDefault(); pick(sItems[sCur].item); }
  else if (e.key === 'Escape') { e.stopPropagation(); if (q.value) clearSearch(); else { q.blur(); closeSheet(); } }
});
$('#qclr').addEventListener('click', () => { clearSearch(); q.focus(); });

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
    h('div', { class: 'tabs', role: 'tablist' }, tab('loc', 'Standorte', ['imp']), tab('look', 'Darstellung'), tab('map', 'Basiskarte'), tab('sp', 'SharePoint')), body));
  if (admTab === 'loc') editing ? admForm(body) : admList(body);
  else if (admTab === 'imp') admImport(body);
  else if (admTab === 'look') admLook(body);
  else if (admTab === 'map') admMap(body);
  else admSp(body);
}
function admLook(body) {
  const opt = (key, title, hint, choices) => {
    const seg = h('div', { class: 'seg', style: 'margin:0;max-width:420px' });
    for (const [val, label] of choices) seg.append(h('button', { 'aria-pressed': look(key) === val, onclick: async () => {
      S.settings.look = Object.assign({}, S.settings.look, { [key]: val }); await saveSettings();
      updateLocSource(); applyStage(); renderAdmin();
    } }, label));
    body.append(h('h4', {}, title), h('p', { class: 'hint' }, hint), seg);
  };
  opt('stage2', 'Regionenansicht', 'Was in einer Region je Bezirk oder Pfarrei zu sehen ist: eine Zahl mit zart durchscheinenden Punkten, oder nur die Punkte.', [['counts', 'Zahlen je Gebiet'], ['dots', 'Nur Punkte']]);
  opt('context', 'Umgebung', 'Küste, Ostsee und Nachbarland bleiben außerhalb der Bistumsgrenze schwach sichtbar, oder das Bistum steht ganz frei. Wirkt nur mit der mitgelieferten Karte.', [['ghost', 'Angedeutet'], ['none', 'Freigestellt']]);
  opt('pins', 'Pins', 'Die Pins im gewählten Gebiet tragen das Symbol ihres Angebots oder einen schlichten Punkt.', [['icons', 'Mit Symbol'], ['plain', 'Schlicht']]);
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
function measureShell() {
  const w = root.clientWidth, hgt = root.clientHeight, low = hgt < 520;
  const size = w < 600 || (w < 760 && !low) || (hgt > w && w < 1000) ? 'compact' : 'wide', st = root.style;
  root.dataset.size = size; root.dataset.low = low && size === 'wide' ? '1' : '0'; root.dataset.broad = size === 'compact' && w >= 600 ? '1' : '0';
  const col = low ? clamp(w * 0.36, 250, 340) : clamp(w * 0.25, 318, 440), m = low ? 16 : w < 1240 ? 32 : w < 1700 ? 48 : 64;
  st.setProperty('--m', m + 'px'); st.setProperty('--col', col + 'px');
  st.setProperty('--num', (size === 'compact' ? (w >= 600 ? 148 : clamp(Math.min(w * 0.235, hgt * 0.115), 64, 96)) : low ? 72 : Math.min(col / 1.70, hgt * 0.24)) + 'px');
  return size;
}
function onResize() {
  const dim = root.clientWidth + 'x' + root.clientHeight; if (dim === onResize.dim) return; onResize.dim = dim;
  const was = root.dataset.size, size = measureShell();
  if (size !== was || !onResize.done) {
    onResize.done = true; onResize.keep = S.sticky || onResize.keep; if (S.sticky) closeCard(true, true); card.style.height = card.style.transform = card.style.transition = ''; card.inert = true;
    if (size === 'compact') sheet.on(); else sheet.off();
    if (map) { for (const id of map.listImages().filter(i => /^(pin|act)\|/.test(i))) map.removeImage(id); }
  } else if (size === 'compact') sheet.refresh();
  syncInert();
  if (map) { nudge = true; map.resize(); nudge = false; clearTimeout(onResize.t); onResize.t = setTimeout(() => { if (!map) return; start1 = null; if (cardSheet) cardSheet.refresh(); renderHead(); applyStage(null, { instant: true }); const s = onResize.keep; onResize.keep = null; if (s && stage() === 3 && s._d[S.view] === S.district) openCard(s, true, true); }, 90); }
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  sheet = window.BX_SHEET($('#panel'), { snaps: () => { const H = root.clientHeight, pk = $('#handle').offsetHeight + $('#tabrow').offsetHeight + 72 + parseFloat(getComputedStyle($('#panel')).paddingBottom || 0); return [pk, halfSnap(pk), Math.max(pk + 160, H - 14)]; },
    handles: [$('#handle'), $('#tabrow')], resetScroll: false, onSnap: i => { syncInert(); if (i === 0 && root.classList.contains('searching')) clearSearch(); if (i < 2 && !S.sticky && !S.quiet) refitSheet(); } });
  measureShell(); await Store.init();
  S.settings = await Store.loadSettings();
  if (S.settings.categories) S.categories = S.settings.categories.map(c => Object.assign({}, c));
  try { S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l)); } catch (e) { Store.error = e.message; S.locs = D.locations.map(l => Object.assign({}, l)); }
  S.locs.forEach(assign);
  (LS.get('bx.cats', []) || []).forEach(k => S.categories.some(c => c.key === k) && S.cats.add(k));
  groupSites(); renderHead(); renderPanel(); setTab('cats'); onResize();
  await Tiles.init();
  await setupWorker();
  const prov = await resolveProvider(); if (sheet.active) sheet.refresh(); const c0 = toCam(targetCam()); fitZoom.all = c0.zoom;
  map = new maplibregl.Map({ locale: { 'Map.Title': 'Karte. Alle Standorte stehen auch in der Liste.' }, container: $('#map'), style: baseStyle(prov), center: c0.center, zoom: c0.zoom,
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 17, renderWorldCopies: false, fadeDuration: 150 });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  window.__bx = { map, S, setScope, setView, focusLocation, openAdmin, Store, Tiles, root, findAll, demo, Field, get labs() { return labs; } };
  map.on('styleimagemissing', e => addPinImage(e.id));
  // a detail map is only dropped when its tiles fail and none has ever loaded (single missing tiles at the coverage edge are normal)
  let bmOk = 0, bmErr = 0;
  map.on('sourcedata', e => { if (e.tile && String(e.sourceId).startsWith('bm')) bmOk++; });
  map.on('styledata', () => { bmOk = 0; bmErr = 0; });
  map.on('style.load', () => { if (!map.getLayer('dots')) map.addLayer(Field.layer, map.getLayer('o-road-name') ? 'o-road-name' : 'o-place'); });
  map.on('error', e => { if (e && e.error && (!e.sourceId || window.BX_DEBUG)) console.warn('[Bistumsexplorer]', e.error.message || e.error);
    if (e && e.sourceId && String(e.sourceId).startsWith('bm') && S.providerOk && ++bmErr >= 6 && !bmOk) { S.providerOk = false; S.provStatus[(S.used || {}).id] = false; applyStage(); } });
  map.on('load', () => { applyStage(null, { intro: true, instant: true }); S.ready = true; setTimeout(() => (window.requestIdleCallback || setTimeout)(warm), 1400); $('#boot').classList.add('done'); setTimeout(() => $('#boot') && $('#boot').remove(), 400); if (location.hash === '#verwaltung') openAdmin(); });
  map.on('move', () => { if (over.classList.contains('on')) moveOver(); });
  map.on('moveend', () => { if (!flying && !nudge) onUserMoveEnd(); if (stage() === 3 && !flying) updateLocSource(); });
  map.on('wheel', e => { const o = e.originalEvent, r = map.getCanvas().getBoundingClientRect(); lastPoint = [o.clientX - r.left, o.clientY - r.top]; }); map.on('dragstart', () => { lastPoint = null; tip.classList.remove('on'); }); map.on('dblclick', e => { lastPoint = [e.point.x, e.point.y]; });
  map.on('mousemove', onMapMove); map.on('mouseout', leaveMap); map.on('click', onMapClick);
  root.addEventListener('touchstart', () => { touchMode = true; }, { passive: true, capture: true });
  root.addEventListener('mousemove', e => { if (e.movementX || e.movementY) touchMode = touchMode && e.sourceCapabilities ? e.sourceCapabilities.firesTouchEvents : false; }, { passive: true, capture: true });
  $('#zin').onclick = () => { lastPoint = null; map.zoomIn({ duration: 250 }); };
  $('#zout').onclick = () => { lastPoint = null; map.zoomOut({ duration: 250 }); };
  $('#home').onclick = () => { if (stage() === 1) { applyStage({ st: 1, cam: nowCam() }, {}); } else setScope(null, null); toTitle(); };
  $('#crumb').onclick = () => { stepUp(); toTitle(); };
  $('#tolist').onclick = () => { if ($('#tolist').dataset.to === 'map') { clearSearch(); sheet.to(0); } else { setTab('list'); sheet.to(1); } };
  $('#grab').addEventListener('click', () => sheet.to(sheet.index > 0 ? 0 : 1));
  $('#srcb').onclick = () => { const on = $('#srcw').classList.toggle('on'); $('#srcb').setAttribute('aria-expanded', on); };
  root.querySelectorAll('#view button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  root.querySelectorAll('#ptabs button').forEach(b => b.addEventListener('click', () => { S.preview && preview(null); const px = sheet.px; setTab(b.dataset.tab); if (sheet.active && sheet.index === 0) sheet.to(1); else if (sheet.active && sheet.index === 1) { sheet.refresh(); if (Math.abs(sheet.px - px) > 24) refitSheet(); } }));
  $('#ptabs').addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const t = S.ptab === 'list' ? 'cats' : 'list'; setTab(t); $(`#ptabs [data-tab=${t}]`).focus(); } });
  $('#admbtn').addEventListener('click', openAdmin); if (!mayAdmin()) $('#pfoot').remove();
  adm.addEventListener('mousedown', e => { if (e.target === adm) closeAdmin(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (document.activeElement !== document.body && !e.composedPath().includes(root))) return;
    if (picking) pickDone(null); else if (adm.classList.contains('on')) { if (editing) { editing = null; renderAdmin(); } else closeAdmin(); }
    else if (S.sticky) closeCard(true); else if (sheet.active && sheet.index > 0) closeSheet(); else stepUp();
  });
  new ResizeObserver(onResize).observe(root);
}
/* the picture moves up when the sheet does */
function refitSheet() { if (!map || !map.getSource('locs')) return; const was = { st: stage(), region: S.region, district: S.district, cam: nowCam(), lens: null }; start1 = null; if (S.sticky) return; applyStage(was, {}); }
/* states for the screenshots */
async function demo(s) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), mitte = S.locs.find(l => l.name === 'Integrationszentrum Mitte') || S.locs[0], cat = n => S.categories.find(c => c.name.includes(n)).key, c = compact();
  if (s === 'filter') { toggleCat(cat('Schulden')); toggleCat(cat('Sucht')); }
  if (s === 'region') setScope('berlin', null);
  if (s === 'region2') setScope('vorpommern', null);
  if (s === 'bezirk') setScope(null, mitte._d.pol);
  if (s === 'karte') focusLocation(mitte);
  if (s === 'pfarreien') { setView('pf'); setTab('list'); setScope('berlin', null); }
  if (s === 'suche' || s === 'leer') { q.focus(); q.value = s === 'suche' ? 'sucht' : 'xyz'; q.dispatchEvent(new Event('input', { bubbles: true })); }
  if (s === 'liste') { setTab('list'); if (c) sheet.to(1); }
  if (s === 'angebote') { setTab('cats'); if (c) sheet.to(1); }
  await wait(60);
}
const start = () => boot().catch(e => { $('#boot').textContent = 'Die Karte konnte nicht geladen werden. Bitte laden Sie die Seite neu.'; console.error(e); });
if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('500 12px Inter'), new Promise(r => setTimeout(r, 1200))]).then(start, start); else start();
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
  layer.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#ffffff';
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
