# Audit 2: information architecture and task flows (draft `ist`)

Driven with real clicks, taps, typing, wheel and pinch in Playwright, 1440×900 and 390×844. Sample data.

| Person | Actions | Dead ends | Outcome |
|---|---|---|---|
| 1 Counsellor, Schulden near Eberswalde | 11 | 2 | Found only by guessing "Lichtenberg" (nearest, about 35 km) |
| 2 Newcomer | 0–1 | 0 | Sees the totals, never reads "Caritas" |
| 3 Parish secretary, St. Otto | 4 | 0 | Works; toggling the view loses the parish |
| 4 "Kita Neukölln", phone | 2 | 0 visible | **Wrong answer: 1 of 4 Kitas.** Correct route: 6 actions |

## 1. What works, keep it
- Erzbistum → Region → Bezirk is easy to grasp by clicking.
- Suggestions grouped as Angebote / Standorte / Orte. "Usedom" finds the parish and switches the view by itself.
- Filtering changes dots and region numbers on the start map at once.
- The card is complete: address, hours, phone, e-mail, web, route.
- Escape steps back cleanly through every stage.

## 2. Findings

**P1-1 · Search fails on ordinary questions.** "Schulden Eberswalde", "Schuldnerberatung", "12043", "Neuköln", "Kita Neukoelln", "Kindergarten", "Pflegeheim", "Obdachlos", "Asyl", "Pfarrei St. Otto" → `Nichts gefunden`, with no way on. "Kita Neukölln" returns 1 of 4: the other three carry "Britz" and the Bezirk is not indexed (`app.js:153`). People conclude the service doesn't exist. *Fix:* index Bezirk, Pfarrei and synonyms; read a query as service + place; tolerate typos and ae/oe; resolve any postcode.

**P1-2 · Results never appear as a list until a Bezirk is open.** Filter "Adoption" (2 results): the tab `Gebiete und Standorte` shows Berlin 2, Brandenburg 0, Vorpommern 0 (`app.js:966`). An Angebot picked in search leads back to the category list (`:1036`). *Fix:* once a filter or search is active, show the matching locations at every stage.

**P1-3 · The filter ignores where you are.** In Spandau the list offers `CARIsatt-Laden 5`. Click it: the map empties, the panel says `5 Standorte in 1 Angebot`, no message. Counts are always diocese-wide (`:927`). *Fix:* count within the current area, grey out zeros, and state the result in place: "0 in Spandau, 5 im Erzbistum".

**P1-4 · On desktop you lose your place.** Title, count, breadcrumb and back button live only in the second tab (`app.css:47`). Click Berlin, then Mitte with the default tab open: the panel still reads `Alle 286 Standorte`, with no area name and no back. The phone bar shows both. *Fix:* a permanent header above the tabs: ‹ back, area, count.

**P1-5 · Zooming picks the wrong area.** Wheel over Berlin to z 11.2: the app thinks "Brandenburg"; Berlin's dots turn pale, without labels or counts. `+` five times from the start: an almost blank map. Pinching into Berlin passes Brandenburg → Oberhavel → Pankow → Mitte. Causes: the stage follows the map centre, not the pointer or visible area (`:627`), and some wheel moves carry no `originalEvent`, so no check runs (`:1480`). (Headless test; real wheels may differ.) *Fix:* choose the area under the pointer or filling most of the free map, check after every user zoom, and never fade what is in view.

**P2-6 · No "nearby".** Barnim + Schulden gives `Für diese Auswahl gibt es hier keine Standorte` and only `Filter zurücksetzen`, which drops the need, not the place. *Fix:* "Nächste Standorte" with distance.

**P2-7 · Search and filter contradict each other.** With Schulden active, "Eberswalde" suggests four places that don't offer it; picking a non-matching place silently clears the filter (`:899`). *Fix:* matches first, others marked; say when the filter was removed.

**P2-8 · No URL, no browser back.** The address never changes and Back leaves the page from any stage. Reload loses the area but keeps the filter (`:941`). *Fix:* keep view, area, filter and location in the URL.

**P2-9 · `Politisch | Pfarreien` is unclear and too prominent.** At the start only faint lines and two totals change, unexplained: Berlin 214→192, Brandenburg 46→68. St. Otto → Politisch → Pfarreien ends in St. Bernhard on desktop, and the open card closes. *Fix:* "Gebiete: Bezirke und Kreise | Pfarreien", next to the area list; remember the last parish; explain the totals.

**P2-10 · 18 equal categories, A–Z.** Adoption (2) comes first, Wohnungsnot (17) is below the fold. Multi-select isn't signalled; clicking adds, search replaces. *Fix (opinion):* 5–6 groups by life situation, checkmarks, one rule.

**P2-11 · The first view doesn't introduce itself.** "Caritas" is nowhere in the start interface except `CARIsatt-Laden`; on the phone there is no title at all. The total is 12 px grey. *Fix:* one sentence: "286 Caritas-Standorte im Erzbistum Berlin".

**P2-12 · Phone: the result is hidden.** After choosing a filter the sheet stays open over 66 % of the screen without a "19 Standorte zeigen" button. Closing a card returns to the map, not the list. For "Neukölln", the Bezirk sits below six locations, outside the visible dropdown. *Fix:* result button, return to the list, exact area names first.

**P2-13 · Dots promise one thing and do another.** At the start, hovering a dot opens its card; clicking closes it and flies to the region (`:804`). *Fix:* click opens what hover showed.

**P3-14 · The card favours the route over the call.** `Route planen` is the only button; the phone link is 85×17 px. No copy or share. Filtered by Schulden, pins still show their first category's icon (`:662`). *Fix:* "Anrufen" beside "Route", copy on desktop, icon of the active filter.

## 3. The three changes that would do most
1. **One search that answers with a list**: service + place + everyday words, results at every stage, nearest ones when there are none.
2. **A permanent "where am I, how many" header** on every device: back button, true counts, one clear opening sentence.
3. **A map that stays with the person**: the right area when zooming, no faded or empty states, dots that open, working browser back.
