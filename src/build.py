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

def program():   # app.js holds lines like  /*@ zeichen.js */  where the other parts belong
    s = re.sub(r'^/\*@ (\S+\.js) \*/$', lambda m: read(m[1]).rstrip(), read('app.js'), flags=re.M)
    s = re.sub(r'/\*@ (\S+\.json) \*/null', lambda m: read(m[1]).strip(), s)
    assert '/*@' not in s; return s.rstrip()

lines = out.read_text(encoding='utf-8').split('\n')
at = next(i for i, l in enumerate(lines) if l.startswith('window.BX_DATA='))   # Grenzen bleiben, die Beispielstandorte kommen aus beispiele.json
head, _, _ = lines[at].partition('"locations":'); assert _
lines[at] = head + '"locations":' + json.dumps(json.loads(read('beispiele.json')), ensure_ascii=False, separators=(',', ':')) + '};'
end = next(i for i, l in enumerate(lines) if l.startswith('window.BX_GLYPHS='))
font = base64.b64encode((src / 'inter.woff2').read_bytes()).decode()
fonts = "@font-face{font-family:'Klar Inter';font-weight:100 900;font-style:normal;font-display:swap;src:url(data:font/woff2;base64," + font + ") format('woff2')}"
parts = lines[:end + 1] + [
    'var BX_TEMPLATE=' + js(read('template.html')) + ';',
    'var BX_CSS=' + js(read('maplibre.css') + read('app.css')) + ';',
    'var BX_FONTS=' + js(fonts) + ';',
    read('sheet.js').rstrip(), program(), '})();', '']
out.write_text(ascii_js('\n'.join(parts)), encoding='ascii')
print(out, round(out.stat().st_size / 1e6, 2), 'MB')
