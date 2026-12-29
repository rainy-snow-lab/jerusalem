"""Чем заполнены площади и дворы: берёт свободные места (dump.json, geo.json, base.json сняты с самой игры) и карту OpenStreetMap,
раскладывает стоянки, площадки, стройки, клумбы, скамейки и бытовые вещи. Выход: fill.json (предметы) и ground.webp (трава и асфальт)."""
import json,base64,math,random,sys,os,collections
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as N
from shapely.prepared import prep
import shapely.geometry as G,shapely.ops as O,shapely.affinity as AF
from shapely.strtree import STRtree
from osm import L,nm
HERE=os.path.dirname(os.path.abspath(__file__));IN=os.path.join(HERE,'..');random.seed(7);R=random
d=json.load(open(IN+'/dump.json'));bs=json.load(open(IN+'/base.json'));W,H,X0,Z0=d['w'],d['h'],d['x0'],d['z0']
m=np.frombuffer(base64.b64decode(d['m']),np.uint8).reshape(H,W)
geo=np.frombuffer(base64.b64decode(json.load(open(IN+'/geo.json'))['m']),np.uint8).reshape(H,W)>0
base=np.frombuffer(base64.b64decode(bs['b']),np.int16).reshape(H,W).astype(np.float32)/100
g8=np.array(Image.open(IN+'/base/data/ground.webp').convert('RGB'));g=g8.astype(int)-128
old=np.array(Image.open(IN+'/game/data/old.webp').convert('L').resize((W,H)))>128
walk=(m&1)>0;bl=(m&2)>0;ob=(m&4)>0;rail=(m&8)>0
road=(g[...,0]>0)&(g[...,1]<=0);ped=g[...,1]>-3;gr=g[...,2]>-4
sl=np.hypot(cv2.Sobel(base,cv2.CV_32F,1,0)/8,cv2.Sobel(base,cv2.CV_32F,0,1)/8);sl=cv2.blur(sl,(5,5))
occ=ob|bl|geo
def disk(a,x,z,r,v=True):
    i0,i1,j0,j1=int(x-X0-r),int(x-X0+r)+1,int(z-Z0-r),int(z-Z0+r)+1
    if i1<1 or j1<1 or i0>=W or j0>=H: return
    i0=max(i0,0);j0=max(j0,0);jj,ii=np.mgrid[j0:min(j1,H),i0:min(i1,W)];s=(ii+.5+X0-x)**2+(jj+.5+Z0-z)**2<=r*r;a[j0:min(j1,H),i0:min(i1,W)][s]=v
for t in d['trees']: disk(occ,*t,1.1)
for f in d['flora']: disk(occ,f[1],f[2],.7)
for c in d['cars']:
    if c[0] in('bike','vespa'): disk(occ,c[1],c[2],1)
    else:
        for k in(-1.4,0,1.4): disk(occ,c[1]+math.sin(c[3])*k,c[2]+math.cos(c[3])*k,1.2)
# пути пешеходов и машин остаются свободными
em=np.zeros((H,W),np.uint8);SH=16
for k,hw,p,ol,cov,name in d['edges']:
    a=(np.array(p).reshape(-1,2)-[X0,Z0]);w={'path':1.3,'footway':1.6,'steps':max(hw,1.2)+.3,'service':2.6}.get(k,hw+.5)
    if k=='pedestrian': w=min(hw+.4,2.6)
    cv2.polylines(em,[np.round(a*SH).astype(np.int32)],False,1,int(round(2*w)),shift=4)
em=em>0
# где свои сборки города: ничего не добавлять
keep=np.zeros((H,W),bool)
for x,z,r in [(-48,4,62),(-341,585,55),(-1412,-890,75),(-1078,-868,16),(-905,-672,10),(-1262,-842,10),(577,2,6),(222,-565,40),(550,-399,9),(889,-471,9),(92,160,5),(377,170,4),(112,1,6),(-1190,-880,4),(-762,-585,4),(-374,-339,4),(222,-578,30)]+[(s[0],s[1],5) for s in bs['sc']]: disk(keep,x,z,r)
keep[:,int(900-X0):]=True;keep[int(-60-Z0):int(66-Z0),int(530-X0):int(660-X0)]=True
free=walk&~occ&~road&~rail&~gr&~em&~keep&(np.arange(H)[:,None]<700-Z0)
free0=free.copy();lawn=walk&~occ&~road&~rail&~em
hgt=lambda x,z:float(base[min(H-1,max(0,int(z-Z0))),min(W-1,max(0,int(x-X0)))])
slope=lambda x,z:float(sl[min(H-1,max(0,int(z-Z0))),min(W-1,max(0,int(x-X0)))])
IT=[];CARS=[];TREES=[];FL=[];BEDS=[];ASPH=[];SITS=[];PEOP=[];stat=collections.Counter()
rnd=lambda v:round(v,2)
def item(t,x,z,a=0,s=None): IT.append([t,rnd(x),rnd(z),rnd((a+math.pi)%(2*math.pi)-math.pi)]+([s] if s is not None else []));stat[t]+=1
def tree(x,z,k,s=1): TREES.append([rnd(x),rnd(z),k,rnd(s)]);disk(free,x,z,1.0,False)
def plant(k,x,z,s=1,dy=None): FL.append([k,rnd(x),rnd(z),rnd(s)]+([rnd(dy)] if dy is not None else []))
def polymask(p,grow=0):
    q=p.buffer(grow) if grow else p;a=np.zeros((H,W),np.uint8)
    for s in getattr(q,'geoms',[q]):
        if s.is_empty or s.geom_type!='Polygon': continue
        cv2.fillPoly(a,[np.round((np.array(s.exterior.coords)[:,:2]-[X0,Z0])*SH-SH/2).astype(np.int32)],1,shift=4)
    return a>0
