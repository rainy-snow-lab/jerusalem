import sys;sys.path.insert(0,'/root/work/scripts')
from geo import *
from dem import win
import numpy as np,json,random,time,collections,struct
from scipy import ndimage as N
from shapely.strtree import STRtree
from shapely.prepared import prep
from PIL import Image,ImageDraw
R=random.Random(7);T0=time.time()
X0,Z0,W,H=-1600,-1200,2560,1920
OUT='/root/work/game/data/';import os;os.makedirs(OUT,exist_ok=True)
box=G.box(X0+4,Z0+4,X0+W-4,Z0+H-4)
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.5]
flags=lambda r:[f for x in (r['road_flags'] or []) for f in x['values']]
lvl=lambda r:[x['value'] for x in(r['level_rules']or[])]
seg=[r for r in L('segment') if r['g'].intersects(box)]
infra=[r for r in L('infrastructure') if r['g'].intersects(box)]
lu=[r for r in L('land_use') if r['g'].intersects(box)]
land=[r for r in L('land') if r['g'].intersects(box)]
# ---- old city polygon
wl=[r['g'] for r in infra if r['class']=='city_wall']
old=G.Polygon([(-200,-268),(-17,21),(-17,430),(275,430),(275,418),(420,375),(545,215),(762,185),(762,116),(924,95),(924,69),(877,-399),(868,-470),(860,-782),(520,-782),(400,-690),(242,-550)]) 
hull=O.unary_union(wl).convex_hull
# precise ring from wall coords: use wall lines buffered boundary fill
ring=O.unary_union([w.buffer(6) for w in wl]); 
holes=[G.Polygon(i) for q in polys(ring) for i in q.interiors]
if holes: 
    big=max(holes,key=lambda h:h.area)
    if big.area>5e5: old=big.buffer(5)
print('old area',old.area, len(holes))
oldp=prep(old)
mount=G.Polygon([(572,-392),(636,-384),(760,-376),(868,-392),(908,69),(758,92),(650,92),(641,31),(618,-60),(600,-170)])
# ---- terrain 4m
gx=np.arange(X0,X0+W+1,4.);gz=np.arange(Z0,Z0+H+1,4.)
A,T=win(-2100,-1700,1500,1300)
op=N.gaussian_filter(N.grey_opening(A,size=(4,4)),.9)
XX,ZZ=np.meshgrid(gx,gz);lo=XX/KX+LON0;la=-ZZ/KY+LAT0
c=(lo-T.c)/T.a-.5;r=(la-T.f)/T.e-.5
Y=N.map_coordinates(op,[r,c],order=3);DSM=N.map_coordinates(A,[r,c],order=1)
Y=N.gaussian_filter(Y,3)
def mask4(poly,buf=0):
    im=Image.new('L',(len(gx),len(gz)));d=ImageDraw.Draw(im)
    for q in polys(poly.buffer(buf)): d.polygon([((x-X0)/4,(z-Z0)/4) for x,z in q.exterior.coords],fill=1)
    return np.array(im)>0
def flat(poly,y,blend):
    global Y
    m=mask4(poly);d=N.distance_transform_edt(~m)*4;k=np.clip(1-d/blend,0,1);k=k*k*(3-2*k);Y=Y*(1-k)+y*k
KP=G.Polygon([(566,-22),(624,-40),(647,40),(600,60),(585,62),(560,20)])   # prayer area + plaza
flat(G.Polygon([(530,-20),(566,-22),(585,62),(600,140),(560,150),(535,60)]),731,60)
flat(KP,728.6,26)
mm=mask4(mount,2);Y=np.where(mm,np.minimum(Y,731),Y)
Yb=np.round((Y-600)*100).astype('<u2');Yb.tofile(OUT+'terrain.bin')
def gy(x,z):
    return N.map_coordinates(Y,[[(z-Z0)/4],[(x-X0)/4]],order=1,mode='nearest')[0]
