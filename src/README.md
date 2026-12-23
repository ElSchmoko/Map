# Bistumsexplorer: Quellen

Gestaltung „Klar“, seit Dezember 2026 die Fassung der Anwendung. Aus diesem Ordner entsteht `docs/bistumsexplorer.js`:

    python3 src/build.py

Danach `docs/` mit `python3 -m http.server` ansehen. Nie `docs/bistumsexplorer.js` von Hand ändern: Der nächste Bau überschreibt alles nach der Zeile `window.BX_GLYPHS`. Die Zeilen davor (Karten-Engine, Grenzen, Kartenschrift) übernimmt der Bau aus der vorhandenen Datei.

| Datei | Inhalt |
|---|---|
| `template.html`, `app.css`, `app.js` | Aufbau, Stil, Programm |
| `sheet.js` | das Blatt am unteren Rand (Telefon, schmale Spalten) |
| `maplibre.css`, `inter.woff2` | Stil der Karten-Engine, Schrift (beide werden eingebettet) |
| `grenzen.py` | zeichnet die weichen Grenzen (`GEO` in `app.js`) neu, wenn sich die Grenzdaten ändern |

## Angebote: sechs Lebensbereiche mit Zeichen
Übernommen aus dem Entwurf Porzellan. Solange nichts gewählt ist, stehen am Rechner sechs Kacheln; danach und am Telefon eine Leiste. Ein Bereich wählt alle seine Angebote, darunter lässt er sich auf einzelne eingrenzen. „Alle 18 Angebote“ zeigt die ganze Liste, dort lassen sich Angebote frei verbinden.
Die Zuordnung steht in `GROUPS` in `app.js`. Neue Angebote aus der SharePoint-Liste finden ihren Bereich über Wörter im Namen (`ICON_WORDS`), sonst landen sie bei „Teilhabe und Beratung“. **Die Zuordnung ist ein Vorschlag und muss fachlich bestätigt werden.**

## Idee der Gestaltung

Der Ort ist die Überschrift, die Karte ist das Bild dazu, und beide sind durch eine Linie verbunden. Vom Start bis zum einzelnen Standort bleibt diese Ordnung gleich, auf jedem Gerät.

Schrift, Radien und Abstände stehen am Anfang von `app.css`. Seite #fff, Land #f4f2f1, Umriss 1,5 px #3a3a3a. Rot nur für Standorte, Berlin auf der Startkarte, den einen Hauptknopf und den Punkt im Titel.

## Runde 2: was neu ist und warum
- **Körper und Küste.** Alle Grenzen sind neu gezeichnet: wenige geschlossene Formen, schmale Buchten gefüllt, Rügen und Usedom getrennt erkennbar. Umriss, Kreise und Berlin teilen dieselben Linien, nichts liegt doppelt. Welcher Standort zu welchem Gebiet gehört, entscheiden weiter die genauen Grenzen.
- **Größere Karte, ruhigerer Titel.** Titel in zwei Zeilen, Gewicht 640. Die Karte nutzt die volle Höhe; am Telefon beginnt sie unter dem Titel.
- **Zahlen.** 26 / 46 / 214 bleiben. Die Linien enden auf dem Rand ihres Gebiets, das dicke Stück ist überall der Anteil an der Zahl in der Überschrift. Gleiche Zahlen sind auf der Karte gleich groß.
- **Namen** stehen ganz im eigenen Gebiet, frei von Punkten und Grenzen, oder gar nicht. Deshalb steht die 22 von Friedrichshain-Kreuzberg allein; Liste und Zeiger nennen den Namen.
- **Gebietslisten** nach Anzahl.
- **Weicher.** Runde Umschalter, gerundetes Suchfeld und Blatt, graue Zeilen statt schwarzer Balken.
- **Standort.** Die Linie sucht einen Weg an den anderen Punkten vorbei. Sprechzeiten und Telefon stehen vor der Beschreibung.
- **Bedienung.** Rad und Finger wirken auch auf den Beschriftungen. „n Standorte anzeigen“ stellt das Blatt auf die Mitte und passt die Karte ein. Bei 0 Treffern öffnet sich die Liste mit den nächsten Standorten (Entfernung ab Gebietsrand). „Pfarreien“ ist am Telefon immer sichtbar. Nach dem Öffnen eines Gebiets liegt der Fokus auf dem Titel.

## Runde 3: Feinschliff
- Die Linie von Brandenburg endet auf kleinen Bildschirmen und im Querformat an der eigenen Küste, in allen geprüften Größen mindestens 50 px neben dem Nachbargebiet.
- Querformat: Der Bezirk steht ganz im freien Feld unter dem Umschalter.
- Listen, die unten weitergehen, laufen weich aus.
- Am Rechner sagt die Zeile unter dem Titel, was gezählt wird („36 Standorte für Schulden und Sucht“), wenn es in eine Zeile passt. Bei schmaler Spalte und im Querformat bleibt es bei „36 Standorte“.

## Bewusst anders als die Vorgabe
- Karte ab x 750 statt 700 bei 1440 px: Sie füllt die Höhe, breiter würde sie unten abgeschnitten.
- Lange Namen (Charlottenburg-Wilmersdorf) stehen im Titel kleiner als kurze.
- Wo wenig Höhe ist, stehen Zahl und Name in einer Zeile.
- Auf der Übersicht und im Regionsbild rücken Punkte, die auf der Küstenlinie lägen, ein kleines Stück ins Land. Im Bezirk stimmt der Ort.

## Bekannte Lücken
- Der Umriss ist eine Zeichnung: im Mittel 0,4 km neben der genauen Grenze, höchstens 1,9 km. Schmale Halbinseln, Hiddensee und kleine Inseln fehlen, einzelne Punkte sitzen auf der Linie.
- Ändern sich die Grenzen in den Daten, muss `grenzen.py` neu laufen.
- Am Telefon tragen in Berlin nur drei bis vier Bezirke ihren Namen auf der Karte.
- Außerhalb des offenen Gebiets zeigt die Karte keine Straßen, auch nah am Rand.
- Die Verwaltung hat noch die alte Anordnung in neuen Farben. Die Seite „Darstellung“ ist entfallen, ihre Schalter galten nur für die alte Karte.

## Geprüft
Chromium, neun Bildgrößen; Klick- und Fingerabläufe, axe ohne Befund (Start, Auswahl, Standort), Mausrad, Einbettung zweimal in einer fremden Seite, Verwaltung: Standort anlegen und nach Neuladen wiederfinden (lokaler Testmodus). Nicht geprüft: Safari, Firefox, echte Geräte, Vorleseprogramme, SharePoint.
