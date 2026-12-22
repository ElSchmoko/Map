# Critic 1: visual side (round 1)
Coordinates: CSS px at 1440×900 / 390×844.

## A · Klar
**First second:** black title, then 214, then a red patch. The map comes fourth.
**Verdict:** best typography, and the one idea that holds from start to card; but hard, not soft, and its drawing is the weakest thing on the page.
First second 7 · clarity 7 · softness/modernity 5 · consistency 9 · mobile 7

**Must fix**
1. **The coast is a scribble** (desk start 1010–1300 × 80–320): a loose line end at 1113,131, ink blobs at 1053,154 and 1102,147, Rügen and Usedom like pretzels. Region Vorpommern repeats it. → Redraw as few closed shapes; fill every bay narrower than 8 px; no open ends.
2. **The shape has no body.** → Fill ~#f5f3f1, line 1.5 px #3a3a3a, titles weight 600.
3. **Wrong headline, small map.** "Bistumsexplorer." at 96 px outranks "Caritas" at 12 px caps; the map gets the right 38 % of the page. On the phone the "p" stabs Rügen (235,92). → Title "Caritas im Erzbistum Berlin." at about 60 px in two lines; shape grows left to x≈700.
4. **Berlin is cut with different scissors:** straight facets (1180–1208 × 640–675) beside a rounded outline. → Same smoothing.
5. **Bars that mean nothing stable:** 214 → 287 px, 24 → 256 px, 192 → a bar shorter than its own numeral. The red tab stub (48–135, y 358) looks like one more bar. → One scale: share of the total.
6. **Services are a book index:** 18 names, alphabetical, no icons, "Adoption 2" first. → Shared icons, sorted by count or grouped.

**Should fix**
- Card leader line runs straight through two pins (1037,409 and 1037,505). Pick an elbow without hits.
- Berlin region: "22" has no name; "Lichtenberg" and "Schöneberg" sit on borders.
- Brandenburg: "5" collides with its own pins.
- District bars zigzag: sort by count.

**Keep:** place name as page title · card as an article in the column · numbers sized by quantity.

## B · Porzellan
**First second:** a white object with a red heart.
**Verdict:** the only one that impresses before you read a word; it loses its material in the district, exactly where people work.
First second 9 · clarity 7 · softness/modernity 8 · consistency 6 · mobile 8

**Must fix**
1. **District breaks the spell.** Porcelain turns into a grey street plate with white holes; 27 near-white buttons on near-white. A location is a red pearl at start, a white pebble here, red again when selected. → Tile stays white, streets one pale tone, no holes; locations stay red (28 px, white icon), selected 40 px with a ring.
2. **Coast melted beyond recognition.** Rügen is an amoeba, Usedom two crumbs; pearls hang over the edge or in the sea (1039,97 · 1082,224 · 1123,260). → Halve the rounding north of Stralsund, minimum island width 10 px, pearls never closer than 6 px to an edge.
3. **Light eats the outline.** In Berlin and Mitte the north-west edge is #f8f7f7 on white, gone; the inner grooves (#b8b2b0, about 8 px) are the darkest lines on the page. Hierarchy upside down. → Constant 1 px contour #d5cfcb all round; grooves 4 px at half strength.
4. **Font bug.** Map names and numbers don't use Figtree: `.lb` inherits "Helvetica Neue", Arial from `.maplibregl-map`. → `.bx .lb{font-family:var(--f)}`.
5. **Desktop card covers a third of Mitte** (958–1318 × 428–860); a pin is half buried under the panel (438,236). → Card replaces the list in the left column, as in A.
6. **The start hides the content.** Services sit behind a small grey "Angebote ⌄" while the column is empty from y 530 down. → Put six service groups there, white, with line icons.

**Should fix**
- The blue haze reads as a spill with a fuzzy end at 1180,330. Even rim along the coast, or none.
- Pfarreien: seven pearls crowd Berlin's top edge (936–1002 × 614–643). Hide or merge pearls within 20 px of the tile.
- Phone region: place name only at the bottom, 180 px of dead air on top. Name up there at 26 px.
- Raised circles behind every list icon: close to 2020 neumorphism. Shadow only on things that lift.
- Neighbour borders hang from Mitte like loose strings. Remove.

**Keep:** relief with red Berlin · region tiles as list icons · tiles with number and name.

