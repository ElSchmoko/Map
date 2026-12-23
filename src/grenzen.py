"""Draws the borders of draft A (constant GEO in app.js): few closed, softened shapes that share their lines.
Needs numpy, scipy, pillow.   python grenzen.py in.json geo.js
in.json, taken from BX_DATA: {"pol": [{"key","region","name","polys"}], "pf": [the same], "bistum": [polygons]}
Order of the polygons in "bistum" (see land): 0 mainland, 2 Usedom, 5-12 Ruegen and its neighbours. If the data changes, check these numbers."""
import json, math, sys, numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
IN=json.load(open(sys.argv[1]));LAT0=52.9;K=111.32*math.cos(math.radians(LAT0))
def fw(lon,lat): return lon*K, -math.degrees(math.log(math.tan(math.pi/4+math.radians(lat)/2)))*K
def bw(x,y): return x/K, math.degrees(2*math.atan(math.exp(-math.radians(y/K)))-math.pi/2)
class Grid:
    def __init__(s,bb,g,pad): 
        x0,y1=fw(bb[0],bb[1]);x1,y0=fw(bb[2],bb[3]);s.g=g;s.x0=x0-pad;s.y0=y0-pad;s.w=int((x1-x0+2*pad)/g)+1;s.h=int((y1-y0+2*pad)/g)+1
    def ras(s,polys):
        im=Image.new('1',(s.w,s.h));d=ImageDraw.Draw(im)
        for p in polys:
            t=Image.new('1',(s.w,s.h));dd=ImageDraw.Draw(t)
            for i,r in enumerate(p):
                q=[((a-s.x0)/s.g-.5,(b-s.y0)/s.g-.5) for a,b in (fw(*c) for c in r)]
                if len(q)>2: dd.polygon(q,fill=0 if i else 1)
            im=Image.fromarray(np.asarray(im)|np.asarray(t))
        return np.asarray(im).copy()
dt=nd.distance_transform_edt
def dil(m,r): return dt(~m)<=r
def ero(m,r): return dt(m)>r
def close(m,r):
    p=int(r)+3; q=np.pad(m,p); q=ero(dil(q,r),r); return q[p:-p,p:-p]|m
def opn(m,r): return dil(ero(m,r),r)&m
def soft(m,s): return nd.gaussian_filter(m.astype(np.float32),s)>.5
def keep_big(m,a):
    l,n=nd.label(m); sz=nd.sum(m,l,range(1,n+1)); return np.isin(l,[i+1 for i,v in enumerate(sz) if v>a])
def fill(m,a):
    l,n=nd.label(~m); sz=nd.sum(~m,l,range(1,n+1)); return m|np.isin(l,[i+1 for i,v in enumerate(sz) if v<a and i+1!=l[0,0]])
def land(G,cl,op,sm,gap):
    b=IN['bistum'];g=G.g;main=[b[0]];rueg=[b[i] for i in (5,7,12,6,8,10,11)];hid=[b[9]];use=[b[2]]
    out=[]
    for polys,c in ((main,cl),(rueg,cl),(use,cl)):
        polys=[[p[0]] for p in polys]
        m=close(G.ras(polys),c/g); m=fill(m,1e9 if polys is not main and len(polys[0][0])<3000 else 60/g/g); m=opn(m,(op*1.9 if len(polys)==1 and len(polys[0][0])<3000 else op)/g); m=soft(m,sm/g); out.append(keep_big(m,20/g/g))
    for it in range(2):
        for i in range(3):
            o=np.zeros_like(out[0]); 
            for j in range(3):
                if j!=i:o|=out[j]
            d=dt(~o)*g; share=(gap*.5) if it==0 else gap
            out[i]=out[i]&~(d<(share if i else (gap*.3 if it==0 else 0)))
        out=[keep_big(soft(m,sm*.6/g),20/g/g) for m in out]
    return out[0]|out[1]|out[2]
