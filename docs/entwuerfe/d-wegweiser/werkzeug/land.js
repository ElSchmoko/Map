/* Softened land for direction D. Every set is drawn as a label picture at the scale it is shown in, smoothed there, and traced back to lines.
   Step 2 of 3, see grenzen.js. node land.js pol|pf → land-<v>.json { <v>:{ov,det} } ; coordinates: integers in 1e-4 degrees, delta coded */
const fs=require('fs');const D=JSON.parse(fs.readFileSync('D.json'));
const my=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*180/Math.PI, ly=y=>Math.atan(Math.exp(y*Math.PI/180))*360/Math.PI-90;
const pc=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
/* px per degree at zoom z */ const ppd=z=>512*Math.pow(2,z)/360;
function frame(polys,z,F,m){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of polys)for(const c of p[0]){const y=my(c[1]);x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const k=ppd(z)*F;return{k,F,X0:x0-m*F/k,Y1:y1+m*F/k,W:Math.ceil((x1-x0)*k+2*m*F),H:Math.ceil((y1-y0)*k+2*m*F)}}
const toPx=(f,c)=>[(c[0]-f.X0)*f.k,(f.Y1-my(c[1]))*f.k], toLL=(f,p)=>[f.X0+p[0]/f.k,ly(f.Y1-p[1]/f.k)];
function fill(f,poly,out,val){const E=[];for(const r of poly){const q=r.map(c=>toPx(f,c));for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i];if(a[1]!==b[1])E.push(a[1]<b[1]?[a[1],b[1],a[0],(b[0]-a[0])/(b[1]-a[1])]:[b[1],a[1],b[0],(a[0]-b[0])/(a[1]-b[1])])}}
  let y0=1e9,y1=-1e9;for(const e of E){y0=Math.min(y0,e[0]);y1=Math.max(y1,e[1])}E.sort((a,b)=>a[0]-b[0]);let act=[],ei=0;
  for(let y=Math.max(0,Math.floor(y0));y<Math.min(f.H,Math.ceil(y1));y++){const yc=y+.5;while(ei<E.length&&E[ei][0]<=yc)act.push(E[ei++]);act=act.filter(e=>e[1]>yc);const xs=act.map(e=>e[2]+(yc-e[0])*e[3]).sort((a,b)=>a-b);
    for(let i=0;i+1<xs.length;i+=2)for(let x=Math.max(0,Math.ceil(xs[i]-.5));x<Math.min(f.W,Math.ceil(xs[i+1]-.5));x++)out[y*f.W+x]=val}}
/* exact distance to the set pixels, and which one is nearest */
function edt(f,on,near){const{W,H}=f,INF=1e12,g=new Float64Array(W*H),n=Math.max(W,H),v=new Int32Array(n),z=new Float64Array(n+1),fl=new Float64Array(n),src=near?new Int32Array(W*H):null,col=near?new Int32Array(W*H):null;
  for(let i=0;i<W*H;i++)g[i]=on(i)?0:INF;
  const pass=(len,get,set)=>{let k=0;for(let q=0;q<len;q++)fl[q]=get(q);v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<len;q++){let s;do{const r=v[k];s=(fl[q]+q*q-fl[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k];set(q,(q-r)*(q-r)+fl[r],r)}};
  for(let x=0;x<W;x++)pass(H,q=>g[q*W+x],(q,d,r)=>{col?col[q*W+x]=r:0;tmp[q]=d}),flush(x);
  function flush(x){for(let q=0;q<H;q++)g[q*W+x]=tmp[q]}
  for(let y=0;y<H;y++){pass(W,q=>g[y*W+q],(q,d,r)=>{tmp[q]=d;if(src)src[y*W+q]=col[y*W+r]*W+r});for(let q=0;q<W;q++)g[y*W+q]=tmp[q]}
  for(let i=0;i<W*H;i++)g[i]=Math.sqrt(g[i]);return near?[g,src]:g}
const tmp=new Float64Array(20000);
function blur(a,W,H,s,bx){const r=Math.ceil(s*3),k=[];let sum=0;for(let i=-r;i<=r;i++){const w=Math.exp(-i*i/(2*s*s));k.push(w);sum+=w}for(let i=0;i<k.length;i++)k[i]/=sum;const[x0,y0,x1,y1]=bx,w=x1-x0,h=y1-y0,t=new Float32Array(w*h),o=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++){const q=x+x0+i;if(q>=0&&q<W)v+=k[i+r]*a[(y+y0)*W+q]}t[y*w+x]=v}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++){const q=y+i;if(q>=0&&q<h)v+=k[i+r]*t[q*w+x]}o[y*w+x]=v}return o}
/* closed grid lines around the pixels for which on(i) is true */
function rings(f,on){const{W,H}=f,from=new Map(),push=(a,b)=>{const l=from.get(a);l?l.push(b):from.set(a,[b])},id=(x,y)=>y*(W+1)+x,at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&on(y*W+x);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)){if(!at(x,y-1))push(id(x,y),id(x+1,y));if(!at(x+1,y))push(id(x+1,y),id(x+1,y+1));if(!at(x,y+1))push(id(x+1,y+1),id(x,y+1));if(!at(x-1,y))push(id(x,y+1),id(x,y))}
  const out=[];for(const[s,l]of from)while(l.length){const r=[s];let p=s,c=l.pop();while(c!==s){r.push(c);const n=from.get(c);let k=0;if(n.length>1){const dx=c-p,left=dx===1?-(W+1):dx===-1?(W+1):dx===W+1?1:-1,i=n.indexOf(c-left);k=i<0?0:i}p=c;c=n.splice(k,1)[0]}r.push(s);out.push(r)}
  return out.map(r=>r.map(i=>[i%(W+1),Math.floor(i/(W+1))]))}
