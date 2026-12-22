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
const RED = '#cc1517';
const C = { water: '#e0ebf2', road: '#ebe7e4' };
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
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>',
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
            provider: null, providerOk: false, providerMsg: '', provStatus: {}, used: null, ptab: 'list', active: null, provGlyphs: '' };
const LOOK_DEFAULT = { pins: 'icons' };
const look = k => (S.settings.look || {})[k] || LOOK_DEFAULT[k];
let map, flying = false, fitZoom = { all: 6, region: 8, district: 10 };
const providers = () => BUILTIN_PROVIDERS.concat(S.settings.customProviders || []);
const activeProvider = () => providers().find(p => p.id === (S.settings.provider || 'auto')) || BUILTIN_PROVIDERS[0];
const shown = l => l.active !== false && !!l._d.pol && (!S.cats.size || l.cats.some(c => S.cats.has(c)));
const visibleLocs = () => S.locs.filter(shown);
const compact = () => root.dataset.size === 'compact';

/* ------------------------------------------------------------------ bundled OpenStreetMap tiles and glyphs (no outside service) */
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
  if (/^(Inter|Figtree) /.test(stack)) {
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

/* outlines for the overview, made by coast.js; origin and unit in frame, then x, y, x, y … */
const COAST = {"frame":[0.5313019444444445,0.3178203142452517,1.6829235771615096e-06],"pol":{"vorpommern":[[2052,591,2043,594,2035,601,2021,625,2002,678,1980,742,1951,803,1947,819,1947,830,1952,844,1963,854,1978,858,2011,862,2028,866,2048,875,2066,888,2078,900,2088,913,2093,929,2094,945,2087,966,2073,982,2054,993,2012,1009,2004,1015,1998,1023,1994,1038,1994,1071,1990,1099,1990,1110,1993,1119,2002,1132,2015,1141,2055,1160,2076,1165,2098,1162,2152,1144,2179,1137,2269,1135,2292,1137,2318,1146,2357,1169,2375,1182,2388,1200,2398,1220,2412,1263,2433,1309,2441,1358,2453,1396,2456,1412,2455,1422,2450,1437,2424,1474,2410,1504,2406,1521,2406,1560,2403,1576,2397,1591,2379,1618,2376,1633,2378,1649,2385,1665,2414,1706,2421,1721,2425,1737,2427,1781,2433,1814,2439,1830,2447,1845,2462,1861,2517,1910,2572,1948,2619,1997,2638,2009,2675,2020,2696,2030,2728,2052,2749,2070,2759,2084,2767,2105,2774,2160,2796,2236,2796,2252,2793,2262,2788,2271,2776,2282,2766,2287,2750,2291,2701,2296,2691,2300,2682,2307,2673,2319,2670,2335,2673,2350,2680,2365,2701,2397,2705,2408,2705,2424,2702,2440,2695,2455,2684,2468,2657,2495,2648,2509,2644,2530,2648,2546,2657,2559,2674,2573,2689,2580,2727,2591,2745,2601,2759,2618,2781,2663,2792,2675,2806,2682,2816,2683,2827,2681,2842,2675,2887,2652,2952,2636,2968,2634,2979,2635,2989,2639,3018,2663,3032,2671,3047,2672,3079,2663,3095,2661,3115,2667,3133,2679,3142,2693,3146,2703,3147,2713,3145,2724,3139,2739,3119,2766,3100,2800,3087,2818,3071,2833,3056,2842,3021,2855,3013,2861,3009,2870,3006,2885,3009,2919,3013,2935,3022,2948,3030,2955,3044,2963,3065,2966,3080,2962,3114,2943,3129,2940,3140,2942,3159,2951,3196,2985,3219,3001,3240,3006,3250,3005,3259,3001,3267,2995,3272,2986,3284,2948,3292,2928,3304,2908,3317,2891,3330,2879,3348,2867,3374,2854,3442,2826,3486,2800,3508,2784,3524,2768,3537,2750,3543,2734,3555,2685,3564,2665,3579,2650,3589,2645,3599,2643,3621,2643,3660,2651,3681,2659,3695,2668,3706,2680,3714,2695,3729,2743,3739,2763,3754,2778,3768,2785,3779,2787,3795,2786,3857,2775,3890,2772,3907,2773,3956,2783,4024,2783,4045,2788,4059,2796,4069,2809,4072,2819,4072,2834,4063,2854,4026,2895,4023,2904,4022,2914,4028,2928,4050,2952,4061,2971,4070,2998,4071,3020,4068,3030,4063,3039,4038,3069,4031,3089,4032,3116,4044,3166,4044,3182,4042,3192,4037,3202,4030,3210,3997,3230,3986,3241,3979,3255,3976,3277,3978,3293,3981,3304,4007,3359,4017,3372,4025,3378,4035,3382,4078,3387,4122,3398,4144,3400,4161,3398,4176,3392,4194,3379,4207,3361,4227,3327,4238,3315,4252,3308,4267,3308,4282,3314,4289,3321,4295,3330,4300,3345,4307,3384,4312,3400,4320,3414,4343,3438,4352,3452,4357,3473,4358,3506,4360,3517,4367,3529,4375,3534,4390,3536,4428,3529,4478,3522,4512,3523,4545,3529,4561,3534,4575,3542,4602,3562,4617,3568,4627,3569,4643,3566,4663,3556,4709,3515,4723,3510,4734,3509,4755,3516,4788,3536,4804,3542,4820,3546,4859,3549,4874,3554,4883,3560,4891,3567,4898,3582,4903,3598,4906,3620,4906,3637,4903,3653,4889,3696,4868,3736,4835,3783,4802,3821,4714,3910,4696,3931,4687,3951,4685,3967,4690,3980,4702,3989,4717,3991,4756,3986,4778,3986,4871,4007,4899,4005,4920,4000,4929,3994,4937,3987,4961,3951,5001,3920,5025,3883,5036,3872,5050,3863,5088,3852,5114,3841,5133,3829,5163,3805,5170,3796,5174,3787,5175,3772,5161,3724,5158,3684,5155,3662,5132,3598,5124,3565,5119,3532,5120,3487,5118,3470,5100,3424,5088,3363,5081,3348,5055,3319,5044,3300,5017,3203,5016,3186,5022,3142,5028,3052,5026,3024,5018,3004,4993,2974,4983,2954,4979,2938,4973,2882,4973,2843,4971,2827,4959,2802,4930,2761,4925,2746,4926,2725,4941,2689,4946,2673,4947,2657,4942,2641,4936,2632,4924,2622,4909,2616,4899,2615,4889,2617,4879,2622,4840,2653,4825,2661,4814,2663,4764,2664,4714,2669,4692,2666,4659,2656,4614,2634,4571,2619,4525,2598,4478,2579,4453,2566,4436,2552,4388,2504,4344,2478,4331,2468,4312,2447,4282,2400,4270,2389,4241,2372,4229,2361,4221,2348,4219,2337,4220,2321,4226,2306,4253,2271,4273,2238,4287,2220,4309,2202,4338,2186,4351,2177,4358,2164,4358,2148,4353,2133,4338,2110,4319,2089,4288,2065,4276,2053,4239,1997,4225,1979,4204,1961,4170,1942,4151,1929,4131,1909,4119,1891,4113,1870,4114,1854,4120,1838,4141,1805,4149,1785,4163,1736,4175,1681,4176,1660,4173,1650,4164,1636,4105,1568,4088,1554,4059,1537,4047,1526,4040,1512,4033,1480,4025,1468,4013,1462,4003,1463,3993,1466,3941,1500,3898,1536,3883,1544,3862,1552,3796,1569,3729,1574,3701,1579,3679,1585,3644,1602,3628,1607,3613,1608,3603,1604,3594,1598,3583,1586,3545,1524,3540,1503,3542,1470,3541,1460,3537,1450,3531,1443,3522,1437,3506,1432,3462,1423,3423,1419,3408,1414,3391,1400,3371,1373,3361,1353,3343,1300,3334,1286,3321,1275,3301,1266,3252,1259,3231,1251,3213,1238,3161,1187,3147,1177,3137,1174,3127,1173,3094,1177,3078,1175,3063,1168,3046,1154,3038,1141,3034,1130,3033,1119,3034,1086,3030,1070,3023,1055,3000,1016,2992,996,2988,979,2987,963,2989,952,3004,911,3004,900,3002,890,2996,881,2985,870,2948,859,2934,851,2921,841,2908,823,2900,802,2898,786,2899,769,2907,737,2907,727,2902,713,2894,707,2885,704,2870,706,2830,734,2815,740,2799,742,2783,740,2769,732,2741,699,2728,690,2680,681,2643,667,2627,664,2581,663,2548,664,2532,669,2496,684,2469,689,2338,690,2299,687,2227,670,2155,658,2128,651,2113,644,2100,634,2077,603,2070,596,2061,591],[3484,5,3467,8,3407,24,3346,32,3303,44,3264,50,3249,55,3235,65,3209,94,3199,108,3193,123,3190,145,3195,200,3193,217,3187,232,3178,246,3162,263,3114,301,3104,314,3099,324,3093,351,3095,379,3102,400,3122,440,3130,473,3136,488,3142,496,3156,505,3198,516,3216,527,3223,536,3231,550,3238,572,3241,588,3240,599,3237,609,3232,618,3225,625,3206,637,3159,657,3141,669,3135,678,3128,693,3126,709,3127,719,3132,727,3144,736,3192,747,3202,752,3214,763,3225,776,3235,796,3240,817,3242,839,3239,855,3234,864,3226,872,3212,878,3196,881,3106,884,3090,888,3081,892,3073,899,3065,913,3053,962,3051,978,3052,989,3056,999,3088,1044,3095,1059,3104,1091,3108,1101,3115,1108,3124,1114,3156,1124,3171,1131,3185,1140,3223,1174,3266,1201,3281,1207,3319,1218,3340,1227,3395,1264,3481,1291,3503,1294,3519,1292,3533,1285,3545,1274,3552,1260,3553,1250,3550,1234,3526,1190,3521,1169,3525,1147,3545,1101,3554,1087,3565,1075,3612,1043,3646,1007,3669,991,3684,984,3700,980,3751,976,3767,973,3809,957,3825,957,3835,959,3844,964,3855,976,3880,1032,3913,1067,3931,1102,3937,1111,3949,1121,3989,1141,4004,1147,4014,1148,4027,1143,4035,1131,4041,1087,4045,1065,4076,998,4081,978,4079,967,4075,958,4042,913,4018,868,4005,850,3981,826,3968,817,3953,811,3908,810,3892,807,3877,800,3860,786,3844,763,3825,728,3811,691,3803,658,3800,636,3801,619,3807,598,3816,584,3871,527,3911,496,3952,467,3960,459,3969,445,3976,424,3978,402,3974,357,3967,337,3954,319,3936,305,3917,293,3897,286,3874,284,3840,286,3745,298,3729,297,3697,287,3680,285,3619,288,3602,287,3591,284,3576,277,3544,255,3516,237,3504,226,3497,217,3487,191,3482,158,3486,130,3495,111,3506,99,3520,90,3545,77,3561,63,3569,44,3570,28,3563,15,3550,8,3529,5],[4250,1624,4242,1628,4235,1640,4227,1684,4197,1804,4175,1855,4175,1870,4182,1882,4191,1887,4200,1889,4227,1887,4243,1890,4275,1909,4291,1913,4346,1919,4361,1918,4373,1910,4384,1892,4390,1871,4392,1832,4398,1818,4405,1811,4414,1807,4424,1805,4434,1806,4449,1813,4461,1824,4470,1837,4485,1868,4503,1889,4521,1901,4557,1915,4569,1925,4580,1944,4586,1971,4584,1999,4578,2014,4572,2023,4564,2030,4550,2038,4534,2043,4517,2044,4490,2038,4472,2027,4459,2010,4443,1974,4436,1966,4423,1957,4398,1946,4382,1944,4368,1948,4358,1958,4350,1973,4343,1994,4341,2011,4342,2027,4351,2047,4380,2081,4401,2115,4410,2141,4411,2169,4408,2185,4401,2201,4391,2221,4378,2239,4357,2258,4315,2286,4301,2302,4295,2316,4295,2326,4298,2336,4307,2349,4327,2368,4347,2376,4364,2376,4420,2373,4464,2363,4491,2354,4509,2341,4542,2311,4556,2303,4567,2300,4650,2298,4701,2301,4786,2296,4825,2296,4840,2293,4849,2288,4857,2275,4859,2259,4853,2198,4854,2182,4861,2150,4860,2140,4856,2130,4846,2117,4806,2078,4725,1984,4615,1877,4600,1854,4591,1822,4585,1807,4565,1780,4548,1764,4530,1751,4497,1730,4466,1715,4418,1699,4401,1696,4363,1694,4342,1687,4319,1671,4273,1629,4259,1623],[3024,265,3015,268,3007,275,3002,283,2998,293,2987,360,2972,408,2959,463,2941,523,2931,567,2928,606,2933,639,2943,658,2950,665,2960,668,2969,668,2983,662,2990,655,2998,641,3008,603,3012,552,3017,530,3027,504,3050,459,3054,443,3054,427,3045,383,3042,361,3043,338,3051,300,3051,284,3048,275,3042,268,3034,265]],"berlin":[[3632,5624,3626,5625,3615,5632,3593,5663,3576,5678,3555,5687,3524,5692,3510,5696,3496,5703,3464,5727,3442,5734,3418,5735,3396,5730,3378,5717,3362,5693,3352,5683,3341,5679,3328,5681,3315,5688,3278,5717,3235,5737,3223,5746,3208,5764,3187,5797,3177,5807,3164,5814,3128,5819,3115,5825,3110,5830,3106,5835,3101,5849,3099,5887,3096,5901,3070,5950,3061,5981,3061,5996,3065,6009,3073,6019,3101,6041,3106,6053,3107,6059,3104,6073,3097,6087,3057,6138,3050,6152,3045,6167,3042,6191,3045,6231,3044,6247,3028,6289,3026,6303,3028,6310,3034,6323,3049,6340,3062,6350,3076,6356,3091,6359,3107,6359,3127,6351,3155,6326,3175,6313,3205,6301,3221,6298,3236,6298,3250,6302,3280,6323,3293,6328,3346,6328,3409,6335,3424,6338,3438,6344,3451,6353,3502,6394,3515,6401,3529,6403,3541,6399,3550,6390,3556,6377,3561,6340,3567,6326,3572,6321,3590,6309,3604,6306,3611,6307,3625,6312,3653,6336,3666,6343,3718,6353,3754,6369,3769,6374,3808,6377,3830,6382,3893,6413,3905,6422,3926,6442,3938,6447,3951,6448,3965,6444,3985,6433,3996,6423,4004,6411,4020,6376,4029,6365,4052,6344,4065,6326,4084,6258,4086,6243,4083,6229,4070,6211,4033,6180,4020,6173,3982,6159,3930,6136,3917,6128,3906,6118,3900,6105,3898,6083,3902,6060,3914,6030,3917,6015,3917,6001,3912,5987,3903,5975,3892,5965,3856,5947,3838,5933,3829,5921,3810,5886,3800,5874,3782,5857,3755,5839,3711,5820,3695,5805,3689,5792,3688,5769,3692,5754,3706,5718,3708,5703,3707,5696,3697,5678,3655,5632,3644,5625]],"brandenburg":[[4257,3322,4238,3329,4221,3343,4195,3370,4175,3384,4164,3389,4140,3394,4076,3391,4051,3393,4039,3396,4028,3400,4006,3413,3975,3437,3946,3464,3929,3484,3892,3537,3875,3556,3856,3572,3802,3605,3785,3623,3772,3644,3731,3722,3696,3819,3685,3843,3671,3864,3654,3880,3590,3917,3538,3969,3518,3978,3496,3979,3473,3973,3437,3961,3412,3955,3387,3953,3362,3955,3338,3963,3315,3974,3295,3990,3251,4035,3232,4048,3221,4051,3199,4052,3152,4039,3128,4036,3116,4036,3092,4041,3069,4052,3049,4068,2997,4125,2968,4151,2924,4179,2889,4194,2877,4196,2854,4194,2795,4177,2771,4174,2746,4176,2670,4191,2645,4190,2582,4181,2518,4183,2494,4181,2483,4178,2464,4166,2431,4130,2412,4114,2357,4084,2337,4069,2301,4037,2280,4026,2257,4022,2206,4022,2181,4019,2106,3997,2081,3994,2055,3995,1992,4003,1967,4000,1955,3997,1934,3985,1914,3969,1853,3902,1834,3885,1813,3870,1767,3843,1732,3827,1707,3818,1657,3805,1634,3796,1581,3760,1559,3749,1535,3743,1497,3739,1458,3738,1394,3740,1332,3735,1310,3738,1299,3743,1280,3757,1257,3787,1232,3845,1219,3865,1192,3891,1141,3930,1107,3948,1035,3974,967,4010,908,4032,887,4044,857,4067,835,4079,812,4085,787,4085,763,4079,703,4055,678,4050,666,4049,640,4051,615,4057,591,4066,569,4079,518,4120,501,4138,494,4148,488,4159,482,4182,477,4259,468,4296,457,4319,450,4329,434,4345,424,4351,413,4355,389,4356,302,4337,264,4338,251,4340,228,4349,185,4375,163,4386,139,4393,88,4397,64,4401,44,4410,37,4417,32,4426,30,4435,30,4445,38,4465,52,4485,79,4513,98,4530,118,4541,141,4545,164,4541,224,4517,261,4507,286,4507,310,4512,332,4524,373,4554,395,4567,418,4576,480,4595,539,4621,570,4643,615,4685,699,4741,721,4749,782,4757,804,4766,824,4780,852,4805,892,4836,909,4853,920,4874,931,4908,941,4929,947,4939,965,4955,997,4974,1032,4992,1201,5056,1222,5068,1231,5076,1239,5085,1251,5106,1275,5179,1286,5202,1311,5231,1350,5265,1383,5285,1406,5293,1418,5294,1442,5292,1489,5280,1512,5281,1522,5284,1531,5290,1544,5306,1552,5329,1554,5354,1554,5393,1550,5457,1551,5483,1560,5520,1575,5556,1594,5590,1612,5607,1632,5621,1679,5640,1700,5653,1716,5670,1726,5692,1731,5730,1733,5848,1731,5873,1720,5937,1721,5961,1724,5973,1736,5993,1744,6002,1764,6017,1786,6029,1833,6048,1854,6061,1870,6078,1881,6100,1885,6125,1884,6150,1882,6162,1873,6185,1847,6227,1838,6248,1837,6270,1843,6293,1849,6304,1864,6323,1902,6356,1920,6373,1931,6393,1937,6417,1937,6468,1940,6493,1948,6516,1954,6527,1970,6545,2019,6583,2034,6602,2043,6624,2045,6648,2043,6660,2035,6682,2021,6701,1987,6735,1974,6754,1967,6777,1957,6828,1939,6891,1924,6954,1914,6977,1899,6997,1890,7005,1869,7018,1832,7029,1793,7032,1731,7025,1707,7028,1686,7038,1677,7045,1664,7064,1660,7075,1659,7098,1661,7109,1671,7131,1687,7150,1722,7189,1768,7252,1786,7271,1805,7288,1902,7355,1937,7370,1987,7381,2023,7393,2057,7412,2110,7448,2132,7459,2144,7463,2157,7466,2182,7467,2207,7464,2244,7457,2269,7455,2293,7459,2340,7475,2363,7477,2385,7472,2404,7458,2461,7388,2480,7371,2491,7365,2513,7356,2538,7354,2563,7358,2601,7368,2649,7389,2682,7411,2711,7438,2754,7487,2773,7504,2784,7511,2806,7522,2882,7544,2906,7554,2927,7568,2936,7576,2950,7595,2960,7618,2977,7666,2994,7701,3007,7722,3024,7740,3045,7752,3068,7761,3093,7765,3130,7763,3180,7750,3215,7737,3234,7722,3250,7704,3298,7611,3340,7545,3350,7522,3367,7473,3378,7451,3394,7431,3428,7394,3441,7373,3450,7349,3457,7324,3479,7223,3488,7200,3502,7180,3531,7155,3554,7142,3578,7134,3654,7120,3666,7116,3688,7105,3740,7066,3795,7031,3814,7016,3830,6997,3856,6953,3871,6933,3890,6917,3900,6911,3924,6904,3949,6903,4025,6914,4089,6917,4114,6914,4135,6905,4153,6889,4160,6879,4170,6856,4172,6844,4173,6819,4162,6742,4161,6716,4163,6704,4171,6683,4178,6674,4196,6660,4207,6656,4231,6649,4323,6638,4361,6639,4384,6646,4406,6658,4500,6727,4518,6745,4548,6786,4565,6804,4586,6816,4609,6822,4621,6822,4645,6818,4706,6797,4756,6784,4780,6775,4839,6748,4864,6740,4889,6735,4915,6734,4940,6736,4978,6745,5015,6755,5039,6765,5073,6784,5132,6832,5153,6841,5164,6842,5188,6840,5237,6826,5275,6821,5366,6824,5391,6820,5402,6816,5423,6804,5459,6768,5481,6738,5489,6716,5489,6705,5486,6681,5461,6580,5435,6505,5425,6467,5405,6378,5403,6340,5410,6302,5425,6268,5441,6248,5477,6211,5502,6180,5523,6147,5536,6112,5538,6100,5536,6076,5520,6015,5518,5990,5521,5965,5536,5904,5537,5880,5532,5856,5522,5833,5509,5811,5494,5789,5466,5762,5434,5739,5332,5677,5291,5643,5214,5554,5124,5439,5087,5401,5056,5377,4999,5344,4966,5322,4936,5296,4891,5248,4871,5231,4861,5224,4838,5213,4776,5196,4754,5185,4737,5171,4732,5161,4728,5151,4728,5140,4732,5117,4758,5060,4764,5035,4764,4997,4751,4918,4749,4892,4751,4867,4754,4855,4763,4831,4777,4810,4805,4783,4837,4760,4917,4713,4949,4689,4989,4654,5064,4580,5079,4559,5098,4524,5107,4500,5118,4461,5129,4409,5135,4370,5135,4331,5123,4255,5125,4216,5132,4192,5144,4169,5192,4092,5223,4034,5231,4011,5232,3999,5232,3987,5227,3964,5188,3885,5175,3865,5158,3851,5148,3847,5126,3845,5101,3849,5077,3857,5044,3875,5025,3891,4944,3973,4925,3988,4903,3998,4879,4002,4854,4001,4789,3991,4727,3986,4708,3979,4702,3973,4698,3965,4696,3956,4698,3946,4706,3926,4730,3895,4803,3818,4838,3778,4867,3734,4885,3699,4898,3661,4901,3636,4900,3611,4897,3599,4887,3578,4870,3562,4849,3552,4764,3525,4740,3520,4729,3520,4706,3526,4652,3555,4629,3560,4606,3557,4548,3535,4510,3526,4471,3525,4408,3530,4386,3526,4378,3521,4365,3506,4344,3451,4321,3406,4301,3360,4290,3339,4275,3326,4266,3322]]},"pf":{"vorpommern":[[2052,591,2043,594,2035,601,2021,625,2002,678,1980,742,1951,803,1947,819,1947,830,1952,844,1963,854,1978,858,2011,862,2028,866,2048,875,2066,888,2078,900,2088,913,2093,929,2094,945,2087,966,2073,982,2054,993,2012,1009,2004,1015,1998,1023,1994,1038,1994,1071,1990,1099,1990,1110,1993,1119,2002,1132,2015,1141,2055,1160,2076,1165,2098,1162,2152,1144,2179,1137,2269,1135,2291,1137,2318,1146,2357,1169,2375,1182,2388,1199,2398,1220,2412,1263,2433,1308,2441,1358,2453,1396,2456,1412,2455,1422,2450,1437,2424,1474,2410,1504,2406,1520,2406,1560,2403,1576,2397,1591,2379,1618,2376,1633,2378,1649,2385,1665,2414,1706,2421,1721,2425,1737,2427,1781,2433,1814,2439,1830,2447,1845,2462,1861,2517,1910,2572,1948,2618,1998,2637,2008,2675,2020,2695,2029,2728,2051,2749,2070,2758,2084,2767,2104,2774,2160,2795,2236,2796,2252,2793,2262,2788,2271,2776,2282,2767,2287,2751,2291,2712,2294,2696,2298,2683,2306,2673,2319,2670,2334,2673,2350,2680,2365,2701,2397,2704,2407,2705,2423,2702,2439,2695,2454,2685,2468,2657,2495,2649,2509,2644,2530,2648,2546,2656,2559,2673,2573,2688,2580,2726,2590,2745,2601,2759,2618,2781,2663,2791,2675,2806,2682,2816,2683,2832,2680,2887,2652,2957,2635,2968,2634,2978,2635,2988,2639,2997,2644,3018,2663,3031,2670,3047,2672,3078,2663,3094,2661,3115,2666,3133,2679,3142,2692,3146,2702,3147,2713,3145,2723,3139,2738,3117,2770,3100,2799,3087,2818,3071,2833,3057,2842,3021,2854,3014,2861,3009,2870,3006,2885,3009,2918,3013,2934,3022,2947,3030,2955,3044,2962,3065,2966,3080,2962,3113,2943,3129,2940,3140,2941,3159,2951,3196,2985,3219,3001,3239,3006,3250,3005,3259,3001,3267,2995,3272,2986,3285,2944,3292,2928,3307,2904,3321,2887,3338,2873,3358,2862,3426,2834,3451,2821,3490,2798,3512,2780,3528,2764,3539,2745,3553,2691,3564,2665,3579,2650,3589,2645,3599,2643,3621,2643,3660,2651,3681,2659,3694,2668,3706,2680,3714,2694,3729,2742,3739,2762,3754,2778,3768,2785,3778,2787,3795,2787,3856,2775,3890,2772,3906,2773,3956,2783,4023,2783,4045,2788,4059,2796,4069,2808,4072,2818,4072,2834,4064,2853,4027,2894,4023,2904,4022,2913,4028,2927,4050,2952,4061,2971,4069,2997,4071,3019,4066,3034,4039,3068,4031,3088,4032,3116,4044,3171,4042,3192,4037,3201,4030,3209,3998,3229,3986,3240,3980,3255,3976,3276,3977,3287,3982,3303,4008,3358,4017,3371,4026,3377,4041,3382,4080,3386,4135,3399,4157,3399,4173,3395,4192,3383,4204,3372,4225,3345,4237,3334,4251,3328,4266,3328,4281,3334,4291,3346,4299,3361,4309,3393,4316,3408,4346,3447,4353,3468,4357,3517,4365,3530,4373,3535,4388,3536,4431,3527,4470,3522,4504,3522,4553,3533,4568,3541,4599,3563,4614,3569,4625,3569,4641,3566,4661,3555,4708,3516,4723,3511,4733,3511,4754,3517,4788,3537,4803,3544,4819,3547,4864,3550,4879,3556,4887,3562,4894,3570,4902,3585,4906,3601,4908,3617,4907,3634,4903,3656,4886,3705,4871,3735,4848,3767,4784,3839,4731,3889,4694,3933,4684,3952,4683,3968,4688,3981,4700,3990,4710,3992,4720,3992,4752,3984,4769,3983,4785,3985,4845,4001,4867,4006,4896,4006,4923,4001,4932,3996,4939,3988,4962,3951,5000,3919,5026,3883,5038,3872,5057,3862,5095,3851,5116,3843,5135,3830,5160,3809,5173,3792,5175,3782,5175,3771,5161,3723,5158,3684,5155,3662,5132,3598,5124,3565,5119,3532,5120,3487,5118,3470,5100,3423,5088,3363,5081,3348,5055,3319,5044,3300,5017,3203,5016,3186,5023,3142,5028,3051,5026,3024,5018,3004,4993,2974,4983,2954,4979,2938,4973,2882,4973,2843,4971,2826,4959,2802,4930,2761,4925,2746,4926,2725,4942,2689,4946,2673,4946,2656,4942,2641,4936,2632,4924,2622,4909,2616,4899,2615,4888,2617,4879,2622,4839,2653,4825,2661,4814,2663,4764,2664,4714,2669,4691,2666,4659,2656,4614,2634,4571,2619,4525,2598,4478,2579,4453,2566,4436,2551,4388,2504,4344,2478,4331,2468,4312,2447,4282,2400,4270,2389,4241,2372,4229,2361,4221,2347,4219,2337,4220,2321,4226,2306,4253,2271,4273,2237,4287,2220,4309,2202,4338,2186,4351,2177,4358,2163,4358,2148,4353,2133,4337,2110,4318,2089,4287,2065,4276,2053,4239,1997,4225,1979,4204,1961,4169,1942,4151,1929,4131,1909,4119,1891,4113,1870,4114,1854,4120,1838,4141,1805,4149,1785,4163,1736,4175,1681,4176,1659,4173,1649,4164,1636,4105,1568,4087,1554,4059,1537,4047,1526,4040,1512,4033,1480,4025,1468,4012,1462,4003,1463,3993,1466,3941,1500,3898,1536,3883,1544,3862,1552,3796,1569,3728,1574,3701,1579,3679,1585,3644,1602,3628,1607,3612,1607,3603,1604,3594,1598,3583,1586,3545,1524,3540,1503,3542,1465,3537,1450,3531,1443,3522,1437,3506,1432,3462,1423,3423,1419,3408,1414,3391,1400,3371,1373,3361,1353,3342,1300,3333,1286,3321,1275,3301,1266,3252,1259,3231,1251,3213,1238,3161,1186,3147,1177,3132,1173,3094,1177,3078,1175,3063,1168,3046,1154,3038,1140,3034,1130,3033,1119,3034,1086,3030,1070,3023,1055,3000,1016,2992,996,2988,979,2987,963,2989,952,3004,910,3004,900,3002,890,2996,881,2985,870,2948,859,2934,851,2921,841,2908,823,2900,802,2898,786,2899,769,2907,737,2907,727,2901,713,2894,707,2885,704,2870,706,2830,734,2815,740,2799,742,2783,740,2769,732,2741,699,2728,690,2680,681,2643,667,2627,664,2581,663,2548,664,2532,669,2496,684,2469,689,2338,690,2299,687,2227,670,2155,658,2128,651,2113,644,2100,634,2077,603,2070,596,2061,591],[3484,5,3467,8,3407,24,3346,32,3303,44,3264,50,3249,55,3235,65,3209,94,3199,108,3193,123,3190,145,3195,200,3193,217,3187,232,3178,246,3162,263,3114,301,3104,314,3099,324,3093,351,3095,379,3102,400,3122,440,3130,473,3136,488,3142,496,3156,505,3198,516,3216,527,3223,536,3231,550,3238,572,3241,588,3240,599,3237,609,3232,618,3225,625,3206,637,3159,657,3141,669,3135,678,3128,693,3126,709,3127,719,3132,727,3144,736,3192,747,3202,752,3214,763,3225,776,3235,796,3240,817,3242,839,3239,855,3234,864,3226,872,3212,878,3196,881,3106,884,3090,888,3081,892,3073,899,3065,913,3053,962,3051,978,3052,989,3056,999,3088,1044,3095,1059,3104,1091,3108,1101,3115,1108,3124,1114,3156,1124,3171,1131,3185,1140,3223,1174,3266,1201,3281,1207,3319,1218,3340,1227,3395,1264,3481,1291,3503,1294,3519,1292,3533,1285,3545,1274,3552,1260,3553,1250,3550,1234,3526,1190,3521,1169,3525,1147,3545,1101,3554,1087,3565,1075,3612,1043,3646,1007,3669,991,3684,984,3700,980,3751,976,3767,973,3809,957,3825,957,3835,959,3844,964,3855,976,3880,1032,3913,1067,3931,1102,3937,1111,3949,1121,3989,1141,4004,1147,4014,1148,4027,1143,4035,1131,4041,1087,4045,1065,4076,998,4081,978,4079,967,4075,958,4042,913,4018,868,4005,850,3981,826,3968,817,3953,811,3908,810,3892,807,3877,800,3860,786,3844,763,3825,728,3811,691,3803,658,3800,636,3801,619,3807,598,3816,584,3871,527,3911,496,3952,467,3960,459,3969,445,3976,424,3978,402,3974,357,3967,337,3954,319,3936,305,3917,293,3897,286,3874,284,3840,286,3745,298,3729,297,3697,287,3680,285,3619,288,3602,287,3591,284,3576,277,3544,255,3516,237,3504,226,3497,217,3487,191,3482,158,3486,130,3495,111,3506,99,3520,90,3545,77,3561,63,3569,44,3570,28,3563,15,3550,8,3529,5],[4250,1624,4242,1628,4235,1640,4227,1684,4197,1804,4175,1855,4175,1870,4182,1882,4191,1887,4200,1889,4227,1887,4243,1890,4275,1909,4291,1913,4346,1919,4361,1918,4373,1910,4384,1892,4390,1871,4392,1832,4398,1818,4405,1811,4414,1807,4424,1805,4434,1806,4449,1813,4461,1824,4470,1837,4485,1868,4503,1889,4521,1901,4557,1915,4569,1925,4580,1944,4586,1971,4584,1999,4578,2014,4572,2023,4564,2030,4550,2038,4534,2043,4517,2044,4490,2038,4472,2027,4459,2010,4443,1974,4436,1966,4423,1957,4398,1946,4382,1944,4368,1948,4358,1958,4350,1973,4343,1994,4341,2011,4342,2027,4351,2047,4380,2081,4401,2115,4410,2141,4411,2169,4408,2185,4401,2201,4391,2221,4378,2239,4357,2258,4315,2286,4301,2302,4295,2316,4295,2326,4298,2336,4307,2349,4327,2368,4347,2376,4364,2376,4420,2373,4464,2363,4491,2354,4509,2341,4542,2311,4556,2303,4567,2300,4650,2298,4701,2301,4786,2296,4825,2296,4840,2293,4849,2288,4857,2275,4859,2259,4853,2198,4854,2182,4861,2150,4860,2140,4856,2130,4846,2117,4806,2078,4725,1984,4615,1877,4600,1854,4591,1822,4585,1807,4565,1780,4548,1764,4530,1751,4497,1730,4466,1715,4418,1699,4401,1696,4363,1694,4342,1687,4319,1671,4273,1629,4259,1623],[3024,265,3015,268,3007,275,3002,283,2998,293,2987,360,2972,408,2959,463,2941,523,2931,567,2928,606,2933,639,2943,658,2950,665,2960,668,2969,668,2983,662,2990,655,2998,641,3008,603,3012,552,3017,530,3027,504,3050,459,3054,443,3054,427,3045,383,3042,361,3043,338,3051,300,3051,284,3048,275,3042,268,3034,265]],"berlin":[[3238,5737,3220,5749,3208,5768,3204,5790,3207,5813,3218,5852,3229,5873,3245,5889,3286,5912,3300,5929,3305,5943,3305,5958,3303,5972,3296,5984,3291,5989,3279,5995,3256,5999,3216,6002,3200,6000,3185,5995,3173,5988,3165,5976,3152,5932,3140,5912,3123,5898,3102,5893,3087,5895,3075,5902,3047,5929,3019,5954,3012,5965,3009,5986,3018,6034,3019,6067,3018,6108,3014,6132,3008,6146,3000,6159,2970,6183,2959,6193,2953,6206,2952,6228,2960,6249,2979,6275,3014,6310,3051,6341,3072,6354,3087,6358,3102,6360,3117,6358,3137,6348,3159,6327,3179,6314,3209,6302,3232,6298,3253,6303,3284,6322,3298,6326,3343,6327,3412,6335,3433,6343,3444,6353,3448,6359,3453,6372,3454,6409,3459,6422,3463,6427,3474,6436,3489,6441,3521,6443,3553,6441,3575,6433,3592,6419,3616,6386,3633,6369,3654,6358,3677,6352,3701,6350,3716,6352,3758,6371,3781,6376,3845,6375,3860,6372,3888,6363,3901,6362,3914,6366,3938,6382,3951,6387,3958,6387,3979,6380,4036,6351,4053,6338,4059,6326,4059,6320,4058,6313,4052,6301,4035,6285,3993,6263,3979,6247,3973,6225,3970,6178,3965,6164,3950,6148,3911,6124,3903,6112,3898,6098,3897,6083,3899,6067,3913,6022,3915,6007,3909,5986,3882,5949,3878,5936,3878,5929,3883,5917,3892,5907,3905,5899,3934,5888,3945,5880,3949,5875,3952,5863,3949,5841,3936,5795,3923,5765,3909,5747,3897,5741,3890,5740,3876,5741,3854,5750,3820,5771,3798,5778,3776,5777,3738,5766,3722,5765,3707,5768,3693,5774,3681,5784,3648,5819,3630,5835,3616,5842,3601,5846,3587,5845,3573,5840,3561,5830,3533,5802,3521,5792,3508,5787,3494,5787,3481,5792,3469,5802,3437,5838,3426,5848,3414,5855,3408,5856,3401,5856,3389,5850,3379,5840,3359,5816,3347,5807,3307,5786,3297,5776,3281,5751,3272,5741,3259,5736,3252,5735]],"brandenburg":[[4254,3341,4234,3347,4184,3381,4161,3391,4137,3394,4073,3390,4048,3392,4036,3396,4024,3400,4002,3413,3972,3437,3934,3475,3918,3495,3889,3538,3872,3557,3853,3573,3809,3599,3790,3615,3782,3625,3769,3646,3733,3713,3723,3737,3693,3823,3682,3846,3667,3866,3649,3881,3595,3911,3577,3927,3552,3955,3533,3970,3523,3974,3501,3977,3478,3973,3443,3961,3418,3956,3392,3953,3367,3954,3343,3960,3331,3965,3309,3978,3290,3995,3246,4039,3226,4050,3215,4052,3193,4051,3158,4040,3134,4036,3122,4035,3097,4039,3074,4049,3054,4063,3035,4081,3002,4121,2973,4147,2929,4176,2895,4192,2871,4196,2859,4195,2836,4189,2801,4178,2777,4174,2752,4175,2688,4188,2663,4190,2639,4189,2576,4179,2524,4179,2500,4177,2489,4173,2469,4161,2435,4127,2416,4111,2360,4081,2302,4035,2281,4025,2257,4021,2206,4021,2180,4018,2118,4000,2093,3995,2067,3994,1991,4002,1966,3999,1955,3995,1933,3983,1913,3967,1852,3901,1833,3884,1811,3869,1766,3842,1730,3826,1643,3800,1621,3788,1580,3759,1558,3749,1533,3743,1495,3739,1392,3740,1331,3735,1308,3739,1298,3744,1279,3759,1256,3789,1231,3846,1218,3867,1191,3892,1139,3931,1106,3949,1057,3965,1033,3975,977,4005,906,4033,886,4045,855,4068,834,4079,810,4085,785,4085,761,4078,701,4054,664,4049,638,4051,613,4056,589,4066,567,4080,517,4121,500,4139,493,4149,488,4160,481,4184,477,4260,467,4297,456,4320,450,4330,433,4346,423,4351,412,4355,388,4356,363,4352,313,4339,288,4336,262,4338,250,4340,227,4349,184,4376,162,4387,138,4393,87,4397,63,4401,44,4411,37,4418,32,4426,30,4436,31,4446,39,4466,53,4486,71,4505,89,4523,109,4537,130,4544,153,4543,177,4536,225,4517,250,4509,275,4506,288,4507,311,4513,333,4524,374,4555,396,4568,481,4596,540,4622,571,4643,616,4686,700,4741,723,4749,783,4758,805,4767,825,4781,902,4845,909,4854,921,4875,932,4909,941,4930,948,4940,966,4955,998,4975,1033,4993,1203,5056,1223,5068,1232,5076,1240,5086,1252,5107,1276,5180,1287,5202,1311,5231,1351,5265,1384,5285,1407,5293,1431,5294,1479,5282,1502,5280,1523,5285,1532,5290,1539,5298,1549,5318,1553,5342,1553,5394,1550,5458,1551,5483,1560,5521,1575,5557,1595,5590,1612,5608,1633,5621,1680,5641,1700,5653,1716,5671,1726,5693,1731,5730,1733,5848,1731,5874,1720,5938,1722,5962,1725,5973,1736,5993,1745,6002,1764,6017,1787,6029,1834,6049,1855,6061,1871,6079,1881,6101,1884,6113,1885,6138,1882,6162,1872,6185,1841,6238,1836,6260,1839,6283,1843,6294,1856,6315,1874,6333,1912,6364,1927,6383,1931,6394,1937,6417,1937,6469,1940,6494,1948,6517,1954,6527,1970,6545,2020,6583,2034,6602,2043,6625,2044,6649,2043,6661,2035,6683,2021,6702,1986,6735,1974,6755,1967,6778,1957,6828,1939,6891,1927,6942,1919,6966,1906,6988,1899,6997,1879,7012,1856,7023,1831,7029,1793,7032,1730,7025,1706,7028,1686,7038,1677,7046,1664,7065,1660,7075,1659,7098,1661,7110,1672,7131,1722,7189,1769,7253,1786,7272,1806,7289,1903,7356,1926,7366,1987,7381,2023,7394,2058,7412,2110,7448,2133,7459,2145,7463,2157,7466,2183,7467,2208,7464,2245,7457,2269,7455,2293,7460,2341,7475,2364,7477,2385,7471,2404,7458,2462,7388,2481,7371,2491,7365,2514,7356,2539,7354,2564,7358,2602,7368,2650,7390,2683,7412,2712,7438,2755,7488,2774,7505,2784,7511,2807,7522,2882,7544,2906,7554,2927,7568,2936,7576,2950,7596,2977,7666,2994,7701,3007,7722,3024,7740,3045,7753,3068,7761,3093,7765,3131,7763,3180,7750,3215,7736,3235,7722,3251,7703,3263,7681,3292,7622,3340,7545,3372,7461,3386,7440,3428,7393,3441,7372,3457,7324,3479,7222,3488,7200,3503,7179,3532,7155,3554,7142,3578,7134,3654,7120,3666,7116,3689,7105,3740,7066,3795,7031,3814,7015,3830,6996,3863,6942,3880,6924,3901,6911,3924,6904,3949,6903,4025,6914,4090,6917,4114,6914,4136,6904,4145,6897,4160,6878,4166,6868,4172,6844,4172,6806,4162,6741,4162,6716,4163,6704,4171,6682,4178,6673,4196,6660,4207,6655,4232,6649,4323,6638,4361,6639,4385,6646,4407,6658,4500,6727,4518,6746,4549,6787,4566,6804,4586,6816,4609,6822,4621,6822,4646,6818,4706,6797,4756,6783,4780,6775,4840,6748,4864,6740,4890,6735,4915,6734,4940,6736,4978,6745,5016,6755,5040,6765,5073,6784,5132,6832,5153,6841,5164,6842,5188,6840,5237,6826,5276,6821,5367,6824,5391,6820,5402,6816,5423,6803,5460,6768,5481,6738,5489,6716,5489,6705,5486,6681,5461,6580,5435,6505,5425,6467,5405,6377,5403,6339,5410,6302,5426,6267,5441,6247,5477,6210,5502,6180,5523,6146,5536,6111,5538,6099,5536,6076,5522,6028,5518,6003,5518,5990,5521,5965,5534,5916,5538,5892,5535,5868,5527,5844,5515,5821,5501,5800,5485,5780,5466,5762,5434,5739,5343,5684,5311,5661,5291,5643,5222,5565,5124,5439,5087,5401,5056,5377,4998,5344,4966,5322,4936,5296,4890,5248,4871,5231,4861,5224,4838,5213,4776,5195,4754,5185,4737,5170,4732,5161,4728,5151,4728,5140,4732,5117,4758,5059,4764,5035,4764,4997,4751,4918,4749,4892,4751,4867,4754,4854,4763,4831,4777,4810,4805,4783,4837,4760,4917,4713,4949,4689,4989,4654,5064,4580,5079,4559,5098,4524,5107,4499,5118,4461,5129,4409,5135,4370,5135,4331,5123,4255,5125,4217,5132,4192,5144,4169,5192,4092,5223,4034,5231,4011,5232,3999,5232,3987,5227,3964,5187,3886,5173,3866,5155,3853,5145,3850,5122,3848,5097,3852,5072,3860,5039,3879,5011,3904,4941,3978,4922,3992,4911,3997,4887,4002,4862,4001,4784,3989,4723,3985,4705,3979,4699,3973,4695,3965,4694,3956,4699,3936,4711,3915,4727,3895,4792,3829,4836,3779,4860,3747,4880,3713,4895,3676,4902,3638,4902,3613,4900,3601,4890,3580,4874,3564,4853,3553,4745,3522,4722,3522,4710,3525,4655,3553,4633,3559,4621,3560,4598,3556,4552,3537,4515,3527,4476,3524,4400,3529,4380,3524,4372,3519,4360,3502,4339,3446,4297,3368,4282,3351,4273,3345,4264,3342]]}};
/* ------------------------------------------------------------------ map style
   Overview and regions are porcelain tiles (relief.js, drawn into canvases that lie on the map). Only a district shows streets,
   printed very lightly on its tile. */
const FONT = { r: ['Figtree Regular'], m: ['Figtree Medium'], s: ['Figtree SemiBold'] };
function baseStyle(prov) {
  const z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
  const K = ['get', 'kind'], KD = ['get', 'kind_detail'], lit = a => ['literal', a], T = Tiles.ok;
  const src = {
    pol: { type: 'geojson', data: D.pol }, pf: { type: 'geojson', data: D.pf }, mask: { type: 'geojson', data: worldMask([]) }, sel: { type: 'geojson', data: EMPTY },
    beads: { type: 'geojson', data: EMPTY }, marks: { type: 'geojson', data: EMPTY }, act: { type: 'geojson', data: EMPTY },
  };
  const L = [{ id: 'bg', type: 'background', paint: { 'background-color': '#ffffff' } }];
  const style = { version: 8, sources: src, layers: L, glyphs: 'bxg://{fontstack}/{range}.pbf', transition: { duration: reduceMotion() ? 0 : 320, delay: 0 } };
  S.base = [];                     // [layer id, opacity property, strength at stage 2, 3, colour property, colour]
  const add = (layer, prop, k2, k3) => { layer.paint = Object.assign({ [prop]: 0 }, layer.paint); L.push(layer); const cp = prop === 'fill-opacity' ? 'fill-color' : 'line-color'; S.base.push([layer.id, prop, k2, k3 == null ? 1 : k3, cp, layer.paint[cp]]); };
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  if (T) {
    src.osm = { type: 'vector', tiles: ['bxt://{z}/{x}/{y}'], minzoom: Tiles.man.minzoom, maxzoom: Tiles.man.maxzoom, attribution: Tiles.man.attribution };
    const o = (id, sl, extra) => Object.assign({ id, source: 'osm', 'source-layer': sl }, extra);
    const WF = ['match', K, 'river', 1, 'canal', 0.7, 0.45];
    add(o('o-water', 'water', { type: 'fill', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.water } }), 'fill-opacity', 0.8);
    add(o('o-waterline', 'water', { type: 'line', filter: ['==', ['geometry-type'], 'LineString'], layout: round, paint: { 'line-color': C.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, ['*', WF, 0.8], 11, ['*', WF, 1.8], 14, ['*', WF, 4], 17, ['*', WF, 10]] } }), 'line-opacity', 0.8);
    // one pale tone for every street, only the width tells them apart: the tile stays porcelain
    const road = (id, filter, stops, minzoom) => add(o(id, 'roads', { type: 'line', minzoom, filter, layout: round, paint: { 'line-color': C.road, 'line-width': z(...stops) } }), 'line-opacity', 0);
    road('o-minor', ['in', K, lit(['minor_road', 'other'])], [12.6, 0.5, 14, 1.6, 17, 9], 12.6);
    road('o-mid', ['all', ['==', K, 'major_road'], ['in', KD, lit(['secondary', 'tertiary', 'secondary_link', 'tertiary_link'])]], [9.5, 0.4, 12, 1.4, 14, 3, 17, 11], 9.5);
    road('o-main', ['any', ['==', K, 'highway'], ['all', ['==', K, 'major_road'], ['in', KD, lit(['trunk', 'primary', 'trunk_link', 'primary_link'])]]], [6, 0.5, 9, 1, 12, 2.4, 14, 4.4, 17, 13], 5);
  } else {
    for (const k of ['roads', 'water', 'rivers']) src[k] = { type: 'geojson', data: D[k] };
    add({ id: 'water', type: 'fill', source: 'water', paint: { 'fill-color': C.water } }, 'fill-opacity', 0.8);
    add({ id: 'rivers', type: 'line', source: 'rivers', layout: round, paint: { 'line-color': C.water, 'line-width': z(6, 1, 12, 4) } }, 'line-opacity', 0.8);
    for (const [n, col, w] of [[3, C.road, [7, 0.5, 12, 1.4]], [2, C.road, [7, 0.8, 12, 2]], [1, C.road, [7, 1.2, 12, 3]]])
      add({ id: 'roads' + n, type: 'line', source: 'roads', filter: ['==', ['get', 'c'], n], layout: round, paint: { 'line-color': col, 'line-width': z(...w) } }, 'line-opacity', 0);
    src.pl = { type: 'geojson', data: { type: 'FeatureCollection', features: D.places.map(p => ({ type: 'Feature', properties: { name: p.n, kind: 'locality', kind_detail: p.n === 'Berlin' ? 'city' : p.t <= 2 ? 'town' : p.t === 3 ? 'village' : 'suburb', population_rank: p.n === 'Berlin' ? 12 : [0, 8, 6, 4, 3][p.t] }, geometry: { type: 'Point', coordinates: p.c } })) } };
  }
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
  /* names of streets lie under the paper, so they end with the tile; names of places lie above it, only inside an open district */
  const halo = { 'text-halo-color': '#ffffff', 'text-halo-width': 1.6, 'text-halo-blur': 0.4 }, off = { visibility: 'none' };
  if (T) L.push({ id: 'o-road-name', type: 'symbol', source: 'osm', 'source-layer': 'roads', minzoom: 12.6, filter: ['step', ['zoom'], ['all', ['has', 'name'], ['in', K, lit(['highway', 'major_road'])]], 14.5, ['has', 'name']],
    layout: Object.assign({ 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': FONT.r, 'text-size': 12, 'symbol-spacing': 480, 'text-max-angle': 28, 'text-padding': 16 }, off), paint: Object.assign({ 'text-color': '#756e6a' }, halo) });
  // white paper around the open area; the porcelain pictures are added above it at run time (addRelief)
  L.push({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#ffffff', 'fill-antialias': false, 'fill-opacity': 1 } });
  L.push({ id: 'sel', type: 'line', source: 'sel', layout: round, paint: { 'line-color': '#b9b2ad', 'line-width': 1.5, 'line-opacity': 0 } });
  for (const v of ['pol', 'pf']) L.push({ id: v + '-hit', type: 'fill', source: v, layout: { visibility: S.view === v ? 'visible' : 'none' }, paint: { 'fill-color': '#fff', 'fill-opacity': 0 } });
  L.push(
    { id: 'beads', type: 'symbol', source: 'beads', layout: { 'icon-image': 'bead', 'icon-size': ['get', 's'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-padding': 0, 'symbol-z-order': 'viewport-y' }, paint: { 'icon-opacity': 0 } },
    { id: 'marks', type: 'symbol', source: 'marks', layout: { 'icon-image': ['concat', 'peb|', ['get', 'c']], 'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-z-order': 'viewport-y' }, paint: { 'icon-opacity': ['case', ['boolean', ['feature-state', 'off'], false], 0, 1], 'icon-opacity-transition': { duration: reduceMotion() ? 0 : 200, delay: 0 } } },
    { id: 'act-dot', type: 'symbol', source: 'act', filter: ['!', ['get', 'pin']], layout: { 'icon-image': 'bead', 'icon-size': 1.7, 'icon-allow-overlap': true, 'icon-ignore-placement': true } },
    { id: 'act', type: 'symbol', source: 'act', filter: ['get', 'pin'], layout: { 'icon-image': ['concat', 'pebd|', ['get', 'c']], 'icon-allow-overlap': true, 'icon-ignore-placement': true } }
  );
  return style;
}
const EMPTY = { type: 'FeatureCollection', features: [] };
function worldMask(rings) { return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-40, 20], [60, 20], [60, 80], [-40, 80], [-40, 20]]].concat(rings) } }; }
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

/* ------------------------------------------------------------------ porcelain */
const TAU = Math.PI / 180;
const merc = c => [(c[0] + 180) / 360, (1 - Math.log(Math.tan(c[1] * TAU) + 1 / Math.cos(c[1] * TAU)) / Math.PI) / 2];
const unmerc = p => [p[0] * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * p[1]))) / TAU];
const worldPx = z => 512 * Math.pow(2, z);
const WHITE = { top: [254, 253, 253], low: [172, 160, 152], high: [255, 255, 255], dark: 0.95, rim: 0.3, light: 1 };
const REDTOP = { top: [204, 21, 23], low: [118, 8, 10], high: [255, 148, 138], dark: 0.95, rim: 0.25, light: 0.8 };
const REST = [[5, 9, 8, 0.16], [18, 30, 28, 0.15]], WALL = [[1.2, 2.2, 0.8, 0.34]], LIFT = [[8, 14, 10, 0.2], [26, 44, 34, 0.2]];
/* a ring in map units, evenly resampled and rounded: every point becomes the average of its neighbours along the line */
function calm(ring, sigma) {
  const pts = ring.length > 2 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring, n = pts.length, cum = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const per = cum[n]; if (!per) return ring; const sg = Math.min(sigma, per / 14), m = Math.max(24, Math.min(6000, Math.round(per / (sg / 1.8)))), step = per / m, out = [];
  for (let i = 0, k = 0; i < m; i++) { const d = i * step; while (cum[k + 1] < d) k++; const a = pts[k], b = pts[(k + 1) % n], t = (d - cum[k]) / (cum[k + 1] - cum[k] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  const r = Math.min(m >> 1, Math.ceil(2.6 * sg / step)), w = []; let sum = 0; for (let j = -r; j <= r; j++) { const g = Math.exp(-0.5 * Math.pow(j * step / sg, 2)); w.push(g); sum += g; }
  return out.map((_, i) => { let x = 0, y = 0; for (let j = -r; j <= r; j++) { const q = out[(i + j + m * 2) % m], g = w[j + r]; x += q[0] * g; y += q[1] * g; } return [x / sum, y / sum]; });
}
const polysOf = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
const shapeOf = (f, sigma, holes) => polysOf(f).map(p => (holes === false ? [p[0]] : p).map(r => calm(r.map(merc), sigma)).filter(r => r.length > 5));
function boxOf(shapes) { let a = [9, 9, -9, -9]; for (const s of shapes) for (const p of s[0]) { if (p[0] < a[0]) a[0] = p[0]; if (p[1] < a[1]) a[1] = p[1]; if (p[0] > a[2]) a[2] = p[0]; if (p[1] > a[3]) a[3] = p[1]; } return a; }
/* a drawing board over a part of the map: rect in map units at a zoom, k canvas pixels per screen pixel */
function board(box, zoom, pad, k) {
  const W = worldPx(zoom), x0 = box[0] - pad / W, y0 = box[1] - pad / W, w = Math.ceil(((box[2] - box[0]) * W + 2 * pad) * k), hh = Math.ceil(((box[3] - box[1]) * W + 2 * pad) * k);
  return { w, h: hh, k, zoom, rect: [x0, y0, x0 + w / k / W, y0 + hh / k / W], to: shapes => shapes.map(s => s.map(r => r.map(p => [(p[0] - x0) * W * k, (p[1] - y0) * W * k]))) };
}
const corners = (r, dx, dy) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(p => unmerc([p[0] + (dx || 0), p[1] + (dy || 0)]));
const dprK = (w, h) => Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / Math.max(1, w * h))));
const over = (a, b) => { const x = a.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-over'; return a; };

const Relief = { pics: {}, start: null, scene: null, shapes: {} };
const PICS = ['r-sceneA', 'r-sceneB', 'r-hover', 'r-ground', 'r-lift-brandenburg', 'r-lift-vorpommern', 'r-brandenburg', 'r-vorpommern', 'r-lift-berlin', 'r-shade-berlin', 'r-berlin'];
function addRelief() {
  const bb = D.bistum.properties.bbox, box = [[bb[0], bb[3]], [bb[2], bb[3]], [bb[2], bb[1]], [bb[0], bb[1]]];
  for (const id of PICS) {
    const c = document.createElement('canvas'); c.width = c.height = 2; Relief.pics[id] = { canvas: c, rect: null };
    map.addSource(id, { type: 'canvas', canvas: c, coordinates: box, animate: false });
    map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } }, 'sel');
  }
  Relief.start = Relief.scene = null; Relief.flip = false;
}
function setPic(id, canvas, rect) {
  const p = Relief.pics[id], s = map.getSource(id); if (!p || !s) return; p.rect = rect;
  p.canvas.width = canvas.width; p.canvas.height = canvas.height; p.canvas.getContext('2d').drawImage(canvas, 0, 0);
  s.setCoordinates(corners(rect)); s.play(); map.once('render', () => { try { s.pause(); } catch (e) {} });
}
function fade(id, v, ms, delay) { if (!map.getLayer(id)) return; const q = reduceMotion(); map.setPaintProperty(id, 'raster-opacity-transition', { duration: q ? 0 : ms == null ? 320 : ms, delay: q ? 0 : delay || 0 }); map.setPaintProperty(id, 'raster-opacity', v); }
const regCol = v => D[v === 'pol' ? 'regPol' : 'regPf'];

