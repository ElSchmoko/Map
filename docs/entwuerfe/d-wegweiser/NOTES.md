# Entwurf D, Wegweiser

**Idee:** Die Karte fragt zuerst „Welche Hilfe suchen Sie?“. Wer einen Lebensbereich wählt, sieht das Land in dessen Farbe antworten: passende Punkte, Berlin, Zahlen und Überschrift wechseln gemeinsam.

## Runde 2: was sich geändert hat und warum
- **Farbe wählen, das Land antwortet.** Vom gewählten Feld läuft die Farbe durch die Karte, andere Punkte verschwinden, Zahlen zählen um, die Überschrift nennt das Ergebnis („66 Standorte, Geld und Wohnen“). Vorher war die Farbe nur Schmuck, jetzt trägt sie die Auskunft.
- **Ruhiger Start.** Felder nur leicht getönt, alle Punkte Caritas-Rot, Berlin in seiner wahren Form mit der Zahl darin statt einer Scheibe.
- **Weiche Küste.** Umrisse neu gerechnet (`werkzeug/`), je Maßstab eigene Linien, ein weißer Rand, ein Schatten. Reines Weiß als Grund, das Land neutral grau.
- **Ein Zeichensatz** für Feld, Leiste, Kartenzeichen und Liste.
- **Ort behält das Angebot.** „Schulden“, dann „Eberswalde“ zeigt die nächsten Standorte mit Entfernung (Luftlinie), auch wenn es dort keinen gibt.
- **Telefon:** Punkte mit 44 px Trefferfläche und mindestens 24 px Abstand, Zeichen beim gewählten und beim Hineinzoomen. Name, Route und Rufnummer stehen sofort da, der Bezirk bleibt ganz sichtbar.
- Drehen und Größenwechsel behalten Standort und Bezirk. Verschieben allein wechselt nie das Gebiet.
- Keine Bilder über data:-Adressen; der Schatten ist eine Canvas-Quelle.

## Runde 3: Feinschliff
- **Alle zwölf Berliner Zahlen stehen**, auch Friedrichshain-Kreuzberg. Wo es eng ist, wird die Zahl kleiner (16, 14, 12 px), statt zu fehlen. Nachgezählt in neun Größen von 320 bis 1440 px.
- **Kein graues Aufblitzen beim Zurückgehen.** Das offene Gebiet schrumpft auf weißem Grund an seinen Platz, erst beim Ankommen erscheint das Land darum herum. Der Weg hinaus gleicht jetzt dem Weg hinein.
- **Der Rückweg nennt sein Ziel:** „Mitte, 30 Standorte“ statt „Übersicht“. Wer einen Standort direkt vom Start aus öffnet, kommt über den Bezirk zurück, den die Karte schon zeigt.

## System
- Schrift Hanken Grotesk, 12 / 14 / 16 / 20 / 28 / 48. Abstände 4 8 12 16 24 32 48 64. Radien 12 / 20 / rund.
- Bereichsfarben: Familie #b85a00, Alter #2b7a3e, Geld #1b66b5, Krise #8c3c93, Flucht #007a78, Beratung #7a6500. Berechnet: mindestens 4,5:1 auf Weiß, 3,7:1 auf der eigenen Tönung.

## Bewusste Abweichungen
- Die Farbwelle dauert rund 0,7 s statt 350 ms. Sie ist der eine große Moment; die Bedienung wartet nicht auf sie. Bei „Bewegung reduzieren“ entfällt sie.
- Ankreuzfelder haben Radius 8, mit 12 sähen sie wie Auswahlkreise aus.
- Bei zwei Bereichen zugleich wird Berlin dunkelgrau, weil keine der beiden Farben allein stimmt.

## Bekannte Lücken
- Die Zuordnung der 18 Angebote zu 6 Bereichen ist ein Vorschlag und muss fachlich bestätigt werden.
- Auf dem Telefon passt der Name „Berlin“ nicht in die Form, dort steht nur die Zahl. Von den Bezirken tragen dort nur Pankow und Treptow-Köpenick ihren Namen; die Liste nennt alle.
- Punkte werden auseinandergerückt, damit keiner verdeckt ist. Ihre Lage ist in der Übersicht nur ungefähr; genau wird sie beim Hineinzoomen.
- Beim Hineinzoomen kann ein Standortname einen Straßennamen berühren.
- In Brandenburg fehlt auf kleinen Flächen bei zwei bis drei kreisfreien Städten oder schmalen Kreisen die Zahl, weil dort die Punkte den Platz füllen. In der Ansicht Pfarreien betrifft das einzelne Pfarreien, bei 320 px bis zu sieben. Die Liste nennt alle.
- Ansicht Pfarreien: 22 Standorte im Berliner Stadtgebiet gehören zu Pfarreien, die zu Brandenburg zählen (68 statt 46). In der Übersicht stehen sie als Zahl, nicht als Punkte.
- Telefon, kurze Liste: Nach dem Schließen kann die zuletzt geöffnete Zeile unter dem halb offenen Blatt liegen, wenn sie weit unten steht. Hochziehen zeigt sie.
- Verwaltung: Öffnen, Reiter und Schließen geprüft. SharePoint, Excel-Import und Adresssuche nicht.

## Geprüft und nicht geprüft
- Geprüft in Chromium: Klickwege bei 1440 und 390, axe ohne Befund in zehn Zuständen, strenge Inhaltsrichtlinie, Bilder in neun Größen.
- Nicht geprüft: Safari, Firefox, echte Geräte, Vorleseprogramme, Bildrate auf schwachen Telefonen.

## Dateien
`app.js` und `app.css` sind die Quelle. Nur die Zeile `var LAND = …` in app.js ist errechnet, mit den drei Schritten in `werkzeug/`. Im Betrieb wird der Ordner nicht geladen; nötig ist er nur, wenn sich Grenzen ändern.
- `werkzeug/grenzen.js`: liest die genauen Grenzen aus der heutigen Anwendung (nur lesend).
- `werkzeug/land.js`: zeichnet die weichen Umrisse je Maßstab, einige Minuten je Ansicht.
- `werkzeug/einsetzen.js`: schreibt das Ergebnis in app.js.