function smoothRing(r,s){const n=r.length-1,R=Math.ceil(s*3),o=[];for(let i=0;i<n;i++){let x=0,y=0,w=0;for(let k=-R;k<=R;k++){const q=r[((i+k)%n+n)%n],g=Math.exp(-k*k/(2*s*s));x+=q[0]*g;y+=q[1]*g;w+=g}o.push([x/w,y/w])}o.push(o[0]);return o}
function smoothArc(a,s){const n=a.length-1,R=Math.ceil(s*3),o=[a[0]];for(let i=1;i<n;i++){let x=0,y=0,w=0;const lim=Math.min(R,i,n-i);const ss=Math.max(.6,Math.min(s,lim/1.6));for(let k=-lim;k<=lim;k++){const q=a[i+k],g=Math.exp(-k*k/(2*ss*ss));x+=q[0]*g;y+=q[1]*g;w+=g}o.push([x/w,y/w])}o.push(a[n]);return o}
function dp(a,tol){const keep=new Uint8Array(a.length),st=[[0,a.length-1]];keep[0]=keep[a.length-1]=1;while(st.length){const[i0,i1]=st.pop(),s=a[i0],e=a[i1],dx=e[0]-s[0],dy=e[1]-s[1],L=dx*dx+dy*dy;let m=0,mi=-1;for(let i=i0+1;i<i1;i++){const px=a[i][0]-s[0],py=a[i][1]-s[1],t=L?Math.max(0,Math.min(1,(px*dx+py*dy)/L)):0,d=Math.hypot(px-t*dx,py-t*dy);if(d>m){m=d;mi=i}}if(m>tol){keep[mi]=1;st.push([i0,mi],[mi,i1])}}return a.filter((_,i)=>keep[i])}
const area=r=>{let a=0;for(let i=1;i<r.length;i++)a+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1];return a/2};
/* one set. labels: [{id,polys}], z: scale it is made for, close/open: widest bay / thinnest spit in px that disappears, gap: water between two bodies, ls: smoothing of the inner borders */
function build(labels,bodies,o){
  const F=o.F||2,f=frame(bodies,o.z,F,o.m||24),{W,H}=f,N=W*H,px=F;
  const lab=new Uint8Array(N);labels.forEach((l,i)=>l.polys.forEach(p=>fill(f,p,lab,i+1)));
  // bodies: the mainland and each island large enough; small ones join what they nearly touch, or go
  const B=bodies.map(p=>{const m=new Uint8Array(N);fill(f,p,m,1);let n=0;for(let i=0;i<N;i++)n+=m[i];return{m,n}}).sort((a,b)=>b.n-a.n);
  const big=B.filter(b=>b.n>o.island*px*px),small=B.filter(b=>b.n<=o.island*px*px&&b.n>2);
  const dist=big.map(b=>edt(f,i=>b.m[i]));
  for(const s of small){let bi=-1,bd=1e9;big.forEach((b,k)=>{let d=1e9;for(let i=0;i<N;i++)if(s.m[i]&&dist[k][i]<d)d=dist[k][i];if(d<bd){bd=d;bi=k}});if(bd<o.join*px)for(let i=0;i<N;i++)if(s.m[i])big[bi].m[i]=1}
  const d0=big.map(b=>edt(f,i=>b.m[i])),all=[0,0,W,H],land=new Uint8Array(N),body=[];
  big.forEach((b,k)=>{let m=b.m;
    const r=o.close/2*px,r2=o.open/2*px,dil=d0[k];let e=edt(f,i=>dil[i]>r);let c=new Uint8Array(N);for(let i=0;i<N;i++)c[i]=e[i]>r?1:0;   // close
    e=edt(f,i=>!c[i]);const er=new Uint8Array(N);for(let i=0;i<N;i++)er[i]=e[i]>r2?1:0;e=edt(f,i=>er[i]);for(let i=0;i<N;i++)c[i]=e[i]<=r2?1:0;           // open
    const bl=blur(c,W,H,o.round*px,all);for(let i=0;i<N;i++)c[i]=bl[i]>.5?1:0;
    for(let i=0;i<N;i++)if(c[i])for(let j=0;j<big.length;j++)if(j!==k&&d0[k][i]-d0[j][i]>-o.gap*px){c[i]=0;break}    // water stays open between two bodies
    // drop crumbs and fill lakes
    const rs=rings(f,i=>c[i]);body.push(rs);for(let i=0;i<N;i++)if(c[i])land[i]=1});
  // nearest label everywhere, then smooth the borders by majority
  const[dl,src]=edt(f,i=>lab[i],true),full=new Uint8Array(N),reach=(o.m||24)*.8*px;for(let i=0;i<N;i++)full[i]=dl[i]<reach?lab[src[i]]:0;
  const best=new Float32Array(N),win=new Uint8Array(N),L=labels.length;
  for(let l=1;l<=L;l++){let x0=W,y0=H,x1=0,y1=0;const m=new Uint8Array(N);for(let i=0;i<N;i++)if(full[i]===l){m[i]=1;const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<x0)continue;const g=Math.ceil(o.ls*px*3),bx=[Math.max(0,x0-g),Math.max(0,y0-g),Math.min(W,x1+g+1),Math.min(H,y1+g+1)],b=blur(m,W,H,o.ls*px,bx),w=bx[2]-bx[0];
    for(let y=bx[1];y<bx[3];y++)for(let x=bx[0];x<bx[2];x++){const v=b[(y-bx[1])*w+x-bx[0]],i=y*W+x;if(v>best[i]){best[i]=v;win[i]=l}}}
  for(let i=0;i<N;i++)if(!full[i])win[i]=0;
  // borders cut where three areas meet; one arc for both sides
  const node=new Set(),vx=W+1,L4=(x,y)=>[x>0&&y>0?win[(y-1)*W+x-1]:0,x<W&&y>0?win[(y-1)*W+x]:0,x>0&&y<H?win[y*W+x-1]:0,x<W&&y<H?win[y*W+x]:0];
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const q=L4(x,y),n=new Set(q).size;if(n>2||(n===2&&q[0]===q[3]&&q[1]===q[2]))node.add(y*vx+x)}
  const cache=new Map(),key=p=>p[1]*vx+p[0],arc=(a,l)=>{const f1=key(a[0]),l1=key(a[a.length-1]),f2=key(a[1]),l2=key(a[a.length-2]),rev=f1>l1||(f1===l1&&f2>l2),id=rev?l1+'|'+l2+'|'+f1+'|'+a.length:f1+'|'+f2+'|'+l1+'|'+a.length;let c=cache.get(id);if(!c){const s=smoothArc(rev?a.slice().reverse():a,o.line*px);c={p:dp(s,.3*px),own:[]};cache.set(id,c)}c.own.push(l);return rev?c.p.slice().reverse():c.p};
  const areas=labels.map((lb,li)=>{const rs=rings(f,i=>win[i]===li+1).filter(r=>Math.abs(area(r))>6*px*px).map(r=>{const n=r.length-1;let s=-1;for(let i=0;i<n;i++)if(node.has(key(r[i]))){s=i;break}if(s<0)return dp(smoothRing(r,o.line*px),.3*px);const t=r.slice(s,n).concat(r.slice(0,s+1)),out=[t[0]];let from=0;for(let i=1;i<t.length;i++)if(i===t.length-1||node.has(key(t[i]))){out.push(...arc(t.slice(from,i+1),li+1).slice(1));from=i}return out});
    return{id:lb.id,rings:rs}});
  const lines=[...cache.values()].filter(c=>c.own.length>1).map(c=>({p:c.p,a:labels[c.own[0]-1].id,b:labels[c.own[1]-1].id}));
  // outlines of any group of labels, cut at the coast
  const outline=ids=>{const ok=new Uint8Array(L+1);labels.forEach((l,i)=>{if(!ids||ids(l.id))ok[i+1]=1});let x0=W,y0=H,x1=0,y1=0;const on=i=>land[i]&&(ids?ok[win[i]]:1);
    for(let i=0;i<N;i++)if(on(i)){const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}const g=Math.round(12*px);x0-=g;y0-=g;const w=x1-x0+g,h=y1-y0+g,c={W:w,H:h};let m=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+x0,Y=y+y0;if(X>=0&&Y>=0&&X<W&&Y<H&&on(Y*W+X))m[y*w+x]=1}
    if(ids){const r2=o.open/2*px,e=edt(c,i=>!m[i]),er=new Uint8Array(w*h);for(let i=0;i<w*h;i++)er[i]=e[i]>r2?1:0;const e2=edt(c,i=>er[i]);for(let i=0;i<w*h;i++)m[i]=e2[i]<=r2&&m[i]?1:0}
    return rings(c,i=>m[i]).filter(r=>area(r)>0?area(r)>o.island*.6*px*px:-area(r)>o.lake*px*px).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a))).map(r=>dp(smoothRing(r.map(p=>[p[0]+x0,p[1]+y0]),o.coast*px),.22*px))};
  return{f,areas,lines,outline}}