/* start: outlines made for this size (coast.js): no bay under 8 px, no spit or island under 9 px, islands stay islands. Berlin is a raised piece, a little larger than life */
function startShapes(v) {
  const c = Relief.shapes[v]; if (c) return c; const o = {}, [x0, y0, u] = COAST.frame;
  for (const r of REGIONS) o[r] = COAST[v][r].map(a => { const ring = []; for (let i = 0; i < a.length; i += 2) ring.push([x0 + a[i] * u, y0 + a[i + 1] * u]); return [ring]; });
  o.all = boxOf(o.brandenburg.concat(o.vorpommern)); const b = boxOf(o.berlin); o.bc = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; o.bw = b[2] - b[0]; o.bh = b[3] - b[1];
  return Relief.shapes[v] = o;
}
const MINI = 330;
const lens = { f: 1, dy: 0 };   // how much Berlin is enlarged now, and how far it floats up (map units)
function buildStart(zoom) {
  const v = S.view, sh = startShapes(v), W = worldPx(zoom), H = (sh.all[3] - sh.all[1]) * W, u = Math.max(0.55, Math.min(1.15, H / 780));
  if (Relief.start && Relief.start.v === v && Math.abs(Math.log2(Relief.start.W / W)) < 0.22) return;
  const want = H < MINI ? 52 : compact() ? 86 : 112; lens.f = Math.max(1.12, Math.min(1.75, want / (sh.bw * W))); lens.dy = -4 * u / W;
  const scale = l => l.map(q => [q[0] * u, q[1] * u, q[2] * u, q[3]]), opt = b => ({ w: b.w, h: b.h, k: b.k, melt: 1.1 * u, bevel: 4 * u, seam: 4 * Math.max(0.7, u) }), other = { brandenburg: 'vorpommern', vorpommern: 'brandenburg' };
  const pad = 96 * u, gb = board(sh.all, zoom, pad, Math.min(1, dprK(1, 1))), land = gb.to(sh.brandenburg.concat(sh.vorpommern)), G = BX_RELIEF.tiles(land, Object.assign(opt(gb), { seam: 0 }));
  setPic('r-ground', over(G.shadow(scale(REST)), sea(gb, G)), gb.rect);
  for (const r of ['brandenburg', 'vorpommern']) {
    const box = boxOf(sh[r]), b = board(box, zoom, 14 * u, dprK((box[2] - box[0]) * W, (box[3] - box[1]) * W)), T = BX_RELIEF.tiles(b.to(sh[r]), Object.assign(opt(b), { cut: b.to(sh[other[r]]) }));
    setPic('r-' + r, over(T.body(WHITE), T.shadow(scale(WALL))), b.rect);
    const lb = board(box, zoom, 110 * u, 0.5); setPic('r-lift-' + r, BX_RELIEF.tiles(lb.to(sh[r]), opt(lb)).shadow(scale(LIFT)), lb.rect);
  }
  const big = sh.berlin.map(s => s.map(r => r.map(p => [sh.bc[0] + (p[0] - sh.bc[0]) * lens.f, sh.bc[1] + (p[1] - sh.bc[1]) * lens.f + lens.dy]))); sh.big = big;
  const bb = boxOf(big), b = board(bb, zoom, 8 * u, Math.min(window.devicePixelRatio || 1, 3)), o = Object.assign(opt(b), { seam: 0, melt: 1.4 * u, bevel: 4.4 * u }), B = BX_RELIEF.tiles(b.to(big), o);
  setPic('r-berlin', over(B.body(Object.assign({ edge: false }, REDTOP)), B.shadow([[1.2 * u, 2 * u, 0.7 * u, 0.5]])), b.rect);
  const sb = board(bb, zoom, 90 * u, 0.6), so = Object.assign(opt(sb), { seam: 0 }), SB = BX_RELIEF.tiles(sb.to(big), so);
  setPic('r-shade-berlin', SB.shadow(scale([[4, 7, 6, 0.26], [11, 18, 15, 0.22]])), sb.rect); setPic('r-lift-berlin', SB.shadow(scale([[7, 12, 9, 0.24], [18, 30, 22, 0.24]])), sb.rect);
  Relief.start = { v, W, u, H };
}
/* the Baltic: one even, cool rim along the coast */
function sea(b, G) {
  const c = document.createElement('canvas'); c.width = b.w; c.height = b.h; const x = c.getContext('2d', { willReadFrequently: true }), k = b.k * Math.max(0.7, Math.min(1.6, worldPx(b.zoom) / 59400)); x.fillStyle = '#000';
  for (const f of D.sea.features || [D.sea]) for (const p of b.to(polysOf(f).map(q => q.map(r => r.map(merc))))) { x.beginPath(); for (const r of p) { r.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); } x.fill('evenodd'); }
  const im = x.getImageData(0, 0, b.w, b.h), d = im.data, n = b.w * b.h, s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = d[i * 4 + 3] / 255;
  const near = BX_RELIEF.blur(G.m, b.w, b.h, 8 * k), wet = BX_RELIEF.blur(s, b.w, b.h, 6 * k);   // the sea of the data ends short of the land, so it is widened until it touches
  for (let i = 0, j = 0; i < n; i++, j += 4) { const t = Math.min(1, near[i] * 2.2), q = Math.max(0, Math.min(1, (wet[i] - 0.12) * 4)); d[j] = 214; d[j + 1] = 228; d[j + 2] = 238; d[j + 3] = 200 * q * t * (2 - t) * (1 - G.m[i]); }
  x.putImageData(im, 0, 0); return c;
}