def rect(x,z,w,l,a): # w поперёк, l вдоль направления a (sin,cos)
    s,c=math.sin(a),math.cos(a);return G.Polygon([(x+c*u+s*v,z-s*u+c*v) for u,v in((-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2))])
def test(p,M=None):
    M=free if M is None else M;b=p.bounds;i0,j0=int(b[0]-X0)-1,int(b[1]-Z0)-1;i1,j1=int(b[2]-X0)+2,int(b[3]-Z0)+2
    if i0<0 or j0<0 or i1>=W or j1>=H: return False
    a=np.zeros((j1-j0,i1-i0),np.uint8);cv2.fillPoly(a,[np.round((np.array(p.exterior.coords)[:,:2]-[X0+i0,Z0+j0])*SH-SH/2).astype(np.int32)],1,shift=4);return bool(M[j0:j1,i0:i1][a>0].all())
def take(p,grow=.4): 
    q=p.buffer(grow);b=q.bounds;free[polymask_w(q)]=False
def polymask_w(q):
    return polymask(q)
def takew(p,grow=.4):
    q=p.buffer(grow);b=q.bounds;i0,j0=max(0,int(b[0]-X0)-1),max(0,int(b[1]-Z0)-1);i1,j1=min(W,int(b[2]-X0)+2),min(H,int(b[3]-Z0)+2)
    a=np.zeros((j1-j0,i1-i0),np.uint8)
    for s in getattr(q,'geoms',[q]): cv2.fillPoly(a,[np.round((np.array(s.exterior.coords)[:,:2]-[X0+i0,Z0+j0])*SH-SH/2).astype(np.int32)],1,shift=4)
    free[j0:j1,i0:i1][a>0]=False
take=takew
def axis(p): # длинная сторона наименьшего прямоугольника
    c=list(p.minimum_rotated_rectangle.exterior.coords);a=max(((c[i],c[i+1]) for i in range(4)),key=lambda e:math.dist(*e));l=math.dist(*a);w=min(math.dist(c[0],c[1]),math.dist(c[1],c[2]));return math.atan2(a[1][0]-a[0][0],a[1][1]-a[0][1]),l,w
at=lambda x,z,a,u,v:(x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v)
infra=L('infrastructure');lu=L('land_use')
polys=lambda gm:[q for q in getattr(gm,'geoms',[gm]) if q.geom_type=='Polygon']
# ---------- 1. стоянки
KC=['suv','duster','sedan','suv','sedan','prius','duster','sedan'];nlot=0
def lot(p,fillk=.78):
    global nlot
    a,l,w=axis(p);c=p.centroid;n0=len(CARS);best=None;pp=prep(p);rr=max(l,w)/2+3
    for th in(a,a+math.pi/2):
        for ph in range(0,16,2):
            S=[]
            for r0 in range(-10,11):
                y=r0*16+ph
                if abs(y)>rr+6: continue
                for side,off in((1,-5.5),(-1,5.5)): # два ряда смотрят на общий проезд 6 м
                    for k in range(-int(rr/2.55)-1,int(rr/2.55)+2):
                        x,z=at(c.x,c.y,th,y+off,k*2.55);
                        if not pp.contains(G.Point(x,z)): continue
                        q=rect(x,z,4.9,2.5,th)
                        if test(q) and slope(x,z)<.13: S.append((x,z,th+math.pi/2*side,q))
            if best is None or len(S)>len(best): best=S
    if not best or len(best)<3: return 0
    for x,z,h,q in best:
        take(q,.15)
        if R.random()<fillk: CARS.append([R.choice(KC),rnd(x),rnd(z),rnd(h+(math.pi if R.random()<.3 else 0)+R.uniform(-.03,.03)),R.randrange(11)])
        item('stall',x,z,h)
    hull=O.unary_union([q.buffer(3.2) for *_,q in best]).buffer(-3).intersection(p.buffer(1));ASPH.extend(polys(hull));nlot+=1
    # знак, автомат, фонари
    b=hull.boundary if not hull.is_empty else None;put=0
    if b is not None:
        for k in range(40):
            q=b.interpolate(R.random(),normalized=True);c0=hull.centroid;t='psign' if put==0 else 'pmachine' if put==1 else 'lotlamp'
            if test(rect(q.x,q.y,1.2,1.2,0)): item(t,q.x,q.y,math.atan2(c0.x-q.x,c0.y-q.y));take(rect(q.x,q.y,1.2,1.2,0));put+=1
            if put>1+len(best)//14: break
    return len(best)
