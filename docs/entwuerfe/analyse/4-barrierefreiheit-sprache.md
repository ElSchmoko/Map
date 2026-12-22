# 4 · Barrierefreiheit und Sprache (draft `ist`)

Method: axe-core 4.14 in 10 states (desk/mob), scripted keyboard walks, computed contrast, 200 % / 400 % zoom sizes, text-spacing override, forced colours, reduced motion. Chromium only; no real screen reader was used, so statements about speech come from the accessibility tree.

## What works, keep it
- Every location can be reached by keyboard through the list (region → district → location). The map is not the only way in.
- Buttons have a clear 2 px red focus ring (5.6:1 on white) and correct `aria-pressed`.
- A chosen category is shown by red fill, icon and bold type, not by colour alone.
- No sideways scrolling at 320 px. Enlarged text spacing breaks nothing in sheet or card.
- The tone is right: calm, no "du", card texts are short and concrete. `tel:` and `mailto:` links work.

## Findings

**P1 · Tab pushes the whole app off the screen when the sheet is closed.** The closed sheet stays focusable: 22 of 29 tab stops on `mob` sit inside it. On the first one the browser scrolls `.bx` (`overflow:hidden`) and search, map and bar slide away; `scrollTop` 460–585 on mob, 403 embed (700 px), 394 col (380 px), 255 at 200 % zoom on a 1440 laptop. A tap does not bring it back, only focusing the search field does. This hits keyboard users in every narrow SharePoint column. *Fix:* `inert` plus `visibility:hidden` on the panel while closed, `.bx{overflow:clip}`. (WCAG 2.4.3, 2.4.11)

**P1 · After every action the focus is gone and nothing is announced.** Toggling a category, opening a region or district, choosing a location or search result: focus drops to `<body>` each time, because `renderCats()`/`renderList()` rebuild the DOM. There are 0 live regions, so "36 Standorte …" or "Nichts gefunden" is silent. After choosing the first location in Charlottenburg-Wilmersdorf, the card is 25 Tabs away; its dialog is always called "Standort". *Fix:* update rows in place or restore focus by key; one `role="status"` line for counts and scope; on explicit opening move focus to the card heading, name the dialog with `aria-labelledby`, return focus to the row on close. (2.4.3, 4.1.3)

**P1 · The search suggestions are silent.** `role="combobox"` without `aria-activedescendant`, `aria-autocomplete`, option ids or `aria-selected`: arrow keys only move a grey background. `<h6>` inside the listbox (axe: critical). `aria-expanded` stays `true` after closing. Escape deletes the text and drops focus. *Fix:* full combobox pattern, `role="group"` with labels, first Escape closes the list, second clears. (1.3.1, 4.1.2)

**P1 · The mobile sheet opens behind the focus, and its handle is dead.** After opening, focus stays on the button under the scrim; Tab goes to "Ganzes Erzbistum anzeigen" (also covered), then out of the page. "Liste schließen" ignores Enter and any `click`; between 600 and 759 px width it ignores the mouse too (`app.js:1518`). *Fix:* real click handler and a visible ×; move focus into the sheet, make the rest `inert`, return focus on close. (2.1.1, 2.4.3)

**P1 · Seven kinds of text are below 4.5:1.** See the contrast table. The simplest route to "clearer". *Fix:* one text grey, one line grey. (1.4.3)

**P2 · Search field and map show almost no focus.** Search: border goes from 1.27:1 to 1.92:1, `outline:none`. Map: no indicator at all, and its name is the English "Map". It is the first tab stop. *Fix:* same ring as the buttons, `locale: {'Map.Title': …}`. (2.4.7, 1.4.11, 3.1.2)

**P2 · Filter results cannot be read as a list.** "Schulden" + "Sucht" gives 36 locations in 20 areas; reading them all means opening 20 areas one by one. *Fix:* with an active filter, list the locations directly, grouped by area.

**P2 · The category tab ignores the open area.** With Vorpommern open (26 locations) it still says "Alle 286 Standorte" and "Sucht 18". *Fix:* count within the open area and say so.

