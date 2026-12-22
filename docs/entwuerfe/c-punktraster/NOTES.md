# Entwurf C, Punktraster (Runde 3)

**Idee.** Das Erzbistum ist ein Raster aus Punkten, und jeder Caritas-Standort färbt genau den Punkt rot, auf dem er liegt. Links steht groß die Zahl mit einem Satz, der die Auswahl beantwortet; ein Angebot färbt um, die Karte bleibt stehen.

## Was Runde 2 geändert hat, und warum

**Bild**
- Raster neu gebaut: Umrisse werden erst geglättet (überall gleich stark), dann läuft eine gleichmäßige Punktreihe auf der Kante, innen füllt das Sechseckraster. Dadurch liest sich die Küste ohne Linie. Ein Grau (#a4abb4), größere Punkte, eine leere Reihe zwischen Gebieten. Rügen und Usedom stehen frei.
- Berlin am Desktop: roter Ring im Land, daneben Berlin vergrößert ohne Kreis darum. Der Strich sucht sich den kürzesten Weg, der keinen Standort berührt.
- Berlin am Telefon: eine rote Scheibe mit Zahl und Name. Für eine Lupe ist kein Platz. Abweichung vom Auftrag (dort „hohler Ring“): Ohne Lupe muss die Scheibe Berlin allein tragen.
- Region: keine verschobenen roten Punkte, keine Ringe um Beschriftungen. Namen stehen nur, wo sie ganz ins Gebiet passen, sonst die Zahl allein.
- Region auf schmalen Karten und bei Pfarreien: Das Raster zählt. Mehr Standorte ergeben größere, rötere Punkte. Der Maßstab ist in allen Regionen derselbe (30 Standorte = volle Stärke, mit gewähltem Angebot 8).
- Bezirk: kein Halbton-Nebel mehr. Die Grenze ist eine geglättete Punktreihe, Ortsnamen weichen ihr aus. Telefon: Punkte mit 12 px, Symbol erst bei Auswahl oder näherem Zoom. Ausgewählt = rot, größer, mit Ring.
- Rot heißt nur noch Standort, Berlin und Hauptknopf. Gewähltes ist schwarz.

**Bedienung**
- Pins werden im Zielmaßstab gesetzt, nicht im Maßstab vor dem Flug.
- Erster Tipp auf ein Gebiet öffnet es. Nur leere Karte senkt die Liste.
- Drehen oder Größe ändern behält den offenen Standort.
- „Bezirke / Pfarreien“ steht immer in der Reiterzeile, auch am Telefon.
- Ein Angebot ersetzt das vorige. Ein weiteres kommt nur über „+“ dazu (oder Strg-Klick). Jedes hat ein eigenes ×.
- Erfolglose Suche: „Meinten Sie …“, nächste Postleitzahlen, sonst „Alle Angebote“ und „Alle Gebiete“.
- Eine Region öffnet jetzt auch am Desktop mit der Gebietsliste. Alle Listen nach Anzahl sortiert, Punktbalken nur bei Zeiger und Auswahl.
- Fokus springt nach dem Öffnen auf den Titel. Griff 44 px.

## Was Runde 3 geändert hat
- **Satz statt Stichwort.** Mit Filter heißt es „39 / Standorte für / Flucht und Migration / im Erzbistum Berlin“. Neben der Zahl stehen höchstens drei Zeilen. Lange Angebotsnamen laufen durch, zwei lange Namen werden zu „2 Angebote“. Der Platz für die dritte Zeile ist am Desktop immer frei, darum springt die Liste nicht.
- **Freie Zelle um die Zahl.** In dichten Bezirken sucht die Zahl jetzt feiner und darf auf das Weiß direkt neben den eigenen Punkten. „22“ (Friedrichshain-Kreuzberg) und „30“ (Mitte) haben auf desk, lap und wide eine volle Zelle Abstand zu jedem Standort. Kein roter Punkt wurde verschoben.
- **Erster Moment.** Das Raster wächst einmal beim Laden von Berlin nach außen, die Standorte kommen zuletzt, zusammen unter 860 ms. Es läuft auf der Grafikkarte, nichts ist gesperrt, bei reduzierter Bewegung steht das Bild sofort.
- **Filterwechsel.** Standorte, die nicht passen, schrumpfen in 200 ms zu Grau, neue wachsen, von der Mitte aus um bis zu 60 ms versetzt.
- Behoben: Bei reduzierter Bewegung konnte der Rückweg zum Start einen Skriptfehler auslösen. Auf schmalen Desktops ragte der Umschalter Bezirke/Pfarreien aus der Spalte.

## Geprüft
Chromium mit Software-Grafik: neun Bildschirmgrößen, Klickwege am Desktop und Telefon (Suche, Berlin → Bezirk → Standort → zurück, Filter, Drehen, Fehlsuche), Zoom mit dem Mausrad, Verwaltung geöffnet, reduzierte Bewegung, Einstieg und Filterwechsel in verlangsamten Einzelbildern. axe ohne Befund in acht Zuständen je Gerät.

## Lücken
- Friedrichshain-Kreuzberg ist klein und dicht: Am Desktop steht die Zahl neben dem Bezirk statt darin, auf dem Tablet hochkant ist der Abstand etwas kleiner als eine Zelle, am Telefon verdeckt sie fast alle Punkte des Bezirks.
- Mittlere Bezirke und Pfarreien tragen oft nur die Zahl. Den Namen liefern Liste und Zeiger, am Telefon nur die Liste.
- Standorte unter Berlins Scheibe, die zu Brandenburg zählen, sind auf der Startkarte nicht einzeln zu sehen.
- Auf dem Telefon im Querformat rückt die Liste um eine Zeile, wenn ein Filter dazukommt.
- Im Bezirk am Telefon bleiben wenige Ortsnamen übrig.
- Verwaltung: Aussehen unverändert übernommen (eigene Schriftgrößen und Radien). „Regionenansicht“ und „Umgebung“ haben in diesem Entwurf keine Wirkung.
- Nicht geprüft: echte Telefone, Safari, Firefox, Screenreader, Bildrate auf echter Grafikkarte.