/* regions and districts: a white sheet with the tiles cut out, laid over the light street map */
const sigmaAt = z => 3.6 / worldPx(z);
function districtShapes(v, r) {   // the districts of a region, calmed once at the size they have when the region is open
  const id = v + '|' + r; if (Relief.shapes[id]) return Relief.shapes[id];
  const cam = camFor(regIdx[v][r].properties.bbox), sg = sigmaAt(cam ? cam.zoom : 8), o = {}; for (const f of D[v].features) if (f.properties.region === r) { const a = p => { const q = boxOf([p]), W = worldPx(cam ? cam.zoom : 8); return (q[2] - q[0]) * (q[3] - q[1]) * W * W; }, l = shapeOf(f, sg), big = l.filter(p => a(p) > 160); o[f.properties.key] = big.length ? big : l; }   // specks of land are left out
  return Relief.shapes[id] = o;
}
function buildScene(zoom, view, fine) {   // view: the visible part of the map in map units
  const v = S.view, st = stage(); if (st < 2) return; const id = [v, S.region, S.district].join('|'), old = Relief.scene, W = worldPx(zoom);
  const ds = districtShapes(v, S.region), own = S.district ? ds[S.district] : Object.values(ds).flat(), nb = !S.district && S.region === 'brandenburg' ? shapeOf(regIdx[v].berlin, sigmaAt(zoom)) : [];   // Berlin stays visible inside Brandenburg
  const mw = view[2] - view[0], mh = view[3] - view[1], all = boxOf(own.concat(nb)), P = 90 / W, clip = [Math.max(all[0] - P, view[0] - mw * 0.35), Math.max(all[1] - P, view[1] - mh * 0.35), Math.min(all[2] + P, view[2] + mw * 0.35), Math.min(all[3] + P, view[3] + mh * 0.35)];
  if (clip[2] <= clip[0] || clip[3] <= clip[1]) return;
  const k = fine ? dprK((clip[2] - clip[0]) * W, (clip[3] - clip[1]) * W) : Math.min(1, dprK((clip[2] - clip[0]) * W, (clip[3] - clip[1]) * W));
  if (old && old.id === id && old.k >= k && Math.abs(Math.log2(old.W / W)) < 0.3 && [0, 1].every(i => old.clip[i] <= Math.max(all[i] - P, view[i]) + 1e-9 && old.clip[i + 2] >= Math.min(all[i + 2] + P, view[i + 2]) - 1e-9)) return;
  const b = board(clip, zoom, 0, k), o = { w: b.w, h: b.h, k: b.k, ...outline(v, zoom, b), melt: S.district ? 1.6 : 2.4, bevel: 3.8, pillow: 1, seam: S.district ? 0 : 3, open: S.region === 'berlin' && !S.district ? 3.6 : 0 }, near = nb.length ? BX_RELIEF.tiles(b.to(nb), { w: b.w, h: b.h, k: b.k, ...outline(v, zoom, b), melt: 1.6 }).m : null;
  const G = BX_RELIEF.tiles(b.to(own), o), pic = G.window(WALL.concat(REST), WHITE, near);
  if (S.region === 'vorpommern') { const x = pic.getContext('2d'); x.globalCompositeOperation = 'multiply'; x.drawImage(sea(b, G), 0, 0); x.globalCompositeOperation = 'source-over'; }
  const same = old && old.id === id, next = same ? old.pic : Relief.flip ? 'r-sceneA' : 'r-sceneB', prev = next === 'r-sceneA' ? 'r-sceneB' : 'r-sceneA';
  if (!same) Relief.flip = next === 'r-sceneB';
  setPic(next, pic, b.rect); Relief.scene = { id, W, k, clip: b.rect, pic: next };
  if (!same) { const from1 = !old || old.gone; if (next === 'r-sceneB') { fade(next, 1, 340, from1 ? 160 : 60); fade(prev, 0, 0, 420); } else { fade(next, 1, from1 ? 340 : 0, from1 ? 160 : 0); fade(prev, 0, 340, 60); } }
}
function viewRect(cam) {   // the part of the map a camera shows
  const z = cam ? cam.zoom : map.getZoom(), c = merc(cam ? maplibregl.LngLat.convert(cam.center).toArray() : map.getCenter().toArray()), W = worldPx(z), w = root.clientWidth / 2 / W, hh = root.clientHeight / 2 / W; return [c[0] - w, c[1] - hh, c[0] + w, c[1] + hh];
}
/* one coast for all: the areas inside Vorpommern and Brandenburg end at the outline of the overview; only a small area seen from close by keeps its exact border */
function outline(v, zoom, b, key) {
  const f = worldPx(zoom) / 59400, d = key || S.district; if (S.region === 'berlin' || f > 5) return {};
  const ds = districtShapes(v, S.region), others = d ? Object.keys(ds).filter(k => k !== d).flatMap(k => ds[k]) : [], berlin = S.region === 'brandenburg' ? shapeOf(regIdx[v].berlin, sigmaAt(zoom)) : [];
  return { within: b.to(startShapes(v)[S.region]), reach: 9 * f, without: b.to(others.concat(berlin)) };
}
function sceneFor(cam, fine) { const z = cam ? cam.zoom : map.getZoom(); if (stage() === 1) buildStart(z); else buildScene(z, viewRect(cam), fine); }
let fineT = 0;
function refine() { clearTimeout(fineT); fineT = setTimeout(() => { if (map && !flying && !map.isMoving()) sceneFor(null, true); }, 60); }