tot=0
for r in infra:
    if r['class']!='parking' or r['g'].geom_type=='Point' or dict(r['source_tags'] or []).get('parking')=='underground': continue
    for p in polys(r['g']): tot+=lot(p)
print('стоянок',nlot,'мест',tot,'машин',len(CARS))
# ---------- 2. спортплощадки
np_=0
def court(kind,x,z,a,w,l):
    global np_
    q=rect(x,z,w+1.6,l+1.6,a)
    if not test(q): return False
    if max(abs(hgt(*at(x,z,a,u,v))-hgt(x,z)) for u in(-w/2,w/2) for v in(-l/2,l/2))>1.6: return False
    take(q,1.2);item('court',x,z,a,[kind,rnd(w),rnd(l)]);np_+=1;return True
for r in sorted([r for r in lu if r['class']=='pitch' and r['g'].geom_type!='Point'],key=lambda r:-r['g'].area):
    s=(dict(r['source_tags'] or [])).get('sport') or '';p=max(polys(r['g']),key=lambda q:q.area);a,l,w=axis(p);c=p.centroid;k=0 if 'basket' in s else 2 if 'tennis' in s else 1 if ('soccer' in s or l>32) else 0
    ok=False
    for sc in(1,.88,.76,.64):
        W_,L_=min(w*sc,{0:15,1:26,2:11}[k]),min(l*sc,{0:28,1:46,2:24}[k])
        if W_<7 or L_<11: break
        for u in(0,1.5,-1.5,3,-3):
            for v in(0,1.5,-1.5,3,-3):
                if court(k,*at(c.x,c.y,a,u,v),a,W_,L_): ok=True;break
            if ok: break
        if ok: break
print('площадок',np_)
# ---------- 3. детские площадки
npl=0
def play(x,z,a,big=True):
    global npl
    w,l=(9,11) if big else (6.5,7.5);q=rect(x,z,w,l,a)
    if not test(q) or slope(x,z)>.1: return False
    take(q,.8);item('play',x,z,a,[w,l,R.randrange(3)]);npl+=1
    for u,v,h in((-w/2-.0,l/2+1.5,0),(w/2,l/2+1.5,0)):
        X,Z=at(x,z,a,u*.55,v)
        if test(rect(X,Z,1.8,.7,a)): bench(X,Z,a+math.pi,.35)
    return True
def bench(x,z,a,sit=0): item('bench',x,z,a);take(rect(x,z,1.9,.8,a),.1);SITS.append([rnd(x),rnd(z),rnd(a),sit]) if sit else None
def hunt(x,z,R_,f,n=60):
    for k in range(n):
        q=R_*math.sqrt(k/n);t=k*2.4;
        if f(x+math.cos(t)*q,z+math.sin(t)*q): return True
    return False
for r in lu:
    if r['class']=='playground':
        c=r['g'].centroid;a=axis(r['g'])[0] if r['g'].geom_type=='Polygon' else 0
        hunt(c.x,c.y,14,lambda x,z:play(x,z,a)) or hunt(c.x,c.y,16,lambda x,z:play(x,z,a,False))
print('детских по карте',npl)
# ---------- 4. стройки
ncon=0
for r in lu:
    if r['class']!='construction' or r['g'].geom_type=='Point': continue
    for p in polys(r['g']):
        M=polymask(p.buffer(-1))&free;M=N.binary_opening(M,iterations=2);lab,n=N.label(M)
        for k in range(1,n+1):
            A=(lab==k)
            if A.sum()<160: continue
            ncon+=1;cs,_=cv2.findContours(A.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);c=max(cs,key=cv2.contourArea)[:,0,:]+[X0+.5,Z0+.5];q=G.Polygon(c).buffer(-.3).simplify(1.2);q=max(polys(q),key=lambda t:t.area)
            c=[(rnd(x),rnd(z)) for x,z in list(q.exterior.coords)[:-1]];item('site',q.centroid.x,q.centroid.y,0,[v for t in c for v in t]);BEDS.append(['dirt',q.buffer(-.2)])
            I=N.distance_transform_edt(polymask(q)&free);T=['digger','sand','blocks','container','rebar','mixer','blocks','sand','wc','pipes','blocks','rebar']+['blocks','sand','rebar','pallets','pipes']*int(A.sum()/110);rad={'digger':3.4,'container':3.4,'sand':2.3,'wc':1,'pipes':2.4}
            for t in T:
                rr=rad.get(t,1.6);J=np.argwhere((I>rr+1)&free)
                if len(J)<6: continue
                j,i=J[R.randrange(len(J))];x,z=i+X0+.5,j+Z0+.5;sq=rect(x,z,2*rr,2*rr,0)
                if test(sq): item(t,x,z,R.random()*6.28);take(sq,.5)
            free[polymask(q)]=False
