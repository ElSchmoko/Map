/* ------------------------------------------------------------------ Verwaltung */
const adm = $('#adm'), PANES = [['loc', 'Standorte'], ['cat', 'Angebote'], ['map', 'Karte'], ['set', 'Einrichtung'], ['emb', 'Einbinden']];
let admTab = 'loc', picking = null, admNote = null, admFrom = null;
let ed = null, edCat = null;               // what is being edited: a place with its Dienste; areas and services
const admF = { q: '', show: 'all' };
const mayAdmin = () => !!CONFIG.adminEnabled && Store.mode !== 'file' && (Store.isEditor || (Store.mode !== 'sharepoint' && CONFIG.adminLocal === true));
const dirty = () => !!(ed && ed.dirty || edCat && edCat.dirty);
function openAdmin() { if (!mayAdmin()) return; closeSheet(); closeCard(true); admFrom = activeEl(); adm.classList.add('on'); renderAdmin(); const b = $('#adm nav [aria-current]'); if (b) b.focus({ preventScroll: true }); }
function closeAdmin() { leave(() => { adm.classList.remove('on'); ed = edCat = imp = res = null; Store.flush(); if (admFrom && admFrom.isConnected) admFrom.focus({ preventScroll: true }); }); }
/* leaving with unsaved changes asks once, in the save bar */
function leave(go) {
  const bar = $('#adm .save'); if (!dirty() || !bar) { go(); return; }
  bar.textContent = ''; bar.classList.add('ask');
  bar.append(h('p', {}, 'Änderungen verwerfen?'), btn('Weiter bearbeiten', () => renderAdmin(true)), btn('Verwerfen', () => { ed = edCat = null; go(); }, 'danger')); bar.querySelector('button').focus();
}
const admEsc = () => { if (dirty()) leave(() => renderAdmin()); else if (ed || imp || res) { ed = imp = res = null; renderAdmin(); } else closeAdmin(); };
function renderAdmin(keep) {
  const old = $('#adm .pane'), top = keep && old ? old.scrollTop : 0, a = keep && activeEl(), k = a && a.dataset && a.dataset.k;
  adm.textContent = '';
  const pane = h('div', { class: 'pane' }), foot = h('div', { class: 'save' }), sp = Store.mode === 'sharepoint';
  adm.append(h('div', { class: 'win' },
    h('div', { class: 'admtop' }, h('h2', {}, 'Verwaltung', h('i', {}, '.')), h('span', { class: 'mode' }, sp ? 'SharePoint verbunden' : 'Lokaler Testmodus'), h('button', { class: 'x', 'aria-label': 'Verwaltung schließen', html: ICON.x, onclick: closeAdmin })),
    h('nav', { 'aria-label': 'Verwaltung' }, PANES.map(([key, name]) => h('button', { 'data-k': 'nav-' + key, 'aria-current': admTab === key ? 'page' : null, onclick: () => leave(() => { admTab = key; ed = edCat = imp = res = null; renderAdmin(); const n = $('#adm nav [aria-current]'); if (n) n.focus(); }) }, name, key === 'set' && missing().length ? h('b', { class: 'cnt', 'aria-label': 'unvollständig' }, String(missing().length)) : null))),
    pane, foot));
  if (admNote) { pane.append(h('p', { class: 'msg ' + admNote[1], role: 'status' }, admNote[0])); admNote = null; }
  ({ loc: ed ? admPlace : imp ? admImport : admList, cat: admCats, map: admMap, set: res ? admRestore : admSetup, emb: admEmbed })[admTab](pane, foot);
  const cur = $('#adm nav [aria-current]'); if (cur && cur.offsetLeft + cur.offsetWidth > cur.parentNode.clientWidth) cur.parentNode.scrollLeft = 1e4;
  pane.scrollTop = top; if (k) { const n = [...adm.querySelectorAll('[data-k]')].find(e => e.dataset.k === k); if (n) n.focus({ preventScroll: true }); }
}
/* parts used by every pane */
function btn(text, fn, cls, attrs) { return h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, attrs || {}), text); }
function head(title, hint, ...tools) { return h('div', { class: 'phead' }, h('div', {}, h('h3', {}, title), hint ? h('p', { class: 'hint' }, hint) : null), h('div', { class: 'tools' }, tools)); }
let hintNo = 0;
function field(o, key, label, opt) {        // a labelled input bound to o[key]
  opt = opt || {}; const i = h(opt.area ? 'textarea' : 'input', Object.assign({ class: 'in' }, opt.area ? { rows: 3 } : { type: opt.type || 'text' }, opt.attrs)); i.value = o[key] == null ? '' : o[key];
  i.addEventListener('input', () => { o[key] = i.value; if (opt.on) opt.on(i.value); }); const id = 'bxh' + (++hintNo); if (opt.hint) i.setAttribute('aria-describedby', id);
  return h('div', { class: 'f ' + (opt.cls || '') }, h('label', {}, label, i), opt.hint ? h('small', { id }, opt.hint) : null);
}
function choice(label, value, list, fn, cls) { const s = h('select', { class: 'in' }, list.map(([v, t]) => h('option', { value: v, selected: v === value }, t))); s.addEventListener('change', () => fn(s.value)); s.id = 'bxh' + (++hintNo); return h('div', { class: 'f ' + (cls || '') }, h('label', { for: s.id }, label), s); }
function check(label, on, fn, cls) { const i = h('input', { type: 'checkbox' }); i.checked = on; i.addEventListener('change', () => fn(i.checked)); return h('label', { class: 'ck ' + (cls || '') }, i, h('span', {}, label)); }
function saveBar(foot, state, onSave, onCancel) {
  const msg = h('p', { role: 'status' }), save = btn('Speichern', async () => { save.disabled = true; msg.className = ''; msg.textContent = 'Wird gespeichert …'; try { await onSave(t => { msg.textContent = t; }); } catch (e) { msg.className = 'err'; msg.textContent = e.message; save.disabled = false; } }, 'pri', { 'data-k': 'save' });
  foot.classList.toggle('on', !!state.dirty); foot.append(msg, btn('Abbrechen', onCancel), save);
  state.touch = () => { state.dirty = true; foot.classList.add('on'); save.disabled = false; msg.className = ''; msg.textContent = 'Nicht gespeichert'; };
  save.disabled = !state.dirty; if (state.dirty) msg.textContent = 'Nicht gespeichert';
}
/* a row that opens to its form, one at a time */
function openRow(state, key, rowKids, form) {
  const on = state.open === key; return h('div', { class: 'fold' + (on ? ' on' : '') },
    h('button', { type: 'button', class: 'frow', 'data-k': 'f-' + key, 'aria-expanded': on, onclick: () => { state.open = on ? null : key; renderAdmin(true); } }, rowKids, h('i', { class: 'go', html: ICON.chev })), on ? h('div', { class: 'fbody' }, form()) : null);
}
function sure(b, text, fn) { if (b.dataset.sure) return fn(); b.dataset.sure = '1'; b.textContent = text; }   // the second press does it

