# Entwürfe für den Bistumsexplorer

Drei von vier Gestaltungsrichtungen als lauffähige Entwürfe; die vierte, Klar, ist jetzt die Anwendung selbst (Quellen in `src/`). Alle auf weißem Grund, mit den Beispieldaten der Anwendung. `lib/loader.js` lädt die Karten-Engine, die Grenzen und die Kacheln aus `docs/bistumsexplorer.js` und startet darauf Vorlage, Stil und Programm des Entwurfs.

| Ordner | Idee | Schrift |
|---|---|---|
| `b-porzellan/` | Das Erzbistum als weißes Relief mit rotem Berlin | Figtree |
| `d-wegweiser/` | Sechs Lebenslagen, deren Farbe in die Karte wandert | Hanken Grotesk |
| `c-punktraster/` | Das Land aus Punkten, die Standorte rot darin | Inter |

Ansehen: `python3 -m http.server` in `docs/` starten und `/entwuerfe/` öffnen. Als Datei (`file://`) laufen die Entwürfe nicht, weil sie Dateien nachladen.

In jedem Ordner beschreibt `NOTES.md` Idee, Änderungen je Runde und bekannte Schwächen. `analyse/` enthält die vier Prüfberichte zur früheren Anwendung und die zwei Kritiken der ersten Runde (Englisch).
Die Berichte beschreiben die Anwendung vor der Umstellung auf Klar (Commit 09beb69); Zeilenangaben wie `app.js:549` meinen deren Programmteil, dort in `bistumsexplorer.js` 20 Zeilen weiter unten (569).

Schriften: Figtree, Hanken Grotesk und Inter stehen unter der SIL Open Font License 1.1.