print('строек',ncon)
# ---------- 5. площади с именами: каменные вазоны с деревом и скамьями (Сафра по снимкам), столбики, урны
def vase(x,z,a,k=0,s=.8,b=True,q=.3):
    p=rect(x,z,3.6 if b else 2.4,3.6 if b else 2.4,a)
    if not test(p): return False
    take(p,1.3);item('vase',x,z,a,1 if b else 0);tree(x,z,k,s)
    if b:
        for e in(-1,1):
            X,Z=at(x,z,a,0,e*1.32);SITS.append([rnd(X),rnd(Z),rnd(a if e>0 else a+math.pi),q])
    for i in range(5): t=i*1.2566;plant(R.choice(['lavender','pansy','rosemary']),x+math.cos(t)*.62,z+math.sin(t)*.62,.7,.52)
    return True
def grid(p,a,su,sv,f):
    c=p.centroid;n=0
    for i in range(-12,13):
        for j in range(-12,13):
            x,z=at(c.x,c.y,a,(i+.5)*su,(j+.5)*sv)
            if p.contains(G.Point(x,z)) and f(x,z,i,j): n+=1
    return n
P={}
for r in lu:
    if r['class'] in('pedestrian','plaza') and r['g'].geom_type!='Point':
        for p in polys(r['g']): P[(round(p.centroid.x),round(p.centroid.y))]=(nm(r) or '',p)
def near(x,z): k=min(P,key=lambda k:math.dist(k,(x,z)));return P[k][1]
sq=0
# Сафра
S=near(-384,-403);a=axis(S)[0];sq+=grid(S.buffer(-3),a,9,10,lambda x,z,i,j:(i%2==0 or j%3) and vase(x,z,a,0,.62));hunt(-378,-364,16,lambda x,z:test(rect(x,z,3.4,2,a),lawn) and (item('radio',x,z,a+math.pi) or take(rect(x,z,3.4,2,a),1) or True));hunt(-232,-224,22,lambda x,z:test(rect(x,z,1.6,6.4,.63),lawn) and (item('jlm',x,z,2.2) or take(rect(x,z,1.6,6.4,.63),1.4) or True))
# Кошачья площадь: ряды ремесленников
S=near(-708,-356);a=axis(S)[0];grid(S.buffer(-2),a,3.4,6,lambda x,z,i,j:test(rect(x,z,3,2.4,a)) and (item('fair',x,z,a+(math.pi if j%2 else 0),R.randrange(4)) or take(rect(x,z,3,2.4,a),.2) or True))
# Хурва: большая маслина в каменном квадрате, низкие ступени-платформы, столбики у южного края
for x,z in((338,160),(345,150),(362,152),(368,138)): hunt(x,z,9,lambda X,Z:vase(X,Z,.5,2,1.1))
for x,z in((358,140),(376,170),(353,168)): hunt(x,z,8,lambda X,Z:test(rect(X,Z,3.4,7,1.1)) and (item('steps',X,Z,1.1) or take(rect(X,Z,3.4,7,1.1),1) or True))
for x,z in((342,170),(350,158),(366,166),(378,150),(356,128),(372,128),(346,138)): hunt(x,z,6,lambda X,Z:test(rect(X,Z,1.9,.8,.5)) and (bench(X,Z,.5,.12) or True))
HV=lambda x,z:320<x<390 and 108<z<186 # на площади у Хурвы только каменные вазоны, скамьи и ступени
# Стена Плача, южный край площади: белые машины за столбиками (по снимку)
for k in range(26): pass
for x in range(546,604,3): 
    if test(rect(x,74,1.1,1.1,0)): item('bollS',x,74,0);disk(free,x,74,.8,False)
def cars_row(x0,z0,dx,dz,n,h,white=True):
    c=0
    for k in range(n):
        x,z=x0+dx*k,z0+dz*k;q=rect(x,z,2.4,4.8,h)
        if test(q) and slope(x,z)<.13: CARS.append([R.choice(['sedan','suv','suv','van']) ,rnd(x),rnd(z),rnd(h),0 if white and R.random()<.75 else R.randrange(11)]);take(q,.1);c+=1
    return c
for z in(80,96,102): print('машины у площади',cars_row(546,z,2.7,0,24,0 if z!=96 else math.pi))
# остальные площади
done=[(-384,-403),(-708,-356),(581,23),(368,163),(750,-146),(724,-169)]
for k,(n,p) in P.items():
    if p.area<240 or any(math.dist(k,q)<12 for q in done) or k[0]>640: continue
    a=axis(p)[0];o=old[int(k[1]-Z0),int(k[0]-X0)] if 0<=k[1]-Z0<H and 0<=k[0]-X0<W else False;tk=R.choice([0,0,2,4]) if not o else 2
    c=grid(p.buffer(-2.2),a,9.5,9.5,lambda x,z,i,j:vase(x,z,a,tk,.6 if tk==0 else .8,True,.22));sq+=c
    def bits(x,z,i,j):
        t=R.choice(['bin','hoops','fount','board','bin','post']);q=rect(x,z,1.8,1.4,a);
        if R.random()<.45 and test(q): item(t,x,z,a+R.choice([0,1.57]));take(q,1.6);return True
    grid(p.buffer(-1),a,8.3,7.1,bits)
