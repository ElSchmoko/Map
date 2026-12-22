# Critique 2: how it works (round 1)

Playwright, real input, normal motion, 1440×900 and 390×844. Seconds include 0.8 s wait per step.

## Task results: steps / seconds
| Task | View | A Klar | B Porzellan | C Punktraster | D Wegweiser |
|---|---|---|---|---|---|
| 1 Schulden, Eberswalde, phone number | desk | 3 / 5.1 | 3 / 6.7 | 3 / 4.3 | 3 / 6.3 |
| | phone | 3 / 4.9 | 3 / 5.2 | 3 / 4.5 | 3 / 5.0 |
| 2 Total, spread, one region | desk | 2 / 3.5 | 2 / 4.0 | **1 / 1.5** | 1 / 2.7 ¹ |
| | phone | 2 / 2.4 | 2 / 2.4 | 2 / 2.4 | 1 / 1.7 ¹ |
| 3 Kita Neukölln, by search | phone | 3 / 4.8 | 3 / 5.0, 3 of 4 pins | **3 / 3.9, 0 of 4 pins** | 3 / 4.6 |
| 4 Parish in Vorpommern | desk | 3 / 7.5 | 3 / 9.5 | 4 / ≈10 | 3 / 8.7 |
| | phone | 4 / 6.1 | 5 / 7.5 | 3 / 4.7 | **3 / 5.9** |
| 5 Choose, change, remove | desk | 6 / 6.7 | 8 / 8.8 | 5 / 5.2 ² | 5 / ≈6 |
| | phone | 7 / 7.0, map hidden | 8 / 8.1 | 7 / 7.0 ² | **5 / ≈5.5** |
| 6 Berlin → location → start | desk | 6 / 10.5 | 6 / 15.0 | 6 / 11.9 | 6 / 15.2 |
| | phone | 6 / 9.5 | 6 / 11.0 | 7 / 10.5, 1 dead tap | 6 / 11.4 |

¹ Shows six groups without numbers, not the services. ² The second service is added; the first stays on.

| Check | A | B | C | D |
|---|---|---|---|---|
| 95 % of the final picture, desk / phone (`ist` 3.0 / 2.7 s) | 1.6 / 1.5 | 2.0 / 1.6 | **1.2 / 1.1** | 2.0 / 1.4 |
| axe, serious: start / location | 2 rules ³ / 0 | 0 / 0 | 2 rules ³ / 0 | 1 rule / 1 rule |
| Keys to a location, no search | 20 | **18** | 21 | 29 |
| Focus after opening Berlin on the map | lost | list only, kept | lost | lost |
| Wheel into Berlin and out | **stuck at z 8.4** | ok | ok | ok |
| Location open, 390×844 → 844×390 | **kept** | closed, wrong district | closed | kept, wrong district set |
| Filter + empty area | zeros only | nearest | nearest | nearest |

³ Label mismatch, plus the 20–22 px grab handle on phones. All drafts: no page errors, every sheet snap reached, text ≥ 12 px, no axe contrast error (map text not covered), 844×390 and 380×720 usable.

## A Klar
**Verdict:** clearest structure, but the map goes dead under its own labels.
First second 8 · clarity 9 · softness/modernity 5 · consistency 9 · mobile 6 · task success 7

**Must fix**
1. Labels swallow the wheel and finger drags. Wheeling into Berlin stops at z 8.41, city about 320 px wide, and wheeling out fails too. On the phone a drag starting on "30 Mitte" moves nothing. Fix: forward wheel and touch to the canvas.
2. Phone filter is blind: reaching "Sucht" lifts the sheet to 804 of 844 px, and "18 Standorte anzeigen" leaves it there. Fix: that button snaps to 422 px and refits the map.
3. Vorpommern + Adoption shows three zeros; the way out hides behind the tab "Standorte 0". Fix: open that tab at 0 results.
4. Phone: "Pfarreien" appears only after pulling the sheet up, below the list. Fix: put it beside "Kreise".
5. Narrowing 1440 → 390 with a location open leaves no sheet at all. Fix: snap to index 1 when the layout changes.

**Should fix**
- Low snap with filter: only 40 px of list remain. Hide it there.
- Focus drops to `body` after opening an area on the map (also C, D). Move it to the title.

**Keep:** three tabs with counts (Bezirke 12, Angebote 18, Standorte 214); rotation keeps the location.

