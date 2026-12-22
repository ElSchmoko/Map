# B · Porzellan

**Idee.** Das Erzbistum ist ein weißes Objekt mit einem roten Herzen: Land aus Porzellan auf weißem Grund, Licht von links oben. Rot ist immer Caritas, und dieselbe rote Perle führt vom Start über den Bezirk bis auf die Karte des Standorts.

## Runde 2: was sich geändert hat und warum

**Karte**
- **Bezirk bleibt Porzellan.** Die Platte ist weiß, alle Straßen haben einen blassen Ton, Wasser einen zweiten. Bebauung, Grün und Bahn sind weg. Standorte: rote Perle 28 px mit weißem Zeichen (Trefferfläche mindestens 44 px bei Touch), gewählt 40 px mit Ring.
- **Eine Küste für alle Stufen.** Die Umrisse sind einmal für die Startgröße vereinfacht (`coast.js`, Ergebnis `COAST` in `app.js`): keine Bucht unter 8 px, Landzungen und Inseln ab etwa 9 px, Rügen, Hiddensee und Usedom bleiben Inseln. Regionen und Kreise in Vorpommern und Brandenburg enden an derselben Linie; nur kleine Gebiete aus der Nähe behalten ihre genaue Grenze.
- **Licht.** Rundum eine Kontur von 1 px, Fugen halb so tief und schmaler als die Außenkante. Das Meer ist ein schmaler Saum entlang der Küste.
- **Perlen** liegen auf dem Land, nie auf der Kante, und halten 20 px Abstand zu Berlin; was dort zu dicht liegt, sammelt sich. Kleine Inseln haben weniger Rand.
- **Namen** nutzen die eigene Schrift. Passt ein Name nicht in sein Gebiet, steht dort nur die Zahl.

**Spalte und Blatt**
- Sechs Lebenslagen führen in die Angebote (Idee aus Entwurf D), als weiße Kacheln mit Strichzeichen; darunter die Regionen. Bei 1440×900 ohne Scrollen.
- Die Überschrift antwortet: „36 Standorte“, darunter „Schulden und Sucht“. Am Telefon steht oben der Ort und am Kopf des Blatts die Antwort.
- Ein Tipp auf eine Lebenslage oder ein Angebot **ersetzt** die Auswahl, die volle Liste **ergänzt**. Auswahl ist Tinte, nicht Rot.
- Die Karte eines Standorts ersetzt die Liste; „Zurück“ führt an dieselbe Zeile. Die Landkarte bleibt frei.
- Am Telefon ruht das Blatt höher, wenn ein Gebiet breit ist: statt leerer Fläche stehen dort schon die ersten Zeilen der Liste.
- Drehen und Ändern der Größe behalten Gebiet und offenen Standort. Schieben wechselt nie das Gebiet, nur Zoomen.

## Runde 3: Feinschliff
- Überschrift mit Auswahl in zwei Zeilen: Zahl, darunter das Angebot. Kein Punkt hängt mehr am Zeilenende.
- Sechs Lebenslagen statt sieben Tasten in der Reihe, auch bei 360 px mindestens 5 px Luft um jedes Wort. „Alle 18 Angebote“ steht am Ende der Liste, am Schreibtisch fest darunter.
- Ein kurzer Auftritt beim ersten Laden, 860 ms: Das Land hebt sich vom Papier, dann setzt sich Berlin, dann kommen Perlen und Zahlen. Er startet erst, wenn alles bedienbar ist, die erste Eingabe beendet ihn, bei reduzierter Bewegung entfällt er.
- Nachbarn des gewählten Standorts rücken an dessen Rand. Sie stehen dann bis zu 42 px neben ihrem Ort, nur solange die Karte offen ist.
- Der Rückweg nennt sein Ziel: „Mitte, 30 Standorte“. Am Telefon ist er eine Taste mit Pfeil, das Ziel steht im Vorlesetext.
- „Schulden Eberswalde“ führt zur Liste nach Entfernung, mit Eberswalde als Ring auf der Karte und der Entfernung in jeder Zeile und auf der Karte des Standorts. Gemessen ist Luftlinie.
- Berlin ist am Telefon gut 5 % größer.

## Bewusst anders
- Kritik 2 mochte Liste und Karte nebeneinander. Der Auftrag (Karte ersetzt Liste) gilt, dafür bleibt die Suche über der Karte stehen.
- Der Umschalter „Pfarreien“ weicht am Telefon, solange eine Auswahl aktiv ist, der Taste zum Aufheben. Beides nebeneinander passt bei 360 px nicht.
- In der Region Vorpommern oder Brandenburg fehlt am Telefon die kleine Übersichtstaste: „Zurück“ tut dasselbe, und sie lag auf dem Land.

## Bekannte Schwächen
- Die Küste ist vereinfacht: Bodden, Darß und kleine Inseln sind geschlossen oder weggelassen. Ein Standort auf einer weggelassenen Insel läge neben dem Land.
- Am Telefon passen in Berlin sechs von zwölf Bezirksnamen, in der Pfarrei-Ansicht kaum einer. Größer geht es bei dieser Breite nicht, ohne Namen über Grenzen zu setzen. Alle Zahlen sind da, die Namen stehen in der Liste.
- Dicht liegende Standorte überlappen sich leicht, solange keiner gewählt ist.

## Geprüft und nicht geprüft
- Geprüft mit Chromium ohne Grafikkarte: Klickwege am Schreibtisch und mit Touch, Drehen, Wischen auf dem Blatt und der Karte, alle neun Fenstergrößen für Start, Region und Standort. Keine Seitenfehler, keine Anfragen nach außen.
- Der Auftritt ist in Einzelbildern geprüft, nicht auf einem Gerät mit voller Bildrate.
- Nicht geprüft: echte Geräte, Safari und Firefox, Vorleseprogramme, Bearbeiten in der Verwaltung (nur geöffnet), eine zweite Basiskarte.

## Dateien
`index.html`, `template.html`, `app.css`, `app.js`, `relief.js` (rechnet das Porzellan), `font.css`, `glyphs.json`. `coast.js` ist ein Werkzeug und wird von der Seite nicht geladen.
