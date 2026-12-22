# Entwürfe für den Bistumsexplorer

Vier Gestaltungsrichtungen als lauffähige Entwürfe, alle auf weißem Grund, mit den Beispieldaten der Anwendung. `docs/bistumsexplorer.js` ist unverändert; `lib/loader.js` lädt die Karten-Engine, die Grenzen und die Kacheln von dort und startet darauf Vorlage, Stil und Programm des Entwurfs.

| Ordner | Idee | Schrift |
|---|---|---|
| `b-porzellan/` (empfohlen) | Das Erzbistum als weißes Relief mit rotem Berlin | Figtree |
| `a-klar/` | Große Schrift, feine Linien, Zahlen mit Bezugslinie; folgt dem Klar-System | Inter |
| `d-wegweiser/` | Sechs Lebenslagen, deren Farbe in die Karte wandert | Hanken Grotesk |
| `c-punktraster/` | Das Land aus Punkten, die Standorte rot darin | Inter |

Ansehen: `python3 -m http.server` in `docs/` starten und `/entwuerfe/` öffnen. Als Datei (`file://`) laufen die Entwürfe nicht, weil sie Dateien nachladen.

In jedem Ordner beschreibt `NOTES.md` Idee, Änderungen je Runde und bekannte Schwächen. `analyse/` enthält die vier Prüfberichte zur heutigen Anwendung und die zwei Kritiken der ersten Runde (Englisch).
Zeilenangaben wie `app.js:549` meinen den Programmteil der Anwendung; in `bistumsexplorer.js` steht die Stelle 20 Zeilen weiter unten (569).

Schriften: Figtree, Hanken Grotesk und Inter stehen unter der SIL Open Font License 1.1.