**P2 · Selected states are faint.** Active half of "Politisch/Pfarreien": 1.11:1 against its track. Active pin versus others: 1.34:1 plus 14 % size. In (emulated) Windows high contrast the switch shows no selection and both tabs look underlined. *Fix:* darker text plus a real border or fill; active pin with ring or label; `forced-colors` rules.

**P2 · Nothing on the start screen says "Caritas".** Only "Bistumsexplorer · Erzbistum Berlin", so a first-time visitor cannot tell what the 286 dots are. (Copy judgement.)

**P2 · Small type and targets on phones.** Card label 10.5 px, notice 11 px, contact text 13 px; phone link 17 px high, × 30×30, "Zurücksetzen" 17 px high. Passes 2.5.8 through spacing, but is hard for shaky hands. +/− disappear below 760 px width, so also at 200 % zoom on a 1440 laptop. *Fix:* 15–16 px body, 44 px rows, keep zoom buttons on non-touch devices.

**P3 · Reduced motion is ignored once.** Opening a location flies for 1.1 s (`app.js:917`, `essential:true`); areas jump correctly. Without that setting, pin ripples repeat every 4.6 s and cannot be stopped (from the code). (2.2.2)

**P3 · Escape does too much.** On a hover card it closes the card *and* leaves the district; the listener is on `document`, so by the code it also reacts to Escape elsewhere on a SharePoint page. *Fix:* one step per press, only with focus inside the app.

**P3 · Leftovers.** "Karte wird geladen …" stays readable for screen readers after loading. Tabs lack arrow keys and `tabpanel`. A sticky bar can fully cover the focused category when tabbing backwards (1180×720). Verwaltung: table rows take focus but ignore Enter, the modal does not take or hold focus, and a hint mentions the "Claude-Vorschau" (`app.js:1361`).

## Contrast

| Where | Now | Ratio | Proposal |
|---|---|---|---|
| Placeholder | `#8d9096` | 3.20 | `#5f636a` = 6.04 |
| Areas with 0 locations (name) | `#a3a6ab` | 2.44 | `#5f636a`, regular weight |
| "Beispieldaten – kein echter Standort", 11 px | `#9a9da3` | 2.72 | `#5f636a`, 13 px |
| Map credits, 10 px | `#8a8d93` | 2.77–3.33 | `#5f636a` |
| Street names | `#8a8d93` | 3.33 | `#6a6e75` = 5.12 |
| Quarter names, 10 px capitals | `#9a9da3` | 2.72 | `#6a6e75`, 11 px |
| Secondary text on grey (hover, search hit) | `#6c7077` on `#f3f3f5` | 4.49 | `#5f636a` = 5.45 |
| Field border | `#e3e4e7` | 1.27 | `#7b7f86` = 4.02 |
| Focused field border | `#b9bbc0` | 1.92 | 2 px red ring |
| Area borders on the map | `#c8cace` / `#a6a9af` | 1.44 / 2.36 | `#8a8d94` = 3.32 from stage 2 |
| Dots under the counts, stage 2 | red at 22 % | 1.45 | leave out, the number says it |

Fine as they are: red on white and white on red 5.57; red dot on white 5.57, on water 4.33; region, town, district and pin names 7.1–16.9. Region counts and village names pass on their white halo (4.97 / 4.75), just miss on built-up grey (4.45 / 4.25).

## Wording

**Main problem:** "Angebot" means the category (tab, filter) *and* the single service ("3 Angebote an dieser Adresse"). "Standort" means the single service, not the address: with live data (one pin per address) "214 Standorte" would not match the pins. Proposal, one word per thing: **Thema** = category, **Angebot** = one service, **Standort** = one address = one pin.