## B Porzellan
**Verdict:** dependable everyday behaviour, but too much sits one layer down.
First second 8 · clarity 7 · softness/modernity 9 · consistency 8 · mobile 7 · task success 7

**Must fix**
1. Rotating or resizing closes the location and opens another district: Mitte became Friedrichshain-Kreuzberg at 844×390 and after 390 → 1440. Likely cause: `map.resize()` fires `moveend`, which runs `onUserMoveEnd`. Fix: set `nudge` around it, then reopen the location.
2. Phone: "Pfarreien" shows only at the third snap (722 px). Fix: put it under the sheet title.
3. After a phone search the map is fitted to the closed sheet; one of four Kitas lies under it (y 441, sheet top 422). Fix: refit in `onSnap`.
4. Changing a service covers the map (phone) or the list (desktop). Fix: tapping an unselected chip replaces; the full menu adds.

**Should fix**
- Swiping up from the chip row, a third of the closed sheet, does not lift it (also C).
- Phone contact links are 17 px high. Make rows 44 px.
- Sheet titles cut long parish names. Allow two lines.
- Panning the phone's Berlin view by about 130 × 160 px switches the title to Brandenburg (also D). Change region only after zooming.

**Keep:** on desktop the list stays beside the card; "Anrufen" comes first on the phone; closing returns to the same row.

## C Punktraster
**Verdict:** fastest and most direct, with two bugs in its main paths.
First second 9 · clarity 8 · softness/modernity 7 · consistency 8 · mobile 5 · task success 5 (about 8 once 1 and 2 are fixed)

**Must fix**
1. Service + place search shows an empty map. "Kita Neukölln" says 4, but pins are drawn up to 740 px away until you zoom, on both devices; same for "Sucht Mitte". Cause: `filterChanged()` spreads the pins at the pre-flight scale (`nowCam().s`). Fix: use `S.cam.s` while flying.
2. Phone: the first tap on a district only lowers the half-open sheet (`onMapClick`). Fix: open the tapped area; lower the sheet only on empty map.
3. Rotating closes the location. Fix: reopen it after the layout change.
4. No Pfarreien control on the start screen. Fix: show it in the tab row at all times.
5. A failed search says only "Nichts gefunden". Fix: borrow A's hint and link.

**Should fix**
- A second service adds to the first. Offer × per service.
- At half sheet the start map loses its "Vorpommern" label. Keep all three.
- Quarter names (#7b7f86) are 4:1 and street names (#8a8d93) 3.3:1 on the map. Darken to #6c7077.

**Keep:** the headline number always answers the current question; the button "4 Standorte".

## D Wegweiser
**Verdict:** leads from need to address and is best on the phone, but forgets what you chose.
First second 8 · clarity 8 · softness/modernity 8 · consistency 7 · mobile 9 · task success 8

**Must fix**
1. Choosing a place drops the service without a word. Schulden, then "Eberswalde", gives "Barnim, 4 Standorte", including a Kita. The others keep the filter and show the nearest counselling. Fix: `go()` keeps `S.cats` when a place is picked.
2. After 1440 → 390 → 1440 an open location says Mitte while the map shows Neukölln. Probably the same cause and fix as B1.
3. Phone: after choosing "Kitas" the chip row jumps back to "Alle, Adoption". Fix: scroll the selected chip into view.
4. In a region the six circles show no numbers, so its offer stays unclear. Fix: number under each label.

**Should fix**
- Phone: 16 of 22 pins in Pankow are under 24 px apart and overlap. Borrow C's spreading.
- 29 keys to a location. Add a skip link to the list.
- No visible way to remove a service except the back arrow. Add × to the active chip.
- Phone number below the fold (y 975). Print it on "Anrufen".

**Keep:** the question with six areas; filtered map and list visible together on the phone; Pfarreien switch in every region sheet.

## Ranking (as they stand today)
1. **D**: fewest steps, no failed task, best on the phone; the filter loss is a small fix.
2. **B**: search, wheel, focus and return all hold, but changing a service takes 8 steps.
3. **A**: best labelled structure, but the dead map gestures hit everyone; B's rotation bug hits few.
4. **C**: fastest, but fails task 3 on the map. With must-fixes 1 and 2 done it challenges D.
5. **Borrow:** D takes C's counts and pin spreading and A's rotation; C takes D's switch; A takes C's answer at 0 results; B takes D's one-tap service change.