def labels(G,fs,mask,sm):
    lab=np.zeros((G.h,G.w),np.int32)
    for i,f in enumerate(fs): 
        m=G.ras(f['polys']); lab[m&(lab==0)]=i+1
    big=np.zeros_like(lab)
    for i in range(len(fs)):  # stray pieces give way to their neighbours
        m=lab==i+1; l,n=nd.label(m)
        if n>1: sz=nd.sum(m,l,range(1,n+1)); m=np.isin(l,[k+1 for k,v in enumerate(sz) if v>max(sz)*.12])
        big[m]=i+1
    idx=dt(big==0,return_distances=False,return_indices=True); lab=big[idx[0],idx[1]]
    lab=np.where(mask,lab,0)
    best=np.zeros(lab.shape,np.float32);res=lab.copy();s=sm/G.g;p=int(4*s)+2
    for i in range(1,len(fs)+1):
        ys,xs=np.where(lab==i)
        if not len(ys): print('leer',fs[i-1]['name']);continue
        a,b,c,d=max(0,ys.min()-p),ys.max()+p,max(0,xs.min()-p),xs.max()+p; sl=(slice(a,b),slice(c,d))
        f=nd.gaussian_filter((lab[sl]==i).astype(np.float32),s); up=f>best[sl]; best[sl]=np.where(up,f,best[sl]); res[sl]=np.where(up,i,res[sl])
    res=np.where(mask,res,0);big=res.copy()   # crumbs left by the smoothing go to their neighbours
    for i in range(1,len(fs)+1):
        l,n=nd.label(res==i)
        if n>1:
            sz=nd.sum(res==i,l,range(1,n+1)); big[np.isin(l,[k+1 for k,v in enumerate(sz) if v<=max(sz)*.12])]=-1
    if (big<0).any(): idx=dt(big<=0,return_distances=False,return_indices=True); res=np.where(big<0,big[idx[0],idx[1]],res)
    return res
def arcs(lab):
    L=np.pad(lab,1);H,W=L.shape;nb={}
    def add(a,b): nb.setdefault(a,[]).append(b);nb.setdefault(b,[]).append(a)
    ys,xs=np.where(L[:,:-1]!=L[:,1:])
    for y,x in zip(ys.tolist(),xs.tolist()): add((x+1,y),(x+1,y+1))
    ys,xs=np.where(L[:-1,:]!=L[1:,:])
    for y,x in zip(ys.tolist(),xs.tolist()): add((x,y+1),(x+1,y+1))
    seen=set();out=[]
    e=lambda a,b:(a,b) if a<b else (b,a)
    def side(a,b):   # left and right label of the edge a->b
        (x,y),(u,v)=a,b
        if u==x: r=(L[min(y,v)][x-1],L[min(y,v)][x]); return (r[1],r[0]) if v>y else r      # going down (y grows): left is east
        r=(L[y-1][min(x,u)],L[y][min(x,u)]); return r if u>x else (r[1],r[0])
    def walk(a,b):
        line=[a,b];seen.add(e(a,b))
        while len(nb[b])==2 and b!=line[0]:
            c=nb[b][0] if nb[b][0]!=a else nb[b][1]; 
            if e(b,c) in seen:break
            seen.add(e(b,c));line.append(c);a,b=b,c
        out.append((line,)+tuple(int(v) for v in side(line[0],line[1])))
    for a in nb:
        if len(nb[a])!=2:
            for b in nb[a]:
                if e(a,b) not in seen: walk(a,b)
    for a in nb:
        for b in nb[a]:
            if e(a,b) not in seen: walk(a,b)
    return out
def smooth(line,s):
    p=np.array(line,float);closed=np.allclose(line[0],line[-1])
    if closed:
        q=p[:-1]; 
        if len(q)<8:return p
        s=min(s,len(q)/8);r=nd.gaussian_filter1d(q,s,axis=0,mode='wrap');return np.vstack([r,r[:1]])
    n=len(p);s=min(s,n/6)
    if n<4:return p
    # odd reflection about the end points keeps them in place
    k=min(n-1,int(4*s)+1);q=np.vstack([2*p[0]-p[k:0:-1],p,2*p[-1]-p[-2:-k-2:-1]]);r=nd.gaussian_filter1d(q,s,axis=0,mode='nearest')[k:k+n];r[0]=p[0];r[-1]=p[-1];return r
def dp(p,tol):
    keep=np.zeros(len(p),bool);keep[0]=keep[-1]=True;st=[(0,len(p)-1)]
    if np.allclose(p[0],p[-1]): m=len(p)//2;keep[m]=True;st=[(0,m),(m,len(p)-1)]
    while st:
        a,b=st.pop()
        if b<=a+1:continue
        s,t=p[a],p[b];d=t-s;L=d@d;q=p[a+1:b]-s;u=np.clip(q@d/L,0,1) if L else np.zeros(len(q));e=np.hypot(*(q-u[:,None]*d).T);i=int(e.argmax())
        if e[i]>tol:keep[a+1+i]=True;st+=[(a,a+1+i),(a+1+i,b)]
    return p[keep]
def chains(L):   # arcs of one class -> chains through nodes where just two of them meet
    at={}
    for i,(ln,_,_) in enumerate(L):
        at.setdefault(ln[0],[]).append((i,0));
        at.setdefault(ln[-1],[]).append((i,1))
    return at