/* a tile lifts under the pointer or finger: its shadow grows, in the overview it also moves a little towards the light */
let up = null, upRaf = 0; const upK = {};
function lift(a) {
  if (entry && a) return;
  const id = a ? a.kind + '|' + a.key : ''; if ((up ? up.kind + '|' + up.key : '') === id) return; up = a;
  if (stage() === 1) {
    const go = () => { let more = false; for (const r of REGIONS) { const to = up && up.kind === 'region' && up.key === r ? 1 : 0, now = upK[r] || 0; if (now === to) continue; const n = reduceMotion() ? to : Math.abs(to - now) < 0.02 ? to : now + (to - now) * 0.28; upK[r] = n; more = more || n !== to;
      const p = Relief.pics['r-' + r], W = Relief.start && Relief.start.W; if (p && p.rect && W) map.getSource('r-' + r).setCoordinates(corners(p.rect, -2 * n / W, -4.5 * n / W)); map.setPaintProperty('r-lift-' + r, 'raster-opacity', n); const l = labelEls.get('r-' + r); if (l) l.lift = n; }
      moveLabels(); if (more) upRaf = requestAnimationFrame(go); };
    for (const r of REGIONS) map.setPaintProperty('r-lift-' + r, 'raster-opacity-transition', { duration: 0, delay: 0 });
    cancelAnimationFrame(upRaf); upRaf = requestAnimationFrame(go); return;
  }
  if (!a || a.kind !== 'district' || a.key === S.district) { fade('r-hover', 0, 160); return; }
  const z = map.getZoom(), sh = districtShapes(S.view, S.region)[a.key]; if (!sh) return; const box = boxOf(sh), W = worldPx(z); if ((box[2] - box[0]) * W > 1600) return;
  const b = board(box, z, 56, 0.75), T = BX_RELIEF.tiles(b.to(sh), { w: b.w, h: b.h, k: b.k, ...outline(S.view, z, b, a.key), melt: 1.6 });
  setPic('r-hover', T.shadow([[1, 2, 1, 0.3], [7, 12, 9, 0.24], [14, 24, 18, 0.14]], true), b.rect); fade('r-hover', 1, 160);
}
/* small porcelain pieces for the list and the home button */
const thumbs = new Map();
function thumb(id, shapes, size, red) {
  let c = thumbs.get(id); if (!c) {
    const box = boxOf(shapes), k = 2, w = box[2] - box[0], hh = box[3] - box[1], z = Math.log2((size - 8) / Math.max(w, hh) / 512), W = worldPx(z), pad = [(size - w * W) / 2, (size - hh * W) / 2];
    const to = shapes.map(s => s.map(r => r.map(p => [((p[0] - box[0]) * W + pad[0] - 1) * k, ((p[1] - box[1]) * W + pad[1] - 1.5) * k]))), T = BX_RELIEF.tiles(to, { w: size * k, h: size * k, k, melt: 0.5, bevel: 1.5, pillow: 1 });
    c = over(over(T.body(red ? REDTOP : WHITE), T.shadow([[0.5, 0.9, 0.5, 0.45]])), T.shadow([[1.6, 2.6, 2, 0.3]])); thumbs.set(id, c);
  }
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.className = 'thumb'; o.style.width = o.style.height = size + 'px'; o.getContext('2d').drawImage(c, 0, 0); return o;
}

/* ------------------------------------------------------------------ camera */
const sheetLay = () => root.dataset.lay === 'sheet';
function padding(tight, cardH) {   // what the title, the search bar, the column and the sheet leave free; cardH: with the card of a place open
  const w = root.clientWidth, hgt = root.clientHeight, R0 = root.getBoundingClientRect(), bar = $('#bar').getBoundingClientRect();
  if (sheetLay()) { const top = cardH ? $('#head').getBoundingClientRect() : bar; return { top: top.bottom - R0.top + (tight ? 24 : 12), bottom: Math.min((cardH || sheetPx()) + (tight ? 12 : 24), hgt * 0.72), left: tight ? 20 : stage() === 2 ? 3 : 12, right: tight ? 20 : stage() === 2 ? 6 : 16 }; }
  const small = compact(), left = bar.right - R0.left + (small ? 12 : tight ? 36 : Math.min(64, w * 0.04)), v = small ? 14 : tight ? 28 : Math.max(28, Math.min(52, hgt * 0.055));
  return { left, right: small ? 62 : tight ? 84 : Math.max(76, Math.min(110, w * 0.06)), top: v, bottom: small ? v + 6 : v + 10 };
}
function camFor(bbox, extra) {
  const { tight, card: cardH, ...rest } = extra || {};
  return map.cameraForBounds([[bbox[0], bbox[1]], [bbox[2], bbox[3]]], Object.assign({ padding: padding(tight, cardH) }, rest));
}
const EASE = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let trip = 0, settled = 0;   // settled: the zoom at which the map last came to rest
function travel(cam, ms, after) {
  const id = ++trip, px0 = sheetLay() && !cardLoc ? sheetPx() : 0; map.stop(); flying = true; root.classList.add('flying'); hideLabels(); lift(null); sceneFor(cam, false);
  map.once('moveend', () => { if (id !== trip) return; flying = false; root.classList.remove('flying'); landed(); if (after) after(); else if (px0 && sheetLay() && Math.abs(sheetPx() - px0) > 4) refitSoft(); });   // the sheet moved during the flight
  if (reduceMotion() || !ms) map.jumpTo(cam); else map.flyTo(Object.assign({}, cam, { duration: ms, curve: 1.25, easing: EASE, essential: true }));
}
function fly(bbox, opt) {
  const cam = camFor(bbox, opt && opt.maxZoom ? { maxZoom: opt.maxZoom, tight: true } : null); if (!cam) return;
  closeCard(true); travel(cam, opt && opt.instant ? 0 : 520 + Math.min(360, Math.abs(cam.zoom - map.getZoom()) * 130));
}
function landed() { settled = map.getZoom(); if (stage() === 1) sceneFor(); refine(); updateMarks(true); placeLabels(); }
function refit(instant) {
  const all = D.bistum.properties.bbox, c = camFor(all); if (!c) return;   // container too small to fit anything
  fitZoom.all = c.zoom; map.setMinZoom(Math.max(0, c.zoom - 0.35));
  // room to pan, and always at least what the whole Bistum needs in this container
  const pad = 1.4, deg = 360 / (512 * Math.pow(2, c.zoom - 0.35)), mx = (all[0] + all[2]) / 2, my = (all[1] + all[3]) / 2;
  const hx = Math.max((all[2] - all[0]) / 2 + pad * 2.2, root.clientWidth * deg * 1.05), hy = Math.max((all[3] - all[1]) / 2 + pad, root.clientHeight * deg * 0.6 * 1.1);
  map.setMaxBounds([[mx - hx, my - hy], [mx + hx, my + hy]]);
  if (S.region) fitZoom.region = (camFor(regIdx[S.view][S.region].properties.bbox) || c).zoom;
  if (S.district) fitZoom.district = (camFor(distIdx[S.view][S.district].properties.bbox, { maxZoom: 15, tight: true }) || c).zoom;
  if (instant !== undefined) goCamera(instant);
}
function goCamera(instant) {
  if (S.district) fly(distIdx[S.view][S.district].properties.bbox, { maxZoom: 15, instant });
  else if (S.region) fly(regIdx[S.view][S.region].properties.bbox, { instant });
  else fly(D.bistum.properties.bbox, { instant });
}

/* ------------------------------------------------------------------ stage logic */
const stage = () => S.district ? 3 : S.region ? 2 : 1;
function setScope(region, district, opt) {
  opt = opt || {};
  if (district) region = distIdx[S.view][district].properties.region;
  S.region = region || null; S.district = district || null;
  if (!opt.keepCard) closeCard(true);
  if (opt.camera !== false) hideLabels();
  applyStage(); refit();
  if (opt.camera !== false) goCamera(); else { sceneFor(null, false); landed(); }
}
function setView(v) {
  if (v === S.view) return;
  const c = map.getCenter(), wasDistrict = !!S.district;
  S.view = v; Relief.start = null;
  root.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  for (const x of ['pol', 'pf']) if (map.getLayer(x + '-hit')) map.setLayoutProperty(x + '-hit', 'visibility', x === v ? 'visible' : 'none');
  indexSites();
  let d = null;
  if (wasDistrict) { const anchor = S.sticky || { lng: c.lng, lat: c.lat }; d = districtAt(v, anchor.lng, anchor.lat).properties.key; }
  setScope(S.region, d, { keepCard: !!S.sticky });
}
function tint(hex, k) { const n = parseInt(hex.slice(1), 16), f = c => Math.round(255 - (255 - c) * k); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
function applyStage() {
  if (entry) entry.end();
  const st = stage(), v = S.view, provOn = st === 3 && S.providerOk && S.providerLayers.length > 0;
  root.dataset.stage = st;
  const op = (id, prop, val) => map.getLayer(id) && map.setPaintProperty(id, prop, val);
  // a fractional strength lightens the colour instead of making the layer translucent (translucent tiles would show their seams)
  for (const [id, prop, k2, k3, cp, col] of S.base) { const k = provOn || st === 1 ? 0 : st === 2 ? (S.region === 'berlin' ? k2 : id === 'o-water' || id === 'water' ? k2 * 0.45 : 0) : k3;   // small lakes would look like dust on a large region
    op(id, prop, k > 0 ? 1 : 0); if (k > 0) op(id, cp, k < 1 ? tint(col, k) : col); }
  for (const id of S.providerLayers) map.getLayer(id) && map.setLayoutProperty(id, 'visibility', provOn ? 'visible' : 'none');
  if (map.getLayer('o-road-name')) map.setLayoutProperty('o-road-name', 'visibility', st === 3 && !provOn ? 'visible' : 'none');
  if (st > 1) {
    const f = st === 3 ? distIdx[v][S.district] : regIdx[v][S.region]; map.getSource('mask').setData(worldMask(polysOf(f).map(p => p[0])));
  }
  for (const id of PICS.slice(3)) if (!id.startsWith('r-lift')) fade(id, st === 1 ? 1 : 0, 340, st === 1 ? 120 : 100); else if (st > 1) fade(id, 0, 120);
  if (st === 1 && Relief.scene) { fade(Relief.scene.pic, 0, 0, 480); Relief.scene = null; }
  fade('r-hover', 0, 0); op('beads', 'icon-opacity', beadsOn() ? 1 : 0);
  renderCats(); renderPanel(); clearHover();
  say(scopeName() + ', ' + plural(S.locs.filter(l => shown(l) && inScope(l)).length, 'Standort', 'Standorte'));
}
function stepUp() { if (S.district) setScope(S.region, null); else if (S.region) setScope(null, null); }

/* manual zooming moves between stages too */
let nudge = false; const glide = fn => { nudge = true; map.once('moveend', () => { nudge = false; }); fn(); };   // small moves the app makes itself
let lastPoint = null;                    // where the person zooms; null after buttons and keys
function freeBox() { const p = padding(), W = root.clientWidth, H = root.clientHeight; return { l: p.left, t: p.top, r: Math.max(p.left + 40, W - p.right), b: Math.max(p.top + 40, H - p.bottom) }; }
/* the region or district that fills most of the visible map; the place under the pointer counts extra */
function areaInView(level) {
  const v = S.view, b = freeBox(), n = 9, votes = new Map(), add = (x, y, w) => { const q = map.unproject([x, y]), f = D[v].features.find(f => inFeature(q.lng, q.lat, f)); if (f) { const k = level === 'region' ? f.properties.region : f.properties.key; votes.set(k, (votes.get(k) || 0) + w); } };
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) add(b.l + (b.r - b.l) * (i + .5) / n, b.t + (b.b - b.t) * (k + .5) / n, 1);
  const m = lastPoint || [(b.l + b.r) / 2, (b.t + b.b) / 2]; add(m[0], m[1], n * n * (lastPoint ? 1 : .35));
  if (level === 'region') { const q = [13.405, 52.52], p = map.project(q); if (p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b && map.getZoom() > fitZoom.all + 1.6) votes.set('berlin', (votes.get('berlin') || 0) + n * n * .3); }   // Berlin is small but usually what is meant
  let best = null, bv = 0; votes.forEach((w, k) => { if (w > bv) { bv = w; best = k; } }); return best;
}
function onUserMoveEnd() {
  if (flying || picking) return;
  const zm = map.getZoom(), st = stage(); if (Math.abs(zm - settled) < 0.04) return;   // moving the map alone never changes the area, only zooming does
  if (st === 1 && zm > fitZoom.all + 1.25) { const r = areaInView('region'); if (r) setScope(r, null, { camera: false }); }
  else if (st === 2) {
    if (zm < Math.max(fitZoom.region - 0.8, Math.min(fitZoom.all + 0.12, fitZoom.region - 0.2))) setScope(null, null, { camera: false });
    else if (zm > fitZoom.region + 1.6) { const k = areaInView('district'); if (k) setScope(null, k, { camera: false }); }
    else { const r = areaInView('region'); if (r && r !== S.region) setScope(r, null, { camera: false }); }
  } else if (st === 3) {
    if (zm < fitZoom.district - 1.3) setScope(S.region, null, { camera: false, keepCard: true });
    else { const k = areaInView('district'); if (k && k !== S.district) setScope(null, k, { camera: false, keepCard: true }); }
  }
}