/* ---------- places and their Dienste */
const emptyLoc = p => Object.assign({ id: null, name: '', cats: [], phone: '', email: '', web: '', hours: '', desc: '', extra: '', active: true, _k: 'n' + Math.random().toString(36).slice(2, 8) }, p);
function allPlaces() {                      // like groupPlaces, but with hidden entries and those without a position
  const m = new Map(), out = [];
  for (const l of S.locs.slice().sort(nameSort)) { const k = l._p ? 'p' + l._p.key : addrKey(l); let p = m.get(k) || !l._p && out.find(o => addrKey(o.locs[0]) === k); if (!p) { m.set(k, p = { locs: [] }); out.push(p); } p.locs.push(l); }
  for (const p of out) { const l = p.locs[0]; p.name = (p.locs.find(x => x.house) || {}).house || ''; p.title = p.name || (p.locs.length > 1 ? l.street || l.name : l.name); p.addr = [l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', '); }
  return out.sort((a, b) => a.title.localeCompare(b.title, 'de'));
}
function editPlace(p, id) {
  const l = p ? p.locs.find(hasPos) || p.locs[0] : {};
  ed = { house: p ? p.name : '', street: l.street || '', zip: l.zip || '', city: l.city || '', lat: hasPos(l) ? l.lat : null, lng: hasPos(l) ? l.lng : null, title: p ? p.title : 'Neuer Standort', isNew: !p, gone: [], dirty: false,
    locs: p ? p.locs.map(x => Object.assign(clean(x), { cats: x.cats.slice(), _k: x.id })) : [emptyLoc()] };
  ed.was = JSON.stringify([ed.street, ed.zip, ed.city]); ed.open = id || (ed.locs.length === 1 ? ed.locs[0]._k : null); renderAdmin();
}
const STATES = { all: 'Alle', multi: 'Mehrere Dienste an einer Adresse', off: 'Ausgeblendet', nopos: 'Ohne Position', nocat: 'Ohne Angebot' };
function admList(pane) {
  const has = { all: () => true, multi: (l, p) => p.locs.length > 1, off: l => l.active === false, nopos: l => !hasPos(l), nocat: l => !l.cats.length }, places = allPlaces(), box = h('div', { class: 'rows' }), count = h('p', { class: 'hint', role: 'status' });
  const q = h('input', { class: 'in', type: 'search', placeholder: 'Name, Straße, Ort oder PLZ', 'aria-label': 'Standorte durchsuchen', 'data-k': 'admq' }); q.value = admF.q;
  const cats = S.categories.filter(c => S.locs.some(l => l.cats.includes(c.key))).sort(nameSort), sel = h('select', { class: 'in', 'aria-label': 'Anzeigen' }, h('optgroup', { label: 'Zustand' }, Object.keys(STATES).map(k => h('option', { value: k, selected: admF.show === k }, STATES[k] + (k === 'all' ? '' : ' (' + places.reduce((n, p) => n + p.locs.filter(l => has[k](l, p)).length, 0) + ')')))), h('optgroup', { label: 'Angebot' }, cats.map(c => h('option', { value: 'c:' + c.key, selected: admF.show === 'c:' + c.key }, c.name))));
  const draw = () => {
    const toks = norm(admF.q).split(/\s+/).filter(Boolean), f = admF.show.startsWith('c:') ? l => l.cats.includes(admF.show.slice(2)) : has[admF.show]; let n = 0; box.textContent = ''; const found = [];
    for (const p of places) { const ls = p.locs.filter(l => f(l, p) && toks.every(t => l._s.includes(t))); if (ls.length) { found.push([p, ls]); n += ls.length; } }
    for (const [p, ls] of found.slice(0, admF.more ? 1e4 : 100)) box.append(listRow(p, ls));
    if (found.length > 100 && !admF.more) box.append(btn('Alle ' + found.length + ' anzeigen', () => { admF.more = true; draw(); }));
    if (!found.length) box.append(h('p', { class: 'empty' }, S.locs.length ? 'Nichts gefunden.' : 'Noch keine Standorte.'));
    count.textContent = plural(found.length, 'Standort', 'Standorte') + ', ' + dienste(n) + (S.locs.some(l => l.demo) ? ' · Beispieldaten' : '');
  };
  const flags = l => [l.active === false && 'ausgeblendet', !hasPos(l) && 'ohne Position', !l.cats.length && 'ohne Angebot'].filter(Boolean), flag = l => flags(l).length ? h('em', {}, flags(l).join(', ')) : null;
  const listRow = (p, ls) => { const many = p.locs.length > 1, l = p.locs[0];
    return h('div', { class: 'pl' }, h('button', { type: 'button', class: 'frow', 'data-k': 'p-' + l.id, onclick: () => editPlace(p) }, h('i', { class: 'ic', html: many ? h('b', {}, String(p.locs.length)).outerHTML : catIcon(l.cats[0]) }), h('span', { class: 't' }, h('b', {}, p.title), h('small', {}, [many ? dienste(p.locs.length) : l.cats.map(catName).join(', '), p.addr].filter(Boolean).join(' · '))), many ? null : flag(l), h('i', { class: 'go', html: ICON.chev })),
      many ? h('ul', {}, ls.map(x => h('li', {}, h('button', { type: 'button', 'data-k': 'd-' + x.id, onclick: () => editPlace(p, x.id) }, h('i', { html: catIcon(x.cats[0]) }), h('span', {}, x.name), flag(x))))) : null); };
  q.addEventListener('input', () => { admF.q = q.value; admF.more = false; draw(); }); sel.addEventListener('change', () => { admF.show = sel.value; admF.more = false; draw(); });
  pane.append(head('Standorte', null, btn('Aus Excel übernehmen', () => { imp = {}; renderAdmin(); }), btn('Neuer Standort', () => editPlace(null), 'pri')), h('div', { class: 'bar' }, q, sel), count, box); draw();
}
function admPlace(pane, foot) {
  const p = ed, posLine = h('p', { class: 'pos' }), note = h('p', { class: 'msg', role: 'status' }), twin = h('p', { class: 'hint' }), touch = () => p.touch();
  const pos = hasPos(p), other = () => { const k = p.street && addrKey({ street: p.street, zip: p.zip, city: p.city }), own = new Set(p.locs.map(l => l.id).concat(p.gone.map(l => l.id))); return k ? S.locs.filter(l => l.street && addrKey(l) === k && !own.has(l.id)) : []; };
  const showPos = () => { const ok = hasPos(p), moved = JSON.stringify([p.street, p.zip, p.city]) !== p.was; posLine.className = 'pos' + (ok ? '' : ' none');
    posLine.textContent = !ok ? 'Noch keine Position' : [distIdx.pol[districtAt('pol', p.lng, p.lat).properties.key].properties.name, 'Pfarrei ' + districtAt('pf', p.lng, p.lat).properties.name.replace(/^Pfarrei /, '')].join(' · ') + (inFeature(p.lng, p.lat, D.bistum) ? '' : ' · liegt außerhalb des Erzbistums') + (moved && !p.placed ? ' · Adresse geändert, bitte Position neu ermitteln' : '');
    const o = other(); twin.textContent = o.length ? 'An dieser Adresse gibt es schon ' + dienste(o.length) + ' (' + o.slice(0, 3).map(l => l.name).join(', ') + (o.length > 3 ? ' …' : '') + '). Auf der Karte stehen alle zusammen.' : ''; };
  const place = (lat, lng) => { p.lat = lat; p.lng = lng; p.placed = true; p.touch(); la.value = lat; ln.value = lng; showPos(); };
  const find = btn('Aus der Adresse ermitteln', async () => {
    if (!p.street && !p.city) { note.className = 'msg err'; note.textContent = 'Bitte zuerst Straße und Ort eintragen.'; return; }
    find.disabled = true; note.className = 'msg'; note.textContent = 'Adresse wird gesucht …'; const r = await geocodeAddress([p.street, p.zip, p.city].filter(Boolean).join(' ')); find.disabled = false;
    if (r && r !== 'unreachable') { place(r.lat, r.lng); note.className = 'msg ok'; note.textContent = 'Position gefunden.'; }
    else { note.className = 'msg err'; note.textContent = r ? 'Der Adressdienst ist von hier nicht erreichbar. Bitte die Position auf der Karte setzen.' : 'Adresse nicht gefunden. Bitte die Schreibweise prüfen oder die Position auf der Karte setzen.'; }
  }, '', { 'data-k': 'find' });
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; }, co = (key, label) => { const i = h('input', { class: 'in', inputmode: 'decimal' }); i.value = pos ? p[key] : ''; i.addEventListener('input', () => { p[key] = num(i.value); p.placed = true; p.touch(); showPos(); }); return [i, h('label', { class: 'f' }, label, i)]; };
  const [la, laF] = co('lat', 'Breitengrad'), [ln, lnF] = co('lng', 'Längengrad'), on = () => { touch(); showPos(); };
  pane.append(h('button', { type: 'button', class: 'backl', html: ICON.back + '<span>Alle Standorte</span>', onclick: () => leave(() => { ed = null; renderAdmin(); }) }), head(p.title),
    h('h4', {}, 'Adresse'),
    h('div', { class: 'form' }, field(p, 'house', 'Name des Hauses', { cls: 'full', on, hint: 'Freiwillig. Steht als Überschrift, wenn mehrere Dienste im Haus sind, zum Beispiel „Caritas-Zentrum Pankow“.' }), field(p, 'street', 'Straße und Hausnummer', { cls: 'full', on }), field(p, 'zip', 'PLZ', { on, attrs: { inputmode: 'numeric' } }), field(p, 'city', 'Ort', { on })), twin,
    Store.mode === 'sharepoint' && Store.fields && !Store.fields.has('Haus') ? h('p', { class: 'msg err' }, 'Der SharePoint-Liste fehlt die Spalte „Haus“, der Name des Hauses wird deshalb nicht gespeichert. Unter „Einrichtung“ lässt sie sich ergänzen.') : '',
    h('div', { class: 'posbox' }, posLine, h('div', { class: 'tools' }, find, btn('Auf der Karte setzen', startPick)), note, h('details', {}, h('summary', {}, 'Koordinaten eingeben'), h('div', { class: 'form' }, laF, lnF))),
    h('h4', {}, 'Dienste an dieser Adresse'), h('div', { class: 'rows' }, p.locs.map(l => dienstFold(l, touch))),
    btn('Dienst hinzufügen', () => { const l = emptyLoc(); p.locs.push(l); p.open = l._k; p.dirty = true; renderAdmin(true); const i = $('#adm .fold.on .in'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 'add', { 'data-k': 'addd' }));
  saveBar(foot, p, savePlace, () => { ed = null; renderAdmin(); }); showPos();
}
function dienstFold(l, touch) {
  const p = ed, redraw = () => { p.dirty = true; renderAdmin(true); };
  return openRow(p, l._k, [h('i', { class: 'ic', html: catIcon(l.cats[0]) }), h('span', { class: 't' }, h('b', {}, l.name || 'Neuer Dienst'), h('small', {}, l.cats.map(catName).join(', ') || 'Noch kein Angebot')), l.active === false ? h('em', {}, 'ausgeblendet') : null], () => {
    const chips = h('div', { class: 'chips' });
    for (const g of GROUPS) { const cs = S.categories.filter(c => groupOf(c.key) === g); if (!cs.length) continue;
      chips.append(h('span', { class: 'gn' }, g.name), h('div', {}, cs.sort(nameSort).map(c => { const b = h('button', { type: 'button', 'aria-pressed': l.cats.includes(c.key), onclick: () => { const i = l.cats.indexOf(c.key); i < 0 ? l.cats.push(c.key) : l.cats.splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); touch(); } }, h('i', { html: catIcon(c.key) }), c.name); return b; }))); }
    const del = p.isNew && p.locs.length === 1 ? null : btn('Dienst löschen', () => sure(del, 'Wirklich löschen?', () => { p.locs = p.locs.filter(x => x !== l); if (l.id) p.gone.push(l); redraw(); }), 'danger');
    return h('div', { class: 'form' }, field(l, 'name', 'Name des Dienstes', { cls: 'full', on: touch }), h('div', { class: 'f full', role: 'group', 'aria-label': 'Angebote' }, 'Angebote', chips),
      field(l, 'phone', 'Telefon', { on: touch, type: 'tel' }), field(l, 'email', 'E-Mail', { on: touch, type: 'email' }), field(l, 'web', 'Internet', { on: touch }), field(l, 'hours', 'Sprechzeiten', { on: touch }),
      field(l, 'extra', 'Im Haus', { cls: 'full', on: touch, hint: 'Aufgang, Etage oder Raum' }), field(l, 'desc', 'Beschreibung', { cls: 'full', on: touch, area: true }),
      h('div', { class: 'full tools' }, check('Auf der Karte zeigen', l.active !== false, v => { l.active = v; redraw(); }), l.spId && Store.listId ? h('a', { class: 'ver', href: Store.siteUrl() + '/_layouts/15/Versions.aspx?list=' + encodeURIComponent('{' + Store.listId + '}') + '&ID=' + l.spId, target: '_blank', rel: 'noopener' }, 'Frühere Fassungen') : null, del)); });
}
async function savePlace(say) {
  const p = ed, open = l => { p.open = l._k; renderAdmin(true); };
  for (const l of p.locs) { const why = !String(l.name).trim() ? 'Bitte jedem Dienst einen Namen geben.' : !l.cats.length && l.active !== false ? 'Bitte für „' + l.name + '“ mindestens ein Angebot wählen.' : ''; if (why) { if (p.open !== l._k) open(l); const m = $('#adm .save p'); if (p.open === l._k && m) { m.className = 'err'; m.textContent = why; $('#adm [data-k=save]').disabled = false; } throw new Error(why); } }
  if (!hasPos(p) && p.locs.some(l => l.active !== false)) { say('Position wird gesucht …'); const r = p.street || p.city ? await geocodeAddress([p.street, p.zip, p.city].filter(Boolean).join(' ')) : null;
    if (r && r !== 'unreachable') { p.lat = r.lat; p.lng = r.lng; } else throw new Error('Ohne Position kann der Standort nicht auf der Karte stehen. Bitte auf der Karte setzen oder die Dienste ausblenden.'); }
  const same = { street: p.street.trim(), zip: String(p.zip).trim(), city: p.city.trim(), house: p.house.trim(), lat: hasPos(p) ? p.lat : null, lng: hasPos(p) ? p.lng : null };
  const next = S.locs.map(clean); let n = 0; const jobs = [];
  for (const l of p.gone) jobs.push(async () => { const i = next.findIndex(x => x.id === l.id); if (i < 0) return; const [o] = next.splice(i, 1); await Store.deleteLocation(o, next); });
  for (const l of p.locs) { const rec = Object.assign(clean(l), same, { name: l.name.trim() }), old = next.find(x => x.id === l.id) || null; if (old && !['name', 'phone', 'email', 'web', 'hours', 'extra', 'desc', 'active', 'street', 'zip', 'city', 'house', 'lat', 'lng'].some(k => (old[k] == null ? '' : old[k]) !== (rec[k] == null ? '' : rec[k])) && String(old.cats) === String(rec.cats)) continue;
    jobs.push(async () => { delete rec.demo; if (old) next[next.indexOf(old)] = rec; else { rec.id = 'loc-' + Date.now().toString(36) + n; next.push(rec); } await Store.saveLocation(rec, next); l.id = rec.id; l.spId = rec.spId; }); }
  try { for (const j of jobs) { say('Wird gespeichert … ' + (++n) + ' / ' + jobs.length); await j(); } }
  catch (e) { if (Store.mode === 'sharepoint') { S.locs = await Store.loadLocations().catch(() => S.locs); dataChanged(); } throw new Error('Nicht alles wurde gespeichert: ' + e.message); }   // the list says what arrived
  S.locs = next; ed = null; dataChanged(); admNote = ['Gespeichert: ' + (p.house || p.locs.length && p.locs[0].name || p.title) + '.', 'ok']; renderAdmin();
}
let pickMarker = null;
function startPick() {
  picking = ed; adm.classList.remove('on'); root.classList.add('picking'); $('#pickbar').classList.add('on');
  if (hasPos(ed)) { pickMarker = new maplibregl.Marker({ color: RED }).setLngLat([ed.lng, ed.lat]).addTo(map); map.jumpTo({ center: [ed.lng, ed.lat], zoom: Math.max(map.getZoom(), 13) }); }
}
function pickDone(ll) {
  if (ll) { picking.lat = +ll.lat.toFixed(6); picking.lng = +ll.lng.toFixed(6); picking.placed = picking.dirty = true; }
  if (pickMarker) { pickMarker.remove(); pickMarker = null; }
  picking = null; root.classList.remove('picking'); $('#pickbar').classList.remove('on'); adm.classList.add('on'); renderAdmin(true); refit(true);
}
$('#pickx').addEventListener('click', () => pickDone(null));
function dataChanged() { reindex(); updateLocSource(); renderCats(); applyStage(); }

