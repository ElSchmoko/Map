/* Bistumsexplorer – Erzbistum Berlin
   Self-contained: MapLibre GL + bundled border/base data. No API key required. */
function BX_START(root, USERCFG) {
'use strict';

/* ------------------------------------------------------------------ config */
const CONFIG = Object.assign({
  adminEnabled: true,
  sharepoint: { siteUrl: '', locationsList: 'Bistumsexplorer Standorte', settingsList: 'Bistumsexplorer Einstellungen', backupList: 'Bistumsexplorer Sicherungen' },
  geocoder: 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=de&q={q}',
  tilesUrl: (typeof BX_BASE === 'string' ? BX_BASE : '') + 'tiles/',   // folder with the bundled OpenStreetMap tiles; optional
}, window.BX_CONFIG || {}, USERCFG || {});
CONFIG.sharepoint = Object.assign({ siteUrl: '', locationsList: 'Bistumsexplorer Standorte', settingsList: 'Bistumsexplorer Einstellungen', backupList: 'Bistumsexplorer Sicherungen' }, (window.BX_CONFIG || {}).sharepoint, (USERCFG || {}).sharepoint);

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
/*@ zeichen.js */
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
  let c = S.categories.find(c => c.key === t) || S.categories.find(c => norm(c.name) === n) || S.categories.find(c => (c.was || []).some(w => w === t || norm(w) === n));   // was: earlier names and merged services
  if (!c) { c = { key: 'c-' + n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name: t }; S.categories.push(c); }
  return c.key;
}
const hasPos = l => isFinite(l.lat) && isFinite(l.lng) && l.lat != null && l.lng != null;
function assign(loc) {
  loc.cats = [...new Set((loc.cats || []).map(catKeyFor).filter(Boolean))];
  loc._d = {}; loc._r = {};
  if (hasPos(loc)) for (const v of ['pol', 'pf']) { const f = districtAt(v, loc.lng, loc.lat); loc._d[v] = f.properties.key; loc._r[v] = f.properties.region; }
  const areaName = v => loc._d[v] ? distIdx[v][loc._d[v]].properties.name : '';
  loc._s = norm([loc.name, loc.house, loc.street, loc.zip, loc.city, loc.cats.map(catName).join(' '), areaName('pol'), areaName('pf'), REGION_NAME[loc._r.pol] || ''].join(' '));
}
/* one address, one place: every Dienst is an entry of its own, the map shows one pin for all at the same address (or on the same spot) */
const strKey = s => norm(s).replace(/str(asse|\.)?(?=[\s\d]|$)/g, 'str').replace(/[^a-z0-9]+/g, '');
const addrKey = l => l.street ? strKey(l.street) + '|' + (String(l.zip || '').trim() || norm(l.city)) : hasPos(l) ? posKey(l) : 'x-' + l.id;
const posKey = l => (+l.lat).toFixed(5) + ',' + (+l.lng).toFixed(5);
const nameSort = (a, b) => a.name.localeCompare(b.name, 'de');
function groupPlaces() {
  const byAddr = new Map(), byPos = new Map();
  for (const l of S.locs.slice().sort(nameSort)) {
    l._p = null; if (l.active === false || !l._d.pol) continue;
    const ak = addrKey(l), pk = posKey(l), same = byAddr.get(ak) || [];
    let p = same.find(p => km([p.lng, p.lat], [l.lng, l.lat]) < 0.3) || byPos.get(pk);
    if (!p) { p = { key: ak + (same.length ? '#' + same.length : ''), lng: l.lng, lat: l.lat, name: '', locs: [] }; same.push(p); byAddr.set(ak, same); byPos.set(pk, p); }
    p.locs.push(l); l._p = p; p.name = p.name || l.house || ''; l._d = p.locs[0]._d; l._r = p.locs[0]._r;
  }
}
const reindex = () => { S.locs.forEach(assign); groupPlaces(); };
const nPlaces = ls => new Set(ls.map(l => l._p)).size;
const placeTitle = p => p.name || p.locs[0].street || p.locs[0].name;
const dienste = n => plural(n, 'Dienst', 'Dienste');
const catName = k => (S.categories.find(c => c.key === k) || { name: k }).name;

/* ------------------------------------------------------------------ data store (SharePoint list or local) */
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
             set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
             del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

const Store = {
  mode: 'local', error: '', _setOk: false, _setErr: '', canEdit: false, isEditor: false,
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
      headers['Content-Type'] = opt.type || 'application/json;odata=nometadata';
      if (!this._digest || Date.now() > this._digestExp) {
        const r = await fetch(this.siteUrl() + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' }, credentials: 'include' });
        if (!r.ok) throw new Error('Anmeldung fehlgeschlagen (' + r.status + ')');
        const j = await r.json(); this._digest = j.FormDigestValue; this._digestExp = Date.now() + (j.FormDigestTimeoutSeconds - 60) * 1000;
      }
      headers['X-RequestDigest'] = this._digest;
    }
    const r = await fetch(/^https?:/.test(path) ? path : this.siteUrl() + path, Object.assign({ credentials: 'include' }, opt, { headers }));
    if (!r.ok) { let t = ''; try { t = (await r.json())['odata.error'].message.value; } catch (e) {} throw Object.assign(new Error(t || 'SharePoint antwortet mit ' + r.status), { status: r.status }); }
    return r.status === 204 ? null : r.json().catch(() => null);
  },
  list(name) { return "/_api/web/lists/getbytitle('" + encodeURIComponent(name.replace(/'/g, "''")) + "')"; },
  fromItem(it) {
    return { id: 'sp-' + it.Id, spId: it.Id, name: it.Title || '', house: it.Haus || '', cats: (Array.isArray(it.Kategorien) ? it.Kategorien : String(it.Kategorien || '').split(/[;\n]+/)).map(s => s.trim()).filter(Boolean), extra: it.Adresszusatz || '',
      street: it.Strasse || '', zip: it.PLZ || '', city: it.Ort || '', phone: it.Telefon || '', email: it.EMailAdresse || '', web: it.Website || '',
      hours: it.Oeffnungszeiten || '', desc: it.Beschreibung || '', lat: it.Lat == null || it.Lat === '' ? NaN : +it.Lat, lng: it.Lng == null || it.Lng === '' ? NaN : +it.Lng, active: it.Aktiv !== false };
  },
  toItem(l) {   // categories are written as their names, readable and editable in the list itself
    const it = { Title: l.name, Kategorien: (l.cats || []).map(catName).join('; '), Strasse: l.street || '', PLZ: l.zip || '', Ort: l.city || '', Haus: l.house || '', Adresszusatz: l.extra || '', Telefon: l.phone || '', EMailAdresse: l.email || '', Website: l.web || '',
      Oeffnungszeiten: l.hours || '', Beschreibung: l.desc || '', Lat: hasPos(l) ? l.lat : null, Lng: hasPos(l) ? l.lng : null, Aktiv: l.active !== false };
    if (this.fields) for (const k in it) if (k !== 'Title' && !this.fields.has(k)) delete it[k];   // a column the list does not have yet is left out
    return it;
  },
  async init() {
    this.mode = 'local'; this.error = ''; this.isEditor = false; this.canEdit = false;
    if (CONFIG.dataUrl) {   // the public website has no access to the list: it reads the file made in Verwaltung
      this.mode = 'file';
      try { const r = await fetch(CONFIG.dataUrl, { cache: 'no-cache' }); if (!r.ok) throw 0; this.file = await r.json(); if (!Array.isArray(this.file.locations)) throw 0; }
      catch (e) { throw Object.assign(new Error('Standortdatei nicht lesbar: ' + CONFIG.dataUrl), { shown: 'Die Standorte konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.' }); }
      return;
    }
    if (!this.siteUrl()) return;
    try {   // Verwaltung is for people who can edit the SharePoint site (members with "Bearbeiten", owners); anything unclear counts as no
      const w = await this.sp('/_api/web/EffectiveBasePermissions');
      this.isEditor = !!(w && w.Low != null && (Number(w.Low) & 4) !== 0);   // EditListItems
    } catch (e) { this.isEditor = false; }
    try {
      const j = await this.sp(this.list(this.cfg.locationsList) + '?$select=Id,EffectiveBasePermissions'); this.mode = 'sharepoint';
      try { this.fields = new Set((await this.sp(this.list(this.cfg.locationsList) + '/fields?$select=InternalName')).value.map(f => f.InternalName)); } catch (e) { this.fields = null; }
      const low = j && j.EffectiveBasePermissions ? Number(j.EffectiveBasePermissions.Low) : NaN; this.listId = j && j.Id;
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
    return this.mode === 'file' ? this.file.locations : LS.get('bx.locations', null) || D.locations;
  },
  async saveLocation(l, all) {
    if (this.mode === 'sharepoint') {
      await this.before();
      if (l.spId) await this.sp(this.list(this.cfg.locationsList) + '/items(' + l.spId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body: JSON.stringify(this.toItem(l)) });
      else { const j = await this.sp(this.list(this.cfg.locationsList) + '/items', { method: 'POST', body: JSON.stringify(this.toItem(l)) }); l.spId = j.Id; l.id = 'sp-' + j.Id; }
      return;
    }
    if (!LS.set('bx.locations', all.map(clean))) throw new Error('Speichern im Browser nicht möglich.');
  },
  async deleteLocation(l, all) {
    if (this.mode === 'sharepoint') { await this.before(); return this.sp(this.list(this.cfg.locationsList) + '/items(' + l.spId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'DELETE' } }); }
    if (!LS.set('bx.locations', all.map(clean))) throw new Error('Speichern im Browser nicht möglich.');
  },
  async loadSettings() {
    if (this.mode === 'sharepoint') {
      try {
        const j = await this.sp(this.list(this.cfg.settingsList) + "/items?$filter=Title eq 'config'&$top=1"); this._setOk = true;
        if (j.value[0]) { this._setId = j.value[0].Id; this._setErr = ''; return JSON.parse(j.value[0].Wert || '{}'); } this._setErr = '';
      } catch (e) { this.error = 'Einstellungsliste: ' + e.message; this._setErr = e.status === 404 ? '' : e.message; this._setOk = false; }
      return {};
    }
    return this.mode === 'file' ? this.file.settings || {} : LS.get('bx.settings', {});
  },
  async saveSettings(s) {
    if (this.mode === 'sharepoint') {
      if (this._setErr) throw new Error('Die Einstellungen ließen sich beim Öffnen nicht lesen (' + this._setErr + '). Damit nichts überschrieben wird, bitte die Seite neu laden.');
      await this.before();
      const body = JSON.stringify({ Title: 'config', Wert: JSON.stringify(s) });
      if (this._setId) await this.sp(this.list(this.cfg.settingsList) + '/items(' + this._setId + ')', { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body });
      else this._setId = (await this.sp(this.list(this.cfg.settingsList) + '/items', { method: 'POST', body })).Id;
      return;
    }
    if (!LS.set('bx.settings', s)) throw new Error('Speichern im Browser nicht möglich.');
  },