/* ------------------------------------------------------------------ locations (drawn by the map renderer, not as DOM nodes) */
const locById = new Map();
const reduceMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const PIN = 28, PIN_ON = 40;
/* one material from the overview to the card: a red pearl. Small it is a dot, in a district it carries the sign of its service, chosen it grows, gets a ring and lifts */
function pearl(x, cx, cy, r) { const g = x.createRadialGradient(cx - r * 0.42, cy - r * 0.5, r * 0.06, cx, cy, r * 1.06); g.addColorStop(0, r < 6 ? '#ee5a52' : '#dd3431'); g.addColorStop(r < 6 ? 0.45 : 0.6, RED); g.addColorStop(1, '#b10f12'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
const imageOf = (c, pr) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return [{ width: d.width, height: d.height, data: d.data }, { pixelRatio: pr }]; };
function beadImage() {
  const pr = 3, s = 20, c = document.createElement('canvas'); c.width = c.height = s * pr; const x = c.getContext('2d'); x.scale(pr, pr);
  x.shadowColor = 'rgba(74,40,34,.4)'; x.shadowBlur = 1.6 * pr; x.shadowOffsetX = 0.6 * pr; x.shadowOffsetY = 1.1 * pr; x.fillStyle = RED; x.beginPath(); x.arc(10, 10, 4, 0, 7); x.fill(); x.shadowColor = 'transparent';
  pearl(x, 10, 10, 4.2); return imageOf(c, pr);
}
function pinImage(chosen, cat) {
  const pr = 3, s = chosen ? 72 : 40, m = s / 2, R = (chosen ? PIN_ON : PIN) / 2, c = document.createElement('canvas'); c.width = c.height = s * pr; const x = c.getContext('2d'); x.scale(pr, pr);
  const disc = (dx, dy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(m + dx, m + dy, r, 0, 7); x.fill(); }, q = /^([ns])(\d+)$/.exec(cat), stack = q && q[1] === 's';
  if (chosen) { x.save(); x.shadowColor = 'rgba(74,40,34,.38)'; x.shadowBlur = 9 * pr; x.shadowOffsetX = 2.5 * pr; x.shadowOffsetY = 5 * pr; disc(0, 0, R + 5, '#fff'); x.restore(); disc(0, 0, R + 5, RED); disc(0, 0, R + 3, '#fff'); }
  else { if (stack) { disc(3, 3, R + 1.5, '#fff'); disc(3, 3, R, '#a51113'); } disc(0, 0, R + 1.5, '#fff'); }
  pearl(x, m, m, R);
  if (q) { x.fillStyle = '#fff'; x.font = '600 ' + (+q[2] < 100 ? 14 : 12) + 'px Figtree, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[2], m, m + 0.7); }
  else if (CAT_ICON[cat]) { const box = chosen ? 23 : 17; x.translate(m - box / 2, m - box / 2); x.scale(box / 24, box / 24); x.strokeStyle = '#fff'; x.lineWidth = chosen ? 1.9 : 2.2; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(CAT_ICON[cat])); }
  else disc(0, 0, chosen ? 5 : 4, '#fff');
  return imageOf(c, pr);
}
function addPinImage(id) { if (map.hasImage(id)) return; if (id === 'bead') return map.addImage(id, ...beadImage()); const m = /^(peb|pebd)\|(.*)$/.exec(id); if (m) map.addImage(id, ...pinImage(m[1] === 'pebd', m[2])); }
const isPin = l => stage() === 3 && l._d[S.view] === S.district;
const leadCat = l => l.cats.find(c => S.cats.has(c)) || l.cats[0];   // the service that was asked for, else the first
const pinCat = l => look('pins') === 'icons' && iconOf(leadCat(l)) ? iconOf(leadCat(l)) : 'x';
const siteIcon = s => s.locs.length > 1 ? 'n' + s.locs.length : pinCat(s.lead);
const siteOf = l => l && l._site && l._site.locs.includes(l) && shown(l) ? l._site : null;
function indexSites() {   // places: one or several services at the same address
  locById.clear(); S.locs.forEach((l, i) => { l._i = i; l._m = hasPos(l) ? merc([l.lng, l.lat]) : null; locById.set(l.id, l); }); const sites = new Map();
  for (const l of visibleLocs()) { const k = l.lat.toFixed(5) + ',' + l.lng.toFixed(5); let s = sites.get(k); if (!s) sites.set(k, s = { key: k, lead: l, locs: [] }); s.locs.push(l); }
  for (const s of sites.values()) { s.locs.sort((a, b) => a.name.localeCompare(b.name, 'de')); s.lead = s.locs[0]; for (const l of s.locs) l._site = s; }
  S.sites = sites;
}
/* places closer than r pixels share one mark */
function group(sites, r) {
  const W = worldPx(map.getZoom()), pts = sites.map(s => ({ s, x: s.p[0] * W, y: s.p[1] * W })), left = new Set(pts), out = [];
  const near = a => [...left].filter(b => Math.hypot(a.x - b.x, a.y - b.y) < r);
  for (const a of pts.map(p => [near(p).length, p]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { if (!left.has(a)) continue; const g = near(a); g.forEach(b => left.delete(b)); out.push({ sites: g.map(b => b.s), p: [g.reduce((t, b) => t + b.x, 0) / g.length / W, g.reduce((t, b) => t + b.y, 0) / g.length / W] }); }
  return out;
}
/* around the enlarged Berlin the neighbours make a little room */
function lensed(p) {
  const o = startShapes(S.view), dx = p[0] - o.bc[0], dy = p[1] - o.bc[1], q = Math.hypot(dx / (o.bw / 2), dy / (o.bh / 2)), f = lens.f, far = 2.6; if (q >= far || q < 1e-6) return p;
  const n = q < 1 ? f : f + (q - 1) * (far - f) / (far - 1), r = [o.bc[0] + dx * n / q, o.bc[1] + dy * n / q];
  return r;
}
/* how far a point lies inside some shapes, in map units (negative: outside), and the nearest point of their edge */
function edgeOf(p, shapes) {
  let bd = 1e9, bx = 0, by = 0, inn = false;
  for (const s of shapes) { if (inPoly(p[0], p[1], s)) inn = true; for (const r of s) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; bx = x; by = y; } } }
  return { d: inn ? bd : -bd, x: bx, y: by };
}
/* a pearl lies on the land, never on its edge: move it in until it has this much room, or as much as a small island gives */
function inward(p, shapes, px) {
  const W = worldPx(map.getZoom()), need = px / W; let best = p, bd = -1e9;
  for (let i = 0; i < 14; i++) { const e = edgeOf(p, shapes); if (e.d > bd) { bd = e.d; best = p; } if (e.d >= need) return p; const s = e.d >= 0 ? 1 : -1, l = Math.hypot(p[0] - e.x, p[1] - e.y) || 1e-12, go = (need - e.d) * 0.7; p = [p[0] + s * (p[0] - e.x) / l * go, p[1] + s * (p[1] - e.y) / l * go]; }
  return best;
}
/* the overview: pearls on land; those right beside the Berlin piece gather a little away from it */
function startBeads(list) {
  const v = S.view, sh = startShapes(v), W = worldPx(map.getZoom()), k = Math.min(1, (Relief.start ? Relief.start.u : 1) + 0.12), clear = 20 * k, big = sh.big || sh.berlin;
  const at = p => { const e = edgeOf(p, big); return { out: -e.d * W, e }; };
  for (const q of list) q.p = inward(lensed(q.lead._m), sh[q.lead._r[v]], 9.5 * k);
  const near = list.filter(q => at(q.p).out < clear), far = list.filter(q => !near.includes(q)), out = group(far, 11 * k);
  for (const g of group(near, 30 * k)) {
    for (let i = 0; i < 12; i++) { const { out: d, e } = at(g.p); if (d >= clear) break; const c = d > 0 ? [g.p[0] - e.x, g.p[1] - e.y] : [g.p[0] - sh.bc[0], g.p[1] - sh.bc[1]], l = Math.hypot(c[0], c[1]) || 1e-12, go = (clear - Math.min(d, clear - 2)) / W; g.p = [g.p[0] + c[0] / l * go, g.p[1] + c[1] / l * go]; }
    const twin = out.find(o => Math.hypot(o.p[0] - g.p[0], o.p[1] - g.p[1]) * W < 14 * k); if (twin) twin.sites.push(...g.sites); else out.push(g);
  }
  return out;
}
const point = (p, props, id) => ({ type: 'Feature', id, properties: props, geometry: { type: 'Point', coordinates: unmerc(p) } });
const few = () => S.cats.size > 0 && visibleLocs().filter(inScope).length <= 70;
const mini = () => { if (stage() !== 1) return false; const a = startShapes(S.view).all; return (a[3] - a[1]) * worldPx(map.getZoom()) < MINI; };   // the overview above an open sheet: only pieces and numbers
const beadsOn = () => stage() === 1 ? !mini() || few() : stage() === 2 && few();
let markZoom = 0, beadList = [], markList = []; S.groups = new Map();
/* neighbours step aside, so the chosen pearl never covers one: to its rim, in their own direction if there is room */
function stepAside(gs, at) {
  const W = worldPx(map.getZoom()), D = PIN_ON / 2 + PIN / 2 + 8, a = [at[0] * W, at[1] * W], shapes = districtShapes(S.view, S.region)[S.district] || [], d = g => Math.hypot(g.p[0] * W - a[0], g.p[1] * W - a[1]);
  for (const g of gs.filter(g => d(g) < D).sort((x, y) => d(y) - d(x))) {
    const w0 = d(g) < 1 ? Math.PI * 1.25 : Math.atan2(g.p[1] * W - a[1], g.p[0] * W - a[0]); let best = null, bc = 1e9;
    for (let k = 0; k < 24; k++) { const turn = (k + 1 >> 1) * (k % 2 ? 1 : -1) * Math.PI / 12, p = [(a[0] + D * Math.cos(w0 + turn)) / W, (a[1] + D * Math.sin(w0 + turn)) / W];
      const cost = Math.abs(turn) + (shapes.some(s => inPoly(p[0], p[1], s)) ? 0 : 1.2) + gs.reduce((t, o) => t + (o === g ? 0 : Math.max(0, 31 - Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) * W) * 0.4), 0); if (cost < bc) { bc = cost; best = p; } }
    g.p = best;
  }
}
function updateMarks(force) {
  if (!map.getSource('marks')) return; const st = stage(), v = S.view, z = map.getZoom(); if (!force && Math.abs(z - markZoom) < 0.12) return; markZoom = z;
  let beads = [], marks = []; S.groups.clear();
  if (st < 3 && beadsOn()) {
    const list = [...S.sites.values()].filter(s => st === 1 ? s.lead._r[v] !== 'berlin' : s.lead._r[v] === S.region).map(s => ({ locs: s.locs, lead: s.lead, p: s.lead._m })), ds = st === 2 && districtShapes(v, S.region);
    if (st === 2) for (const q of list) q.p = inward(q.p, ds[q.lead._d[v]] || [], 11);
    beads = (st === 1 ? startBeads(list) : group(list, 11)).map((g, i) => { const n = g.sites.reduce((t, s) => t + s.locs.length, 0), id = 'b' + i; S.groups.set(id, g.sites.flatMap(s => s.locs)); return point(g.p, { id, n, s: (n > 4 ? 1.35 : n > 1 ? 1.15 : 1) * (st === 2 ? 1.25 : Math.max(0.72, Math.min(1, 0.4 + 0.68 * (Relief.start ? Relief.start.u : 1)))) }, i); });
  }
  if (st === 3) {
    const list = [...S.sites.values()].filter(s => s.lead._d[v] === S.district).map(s => ({ site: s, p: s.lead._m })), act = siteOf(S.sticky);
    const gs = group(list.filter(q => q.site !== act), 27); if (act) stepAside(gs, act.lead._m);
    marks = gs.map((g, i) => { const locs = g.sites.flatMap(q => q.site.locs), id = 'm' + i; S.groups.set(id, locs); return point(g.p, { id, n: locs.length, c: g.sites.length > 1 ? 's' + locs.length : siteIcon(g.sites[0].site) }, i); });
  }
  markList = marks; beadList = beads; map.getSource('beads').setData({ type: 'FeatureCollection', features: beads }); map.getSource('marks').setData({ type: 'FeatureCollection', features: marks }); drawActive();
}
function drawActive() {
  const l = S.active, s = siteOf(l), src = map.getSource('act'); if (!src) return; const p = l && l._m && (stage() === 1 ? l._r[S.view] === 'berlin' ? null : lensed(l._m) : l._m);
  src.setData({ type: 'FeatureCollection', features: p && shown(l) && stage() > 1 ? [point(p, { id: l.id, pin: isPin(l), c: s ? siteIcon(s) : pinCat(l) })] : [] });
}
function setActive(l) { if (S.active === l) return; S.active = l; drawActive(); }
function updateLocSource() { indexSites(); if (map) updateMarks(true); }
/* the mark at a point: { locs, at } */
function markAt(p, tol) {
  const st = stage(); if (st === 1 && !few()) return null;
  const fs = map.queryRenderedFeatures([[p.x - tol, p.y - tol], [p.x + tol, p.y + tol]], { layers: ['act', 'marks', 'beads'] }); let best = null, bd = 1e9;
  for (const f of fs) { const c = f.geometry.coordinates, q = map.project(c), d = Math.hypot(q.x - p.x, q.y - p.y); if (d > (f.layer.id === 'beads' ? 7 : touchMode ? 14 : PIN / 2 + 1) + tol || d >= bd) continue; const l = locById.get(f.properties.id); bd = d; best = { locs: S.groups.get(f.properties.id) || (l ? (siteOf(l) || { locs: [l] }).locs : []), at: c }; }
  return best && best.locs.length ? best : null;
}
const oneSite = ls => ls.every(l => l._site === ls[0]._site);
function openMark(m) {
  if (oneSite(m.locs)) { stage() === 3 ? openCard(m.locs[0], true) : focusLocation(m.locs[0]); return; }
  if (stage() < 3) { const l = m.locs[0]; setScope(null, l._d[S.view]); $('#stitle').focus({ preventScroll: true }); return; }
  const xs = m.locs.map(l => l.lng), ys = m.locs.map(l => l.lat), pad = padding(true); for (const k in pad) pad[k] += 46;   // a group opens by moving closer
  closeCard(true); const cam = map.cameraForBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: pad, maxZoom: 16 }); if (cam) glide(() => map.easeTo({ center: cam.center, zoom: Math.max(cam.zoom, map.getZoom() + 0.7), duration: reduceMotion() ? 0 : 480, easing: EASE }));
}
/* the first moment, once per visit of the page: the land lies flat, lifts off the paper, then Berlin and the pearls settle. 860 ms; the first action of the person ends it */
let entry = null;
function intro() {
  if (reduceMotion() || stage() !== 1 || !Relief.start || S.sticky || document.hidden) return;
  const W = Relief.start.W, t0 = performance.now(), T = 860, ease = t => 1 - Math.pow(1 - t, 3), part = (t, a, b) => ease(Math.max(0, Math.min(1, (t - a) / (b - a)))), on = beadsOn();
  const op = (id, v) => map.setPaintProperty(id, 'raster-opacity', v), at = (id, x, y) => map.getSource(id).setCoordinates(corners(Relief.pics[id].rect, x / W, y / W)), lands = ['r-brandenburg', 'r-vorpommern'], red = ['r-berlin', 'r-shade-berlin'];
  for (const id of [...lands, ...red, 'r-ground']) map.setPaintProperty(id, 'raster-opacity-transition', { duration: 0, delay: 0 }); map.setPaintProperty('beads', 'icon-opacity-transition', { duration: 0, delay: 0 });
  const draw = t => {
    const up = part(t, 0, 480), b = part(t, 260, 640), p = part(t, 460, T);   // the land rises towards the light while its shadow opens below it; Berlin comes down onto it; the pearls appear last
    op('r-ground', up); for (const id of lands) { op(id, 0.35 + 0.65 * part(t, 0, 260)); at(id, 3 * (1 - up), 6 * (1 - up)); }
    op('r-berlin', part(t, 260, 420)); op('r-shade-berlin', b); at('r-berlin', -4 * (1 - b), -9 * (1 - b)); if (on) map.setPaintProperty('beads', 'icon-opacity', p); if (labelBox) { labelBox.style.transition = 'none'; labelBox.style.opacity = p; }
  };
  const end = () => { if (!entry) return; cancelAnimationFrame(entry.raf); entry = null; root.removeEventListener('pointerdown', end, true); root.removeEventListener('keydown', end, true); root.removeEventListener('wheel', end, true); if (map) draw(T); if (labelBox) labelBox.style.opacity = labelBox.style.transition = ''; if (map) map.setPaintProperty('beads', 'icon-opacity-transition', { duration: 300, delay: 0 }); };
  const step = () => { if (!entry) return; const t = performance.now() - t0; if (t >= T) return end(); draw(t); entry.raf = requestAnimationFrame(step); };
  entry = { end, raf: 0 }; for (const e of ['pointerdown', 'keydown', 'wheel']) root.addEventListener(e, end, { capture: true, passive: true }); draw(0); entry.raf = requestAnimationFrame(step);
}

/* ------------------------------------------------------------------ names and numbers on the tiles
   Each label looks for the best free spot inside its own tile, so labels never collide and are never cut off.
   A name that does not fit is left out; the number stays, and the list has every name. */