def build(G,fs,mask,labsm,arcsm,tol):
    lab=labels(G,fs,mask,labsm);raw=arcs(lab);reg=[None]+[f['region'] for f in fs]
    cls=[0 if not(l and r) else 1 if reg[l]!=reg[r] else 2 for _,l,r in raw]
    pos={};res=[None]*len(raw)
    for k in (0,1,2):
        ids=[i for i,c in enumerate(cls) if c==k];at={}
        for i in ids:
            for e in (0,-1): at.setdefault(raw[i][0][e],[]).append((i,e))
        used=set()
        def go(i,e):  # follow from arc i leaving at end e
            ch=[(i,e==-1)];used.add(i);n=raw[i][0][e]
            while k<2 and n not in pos and len(at[n])==2:
                j=[q for q in at[n] if q[0] not in used]
                if not j:break
                j,e2=j[0];used.add(j);ch.append((j,e2==0));n=raw[j][0][-1 if e2==0 else 0]
            return ch
        order=[i for i in ids if any(n in pos or len(at[n])!=2 for n in (raw[i][0][0],raw[i][0][-1]))]+ids
        for i in order:
            if i in used:continue
            s0=raw[i][0][0];fwd=not(s0 not in pos and len(at[s0])==2) if k<2 else True
            ch=go(i,-1 if fwd or (raw[i][0][-1] not in pos and len(at[raw[i][0][-1]])==2) else 0)
            pts=[];cut=[]
            for j,f in ch:
                ln=raw[j][0] if f else raw[j][0][::-1];st=len(pts)-(1 if pts else 0);pts=pts+(ln[1:] if pts else ln);cut.append((j,f,st,len(pts)))
            q=np.array(pts,float);closed=pts[0]==pts[-1]
            d0=np.array(pos[pts[0]])-q[0] if pts[0] in pos else 0*q[0];d1=np.array(pos[pts[-1]])-q[-1] if pts[-1] in pos else 0*q[0]
            if not closed or pts[0] in pos:   # let the ends slide to where the stronger line went
                t=np.linspace(0,1,len(q))[:,None];w=np.exp(-np.arange(len(q))/(3*arcsm/G.g+1))[:,None];q=q+d0*w+d1*w[::-1]
            z=smooth([tuple(x) for x in q],arcsm/G.g)
            for j,f,a,b in cut:
                seg=z[a:b];pos.setdefault(raw[j][0][0 if f else -1],tuple(seg[0]));pos.setdefault(raw[j][0][-1 if f else 0],tuple(seg[-1]));res[j]=seg if f else seg[::-1]
    A=[]
    for (ln,l,r),p in zip(raw,res):
        p=dp(p,tol/G.g);c=[bw(G.x0+(x-1)*G.g,G.y0+(y-1)*G.g) for x,y in p]
        A.append([l-1,r-1,[[round(a*1e4),round(b*1e4)] for a,b in c]])
    return dict(keys=[f['key'] for f in fs],arcs=A)

BB=[11.2687,51.8597,14.6397,54.6844];out={}
cl,op,sm,gap=1.7,.8,1.2,3.0   # km: bays closed, tongues cut, softness, gap to the islands
G=Grid(BB,.25,8);m=land(G,cl,op,sm,gap)
for v in ('pol','pf'): out['ov-'+v]=build(G,IN[v],m,1.6,1.2,.06)
cl,op,sm,gap=1.7,.75,1.0,2.2
G=Grid(BB,.12,5);m=land(G,cl,op,sm,gap)
for v in ('pol','pf'): out['rg-'+v]=build(G,IN[v],m,.8,.8,.035)
for v in ('pol','pf'):
    fs=[f for f in IN[v] if f['region']=='berlin'];xs=[c for f in fs for p in f['polys'] for c in p[0]]
    G=Grid([min(c[0] for c in xs),min(c[1] for c in xs),max(c[0] for c in xs),max(c[1] for c in xs)],.03,2)
    m=np.zeros((G.h,G.w),bool)
    for f in fs:m|=G.ras(f['polys'])
    m=keep_big(soft(opn(close(m,.25/G.g),.12/G.g),.28/G.g),1/G.g/G.g);out['be-'+v]=build(G,fs,m,.2,.16,.008)
# compact form: per set the area keys, then arcs [left,right,x,y,dx,dy,...] in 1/10000 degree
o={}
for k,v in out.items():
    A=[]
    for l,r,c in v['arcs']:
        q=[l,r,c[0][0],c[0][1]]
        for a,b in zip(c,c[1:]):
            if a!=b:q+=[b[0]-a[0],b[1]-a[1]]
        if len(q)>4:A.append(q)
    o[k]=[v['keys'],A]
open(sys.argv[2],'w').write('const GEO = '+json.dumps(o,separators=(',',':'))+';\n')