print('вазонов на площадях',sq)
# ---------- 6. отдельные предметы с карты
OS={'recycling':('cage',1.8),'drinking_water':('fount',1),'bicycle_parking':('hoops',2.4),'artwork':('art',1.6),'information':('board',1.4),'post_box':('postbox',.8),'waste_disposal':('dump',2),'motorcycle_parking':('hoops',2.4),'fountain':('basin',4.4),'bicycle_rental':('hoops',2.4),'toilets':('wcbox',3)}
for r in infra:
    if r['class'] in OS:
        t,w=OS[r['class']];c=r['g'].centroid
        if c.x>620 and c.y<70 and c.y>-400: continue
        hunt(c.x,c.y,9,lambda x,z:test(rect(x,z,w,w,0)) and slope(x,z)<.15 and (item(t,x,z,R.choice([0,1.57,3.14,4.71])) or take(rect(x,z,w,w,0),.6) or True))
# ---------- 7. дворы
BP=[(i,b) for i,b in enumerate(bs['bk']) if b];EDG=[];
for i,b in BP:
    r=b[0];n=len(r)//2
    for k in range(n):
        j=(k+1)%n;x1,z1,x2,z2=r[k*2]/10,r[k*2+1]/10,r[j*2]/10,r[j*2+1]/10;l=math.hypot(x2-x1,z2-z1)
        if l>2.5: nx,nz=(z2-z1)/l*b[2],-(x2-x1)/l*b[2];EDG.append((x1,z1,x2,z2,l,nx,nz,int(b[1][k]) if k<len(b[1]) else 1))
ET=STRtree([G.Point((e[0]+e[2])/2,(e[1]+e[3])/2) for e in EDG])
def orient(x,z,rad):
    hs=np.zeros(18)
    for j in ET.query(G.Point(x,z).buffer(rad)): e=EDG[j];hs[int((math.degrees(math.atan2(e[2]-e[0],e[3]-e[1]))%90)/5)%18]+=e[4]
    k=int(hs.argmax());return math.radians(k*5+2.5)
school=O.unary_union([r['g'].buffer(0) for r in lu if r['class'] in('school','college') and r['g'].geom_type!='Point'])
roadD=N.distance_transform_edt(~road)
def district(x,z):
    if old[int(z-Z0),int(x-X0)]: return 'old'
    if x>250 and z>240 or z<-560 and x>-60: return 'east'
    return 'west'