const labelEls = new Map(); let labelBox = null;
const pen = document.createElement('canvas').getContext('2d');
function hideLabels() { if (labelBox) labelBox.classList.remove('on'); }
function moveLabels() {
  if (!labelBox) return; const W = worldPx(map.getZoom()), c = merc(map.getCenter().toArray()), w = root.clientWidth / 2, hh = root.clientHeight / 2;
  for (const l of labelEls.values()) { const x = (l.p[0] - c[0]) * W + w, y = (l.p[1] - c[1]) * W + hh, n = l.lift || 0; l.x = x; l.y = y; l.el.style.transform = `translate(${(x - 2 * n).toFixed(1)}px,${(y - 4.5 * n).toFixed(1)}px) translate(-50%,-50%)`; }
}
function breaks(name, lines) {   // the most even way to set a name in so many lines
  const parts = name.replace(/([-/])(?=\S)/g, '$1​').split(/[ ​]/), seps = name.match(/ |[-/](?=\S)/g) || []; if (lines === 1 || parts.length < lines) return lines === 1 ? [name] : null;
  let best = null, bw = 1e9; const join = (a, b) => { let t = ''; for (let i = a; i < b; i++) t += parts[i] + (i < b - 1 && seps[i] === ' ' ? ' ' : ''); return t; };
  const go = (from, left, acc) => { if (left === 1) { const l = acc.concat(join(from, parts.length)), w = Math.max(...l.map(t => pen.measureText(t).width)); if (w < bw) { bw = w; best = l; } return; } for (let i = from + 1; i <= parts.length - left + 1; i++) go(i, left - 1, acc.concat(join(from, i))); };
  go(0, lines, []); return best;
}
function spot(shapes, variants, blocks, margin) {   // blocks: [x, y, w, h, weight] in map pixels
  const W = worldPx(map.getZoom()), box = boxOf(shapes), g = compact() ? 1 : 3, w = Math.ceil((box[2] - box[0]) * W / g) + 2, hh = Math.ceil((box[3] - box[1]) * W / g) + 2; if (w * hh > 6e5) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d', { willReadFrequently: true }), to = p => [(p[0] - box[0]) * W / g + 1, (p[1] - box[1]) * W / g + 1];
  x.lineWidth = 2 * margin / g; x.lineJoin = 'round'; for (const s of shapes) { x.beginPath(); for (const r of s) { r.forEach((p, i) => { const q = to(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); } x.globalCompositeOperation = 'source-over'; x.fill('evenodd'); x.globalCompositeOperation = 'destination-out'; x.stroke(); }
  const im = x.getImageData(0, 0, w, hh).data, A = new Int32Array((w + 1) * (hh + 1)), B = new Float32Array((w + 1) * (hh + 1)), wt = new Float32Array(w * hh); let cx = 0, cy = 0, cn = 0;
  for (const b of blocks) { const x0 = Math.max(0, Math.floor((b[0] - box[0] * W) / g + 1)), y0 = Math.max(0, Math.floor((b[1] - box[1] * W) / g + 1)), x1 = Math.min(w, Math.ceil((b[0] + b[2] - box[0] * W) / g + 1)), y1 = Math.min(hh, Math.ceil((b[1] + b[3] - box[1] * W) / g + 1)); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) wt[j * w + i] += b[4]; }
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const inn = im[(j * w + i) * 4 + 3] > 127 ? 1 : 0; if (inn) { cx += i; cy += j; cn++; } const o = (j + 1) * (w + 1) + i + 1; A[o] = A[o - 1] + A[o - w - 1] - A[o - w - 2] + (1 - inn); B[o] = B[o - 1] + B[o - w - 1] - B[o - w - 2] + wt[j * w + i]; }
  if (!cn) { cx = w / 2; cy = hh / 2; } else { cx /= cn; cy /= cn; } const sum = (M, i, j, a, b) => M[(j + b) * (w + 1) + i + a] - M[j * (w + 1) + i + a] - M[(j + b) * (w + 1) + i] + M[j * (w + 1) + i], diag = Math.hypot(w, hh);
  let best = null, bc = 1e9;
  variants.forEach((v, vi) => { const a = Math.ceil(v.w / g), b = Math.ceil(v.h / g), last = vi === variants.length - 1; if (a > w || b > hh) { if (!last) return; }
    let y = 0; const rows = v.rows.map(r => { const rw = Math.ceil(r[0] / g), y0 = Math.floor(y / g); y += r[1]; return [(a - rw) >> 1, y0, rw, Math.min(b, Math.ceil(y / g)) - y0]; }), most = v.soft ? v.soft * a * b : 0;   // every line is tested by its own width
    for (let j = 0; j + b <= Math.max(hh, b); j++) for (let i = 0; i + a <= Math.max(w, a); i++) {
      let out = 0; if (i + a > w || j + b > hh) out = 1e3; else for (const r of rows) out += sum(A, i + r[0], j + r[1], r[2], r[3]); if (out > most && !last) continue; let hit = 0; if (i + a <= w && j + b <= hh) for (const r of rows) hit += sum(B, i + r[0], j + r[1], r[2], r[3]);
      let room = 0; if (!out) for (const e of g < 3 ? [3, 8, 14, 20] : [2, 4, 7]) { if (i - e < 0 || j - e < 0 || i + a + e > w || j + b + e > hh || sum(A, i - e, j - e, a + 2 * e, b + 2 * e)) break; room++; }
      const cost = v.cost + hit * 0.6 + Math.hypot(i + a / 2 - cx, j + b / 2 - cy) / diag * 1.6 - room * 0.18 + (out > most ? 3 + out * 0.05 : out * 0.12); if (cost < bc) { bc = cost; best = { v, p: [box[0] + ((i + a / 2 - 1) * g) / W, box[1] + ((j + b / 2 - 1) * g) / W], out }; } } });
  return best;
}
function placeLabels() {
  if (!labelBox) { labelBox = h('div', { class: 'lbs', 'aria-hidden': 'true' }); map.getCanvasContainer().append(labelBox); }
  const st = stage(), v = S.view, W = worldPx(map.getZoom()), vl = visibleLocs(), relH = st === 1 ? (a => (a[3] - a[1]) * W)(startShapes(v).all) : 0, big = st === 1 ? relH > 560 : !compact() || root.clientWidth > 700 && root.clientHeight > 500; labelBox.textContent = ''; labelEls.clear(); if (st === 3) return placeNames();
  const blocks = [], taken = [], items = [];
  if (beadsOn()) for (const f of beadList) { const p = merc(f.geometry.coordinates), r = big ? 9 : 7; blocks.push([p[0] * W - r, p[1] * W - r, 2 * r, 2 * r, 0.4]); }
  if (st === 1) { const sh = startShapes(v), B = boxOf(sh.big || sh.berlin); for (const r of REGIONS) items.push({ id: 'r-' + r, kind: 'region', key: r, name: REGION_NAME[r], n: vl.filter(l => l._r[v] === r).length, shapes: r === 'berlin' ? sh.big || sh.berlin : sh[r] }); blocks.push([B[0] * W - 8, B[1] * W - 8, (B[2] - B[0]) * W + 20, (B[3] - B[1]) * W + 24, 5]); }
  else { const ds = districtShapes(v, S.region); for (const f of D[v].features) if (f.properties.region === S.region) items.push({ id: 'd-' + f.properties.key, kind: 'district', key: f.properties.key, name: f.properties.name.replace(/ \((Raum|Oder)[^)]*\)/, m => m === ' (Oder)' ? m : ''), n: vl.filter(l => l._d[v] === f.properties.key).length, shapes: ds[f.properties.key] });
    if (S.region === 'brandenburg') items.push({ id: 'r-berlin', kind: 'region', key: 'berlin', near: true, name: 'Berlin', n: vl.filter(l => l._r[v] === 'berlin').length, shapes: startShapes(v).berlin }); }
  const nr = near(), o = nr && (st === 1 ? lensed(merc(nr.c)) : (regAt => regAt && regAt.properties.region === S.region ? merc(nr.c) : null)(districtAt(v, nr.c[0], nr.c[1])));
  if (o) {   // where the search started from: a ring in ink with its name, clear of the pearls
    const f = big ? 14 : 12, X = o[0] * W, Y = o[1] * W; pen.font = `600 ${f}px Figtree`; const w = pen.measureText(nr.name).width + 4, hh = f + 4, free = [[w / 2 + 12, 0], [-w / 2 - 12, 0], [0, -hh / 2 - 10], [0, hh / 2 + 10]].map(q => [q, blocks.reduce((t, b) => t + Math.max(0, Math.min(X + q[0] + w / 2, b[0] + b[2]) - Math.max(X + q[0] - w / 2, b[0])) * Math.max(0, Math.min(Y + q[1] + hh / 2, b[1] + b[3]) - Math.max(Y + q[1] - hh / 2, b[1])), 0) + (st === 1 && [-1, 0, 1].some(i => [-1, 1].some(j => !startShapes(v)[districtAt(v, nr.c[0], nr.c[1]).properties.region].some(s => inPoly((X + q[0] + i * (w / 2 + 4)) / W, (Y + q[1] + j * hh / 2) / W, s)))) ? 300 : 0)]).sort((a, b) => a[1] - b[1])[0][0];
    const put = (id, el, p) => { labelBox.append(el); labelEls.set(id, { el, p, kind: 'place', named: true, lift: 0 }); };
    put('o', h('div', { class: 'lb from' }, h('i')), o); put('on', h('div', { class: 'lb place from' }, h('span', { style: `font-size:${f}px;line-height:${hh}px` }, nr.name)), [(X + free[0]) / W, (Y + free[1]) / W]);
    blocks.push([X - 8, Y - 8, 16, 16, 5], [X + free[0] - w / 2 - 4, Y + free[1] - hh / 2 - 2, w + 8, hh + 4, 5]);
  }
  const sm = mini(), nf = sm ? 16 : st === 1 ? (big ? 26 : 20) : big ? 20 : 16, area = i => { const b = boxOf(i.shapes); return (b[2] - b[0]) * (b[3] - b[1]); };
  const ex = compact() ? 0 : 2;   // on a phone the distance to the border alone is the air around a name
  for (const it of items.sort((a, b) => area(a) - area(b))) {
    const red = it.key === 'berlin' && st === 1, vs = [], heavy = st === 1 ? 600 : 500, sizes = sm ? [[16, 12]] : big ? (st === 1 && !red ? [[26, 16], [26, 14], [20, 14]] : red ? [[26, 14], [20, 14], [20, 12], [16, 12]] : [[20, 14], [20, 12], [16, 12]]) : st === 1 ? (red ? [[20, 12], [16, 12]] : [[20, 14], [20, 12], [16, 12]]) : [[16, 12]];
    sizes.forEach(([a, b], si) => { pen.font = `600 ${a}px Figtree`; const nw = pen.measureText(String(it.n)).width, cap = a * 0.98, lh = big ? b + 3 : 13; pen.font = `${heavy} ${b}px Figtree`;
      for (const k of sm ? [] : st === 1 ? [1] : [1, 2, 3]) { const t = breaks(it.name, k); if (!t) continue; const ws = t.map(q => pen.measureText(q).width); vs.push({ t, a, b, cap, lh, rows: [[nw + ex, cap]].concat(ws.map(w => [w + ex, lh])), w: Math.max(nw, ...ws) + ex, h: cap + lh * k, cost: (k - 1) * 0.22 + si * (big ? 0.3 : 0.12) }); }
      if (si === sizes.length - 1) { pen.font = `600 ${nf}px Figtree`; const a0 = nf, w0 = pen.measureText(String(it.n)).width * a0 / nf + 2; vs.push({ t: null, a: a0, cap: a0 * 0.98, rows: [[w0, a0 * 0.98]], w: w0, h: a0 * 0.98, cost: st === 1 ? 50 : 2.2 }); } });
    const s = spot(it.shapes, vs, red ? [] : blocks, st === 1 ? (red ? 2 : big ? 6 : 3) : big ? 5 : 2); if (!s) continue;
    const X = s.p[0] * W, Y = s.p[1] * W, r = [X - s.v.w / 2, Y - s.v.h / 2, s.v.w, s.v.h]; if (s.out > 6 && taken.some(t => r[0] < t[0] + t[2] && r[0] + r[2] > t[0] && r[1] < t[1] + t[3] && r[1] + r[3] > t[1])) continue;
    taken.push(r); blocks.push(r.concat(4));
    const el = h('div', { class: 'lb ' + it.kind + (it.key === 'berlin' && st === 1 ? ' red' : '') + (it.n && !it.near ? '' : ' zero') + (s.v.t ? '' : ' only') }, h('b', { style: `font-size:${s.v.a}px;line-height:${s.v.cap}px` }, String(it.n)), s.v.t ? h('span', { style: `font-size:${s.v.b}px;line-height:${s.v.lh}px` }, ...s.v.t.flatMap((q, i) => i ? [h('br'), q] : [q])) : null);
    labelBox.append(el); labelEls.set(it.id, Object.assign(it, { el, p: s.p, w: s.v.w, h: s.v.h, named: !!s.v.t, lift: 0 }));
  }
  moveLabels(); requestAnimationFrame(() => labelBox.classList.add('on'));
}
/* names of the Ortsteile (Berlin) or towns inside an open district: only where a name fits on the tile without touching its edge, a pin or another name */
let namesT = 0;
function placeNames() {
  const v = S.view, berlin = S.region === 'berlin', d = distIdx[v][S.district], W = worldPx(map.getZoom()), z = map.getZoom(), shapes = districtShapes(v, S.region)[S.district] || [], bb = d.properties.bbox; if (S.providerOk && S.providerLayers.length) return;
  const seen = new Set(), raw = Tiles.ok ? map.querySourceFeatures('osm', { sourceLayer: 'places' }).map(f => ({ n: f.properties.name, c: f.geometry.coordinates, rank: f.properties.population_rank || 0, ok: berlin ? f.properties.kind_detail === 'suburb' : f.properties.kind === 'locality' && f.properties.name !== 'Berlin' })) : D.places.map(p => ({ n: p.n, c: p.c, rank: [0, 8, 6, 4, 3][p.t], ok: p.n !== 'Berlin' }));
  const list = raw.filter(p => p.ok && p.n && !seen.has(p.n) && p.c[0] > bb[0] && p.c[0] < bb[2] && p.c[1] > bb[1] && p.c[1] < bb[3] && (berlin || p.rank >= (z < 9.6 ? 6 : z < 10.6 ? 4 : 0)) && seen.add(p.n)).sort((a, b) => b.rank - a.rank);
  if (Tiles.ok && !list.length && !map.areTilesLoaded()) { clearTimeout(namesT); namesT = setTimeout(() => { if (stage() === 3 && !flying) placeLabels(); }, 250); }
  const act = siteOf(S.sticky), pins = markList.map(m => merc(m.geometry.coordinates)).concat(act ? [act.lead._m] : []).map((p, i, a) => [p[0] * W, p[1] * W, act && i === a.length - 1 ? 27 : 19]), taken = [];
  for (const p of list) {
    if (taken.length >= (compact() ? 8 : 16)) break; const big = berlin || p.rank >= 6, f = big ? 14 : 12, m = merc(p.c), X = m[0] * W, Y = m[1] * W; pen.font = `500 ${f}px Figtree`; const w = pen.measureText(p.n).width, hh = f + 2;
    for (const [ox, oy] of [[0, 0], [0, -24], [0, 24], [w / 2 + 24, 0], [-w / 2 - 24, 0], [0, -40], [0, 40]]) { const x = X + ox, y = Y + oy, a = [x - w / 2 - 4, y - hh / 2 - 2, x + w / 2 + 4, y + hh / 2 + 2];
      if ([0, 0.25, 0.5, 0.75, 1].some(t => [a[1], a[3]].some(yy => !shapes.some(s => inPoly((a[0] - 4 + (a[2] - a[0] + 8) * t) / W, yy / W, s))))) continue;
      if (pins.some(q => q[0] + q[2] > a[0] && q[0] - q[2] < a[2] && q[1] + q[2] > a[1] && q[1] - q[2] < a[3]) || taken.some(t => a[0] - 8 < t[2] && a[2] + 8 > t[0] && a[1] - 4 < t[3] && a[3] + 4 > t[1])) continue;
      taken.push(a); const el = h('div', { class: 'lb place' }, h('span', { style: `font-size:${f}px;line-height:${hh}px` }, p.n)); labelBox.append(el); labelEls.set('p-' + p.n, { el, p: [x / W, y / W], kind: 'place', named: true, lift: 0 }); break; }
  }
  moveLabels(); requestAnimationFrame(() => labelBox.classList.add('on'));
}
const updateLabels = () => { if (map && !flying) placeLabels(); };

/* ------------------------------------------------------------------ pointer on areas and marks */
const tip = $('#tip'); let over1 = null;
function clearHover() { lift(null); over1 = null; tip.classList.remove('on'); if (map) map.getCanvas().style.cursor = ''; }
const inShape = (p, shapes) => shapes.some(s => inPoly(p[0], p[1], s));
function areaAt(point) {
  const v = S.view, st = stage(), q = map.unproject([point.x, point.y]), m = merc([q.lng, q.lat]);
  if (st === 1) { const sh = startShapes(v); if (inShape(m, sh.big || sh.berlin)) return { kind: 'region', key: 'berlin' }; for (const r of ['vorpommern', 'brandenburg']) if (inShape(m, sh[r])) return { kind: 'region', key: r }; }
  else for (const l of labelEls.values()) if (!l.named && l.kind !== 'place' && Math.hypot(l.x - point.x, l.y - point.y) < (touchMode ? 16 : 10)) return { kind: l.kind, key: l.key, name: l.name };   // a number on a small town opens that town
  const fs = map.queryRenderedFeatures([point.x, point.y], { layers: [v + '-hit'] }); if (!fs.length) return null; const p = fs[0].properties;
  return st === 1 || p.region !== S.region ? { kind: 'region', key: p.region } : { kind: 'district', key: p.key, name: p.name };
}
function countFor(a) { const v = S.view; return visibleLocs().filter(l => a.kind === 'region' ? l._r[v] === a.key : l._d[v] === a.key).length; }
function showTip(point, name, sub) {
  tip.innerHTML = esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : ''); const x = Math.min(point.x + 14, root.clientWidth - tip.offsetWidth - 12), y = point.y + 18 + tip.offsetHeight > root.clientHeight ? point.y - tip.offsetHeight - 12 : point.y + 18;
  tip.style.transform = `translate(${x}px,${y}px)`; tip.classList.add('on');
}
function onMapMove(e) {
  if (touchMode || flying || picking) return; const m = markAt(e.point, 3), cv = map.getCanvas();
  if (m) { lift(null); cv.style.cursor = 'pointer'; if (S.sticky && m.locs.includes(S.sticky)) { tip.classList.remove('on'); return; } const one = oneSite(m.locs), l = m.locs[0]; showTip(e.point, one && m.locs.length === 1 ? l.name : plural(m.locs.length, 'Standort', 'Standorte'), one ? (m.locs.length > 1 ? l.street : stage() < 3 ? l.city : '') : ''); return; }
  const a = areaAt(e.point); if (!a || (a.kind === 'district' && a.key === S.district)) { clearHover(); return; }
  lift(a); cv.style.cursor = 'pointer'; const l = labelEls.get((a.kind === 'region' ? 'r-' : 'd-') + a.key);
  if (l && l.named) tip.classList.remove('on'); else showTip(e.point, a.kind === 'region' ? REGION_NAME[a.key] : a.name, String(countFor(a)));
}
function onMapClick(e) {
  if (picking) { pickDone(e.lngLat); return; }
  const m = markAt(e.point, touchMode ? 8 : 4); if (m) { openMark(m); return; }
  if (S.sticky) { closeCard(true); return; }
  const a = areaAt(e.point); if (!a) return;
  if (a.kind === 'region') setScope(a.key, null); else if (a.key !== S.district) setScope(null, a.key); else return;
  $('#stitle').focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ location card */
const card = $('#card');
let cardFrom = null, cardLoc = null, cardBack = null, touchMode = false;
const addrLine = l => [l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function routeHref(l) {   // the address alone finds the place most reliably; demo entries use their coordinates
  const a = addrLine(l);
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l.demo || !l.street ? l.lat + ',' + l.lng : a);   // without a street, the pin itself
}
const telHref = l => 'tel:' + l.phone.replace(/[^\d+]/g, '');
function contactRows(l) {
  const rows = [];
  if (l.hours) rows.push([ICON.clock, esc(l.hours)]);
  if (l.phone) rows.push([ICON.phone, `<a href="${esc(telHref(l))}">${esc(l.phone)}</a>`]);
  if (l.email) rows.push([ICON.mail, `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`]);
  if (l.web) rows.push([ICON.web, `<a href="${esc(l.web)}" target="_blank" rel="noopener">${esc(l.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`]);
  return rows;
}
function fillCard(loc, picked) {
  const site = siteOf(loc), addr = addrLine(loc), extra = loc.extra ? `<small class="extra">${esc(loc.extra)}</small>` : '', many = site && site.locs.length > 1;
  const demo = loc.demo ? '<p class="demo">Beispieldaten, kein echter Standort</p>' : '', row = r => `<li><i>${r[0]}</i><span>${r[1]}</span></li>`;
  const nr = near(), far = nr ? `<p class="far">${kmTo(nr, loc)} von ${esc(nr.name)} entfernt</p>` : '';
  const go = `<a class="act pri" href="${routeHref(loc)}" target="_blank" rel="noopener">${ICON.route}Route planen<span class="sr"> (öffnet Google Maps)</span></a>`;   // the same order on every screen
  const tel = loc.phone && !many ? `<a class="act" href="${esc(telHref(loc))}">${ICON.phone}Anrufen</a>` : '';
  const head = (icon, line, title) => `<div class="ctop"><i class="ci-w">${icon}</i><span class="ccat">${line}</span><button class="x" aria-label="Schließen">${ICON.x}</button></div><div class="cbody"><h3 id="cardt" tabindex="-1">${title}</h3>`;
  if (many) {
    const n = site.locs.length;
    card.innerHTML = head(`<b>${n}</b>`, `${n} Dienste an dieser Adresse`, esc(loc.street || loc.name)) + `<p>${esc([loc.zip, loc.city].filter(Boolean).join(' '))}</p>${extra}${far}
      <ul class="svc">${site.locs.map(l => `<li${picked && l === loc ? ' class="on"' : ''}><i>${catIcon(leadCat(l))}</i><div><b>${esc(l.name)}</b><small>${esc(l.cats.map(catName).join(' · '))}</small>${contactRows(l).map(r => `<div class="c">${r[1]}</div>`).join('')}</div></li>`).join('')}</ul>${demo}</div><div class="acts">${go}</div>`;
  } else {
    const rows = []; if (addr) rows.push([ICON.pin, esc(addr) + extra]); rows.push(...contactRows(loc));
    card.innerHTML = head(catIcon(leadCat(loc)), esc(loc.cats.map(catName).join(' · ')), esc(loc.name)) + `${far}${loc.desc ? `<p>${esc(loc.desc)}</p>` : ''}</div><div class="acts">${go}${tel}</div><div class="cbody more"><ul class="rows">${rows.map(row).join('')}</ul>${demo}</div>`;
  }
  card.setAttribute('aria-labelledby', 'cardt'); card.querySelector('.x').onclick = shutCard;
}
const cardPx = () => sheetLay() && card.innerHTML ? card.offsetHeight : 0;
function openCard(loc, picked, quiet) {
  const prev = S.sticky, from = placeNow(); cardLoc = loc; S.sticky = loc; fillCard(loc, picked);
  const a = activeEl(); cardFrom = a && a.dataset.k || cardFrom; if (!prev) cardBack = from;
  card.style.transform = ''; card.inert = false; card.classList.add('on'); root.classList.add('hascard'); syncInert(); if (!quiet) requestAnimationFrame(() => { const t = $('#cardt'); if (t) t.focus({ preventScroll: true }); });
  tip.classList.remove('on'); setActive(loc); updateMarks(true); renderHead(); card.querySelector('.cbody').scrollTop = 0;
  const on = card.querySelector('.svc li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  if (!flying) { revealPin(loc); placeLabels(); }
}
function revealPin(loc) {   // the chosen pearl stays in the free part of the map
  const p = map.project([loc.lng, loc.lat]), pad = padding(true, cardPx()), W = root.clientWidth, H = root.clientHeight;
  const b = { l: pad.left + 28, r: W - pad.right - 28, t: pad.top + 28, b: H - pad.bottom - 28 }; let dx = 0, dy = 0;
  if (p.x < b.l) dx = p.x - b.l - 20; else if (p.x > b.r) dx = p.x - b.r + 20; if (p.y < b.t) dy = p.y - b.t - 16; else if (p.y > b.b) dy = p.y - (b.t + b.b) / 2;
  if (dx || dy) glide(() => map.panBy([dx, dy], { duration: reduceMotion() ? 0 : 320 }));
}
function closeCard(force) {
  if (!S.sticky && !cardLoc) return; const inside = card.contains(activeEl());
  S.sticky = null; cardLoc = null; cardBack = null; card.classList.remove('on'); card.inert = true; card.style.transform = ''; root.classList.remove('hascard'); setActive(null); if (!flying) updateMarks(true); syncInert(); renderPanel();
  if (inside) { const b = cardFrom && [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === cardFrom); if (b && !b.closest('[inert]')) b.focus({ preventScroll: true }); else $('#stitle').focus({ preventScroll: true }); cardFrom = null; }
}
{ // on phones the card can be pushed away downwards
  let y0 = null, dy = 0, t0 = 0;
  const mv = e => { dy = Math.max(0, e.clientY - y0); if (dy > 4) { card.style.transition = 'none'; card.style.transform = `translateY(${dy}px)`; } };
  const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); card.style.transition = ''; const fast = dy > 24 && dy / Math.max(1, performance.now() - t0) > 0.5; y0 = null; if (dy > 90 || fast) shutCard(); else card.style.transform = ''; };
  card.addEventListener('pointerdown', e => { if (!sheetLay() || y0 != null || !e.target.closest('.ctop') || e.target.closest('button')) return; y0 = e.clientY; dy = 0; t0 = performance.now(); addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); });
}
/* closing a place leads back to the list it was chosen from, at the same line */
const placeNow = () => ({ snap: Sheet ? Sheet.index : 0, top: $('#scroll').scrollTop, region: S.region, district: S.district });
function shutCard() {
  const b = cardBack, from = cardFrom, kb = card.contains(activeEl()) || activeEl() === $('#back'); closeCard(true); cardFrom = null; const far = b && (b.region !== S.region || b.district !== S.district);
  if (b) { still = far; if (sheetLay()) Sheet.to(b.snap); still = false; if (far) setScope(b.region, b.district); }
  if (!far) placeLabels();
  if (kb) { const r = from && [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === from); (r && !r.closest('[inert]') ? r : $('#stitle')).focus({ preventScroll: true }); }
  if (b) $('#scroll').scrollTop = b.top;
}
let still = false;
function apart(loc, z) {   // on a small screen: close enough that the chosen pebble does not lie on its neighbour
  const p = merc([loc.lng, loc.lat]), d = Math.min(...visibleLocs().map(l => { const m = merc([l.lng, l.lat]); return Math.hypot(m[0] - p[0], m[1] - p[1]); }).filter(x => x > 1e-9)), need = z + Math.log2(42 / (d * worldPx(z)));
  return need <= z + 1.6 ? need : z;
}
function focusLocation(loc, fromList) {
  if (!shown(loc)) { S.cats.clear(); updateLocSource(); renderCats(); say('Die Auswahl der Angebote wurde aufgehoben.'); }
  const dk = loc._d[S.view], same = S.district === dk;
  if (same && !flying) { openCard(loc, true); return; }
  const back = fromList ? placeNow() : null; if (sheetLay()) { still = true; Sheet.to(0); still = false; }
  S.region = loc._r[S.view]; S.district = dk; S.sticky = null; hideLabels(); applyStage(); refit(); fillCard(loc, true);
  const pad = { tight: true, card: cardPx() }, cam = camFor(distIdx[S.view][dk].properties.bbox, { maxZoom: 15, ...pad }), zoom = Math.max(cam.zoom, cam.zoom < 10.8 ? 11.6 : 0, sheetLay() ? apart(loc, cam.zoom) : 0); let target = { center: cam.center, zoom };
  if (zoom > cam.zoom + 0.3) { const c = camFor([loc.lng, loc.lat, loc.lng, loc.lat], { maxZoom: zoom, ...pad }); if (c) target = { center: c.center, zoom }; }   // a large district: centre on the place itself
  fitZoom.district = Math.min(fitZoom.district, zoom);
  travel(target, 860, () => { openCard(loc, true); cardBack = back; renderHead(); });
}