def gyv(p): p=np.asarray(p);return N.map_coordinates(Y,[(p[:,1]-Z0)/4,(p[:,0]-X0)/4],order=1,mode='nearest')
# ---- far terrain (100 m grid, 12km)
FX=np.arange(-7000,7001,100.);FZ=np.arange(-7000,7001,100.)
import rasterio
A2,T2=win(-7600,-7600,7600,7600);fx,fz=np.meshgrid(FX,FZ);lo=fx/KX+LON0;la=-fz/KY+LAT0
F=N.map_coordinates(N.gaussian_filter(A2,1),[(la-T2.f)/T2.e-.5,(lo-T2.c)/T2.a-.5],order=1,mode='nearest')
print('far',A2.shape,F.min(),F.max(),F[70,-1])
np.round((F-0)*10+5000).astype('<u2').tofile(OUT+'far.bin')
# ---- ways
NAR={'footway':1.5,'steps':1.5,'path':1.2,'pedestrian':2.2,'residential':3,'living_street':2.6,'service':2.2,'tertiary':4.2,'secondary':6,'trunk':7,'unclassified':3,'unknown':2,'track':1.8,'cycleway':1.4}
ways=[];namesT=[];nid={}
def nameid(r):
    n=names(r)
    if not n.get('_'): return -1
    t=(n.get('he') or n['_'],n.get('en') or '',n.get('ar') or '',n.get('ru') or '')
    if t not in nid: nid[t]=len(namesT);namesT.append(t)
    return nid[t]
def allcov(r): return 'is_tunnel' in flags(r) or 'is_covered' in flags(r)
VA={'היהודים','הקארדו','الوادي','שוק הכותנה','السلسلة','אררט','חב"ד'}
jaffa=None
for r in seg:
    if r['subtype']!='road' or 'is_under_construction' in flags(r): continue
    k=r['class'];g=r['g'];n=nm(r)
    if g.geom_type!='LineString' or g.length<.8: continue
    c=g.interpolate(.5,normalized=True);inold=oldp.contains(c)
    tun=allcov(r);lv=lvl(r);cov=0
    if tun:
        if k=='pedestrian' and n in VA: cov=1
        elif -1 in lv or -2 in lv or -3 in lv: continue
        elif g.length>60:
            if k!='pedestrian': continue
        else: cov=2
    elif lv and min(lv)<0 and not (inold and k=='pedestrian' and n in('דוד','הנוצרים')): continue
    if mount.contains(c): continue
    hw=NAR.get(k,2)
    if inold and k in('pedestrian','residential','service','living_street'): hw=2.0 if k=='pedestrian' else 1.9
    if inold and k in('footway','steps','path'): hw=1.3
    if not inold and k=='pedestrian': hw=4 if (n and ('יפו' in n or 'בן יהודה' in n or 'ממילא' in str(names(r)))) else 2.6
    ways.append(dict(g=g,k=k,n=nameid(r),nm=n,hw=hw,cov=cov,old=inold,br='is_bridge' in flags(r)))
print('ways',len(ways),collections.Counter(w['cov'] for w in ways),time.time()-T0)
# ---- buildings
raw=[];
for r in L('building'):
    if not r['g'].intersects(box) or r['is_underground']: continue
    for p in polys(r['g'].buffer(0)):
        if box.contains(p): raw.append((r,p))
