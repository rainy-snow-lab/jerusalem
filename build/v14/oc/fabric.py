# Сплошная застройка Старого города: дома с карты дотягиваются до линии переулка и друг до друга, как в жизни.
# Вход: исходные buildings.json и city.json. Номера домов сохраняются (на них ссылается код игры), новые дома дописываются в конец.
import json,math,base64,time,collections,random,sys
import numpy as np,shapely as S,shapely.geometry as G,shapely.ops as O
from shapely.strtree import STRtree
from scipy import ndimage as N
from PIL import Image,ImageDraw
SRC='/root/work/src12/data/';OUT='/root/work/oc/out/';import os;os.makedirs(OUT,exist_ok=True);T0=time.time();R=random.Random(11)
B=json.load(open(SRC+'buildings.json'));C=json.load(open(OUT+'city_src.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w'],C['h']
Y=np.frombuffer(base64.b64decode(json.load(open(OUT+'terrain_full.b64.json'))),'<u2').reshape(H//4+1,W//4+1).astype('f4')/100+600
gyv=lambda p:N.map_coordinates(Y,[(np.asarray(p)[:,1]-Z0)/4,(np.asarray(p)[:,0]-X0)/4],order=1,mode='nearest')
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.3]
rng=lambda r:[(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)]
nm=lambda i:C['names'][i] if i>=0 else ('','','','')
E=[e for e in C['edges'] if e[4] and len(e[6])>=4]
line=lambda p:G.LineString([(p[i],p[i+1]) for i in range(0,len(p),2)])
# ---- что не трогаем и что остаётся открытым
KOT=G.box(528,-48,660,215);OPEN=[KOT,G.Polygon([(-30,-30),(18,-28),(64,-10),(60,34),(20,30),(-20,30)]),            # Стена Плача; площадь у Яффских ворот
 G.Polygon([(176,-178),(204,-178),(204,-147),(176,-147)]),G.box(330,118,372,172),G.box(196,-588,258,-532),      # двор Храма; площадь Хурвы; Дамасские ворота
 G.Polygon([(-2,30),(70,30),(80,100),(20,120),(-10,100)]),G.box(840,-425,872,-385),G.box(296,226,350,300)]
opn=O.unary_union(OPEN)
mount=G.Polygon([(C['mount'][i],C['mount'][i+1]) for i in range(0,len(C['mount']),2)])
cw=O.unary_union([line(p).buffer(3.2) for p in C['cwall']])
# ---- переулки
SM=dict(join_style='mitre',cap_style='flat',mitre_limit=2.2)
LN=[];
for e in E:
    hw=e[3]+(.9 if e[5]==1 else 0);LN.append(line(e[6]).buffer(hw,**SM));LN+= [G.Point(e[6][0],e[6][1]).buffer(hw,quad_segs=3),G.Point(e[6][-2],e[6][-1]).buffer(hw,quad_segs=3)]
lanes=O.unary_union(LN);S.prepare(lanes)
foot=[e for e in E if e[2] not in('service','residential','tertiary','track','unknown')]
near=O.unary_union([line(e[6]).buffer(e[3]+5.2,quad_segs=2) for e in E]);
# ---- дома, которые растут
old=[i for i,b in enumerate(B) if b[6] and not b[7] and b[0] in(0,1,2) and b[3]==0 and len(b[8])>=6]
P={i:G.Polygon(rng(B[i][8]),[rng(h) for h in B[i][10] if len(h)>=6]).buffer(0) for i in range(len(B)) if B[i][6] and len(B[i][8])>=6}
fixed=[i for i in P if i not in set(old) and not B[i][7] and B[i][3]==0 and B[i][0]!=7]
grow=[i for i in old if not KOT.intersects(P[i])]
fixU=O.unary_union([P[i].buffer(.05) for i in fixed]+[P[i].buffer(.05) for i in old if KOT.intersects(P[i])])
print('растут',len(grow),'неподвижны',len(fixed),round(time.time()-T0,1))
pts=[];own=[]
def dens(p,i,q=.8):
    for r in polys(p.buffer(-.08)) or [p]:
        L=r.exterior.length;n=max(8,int(L/q))
        for k in range(n):
            c=r.exterior.interpolate(k*L/n);pts.append((c.x,c.y));own.append(i)
for i in grow:dens(P[i],i)
nf=len(pts)
for i in fixed:dens(P[i],i,1.2)
V=S.voronoi_polygons(S.MultiPoint(pts),extend_to=G.box(-200,-900,1000,560),ordered=True)
cells=collections.defaultdict(list)
for g,i in zip(V.geoms,own):cells[i].append(g)
print('вороной',len(pts),round(time.time()-T0,1))
# застраиваем полосу вдоль переулков (до 7 м от дома) и щели между домами до двух метров
U=O.unary_union([P[i] for i in grow]+[P[i] for i in fixed]);gap=U.buffer(1.3,join_style='mitre').buffer(-1.3,join_style='mitre')
allow=near.intersection(U.buffer(7.5,quad_segs=2)).union(gap).union(U).difference(lanes).difference(opn).difference(cw).difference(mount.buffer(6)).difference(fixU);S.prepare(allow)
new={}
for i in grow:
    bx=P[i].buffer(7.6,quad_segs=2);c=S.union_all(S.buffer(np.array(cells[i],dtype=object),.004,join_style='mitre')).intersection(bx);q=c.intersection(S.clip_by_rect(allow,*[round(v,2) for v in bx.bounds]).buffer(0)).union(P[i].difference(lanes).difference(cw));q=q.buffer(-.3,join_style='mitre').buffer(.3,join_style='mitre')
    k=[s for s in polys(q) if s.area>4]
    if not k:continue
    k.sort(key=lambda s:-s.area);new[i]=k
ids=[(i,j) for i in new for j in range(len(new[i]))];geo=[new[i][j] for i,j in ids]
print('выросли',len(geo),round(time.time()-T0,1))
S0=S.set_precision(geo,.05);S0=S.coverage_simplify(S0,float(os.environ.get("TOL","1.3")))
ok=0;out={}
for (i,j),g in zip(ids,S0):
    g=g.buffer(0);k=polys(g)
    if not k:continue
    g=max(k,key=lambda s:s.area);out[(i,j)]=G.Polygon(g.exterior,[h for h in g.interiors if G.Polygon(h).area>10]);ok+=1
# отрезанные куски: за городской стеной или тонкие и торчащие в пустоте не нужны
WL=O.unary_union([line(p) for p in C['cwall']]);kk=list(out);TT=STRtree([out[q] for q in kk]);drop=[]
for (i,j),g in out.items():
    if not j:continue
    if (i,0) in out and G.LineString([out[(i,0)].representative_point(),g.representative_point()]).crosses(WL):drop.append((i,j));continue
    if g.buffer(-.8).is_empty:
        nb=O.unary_union([out[kk[m]].buffer(.3) for m in TT.query(g.buffer(.4)) if kk[m]!=(i,j)]+[P[i2].buffer(.3) for i2 in fixed if P[i2].distance(g)<.4])
        if g.exterior.difference(nb).length>g.exterior.length*.6:drop.append((i,j))
for q in drop:del out[q]
print('лишних кусков убрано',len(drop))
# ---- пустоты у названных улиц: двор за стеной, если стена соединяет два дома; иначе остаётся открытым
allB=[g for g in out.values()]+[P[i] for i in fixed]+[P[i] for i in old if KOT.intersects(P[i])];BT=STRtree(allB)
solid=O.unary_union([g.buffer(.25) for g in allB]);S.prepare(solid);infl=[];lost=0
hold=O.unary_union([opn,cw.buffer(1.5),mount.buffer(6)]+[l for l in LN]);S.prepare(hold)
for e in foot:
    if e[5]:continue
    for s in(1,-1):
        o=line(e[6]).offset_curve(s*(e[3]+.32),join_style='mitre')
        if o.is_empty:continue
        o=o.difference(solid).difference(hold)
        for q in getattr(o,'geoms',[o]):
            if q.geom_type!='LineString' or q.length<.5:continue
            c=[G.Point(q.coords[0]),G.Point(q.coords[-1])];t=[len(BT.query(x.buffer(1.1),predicate='intersects'))>0 for x in c];d=len(BT.query(q.interpolate(.5,normalized=True).buffer(16),predicate='intersects'))>0
            if (all(t) and q.length<46) or (any(t) and d and q.length<14):infl.append((q.simplify(.15),nm(e[7])[1]))
            else:lost+=q.length
print('стены дворов',len(infl),round(sum(q.length for q,_ in infl)),'м, открыто',round(lost),'м; раньше стен было',round(sum(line(p).length for h,p in C['infill'])),'м')
# ---- запись домов
AT=STRtree([line(e[6]) for e in E])
SOUKE=('David Street','Suq','Khan','Beit HaBad','Al Wadi','Al-Wad','Silsileh','Cotton','Christian Quarter','Aftimos','Muristan','Attarin','Damascus Gate','Dolorosa','Casa Nova','Saint Mark','Cardo','Jewish Quarter','Tiferet Israel','Saint George','Chain','Saint Francis','Khanqa','Omar')
SOUK=('דוד','שוק','سوق','الوادي','السلسلة','היהודים','הקארדו','הנוצרים')
NB=[list(b) for b in B];full=dict((i,P[i]) for i in P if i not in new);hgt={i:B[i][1] for i in P}
rec=[]
for (i,j),g in out.items():
    if j:
        a=g.area;NB.append(list(B[i]));k=len(NB)-1;NB[k][1]=round(min(B[i][1],3.2+R.random()*3.4+(3.2 if a>45 else 0)),1);NB[k][2]=0;NB[k]=NB[k][:12]
    else:k=i
    full[k]=g;rec.append(k)
BK=list(full);BP=[full[k] for k in BK];BT=STRtree(BP)
def h(b):return b[1]
for k in rec:
    g=G.polygon.orient(full[k],-1);r=list(g.exterior.coords)[:-1];b=NB[k];y=gyv(r);b[4]=round(float(y.min()),1);b[5]=round(float(y.max()),1);b[8]=[round(v*10) for c in r for v in c];b[10]=[[round(v*10) for c in list(q.coords)[:-1] for v in c] for q in g.interiors];b[11]=-1
    a,c=r[0],r[1];l=math.hypot(c[0]-a[0],c[1]-a[1]) or 1;sg=-1 if g.contains(G.Point((a[0]+c[0])/2+(c[1]-a[1])/l*.05,(a[1]+c[1])/2-(c[0]-a[0])/l*.05)) else 1;b[11]=sg;f=[]
    for q in range(len(r)):
        a=r[q];c=r[(q+1)%len(r)];dx,dz=c[0]-a[0],c[1]-a[1];l=math.hypot(dx,dz)
        if l<.3:f.append(0);continue
        nx,nz=dz/l*sg,-dx/l*sg;bl=0
        for t in(.15,.5,.85):
            p=G.Point(a[0]+dx*t+nx*.6,a[1]+dz*t+nz*.6)
            for m in BT.query(p,predicate='intersects'):
                o=NB[BK[m]]
                if BK[m]!=k and o[0]!=7 and o[3]==0 and o[1]>b[1]*.6:bl+=1;break
        if bl>=2:f.append(0);continue
        p=G.Point(a[0]+dx*.5+nx*4,a[1]+dz*.5+nz*4);v=1
        for m in AT.query(p.buffer(4.5)):
            e=E[m];d=line(e[6]).distance(p)
            if d<4.5:
                v=max(v,2);n=nm(e[7])
                if e[2]!='steps' and (any(s in n[0] for s in SOUK) or any(s in n[1] for s in SOUKE)):v=4
        f.append(v)
    b[9]=''.join(map(str,f))
# ---- лавки с карты переезжают на новый фасад
mv=0;keep=[];occ=collections.defaultdict(list);rs=set(rec)
for s in C['shops']:
    if s[0] not in P or not B[s[0]][6] or s[0] not in new:keep.append(s);continue
    r=rng(B[s[0]][8]);a,c=r[s[1]],r[(s[1]+1)%len(r)];l=math.hypot(c[0]-a[0],c[1]-a[1]) or 1;p=G.Point(a[0]+(c[0]-a[0])*s[2]/l,a[1]+(c[1]-a[1])*s[2]/l);best=None
    for m in BT.query(p.buffer(9)):
        k=BK[m]
        if k not in rs:continue
        q=rng(NB[k][8])
        for i,f in enumerate(NB[k][9]):
            if f<'2':continue
            z=G.LineString([q[i],q[(i+1)%len(q)]])
            if z.length<3:continue
            d=z.distance(p)-(4 if k==s[0] else 0)-(3 if f>='3' else 0)
            if best is None or d<best[0]:best=(d,k,i,z.project(p),z.length)
    if best:
        _,k,i,t,l=best;t=min(max(t,1.6),l-1.6)
        if any(abs(t-o)<3 for o in occ[(k,i)]):continue
        occ[(k,i)].append(t);keep.append([k,i,round(t,1)]+s[3:]);mv+=1
print('лавок',len(C['shops']),'->',len(keep),'переехало',mv)
C['shops']=keep;C['infill']=[[round(R.uniform(2.6,4.4),1),[round(v,1) for c in q.coords for v in c]] for q,n in infl]
print('домов',len(B),'->',len(NB),'рёбер',sum(len(b[9]) for b in B if b[6]),'->',sum(len(b[9]) for b in NB if b[6]),'виды',collections.Counter(c for k in rec for c in NB[k][9]),round(time.time()-T0,1))
json.dump(NB,open(OUT+'buildings.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(C,open(OUT+'city.json','w'),ensure_ascii=False,separators=(',',':'))
# ---- карта для проверки
K=3;x0,z0,x1,z1=-60,-660,960,500;im=Image.new('RGB',((x1-x0)*K,(z1-z0)*K),(255,255,255));D=ImageDraw.Draw(im);T=lambda c:((c[0]-x0)*K,(c[1]-z0)*K)
for e in E:D.line([T(c) for c in line(e[6]).coords],fill=(250,225,150) if not e[5] else (255,120,255),width=max(1,int(e[3]*2*K)))
for b in NB:
    if not b[6]:continue
    r=rng(b[8]);D.polygon([T(c) for c in r],fill=[(150,150,215),(215,150,100),(120,180,120),(90,90,90),(210,90,90),(170,90,170),(90,170,170),(0,235,0),(120,120,0)][b[0]] if not b[3] else (0,235,0),outline=(40,40,60))
    for i,f in enumerate(b[9]):
        if f in'234':D.line([T(r[i]),T(r[(i+1)%len(r)])],fill=(230,0,0) if f=='4' else (0,60,255),width=2)
for h_,p in C['infill']:D.line([T(c) for c in line(p).coords],fill=(255,0,200),width=4)
im.save('/tmp/fab.png')
