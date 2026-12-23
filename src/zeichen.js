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
Object.assign(CAT_ICON, {                  // more to choose from in Verwaltung
  hand: 'M3 13h3l3.5-1.5c1.500-.6 3 .2 3 1.500 0 .9-.7 1.500-1.500 1.500H9M12 14.500l5.500-3c1.500-.8 3 1 1.800 2.300L14 19H6.500L3 18M15 8.500s-3-1.800-3-3.800A1.700 1.700 0 0 1 15 3.800a1.700 1.700 0 0 1 3 .9c0 2-3 3.800-3 3.800Z',
  gruppe: circ(9, 8, 3) + 'M3 19.500c.5-3.500 2.800-5.500 6-5.500s5.500 2 6 5.500M15.500 5.300a3 3 0 0 1 0 5.400M17.500 14.300c2 .7 3.200 2.600 3.500 5.200',
  baby: circ(12, 11, 7) + 'M9.500 10.500v.5M14.500 10.500v.5M9.500 13.800c1.300 1.200 3.700 1.200 5 0M12 4c-.8 1.500.500 2.500 1.500 1.800',
  schule: 'M2.500 9.500 12 5l9.500 4.500L12 14 2.500 9.500ZM6.500 11.500V16c1.500 1.500 3.500 2 5.500 2s4-.5 5.500-2v-4.500M21.500 9.500V15',
  buch: 'M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500ZM12 6.500V20',
  arbeit: 'M4 8h16v11H4ZM9 8V5h6v3M4 13h16M12 12v2',
  essen: 'M7 3.500v17M4.500 3.500V8A2.500 2.500 0 0 0 7 10.500 2.500 2.500 0 0 0 9.500 8V3.500M17 20.500v-6M17 14.500h-2.500V8c0-2.500 1-4 2.500-4.500Z',
  kleidung: 'M8.500 4 3.500 7l2 4.500L7.500 10.500V20h9v-9.500l2 1 2-4.500-5-3c-.5 1.500-1.800 2.500-3.500 2.500S9 5.500 8.500 4Z',
  bett: 'M3 19V6M3 16h18v3M21 16v-2.500a3 3 0 0 0-3-3h-7V16' + circ(7, 12, 1.800),
  schluessel: circ(8, 15.500, 4) + 'M11 12.500 19.500 4M16.500 7l2.500 2.500M14 9.500l2 2',
  gesundheit: 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500Z',
  puls: 'M3 12h4l2.500-6 4.500 12 2.500-6H21',
  rollstuhl: circ(11, 5, 1.700) + 'M11 8.500V14h5l2.500 5M11 10.500h4M8.300 11.500a5 5 0 1 0 6 6.500',
  sprache: 'M3.500 4.500h11V12H8l-3 2.500V12H3.500ZM17.500 9h3v7.500H19V19l-3-2.500h-5.500V14.500',
  telefon: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  dokument: 'M6 3.500h8l4 4v13H6ZM14 3.500v4h4M9 12h6M9 15.500h6',
  kalender: 'M4 6h16v14H4ZM4 10.500h16M8.500 3.500V8M15.500 3.500V8',
  gebaeude: 'M5 20.500V4h9v16.500M14 9.500h5v11M3 20.500h18M8 8h3M8 11.500h3M8 15h3',
  kirche: 'M12 2.500v5M10 4.500h4M12 7.500 7 11.500v9h10v-9L12 7.500ZM7 14l-3.500 2v4.500H7M17 14l3.500 2v4.500H17M10.500 20.500v-3a1.500 1.500 0 0 1 3 0v3',
  bus: 'M5 5h14v12H5ZM5 11.500h14M7.500 17v2.500M16.500 17v2.500M8 14.300h.5M15.500 14.300h.5',
  baum: 'M12 21v-6M12 15c-4 0-6.500-2-6.500-5S8 3 12 3s6.500 4 6.500 7-2.500 5-6.500 5ZM12 12l2.500-2.500M12 13.500 9.500 11',
  puzzle: 'M4.500 9H9c-1.300-2.800.3-4.500 2-4.500S14.300 6.200 13 9h4.500v4c2.800-1.300 4 .3 4 1.800s-1.200 3-4 1.700v4h-13V9Z',
  stern: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8L12 3.500Z',
  sonne: circ(12, 12, 4) + 'M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400',
  info: circ(12, 12, 9) + 'M12 11v5.500M12 7.500v.3',
});
for (const k in CAT_ICON) CAT_ICON[k] = CAT_ICON[k].replace(/(\.\d*?[1-9])0+\b/g, '$1').replace(/\.0+\b/g, '');
const ICON_NAME = { adoption: 'Herz', asb: 'Sprechblase', alter: 'Haus mit Kreuz', behinderungen: 'Barrierefrei', betreuungen: 'Waage', carisatt: 'Einkaufskorb', migration: 'Weltkugel', frauen: 'Frauen', hospiz: 'Kerze', familie: 'Familie', kinderschutz: 'Schild', kitas: 'Bauklötze', krisen: 'Rettungsring', schulden: 'Euro', stromspar: 'Glühlampe', sucht: 'Kette', vormundschaft: 'Regenschirm', wohnungsnot: 'Haus', bezirk: 'Person', schwanger: 'Kinderwagen',
  hand: 'Helfende Hand', gruppe: 'Gruppe', baby: 'Baby', schule: 'Schule', buch: 'Buch', arbeit: 'Arbeit', essen: 'Essen', kleidung: 'Kleidung', bett: 'Bett', schluessel: 'Schlüssel', gesundheit: 'Gesundheit', puls: 'Puls', rollstuhl: 'Rollstuhl', sprache: 'Gespräch', telefon: 'Telefon', dokument: 'Dokument', kalender: 'Kalender', gebaeude: 'Gebäude', kirche: 'Kirche', bus: 'Bus', baum: 'Baum', puzzle: 'Puzzle', stern: 'Stern', sonne: 'Sonne', info: 'Info' };