/* ---------- areas and services: names, icons, order, what the filter shows */
function startCats() { edCat = { dirty: false, open: null, groups: GROUPS.map(g => Object.assign({}, g)), cats: S.categories.map(c => Object.assign({}, c, { group: groupOf(c.key).key, icon: iconRef(c.key) || '', words: c.words == null ? CAT_WORDS[kindOf(c.key)] || '' : c.words })) }; }
function admCats(pane, foot) {
  if (!edCat) startCats();
  const e = edCat, touch = () => e.touch(), redraw = () => { e.dirty = true; renderAdmin(true); }, uses = k => S.locs.filter(l => l.cats.includes(k)).length, ico = o => h('i', { class: 'ic', html: drawIcon(o.icon) });
  const newKey = p => p + Date.now().toString(36);
  pane.append(head('Angebote', 'Die Bereiche sind die Kacheln auf der Startseite. Jedes Angebot gehört zu einem Bereich.', btn('Neuer Bereich', () => { const g = { key: newKey('g-'), name: '', short: '', icon: 'adoption' }; e.groups.push(g); e.open = g.key; redraw(); focusOpen(); }), btn('Neues Angebot', () => { const c = { key: newKey('c-'), name: '', icon: 'adoption', group: e.groups[0].key, words: '', fresh: true }; e.cats.push(c); e.open = c.key; redraw(); focusOpen(); }, 'pri')));
  e.groups.forEach((g, gi) => { const cs = e.cats.filter(c => c.group === g.key).sort(nameSort), move = d => { e.groups.splice(gi, 1); e.groups.splice(gi + d, 0, g); redraw(); };
    const name = h('b', {}, g.name || 'Neuer Bereich'), sec = h('section', { class: 'area' }, h('div', { class: 'ahead' },
      openRow(e, g.key, [ico(g), h('span', { class: 't' }, name)], () => h('div', { class: 'form' }, field(g, 'name', 'Name des Bereichs', { on: v => { name.textContent = v || 'Neuer Bereich'; touch(); } }), field(g, 'short', 'Kurzname', { on: touch, attrs: { maxlength: 10 }, hint: 'Für die Leiste am Telefon, höchstens 10 Zeichen' }), iconPick(g, redraw),
        h('div', { class: 'full tools' }, cs.length ? h('p', { class: 'hint' }, 'Löschen geht, sobald kein Angebot mehr in diesem Bereich ist.') : e.groups.length > 1 ? btn('Bereich löschen', () => { e.groups.splice(gi, 1); redraw(); }, 'danger') : null))),
      h('button', { type: 'button', class: 'mv', 'data-k': 'up-' + g.key, 'aria-label': (g.name || 'Bereich') + ' nach oben', disabled: !gi, html: ICON.up, onclick: () => move(-1) }), h('button', { type: 'button', class: 'mv dn', 'data-k': 'dn-' + g.key, 'aria-label': (g.name || 'Bereich') + ' nach unten', disabled: gi === e.groups.length - 1, html: ICON.up, onclick: () => move(1) })));
    if (!cs.length) sec.append(h('p', { class: 'empty' }, 'Noch kein Angebot in diesem Bereich. Er erscheint erst, wenn eines dazugehört.'));
    for (const c of cs) { const n = uses(c.key), nm = h('b', {}, c.name || 'Neues Angebot');
      sec.append(openRow(e, c.key, [ico(c), h('span', { class: 't' }, nm), c.hidden ? h('em', {}, 'nicht im Filter') : null, h('small', { class: 'n' }, dienste(n))], () => {
        const into = e.cats.filter(x => x !== c && x.name).sort(nameSort), del = n ? null : btn('Angebot löschen', () => { e.cats = e.cats.filter(x => x !== c); redraw(); }, 'danger');
        return h('div', { class: 'form' }, field(c, 'name', 'Name', { on: v => { nm.textContent = v || 'Neues Angebot'; touch(); } }), choice('Bereich', c.group, e.groups.map(x => [x.key, x.name || 'Neuer Bereich']), v => { c.group = v; redraw(); }), iconPick(c, redraw),
          field(c, 'words', 'Weitere Suchwörter', { cls: 'full', on: touch, hint: 'Wörter, unter denen Menschen das Angebot auch suchen, mit Leerzeichen getrennt' }),
          h('div', { class: 'full tools' }, check('Im Filter zeigen', !c.hidden, v => { c.hidden = !v; redraw(); }), del),
          !c.fresh && n ? choice('Mit einem anderen Angebot zusammenlegen', '', [['', 'Nicht zusammenlegen']].concat(into.map(x => [x.key, x.name])), v => { const t = e.cats.find(x => x.key === v); if (!t) return; t.was = [...new Set([].concat(t.was || [], c.was || [], c.key, S.categories.find(x => x.key === c.key).name))]; e.cats = e.cats.filter(x => x !== c); e.open = t.key; redraw(); }, 'full') : null); })); }
    pane.append(sec); });
  saveBar(foot, e, async () => {
    for (const g of e.groups) { g.name = g.name.trim(); g.short = (g.short || '').trim() || g.name.split(' ')[0].slice(0, 10); if (!g.name) { e.open = g.key; throw new Error('Bitte jedem Bereich einen Namen geben.'); } }
    const seen = new Map(); for (const c of e.cats) { c.name = c.name.trim(); if (!c.name) { e.open = c.key; throw new Error('Bitte jedem Angebot einen Namen geben.'); } const k = norm(c.name); if (seen.has(k)) throw new Error('„' + c.name + '“ gibt es zweimal. Bitte umbenennen oder zusammenlegen.'); seen.set(k, c); }
    const cats = e.cats.map(c => { const o = Object.assign({}, c), old = S.categories.find(x => x.key === c.key); delete o.fresh; if (!o.hidden) delete o.hidden; if (old && old.name !== o.name) o.was = [...new Set([].concat(o.was || [], old.name))].filter(w => norm(w) !== norm(o.name)); return o; });   // entries in the list keep the old name until they are next saved; it still leads here
    for (const c of cats) if (c.was) c.was = c.was.filter(w => !cats.some(x => x !== c && norm(x.name) === norm(w)));
    const set = Object.assign({}, S.settings, { groups: e.groups, categories: cats }); await Store.saveSettings(set); S.settings = set;
    S.locs = S.locs.map(clean); useSettings(); S.locs.forEach(l => { l.cats = l.cats.map(catKeyFor); }); [...S.cats].forEach(k => { if (!catOf(k) || catOf(k).hidden) S.cats.delete(k); });
    edCat = null; dataChanged(); admNote = ['Gespeichert.', 'ok']; renderAdmin();
  }, () => { edCat = null; renderAdmin(); });
  if (S.settings.groups || S.settings.categories) pane.append(btn('Auf Voreinstellung zurücksetzen', async ev => sure(ev.target, 'Alle Anpassungen verwerfen?', async () => { const set = Object.assign({}, S.settings); delete set.groups; const mine = (set.categories || []).filter(c => !D.cats.some(d => d.key === c.key)); delete set.categories; if (mine.length) set.categories = D.cats.concat(mine.map(c => ({ key: c.key, name: c.name })));
    try { await Store.saveSettings(set); S.settings = set; S.locs = S.locs.map(clean); useSettings(); edCat = null; dataChanged(); admNote = ['Bereiche und Zeichen entsprechen wieder der Voreinstellung.', 'ok']; } catch (x) { admNote = [x.message, 'err']; } renderAdmin(); })));
}
function focusOpen() { const i = $('#adm .fold.on .in'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }
function iconPick(o, redraw) {
  const own = o.icon && o.icon.startsWith('svg:'), msg = h('small', { role: 'status' }), file = h('input', { type: 'file', accept: '.svg,image/svg+xml', class: 'sr', id: 'bx-svg' });
  file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return; const s = f.size < 2e5 && cleanSvg(await f.text()); if (!s || s.length > 6000) { msg.className = 'err'; msg.textContent = s ? 'Das Zeichen ist zu aufwendig. Bitte ein einfaches Zeichen nehmen (höchstens 6 KB).' : 'In der Datei ist kein lesbares SVG-Zeichen.'; return; } o.icon = 'svg:' + s; redraw(); });
  const b = (ref, name) => h('button', { type: 'button', 'data-k': 'i-' + name, 'aria-label': name, title: name, 'aria-pressed': o.icon === ref, html: drawIcon(ref), onclick: () => { o.icon = ref; redraw(); } });
  return h('div', { class: 'f full', role: 'group', 'aria-label': 'Zeichen' }, 'Zeichen', h('div', { class: 'icons' }, own ? b(o.icon, 'Eigenes Zeichen') : null, Object.keys(CAT_ICON).map(k => b(k, ICON_NAME[k] || k))), h('span', { class: 'up' }, h('label', { for: 'bx-svg', class: 'btn' }, 'Eigenes Zeichen (SVG)', file), msg));
}