print('b',len(raw))
walkable=[w for w in ways if w['k'] in('pedestrian','steps','footway','path','residential','living_street') and not w['br']]
WT=STRtree([w['g'] for w in walkable])
TH={ # name(en/primary) -> (height,style,roof)
'City Tower':(85,'tower',0),'בניין כלל':(62,'modern',0),'Seidof Tower':(85,'tower',0),'מגדל הדוידקה':(90,'tower',0),
'King David Hotel':(26,'mandate',0),'YMCA':(16,'mandate',0),'Notre Dame of Jerusalem Center (Pontifical)':(24,'mandate',0),
'Generali Building':(20,'mandate',0),'Jerusalem City Hall':(25,'modern',0),'Church of the Holy Sepulchre':(13,'church',0),
'Lutheran Church of the Redeemer':(16,'church',1),'Hurva Synagogue':(16,'church',0),'Tower of David':(9,'fort',0),'Damascus Gate':(16,'fort',0),
'Mamila Mall':(9,'mandate',0),'Mamilla Mall':(10,'mandate',0),'Merkaz Klal':(14,'modern',0),'Machane Yehuda Market':(5.2,'market',0),'Jerusalem Tower':(58,'tower',0),
'The Holy Trinity Cathedral':(13,'church',0),'Museum of Tolerance Jerusalem':(18,'modern',0),'Saint Saviours Church':(18,'church',1),
'Waldorf Astoria Jerusalem':(26,'mandate',0),'David Citadel Hotel':(24,'modern',0),"Abbey of the Dormition":(22,'church',0),'Tiferet Yisrael Synagogue':(18,'church',0),
'Great Synagogue':(26,'modern',0),'Austrian Hospice of the Holy Family':(13,'mandate',0)}
SKIP={'Dome of the Rock','Western Wall','Al-Aqsa Mosque','Dome of the Chain'}
B=[];marks={}
STY={'old':0,'mandate':1,'modern':2,'tower':3,'church':4,'fort':5,'market':6,'canopy':7,'mount':8,'wall':9}
for r,p in raw:
    n=names(r);en=n.get('en') or n.get('_') or '';c=p.centroid;h=None;roof=0
    if en in SKIP: marks[en]=[list(p.simplify(.2).exterior.coords)];continue
    inold=oldp.contains(c);inm=mount.buffer(6).contains(c)
    ds=N.map_coordinates(DSM-Y,[[(c.y-Z0)/4],[(c.x-X0)/4]],order=1)[0]
    rnd=R.random()
    if en in TH: h,st,roof=TH[en]
    elif r['class']=='roof': st='canopy';h=4.6
    elif inm: st='mount';h=r['height'] or 7
    elif r['height'] and r['height']>4: h=r['height'];st='tower' if h>45 else('modern' if h>16 else 'mandate')
    elif r['num_floors']: h=r['num_floors']*3.3+1;st='tower' if h>45 else('modern' if r['num_floors']>4 else 'mandate')
    elif r['class'] in('church','cathedral','mosque') : st='church';h=9+min(6,p.area/200)
    elif inold:
        st='old';fl=2+(rnd>.45)+(rnd>.9);h=fl*3.4+R.uniform(.3,1.4)
        if p.area<40: h=min(h,R.uniform(4,7.5))
    else:
        a=p.area;fl=2+(rnd>.3)+(rnd>.7);st='mandate'
        if a>350: fl+=1
        if a>900: fl+=1
        if ds>9: fl=max(fl,round(ds/2.9)); 
        fl=min(fl,9)
        if a<45: fl=1+(rnd>.6)
        # modern share grows away from the historic centre
        if (a>500 and rnd>.35) or rnd<.22 or fl>5: st='modern'
        h=fl*3.4+R.uniform(.5,1.2)
    if inold and h>18 and en not in TH: h=15
    if r['roof_shape'] in('hipped','pyramidal') and st in('mandate','church') and p.area<700 and r['sources'][0]['dataset']=='OpenStreetMap': roof=1
    if roof==0 and st=='old' and R.random()<.22 and p.area>40: roof=2 # dome
    if st=='church' and roof==0: roof=2
    B.append(dict(p=p,h=h,st=st,roof=roof,en=en,he=n.get('he') or n.get('_') or '',minh=0,old=inold,mt=inm))
# carve ways out of buildings
out=[]
for b in B:
    p=b['p']
    if b['st'] in('canopy','mount') : out.append(b);continue
    cut=[];over=[]
    for i in WT.query(p.buffer(3)):
        w=walkable[i]
        if not w['g'].intersects(p.buffer(w['hw']*.8)): continue
        inter=w['g'].intersection(p)
        L_=inter.length
        if w['k'] in('footway','path') and L_>45 and not w['cov']: continue
        if (not b['old']) and w['k']=='footway' and L_>25: continue
        bf=w['g'].buffer(w['hw'],cap_style=2,join_style=2)
        cut.append(bf)
        if w['cov']==2 and L_>2: over.append(bf)
        elif w['cov']==0 and b['old'] and 2<L_<16 and b['st']=='old': over.append(bf)
    if cut:
        q=p.difference(O.unary_union(cut).buffer(.01))
        keep=[s for s in polys(q.buffer(-.15).buffer(.15,join_style=2)) if s.area>6]
        for s in keep: out.append({**b,'p':s})
        if over:
            for s in polys(p.intersection(O.unary_union(over)).buffer(-.2).buffer(.5,join_style=2)):
                if s.area>4: out.append({**b,'p':s,'minh':4.3,'h':max(b['h']*R.uniform(.7,.95),7.6),'roof':0})
    else: out.append(b)
B=out;print('after carve',len(B),time.time()-T0)
F2=[]
for b in B:
    p=b['p'].simplify(.12)
    p=G.polygon.orient(p,-1)  # in x,z(down) coordinates: exterior runs so that outward normal is consistent
    if p.area<5 or p.geom_type!='Polygon': continue
    cs=list(p.exterior.coords)[:-1]
    b['ring']=[(x,z) for x,z in cs];b['p']=p;b['holes']=[list(i.coords)[:-1] for i in p.interiors if G.Polygon(i).area>9]
    gs=gyv(cs);b['y0']=float(gs.min());b['y1']=float(gs.max())
    F2.append(b)