// icon for a category: by its key, otherwise by words in its name (categories from the list are free text)
const ICON_WORDS = [['bezirksbeauftrag', 'bezirk'], ['sucht', 'sucht'], ['mental', 'krisen'], ['suizid', 'krisen'], ['psych', 'krisen'], ['krise', 'krisen'], ['wohnungslos', 'wohnungsnot'], ['wohnungsnot', 'wohnungsnot'],
  ['existenz', 'carisatt'], ['carisatt', 'carisatt'], ['migration', 'migration'], ['flucht', 'migration'], ['schwanger', 'schwanger'], ['frauen', 'frauen'], ['kinderschutz', 'kinderschutz'],
  ['kinder', 'familie'], ['familie', 'familie'], ['jugend', 'familie'], ['schuld', 'schulden'], ['insolvenz', 'schulden'], ['hospiz', 'hospiz'], ['vormund', 'vormundschaft'], ['betreuung', 'betreuungen'],
  ['adoption', 'adoption'], ['kita', 'kitas'], ['pflege', 'alter'], ['alter', 'alter'], ['behinder', 'behinderungen'], ['stromspar', 'stromspar'], ['beratung', 'asb']];
function kindOf(k) {                        // which of the built-in services this is
  if (!k) return null; if (CAT_WORDS[k] || CAT_ICON[k]) return k;
  const c = S.categories.find(c => c.key === k), n = norm(c ? c.name : k), w = ICON_WORDS.find(([word]) => n.includes(word));
  return w ? w[1] : null;
}
/* an icon is a name from the library above or a drawing of one's own ("svg:…", made in Verwaltung, 24px grid) */
const drawIcon = ref => ref && ref.startsWith('svg:') ? ownIcon(ref) : `<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${CAT_ICON[ref] || circ(12, 12, 3)}"/></svg>`;
const iconRef = k => { const c = S.categories.find(c => c.key === k); return c && c.icon || kindOf(k); };
const catIcon = k => drawIcon(iconRef(k));
/* own drawings come from a list others can edit: only shapes and their measures pass, colours become the text colour */
const SVG_TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']), SVG_ATTR = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'transform', 'fill-rule', 'clip-rule', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'viewBox']), ownIcons = new Map();
function cleanSvg(text) {                   // → tidy SVG text, or null if there is nothing to draw
  const src = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement; if (!src || src.localName !== 'svg') return null;
  let n = 0;
  const copy = e => { if (!SVG_TAGS.has(e.localName) || /display:\s*none/.test(e.getAttribute('style') || '')) return ''; if (e.localName !== 'svg' && e.localName !== 'g') n++;
    const css = {}; (e.getAttribute('style') || '').split(';').forEach(d => { const [k, v] = d.split(':'); if (v) css[k.trim()] = v.trim(); });
    let a = ''; for (const k of SVG_ATTR) { const v = e.getAttribute(k) || (k.startsWith('stroke-') ? css[k] : null); if (v && /^[\w\s.,()+-]*$/.test(v)) a += ` ${k}="${v}"`; }
    for (const k of ['fill', 'stroke']) { const v = css[k] || e.getAttribute(k); if (v) a += ` ${k}="${v === 'none' ? 'none' : 'currentColor'}"`; }
    if (e.localName === 'svg') { a = a.replace(/ (width|height|x|y)="[^"]*"/g, ''); if (!e.getAttribute('viewBox')) a += ` viewBox="0 0 ${parseFloat(e.getAttribute('width')) || 24} ${parseFloat(e.getAttribute('height')) || 24}"`; if (!/ fill=/.test(a)) a += ' fill="currentColor"'; }
    return `<${e.localName}${a}>${[...e.children].map(copy).join('')}</${e.localName}>`; };
  const out = copy(src); return n ? out : null;
}
function ownIcon(ref) { if (!ownIcons.has(ref)) ownIcons.set(ref, (cleanSvg(ref.slice(4)) || drawIcon('')).replace('<svg', '<svg class="ci"')); return ownIcons.get(ref); }
