/* Step 3 of 3, see grenzen.js */
const fs=require('fs'),app=require('path').join(__dirname,'../app.js'),out={};
for(const k of['pol','pf'])out[k]=JSON.parse(fs.readFileSync('land-'+k+'.json'))[k];
const s=fs.readFileSync(app,'utf8'),line=/^var LAND = JSON\.parse\('.*'\);$/m;if(!line.test(s))throw new Error('var LAND not found in app.js');
fs.writeFileSync(app,s.replace(line,()=>"var LAND = JSON.parse('"+JSON.stringify(out)+"');"));console.log('app.js updated');