/*@ sicherung.js */
  async provision() {
    const mk = async (title, fields) => {
      await this.ensureList(title, 100);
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
    await this.ensureList(this.cfg.backupList, 101);
    try { this.fields = new Set((await this.sp(this.list(this.cfg.locationsList) + '/fields?$select=InternalName')).value.map(f => f.InternalName)); } catch (e) {}
    this.bak.day = '';
  },
};
const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const BACKUP_NAME = /^bistumsexplorer-(\d{4}-\d\d-\d\d)(?:-(\d\d)(\d\d)-([a-z-]+))?\.json$/;
const backupName = label => 'bistumsexplorer-' + today() + (label ? '-' + new Date().toTimeString().slice(0, 5).replace(':', '') + '-' + label : '') + '.json';
const backupData = (locations, settings) => ({ art: 'bistumsexplorer-sicherung', stand: new Date().toISOString(), settings, locations: locations.map(l => { const o = clean(l); delete o.demo; return o; }) });
const SP_FIELDS = [['Kategorien', 'Note', 'RichText="FALSE"'], ['Strasse', 'Text'], ['PLZ', 'Text'], ['Ort', 'Text'], ['Haus', 'Text'], ['Adresszusatz', 'Text'], ['Telefon', 'Text'], ['EMailAdresse', 'Text'],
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

/* the map renderer's worker: a file next to the script. SharePoint's content security policy allows workers only from the own address, so no blob there */
const sayBoot = text => { throw Object.assign(new Error(text), { shown: 'Die Karte konnte nicht geladen werden. ' + text }); };
async function setupWorker() {
  if (typeof BX_WORKER_FILE === 'undefined' || !BX_WORKER_FILE) return;
  let url = CONFIG.workerUrl || (BX_BASE ? BX_BASE + BX_WORKER_FILE : '');
  if (!url) return;
  const own = new URL(url, location.href).origin === location.origin; let r = null;
  try { r = await fetch(url); } catch (e) {}
  if (location.protocol !== 'file:' && !(r && r.ok)) sayBoot(own ? 'Die Datei ' + BX_WORKER_FILE + ' fehlt neben bistumsexplorer.js.' : 'Die Dateien liegen unter einer anderen Adresse als diese Seite (' + new URL(url, location.href).host + ').');
  if (!own) {   // elsewhere the file is fetched and started from a blob, which works only without such a policy
    url = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
    try { await new Promise((done, no) => { const w = new Worker(url); w.onerror = no; setTimeout(() => { w.terminate(); done(); }, 150); }); }
    catch (e) { sayBoot('Die Sicherheitsrichtlinie dieser Seite blockiert Dateien von ' + new URL(BX_BASE, location.href).host + '. Bitte alle Dateien in dieselbe SharePoint-Umgebung legen.'); }
  }
  maplibregl.setWorkerUrl(url);
}

/* The drawing: borders redrawn as few closed, softened shapes (outline, districts and Berlin share their lines, so nothing doubles up).
   Made once from the exact borders; those stay in charge of which location belongs to which area. ov: whole Erzbistum, rg: regions, be: Berlin */
const GEO = /*@ grenzen.json */null;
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
  const around = (v, key) => { const s = SET[v].berlin.keys.includes(key) ? SET[v].berlin : SET[v].other, k = s.keys.indexOf(key); return feat({ type: 'MultiLineString', coordinates: s.arcs.filter(a => a.l !== k && a.r !== k).map(a => a.c) }); };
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
/* Round an open district its neighbours stay faintly visible: "cut" is a thin veil there, and this picture of the distance
   to the district whitens it further until nothing is left. Beyond the picture "far" is plain white. */
const NEAR = 0.5, REACH = 0.21;          // how much shows at the border, and how far it reaches (share of the district's size)
const latOf = y => Math.atan(Math.exp(y * Math.PI / 180)) * 360 / Math.PI - 90;
function fadeOf(f) {
  const N = 256, g = f.geometry, b = f.properties.bbox, y0 = -mercY(b[1]), y1 = -mercY(b[3]), reach = REACH * Math.sqrt((b[2] - b[0]) * (y1 - y0)), pad = reach * 1.08;
  const X = b[0] - pad, Y = y1 + pad, W = b[2] - b[0] + 2 * pad, H = y1 - y0 + 2 * pad, q = Math.max(W, H) / N, w = Math.ceil(W / q), hh = Math.ceil(H / q);
  const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d', { willReadFrequently: true }); x.beginPath();
  for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const ring of p) { ring.forEach((a, i) => x[i ? 'lineTo' : 'moveTo']((a[0] - X) / q, (Y + mercY(a[1])) / q)); x.closePath(); }
  x.fill('evenodd'); const im = x.getImageData(0, 0, w, hh), d = new Float64Array(w * hh); for (let i = 0; i < d.length; i++) d[i] = im.data[i * 4 + 3] > 127 ? 0 : 1e9;
  // squared distance to the district, exact, first along the columns, then along the rows (Felzenszwalb)
  const pass = (o, step, n) => { const v = [0], z = [-Infinity, Infinity], F = new Float64Array(n); for (let i = 0; i < n; i++) F[i] = d[o + i * step]; let k = 0;
    for (let i = 1; i < n; i++) { let t; while ((t = (F[i] + i * i - F[v[k]] - v[k] * v[k]) / (2 * i - 2 * v[k])) <= z[k]) k--; v[++k] = i; z[k] = t; z[k + 1] = Infinity; }
    k = 0; for (let i = 0; i < n; i++) { while (z[k + 1] < i) k++; d[o + i * step] = (i - v[k]) * (i - v[k]) + F[v[k]]; } };
  for (let i = 0; i < w; i++) pass(i, w, hh); for (let i = 0; i < hh; i++) pass(i * w, 1, w);
  for (let i = 0; i < d.length; i++) { const t = Math.min(1, Math.sqrt(d[i]) * q / reach); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = Math.round(255 * (1 - (1 - t) ** 1.6)); }
  x.putImageData(im, 0, 0);
  const box = m => [[X + m, latOf(Y - m)], [X + w * q - m, latOf(Y - m)], [X + w * q - m, latOf(Y - hh * q + m)], [X + m, latOf(Y - hh * q + m)]], hole = box(2 * q);
  return { canvas: c, coordinates: box(0), far: cutOf({ geometry: { type: 'Polygon', coordinates: [hole.concat([hole[0]])] } }) };
}
function drawFade() {
  if (map.getLayer('fade')) map.removeLayer('fade'); if (map.getSource('fade')) map.removeSource('fade');
  const f = S.district && fadeOf(areaShape()); map.getSource('far').setData(f ? f.far : fcOf()); if (!f) return;
  map.addSource('fade', { type: 'canvas', canvas: f.canvas, coordinates: f.coordinates, animate: false });
  map.addLayer({ id: 'fade', type: 'raster', source: 'fade', paint: { 'raster-fade-duration': 0 } }, 'far');
}
function baseStyle(prov) {
  const z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
  const K = ['get', 'kind'], KD = ['get', 'kind_detail'], lit = a => ['literal', a], T = Tiles.ok;
  const gj = data => ({ type: 'geojson', data, tolerance: 0.06 });   // keep the round corners
  const src = {
    pol: gj(FINE.pol), pf: gj(FINE.pf), land: gj(OV[S.view].outline), cut: gj(fcOf()), far: gj(fcOf()), all: gj(OV[S.view].outline),
    locs: gj(locFC()), ovd: gj(dotFC()), nb: gj(fcOf()), act: gj(actFC()),
  };
  for (const v of ['pol', 'pf']) { src['ov-' + v] = gj(OV[v].regions); src['ov-' + v + '-b'] = gj(fcOf(BLOB[v])); src['ov-' + v + '-l'] = gj(fcOf(OV[v].lines)); src['ov-' + v + '-r'] = gj(fcOf(OV[v].regLines)); }
  const L = [{ id: 'bg', type: 'background', paint: { 'background-color': BG } }, { id: 'land-nb', type: 'fill', source: 'all', paint: { 'fill-color': LAND, 'fill-opacity': 0 } }, { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': LAND } }];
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
  L.push({ id: 'nb-line', type: 'line', source: 'nb', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#e2dedb', 'line-width': 1 } });
  L.push({ id: 'cut', type: 'fill', source: 'cut', paint: { 'fill-color': BG, 'fill-antialias': false, 'fill-opacity': 1 } });
  L.push({ id: 'loc-nb', type: 'circle', source: 'locs', filter: ['==', ['get', 'id'], '_'], paint: { 'circle-radius': 3.5, 'circle-color': RED, 'circle-opacity': NEAR, 'circle-stroke-width': 0 } });
  L.push({ id: 'far', type: 'fill', source: 'far', paint: { 'fill-color': BG, 'fill-antialias': false } });
  for (const v of ['pol', 'pf']) {
    const vis = { visibility: S.view === v ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' };
    L.push(
      { id: v + '-ov-l', type: 'line', source: 'ov-' + v + '-l', layout: vis, paint: { 'line-color': '#d6d1ce', 'line-width': 1 } },
      { id: v + '-ov-r', type: 'line', source: 'ov-' + v + '-r', layout: vis, paint: { 'line-color': '#a39d99', 'line-width': 1.2 } },
      { id: v + '-ov-berlin', type: 'fill', source: 'ov-' + v + '-b', layout: { visibility: vis.visibility }, paint: { 'fill-color': hot(RED_D, RED) } });
  }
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
/* inside another page: the wheel and one finger keep scrolling that page, and the map lines up with its text */
let framed = true; try { framed = window.self !== window.top; } catch (e) {}
const embedded = framed || root.clientHeight < innerHeight * 0.92 || root.clientWidth < innerWidth * 0.92;
const small = () => P.W < 480 || P.H < 480;
function measurePage() {
  const W = P.W = root.clientWidth, H = P.H = root.clientHeight;
  P.layout = (W >= 900 && W / H > 0.95) || (W >= 700 && W / H > 1.2) || (W >= 560 && H < 480) ? 'col' : 'sheet';
  P.short = H < 480;
  P.m = embedded && W >= 480 ? 12 : P.short ? 24 : W < 480 ? 16 : W < 900 ? 32 : W < 1700 ? 48 : 64;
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
  return map.cameraForBounds([[l._p.lng, l._p.lat], [l._p.lng, l._p.lat]], { padding: padding(), maxZoom: min });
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
  if (wasDistrict) { const anchor = S.sticky && S.sticky._p || { lng: c.lng, lat: c.lat }; d = districtAt(v, anchor.lng, anchor.lat).properties.key; }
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
  // the open area is cut out of the page: white all around it, a district fades into its neighbours
  map.getSource('land').setData(areaShape()); if (st > 1) map.getSource('cut').setData(cutOf(areaShape())); op('cut', 'fill-opacity', st === 3 ? 1 - NEAR : st > 1 ? 1 : 0);
  op('land-nb', 'fill-opacity', st === 3 ? 1 : 0); map.getSource('all').setData(OV[v].outline); drawFade();
  op('edge', 'line-width', slim ? 1.25 : P.W > 1700 ? 1.8 : 1.5);
  op(v + '-ov-l', 'line-opacity', st === 1 ? 1 : 0); op(v + '-ov-r', 'line-opacity', st === 1 ? 1 : 0); op(v + '-ov-berlin', 'fill-opacity', st === 1 ? 1 : 0);
  op(v + '-ov-r', 'line-width', slim ? 1 : 1.2); op(v + '-ov-l', 'line-width', slim ? 0.8 : 1);
  const few = nPlaces(visibleLocs().filter(l => l._r[v] === 'berlin')) <= FEW();
  op(v + '-ov-berlin', 'fill-color', few ? ['case', ['boolean', ['feature-state', 'hover'], false], '#f6d3cf', '#fae3e0'] : ['case', ['boolean', ['feature-state', 'hover'], false], RED_D, RED]);
  map.getSource('nb').setData(st === 2 ? GEOM.within(v, S.region) : st === 3 ? GEOM.around(v, S.district) : fcOf());
  op('nb-line', 'line-color', st === 2 ? '#bdb7b4' : '#8f8985'); op('nb-line', 'line-width', st === 2 ? slim ? 1 : 1.25 : 1);
  updateLocLayers(); renderHead(); renderPanel(); clearHover(); drawLocator();
  say(scopeName() + ', ' + plural(countIn(), 'Standort', 'Standorte'));
}
function stepUp() { if (S.sticky) cardBack(); else if (S.district) setScope(S.region, null); else if (S.region) setScope(null, null); }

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
const siteOf = l => l && l._p && S.sites.get(l._p.key) || null;   // the pin a Dienst belongs to; none if nothing there fits the filter
const siteName = s => s.locs.length > 1 ? placeTitle(s.p) : s.lead.name;
const pinR = n => (n > 1 ? 10 : 6.5) - (small() ? 1 : 0);
function locFC() {
  const v = S.view; locById.clear(); S.locs.forEach((l, i) => { l._i = i; locById.set(l.id, l); });
  const sites = new Map();
  for (const l of visibleLocs()) { const p = l._p; let s = sites.get(p.key); if (!s) sites.set(p.key, s = { key: p.key, p, lng: p.lng, lat: p.lat, locs: [] }); s.locs.push(l); }
  for (const s of sites.values()) { s.locs.sort(nameSort); s.lead = s.locs[0]; }
  S.sites = sites;
  // the overview shows one dot per place: dots that would lie on each other are left out (the number says how many)
  S.dotW = P.W ? homeBox().w : 0; const kmPx = P.W ? S.dotW / 230 : 2, gap = (small() ? 6.4 : 7.6) / kmPx, kept = [];
  const ring = ringsOf(BLOB[S.view]);   // a dot on the edge of the red shape would read as a flaw
  for (const s of sites.values()) { const c = [s.lng, s.lat]; s.solo = !kept.some(k => km(k, c) < gap) && (s.lead._r[S.view] === 'berlin' || !inFeature(c[0], c[1], BLOB[S.view]) && kmLine(c, ring) >= gap * 0.75); if (s.solo) kept.push(c); }
  return fcOf([...sites.values()].map(s => { const l = s.lead;
    return { type: 'Feature', id: l._i, properties: { id: l.id, r: l._r[v], d: l._d[v], n: s.locs.length, o: s.solo }, geometry: { type: 'Point', coordinates: [s.lng, s.lat] } }; }));
}
/* overview and region are drawings: a dot that would sit on the line of the coast stands a little inside it */
function kmLine(p, rings) {                 // distance to the nearest line, in km
  const kx = 111.3 * Math.cos(p[1] * Math.PI / 180), ky = 111.3; let m = 1e9;
  for (const r of rings) for (let i = 1; i < r.length; i++) { const ax = (r[i - 1][0] - p[0]) * kx, ay = (r[i - 1][1] - p[1]) * ky, dx = (r[i][0] - r[i - 1][0]) * kx, dy = (r[i][1] - r[i - 1][1]) * ky, t = clamp(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1), 1), d = Math.hypot(ax + dx * t, ay + dy * t); if (d < m) m = d; }
  return m;
}
function dotFC() {
  const st = stage(), v = S.view, vl = visibleLocs(), n = r => nPlaces(vl.filter(l => l._r[v] === r)); S.dots = []; if (!S.sites || st === 3 || st === 2 && n(S.region) > FEW()) return fcOf();
  const f = areaShape(), rings = ringsOf(f), px = !P.W ? 0.5 : st === 1 ? 230 / homeBox().w : 47000 / 512 / Math.pow(2, fitZoom.region || 8) * 0.52, need = (small() ? 5 : 7) * px, all = n('berlin') <= FEW();
  const ok = c => inFeature(c[0], c[1], f) && kmLine(c, rings) >= need;
  S.dots = [...S.sites.values()].filter(s => st === 1 ? s.solo && (all || s.lead._r[v] !== 'berlin') : s.lead._r[v] === S.region).map(s => { const c = [s.lng, s.lat];
    if (!ok(c) && !(st === 1 && s.lead._r[v] === 'berlin')) for (let d = 0.25, hit = null; d <= 4 && !hit; d += 0.25) for (let a = 0; a < 16 && !hit; a++) { const q = [c[0] + Math.cos(a * Math.PI / 8) * d * need / 67, c[1] + Math.sin(a * Math.PI / 8) * d * need / 111]; if (ok(q)) { hit = q; return { s, c: q }; } }
    return { s, c }; });
  if (st === 1) S.dots = S.dots.filter((d, i) => !S.dots.slice(0, i).some(o => km(o.c, d.c) < need * 0.9));
  return fcOf(S.dots.map(({ s, c }) => ({ type: 'Feature', properties: { id: s.lead.id }, geometry: { type: 'Point', coordinates: c } })));
}
function actFC() {
  const l = S.active, s = siteOf(l), n = s ? s.locs.length : 1;
  return fcOf(s ? [{ type: 'Feature', properties: { id: l.id, n: isPin(l) ? n : 1, r: isPin(l) ? pinR(n) : 4 }, geometry: { type: 'Point', coordinates: [s.lng, s.lat] } }] : []);
}
function setActive(l) { if (S.active === l) return; S.active = l; if (map.getSource('act')) map.getSource('act').setData(actFC()); }
function updateLocSource() { if (map.getSource('locs')) { map.getSource('locs').setData(locFC()); map.getSource('ovd').setData(dotFC()); } }
function updateLocLayers() {
  if (!map.getLayer('loc-ov')) return;
  const st = stage(), none = ['==', ['get', 'id'], '_'], inDist = ['==', ['get', 'd'], S.district || '_'], multi = ['>', ['get', 'n'], 1];
  // Berlin's 214 stand as one shape; single dots only where few enough to be read
  map.getSource('ovd').setData(dotFC()); map.setPaintProperty('loc-ov', 'circle-radius', st === 1 ? (small() ? 2.5 : 3.5) : small() ? 3 : 4.5);
  map.setFilter('loc-pins-in', st === 3 ? inDist : none); map.setFilter('loc-nb', st === 3 ? ['!=', ['get', 'd'], S.district] : none); map.setPaintProperty('loc-nb', 'circle-radius', small() ? 2.75 : 3.5); map.setFilter('loc-n', st === 3 ? ['all', inDist, multi] : none);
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
  for (const f of fs) { const l = locById.get(f.properties.id); if (!l) continue; const p = map.project([l._p.lng, l._p.lat]), d = Math.hypot(p.x - point.x, p.y - point.y); if (d < bd) { bd = d; best = l; } }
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
  const vl = visibleLocs(), n = r => nPlaces(vl.filter(l => l._r[v] === r)), total = Math.max(1, nPlaces(vl)), most = Math.max(1, ...REGIONS.map(n)), pad = slim ? 8 : 12;
  // under the rule the coast runs back towards the name: smaller type where the two would nearly touch
  const free = p0.x + Math.min(...leftEdge.slice(Math.round((WEST + pad / hgt) * 100), Math.round((WEST + (pad + 25) / hgt) * 100) + 1)) * w - ax - 16;
  const nm = slim ? 14 : P.short || hgt < 620 || textWidth(REGION_NAME.brandenburg, 20, 600, -0.01) > free ? 16 : 20, nameW = textWidth(REGION_NAME.brandenburg, nm, 600, -0.01), figW = textWidth(String(n('brandenburg')), 36, NW, NT);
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
  const v = S.view, clip = clipBox(), slim = small(), q = slim ? 2 : 4, vl = visibleLocs().filter(l => l._r[v] === S.region), cnt = k => nPlaces(vl.filter(l => l._d[v] === k));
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
  const pts = sites.map(s => { const p = map.project([s.lng, s.lat]), r = pinR(s.locs.length) + 2; return { s, p, r, box: rect(p.x - r, p.y - r, 2 * r, 2 * r) }; }), pins = pts.map(t => t.box), block = uiRects(), wire = connPath();
  if (wire) wire.pts.slice(1).forEach(([x, y], i) => { const [a, b] = wire.pts[i]; block.push(rect(Math.min(a, x) - 2, Math.min(b, y) - 2, Math.abs(x - a) + 4, Math.abs(y - b) + 4)); });
  const beside = (t, text, weight, wrap, gap, extra) => {
    const one = textWidth(text, fs, weight, 0), two = one > wrap ? lines2(text) : null, ls = two || [text], lw = ls.map(l => textWidth(l, fs, weight, 0) + 2), w = Math.max(...lw), hh = ls.length * fs * 1.2, g = t.r + (extra || 0) + 5;
    for (const [x, y, al] of [[t.p.x + g, t.p.y - hh / 2, 'left'], [t.p.x - g - w, t.p.y - hh / 2, 'right'], [t.p.x - w / 2, t.p.y + g - 1, 'center'], [t.p.x - w / 2, t.p.y - g - hh + 1, 'center']]) {
      const r = rect(x, y, w, hh); const rows = lw.map((v, i) => rect(al === 'left' ? x : al === 'right' ? x + w - v : x + (w - v) / 2, y + i * fs * 1.2, v, fs * 1.2));   // a short second line leaves room for a pin
      if (inC(r) && within(r) && !pins.some(o => o !== t.box && rows.some(q => meets(q, o, 3))) && !block.some(o => meets(r, o, gap))) return { r, ls, al }; } return null; };
  const put = (hit, cls, open) => { block.push(hit.r); const el = h(open ? 'button' : 'span', { class: cls, style: `width:${Math.ceil(hit.r.w)}px;font-size:${fs}px;text-align:${hit.al || 'center'}`, 'aria-hidden': open ? 'true' : null, tabindex: open ? '-1' : null, onclick: open }, hit.ls[0], hit.ls[1] ? h('br') : null, hit.ls[1] || null); atPx(el, hit.r.x, hit.r.y); return el; };
  const act = S.sticky && siteOf(S.sticky), ta = act && pts.find(t => t.s === act);
  if (ta) { ta.box = Object.assign(ta.box, rect(ta.box.x - 6, ta.box.y - 6, ta.box.w + 12, ta.box.h + 12)); const hit = beside(ta, siteName(act), 600, 170, 2, 6) || beside(ta, siteName(act), 600, 60, 2, 6); if (hit) put(hit, 'pw on', () => openCard(act.lead)); }
  // quarters: near their place, moved a little when a pin stands there
  const qs = quarters(); placeKey = qs.map(q => q.name).join(); let left = slim ? 5 : 9;
  for (const q of qs) { if (!left) break; const p = map.project(q.c), name = q.name, w = textWidth(name, fs, 500, 0) + 2, hh = fs * 1.2;
    for (const [dx, dy] of [[0, 0], [0, -16], [0, 16], [-14, 0], [14, 0], [-28, 0], [28, 0], [0, -30], [0, 30]]) { const r = rect(p.x - w / 2 + dx, p.y - hh / 2 + dy, w, hh); if (inC(r) && within(r) && !pins.some(o => meets(r, o, 2)) && !block.some(o => meets(r, o, slim ? 14 : 22))) { put({ r, ls: [name] }, 'qw'); left--; break; } } }
  const c = map.project(f.properties.lp);
  if (!slim && map.getZoom() < fitZoom.district + 0.8) for (const g of D[v].features) if (g !== f && (g.properties.region === S.region || S.region !== 'berlin')) { const m = areaMask(FINE.d[v][g.properties.key], clip, 8); if (!m) continue; const t = shortName(g.properties.name), w = textWidth(t, 14, 500, 0) + 2, s = findSpot(m, w + 28, 44, c.x, c.y, block, 8); if (!s) continue;
    const r = rect(s.x + 14, s.y + 13, w, 18); block.push(r); atPx(h('button', { class: 'nb s', 'data-k': 'w-' + g.properties.key, onclick: () => openArea(null, g.properties.key) }, t), r.x, r.y); }
  // the loneliest pins first: they have the most room
  const near = t => pts.reduce((m, o) => o === t ? m : Math.min(m, Math.hypot(o.p.x - t.p.x, o.p.y - t.p.y)), 1e9);
  if (!S.sticky) pts.map(t => [near(t), t]).sort((a, b) => b[0] - a[0]).forEach(([, t]) => { if (t.s === act) return; const hit = beside(t, siteName(t.s), 560, slim ? 92 : 150, slim ? 10 : 12); if (hit) put(hit, 'pw', () => openCard(t.s.lead)).dataset.l = t.s.lead.id; });
}

/* the chosen location is tied to its text: the rule under the headline runs on to the pin, round the other pins */
function connPath() {
  const l = S.sticky; if (!l || !isCol() || P.short || stage() !== 3 || flying || !siteOf(l)) return null;
  const p = map.project([l._p.lng, l._p.lat]), y = $('#side').offsetTop + $('#panel').offsetTop + $('#card').offsetTop + $('#chead').offsetHeight - 1, x0 = P.m + P.col, r = pinR(siteOf(l).locs.length) + 8;
  if (p.x < x0 + 32 || p.x > P.W || p.y < P.top || p.y > P.H) return null;
  if (Math.abs(p.y - y) < r + 2) return { x0, y, p, r, pts: [[x0, y], [p.x - r, y]] };
  const v = S.view, pins = [...S.sites.values()].filter(s => s.lead._d[v] === S.district && s !== siteOf(l)).map(s => map.project([s.lng, s.lat]));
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
function countFor(a) { const v = S.view; return nPlaces(visibleLocs().filter(l => a.kind === 'region' ? l._r[v] === a.key : l._d[v] === a.key)); }
function showTip(html, x, y) { tip.innerHTML = html; const w = tip.offsetWidth; tip.style.left = clamp(8, x + 14, P.W - w - 12) + 'px'; tip.style.top = clamp(8, y + 16, P.H - 50) + 'px'; tip.classList.add('on'); }
const onWord = e => { const t = e.originalEvent && e.originalEvent.target; return !!(t && t.closest && t.closest('.co,.aw,.nb,.pw')); };   // words lie inside the map, so wheel and drag go through them; not '.ann button': the word that was clicked may already be gone from the page
function onMapMove(e) {
  if (touchMode || flying || picking || onWord(e)) return;
  const hl = locAt(e.point, 5);
  if (hl) { clearHover(); map.getCanvas().style.cursor = 'pointer'; hovId = hl.id; const s = siteOf(hl); setActive(hl);
    showTip(esc(s ? siteName(s) : hl.name) + '<small>' + esc(s && s.locs.length > 1 ? dienste(s.locs.length) : catName(leadCat(hl))) + '</small>', e.point.x, e.point.y); return; }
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
  if (hl && (st === 3 || (st === 2 && !touchMode) || (st === 1 && !touchMode && hl._r[S.view] !== 'berlin'))) { tip.classList.remove('on'); if (st === 3 && isPin(hl)) openCard(hl); else focusLocation(hl, { place: true }); return; }   // a click opens what the pointer showed
  const a = areaAt(e.point);
  if (S.sticky && a && a.key === S.district) { closeCard(true); return; }
  if (!a) return;
  if (a.kind === 'region') openArea(a.key, null); else if (a.key !== S.district) openArea(null, a.key);
}
/* ------------------------------------------------------------------ a location: an article in the column, or in the sheet on phones */
const card = $('#card');
let touchMode = false, cardFrom = null;
const addrLine = l => [l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function routeHref(l) {   // the address alone finds the place most reliably; demo entries use their coordinates
  const a = addrLine(l);
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l.demo || !l.street ? l.lat + ',' + l.lng : a);   // without a street, the pin itself
}
const telHref = l => 'tel:' + l.phone.replace(/[^\d+]/g, '');
const webHref = u => { u = String(u || '').trim(); return !u ? '' : /^https?:\/\//i.test(u) ? u : /^[a-z][a-z0-9+.-]*:/i.test(u) ? '' : 'https://' + u; };   // www.… without https is common in lists; other schemes are not links
const webName = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
/* two levels: the place lists its Dienste, a Dienst has its own article. picked: this very Dienst was asked for; up: came from the place */
function openCard(loc, picked, back, up) {
  const prev = S.sticky, p = loc._p, site = siteOf(loc), many = !picked && !!site && site.locs.length > 1, c = $('#cbody'), head = $('#chead');
  if (!prev) { S.back = back || null; const a = activeEl(); cardFrom = a && a.dataset && a.dataset.k || null; P.before = isCol() ? null : sheet.index; }
  S.sticky = loc; S.up = !!up; root.dataset.art = '1';
  const title = many ? placeTitle(p) : loc.name, addr = addrLine(loc), where = [!many && p.name, addr === title ? '' : many && title === loc.street ? [loc.zip, loc.city].filter(Boolean).join(' ') : addr, !many && loc.extra].filter(Boolean);
  const label = up ? placeTitle(p) : S.back ? 'Zurück zur Liste' : scopeName();
  head.innerHTML = `<div class="crumb"><button class="back" data-k="cback">${ICON.back}<span>${esc(label)}</span></button></div><button class="x" aria-label="Schließen">${ICON.x}</button>
    <p class="kick">${esc(many ? dienste(p.locs.length) + ' an dieser Adresse' : loc.cats.map(catName).join(', '))}</p><h2 id="cardt" tabindex="-1">${esc(title)}<i>.</i></h2>
    <p class="where">${where.map(esc).join('<br>')}</p>`;
  const dl = [], phone = !many && loc.phone, web = webHref(loc.web);
  if (!many) {
    if (loc.hours) dl.push(['Sprechzeiten', esc(loc.hours)]);
    if (loc.phone) dl.push(['Telefon', `<a href="${esc(telHref(loc))}">${esc(loc.phone)}</a>`]);
    if (loc.email) dl.push(['E-Mail', `<a href="mailto:${esc(loc.email)}">${esc(loc.email).replace('@', '<wbr>@')}</a>`]);
    if (web) dl.push(['Internet', `<a href="${esc(web)}" target="_blank" rel="noopener">${esc(webName(loc.web))}</a>`]);
  }
  c.innerHTML = `<div class="acts"><a class="btnr" href="${esc(routeHref(loc))}" target="_blank" rel="noopener">Route planen<span class="sr"> (öffnet Google Maps)</span></a>${phone ? `<a class="btno" href="${esc(telHref(loc))}">Anrufen</a>` : ''}</div>` +
    (many ? '' : `<dl>${dl.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>${loc.desc ? `<p class="desc">${esc(loc.desc)}</p>` : ''}`);
  const fits = many ? site.locs : [], rest = p.locs.filter(l => !fits.includes(l) && (many || l !== loc));
  if (fits.length) c.append(h('div', { class: 'svc' }, fits.map(svcRow)));
  if (rest.length) c.append(h('h3', { class: 'sh' }, many ? 'Weitere Dienste an dieser Adresse' : 'Auch an dieser Adresse'), h('div', { class: 'svc' }, rest.map(svcRow)));
  const near = [...S.sites.values()].filter(s => s.p !== p).map(s => [km([p.lng, p.lat], [s.lng, s.lat]), s]).sort((a, b) => a[0] - b[0]).slice(0, 3);
  if (near.length) c.append(h('h3', { class: 'sh' }, 'In der Nähe'), ...near.map(([d, s]) => h('button', { class: 'lr km', 'data-k': 'n-' + s.lead.id, onclick: () => s.lead._d[S.view] === S.district ? openCard(s.lead) : focusLocation(s.lead, { place: true }) },
    h('span', { class: 't' }, h('b', {}, siteName(s)), h('small', {}, s.locs.length > 1 ? dienste(s.locs.length) : catName(leadCat(s.lead)))), h('span', { class: 'd' }, kmText(d)))));
  if (loc.demo) c.append(h('p', { class: 'note' }, 'Beispieldaten, kein echter Standort'));
  head.querySelector('.x').onclick = () => closeCard(true); head.querySelector('.back').onclick = cardBack;
  card.inert = false; for (const e of ['#hold', '#body'].concat(isCol() ? '#mast' : [])) $(e).inert = true;
  c.scrollTop = 0; fitArticle(); setActive(loc); renderHead(); calmPins();
  moveSheet('fit');
  requestAnimationFrame(() => { const t = $('#cardt'); if (t && S.sticky === loc) t.focus({ preventScroll: true }); });
  say(title + ', ' + where.join(', '));
  if (!flying) revealPin(loc);
}
const cardBack = () => { const s = S.up && siteOf(S.sticky); if (s) openCard(s.lead); else closeCard(true); };
function svcRow(l) {   // a Dienst in the list of its place; its services in small only if the name does not already say them
  const names = l.cats.map(catName), sub = names.filter(n => !norm(l.name).includes(norm(n))).join(', ');
  return h('button', { class: 'lr sv', 'data-k': 's-' + l.id, onclick: () => openCard(l, true, null, siteOf(l) && siteOf(l).locs.length > 1) },
    h('i', { html: catIcon(leadCat(l)) }), h('span', { class: 't' }, h('b', {}, l.name), sub ? h('small', {}, sub) : null), h('i', { class: 'go', html: ICON.chev }));
}
const kmText = d => d < 0.95 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : (d < 9.95 ? d.toFixed(1).replace('.', ',') : Math.round(d)) + ' km';
function fitArticle() {   // the location's name: as large as three lines allow
  const t = $('#cardt'); if (!t) return; if (!isCol() || P.short) { t.style.fontSize = ''; return; }
  const text = t.textContent, one = textWidth(text, 100, TW, -0.03) / 100, long = Math.max(...text.split(/(?<=[-\s])/).map(p => textWidth(p.trim(), 100, TW, -0.03) / 100));
  t.style.fontSize = long * 36 <= P.col - 4 && one * 36 <= P.col * 2.4 ? '36px' : '';
}
function revealPin(l) {   // keep the chosen pin in the free part of the map
  const b = freeBox(), p = map.project([l._p.lng, l._p.lat]);
  const go = f => { map.once('moveend', () => drawWords(false)); glide(f); }, calm = reduceMotion();
  if (!isCol()) { const cam = locCam(l); if (cam) go(() => calm ? map.jumpTo(cam) : map.easeTo(Object.assign(cam, { duration: 320 }))); return; }
  const dx = p.x < b.l + 20 ? p.x - b.l - 40 : p.x > b.r - 20 ? p.x - b.r + 40 : 0, dy = p.y < b.t + 20 ? p.y - b.t - 40 : p.y > b.b - 20 ? p.y - b.b + 40 : 0;
  if (dx || dy) go(() => map.panBy([dx, dy], { duration: calm ? 0 : 320 })); else drawWords(false);
}
function closeCard(force, quiet) {
  if (!S.sticky) return; const inside = card.contains(activeEl()), back = S.back, l = S.sticky;
  S.sticky = null; S.back = null; S.up = false; delete root.dataset.art; card.inert = true; for (const e of ['#hold', '#body', '#mast']) $(e).inert = false; setActive(null); calmPins();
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
  if (here) { openCard(loc, !(opt && opt.place)); return; }
  const from = activeEl(), key = from && from.dataset ? from.dataset.k : null;
  if (S.sticky) closeCard(true, true);
  S.region = loc._r[S.view]; S.district = dk; S.sec = 'list';
  applyStage(); flying = true; openCard(loc, !(opt && opt.place), back); if (key) cardFrom = key; refit();
  const cam = locCam(loc); flying = false; if (cam) moveTo(cam); 
}

/* ------------------------------------------------------------------ header and panel */
const scopeName = () => S.district ? distIdx[S.view][S.district].properties.name : S.region ? REGION_NAME[S.region] : 'Erzbistum Berlin';
const inScope = l => !!l._d.pol && (S.district ? l._d[S.view] === S.district : S.region ? l._r[S.view] === S.region : true);
const countIn = () => nPlaces(S.locs.filter(l => shown(l) && inScope(l)));
const chosenNames = () => picks().map(p => p.name);
function areaNoun(n) { const v = S.view, r = S.region; if (v === 'pf') return n === 1 ? 'Pfarrei' : 'Pfarreien'; return r === 'berlin' ? (n === 1 ? 'Bezirk' : 'Bezirke') : 'Kreise'; }
function renderHead() {
  const st = stage(), n = countIn(), cr = $('#crumb'), title = st === 1 ? 'Caritas im\nErzbistum Berlin' : softHyphens(scopeName());
  const up = S.sticky ? (S.up ? esc(placeTitle(S.sticky._p)) : S.back ? 'Zurück zur Liste' : softHyphens(scopeName())) : st === 3 ? REGION_NAME[S.region] : 'Erzbistum Berlin';
  cr.textContent = '';
  if (st > 1) cr.append(h('button', { class: 'back', 'data-k': 'back', html: ICON.back + ((S.back || S.up) && S.sticky ? '' : '<span class="sr">Zurück: </span>') + '<span>' + up + '</span>', onclick: stepUp }), h('p', { class: 'here', 'aria-hidden': 'true' }, h('b', {}, title), ' ' + n));
  $('#stitle').firstChild.textContent = title;
  renderDek();
  fitTitle();
}
function renderDek() {                     // in the column the line also says what is counted, if that fits on one line
  const n = countIn(), noun = n === 1 ? 'Standort' : 'Standorte', names = chosenNames(), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1] : names[0] || '', size = 20;
  const long = ` ${noun} für ${list}`, wide = t => textWidth(String(n), size, 600, -0.01) + textWidth(t, size, 400, -0.01) + 4, full = !!list && isCol() && !P.short && wide(long) <= P.col, demo = stage() === 1 && S.locs.some(l => l.demo), all = S.locs.filter(l => shown(l) && inScope(l)).length, more = !list && all > n && stage() === 1 ? ' mit ' + all + ' Diensten' : '';
  const px = isCol() ? P.short ? 14 : 20 : P.W < 480 ? 16 : 20, text = ' ' + noun + (full ? '' : more), room = isCol() ? P.col : P.W - 2 * P.m;
  $('#dek').innerHTML = `<b>${n}</b>${esc(full ? long : text)}` + (demo ? `<span class="demo${(full ? wide(long) : wide(text) * px / 20) + 100 > room ? ' below' : ''}">Beispieldaten</span>` : '');
}
function renderPanel() { renderTabs(); renderChosen(); renderCats(); renderAreas(); renderList(); renderFoot(); }
function renderChosen() {
  const c = $('#chosen'); keepFocus(c, () => { c.textContent = ''; if (!S.cats.size) return;
    for (const p of picks()) c.append(h('button', { class: 'tok', 'data-k': 't-' + p.keys[0], 'aria-label': p.name + ' entfernen', onclick: () => setCats([...S.cats].filter(k => !p.keys.includes(k))) }, h('span', {}, p.name), h('i', { html: ICON.x })));
    c.append(h('button', { class: 'all', 'data-k': 'reset', onclick: resetCats }, 'Auswahl aufheben')); }, () => $('#ptabs [aria-selected="true"]'));   // not the search field: on a phone that would open the keyboard
}
function renderTabs() {
  const st = stage(), t = $('#ptabs'), n = countIn(), cats = S.categories.filter(c => !c.hidden && S.locs.some(l => l.active !== false && inScope(l) && l.cats.includes(c.key))).length;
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
/* six situations in life lead to the services. The services keep their own names; one added later finds its group by its name */
const DEFAULT_GROUPS = [
  { key: 'familie', name: 'Familie und Kinder', short: 'Familie', icon: 'familie', cats: ['kitas', 'familie', 'kinderschutz', 'adoption', 'vormundschaft', 'frauen', 'schwanger'] },
  { key: 'alter', name: 'Alter und Pflege', short: 'Pflege', icon: 'alter', cats: ['alter', 'hospiz'] },
  { key: 'geld', name: 'Geld und Wohnen', short: 'Geld', icon: 'schulden', cats: ['schulden', 'wohnungsnot', 'stromspar', 'carisatt'] },
  { key: 'krise', name: 'Krise und Sucht', short: 'Krise', icon: 'krisen', cats: ['krisen', 'sucht'] },
  { key: 'flucht', name: 'Flucht und Migration', short: 'Flucht', icon: 'migration', cats: ['migration'] },
  { key: 'rat', name: 'Teilhabe und Beratung', short: 'Beratung', icon: 'asb', cats: ['asb', 'behinderungen', 'betreuungen', 'bezirk'] }];
let GROUPS = DEFAULT_GROUPS;
/* Verwaltung can rename, order and add areas and services; without settings the defaults above apply */
function useSettings() {
  const st = S.settings; GROUPS = st.groups && st.groups.length ? st.groups : DEFAULT_GROUPS;
  S.categories = (st.categories && st.categories.length ? st.categories : D.cats).map(c => Object.assign({}, c));
}
const catOf = k => S.categories.find(c => c.key === k);
function groupOf(k) { const c = catOf(k), has = x => g => (g.cats || []).includes(x); return c && c.group && GROUPS.find(g => g.key === c.group) || GROUPS.find(has(k)) || GROUPS.find(has(kindOf(k))) || GROUPS[GROUPS.length - 1]; }
const usedCats = () => { const u = new Set(S.locs.flatMap(l => l.active !== false ? l.cats : [])); return S.categories.filter(c => !c.hidden && (u.has(c.key) || S.cats.has(c.key))).map(c => c.key); };
const groupCats = g => usedCats().filter(k => groupOf(k) === g);
const full = g => { const c = groupCats(g); return c.length > 0 && c.every(k => S.cats.has(k)); }, whole = g => full(g) && groupCats(g).length === S.cats.size;
/* what is chosen, in words: a group with all its services counts as one */
function picks() {
  const out = [], seen = new Set();
  for (const k of S.cats) { if (seen.has(k)) continue; const g = groupOf(k), ks = groupCats(g); if (ks.length > 1 && full(g)) { ks.forEach(x => seen.add(x)); out.push({ name: g.name, keys: ks }); } else out.push({ name: catName(k), keys: [k] }); }
  return out;
}
function setCats(ks) { S.cats.clear(); ks.forEach(k => S.cats.add(k)); filterChanged(); }
function hereCounts() {                    // places in the open area for every service and every group; a place counts once
  const m = new Map(), add = (k, p) => m.has(k) ? m.get(k).add(p) : m.set(k, new Set([p])), hidden = new Set(S.categories.filter(c => c.hidden).map(c => c.key));
  for (const l of S.locs) if (l.active !== false && inScope(l)) for (const k of l.cats) if (!hidden.has(k)) { add(k, l._p); add('g-' + groupOf(k).key, l._p); }
  return new Map([...m].map(([k, v]) => [k, v.size]));
}
const roomy = () => isCol() && P.H >= 680, asTiles = () => roomy() && !S.cats.size && !S.allCats;
function renderCats() { keepFocus($('#groups'), drawGroups); keepFocus($('#cats'), drawCats, () => $('#groups button')); }
function drawGroups() {                    // tiles while nothing is chosen and the column has room, else one strip. A tap replaces what was chosen
  const box = $('#groups'), cnt = hereCounts(), tiles = asTiles(); box.textContent = ''; box.className = 'groups ' + (tiles ? 'tiles' : 'strip');
  root.dataset.whole = GROUPS.some(whole) ? '1' : '0';
  for (const g of GROUPS) { const ks = groupCats(g); if (!ks.length) continue; const n = cnt.get('g-' + g.key) || 0, on = ks.some(k => S.cats.has(k));
    box.append(h('button', { 'data-k': 'g-' + g.key, class: (on ? 'on' : '') + (n ? '' : ' zero'), 'aria-pressed': on, 'aria-label': g.name + ' ' + plural(n, 'Standort', 'Standorte'), title: tiles ? null : g.name, onclick: () => { S.allCats = false; setCats(whole(g) ? [] : ks); $('#body').scrollTop = 0; } },
      h('i', { html: drawIcon(g.icon) }), h('span', {}, tiles ? g.name + ' ' : g.short), tiles ? h('small', {}, String(n)) : null)); }
}
function drawCats() {                      // under the icons: the services of the chosen group, or all of them by group
  const box = $('#cats'), cnt = hereCounts(), listed = usedCats().filter(k => cnt.get(k) || S.cats.has(k)), all = S.allCats || !S.cats.size && !asTiles(); box.textContent = '';
  const row = (key, icon, name, n, on, fn) => h('button', { 'data-k': key, class: 'cat' + (on ? ' on' : ''), 'aria-pressed': on, onclick: fn }, h('i', { html: icon }), h('span', {}, name), h('small', {}, String(n)), h('i', { class: 'ok', html: on ? ICON_OK : '' }));
  const open = GROUPS.filter(g => all || groupCats(g).some(k => S.cats.has(k)));
  for (const g of open) {
    const ks = listed.filter(k => groupOf(k) === g).sort((a, b) => (cnt.get(b) || 0) - (cnt.get(a) || 0) || catName(a).localeCompare(catName(b), 'de')), one = !all && open.length === 1; if (!ks.length || one && groupCats(g).length < 2) continue;
    const sec = h('section', { 'aria-label': g.name }); if (!one) sec.append(h('h2', { class: 'sh' }, g.name));
    if (one) sec.append(row('c-all', drawIcon(g.icon), 'Alle', cnt.get('g-' + g.key) || 0, whole(g), () => { if (!whole(g)) setCats(groupCats(g)); }));
    for (const k of ks) sec.append(row('c-' + k, catIcon(k), catName(k), cnt.get(k) || 0, S.cats.has(k) && !(one && whole(g)), () => {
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
  if (S.sticky && !S.sticky._p.locs.some(shown)) closeCard(true);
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
  const fs = D[v].features.filter(f => f.properties.region === S.region).map(f => [f, nPlaces(vl.filter(l => l._d[v] === f.properties.key))]).sort((a, b) => b[1] - a[1] || a[0].properties.name.localeCompare(b[0].properties.name, 'de')), total = Math.max(1, countIn());
  for (const [f, n] of fs) { const row = h('button', { 'data-k': 'd-' + f.properties.key, class: 'ar' + (n ? '' : ' zero'), style: `--p:${(n / total * 100).toFixed(1)}%`, onclick: () => openArea(null, f.properties.key) }, h('b', {}, softHyphens(f.properties.name)), h('span', {}, String(n)));
    hoverable(row, { kind: 'district', key: f.properties.key }); box.append(row); }
}
function renderList() { if (S.sec === 'list') keepFocus($('#list'), drawList, () => $('#ptabs button')); else $('#list').textContent = ''; }
function siteRow(s, dist) {                 // one row per place; several Dienste show as their icons
  const l = s.lead, many = s.locs.length > 1, near = dist != null, st = l.street && l.street.replace(/ /g, '\u00a0'), title = siteName(s), ks = s.locs.map(leadCat).filter((k, i, a) => a.findIndex(x => iconRef(x) === iconRef(k)) === i);
  const sub = [many ? dienste(s.locs.length) : stage() === 3 && !near ? l.cats.map(catName).join(', ') : null, !many && s.p.name, st !== title.replace(/ /g, '\u00a0') && st, near || stage() < 3 ? l.city : null].filter(Boolean).join(' · ');
  const row = h('button', { 'data-k': 'l-' + l.id, class: 'lr' + (near ? ' km' : ''), onclick: () => focusLocation(l, { list: true, place: true }) },
    h('span', { class: 't' }, h('b', {}, title), h('small', {}, sub), many ? h('span', { class: 'ics', role: 'img', 'aria-label': ks.map(catName).join(', '), title: ks.map(catName).join(', '), html: ks.slice(0, 7).map(catIcon).join('') + (ks.length > 7 ? '<em>+' + (ks.length - 7) + '</em>' : '') }) : null), near ? h('span', { class: 'd' }, kmText(dist)) : null);
  row.addEventListener('mouseenter', () => { if (stage() === 3) setActive(l); }); row.addEventListener('mouseleave', () => setActive(S.sticky)); return row;
}
const siteSort = (a, b) => siteName(a).localeCompare(siteName(b), 'de');
function drawList() {
  const st = stage(), v = S.view, list = $('#list'), ls = [...S.sites.values()].filter(s => inScope(s.lead)); list.textContent = '';
  if (!ls.length) { drawNone(list); return; }
  if (st === 3) { ls.sort(siteSort).forEach(s => list.append(siteRow(s))); return; }
  const groups = new Map(); for (const s of ls) { const k = s.lead._d[v]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  const name = k => distIdx[v][k].properties.name, rk = k => REGIONS.indexOf(distIdx[v][k].properties.region);
  [...groups].sort((a, b) => rk(a[0]) - rk(b[0]) || name(a[0]).localeCompare(name(b[0]), 'de')).forEach(([k, g]) => {
    list.append(h('h3', { class: 'sh' }, softHyphens(name(k)), h('small', {}, String(g.length)))); g.sort(siteSort).forEach(s => list.append(siteRow(s))); });
}
/* distance to the open area itself, not to its middle */
const kmFrom = (f, l) => inFeature(l.lng, l.lat, f) ? 0 : kmLine([l.lng, l.lat], ringsOf(f));
function drawNone(list) {                  // "0 in Spandau, 5 im Erzbistum", the nearest ones and a way on
  const all = [...S.sites.values()], names = chosenNames();
  if (!S.cats.size) { list.append(h('div', { class: 'none' }, h('p', {}, 'In ' + scopeName() + ' gibt es keinen Standort.'))); return; }
  list.append(h('div', { class: 'none' }, h('p', {}, h('b', {}, '0'), ' in ' + softHyphens(scopeName()) + ', ', h('b', {}, String(all.length)), ' im Erzbistum'), h('small', {}, names.join(', '))));
  if (stage() > 1 && all.length) { const f = areaShape(); list.append(h('h3', { class: 'sh' }, 'Am nächsten')); all.map(s => [kmFrom(f, s), s]).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([d, s]) => list.append(siteRow(s, d))); }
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
  const catScore = (ts, c) => { const more = words(c.words || CAT_WORDS[kindOf(c.key)] || ''); let sc = 0; for (const t of ts) { const v = Math.max(hit(t, c.name), t.length > 2 && more.some(w => w.startsWith(t) || (t.length > 5 && near1(t, w))) ? 2 : -1); if (v < 0) return -1; sc += v; } return sc; };
  const areaScore = (ts, a) => { const v = scoreAll(ts, a.name); return v > 0 && words(a.name).join(' ') === ts.join(' ') ? v + 6 : v; };   // the exact name wins
  const cats = S.categories.map(c => [catScore(toks, c), c, live.filter(l => l.cats.includes(c.key))]).filter(x => x[0] > 0 && x[2].length && !x[1].hidden).sort((a, b) => b[0] - a[0]);
  // service + place: "Kita Neukölln", "Schulden Eberswalde"
  const combos = [];
  if (toks.length > 1) for (const c of S.categories.filter(c => !c.hidden)) {
    const own = toks.filter(t => catScore([t], c) > 0), rest = toks.filter(t => !own.includes(t)); if (!own.length || !rest.length) continue;
    for (const a of areas) { const sc = areaScore(rest, a); if (sc <= 0) continue;
      const all = live.filter(l => l.cats.includes(c.key)), inside = all.filter(a.in); if (!all.length) continue;
      combos.push([sc + own.length * 3 + (inside.length ? 2 : 0) + (a.kind === 'place' ? -0.5 : 0), { kind: 'combo', cat: c.key, area: a, n: nPlaces(inside), all }]); }
  }
  combos.sort((a, b) => b[0] - a[0]);
  const top = combos.slice(0, 3).map(x => x[1]);
  for (const x of top.filter(x => x.n)) out.push(Object.assign(x, { group: 'Angebote', title: catName(x.cat) + ' in ' + x.area.name, sub: plural(x.n, 'Standort', 'Standorte') }));
  for (const [, c, ls] of cats.slice(0, 3)) out.push({ kind: 'cat', key: c.key, group: 'Angebote', title: c.name, sub: plural(nPlaces(ls), 'Standort', 'Standorte') + ' im Erzbistum' });
  const found = areas.map(a => [areaScore(toks, a), a]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || (a[1].kind === 'place') - (b[1].kind === 'place'));
  const addAreas = l => l.forEach(([, a]) => out.push(Object.assign({}, a, { group: 'Orte und Gebiete', title: a.name })));
  const direct = found.filter(x => x[0] >= 3 * toks.length || (toks.length === 1 && x[0] === 0.5)).slice(0, 3); addAreas(direct);   // a place typed by its name comes before the locations in it
  const locs = live.map(l => [scoreAll(toks, l._s) + (norm(l.name).startsWith(norm(text)) ? 5 : 0), l]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || nameSort(a[1], b[1])), seen = new Set(); let rows = 0;
  for (const [, l] of locs) { if (rows >= 6) break; const p = l._p, whole = p.locs.length > 1 && scoreAll(toks, [p.name, l.street, l.zip, l.city].join(' ')) > 0;   // the address or the house was typed: one row for all its Dienste
    if (whole && seen.has(p)) continue; seen.add(p); rows++;
    out.push({ kind: 'loc', l, place: whole, group: 'Standorte', title: whole ? placeTitle(p) : l.name, sub: [whole && dienste(p.locs.length), !whole && p.name, [l.street, l.city].filter(Boolean).join(', ')].filter(Boolean).join(' · ') }); }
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
  if (it.kind === 'loc') focusLocation(it.l, { place: it.place });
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

/*@ excel.js */
/*@ verwaltung.js */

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
  useSettings();
  try { S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l)); } catch (e) { Store.error = e.message; S.locs = D.locations.map(l => Object.assign({}, l)); }
  reindex();
  (LS.get('bx.cats', []) || []).forEach(k => S.categories.some(c => c.key === k) && S.cats.add(k));
  await Tiles.init();
  await setupWorker();
  const prov = await resolveProvider();
  const bb = BB;
  renderHead(); renderPanel(); moveSheet('fit', true);
  map = new maplibregl.Map({ trackResize: false, locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Zum Zoomen Strg gedrückt halten und scrollen', 'CooperativeGesturesHandler.MacHelpText': 'Zum Zoomen ⌘ gedrückt halten und scrollen', 'Map.Title': 'Karte. Alle Standorte stehen auch in der Liste.' }, container: $('#map'), style: baseStyle(prov), bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], fitBoundsOptions: { padding: padding() },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 17, renderWorldCopies: false, fadeDuration: 200, cooperativeGestures: false });
  // inside another page the wheel keeps scrolling that page (Ctrl zooms); one finger always moves the map
  if (embedded) { const g = map.cooperativeGestures, c = map.getContainer(); c.addEventListener('wheel', () => g.enable(), { capture: true, passive: true }); for (const t of ['touchstart', 'pointerdown']) c.addEventListener(t, () => g.disable(), { capture: true, passive: true }); }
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
    if (picking) pickDone(null); else if (adm.classList.contains('on')) admEsc();
    else if (root.dataset.find) { q.value = ''; runSearch(); } else if (S.sticky) cardBack(); else if (!isCol() && P.snaps[sheet.index] === 'full') sheet.to(sheetIndex('fit')); else stepUp();
  });
  new ResizeObserver(onResize).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); });
}
const start = () => boot().catch(e => { $('#boot').textContent = e.shown || 'Die Karte konnte nicht geladen werden. Bitte laden Sie die Seite neu.'; console.error(e); });
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('640 96px "Klar Inter"'), document.fonts.load('400 14px "Klar Inter"')]), new Promise(r => setTimeout(r, 2500))]).then(start, start); else start();
return { setScope, setView, openAdmin, destroy() { try { if (map) map.remove(); } catch (e) {} map = null; } };
}


var BX_VIOL = [];
/* what the page's content security policy has blocked of ours: shown under Verwaltung, Einrichtung */
document.addEventListener('securitypolicyviolation', function (e) { if (e.disposition === 'enforce' && (/bistumsexplorer/.test(e.sourceFile || '') || /bistumsexplorer/.test(e.blockedURI || ''))) BX_VIOL.push(e.effectiveDirective + ': ' + (e.blockedURI || 'inline')); });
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
  if (ph.getAttribute('data-daten')) cfg.dataUrl = ph.getAttribute('data-daten');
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