B=F2;BT=STRtree([b['p'] for b in B])
# city walls as list
CW=[]
for r in infra:
    if r['class']=='city_wall' and r['g'].length>12: 
        c=r['g'].interpolate(.5,normalized=True)
        CW.append([(x,z) for x,z in r['g'].simplify(.4).coords])
# ---- edge flags: 0 party/hidden 1 plain 2 street 3 commercial 4 souk
allw=[w for w in ways if w['k']!='service' or w['old']]
AT=STRtree([w['g'] for w in allw])
COM=('יפו','בן יהודה','המלך ג','אגריפס','מחנה יהודה','עץ חיים','הלל','שמאי','יואל משה סלומון','יוסף ריבלין','לונץ','דורות ראשונים','ממילא','שדרות ממילא','נחלת שבעה','שלומציון','הנביאים','ינאי')
SOUKE=('David Street','Suq','Khan','Beit HaBad','Al Wadi','Al-Wad','Silsileh','Cotton','Christian Quarter','Aftimos','Muristan','Attarin','hamin','Damascus Gate','Dolorosa','Casa Nova','Saint Mark','Cardo','Jewish Quarter','Tiferet Israel','Saint George','Chain','Saint Francis','Khanqa','Omar')
SOUK=('דוד','שוק','سوق','الوادي','السلسلة','היהודים','הקארדו','קארדו','הנוצרים','أفتيموس','حارة النصارى','עומר','الواد','دباغة','מוריסטאן','אפטימוס','רובע','עקבת אל','ח\'אן א-זית','بيت حبد','בית הב"ד','بيت הבד')
def kindname(n,inold,en=''):
    if not n: return 0
    if inold: return any(s in n for s in SOUK) or any(s in en for s in SOUKE)
    return any(s in n for s in COM)
oldnames=collections.Counter(w['nm'] for w in ways if w['old']);print(oldnames.most_common(80))
for b in B:
    r=b['ring'];fl=[]
    for i in range(len(r)):
        a=r[i];c=r[(i+1)%len(r)];dx,dz=c[0]-a[0],c[1]-a[1];l=math.hypot(dx,dz)
        if l<.3: fl.append(0);continue
        nx,nz=dz/l,-dx/l  # outward guess, verify
        m=((a[0]+c[0])/2+nx*.3,(a[1]+c[1])/2+nz*.3)
        if i==0 or b.get('sg') is None:
            b['sg']=-1 if b['p'].contains(G.Point((a[0]+c[0])/2+nx*.05,(a[1]+c[1])/2+nz*.05)) else 1
        nx*=b['sg'];nz*=b['sg'];blk=0
        for t in(.15,.5,.85):
            q=G.Point(a[0]+dx*t+nx*.7,a[1]+dz*t+nz*.7)
            for j in BT.query(q):
                o=B[j]
                if o is not b and o['st']!='canopy' and o['p'].contains(q) and o['h']>b['h']*.6 and o['minh']==0: blk+=1;break
        if blk>=2: fl.append(0);continue
        q=G.Point(a[0]+dx*.5+nx*4,a[1]+dz*.5+nz*4);f=1
        reach=9 if not b['old'] else 4.5
        for j in AT.query(q.buffer(reach)):
            w=allw[j];d=w['g'].distance(q)
            if d<reach:
                f=max(f,2)
                if kindname(w['nm'],w['old'],namesT[w['n']][1] if w['n']>=0 else '') and w['k']!='steps' : f=max(f,4 if w['old'] else 3)
        if b['st'] in('market',): f=4
        fl.append(f)
    b['fl']=fl
