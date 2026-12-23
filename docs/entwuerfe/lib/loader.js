/* Loader for the design drafts. Takes the map engine, the border data and the glyphs from the
   production file one folder up, Inter from inter.css, and runs a draft's own template.html, app.css and app.js on top of it. */
(async function () {
  var me = document.currentScript, draft = new URL('./', location.href).href, docs = new URL('../../', me.src).href;
  var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); }); };
  var parts = await Promise.all([get(docs + 'bistumsexplorer.js'), get(draft + 'template.html'), get(draft + 'app.css'), get(draft + 'app.js'), get(new URL('inter.css', me.src).href)]);
  var lines = parts[0].split('\n'), row = function (p) { return lines.find(function (l) { return l.indexOf(p) === 0; }); };
  var end = lines.findIndex(function (l) { return l.indexOf('window.BX_GLYPHS=') === 0; });
  var engine = lines.slice(5, end + 1).join('\n');                       // MapLibre, BX_DATA, BX_GLYPHS
  var css = JSON.parse(row('var BX_CSS=').slice(11).replace(/;\s*$/, ''));
  var mapCss = css.slice(0, css.indexOf('.bx{'));                        // MapLibre's own styles
  var s = document.createElement('script');
  s.textContent = '(function(){var BX_DX_URL="",BX_SRC="",BX_BASE=' + JSON.stringify(docs) + ',BX_DRAFT=' + JSON.stringify(draft) + ',BX_WORKER_FILE="bistumsexplorer-worker.js";\n' +
    engine + '\nvar BX_TEMPLATE=' + JSON.stringify(parts[1]) + ',BX_CSS=' + JSON.stringify(mapCss + parts[2]) + ';\n' + 'var BX_FONTS=' + JSON.stringify(parts[4]) + ';\n' + parts[3] + '\n})();\n//# sourceURL=entwurf.js';
  document.body.appendChild(s);
})().catch(function (e) { document.body.textContent = 'Der Entwurf konnte nicht geladen werden: ' + e.message; });