/* ------------------------------------------------------------------ column, sheet, services */
const scopeName = () => S.district ? distIdx[S.view][S.district].properties.name : S.region ? REGION_NAME[S.region] : 'Erzbistum Berlin';
const inScope = l => !!l._d.pol && (S.district ? l._d[S.view] === S.district : S.region ? l._r[S.view] === S.region : true);
const nHere = () => S.locs.filter(l => shown(l) && inScope(l)).length;
/* six situations in life lead to the services; names of the services stay as they are, services added later find their group by their name */
const GROUPS = [
  { key: 'familie', name: 'Familie und Kinder', short: 'Familie', icon: 'familie', cats: ['kitas', 'familie', 'kinderschutz', 'adoption', 'vormundschaft', 'frauen', 'schwanger'] },
  { key: 'alter', name: 'Alter und Pflege', short: 'Pflege', icon: 'alter', cats: ['alter', 'hospiz'] },
  { key: 'geld', name: 'Geld und Wohnen', short: 'Geld', icon: 'schulden', cats: ['schulden', 'wohnungsnot', 'stromspar', 'carisatt'] },
  { key: 'krise', name: 'Krise und Sucht', short: 'Krise', icon: 'krisen', cats: ['krisen', 'sucht'] },
  { key: 'flucht', name: 'Flucht und Migration', short: 'Flucht', icon: 'migration', cats: ['migration'] },
  { key: 'rat', name: 'Teilhabe und Beratung', short: 'Beratung', icon: 'asb', cats: ['asb', 'behinderungen', 'betreuungen', 'bezirk'] }];
const groupOf = k => GROUPS.find(g => g.cats.includes(k)) || GROUPS.find(g => g.cats.includes(iconOf(k))) || GROUPS[5];
const used = () => { const u = new Set(S.locs.flatMap(l => l.active !== false ? l.cats : [])); return S.categories.map(c => c.key).filter(k => u.has(k) || S.cats.has(k)); };
const groupCats = g => used().filter(k => groupOf(k) === g), whole = g => { const c = groupCats(g); return c.length > 0 && c.length === S.cats.size && c.every(k => S.cats.has(k)); };
const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
function pickName() { if (!S.cats.size) return ''; const g = GROUPS.find(whole); return g ? g.name : S.cats.size > 3 ? S.cats.size + ' Angebote' : listed([...S.cats].map(catName)); }
function setCats(ks) { S.near = null; S.cats.clear(); ks.forEach(k => S.cats.add(k)); filterChanged(); }
const clearCats = () => setCats([]);
function hereCounts() { const vl = S.locs.filter(l => l.active !== false && inScope(l)), m = new Map(); for (const l of vl) { const gs = new Set(); for (const k of l.cats) { m.set(k, (m.get(k) || 0) + 1); gs.add(groupOf(k).key); } gs.forEach(g => m.set('g-' + g, (m.get('g-' + g) || 0) + 1)); } return m; }
function renderCats() { keepFocus($('#groups'), drawGroups); keepFocus($('#refine'), drawRefine); keepFocus($('#cats'), drawCats); keepFocus($('#cfoot'), drawFoot); }
const allBtn = (cls, ...kids) => h('button', { class: cls, 'data-k': 'all', onclick: openCats }, ...kids);
const allName = () => 'Alle ' + used().length + ' Angebote';
function drawGroups() {   // the start on a desk shows them as tiles, everything else as one strip. A tap replaces what was chosen
  const box = $('#groups'), cnt = hereCounts(), tiles = !sheetLay() && !compact() && stage() === 1 && !S.cats.size, on = g => groupCats(g).some(k => S.cats.has(k)); box.textContent = ''; box.className = 'groups ' + (tiles ? 'tiles' : 'strip');
  for (const g of GROUPS) { const n = cnt.get('g-' + g.key) || 0; box.append(h('button', { 'data-k': 'g-' + g.key, class: (on(g) ? 'on' : '') + (n ? '' : ' zero'), 'aria-pressed': on(g), 'aria-label': g.name + ' ' + plural(n, 'Standort', 'Standorte'), title: tiles ? '' : g.name, onclick: () => { setCats(whole(g) ? [] : groupCats(g)); lookAtResult(); } },
    h('i', { html: catIcon(g.icon) }), h('span', {}, tiles ? g.name + ' ' : g.short), tiles ? h('small', {}, String(n)) : null)); }
  if (tiles) box.append(allBtn('wide', h('span', {}, allName()), h('i', { html: ICON.chev })));
  const a = $('#allbtn'); a.hidden = tiles || compact() || !!S.cats.size || S.ptab === 'cats'; a.firstElementChild.textContent = allName();   // on a desk the way to the full list stays below the list
}
function lookAtResult() { if (sheetLay() && S.cats.size && Sheet.index === 0) Sheet.to(1); }
function drawRefine() {   // the services inside the chosen group; a tap on another one replaces, a tap on the same one leads back to the group
  const box = $('#refine'), gs = GROUPS.filter(g => groupCats(g).some(k => S.cats.has(k))), one = gs.length === 1 && gs[0], cnt = hereCounts(); box.textContent = ''; box.hidden = !gs.length || S.ptab === 'cats'; if (box.hidden) return;
  const chip = (k, text, on, fn, off) => h('button', { class: 'chip' + (on ? ' on' : ''), 'data-k': k, 'aria-pressed': on, onclick: fn }, text, off ? h('i', { html: ICON.x }) : null);
  if (one) { const ks = groupCats(one).filter(k => cnt.get(k) || S.cats.has(k)); if (groupCats(one).length > 1) { box.append(chip('q-*', 'Alle', whole(one), () => setCats(groupCats(one)))); for (const k of ks) { const on = S.cats.has(k) && !whole(one); box.append(chip('q-' + k, catName(k), on, () => setCats(on && S.cats.size === 1 ? groupCats(one) : [k]))); } } }
  else for (const k of S.cats) box.append(chip('q-' + k, catName(k), true, () => { S.cats.delete(k); filterChanged(); }, true));
  box.append(allBtn('chip more', 'Weitere Angebote'));
  const on = box.querySelector('.on'); if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, on.offsetLeft - 48);   // the chosen one is always in view
}
function openCats() { setTab('cats'); if (sheetLay()) Sheet.to(2); const b = $('#cats .cat.on') || $('#cats .cat'); if (b) b.focus({ preventScroll: true }); }
function drawCats() {   // the full list: here every tap adds
  const box = $('#cats'), cnt = hereCounts(); box.textContent = '';
  for (const g of GROUPS) { const ks = groupCats(g); if (!ks.length) continue;
    box.append(h('section', {}, h('h3', { class: 'gh' }, g.name), ...ks.map(k => { const on = S.cats.has(k), c = cnt.get(k) || 0; return h('button', { 'data-k': 'c-' + k, class: 'row cat' + (on ? ' on' : '') + (c ? '' : ' zero'), 'aria-pressed': on, onclick: () => { S.near = null; on ? S.cats.delete(k) : S.cats.add(k); filterChanged(); } }, h('i', { class: 'ri', html: catIcon(k) }), h('span', { class: 't' }, catName(k)), on ? h('i', { class: 'tick', html: TICK }) : h('span', { class: 'n' }, String(c))); }))); }
}
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
function drawFoot() {
  const f = $('#cfoot'), n = nHere(); f.textContent = ''; f.hidden = S.ptab !== 'cats'; if (f.hidden) return;
  if (S.cats.size) f.append(h('button', { class: 'txt', 'data-k': 'reset', onclick: clearCats }, 'Auswahl aufheben')); f.append(h('button', { class: 'act', 'data-k': 'show', onclick: showResults }, S.cats.size && n ? plural(n, 'Standort', 'Standorte') + ' anzeigen' : 'Zur Liste'));
}
function showResults() { setTab('list'); if (sheetLay()) Sheet.to(1); const t = $('#list .row'); if (t) t.focus({ preventScroll: true }); }
function setTab(t) {
  S.ptab = t; root.dataset.ptab = t; $('#scroll').scrollTop = 0; if (map && map.getSource('marks')) { renderCats(); renderPanel(); }
}
function filterChanged() {
  if (S.sticky && !shown(S.sticky)) closeCard(true);
  const sc = $('#scroll').scrollTop; renderCats(); updateLocSource(); if (map.getLayer('beads')) map.setPaintProperty('beads', 'icon-opacity', beadsOn() ? 1 : 0); renderPanel(); updateLabels(); $('#scroll').scrollTop = S.ptab === 'cats' ? sc : 0;
  say(plural(nHere(), 'Standort', 'Standorte') + ' in ' + scopeName()); LS.set('bx.cats', [...S.cats]);
}
function areaCount(v, r) {   // "12 Bezirke", "12 Landkreise, 3 Städte"
  const fs = D[v].features.filter(d => d.properties.region === r); if (v === 'pf') return plural(fs.length, 'Pfarrei', 'Pfarreien');
  if (r === 'berlin') return plural(fs.length, 'Bezirk', 'Bezirke');
  const k = fs.filter(d => /kreis/i.test(d.properties.kind) && !/frei/i.test(d.properties.kind)).length; return plural(k, 'Landkreis', 'Landkreise') + (fs.length > k ? ', ' + plural(fs.length - k, 'Stadt', 'Städte') : '');
}
/* where a card leads back to: "Mitte, 30 Standorte" */
const hereLabel = b => { const v = S.view; return (b.district ? distIdx[v][b.district].properties.name : b.region ? REGION_NAME[b.region] : 'Erzbistum Berlin') + ', ' + plural(S.locs.filter(l => shown(l) && l._d.pol && (b.district ? l._d[v] === b.district : b.region ? l._r[v] === b.region : true)).length, 'Standort', 'Standorte'); };
/* the headline answers: where am I, how many places, for what */
function renderHead() {
  const st = stage(), n = nHere(), name = scopeName(), count = plural(n, 'Standort', 'Standorte'), what = pickName(), phone = sheetLay(), cats = S.ptab === 'cats', t = $('#stitle');
  const up = cardLoc ? hereLabel(cardBack || S) : cats && !phone ? 'Zurück' : st === 3 ? REGION_NAME[S.region] : st === 2 ? 'Erzbistum Berlin' : what && !phone ? 'Alle Angebote' : '';
  const two = st === 1 && what && !phone && !cats, len0 = two ? '' : cats && !phone ? 'Alle Angebote' : st > 1 ? name : what ? 'Erzbistum Berlin' : 'Caritas im Erzbistum Berlin';
  if (two) t.replaceChildren(h('span', { class: 'l1' }, count, h('span', { class: 'sr' }, ': ')), h('span', { class: 'l2' }, what)); else t.textContent = len0; const len = len0.length; t.dataset.len = len > 46 ? 'l' : len > (phone ? 20 : 36) && !(phone && st === 1) ? 'm' : 's';
  const sc = $('#scount'); sc.replaceChildren(h('b', {}, String(n)), (n === 1 ? ' Standort' : ' Standorte') + (st === 1 ? what ? ' im ganzen Erzbistum' : '' : what ? ': ' + what : '')); sc.hidden = st === 1 && !!what && !cats;
  if (st > 1 && what && !cats) sc.append(h('button', { class: 'sclr', 'data-k': 'clr', 'aria-label': 'Auswahl aufheben', title: 'Auswahl aufheben', onclick: clearCats, html: ICON.x }));
  const b = $('#back'); b.hidden = !up; b.lastChild.textContent = up; b.setAttribute('aria-label', /^Zur|^Alle/.test(up) ? up : 'Zurück zu ' + up);
}
function goBack() {
  if (cardLoc) shutCard(); else if (S.ptab === 'cats' && !sheetLay()) { setTab('list'); const b = $('[data-k="all"]'); if (b) b.focus({ preventScroll: true }); } else if (stage() === 1) clearCats(); else { stepUp(); $('#stitle').focus({ preventScroll: true }); }
}
function renderPanel() {
  const st = stage(), n = nHere(), what = pickName(), cats = S.ptab === 'cats', phone = sheetLay(); renderHead();
  if (phone) { $('#sback').hidden = !cats; $('#sname').textContent = cats ? 'Alle Angebote' : plural(n, 'Standort', 'Standorte'); $('#ssub').textContent = cats ? plural(n, 'Standort', 'Standorte') : what; $('#ssub').hidden = !$('#ssub').textContent; $('#sclr').hidden = cats || !what; }
  const seg = $('#seg'); seg.hidden = st === 3 || cats || (phone && !!what); seg.firstElementChild.textContent = phone ? (st === 2 && S.region !== 'berlin' ? 'Kreise' : 'Bezirke') : st === 1 ? 'Bezirke und Kreise' : S.region === 'berlin' ? 'Bezirke' : 'Landkreise'; $('#lhead').hidden = phone || seg.hidden;
  drawHome(); renderList(); if (phone && Sheet) { const was = Sheet.px; Sheet.refresh(); syncSheetVar(); if (was && was !== Sheet.px && !reduceMotion()) panel.animate([{ transform: `translate3d(0,${panel.offsetHeight - was}px,0)` }, { transform: panel.style.transform }], { duration: 320, easing: 'cubic-bezier(.22,.8,.24,1)' }); }
}
function drawHome() {
  const b = $('#home'), st = stage(); b.hidden = st === 1 || (sheetLay() && st === 2); if (b.hidden) return; const key = S.view + S.region; if (b.dataset.k2 === key) return; b.dataset.k2 = key; b.textContent = '';
  const sh = startShapes(S.view), size = 56, c = h('canvas', { width: size * 2, height: size * 2 }), x = c.getContext('2d'), box = sh.all, H0 = box[3] - box[1], s = (size - 2) * 2 / H0, ox = (size * 2 - (box[2] - box[0]) * s) / 2;
  for (const r of ['brandenburg', 'vorpommern', 'berlin']) { x.beginPath(); for (const p of r === 'berlin' && sh.big || sh[r]) { p[0].forEach((q, i) => { const X = ox + (q[0] - box[0]) * s, Y = 2 + (q[1] - box[1]) * s; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.closePath(); } x.fillStyle = r === S.region ? RED : '#cfc8c3'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); }
  b.append(c);
}
function renderList() { keepFocus($('#list'), drawList, () => $('#stitle')); }
/* a service was asked for in a place that does not have it: { name, c, cat }. Then everything is sorted by the distance from there */
S.near = null; const near = () => S.near && S.cats.size === 1 && S.cats.has(S.near.cat) ? S.near : null;
const kmTo = (n, l) => Math.max(1, Math.round(km(n.c, [l.lng, l.lat]))) + ' km';
function locRow(l, sub, right) {
  const row = h('button', { 'data-k': 'l-' + l.id, class: 'row loc' + (S.sticky && (S.sticky === l || (siteOf(l) && siteOf(l) === siteOf(S.sticky))) ? ' hot' : ''), onclick: () => { cardFrom = 'l-' + l.id; focusLocation(l, true); } },
    h('i', { class: 'ri', html: catIcon(leadCat(l)) }), h('span', { class: 't' }, h('b', {}, l.name), h('small', {}, sub || [l.street, l.city].filter(Boolean).join(', '))), right ? h('span', { class: 'n' }, right) : null);
  row.addEventListener('mouseenter', () => { if (!touchMode) setActive(l); }); row.addEventListener('mouseleave', () => { if (!touchMode) setActive(S.sticky); });
  return row;
}
function drawList() {
  const st = stage(), v = S.view, vl = visibleLocs(), list = $('#list'); list.textContent = ''; list.dataset.kind = st < 3 && S.cats.size ? 'locs' : st === 1 ? 'regions' : st === 2 ? 'districts' : 'locs';
  const here = vl.filter(inScope), hoverLift = (row, a) => { row.addEventListener('mouseenter', () => { if (!touchMode && !flying) lift(a); }); row.addEventListener('mouseleave', () => { if (!touchMode) lift(null); }); return row; };
  if (!here.length) return drawEmpty(list);
  const nr = near();
  if (nr) {
    here.sort((a, b) => km(nr.c, [a.lng, a.lat]) - km(nr.c, [b.lng, b.lat]));
    list.append(h('p', { class: 'note' }, st === 1 ? `Kein Standort in ${nr.name}. Der nächste ist ${kmTo(nr, here[0])} entfernt (Luftlinie).` : `Nach Entfernung von ${nr.name} sortiert (Luftlinie).`)); here.forEach(l => list.append(locRow(l, null, kmTo(nr, l))));
  } else if (st < 3 && S.cats.size) {   // with services chosen, the result is the list of places, grouped by area
    const groups = new Map(); for (const l of here) { const k = l._d[v]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); }
    [...groups].sort((a, b) => distIdx[v][a[0]].properties.name.localeCompare(distIdx[v][b[0]].properties.name, 'de')).forEach(([k, g]) => { list.append(h('h3', { class: 'gh' }, distIdx[v][k].properties.name, h('small', {}, String(g.length)))); g.sort((a, b) => a.name.localeCompare(b.name, 'de')).forEach(l => list.append(locRow(l))); });
  } else if (st === 1) {
    const sh = startShapes(v);
    for (const r of REGIONS) list.append(hoverLift(h('button', { 'data-k': 'r-' + r, class: 'row area', onclick: () => setScope(r, null) }, thumb('r' + v + r, sh[r], 40, r === 'berlin'), h('span', { class: 't' }, h('b', {}, REGION_NAME[r]), h('small', {}, areaCount(v, r))), h('span', { class: 'n' }, String(vl.filter(l => l._r[v] === r).length))), { kind: 'region', key: r }));
  } else if (st === 2) {
    for (const f of D[v].features) { if (f.properties.region !== S.region) continue; const n = vl.filter(l => l._d[v] === f.properties.key).length;
      list.append(hoverLift(h('button', { 'data-k': 'd-' + f.properties.key, class: 'row dist' + (n ? '' : ' zero'), onclick: () => setScope(null, f.properties.key) }, h('span', { class: 't' }, h('b', {}, f.properties.name)), h('span', { class: 'n' }, String(n))), { kind: 'district', key: f.properties.key })); }
  } else for (const l of here.sort((a, b) => a.name.localeCompare(b.name, 'de'))) list.append(locRow(l));
  if (compact() && !S.cats.size) list.append(allBtn('row all', h('i', { class: 'ri', html: ICON.filter }), h('span', { class: 't' }, allName()), h('i', { class: 'ri', html: ICON.chev })));
}
function drawEmpty(list) {   // nothing here: say so, show the nearest ones and the ways on
  const all = visibleLocs(), names = [...S.cats].map(k => '„' + catName(k) + '“').join(' oder ');
  list.append(h('p', { class: 'empty' }, S.cats.size ? (stage() > 1 ? `0 in ${scopeName()}, ${all.length} im Erzbistum` : 'Zu dieser Auswahl gibt es keinen Standort.') : 'In diesem Gebiet gibt es noch keinen Standort.'));
  const f = S.district ? distIdx[S.view][S.district] : S.region ? regIdx[S.view][S.region] : null, b = f && f.properties.bbox, c = f && (f.properties.lp || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]);
  if (c && all.length) { list.append(h('h3', { class: 'gh' }, 'Am nächsten')); all.map(l => [km(c, [l.lng, l.lat]), l]).sort((a, x) => a[0] - x[0]).slice(0, 3).forEach(([d, l]) => list.append(locRow(l, [l.city, Math.max(1, Math.round(d)) + ' km entfernt'].filter(Boolean).join(' · ')))); }
  const more = h('div', { class: 'ways' }); if (S.cats.size && stage() > 1 && all.length) more.append(h('button', { class: 'txt', onclick: () => setScope(null, null) }, 'Alle ' + all.length + ' anzeigen')); if (S.cats.size) more.append(h('button', { class: 'txt', onclick: clearCats }, 'Auswahl aufheben')); if (more.children.length) list.append(more);
}

