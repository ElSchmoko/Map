# Audit 1: first impression and visual quality (`ist`)

Basis: baseline shots of all states in the task, extra 2× shots, region/district on `land`, `tab`, `embed`, measurements and click tests in the running app.

## 1. What works, keep it
- **The silhouette.** The C-shaped diocese, cut out of a quiet coast, is the one image nobody else has.
- **One accent colour.** Red means "Caritas location". The rest is grey, so red carries meaning.
- **The three-step journey** region → district → pin, with the district lit and its surroundings dimmed.
- **Category icons shared** by list, pin and card. In the filter state (`desk-filter`) the red tiles and the 36 remaining locations explain each other at once.
- **The location card**: clear order, one red button.

## 2. Findings

**P1 · The label "BERLIN 214 STANDORTE" stands in Brandenburg and opens Brandenburg.** It is anchored above Berlin's north edge (`lbFC()`, `b[3] + 0.04`). Click tests on name and count line, desk and mob: 4 of 4 opened `brandenburg`. → Move the label out with a leader line, or put a badge on Berlin. Make region labels clickable themselves.

**P1 · 214 of 286 locations are a red clot.** Berlin's dots cover 70×55 px on desk, 45×36 px on mob. 213 of 214 (desk) touch another dot. The eye lands there first and learns neither the number nor that it opens. → At start show Berlin as one designed object (large soft count badge or inset), single dots only outside. Keep dots for filtered results.

**P1 · Phone landscape cuts the map.** `land-start`: the diocese runs from y −7 to 411 in a 390 px viewport. Rügen lies under the search bar, Berlin's dots under the attribution, the south under the bottom bar. Cause: `setMaxBounds` in `refit()` holds the zoom at 5.96; the fit wants 5.17. Tested: without the bounds it fits (y 78 to 320). → Widen the bounds by aspect ratio.

**P1 · Labels collide and clip on phones and tablet.** `mob-start`: "ttenberge", "Schwe", "Fr" are cut at the edge; "BRANDENBURG" runs into "214 STANDORTE"; "26 STANDORTE" sits on a border. `tab`: "Schwedt/", "Fran" cut. Region labels use `text-allow-overlap`, side padding is 14 px. → Compact: no town names at stage 1, region names in 11–12 px sentence case, own anchors per width.

**P1 · "Potsdam" is attached to the wrong dot.** On mob, small, col, embed the label sits right of the dot of Brandenburg an der Havel, which covers the P ("Fotsdam"). → Bind town label and dot, or drop the label.

**P1 · Berlin by district or parish is unreadable on a phone.** `mob-region`: 9 of 12 district names shown, dots run through them. Parish view: 6 of 19 names, some printed over other badges' numbers (13, 9 and 12 hidden). → Compact: badges only, the name on tap or in the sheet; zoom Berlin to full width.

**P2 · On desktop nothing says where you are.** In `desk-region` and `desk-bezirk` the panel still reads "Alle 286 Standorte" with diocese-wide counts; the word "Mitte" does not occur in the panel. Phones do show "Mitte 30". → Place title as the strongest type in the panel, counts for that place.

**P2 · The hero has no body.** Diocese #ffffff on #fafafb is 1.04:1. Only a jagged 1.1 px line in #6a6d73 (5.2:1) and a grey glow hold the shape. The line follows every inlet, so Rügen looks scratched. The inner region line (1 px #7f8288) is nearly as strong as the outer edge. → Give the shape a soft tint and a white or tinted edge; simplify the overview outline; three clearly different line levels.

**P2 · Motorways beat district borders.** Region view: motorways #8b8f96 at about 2 px, district lines #a6a9af at 0.9 px. Dots at 22 % opacity are not clickable here and read as pink dirt. → Roads far lighter, district areas as soft fills, remove the dots.

**P2 · The district view shouts.** 30 equal red pins plus a 1.8 px angular red outline, red dots outside too. Labels cross the line ("Kita St. Konrad", "Stromspar-Check Pankow"). Mob: 15 of 30 pins overlap, 10 have a name; desk 23 of 30. → Neutral or pale outline, red for pins only, no dots outside, smaller pins on compact, names on selection.

**P2 · The panel looks like a settings list.** 18 equal rows, grey tiles, 13.5 px. On `tab` it takes 344 of 820 px and squeezes the map right. At start its largest text is the 15 px brand: no headline, no number. "Politisch/Pfarreien" sits above the actual content, yet changes only 0.7 % of map pixels at start (mob 1.6 %). → Title and count first, categories as softer tiles or chips, view switch secondary; tablet portrait gets the sheet.

**P3 · Too many near-equal values.** `app.css` without admin: 11 font sizes between 10.5 and 17 px (12/12.5/13/13.5/14 side by side), radii 6/7/8/9/10/12/14/16, 19 hex colours. → 5 sizes (12/14/16/20/28), 3 radii (8/14/22), 2 shadows.

**P3 · Faint small type.** Placeholder #8d9096 3.2:1, attribution 3.3:1, "Beispieldaten – kein echter Standort" #9a9da3 at 11 px 2.7:1. → At least 4.5:1.

**P3 · Generic parts (opinion).** Segmented control, grey icon tiles, teardrop pins and floating white cards could belong to any map template. Only silhouette and icons are distinctive. → Spend character there.

## 3. The three changes that would do most
1. **Make the silhouette the hero.** Soft tinted body, calm simplified edge, clean sea, no roads at start, three large region names with counts that open the right region.
2. **Turn Berlin into a designed object.** One count badge or inset instead of 214 dots; in the region view soft district areas with numbers; in the district view one red element: the pin.
3. **Let the panel speak.** Place name and number large, categories softer, one small scale for type and radius. Compact layouts get their own label set and correct framing in portrait, landscape and tablet.