print('edges',collections.Counter(f for b in B for f in b['fl']),time.time()-T0)
# ---- shops from places
CAT={'restaurant':'food','casual_eatery':'food','fast_food_restaurant':'food','bar':'bar','cafe':'cafe','coffee_shop':'cafe','fashion_and_apparel_store':'wear','food_and_beverage_store':'grocery','shopping':'gift','flowers_and_gifts_store':'gift','electronics_store':'tech','art_gallery':'art','pharmacy_and_drug_store':'pharm','books_music_and_video_store':'book','hotel':'hotel','lodging':'hotel','personal_or_beauty_service':'beauty','bank_or_credit_union':'bank','arts_crafts_and_hobby_store':'art','vision_or_eye_care_clinic':'optic','specialty_store':'gift','personal_care_and_beauty_store':'beauty','toys_and_games_store':'gift','hardware_home_and_garden_store':'home','sporting_goods_store':'wear','second_hand_store':'wear'}
shops=[];occ=collections.defaultdict(list)
pl=sorted([p for p in L('place') if p['basic_category'] in CAT and nm(p) and p['confidence']>.45],key=lambda p:-p['confidence'])
for p in pl:
    g=p['g']
    if not box.contains(g): continue
    best=None
    for j in BT.query(g.buffer(16)):
        b=B[j]
        if b['st'] in('canopy','mount') or b['minh']: continue
        r=b['ring']
        for i,f in enumerate(b['fl']):
            if f<2: continue
            ln=G.LineString([r[i],r[(i+1)%len(r)]])
            if ln.length<3: continue
            d=ln.distance(g)-(f>=3)*6
            if best is None or d<best[0]: best=(d,j,i,ln.project(g),ln.length)
    if best and best[0]<12:
        d,j,i,t,l=best;t=min(max(t,1.6),l-1.6);nme=nm(p).strip()
        if len(nme)>26 or any(abs(t-o)<3.4 for o in occ[(j,i)]):
            if len(nme)>26: continue
            ok=[u for u in np.arange(1.7,l-1.6,3.6) if all(abs(u-o)>=3.4 for o in occ[(j,i)])]
            if not ok: continue
            t=float(min(ok,key=lambda u:abs(u-t)))
        occ[(j,i)].append(t);shops.append([int(j),int(i),round(t,1),nme,CAT[p['basic_category']]])
