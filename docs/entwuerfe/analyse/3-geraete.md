# Audit 3: devices, touch, motion, load (draft `ist`)

Measured in Chromium with software rendering. Not testable here: real frame rates, iOS input zoom, the on-screen keyboard, real safe areas.

## 1. What works, keep it
- **Portrait phone, start:** the diocese fills 93 % of the width at 390 px and no control covers it.
- **Bottom bar** ("Erzbistum Berlin 286 · Angebote") sits in thumb reach and doubles as breadcrumb.
- **Location card on portrait phones:** the pin is always moved above the card, "Route planen" fully visible down to 320×568.
- **Rotating** keeps district and stage.
- **Reduced motion** is respected for flights, intro, pin drop and ripple.

## 2. Findings

**P1 · The diocese is cut off in wide, low containers.** Its height is 107 % of the viewport at 844×390, 124 % at 1200×480 and 132 % at 1920×720 (720 px is the default height). At `land`, 24 % of the shape is also under controls, including Berlin with 214 of 286 locations. Cause: `setMaxBounds` in `refit()` (`app.js:549`) forces a minimum zoom from the width (land 5.96 instead of 5.17). *Why:* the first glance is a broken shape. *Fix:* widen the bounds with the container's aspect ratio. Tested without bounds: the whole shape fits at 844×390 and 1920×720.

**P1 · An embedded map traps page scrolling.** Test page, 720 px map: 12 wheel ticks starting above the map moved the page 100 px, then it stopped. Wheel up zoomed 6.73 → 9.02 and changed the stage. On a phone, a 400 px swipe moved the page 0 px, and the map covers 85 % of the screen. *Why:* people get stuck mid-page. *Fix:* `cooperativeGestures` with German texts when embedded; full-page mode stays free.

**P1 · The filter sheet hides its own result.** It has one height, 66 %, plus a 25 % scrim. With it open, 11 of 286 locations are visible at `mob`. Dragging up does nothing, swiping up on the bar does not open it, and pulling down on the list does not close it. *Why:* you filter blind. *Fix:* three snap points (bar, about 45 %, about 92 %), no scrim at half height, camera padding equal to the sheet height, and a sticky button "19 Standorte anzeigen".

**P1 · Slow, empty start.** About 3.2 MB if the host compresses, 2.08 of it `low.bin`, which `boot()` loads completely before it creates the map. At 9 Mbit/s and 4× CPU slowdown (uncompressed script, as the test server sends it): blank until 3.0 s, "Karte wird geladen …" until 8.1 s. Unthrottled: 1.4 s. *Fix:* show outline (inline SVG), search and bar at once, start the map from the bundled borders, fade the tiles in later.

**P2 · Tap targets under 44 px, compact layouts.**

| Element | Size |
|---|---|
| Search field / "Route planen" | 42 / 40 high |
| "Politisch" / "Pfarreien" | 77 / 81×36 |
| "Angebote" button | 102×36 |
| Back, bar / sheet | 36×36 / 28×28 |
| Breadcrumb links / sheet tabs | 25 / 29 high |
| Sheet handle | 20 high |
| Category rows | 36 high |
| "Zurücksetzen" | 79×17 |
| Clear search / card close | 28×28 / 30×30 |
| Phone, e-mail, web, "Datenexplorer" | 17 high |

The tablet has 36 px rows and 38 px zoom buttons. *Fix:* 48 px rows, 44 px minimum elsewhere; phone and e-mail as full-width rows.

**P2 · Landscape card cuts off its main action.** 27 of 40 px of "Route planen" are visible (12 px at 667×375). *Fix:* sticky footer for the button, hide the bottom bar while the card is open.

**P2 · Region labels collide.** "BRANDENBURG" runs into "214 STANDORTE" at `mob`, `small`, `land`, `col`, `embed`; dots sit on the counts. City names are cut at the edge ("ttenberge", "Schwe", "Fr"). Cause: `text-allow-overlap` (`app.js:463`). *Fix:* on compact, one short label per region with its own anchor, and fewer cities.

**P2 · Names do not fit the bar.** Truncated at 390 px: 15 of 30 districts, 40 of 43 parishes. At 360 px even "Erzbistum B…". *Fix:* two lines (name, then count) and an icon-only filter button.

**P2 · Tablet portrait wastes space.** The panel takes 40 % of the width with 247 px empty below the list; the diocese covers 10 % of the screen. *Fix:* use the compact layout up to about 900 px in portrait.

**P2 · Small type.** Search input 14 px (iOS zooms the page below 16 px; not reproduced). Card text 13 px, category 10.5 px, attribution 10 px at 3.3:1, sample-data note 11 px at 2.7:1. *Fix:* 16 px input, 15 px body, 12 px minimum, 4.5:1.

**P2 · Berlin costs 11 MB more.** Region Berlin loads 3.8 MB, a card in Mitte another 7.2 MB, as Mitte touches four bundles. *Fix:* smaller bundles or range requests.

**P3 · Motion hides itself.** Flights take 1.5–1.7 s per stage; pins drop at 0.5–1.25 s, during the flight. From search, the card fades in only after 1.2–1.5 s. *Fix (opinion):* flights of 0.7–0.9 s, pins after landing, card slides up at once and can be swiped away (a swipe does nothing today).

**P3 · No safe areas.** No `env(safe-area-inset-*)` anywhere, though the draft page sets `viewport-fit=cover` (production does not). The bar ends 12 px above the edge, inside the iPhone's roughly 34 px home-indicator zone. *Fix:* insets on bar, sheet, card and search.

**P3 · Attribution.** Two lines on phones, 97 % covered by the open card. *Fix:* an ⓘ button that stays visible.

## 3. The three changes that would do most
1. **A real bottom sheet for bar, filter, list and card:** snap points, no scrim, map refits above it, 48 px rows, swipe to close.
2. **Always show the whole diocese, immediately:** fix the bounds, inline outline as first paint, tiles later, clean region labels.
3. **Behave as a guest in SharePoint:** cooperative gestures, layouts for low and wide containers, tablet portrait as compact.