WT={'west':dict(bed=.50,sit=.10,cars=.15,laundry=.07,play=.05,util=.07,perg=.06),'old':dict(bed=.32,sit=.16,well=.07,perg=.15,laundry=.12,util=.08,veg=.10),'east':dict(bed=.38,cars=.2,veg=.13,laundry=.1,util=.1,perg=.09)}
TK={'west':[0,0,1,2,2,3,3,0],'old':[2,2,2,3,0],'east':[2,2,2,2,3,1]}
HEDGE={'west':['rosemary','rosemary','rosemary','lavender','oleander','lantana'],'old':['geranium','rosemary','lavender'],'east':['rosemary','lantana','oleander','sabra']}
def bed(p,ds,force=None):
    p=max(polys(p),key=lambda q:q.area);A=p.area;kind=force or('rub' if ds=='east' or slope(p.centroid.x,p.centroid.y)>.13 else 'kerb')
    BEDS.append([kind,p]);x0,z0,x1,z1=p.bounds;I=p.buffer(-1.1);n=max(1,int(A/56));T=[]
    for _ in range(n*14):
        if len(T)>=n or I.is_empty: break
        x,z=R.uniform(x0,x1),R.uniform(z0,z1)
        if I.contains(G.Point(x,z)) and all(math.dist(t,(x,z))>4.2 for t in T): T.append((x,z))
    k0=R.choice(TK[ds])
    for x,z in T: k=k0 if R.random()<.7 else R.choice(TK[ds]);tree(x,z,k,R.uniform(.62,.95) if k<2 else R.uniform(.8,1.1))
    # живая изгородь вдоль края или цветник
    b=p.buffer(-.55);h=R.choice(HEDGE[ds]);st={'oleander':1.35,'plumbago':1.7,'sabra':2.2}.get(h,1.15)
    if not b.is_empty:
        for q in polys(b):
            e=q.exterior;s=R.random() if R.random()<.58 else 1e9;sk=R.random()<.5
            while s<e.length:
                if not sk or (s//5)%2: t=e.interpolate(s);plant(h,t.x+R.uniform(-.1,.1),t.y+R.uniform(-.1,.1),R.uniform(.5,.75) if h=='oleander' else R.uniform(.8,1.1))
                s+=st*R.uniform(.9,1.3)
    if A>45 and R.random()<.5:
        c=I.representative_point() if not I.is_empty else p.centroid;f=R.choice(['pomegranate','citrus','oleander','bougain','cycas','almond','agave'])
        if f!='bougain' and all(math.dist(t,(c.x,c.y))>2 for t in T): plant(f,c.x,c.y,R.uniform(.8,1.1))
    stat['bed']+=1
def sit(x,z,a,ds):
    if R.random()<.6: 
        if not vase(x,z,a,R.choice(TK[ds]),.7,True,.12): return False
        for u,v,h in((3.9,0,-1.57),(-3.9,0,1.57)):
            X,Z=at(x,z,a,u,v)
            if R.random()<.6 and test(rect(X,Z,1.9,.8,a+h)): bench(X,Z,a+h,.1)
        return True
    q=rect(x,z,3.4,3.4,a)
    if not test(q): return False
    item('tableset',x,z,a,R.randrange(3));take(q,.5);return True
def simple(t,x,z,a,w,l,s=None):
    q=rect(x,z,w,l,a)
    if not test(q) or slope(x,z)>.16: return False
    item(t,x,z,a,s);take(q,.5);return True
def pads(x,z,a,w,l):
    n=0
    for th in(a,a+math.pi/2):
        k=int((w if th==a else l)//2.6);C=[]
        for i in range(k):
            X,Z=at(x,z,th,(i-(k-1)/2)*2.6,0)
            if test(rect(X,Z,2.4,4.8,th)) and slope(X,Z)<.13: C.append((X,Z,th))
        if len(C)>=2:
            for X,Z,h in C:
                item('stall',X,Z,h);take(rect(X,Z,2.4,4.8,h),.1)
                if R.random()<.72: CARS.append([R.choice(KC),rnd(X),rnd(Z),rnd(h+(math.pi if R.random()<.5 else 0)),R.randrange(11)])
            ASPH.extend(polys(O.unary_union([rect(X,Z,3.2,5.6,h) for X,Z,h in C]).buffer(.2)));return True
    return False
# ---------- 8. вещи вдоль стен: палисадники, газовые баллоны, горшки, велосипеды, стулья
nw=0;DT=STRtree([G.Point(*q) for q in json.load(open(IN+'/doors.json'))])
for e in EDG:
    x1,z1,x2,z2,l,nx,nz,f=e
    if l<3 or f>=3 or f==0 and R.random()<.5: continue
    s=R.uniform(1.2,5)
    while s<l-1.1:
        x,z=x1+(x2-x1)*s/l,z1+(z2-z1)*s/l;an=math.atan2(nx,nz);q=(x+nx*1.7,z+nz*1.7);i,j=int(q[0]-X0),int(q[1]-Z0)
        if 0<=i<W and 0<=j<H and free0[j,i] and free[j,i] and free0[int(z+nz*2.6-Z0),int(x+nx*2.6-X0)] and slope(*q)<.2:
            if len(DT.query(G.Point(x,z),'dwithin',1.5)): s+=1.6;continue
            ds=district(*q);t=R.choices(['gas','pots','bush','chairs','lean','trike','mbox','crates','ladder'],[.16,.22,.26 if f!=2 else .1,.09,.08,.04,.05,.07,.03])[0]
            if f==2 and R.random()<.5: s+=6;continue # у дверей не загромождать
            if t=='bush':
                s0=s;n=R.randint(2,5);h=R.choice(HEDGE[ds]);st=1.5 if h in('oleander','plumbago','sabra') else .85;w=n*st
                if s+w<l-1 and not len(DT.query(G.LineString([(x,z),(x1+(x2-x1)*(s+w)/l,z1+(z2-z1)*(s+w)/l)]),'dwithin',1)): 
                    pp=[(x1+(x2-x1)*(s+k)/l+nx*o,z1+(z2-z1)*(s+k)/l+nz*o) for k,o in((-.5,.12),(w-.3,.12),(w-.3,1.0),(-.5,1.0))];BEDS.append(['wall',G.Polygon(pp)])
                    for k in range(n): plant(h,x1+(x2-x1)*(s+k*st)/l+nx*.55,z1+(z2-z1)*(s+k*st)/l+nz*.55,R.uniform(.75,1.05))
                    take(G.Polygon(pp),.2);s+=w;nw+=1
            elif t=='pots':
                for k in range(R.randint(2,4)):
                    u=s+k*.62
                    if u<l-.8: X,Z=x1+(x2-x1)*u/l+nx*.42,z1+(z2-z1)*u/l+nz*.42;zz=R.uniform(.75,1.15);item('pot',X,Z,0,rnd(zz));plant(R.choice(['geranium','geranium','aloe','rose','citrus','lavender','cycas','pansy']),X,Z,.62*zz,.38*zz)
                take(G.Polygon([(x+nx*0,z+nz*0),(X+nx*.3,Z+nz*.3),(x+nx*.8,z+nz*.8)]).buffer(.35),0);nw+=1
            else:
                item(t,x+nx*(.35 if t in('gas','mbox','ladder') else .55),z+nz*(.35 if t in('gas','mbox','ladder') else .55),an,R.randrange(5));take(rect(x+nx*.5,z+nz*.5,1.5,1.0,an),.15);nw+=1
        s+=R.uniform(11,27)
print('у стен',nw)
lastplay=[(i[1],i[2]) for i in IT if i[0]=='play']
D=cv2.distanceTransform(free.astype(np.uint8),cv2.DIST_L2,5);core=D>1.75
core=N.binary_opening(core,iterations=1);lab,n=N.label(core);sl_=N.find_objects(lab);ar=np.bincount(lab.ravel());ORDER=[k for k in range(1,n+1) if ar[k]>=7];print('дворов',len(ORDER))
SPL=0
FOLK=[]
for i in IT:
    if i[0]=='fair' and R.random()<.8: FOLK.append(['sell',*[rnd(v) for v in at(i[1],i[2],i[3],R.uniform(-.4,.4),-.45)],i[3]])
for k in ORDER:
    s=sl_[k-1];A=np.pad(lab[s]==k,1).astype(np.uint8);oy,ox=s[0].start-1,s[1].start-1;A4=cv2.resize(A,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST);A4=(cv2.GaussianBlur(A4.astype(np.float32),(0,0),2.4)>.5).astype(np.uint8)
    cs,_=cv2.findContours(A4,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    for c in cs:
        if len(c)<8: continue
        P0=G.Polygon((c[:,0,:]+.5)/3+[X0+ox,Z0+oy]).buffer(0).simplify(.12)
        for P1 in polys(P0):
            if P1.area<7: continue
            cx,cz=P1.representative_point().x,P1.representative_point().y;ds=district(cx,cz);a=orient(cx,cz,26);su,sv,gp=R.uniform(8.5,12.5),R.uniform(9,14),2.0
            if ds=='old': su*=.8;sv*=.8
            rr=max(math.dist((P1.bounds[0],P1.bounds[1]),(P1.bounds[2],P1.bounds[3]))/2,5);c0=G.box(*P1.bounds).centroid;ni=int(rr/(su+gp))+1;nj=int(rr/(sv+gp))+1
            cells=[P1] if P1.area<su*sv*1.25 else [rect(*at(c0.x,c0.y,a,i*(su+gp)+((j%2)*2),j*(sv+gp)),su,sv,a).intersection(P1) for i in range(-ni,ni+1) for j in range(-nj,nj+1)]
            for q0 in cells:
                for q in polys(q0):
                    q=q.buffer(-.7).buffer(.7);
                    if q.is_empty or q.area<6: continue
                    q=max(polys(q),key=lambda t:t.area);x,z=q.representative_point().x,q.representative_point().y
                    if not free[int(z-Z0),int(x-X0)] or HV(x,z): continue
                    ang,l,w=axis(q);ce=q.centroid if q.contains(q.centroid) else q.representative_point();wt=WT[ds];t=R.choices(list(wt),list(wt.values()))[0];ok=False;inS=school.contains(ce)
                    if inS and q.area>60 and R.random()<.3: t='play'
                    if t=='play' and any(math.dist(p,(ce.x,ce.y))<(60 if inS else 140) for p in lastplay): t='bed'
                    if t=='cars' and roadD[int(ce.y-Z0),int(ce.x-X0)]>16: t='bed'
                    if t=='cars': ok=w>4.9 and pads(ce.x,ce.y,ang,w,l)
                    elif t=='sit': ok=w>3.6 and sit(ce.x,ce.y,ang,ds)
                    elif t=='play': 
                        ok=w>7 and play(ce.x,ce.y,ang,w>9.4 and l>11.4)
                        if ok: lastplay.append((ce.x,ce.y))
                    elif t=='laundry': ok=simple('laundry',ce.x,ce.y,ang+1.57,4.6,2.4,R.randrange(4))
                    elif t=='perg': 
                        ok=w>3.2 and simple('perg',ce.x,ce.y,ang,3.4,4.4,R.randrange(3))
                        if ok:
                            for u,v in((-1.6,-2),(1.6,2)): X,Z=at(ce.x,ce.y,ang,u,v);plant('bougain' if R.random()<.5 else 'jasmine',X,Z,1.15)
                    elif t=='well': ok=simple('well',ce.x,ce.y,ang,2.2,2.2)
                    elif t=='veg': ok=w>3 and not(320<ce.x<390 and 110<ce.y<185) and not ped[int(ce.y-Z0),int(ce.x-X0)] and simple('veg',ce.x,ce.y,ang,min(w,4.4),min(l*.85,6.5),[rnd(min(w,4.4)-.4),rnd(min(l*.85,6.5)-.4),R.randrange(99)])
                    elif t=='util':
                        for t2 in R.sample(['dump','cage','pallets','bricks','cabinet','watertank','pallets'],3):
                            X,Z=at(ce.x,ce.y,ang,0,R.uniform(-1,1)*max(0,l/2-1.6));ok=simple(t2,X,Z,ang+1.57,2,2) or ok
                        # вокруг хлама остаётся место: досаживаем дерево
                    if not ok:
                        q=q.buffer(-.1);m2=[u for u in polys(q) if u.area>5]
                        if m2: bed(max(m2,key=lambda u:u.area),ds)
                    SPL+=1
print('участков во дворах',SPL)
for b in BEDS: take(b[1],.3)
# ---------- запись
E=[]
for k,p in BEDS:
    for q in polys(p): E.append([k]+[rnd(v) for c in list(q.simplify(.18).exterior.coords)[:-1] for v in c])
# калитки площадок и строек: в сторону, где можно пройти
def gates():
    from scipy import ndimage as N2
    M=walk&~occ;shut=np.zeros_like(M)
    for i in IT:
        if i[0]=='site': shut|=polymask(G.Polygon(list(zip(i[4][::2],i[4][1::2]))),1)
        elif i[0]=='court': shut|=polymask(rect(i[1],i[2],i[4][1]+1.2,i[4][2]+1.2,i[3]),.6)
        elif i[0] in('container','cage','dump','bed','watertank','cabinet'): shut|=polymask(rect(i[1],i[2],1.6,1.6,0))
    L_,n=N2.label(M&~shut);big=np.bincount(L_.ravel());big[0]=0;big=L_==big.argmax()
    ok=lambda x,z:big[min(H-1,max(0,int(z-Z0))),min(W-1,max(0,int(x-X0)))]
    for i in IT:
        if i[0]=='court':
            f=lambda a:sum(ok(i[1]+math.cos(a)*(i[4][1]/2+d)+math.sin(a)*v,i[2]-math.sin(a)*(i[4][1]/2+d)+math.cos(a)*v) for d in(2,3) for v in(-.8,0,.8))
            if f(i[3]+math.pi)>f(i[3]): i[3]=rnd((i[3]+2*math.pi)%(2*math.pi)-math.pi);stat['gate']+=1
        elif i[0]=='site':
            c=list(zip(i[4][::2],i[4][1::2]));n=len(c);best=(-1,0);q=G.Polygon(c)
            for k in range(n):
                a,b=c[k],c[(k+1)%n];l=math.dist(a,b)
                if l<=6: continue
                m=math.ceil(l/1.2);sc=0
                for t in(1.6,2.5,3.4):
                    x,z=a[0]+(b[0]-a[0])*t/m,a[1]+(b[1]-a[1])*t/m
                    for d in(2,3,4):
                        for s in(-1,1):
                            X,Z=x-s*d*(b[1]-a[1])/l,z+s*d*(b[0]-a[0])/l
                            if not q.contains(G.Point(X,Z)): sc+=ok(X,Z)
                best=max(best,(sc,k))
            print('калитка стройки',rnd(i[1]),rnd(i[2]),best);c=c[best[1]:]+c[:best[1]];i[4]=[v for t in c for v in t]
gates()
for i in IT:
    if i[0]=='court' and R.random()<.7: FOLK.append(['ball',i[1],i[2],rnd(i[3]+R.uniform(-.3,.3)),4.4])
    if i[0]=='play' and i[4][0]>8 and R.random()<.8: x,z=at(i[1],i[2],i[3],i[4][0]*.1,.3);FOLK.append(['kids',rnd(x),rnd(z),rnd(i[3]+1.1),3.6])
out=dict(folk=FOLK,items=IT,cars=CARS,trees=TREES,flora=FL,beds=E,sits=SITS);json.dump(out,open(HERE+'/fill.json','w'),separators=(',',':'))
print({k:len(v) for k,v in out.items()},os.path.getsize(HERE+'/fill.json')//1024,'КБ');print(stat)
# земля: трава и асфальт как расстояние до края, 24 на метр
K=4
def sdf(ps):
    a=np.zeros((H*K,W*K),np.uint8)
    for p in ps:
        for q in polys(p): cv2.fillPoly(a,[np.round((np.array(q.exterior.coords)[:,:2]-[X0,Z0])*K*16-8).astype(np.int32)],1,shift=4)
    s=cv2.distanceTransform(a,cv2.DIST_L2,5)-cv2.distanceTransform(1-a,cv2.DIST_L2,5);s=cv2.resize(s,(W,H),interpolation=cv2.INTER_AREA)/K;return np.clip(np.round(s*24+128),0,255).astype(np.uint8)
o=g8.copy();gb=sdf([p.buffer(-.12) for k,p in BEDS if k!='dirt']);ab=sdf(ASPH);o[...,2]=np.maximum(o[...,2],gb);o[...,0]=np.where(g8[...,2]>120,o[...,0],np.maximum(o[...,0],np.minimum(ab,255)))
Image.fromarray(o).save(IN+'/game/data/ground.webp',lossless=True,method=6,quality=100);print('ground',os.path.getsize(IN+'/game/data/ground.webp')//1024,'КБ')