print('shops',len(shops),time.time()-T0)
# ---- infill walls along old-city lanes
bu=O.unary_union([b['p'].buffer(.05) for b in B if b['st'] not in('canopy',) and b['minh']==0]);bup=prep(bu)
lanes=O.unary_union([w['g'].buffer(w['hw']+.0,join_style=2) for w in ways if w['old']])
plz=O.unary_union([r['g'].buffer(0) for r in lu if r['class'] in('pedestrian','plaza') and r['g'].geom_type!='LineString']+[G.box(530,-30,650,190),mount.buffer(8)]).buffer(1)
hard=O.unary_union([O.unary_union(CWl) for CWl in [[G.LineString(c).buffer(5) for c in CW]]])
infl=[]
OB=old.buffer(5);b25=[b['p'].buffer(.3) for b in B if b['old'] and b['st']!='canopy' and b['minh']==0];L12=[w['g'].buffer(w['hw']+.12,join_style=2) for w in ways if w['old']]
block=O.unary_union(b25+L12+[plz,hard])
bparts=[];
def tile(g,s=60):
    x0,z0,x1,z1=g.bounds;o=[]
    for i in range(int(x0//s),int(x1//s)+1):
        for j in range(int(z0//s),int(z1//s)+1):
            q=g.intersection(G.box(i*s,j*s,i*s+s,j*s+s))
            if not q.is_empty:o.append(q)
    return o
btile=tile(block);bT=STRtree(btile)
print('block',time.time()-T0,flush=True)
for w in ways:
    if not w['old'] or w['k'] in('service','residential','tertiary','living_street','track','unknown'): continue
    for s in(1,-1):
        try: o=w['g'].parallel_offset(w['hw']+.3,'left' if s>0 else 'right',join_style=2)
        except Exception: continue
        if o.is_empty: continue
        for j_ in bT.query(o): o=o.difference(btile[j_])
        for q in getattr(o,'geoms',[o]):
            if q.geom_type=='LineString' and q.length>1.2:
                infl.append(([(x,z) for x,z in q.simplify(.15).coords],R.uniform(3.4,6.2) if w['nm'] else R.uniform(2.6,4.6)))
print('infill',len(infl),time.time()-T0)
# ---- rasters 1 m
def ras(items,scale=1,dt='F',init=0):
    im=Image.new(dt,(W*scale,H*scale),init);d=ImageDraw.Draw(im)
    for poly,v in items:
        for q in polys(poly): d.polygon([((x-X0)*scale,(z-Z0)*scale) for x,z in q.exterior.coords],fill=v)
    return im,d
Yf=N.zoom(Y,1,order=1);yy,xx=np.mgrid[0:H,0:W];Y1=N.map_coordinates(Y,[(yy+.5)/4,(xx+.5)/4],order=1).astype('f4')
im,d=ras([]);
for b in sorted(B,key=lambda b:b['h']):
    if b['minh']==0 and b['st']!='canopy':
        base=732 if b['mt'] else b['y0']
        hh=float(max(b['h'],b['h']+(b['y1']-b['y0'])*.5))
        d.polygon([((x-X0),(z-Z0)) for x,z in b['ring']],fill=base+hh)
        for h_ in b['holes']: d.polygon([((x-X0),(z-Z0)) for x,z in h_],fill=0)
for pts,h in infl: d.line([(x-X0,z-Z0) for x,z in pts],fill=float(gy(*pts[0])+h),width=1)
for pts in CW:
    for a,c in zip(pts,pts[1:]): d.line([(a[0]-X0,a[1]-Z0),(c[0]-X0,c[1]-Z0)],fill=float(gy(*a)+11),width=3)
d.polygon([(x-X0,z-Z0) for x,z in mount.exterior.coords],outline=742.)
hb=np.array(im);hs=np.maximum(hb-Y1,0)
mi=np.array(ras([(mount,1)],1,'L')[0])>0
base1=np.where(mi,np.maximum(Y1,738),Y1);
for k,(cx,cz,rr,hh) in {'dome':(710,-146,14,34),'aqsa':(738,30,9,26),'mill':(-343,573,4,17)}.items():
    m=(xx+X0-cx)**2+(zz:=yy+Z0-cz)**2<rr*rr; hs[m]=np.maximum(hs[m],hh)
# aqsa body
if 'Al-Aqsa Mosque' in marks: 
    q=np.array(ras([(G.Polygon(marks['Al-Aqsa Mosque'][0]),1)],1,'L')[0])>0;hs[q]=np.maximum(hs[q],18)
if 'Western Wall' in marks:
    q=np.array(ras([(G.Polygon(marks['Western Wall'][0]),1)],1,'L')[0])>0;hs[q]=np.maximum(hs[q],20)
# coverage raster
cv=[]
for w in ways:
    if w['cov']==1: cv.append((w['g'].buffer(w['hw']+.6),255))
for b in B:
    if b['minh']>0 or b['st']=='canopy': cv.append((b['p'],230))
cov=np.array(ras(cv,1,'L')[0]).astype('f4')/255
cov=N.gaussian_filter(cov,.8)
# sky visibility at ground: horizon scan at 2m
h2=(base1+hs).reshape(H//2,2,W//2,2).max((1,3)).astype('f4');g2=base1.reshape(H//2,2,W//2,2).mean((1,3)).astype('f4')+1.2
vis=np.zeros_like(g2);ND=16
for k in range(ND):
    a=2*math.pi*k/ND;dx,dz=math.cos(a),math.sin(a);tan=np.zeros_like(g2)
    for s in [1,2,3,4,5,6,8,10,13,17,22,30]:
        sx,sz=round(dx*s),round(dz*s);dist=math.hypot(sx,sz)*2
        sh=np.roll(np.roll(h2,-sz,0),-sx,1);tan=np.maximum(tan,(sh-g2)/max(dist-1,1))
    vis+=1-np.sin(np.arctan(tan))
vis/=ND
inb=(hs>2.5).reshape(H//2,2,W//2,2).max((1,3))
# extend street values under walls so the facades sample the street
idx=N.distance_transform_edt(inb,return_distances=False,return_indices=True);vis=vis[tuple(idx)]
vis=N.zoom(N.gaussian_filter(vis,.7),2,order=1);print('vis',vis.min(),vis.mean(),time.time()-T0)
top=N.maximum_filter(hs,9);top=N.gaussian_filter(top,4)
Image.fromarray(np.dstack([np.clip(vis*255,0,255),np.clip(top*4,0,255),np.clip(cov*255,0,255)]).astype('u1')).save(OUT+'light.png')
Image.fromarray(np.clip(np.round(hs*3),0,255).astype('u1')).save(OUT+'height.png')
# ---- ground SDF at 2x
S=2
road,dr=ras([],S,'L')
def ln(d,g,hw,v=255):
    for q in polys(g.buffer(hw)): 
        d.polygon([((x-X0)*S,(z-Z0)*S) for x,z in q.exterior.coords],fill=v)
        for i in q.interiors: d.polygon([((x-X0)*S,(z-Z0)*S) for x,z in i.coords],fill=0)
rg=O.unary_union([w['g'].buffer(w['hw']) for w in ways if w['k'] in('residential','tertiary','secondary','trunk','unclassified','service','living_street','unknown') and not w['old']])
ped=O.unary_union([w['g'].buffer(w['hw']+(5 if (w['nm'] or '')=='יפו' and w['k']=='pedestrian' else .6)) for w in ways if w['k']=='pedestrian']+[r['g'].buffer(0) for r in lu if r['class'] in('pedestrian','plaza') and 'Polygon' in r['g'].geom_type])
# Jaffa tram corridor is a pedestrian street
rail=[r['g'] for r in seg if r['subtype']=='rail' and r['class']=='light_rail' and r['g'].length>1000]
jcor=O.unary_union(rail).intersection(G.box(-1600,-1150,-228,-255)).buffer(9.5)
ped=ped.union(jcor);rg=rg.difference(jcor.buffer(-2.0)) 
grn=O.unary_union([r['g'].buffer(0) for r in lu if r['class'] in('park','garden','grass','meadow','orchard','cemetery','grave_yard','flowerbed','dog_park') and 'Polygon' in r['g'].geom_type]+[r['g'].buffer(0) for r in land if r['class'] in('forest','wood','scrub') and 'Polygon' in r['g'].geom_type])
grn=grn.difference(rg.buffer(1.5)).difference(ped)
pth=O.unary_union([w['g'].buffer(w['hw']) for w in ways if w['k'] in('footway','path','steps')])
grn=grn.difference(pth)
def sdf(g):
    im=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(im)
    for q in polys(g):
        d.polygon([((x-X0)*S,(z-Z0)*S) for x,z in q.exterior.coords],fill=1)
        for i in q.interiors: d.polygon([((x-X0)*S,(z-Z0)*S) for x,z in i.coords],fill=0)
    m=np.array(im)>0
    s=(N.distance_transform_edt(m)-N.distance_transform_edt(~m)).astype('f4')/S
    s=s.reshape(H,S,W,S).mean((1,3));return np.clip(128+s*24,0,255).astype('u1')
Image.fromarray(np.dstack([sdf(rg),sdf(ped),sdf(grn)])).save(OUT+'ground.png')
Image.fromarray(np.clip(255*N.gaussian_filter(np.array(ras([(old,1)],1,'L')[0]).astype('f4'),2),0,255).astype('u1')).save(OUT+'old.png')
print('sdf',time.time()-T0)
# ---- props
trees=[[round(r['g'].x,1),round(r['g'].z if hasattr(r['g'],'zz') else r['g'].y,1),0] for r in land if r['class']=='tree' and r['g'].geom_type=='Point']
SB=[b['p'] for b in B if b['st']!='canopy' and b['minh']==0];SBT=STRtree(SB)
class BB:
    def contains(self,g): return any(SB[j].distance(g)<1.5 for j in SBT.query(g.buffer(1.5)))
bub=BB();solid=prep(rg.union(ped).union(pth.buffer(.8)))
for q in polys(grn):
    if mount.intersects(q): continue
    n=int(q.area/95);x0,z0,x1,z1=q.bounds;pq=prep(q.buffer(-1.5))
    for _ in range(min(n,500)):
        x,z=R.uniform(x0,x1),R.uniform(z0,z1);pt=G.Point(x,z)
        if pq.contains(pt) and not bub.contains(pt): trees.append([round(x,1),round(z,1),R.choice([1,1,2,2,3])])
trees=[t for t in trees if not mount.contains(G.Point(t[0],t[1])) and not bub.contains(G.Point(t[0],t[1]).buffer(.1))] if len(trees)<9000 else trees
pts=lambda k:[[round(r['g'].centroid.x,1),round(r['g'].centroid.y,1)] for r in infra if r['class']==k and box.contains(r['g'].centroid)]
lamps=[];rgp=prep(rg)
lampk=STRtree([w['g'] for w in ways])
def ok(pt,cl): return not bu.intersects(pt.buffer(cl))
for w in ways:
    if w['k'] in('tertiary','secondary','trunk','residential','pedestrian') and w['cov']==0:
        l=w['g'].length;s=R.choice([1,-1]);t=9
        while t<l:
            p=w['g'].interpolate(t);q=w['g'].interpolate(min(t+1,l));dx,dz=q.x-p.x,q.y-p.y;m=math.hypot(dx,dz) or 1
            o=(w['hw']+.7) if not w['old'] else w['hw']-.25
            c=G.Point(p.x-dz/m*o*s,p.y+dx/m*o*s)
            if not any(SB[j].distance(c)<.3 for j in SBT.query(c.buffer(.3))) and not rgp.contains(c) and not any(math.hypot(c.x-a[0],c.y-a[1])<16 for a in lamps[-60:]): lamps.append([round(c.x,1),round(c.y,1),round(math.atan2(dz*s,-dx*s)+math.pi/2,2),1 if w['old'] else 0])
            s=-s;t+=24
print('trees',len(trees),'lamps',len(lamps),time.time()-T0)
# ---- graph for walkers
key=lambda c:(round(c[0],1),round(c[1],1))
cnt=collections.Counter()
wk=[w for w in ways if w['k'] in('pedestrian','steps','footway','path','residential','living_street','tertiary','service','secondary') and (not w['br'] or w['k']=='pedestrian')]
for w in wk:
    for c in w['g'].coords: cnt[key(c)]+=1
nodes={};edges=[]
def nid2(c): return nodes.setdefault(key(c),len(nodes))
for w in wk:
    cs=list(w['g'].coords);st=0
    for i in range(1,len(cs)):
        if i==len(cs)-1 or cnt[key(cs[i])]>1:
            part=cs[st:i+1];st=i
            if G.LineString(part).length<.5: continue
            edges.append([nid2(part[0]),nid2(part[-1]),w['k'],w['hw'],int(w['old']),w['cov'],[round(v,1) for c in part for v in c],w['n']])
print('graph',len(nodes),len(edges))
# ---- write
q=lambda v:int(round(v*10))
bj=[]
for b in B:
    e=[0]*0
    bj.append([STY[b['st']],round(b['h'],1),b['roof'],b['minh'],round(b['y0'],1),round(b['y1'],1),1 if b['old'] else 0,1 if b['mt'] else 0,[q(v) for c in b['ring'] for v in c],''.join(map(str,b['fl'])),[[q(v) for c in h for v in c] for h in b['holes']],b['sg']]+([b['en'][:40],b['he'][:40]] if b['en'] else []))
json.dump(bj,open(OUT+'buildings.json','w'),ensure_ascii=False,separators=(',',':'))
rails=[[round(v,1) for c in g.intersection(G.box(X0-300,Z0-300,X0+W,Z0+H)).simplify(.05).coords for v in c] if g.intersection(G.box(X0-300,Z0-300,X0+W,Z0+H)).geom_type=='LineString' else None for g in rail]
if any(r is None for r in rails):
    rails=[]
    for g in rail:
        m=g.intersection(G.box(X0-300,Z0-300,X0+W,Z0+H));m=max(getattr(m,'geoms',[m]),key=lambda q:q.length);rails.append([round(v,1) for c in m.simplify(.05).coords for v in c])
cross=[]
RW=[w for w in ways if w['k'] in('tertiary','secondary','trunk','residential')];RT=STRtree([w['g'] for w in RW])
for x,z in pts('crossing'):
    p=G.Point(x,z);j=RT.nearest(p);w=RW[j]
    if w['g'].distance(p)<4:
        t=w['g'].project(p);a=w['g'].interpolate(max(0,t-1));c=w['g'].interpolate(t+1);cross.append([x,z,round(math.atan2(c.y-a.y,c.x-a.x),2),w['hw']])
data=dict(x0=X0,z0=Z0,w=W,h=H,names=namesT,edges=edges,nodes=[list(k) for k in nodes],infill=[[round(h,1),[round(v,1) for c in p for v in c]] for p,h in infl],cwall=[[round(v,1) for c in p for v in c] for p in CW],
 shops=shops,trees=trees,lamps=lamps,benches=pts('bench'),stops=pts('bus_stop'),signals=pts('traffic_signals'),gates=pts('gate'),bins=pts('waste_basket'),cross=cross,rails=rails,marks={k:[[round(a,2) for c in v[0] for a in c]] for k,v in marks.items()},
 mount=[round(v,1) for c in mount.exterior.coords for v in c],
 plats=[[nm(r) or '']+[round(v,1) for c in r['g'].coords for v in c] for r in infra if r['class']=='platform' and r['g'].geom_type=='LineString'],
 vault=[[w['nm'],w['hw'],[round(v,1) for c in w['g'].coords for v in c]] for w in ways if w['cov']==1],
 steps=[[w['hw'],[round(v,1) for c in w['g'].coords for v in c]] for w in ways if w['k']=='steps' or (w['old'] and w['nm'] =='דוד')],
 roads=[[w['k'],w['hw'],w['n'],[round(v,1) for c in w['g'].coords for v in c]] for w in ways if w['k'] in('tertiary','secondary','trunk') and not w['old']])
json.dump(data,open(OUT+'city.json','w'),ensure_ascii=False,separators=(',',':'))
print('done',time.time()-T0,{f:os.path.getsize(OUT+f)//1024 for f in os.listdir(OUT)})