/* phone: one sheet with three rests */
const panel = $('#panel'); let Sheet = null;
const sheetPx = () => Sheet && Sheet.active ? Sheet.index === 2 ? snaps()[1] : Sheet.px : 90;
const safeB = () => parseFloat(getComputedStyle($('#safe')).height) || 0;
function snaps() {
  const H = root.clientHeight, bar = $('#bar').getBoundingClientRect().bottom - root.getBoundingClientRect().top, last = S.ptab === 'cats' ? $('#shead') : $('#groups'), peek = last.offsetTop + last.offsetHeight + 12 + safeB();
  const full = Math.max(peek + 120, H - bar - 12), up = Math.min(full - 60, Math.max(peek + 60, Math.round(H * 0.5))); return [Math.max(peek, Math.min(peek + spareRoom(H - bar - peek), up - 60)), up, full];
}
/* a wide area leaves room below it: there the sheet rests higher and already shows the first lines of the list */
function spareRoom(free) {
  if (stage() === 1 || S.ptab === 'cats') return 0; const b = (S.district ? distIdx[S.view][S.district] : regIdx[S.view][S.region]).properties.bbox, a = merc([b[0], b[3]]), c = merc([b[2], b[1]]), need = (c[1] - a[1]) / (c[0] - a[0]) * (Math.min(root.clientWidth, 760) - 28) + 72;
  return Math.max(0, Math.min(root.clientHeight * 0.24, free - need));
}
Sheet = BX_SHEET(panel, { snaps, handles: [$('#grab'), $('#shead'), $('#groups')], scroller: $('#scroll'), resetScroll: false, onSnap: i => {
  $('#sopen').setAttribute('aria-label', i ? 'Liste schließen' : 'Liste öffnen'); if (i === 0 && S.ptab === 'cats') setTab('list');
  syncSheetVar(); if (i < 2 && map && !flying && !cardLoc && !still) refitSoft(); } });
function refitSoft() { const st = stage(), f = st === 3 ? distIdx[S.view][S.district] : st === 2 ? regIdx[S.view][S.region] : D.bistum; refit(); const cam = camFor(f.properties.bbox, st === 3 ? { maxZoom: 15, tight: true } : null); if (cam) { hideLabels(); glide(() => map.easeTo({ center: cam.center, zoom: cam.zoom, duration: reduceMotion() ? 0 : 320, easing: EASE })); } }
function syncInert() { panel.inert = !!cardLoc; $('#bar').inert = sheetLay() && !!cardLoc; }
function closeSheet() { if (S.ptab === 'cats') setTab('list'); if (sheetLay() && Sheet.active) Sheet.to(0); }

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
  const none = top.find(x => !x.n && x.area.c);   // nothing in that place: all of them by distance instead, then the nearest ones one by one
  if (none && !locs.length) { const n = { name: none.area.name, c: none.area.c, cat: none.cat }, by = none.all.map(l => [km(n.c, [l.lng, l.lat]), l]).sort((a, b) => a[0] - b[0]), g = 'Kein Standort in ' + n.name;
    out.push({ kind: 'near', near: n, group: g, title: catName(n.cat) + ' in der Nähe', sub: plural(by.length, 'Standort', 'Standorte') + ' nach Entfernung, der nächste ' + kmTo(n, by[0][1]) });
    by.slice(0, 3).forEach(([, l]) => out.push({ kind: 'loc', l, near: n, group: 'Am nächsten', title: l.name, sub: [l.city, kmTo(n, l) + ' entfernt'].filter(Boolean).join(' · ') })); }
  if (!direct.length) addAreas(found.slice(0, 5));
  return out;
}
/* everyday words people type for a service */
const CAT_WORDS = { asb: 'beratung hilfe sozialberatung', alter: 'pflege senioren seniorenheim pflegeheim altenheim sozialstation krankheit wohnen', migration: 'flucht migration integration asyl gefluchtete', schulden: 'schuldnerberatung insolvenz geld', sucht: 'alkohol drogen suchthilfe abhangigkeit', kitas: 'kita kindergarten kindertagesstatte', familie: 'familienberatung jugendhilfe erziehungsberatung eltern', wohnungsnot: 'obdachlos wohnungslos wohnungslosenhilfe notubernachtung', carisatt: 'lebensmittel laden tafel', krisen: 'krisendienst notfall suizid', stromspar: 'energie strom', hospiz: 'sterben trauer hospiz', behinderungen: 'inklusion teilhabe behinderung', frauen: 'frauenhaus gewalt', schwanger: 'schwangerschaft schwangerenberatung', betreuungen: 'rechtliche betreuung', kinderschutz: 'kinderschutz' };
function runSearch() {
  const text = q.value.trim();
  $('#search').classList.toggle('has', !!q.value);
  if (norm(text).length < 2) { sres.classList.remove('open'); q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); return; }
  const items = findAll(text); sItems = []; sres.textContent = '';
  let group = '';
  for (const it of items) {
    if (it.group !== group) { group = it.group; sres.append(h('h6', { role: 'presentation' }, group)); }
    const b = h('button', { role: 'option', id: 'sopt' + sItems.length, tabindex: '-1', onmousedown: e => e.preventDefault(), onclick: () => pick(it) }, h('b', {}, it.title), it.sub ? h('small', {}, it.sub) : null);
    sres.append(b); sItems.push({ item: it, b });
  }
  if (!sItems.length) sres.append(h('div', { class: 'none', role: 'status' }, 'Nichts gefunden für „' + text + '“'), h('button', { class: 'txt', tabindex: '-1', onmousedown: e => e.preventDefault(), onclick: () => { q.value = ''; $('#search').classList.remove('has'); q.blur(); sres.classList.remove('open'); q.setAttribute('aria-expanded', 'false'); openCats(); } }, 'Alle Angebote ansehen'));
  sCur = 0; markCur(); sres.classList.add('open'); q.setAttribute('aria-expanded', 'true');
}
function markCur() { sItems.forEach((s, i) => { s.b.classList.toggle('cur', i === sCur); s.b.setAttribute('aria-selected', i === sCur); }); if (sItems[sCur]) { sItems[sCur].b.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', sItems[sCur].b.id); } }
function pickArea(a) {
  if (a.kind === 'region') setScope(a.key, null);
  else if (a.kind === 'district') { if (a.view !== S.view) { S.region = null; S.district = null; setView(a.view); } setScope(null, a.key); }
  else { const f = districtAt(S.view, a.p.c[0], a.p.c[1]); setScope(null, f.properties.key); }
}
function pick(it) {
  sres.classList.remove('open'); q.blur(); S.near = null;
  if (it.near) {   // the result is the list by distance; a place chosen from it leads back to that list
    q.value = ''; $('#search').classList.remove('has'); S.cats.clear(); S.cats.add(it.near.cat); S.near = it.near; setTab('list'); if (stage() > 1) setScope(null, null); filterChanged();
    if (it.kind === 'loc') focusLocation(it.l, true); else { if (sheetLay()) Sheet.to(1); $('#stitle').focus({ preventScroll: true }); } return;
  }
  if (it.kind === 'loc') { q.value = ''; setTab('list'); focusLocation(it.l); }
  else if (it.kind === 'cat') { q.value = ''; S.cats.clear(); S.cats.add(it.key); setTab('list'); if (stage() > 1) setScope(null, null); filterChanged(); if (sheetLay()) Sheet.to(1); }
  else if (it.kind === 'combo') { q.value = ''; S.cats.clear(); S.cats.add(it.cat); setTab('list'); updateLocSource(); renderCats(); pickArea(it.area); if (sheetLay()) Sheet.to(1); }
  else { q.value = ''; pickArea(it); }
  $('#search').classList.toggle('has', !!q.value);
}
q.addEventListener('input', runSearch);
q.addEventListener('focus', () => { if (q.value.trim().length >= 2) runSearch(); });
q.addEventListener('blur', () => setTimeout(() => sres.classList.remove('open'), 120));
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

/* ------------------------------------------------------------------ responsive shell
   col: name, search and list as a column on the left (desk, flat phone screens) · sheet: search on top, one sheet below (phone, upright tablet, narrow web part) */
let attrib = null;
function setAttrib() {
  if (!map) return; if (attrib) map.removeControl(attrib);
  attrib = new maplibregl.AttributionControl({ compact: compact(), customAttribution: (S.locs.some(l => l.demo) ? 'Standorte: Beispieldaten · ' : '') + 'Grenzen: Erzbistum Berlin, © GeoBasis-DE / BKG' + (Tiles.ok ? '' : ' · Natural Earth') });
  map.addControl(attrib, 'bottom-right'); const shut = () => { const e = $('.maplibregl-ctrl-attrib.maplibregl-compact'); if (e) { e.classList.remove('maplibregl-compact-show'); e.removeAttribute('open'); } const b = $('.maplibregl-ctrl-attrib-button'); if (b) { b.setAttribute('aria-label', 'Quellen anzeigen'); b.title = 'Quellen'; } }; shut(); setTimeout(shut, 0); map.once('idle', shut);
}
function onResize() {
  const w = root.clientWidth, hgt = root.clientHeight; if (!w || !hgt) return; const was = root.dataset.size + root.dataset.lay;
  const sheet = (w < 760 && hgt >= 430) || (w < 1000 && hgt > w), size = sheet || hgt < 430 || w < 760 ? 'compact' : 'wide';
  root.dataset.lay = sheet ? 'sheet' : 'col'; root.dataset.size = size; root.dataset.broad = sheet && w >= 600 ? '1' : '0'; q.placeholder = !sheet && size === 'compact' ? 'Angebot oder Ort' : 'Angebot oder Ort suchen';
  root.dataset.low = !sheet && size === 'wide' && hgt < 820 ? '1' : '0'; root.dataset.xl = w >= 1680 && hgt >= 960 ? '1' : '0';
  if (size + root.dataset.lay !== was || !onResize.done) {
    onResize.done = true; if (sheet) $('#shead').insertBefore($('#seg'), $('#sclr')); else $('#lhead').append($('#seg'));
    S.ptab = 'list'; root.dataset.ptab = 'list'; if (sheet) { Sheet.on(); Sheet.to(0, true); } else Sheet.off(); setAttrib(); if (map && map.getSource('marks')) { renderCats(); renderPanel(); }
  } else if (sheet) Sheet.refresh();
  syncInert(); syncSheetVar();
  if (map) { // turning the phone keeps the area and the open place; the move that resize() reports is not the person's
    nudge = true; map.resize(); nudge = false; clearTimeout(onResize.t);
    onResize.t = setTimeout(() => { const l = cardLoc, b = cardBack; refit(true); if (l) { openCard(l, true, true); cardBack = b; renderHead(); } }, 120);
  }
}
function syncSheetVar() { root.style.setProperty('--sb', (sheetLay() && Sheet.active ? Math.min(Sheet.px, snaps()[1]) : 0) + 'px'); }

/* ------------------------------------------------------------------ boot */
async function boot() {
  try { Object.assign(window.BX_GLYPHS = window.BX_GLYPHS || {}, await (await fetch((typeof BX_DRAFT === 'string' ? BX_DRAFT : '') + 'glyphs.json')).json()); } catch (e) {}
  onResize();
  await Store.init();
  S.settings = await Store.loadSettings();
  if (S.settings.categories) S.categories = S.settings.categories.map(c => Object.assign({}, c));
  try { S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l)); } catch (e) { Store.error = e.message; S.locs = D.locations.map(l => Object.assign({}, l)); }
  S.locs.forEach(assign);
  (LS.get('bx.cats', []) || []).forEach(k => S.categories.some(c => c.key === k) && S.cats.add(k));
  indexSites();
  await Tiles.init();
  await setupWorker();
  const prov = await resolveProvider();
  const bb = D.bistum.properties.bbox;
  map = new maplibregl.Map({ locale: { 'Map.Title': 'Karte. Alle Standorte stehen auch in der Liste.' }, container: $('#map'), style: baseStyle(prov), bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], fitBoundsOptions: { padding: padding() },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 17, renderWorldCopies: false, fadeDuration: 200 });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); setAttrib();
  window.__bx = { map, S, setScope, setView, focusLocation, openAdmin, Store, Tiles, root, findAll, demo, Relief };
  map.on('styleimagemissing', e => addPinImage(e.id));
  // a detail map is only dropped when its tiles fail and none has ever loaded (single missing tiles at the coverage edge are normal)
  let bmOk = 0, bmErr = 0;
  map.on('sourcedata', e => { if (e.tile && String(e.sourceId).startsWith('bm')) bmOk++; });
  map.on('styledata', () => { bmOk = 0; bmErr = 0; });
  map.on('error', e => { if (e && e.error && (!e.sourceId || window.BX_DEBUG)) console.warn('[Bistumsexplorer]', e.error.message || e.error);
    if (e && e.sourceId && String(e.sourceId).startsWith('bm') && S.providerOk && ++bmErr >= 6 && !bmOk) { S.providerOk = false; S.provStatus[(S.used || {}).id] = false; applyStage(); } });
  const ready = () => { addRelief(); updateLocSource(); applyStage(); refit(true); };
  map.on('load', () => {
    ready(); $('#boot').classList.add('done'); setTimeout(() => $('#boot') && $('#boot').remove(), 300); root.classList.add('ready'); intro();
    if (location.hash === '#verwaltung') openAdmin();
    map.on('style.load', ready);         // after a change of the base map in the Verwaltung
  });
  map.on('move', moveLabels);
  let labelZoom = 0;
  map.on('moveend', () => { if (flying) return; if (!nudge) onUserMoveEnd(); if (flying) return; if (stage() === 1) sceneFor(); refine(); updateMarks(); if (Math.abs(map.getZoom() - labelZoom) > 0.05 || !labelBox || !labelBox.classList.contains('on')) { labelZoom = map.getZoom(); placeLabels(); } });
  map.on('wheel', e => { const o = e.originalEvent, r = map.getCanvas().getBoundingClientRect(); lastPoint = [o.clientX - r.left, o.clientY - r.top]; }); map.on('dragstart', () => { lastPoint = null; lift(null); }); map.on('dblclick', e => { lastPoint = [e.point.x, e.point.y]; });
  map.on('mousemove', onMapMove);
  map.on('mouseout', clearHover); map.on('zoomstart', clearHover);
  map.on('touchstart', e => { if (flying || e.points.length > 1) return lift(null); const a = areaAt(e.point); if (a && !(a.kind === 'district' && a.key === S.district)) lift(a); });   // the tile answers to the finger
  map.on('touchend', () => setTimeout(() => { if (!flying) lift(null); }, 120)); map.on('touchcancel', () => lift(null));
  map.on('click', onMapClick);
  root.addEventListener('touchstart', () => { touchMode = true; }, { passive: true, capture: true });
  root.addEventListener('mousemove', e => { if (e.movementX || e.movementY) touchMode = touchMode && e.sourceCapabilities ? e.sourceCapabilities.firesTouchEvents : false; }, { passive: true, capture: true });
  $('#zin').onclick = () => { lastPoint = null; map.zoomIn({ duration: 250 }); };
  $('#zout').onclick = () => { lastPoint = null; map.zoomOut({ duration: 250 }); };
  $('#home').onclick = () => setScope(null, null); $('#back').onclick = goBack; $('#sclr').onclick = clearCats; $('#allbtn').onclick = openCats;
  $('#sback').onclick = () => { setTab('list'); Sheet.to(1); $('#sname').focus({ preventScroll: true }); }; $('#sopen').onclick = () => Sheet.to(Sheet.index ? 0 : 1);
  root.querySelectorAll('#seg button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  setTab('list');
  $('#admbtn').addEventListener('click', openAdmin);
  if (!mayAdmin()) $('#admbtn').remove();
  adm.addEventListener('mousedown', e => { if (e.target === adm) closeAdmin(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (document.activeElement !== document.body && !e.composedPath().includes(root))) return;
    if (picking) pickDone(null); else if (adm.classList.contains('on')) { if (editing) { editing = null; renderAdmin(); } else closeAdmin(); }
    else if (sheetLay() && !cardLoc && Sheet.index > 0) Sheet.to(0); else if (cardLoc || S.ptab === 'cats' || stage() > 1) goBack();
  });
  new ResizeObserver(onResize).observe(root);
}
/* the states of the screenshot bench */
async function demo(s) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), one = S.locs.find(l => l.name === 'Integrationszentrum Mitte') || S.locs[0], type = t => { q.focus(); q.value = t; q.dispatchEvent(new Event('input', { bubbles: true })); };
  if (s === 'filter') { for (const w of ['Schulden', 'Sucht']) S.cats.add(S.categories.find(c => c.name.includes(w)).key); filterChanged(); if (sheetLay()) Sheet.to(1, true); }
  if (s === 'region') setScope('berlin', null); if (s === 'region2') setScope('vorpommern', null); if (s === 'region3') setScope('brandenburg', null);
  if (s === 'bezirk') setScope(null, one._d[S.view]); if (s === 'karte') focusLocation(one); if (s === 'pfarreien') setView('pf');
  if (s === 'suche') type('sucht'); if (s === 'leer') type('xyz');
  if (s === 'liste') { setTab('list'); if (sheetLay()) Sheet.to(1, true); } if (s === 'angebote') openCats();
  await wait(60);
}
const start = () => boot().catch(e => { $('#boot').textContent = 'Die Karte konnte nicht geladen werden. Bitte laden Sie die Seite neu.'; console.error(e); });
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('500 14px Figtree'), document.fonts.load('600 14px Figtree')]), new Promise(r => setTimeout(r, 1500))]).then(start, start); else start();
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