/* ---------- background map */
async function changeSettings(patch) { const set = Object.assign({}, S.settings, patch); try { await Store.saveSettings(set); S.settings = set; return true; } catch (e) { admNote = ['Nicht gespeichert: ' + e.message, 'err']; return false; } }
async function reloadProvider() { const prov = await resolveProvider(); map.setStyle(baseStyle(prov), { diff: false }); map.once('styledata', () => { applyStage(); }); }
function admMap(pane) {
  const cur = activeProvider().id, all = providers(), use = async id => { if (await changeSettings({ provider: id })) await reloadProvider(); renderAdmin(true); };
  pane.append(head('Karte', 'Übersicht und Regionen zeichnet der Explorer immer selbst. Die Detailkarte erscheint in einem Bezirk oder einer Pfarrei.' + (Tiles.ok ? ' Mitgeliefert ist eine OpenStreetMap-Karte (Stand ' + Tiles.man.osm + '), dafür ist kein Online-Dienst nötig.' : '')));
  const row = p => { const st = S.provStatus[p.id], i = h('input', { type: 'radio', name: 'prov' }); i.checked = p.id === cur; i.addEventListener('change', () => use(p.id));
    return h('div', { class: 'prov' }, h('label', {}, i, h('span', { class: 't' }, h('b', {}, p.name), h('small', {}, p.note || p.url))), st == null || p.type === 'builtin' || p.type === 'auto' ? null : h('em', { class: st ? 'ok' : '' }, st ? 'erreichbar' : 'nicht erreichbar'),
      p.builtin ? null : btn('Entfernen', async () => { if (await changeSettings({ customProviders: S.settings.customProviders.filter(x => x.id !== p.id), provider: cur === p.id ? 'auto' : cur }) && cur === p.id) await reloadProvider(); renderAdmin(true); }, 'danger')); };
  const first = all.filter(p => p.id === 'auto' || p.id === 'builtin' || p.id === cur), rest = all.filter(p => !first.includes(p));
  const test = btn('Alle Dienste prüfen', async () => { test.disabled = true; test.textContent = 'Wird geprüft …'; await Promise.all(all.filter(p => p.type !== 'builtin' && p.type !== 'auto').map(async p => { S.provStatus[p.id] = (await probe(p)).ok; })); renderAdmin(true); });
  const n = { name: '', type: 'vector', url: '', attribution: '', key: '' }, msg = h('p', { class: 'msg', role: 'status' }), geo = { g: S.settings.geocoder || CONFIG.geocoder };
  pane.append(h('div', { class: 'rows', role: 'radiogroup', 'aria-label': 'Detailkarte' }, first.map(row)), h('details', { open: Object.keys(S.provStatus).length > 0 }, h('summary', {}, 'Andere Kartendienste'), h('div', { class: 'rows' }, rest.map(row)), test),
    h('details', {}, h('summary', {}, 'Eigenen Kartendienst eintragen'), h('div', { class: 'form' }, field(n, 'name', 'Name'), choice('Art', n.type, [['vector', 'Vektor (Style-JSON)'], ['raster', 'Raster ({z}/{x}/{y} oder WMS mit {bbox-epsg-3857})']], v => { n.type = v; }), field(n, 'url', 'Adresse', { cls: 'full', attrs: { placeholder: 'https://…' } }), field(n, 'attribution', 'Quellenangabe'), field(n, 'key', 'API-Schlüssel', { hint: 'Nur falls nötig, ersetzt {key} in der Adresse' }),
      h('div', { class: 'full tools' }, btn('Hinzufügen', async () => { if (!n.name.trim() || !/^https:\/\//.test(n.url.trim())) { msg.className = 'msg err'; msg.textContent = 'Bitte Name und eine https-Adresse angeben.'; return; } await changeSettings({ customProviders: (S.settings.customProviders || []).concat(Object.assign({}, n, { id: 'c-' + Date.now().toString(36), url: n.url.trim() })) }); renderAdmin(true); }), msg))),
    h('details', {}, h('summary', {}, 'Adresssuche'), h('div', { class: 'form' }, field(geo, 'g', 'Dienst, der aus einer Adresse die Position ermittelt', { cls: 'full', hint: '{q} steht für die Adresse. Voreingestellt ist Nominatim von OpenStreetMap, als Ersatz Photon von Komoot.' }), h('div', { class: 'full tools' }, btn('Übernehmen', async () => { if (await changeSettings({ geocoder: geo.g.trim() })) admNote = ['Gespeichert.', 'ok']; renderAdmin(); })))));
}

/* ---------- SharePoint lists */
const missing = () => Store.mode === 'sharepoint' && Store.fields ? SP_FIELDS.map(f => f[0]).filter(n => !Store.fields.has(n)) : [];
async function reload() { S.settings = await Store.loadSettings(); useSettings(); S.locs = (await Store.loadLocations()).map(l => Object.assign({}, l)); dataChanged(); }
/* where the program comes from: SharePoint runs scripts and workers only from its own address or a source the tenant's admins trust */
function admSource() {
  const base = new URL(BX_BASE || './', location.href), own = base.origin === location.origin, stop = BX_VIOL.slice(0, 3);
  return { ok: own && !stop.length, text: stop.length ? 'Der Browser hat etwas blockiert: ' + stop.join(' · ') : own ? 'Liegen auf ' + base.host + ' wie diese Seite. Die Sicherheitsrichtlinie von SharePoint lässt das zu.' : 'Liegen auf ' + base.host + '. SharePoint blockiert das, bitte in eine Bibliothek dieser SharePoint-Umgebung legen.' };
}
let health = null;
function admSetup(pane) {
  const c = Store.cfg, sp = Store.mode === 'sharepoint', miss = missing(), msg = h('p', { class: 'msg' + (Store.error ? ' err' : ''), role: 'status' }, Store.error ? 'Keine Verbindung: ' + Store.error : ''), say = (t, cls) => { msg.textContent = t; msg.className = 'msg ' + (cls || ''); };
  const run = (text, fn, cls) => { const b = btn(text, async () => { b.disabled = true; try { await fn(b); } catch (e) { say(e.message, 'err'); } b.disabled = false; }, cls); return b; }, done = t => { admNote = [t, 'ok']; renderAdmin(); };
  const row = (ok, what, det) => h('li', {}, h('i', { class: 'yes' + (ok ? ' on' : ok === false ? ' no' : ''), html: ok ? ICON_OK : '' }), h('b', {}, what, h('span', { class: 'sr' }, ok ? ', in Ordnung' : ok === false ? ', offen' : '')), h('span', {}, det));
  const provision = run(sp ? 'Einrichtung ergänzen' : 'Einrichten', async () => { LS.set('bx.sp', c); say('Listen, Spalten und Sicherung werden eingerichtet …'); await Store.provision(); await Store.init(); if (Store.mode === 'sharepoint') await reload(); health = null; done('Alles ist eingerichtet.'); }, 'pri');
  const list = h('ul', { class: 'checks' }), bak = h('div'), src = admSource();
  const draw = () => {
    const H = sp && health || {}, wait = sp && !health, last = (H.files || [])[0], open = sp ? miss.length || !Store._setOk || health && (!H.versions || !H.files) : true;
    provision.hidden = !Store.siteUrl() || !open; list.textContent = ''; bak.textContent = '';
    list.append(row(!!Store.siteUrl(), 'Website', Store.siteUrl() || 'Nicht erkannt. Liegt die Seite in SharePoint, geht das von selbst.'),
      row(sp, 'Liste „' + c.locationsList + '“', sp ? dienste(S.locs.length) : 'Nicht gefunden. Änderungen bleiben bis dahin in diesem Browser.'),
      row(sp && !miss.length, 'Spalten', !sp ? 'Folgen mit der Liste' : miss.length ? 'Es fehlt: ' + miss.join(', ') : 'Alle ' + SP_FIELDS.length + ' vorhanden'),
      row(sp && Store._setOk, 'Liste „' + c.settingsList + '“', !sp ? 'Für Angebote, Bereiche und Zeichen' : !Store._setOk ? 'Nicht gefunden' : Store._setId ? 'Anpassungen sind gespeichert' : 'Bereit, noch keine Anpassungen'),
      row(wait ? null : !!H.versions, 'Versionsverlauf', wait ? 'Wird geprüft …' : H.versions ? 'An. Jede Änderung an einem Eintrag lässt sich zurückholen.' : sp ? 'Aus. Frühere Fassungen einzelner Einträge gehen verloren.' : 'Hält jede Änderung an einem Eintrag fest'),
      row(wait ? null : !!H.files && !Store.bak.error, 'Tägliche Sicherung', wait ? 'Wird geprüft …' : Store.bak.error ? 'Zuletzt nicht geschrieben: ' + Store.bak.error : H.files ? last ? 'Zuletzt ' + backupTitle(last.Name).replace(/^Heute/, 'heute') : 'Bereit. Die erste entsteht mit der nächsten Änderung.' : sp ? 'Die Bibliothek „' + c.backupList + '“ fehlt.' : 'Eine Datei je Tag mit Änderungen'),
      row(src.ok, 'Programmdateien', src.text));
    if (H.files) {
      const rows = H.files.map(f => h('div', { class: 'brow' }, h('span', { class: 't' }, h('b', {}, backupTitle(f.Name)), h('small', {}, Math.max(1, Math.round(f.Length / 1024)) + ' KB')), run('Vergleichen', async () => { say('Sicherung wird gelesen …'); await openRestore(backupTitle(f.Name), await Store.readBackup(f.Name)); })));
      rows.forEach((x, k) => x.querySelector('button').setAttribute('aria-label', 'Sicherung vergleichen: ' + backupTitle(H.files[k].Name)));
      if (rows.length) bak.append(h('div', { class: 'rows' }, rows.slice(0, 5)), rows.length > 5 ? h('details', {}, h('summary', {}, plural(rows.length - 5, 'ältere Sicherung', 'ältere Sicherungen')), h('div', { class: 'rows' }, rows.slice(5))) : '');
    }
  };
  const file = h('input', { type: 'file', accept: '.json', id: 'bx-res', class: 'sr' });
  file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return; try { await openRestore('„' + f.name + '“', JSON.parse(await f.text())); } catch (e) { say(e instanceof SyntaxError ? 'Die Datei ist keine Sicherung.' : e.message, 'err'); } });
  pane.append(head('Einrichtung', 'Standorte und Einstellungen liegen in zwei SharePoint-Listen. Wer etwas ändern darf, regeln deren Berechtigungen.', provision), msg, list,
    h('details', { open: !Store.siteUrl() }, h('summary', {}, 'Andere Website oder Listennamen'), h('div', { class: 'form' }, field(c, 'siteUrl', 'Adresse der Website', { cls: 'full', attrs: { placeholder: Store.siteUrl() || 'https://….sharepoint.com/sites/…' } }), field(c, 'locationsList', 'Liste für Standorte'), field(c, 'settingsList', 'Liste für Einstellungen'), field(c, 'backupList', 'Bibliothek für Sicherungen', { cls: 'full' }),
      h('div', { class: 'full tools' }, run('Verbinden', async () => { LS.set('bx.sp', c); say('Verbindung wird geprüft …'); health = null; Store.bak.day = ''; await Store.init(); if (Store.mode !== 'sharepoint') throw new Error(Store.siteUrl() ? 'Keine Verbindung: ' + Store.error : 'Bitte die Adresse der SharePoint-Website eintragen.'); await reload(); done('Verbunden mit ' + Store.siteUrl() + '.'); })))),
    h('h4', {}, 'Sicherungen'), h('p', { class: 'hint' }, 'An jedem Tag mit Änderungen entsteht von selbst eine Datei mit allen Diensten und Einstellungen, zusätzlich vor jeder Übernahme aus Excel. Einen einzelnen Dienst holt „Frühere Fassungen“ in seinem Formular zurück.'), bak,
    h('div', { class: 'tools' }, sp ? run('Jetzt sichern', async () => { say('Wird gesichert …'); await Store.writeBackup(); health = await Store.health(); done('Gesichert.'); }) : null,
      run('Herunterladen', async () => download(backupName(), JSON.stringify(sp ? await Store.snapshot() : backupData(S.locs.map(l => Object.assign(clean(l), { cats: l.cats.map(catName) })), S.settings)))), h('label', { for: 'bx-res', class: 'btn' }, 'Aus Datei wiederherstellen', file)),
    sp && !S.locs.length || !sp && (LS.get('bx.locations', null) || LS.get('bx.settings', null)) ? h('h4', {}, 'Beispieldaten') : '', h('div', { class: 'tools' },
      sp && !S.locs.length ? run('Beispieldaten in die Liste schreiben', async () => { let i = 0; for (const l of D.locations) { const r = Object.assign({}, l); delete r.id; await Store.saveLocation(r); say('Beispieldaten werden geschrieben … ' + (++i) + ' / ' + D.locations.length); } await reload(); done('Beispieldaten geschrieben.'); }) : null,
      !sp && (LS.get('bx.locations', null) || LS.get('bx.settings', null)) ? run('Auf Beispieldaten zurücksetzen', async b => sure(b, 'Alle Änderungen in diesem Browser löschen?', async () => { LS.del('bx.locations'); LS.del('bx.settings'); await reload(); done('Zurückgesetzt.'); }), 'danger') : null));
  draw(); if (sp) Store.health().then(x => { health = x; if (list.isConnected) draw(); });
}

/* ---------- going back to a backup: shows what differs, and only what is ticked is changed */
const backupTitle = n => { const m = n.match(BACKUP_NAME); if (!m) return n; const d = new Date(m[1] + 'T12:00'), t = m[1] === today() ? 'Heute' : d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); return t + (m[4] ? ', ' + m[2] + ':' + m[3] + ' Uhr, ' + m[4].replace(/-/g, ' ').replace('vor import', 'vor der Übernahme').replace('vor wiederherstellung', 'vor dem Wiederherstellen') : ''); };
const BACKUP_FIELDS = { name: 'Name', cats: 'Angebote', house: 'Haus', street: 'Straße', zip: 'PLZ', city: 'Ort', extra: 'Im Haus', phone: 'Telefon', email: 'E-Mail', web: 'Internet', hours: 'Sprechzeiten', desc: 'Beschreibung', lat: 'Position', lng: 'Position', active: 'Sichtbarkeit' };
let res = null;
async function openRestore(title, data) {
  if (!data || !Array.isArray(data.locations) || !data.locations.every(l => l && typeof l.name === 'string')) throw new Error('Die Datei ist keine Sicherung.');
  const sp = Store.mode === 'sharepoint', cur = (sp ? await Store.loadLocations() : S.locs.map(l => Object.assign(clean(l), { cats: l.cats.map(catName) }))), key = l => norm(l.name) + '|' + strKey(l.street || ''), left = new Set(cur), rows = [];
  const val = (l, k) => k === 'cats' ? (l.cats || []).join('; ') : k === 'active' ? l.active !== false : k === 'lat' || k === 'lng' ? hasPos(l) ? +(+l[k]).toFixed(6) : '' : String(l[k] == null ? '' : l[k]);
  const find = f => { for (const c of left) if (f(c)) { left.delete(c); return c; } return null; }, twin = new Map();
  for (const l of data.locations) { const c = find(c => sp ? l.spId && c.spId === l.spId : c.id === l.id); if (c) twin.set(l, c); }
  for (const l of data.locations) if (!twin.has(l)) { const c = find(c => key(c) === key(l)); if (c) twin.set(l, c); }   // written anew since: same name in the same street
  for (const l of data.locations) { const c = twin.get(l), diff = c ? [...new Set(Object.keys(BACKUP_FIELDS).filter(k => val(c, k) !== val(l, k)).map(k => BACKUP_FIELDS[k]))] : null; if (!c) rows.push({ kind: 'gone', l, on: true }); else if (diff.length) rows.push({ kind: 'diff', l, c, diff, on: true }); }
  for (const c of left) rows.push({ kind: 'new', c, on: false });
  const flat = o => JSON.stringify(o || {}, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v);
  res = { title, rows, settings: data.settings && flat(data.settings) !== flat(S.settings) ? data.settings : null, setOn: false }; renderAdmin();
}
function admRestore(pane, foot) {
  const R = res, sp = Store.mode === 'sharepoint', back = () => { res = null; renderAdmin(); }, note = h('p', { role: 'status' }), n = () => R.rows.filter(x => x.on).length + (R.setOn ? 1 : 0);
  const go = btn('', async () => {
    go.disabled = true; note.className = ''; const tell = t => { note.textContent = t; }, set = R.rows.filter(x => x.on && x.kind !== 'new'), del = R.rows.filter(x => x.on && x.kind === 'new');
    try {
      tell('Der jetzige Stand wird gesichert …'); await Store.safety('vor-wiederherstellung'); let errs = [];
      if (R.setOn) { await Store.saveSettings(R.settings); S.settings = R.settings; useSettings(); }
      if (sp) {
        errs = await pool(set, 4, x => { const o = Object.assign({}, x.l); delete o.id; delete o.spId; if (x.c) { o.id = x.c.id; o.spId = x.c.spId; } return Store.saveLocation(o); }, i => tell('Wird geschrieben … ' + i + ' / ' + set.length));
        if (!errs.length) errs = await pool(del, 4, x => Store.deleteLocation(x.c), i => tell('Wird gelöscht … ' + i + ' / ' + del.length));
        S.locs = await Store.loadLocations();
      } else {
        const gone = new Set(del.map(x => x.c.id)), swap = new Map(set.filter(x => x.c).map(x => [x.c.id, x.l])), next = S.locs.filter(l => !gone.has(l.id)).map(l => clean(swap.has(l.id) ? Object.assign({}, swap.get(l.id), { id: l.id, cats: swap.get(l.id).cats.map(catKeyFor).filter(Boolean) }) : l)).concat(set.filter(x => !x.c).map(x => Object.assign({}, x.l, { cats: x.l.cats.map(catKeyFor).filter(Boolean) })));
        if (!LS.set('bx.locations', next)) throw new Error('Speichern im Browser nicht möglich.'); S.locs = next;
      }
      dataChanged(); health = null; res = null; const all = set.length + del.length;
      admNote = errs.length ? [(all - errs.length) + ' von ' + all + ' wiederhergestellt. Fehler: ' + errs[0][1].message, 'err'] : ['Wiederhergestellt: ' + [all ? dienste(all) : '', R.setOn ? 'Angebote und Einstellungen' : ''].filter(Boolean).join(', ') + '.', 'ok']; renderAdmin();
    } catch (e) { note.className = 'err'; tell(e.message); go.disabled = false; }
  }, 'pri', { 'data-k': 'restore' });
  const upd = () => { go.textContent = 'Auswahl wiederherstellen'; go.disabled = !n(); note.textContent = n() ? n() + ' ausgewählt' : 'Nichts ausgewählt'; };
  const block = (kind, title, hint, sub) => { const L = R.rows.filter(x => x.kind === kind); if (!L.length) return []; const boxes = [], all = check('Alle', L.every(x => x.on), v => { L.forEach((x, i) => { x.on = v; boxes[i].querySelector('input').checked = v; }); upd(); });
    L.forEach(x => boxes.push(h('div', { class: 'brow' }, check('', x.on, v => { x.on = v; all.querySelector('input').checked = L.every(y => y.on); upd(); }))));
    boxes.forEach((b, i) => b.querySelector('label span').append(h('b', {}, (L[i].l || L[i].c).name), h('small', {}, sub(L[i]))));
    return [h('h4', {}, title + ' (' + L.length + ')'), h('p', { class: 'hint' }, hint), L.length > 1 ? all : null, h('div', { class: 'rows' }, boxes)].filter(Boolean); };
  const adr = l => [(l.cats || []).map(catName).join(', '), l.street, [l.zip, l.city].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  pane.append(h('button', { type: 'button', class: 'backl', html: ICON.back + '<span>Einrichtung</span>', onclick: back }), head('Sicherung: ' + R.title, R.rows.length || R.settings ? 'Das ist seitdem anders. Nur was angekreuzt ist, wird zurückgeholt. Der jetzige Stand wird vorher gesichert.' : 'Der jetzige Stand ist gleich, es gibt nichts zurückzuholen.'),
    ...block('gone', 'Seitdem gelöscht', 'Wird wieder angelegt.', x => adr(x.l)), ...block('diff', 'Seitdem geändert', 'Bekommt den Stand der Sicherung.', x => 'Anders: ' + x.diff.join(', ')), ...block('new', 'Seitdem angelegt', 'Bleibt, solange es nicht angekreuzt ist. Angekreuzt wird es gelöscht.', x => adr(x.c)),
    ...(R.settings ? [h('h4', {}, 'Angebote und Einstellungen'), h('div', { class: 'rows' }, h('div', { class: 'brow' }, check('Bereiche, Angebote, Zeichen und Kartendienst zurückholen', R.setOn, v => { R.setOn = v; upd(); })))] : []));
  if (R.rows.length || R.settings) { foot.classList.add('on'); foot.append(note, btn('Abbrechen', back), go); upd(); }
}
function download(name, text) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name }); root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* what the public website gets: only what the map shows, nothing hidden */
const publicData = () => ({ stand: new Date().toISOString().slice(0, 10), settings: ['groups', 'categories', 'provider', 'customProviders'].reduce((o, k) => { if (S.settings[k]) o[k] = S.settings[k]; return o; }, {}), locations: S.locs.filter(l => l._p).map(l => { const o = clean(l); delete o.spId; delete o.active; for (const k in o) if (o[k] === '' || o[k] == null) delete o[k]; o.cats = l.cats.map(catName); return o; }) });
function admEmbed(pane) {
  const base = BX_BASE ? new URL(BX_BASE, location.href).href : new URL('./', location.href).href, code = t => { const b = btn('Kopieren', async () => { try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = (root.getRootNode().getSelection || getSelection).call(root.getRootNode().getSelection ? root.getRootNode() : window); s.removeAllRanges(); s.addRange(r); } }); const pre = h('pre', { tabindex: '0' }, t); return h('div', { class: 'code' }, pre, b); };
  pane.append(head('Einbinden'),
    h('h4', {}, 'Im Intranet'), h('p', { class: 'hint' }, 'Diesen Code unverändert in ein Webpart für eigenen Code (Script-Editor) einfügen. Die Karte liest die SharePoint-Listen direkt, Änderungen sind sofort da. Die Programmdateien müssen in derselben SharePoint-Umgebung liegen. Eigene Befehle zwischen <script> und </script> führt SharePoint seit 2026 nicht mehr aus.'), code('<div data-bistumsexplorer data-base="' + base + '" data-height="720px"></div>\n<script src="' + base + 'bistumsexplorer.js"></script>'),
    h('h4', {}, 'Auf der öffentlichen Website'), h('p', { class: 'hint' }, 'Die Website hat keinen Zugriff auf SharePoint. Sie liest eine Datei mit allen sichtbaren Standorten, Angeboten und Zeichen. Nach Änderungen die Datei neu herunterladen und auf der Website ersetzen.'),
    h('div', { class: 'tools' }, btn('standorte.json herunterladen', () => download('standorte.json', JSON.stringify(publicData())), 'pri'), h('small', {}, dienste(S.locs.filter(l => l._p).length) + ', nichts Ausgeblendetes')),
    h('p', { class: 'hint' }, 'Als Teil der Seite:'), code('<div data-bistumsexplorer data-base="https://IHRE-WEBSITE/bistumsexplorer/"\n  data-daten="https://IHRE-WEBSITE/bistumsexplorer/standorte.json" data-height="720px"></div>\n<script src="https://IHRE-WEBSITE/bistumsexplorer/bistumsexplorer.js"></script>'),
    h('p', { class: 'hint' }, 'Oder als iFrame, wenn die Website keine Skripte zulässt:'), code('<iframe src="https://IHRE-WEBSITE/bistumsexplorer/website.html" title="Caritas im Erzbistum Berlin"\n  style="width:100%;height:720px;border:0" loading="lazy" allow="fullscreen"></iframe>'));
}
