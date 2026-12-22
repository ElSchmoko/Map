/* Step 1 of 3 · run inside an empty folder of your own: node <here>/grenzen.js → D.json (the exact borders out of the production bundle, which is only read)
   Step 2 · node <here>/land.js pol ; node <here>/land.js pf → land-pol.json, land-pf.json (some minutes each)
   Step 3 · node <here>/einsetzen.js → writes both into the line "var LAND = …" of ../app.js */
const fs=require('fs');const L=fs.readFileSync(require('path').join(__dirname,'../../../bistumsexplorer.js'),'utf8').split('\n').find(l=>l.startsWith('window.BX_DATA='));
const window={};eval(L);const D=window.BX_DATA;fs.writeFileSync('D.json',JSON.stringify(D));
console.log(Object.keys(D).map(k=>k+':'+(D[k].features?D[k].features.length:Array.isArray(D[k])?D[k].length:typeof D[k])).join(' '));
