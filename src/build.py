#!/usr/bin/env python3
"""Baut docs/bistumsexplorer.js aus den Quellen in diesem Ordner:   python3 src/build.py
Karten-Engine, Grenzen und Kartenschrift (der Anfang der Datei bis window.BX_GLYPHS) bleiben, wie sie sind;
Vorlage, Stil, Schrift und Programm danach werden neu geschrieben. Nur Standardbibliothek, kein Netz."""
import base64, json, pathlib, re
src = pathlib.Path(__file__).resolve().parent
out = src.parent / 'docs' / 'bistumsexplorer.js'
read = lambda n: (src / n).read_text(encoding='utf-8')
js = lambda s: json.dumps(s).replace('</', '<\\/')
# nur ASCII in der fertigen Datei: so läuft sie auch in Seiten, die keine Zeichenkodierung (UTF-8) angeben
ascii_js = lambda s: re.sub(r'[^\x00-\x7f]', lambda m: json.dumps(m[0])[1:-1], s)

lines = out.read_text(encoding='utf-8').split('\n')
end = next(i for i, l in enumerate(lines) if l.startswith('window.BX_GLYPHS='))
font = base64.b64encode((src / 'inter.woff2').read_bytes()).decode()
fonts = "@font-face{font-family:'Klar Inter';font-weight:100 900;font-style:normal;font-display:swap;src:url(data:font/woff2;base64," + font + ") format('woff2')}"
parts = lines[:end + 1] + [
    'var BX_TEMPLATE=' + js(read('template.html')) + ';',
    'var BX_CSS=' + js(read('maplibre.css') + read('app.css')) + ';',
    'var BX_FONTS=' + js(fonts) + ';',
    read('sheet.js').rstrip(), read('app.js').rstrip(), '})();', '']
out.write_text(ascii_js('\n'.join(parts)), encoding='ascii')
print(out, round(out.stat().st_size / 1e6, 2), 'MB')
