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
  address: ['adresse', 'anschrift'], house: ['haus', 'gebaude', 'einrichtung', 'namedeshauses'], extra: ['adresszusatz', 'zusatz'], lat: ['breitengrad', 'lat', 'latitude', 'breite'], lng: ['langengrad', 'lng', 'lon', 'longitude', 'lange'], active: ['aktiv', 'sichtbar'],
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
    out.push({ name, cats: String(o.cats == null ? '' : o.cats).split(/[;\n\/]+/).map(x => x.trim()).filter(Boolean), street, zip, city: city || (zip ? 'Berlin' : ''), house: String(o.house == null ? '' : o.house).trim(), extra: String(o.extra == null ? '' : o.extra).trim(),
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
let imp = null;                            // null: not importing; {}: waiting for a file; then { file, locs, … }
function admImport(pane, foot) {
  const msg = h('p', { class: 'msg', role: 'status' }), say = (t, cls) => { msg.textContent = t; msg.className = 'msg ' + (cls || ''); }, sp = Store.mode === 'sharepoint', leaveImp = () => { imp = null; renderAdmin(); };
  const file = h('input', { type: 'file', accept: '.xlsx,.csv,.json', id: 'bx-imp', class: 'sr' });
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return; say('Datei wird gelesen …');
    try {
      let src;
      if (/\.json$/i.test(f.name)) { const j = JSON.parse(await f.text()), arr = Array.isArray(j) ? j : j.locations; if (!Array.isArray(arr)) throw new Error('In der Datei stehen keine Standorte.'); src = { sheet: 'JSON', skipped: [], locs: arr.filter(l => l && l.name).map(l => { const o = Object.assign({ cats: [], active: true }, l, { lat: l.lat == null ? NaN : +l.lat, lng: l.lng == null ? NaN : +l.lng }); delete o.id; delete o.spId; return o; }) }; }
      else { const t = /\.csv$/i.test(f.name) ? readCsv(await f.text()) : await readXlsx(await f.arrayBuffer()); src = Object.assign({ sheet: t.sheet }, rowsToLocations(t.rows)); }
      if (!src.locs.length) throw new Error('In der Datei stehen keine Standorte.');
      imp = { file: f.name, sheet: src.sheet, locs: src.locs, skipped: src.skipped, mode: S.locs.some(l => !l.demo) ? 'update' : 'replace' }; renderAdmin();
    } catch (e) { say(e.message || 'Die Datei ließ sich nicht lesen.', 'err'); }
  });
  pane.append(h('button', { type: 'button', class: 'backl', html: ICON.back + '<span>Alle Standorte</span>', onclick: leaveImp }), head('Aus Excel übernehmen', 'Eine Zeile je Dienst. Dienste mit gleicher Adresse stehen auf der Karte zusammen.', h('label', { for: 'bx-imp', class: 'btn' + (imp.locs ? '' : ' pri') }, imp.locs ? 'Andere Datei' : 'Datei wählen', file)), msg);
  if (!imp.locs) {
    pane.append(h('h4', {}, 'Spalten'), h('p', { class: 'hint' }, 'Die erste Zeile enthält die Überschriften. Nur „Name“ ist Pflicht.'),
      h('dl', { class: 'colsl' }, [['Name', 'Name des Dienstes'], ['Kategorien', 'Angebote, mehrere mit Semikolon getrennt'], ['Haus', 'Name des Hauses, etwa Caritas-Zentrum Pankow'], ['Straße, PLZ, Ort', 'oder alles in einer Spalte Adresse'], ['Adresszusatz', 'Aufgang, Etage oder Raum'], ['Breitengrad, Längengrad', 'fehlen sie, sucht der Explorer die Position zur Adresse'], ['Telefon, E-Mail, Website', ''], ['Öffnungszeiten, Beschreibung', ''], ['Aktiv', 'Nein blendet den Eintrag aus']].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))));
    return;
  }
  const L = imp.locs, noPos = L.filter(l => !hasPos(l)), hidden = L.filter(l => l.active === false).length, names = [...new Set(L.flatMap(l => l.cats))], known = n => S.categories.some(c => c.key === n || norm(c.name) === norm(n) || (c.was || []).some(w => norm(w) === norm(n))), fresh = names.filter(n => !known(n));
  const existing = S.locs.filter(l => !l.demo || sp).length, same = l => norm(l.name) + '|' + strKey(l.street), have = new Set(S.locs.filter(l => !l.demo).map(same)), hits = L.filter(l => have.has(same(l))).length;
  const mode = (val, title, hint) => { const i = h('input', { type: 'radio', name: 'impmode' }); i.checked = imp.mode === val; i.addEventListener('change', () => { imp.mode = val; renderAdmin(true); }); return h('div', { class: 'prov' }, h('label', {}, i, h('span', { class: 't' }, h('b', {}, title), h('small', {}, hint)))); };
  const geo = noPos.length ? btn('Fehlende Positionen suchen', async () => {
    geo.disabled = true; let found = 0;
    for (const [i, l] of noPos.entries()) {
      say('Positionen werden gesucht … ' + (i + 1) + ' / ' + noPos.length); const r = await geocodeAddress([l.street, l.zip, l.city].filter(Boolean).join(' ')); if (!imp || imp.locs !== L) return;
      if (r === 'unreachable') { say('Der Adressdienst ist von hier nicht erreichbar.', 'err'); geo.disabled = false; return; }
      if (r) { Object.assign(l, r); found++; } await new Promise(res => setTimeout(res, 1100));   // the free address services allow one request per second
    }
    admNote = [found + ' von ' + noPos.length + ' Positionen gefunden.', found ? 'ok' : 'err']; renderAdmin(true);
  }) : null;
  pane.append(...[h('p', { class: 'facts' }, h('b', {}, dienste(L.length)), ' aus „' + imp.file + '“' + (hidden ? ', davon ' + hidden + ' ausgeblendet' : '')),
    imp.skipped.length ? h('p', { class: 'msg err' }, 'Ohne Namen übersprungen: Zeile ' + imp.skipped.slice(0, 20).join(', ') + (imp.skipped.length > 20 ? ' …' : '') + '.') : null,
    fresh.length ? h('p', { class: 'hint' }, 'Neue Angebote: ' + fresh.join(', ') + '. Bereich und Zeichen lassen sich danach unter „Angebote“ festlegen.') : null,
    noPos.length ? h('div', { class: 'posbox' }, h('p', { class: 'pos none' }, noPos.length + ' ohne Position'), h('p', { class: 'hint' }, 'Sie werden ausgeblendet übernommen, bis eine Position feststeht.'), h('div', { class: 'tools' }, geo)) : null,
    h('h4', {}, 'Wie übernehmen?'), h('div', { class: 'rows' }, mode('update', 'Ergänzen und aktualisieren', (hits ? dienste(hits) + ' mit gleichem Namen und gleicher Straße werden überschrieben, ' : '') + (L.length - hits) + ' kommen hinzu. Nichts wird gelöscht.'), mode('replace', 'Liste ersetzen', existing ? 'Die ' + existing + ' Einträge, die jetzt in der Liste stehen, werden gelöscht.' : 'Die Liste ist leer oder enthält nur Beispieldaten.')),
    h('h4', {}, 'Vorschau'), h('div', { class: 'rows prev' }, L.slice(0, 50).map(l => h('div', { class: 'frow' }, h('span', { class: 't' }, h('b', {}, l.name), h('small', {}, [l.cats.join(', '), l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(' · '))), hasPos(l) ? null : h('em', {}, 'ohne Position')))), L.length > 50 ? h('p', { class: 'hint' }, 'und ' + (L.length - 50) + ' weitere') : null].filter(Boolean));
  const go = btn(dienste(L.length) + ' übernehmen', async () => {
    if (imp.mode === 'replace' && existing && !go.dataset.sure) { go.dataset.sure = '1'; go.textContent = 'Wirklich ' + existing + ' Einträge ersetzen?'; return; }
    go.disabled = true; if (geo) geo.disabled = true;
    const recs = L.map(l => { const r = Object.assign({}, l); delete r._row; delete r.demo; if (!hasPos(r)) { r.active = false; r.lat = r.lng = null; } r.cats = [...new Set(r.cats.map(catKeyFor).filter(Boolean))]; return r; }), old = S.locs.filter(l => sp ? l.spId : !l.demo), idx = new Map(old.map(l => [same(l), l]));
    if (imp.mode === 'update') for (const r of recs) { const o = idx.get(same(r)); if (o) { r.id = o.id; if (o.spId) r.spId = o.spId; } }
    const note = foot.querySelector('p'), tell = t => { note.textContent = t; };
    try {
      let errs = [], gone = [];
      if (sp || imp.mode === 'replace' && existing) { tell('Bisherige Einträge werden gesichert …'); await Store.safety('vor-import'); }
      if (sp) {   // first the new entries, then the old ones go: if writing fails, nothing is lost
        errs = await pool(recs, 4, r => Store.saveLocation(r), n => tell('Wird geschrieben … ' + n + ' / ' + recs.length));
        if (imp.mode === 'replace' && !errs.length) gone = await pool(old, 4, l => Store.deleteLocation(l), n => tell('Bisherige Einträge werden gelöscht … ' + n + ' / ' + old.length));
        S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l));
      } else {
        recs.forEach((r, i) => { r.id = r.id || 'loc-' + Date.now().toString(36) + i; }); const ids = new Set(recs.map(r => r.id)), next = (imp.mode === 'replace' ? [] : old.filter(l => !ids.has(l.id)).map(clean)).concat(recs);
        if (!LS.set('bx.locations', next)) throw new Error('Speichern im Browser nicht möglich.'); S.locs = next;
      }
      const replaced = imp.mode === 'replace'; dataChanged(); imp = null;
      admNote = errs.length ? [(recs.length - errs.length) + ' übernommen, ' + errs.length + ' mit Fehler: ' + errs[0][1].message + (replaced ? '. Die bisherigen Einträge sind noch da.' : ''), 'err'] : gone.length ? [gone.length + ' bisherige Einträge ließen sich nicht löschen: ' + gone[0][1].message, 'err'] : [dienste(recs.length) + ' übernommen.' + (sp ? '' : ' Ohne SharePoint bleiben sie nur in diesem Browser.'), 'ok']; renderAdmin();
    } catch (e) { note.className = 'err'; tell(e.message); go.disabled = false; if (geo) geo.disabled = false; }
  }, 'pri');
  foot.classList.add('on'); foot.append(h('span'), h('p', { role: 'status' }), btn('Abbrechen', leaveImp), go);
}