| Now | Problem | Better |
|---|---|---|
| (subtitle) Erzbistum Berlin | says nothing about the content | Caritas-Standorte im Erzbistum Berlin |
| Politisch | sounds like party politics | Bezirke und Kreise |
| Kartenansicht (group name) | unclear | Gebiete anzeigen nach |
| Angebote (tab, button) | double meaning | Themen |
| Gebiete und Standorte | long, abstract | Liste |
| Standort, Ort oder Angebot suchen | cut off at 320 px | Angebot oder Ort suchen |
| Suche (field name) | poorer than the placeholder | Angebot oder Ort suchen |
| Karte nach diesem Angebot filtern | technical | Thema · 18 Standorte |
| Alle 286 Standorte | wrong inside a region | Vorpommern: 26 Standorte |
| 36 Standorte in 2 Angeboten | illogical | 36 Standorte zu 2 Themen |
| Zurücksetzen / Filter zurücksetzen | technical, two versions | Alle Themen anzeigen |
| Für diese Auswahl gibt es hier keine Standorte. | no way forward | In Pankow gibt es keinen Standort zu „Adoption“. + buttons „Alle Themen anzeigen“, „Im ganzen Erzbistum zeigen“ |
| Hier sind noch keine Standorte eingetragen. | editor's view | In diesem Gebiet gibt es keinen Caritas-Standort. |
| Nichts gefunden für „xyz“. | dead end | Keine Treffer für „xyz“. Prüfen Sie die Schreibweise oder suchen Sie nach einem Ort. |
| 3 Landkreise und Städte (Vorpommern) | wrong: 3 districts, 0 cities | 3 Landkreise; Brandenburg: 12 Landkreise, 3 Städte |
| Zurück | where to? | Zurück zu Berlin |
| Schließen / Liste öffnen (names) | "Liste öffnen" hides the visible text (axe 2.5.3) | Standort schließen / Erzbistum Berlin, 286 Standorte, Liste öffnen |
| Map | English | Karte. Alle Standorte stehen auch in der Liste. |
| Route planen | goes to Google unannounced | Route planen, small print „öffnet Google Maps“ |
| Beispieldaten | cryptic in the footer | Beispieldaten, keine echten Standorte |
| Datenexplorer (Entwurf) | internal | hide from visitors |
| Die Karte konnte nicht geladen werden. | no way forward | … Bitte laden Sie die Seite neu. |
| Tippen Sie auf die Karte, um die Position zu setzen. | wrong with a mouse | Wählen Sie die Position auf der Karte. |
| Lokaler Testmodus | unclear effect | Testmodus: Änderungen bleiben in diesem Browser |
| Angedeutet / Freigestellt | print jargon | Schwach sichtbar / Ausgeblendet |

**Category names** are editorial data; agree them with the owner and the names on caritas-berlin.de first.

| Now | Problem | Better |
|---|---|---|
| Alter, Krankheit, Pflege und Wohnen | four topics; "Wohnen" collides with "Wohnungsnot" | Alter und Pflege |
| Betreuungen | reads like childcare | Rechtliche Betreuung |
| Krisen | which kind? | Seelische Krisen |
| Kinder, Jugendliche, Familien, Paare | a list, not a name | Familie, Kinder, Jugend |
| Behinderungen | names the deficit | Leben mit Behinderung |
| Frauen | a group, not help | Hilfe für Frauen |
| CARIsatt-Laden | brand unknown to newcomers | Günstig einkaufen (CARIsatt) |

Keep: Sucht, Schulden, Wohnungsnot, Kitas, Kinderschutz, Hospizdienste, Adoption, Vormundschaft, Flucht und Migration, Stromspar-Check, Allgemeine Soziale Beratung.

## The three changes that would do most
1. **Two greys instead of a dozen:** `#5f636a` for all secondary text, `#7b7f86` for field borders and icons, 13 px minimum. Looks calmer *and* clearer.
2. **Three words with one meaning each** (Thema, Angebot, Standort), "Bezirke und Kreise" instead of "Politisch", "Caritas" in the header, counts that match the open area.
3. **Clean open and close:** sheet, card and suggestions take and return focus, closed parts are `inert`, one status line announces results. This removes four of the five P1s.