## C · Punktraster
**First second:** 286. Then a magnifying glass. The country is wallpaper.
**Verdict:** a striking poster on desktop, and the draft that falls apart hardest after it.
First second 8 · clarity 5 · softness/modernity 6 · consistency 4 · mobile 4

**Must fix**
1. **Phone region is false and ugly.** Red dots are pushed aside by the labels and pile up in rings around them (Berlin; worse in Pfarreien, where "7 10" reads as one number). → No single red dots in regions on compact: number plus grid, or tint each area by count.
2. **You can't see which dot belongs to which district.** Three near-equal greys, no seam. → One empty row of cells between areas, one grey.
3. **The silhouette is too weak to be the hero:** #c8cdd3 dots on white, a frayed coast. → One darker grey (~#a4abb4), larger dots, coast dots on the real edge.
4. **Magnifier as school-book diagram.** Berlin appears twice, the hairline crosses the country and a red dot (858,568), the lower third of the circle is empty. → Crop the circle to Berlin, short leader, small Berlin hollow.
5. **District drops the idea:** ordinary street map, angular grey outline, halftone fog with an octagonal end; on the phone 30 red badges hide the district. → No fog, softened outline, 12 px red dots on compact, icon only when selected or zoomed.
6. **Dotted bars read as spell-check underlines,** eighteen times. → Show the bar only for hover and selection.

**Should fix**
- "46 Brandenburg" stands 28 px from the list and reads as part of it.
- Phone, half sheet: "26 Vorpommern" vanishes.
- "● Angebote ● Gebiete" looks like a legend, not tabs.
- Service counts in Berlin unsorted: 24, 26, 28, 25, 27.
- Selected pin is black while red means Caritas everywhere else.

**Keep:** big number with one sentence that answers the filter ("36 Schulden und Sucht") · filter recolours, map stays still · no boxes.

## D · Wegweiser
**First second:** six pastel tiles. A beige something on the right.
**Verdict:** clear and even through all states, but it could belong to any health insurer.
First second 6 · clarity 8 · softness/modernity 7 · consistency 8 · mobile 8

**Must fix**
1. **Torn-paper edge.** Unsoftened borders plus an offset white slab leave ragged slivers along every south edge (1060–1200 × 740–765 and all of Rügen). → Softened outline, even 2 px white rim, one soft shadow.
2. **The map loses to the tiles:** #f0ede9 against six saturated areas. → White tiles with coloured icons; land one step darker (~#e6e1da).
3. **Berlin is an anonymous white bubble** hiding its own shape, with border stubs sticking out on its right (1060,700). → Berlin's real shape in Caritas red with "214" inside.
4. **Caritas has disappeared:** red is a 14 px dot, and the start shows six unexplained dot colours, some stacked (1009,156 · 954,190). → All dots red at start; group colour appears only once a group is chosen.
5. **Two icon families for one thing:** lifebuoy tile vs. chain-link pin, heart in a bowl vs. house with plus. This is what smells of template. → Shared line icons everywhere.
6. **Labels off their ground:** phone Berlin, "12 Marzahn-Hellersdorf" hangs outside its district and "20 Charlottenburg-Wilmersdorf" lies over Spandau; tablet card, street names float on white outside Mitte. → Number only when the name doesn't fit; clip streets to the district.

**Should fix**
- Search field outlined at start, borderless with shadow afterwards (phone). One style.
- Chosen "Schulden" appears in two blues (chip, circle). One.
- Phone district: badges overlap, some fully hidden. 18 px dots, icon for the selected one.
- Desktop list chopped mid-line at y 860. Fade it.
- Phone card: 78 px of "Übersicht" before the name. Use an ×.

**Keep:** six groups for 18 services · the same column header in every state · names beside pins on desktop.

## Borrow, without losing the idea
- B takes D's six groups (white), A's card column, C's answering sentence.
- D takes B's Berlin.
- C takes B's seams for its regions.

## Ranking
1. **B**: the strongest first glance, already soft and modern. Its faults are repairs, not concept.
2. **A**: strongest discipline through every state; needs body, a new coast, less shouting.
3. **D**: clearest path, least character; structure better than look.
4. **C**: great desktop poster, broken on the phone.
5. Build B with D's service order and A's typographic rigour; second direction: A.