const enc=(f,r)=>{let px=0,py=0;const o=[];for(const p of r){const c=toLL(f,p),x=Math.round(c[0]*1e4),y=Math.round(c[1]*1e4);if(o.length&&x===px&&y===py)continue;o.push(x-px,y-py);px=x;py=y}return o};
module.exports={D,build,enc,pc,toLL,area,frame};
if(require.main===module){
const bod=pc(D.bistum.geometry),out={};
for(const v of[process.argv[2]]){const T=Date.now(),fs_=D[v].features,reg=k=>k==='berlin'?'berlin':fs_.find(x=>x.properties.key===k).properties.region;
  const ovL=fs_.filter(x=>x.properties.region!=='berlin').map(x=>({id:x.properties.key,polys:pc(x.geometry)}));ovL.push({id:'berlin',polys:fs_.filter(x=>x.properties.region==='berlin').flatMap(x=>pc(x.geometry))});
  const ov=build(ovL,bod,{z:7.05,close:11,open:2.5,round:2.4,gap:2.4,island:170,join:5,ls:5,line:5,coast:4.6,lake:1e9,F:2});
  const land=build(ovL.filter(l=>l.id!=='berlin').concat([{id:'berlin',polys:ovL[ovL.length-1].polys}]),bod,{z:8.4,close:11,open:3,round:2.4,gap:3,island:420,join:8,ls:5,line:5,coast:4.6,lake:3000,F:1.5});
  const mid=build(ovL,bod,{z:7.55,close:12,open:4,round:2.4,gap:3,island:240,join:8,ls:5,line:5,coast:4.6,lake:3000,F:1.5});
  const bl=fs_.filter(x=>x.properties.region==='berlin'),city=build(bl.map(x=>({id:x.properties.key,polys:pc(x.geometry)})),[...ovL[ovL.length-1].polys],{z:10.7,close:8,open:5,round:2,gap:0,island:1e4,join:1e9,ls:4.4,line:4.4,coast:4.4,lake:1e9,F:1.5});
  const e=(s,x)=>x.map(r=>enc(s.f,r));
  const o={ov:{all:e(ov,ov.outline(null)),berlin:e(ov,ov.outline(id=>id==='berlin')),areas:Object.fromEntries(ov.areas.map(a=>[a.id,e(ov,a.rings)])),lines:ov.lines.map(l=>[reg(l.a)===reg(l.b)?0:1,l.a==='berlin'||l.b==='berlin'?1:0,enc(ov.f,l.p)])},det:{out:{},areas:{},lines:[]}};
  for(const r of['brandenburg','vorpommern'])o.det.out[r]=e(mid,mid.outline(id=>id!=='berlin'&&reg(id)===r));o.det.out.berlin=e(city,city.outline(null));
  for(const x of fs_){const k=x.properties.key,s=x.properties.region==='berlin'?city:land;o.det.out[k]=e(s,s.outline(id=>id===k));const a=x.properties.region==='berlin'?city:mid;o.det.areas[k]=e(a,a.areas.find(a=>a.id===k).rings)}
  for(const[s,t]of[[mid,0],[city,1]])s.lines.forEach(l=>{if(l.a!=='berlin'&&l.b!=='berlin'&&reg(l.a)===reg(l.b))o.det.lines.push([reg(l.a),enc(s.f,l.p)])});
  out[v]=o;console.log(v,Date.now()-T,'ms','ov',ov.f.W+'x'+ov.f.H,'outline',o.ov.all.map(r=>r.length/2).join(' '),'berlin',o.ov.berlin.map(r=>r.length/2).join(' '))}
fs.writeFileSync('land-'+process.argv[2]+'.json',JSON.stringify(out));console.log(Object.entries(out).map(([v,o])=>v+' ov '+Math.round(JSON.stringify(o.ov).length/1024)+' det '+Math.round(JSON.stringify(o.det).length/1024)).join(' | '))}
