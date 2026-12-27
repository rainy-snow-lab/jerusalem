# Склон Масличной горы и долина Кедрон: рисунок земли, маска надгробий, каменные стенки, деревья, сады Храмовой горы.
# python3 vale.py  (нужны /root/work/osm/*.parquet и d.json с высотами из игры, снимается d.js)
import sys,json,math,numpy as np,shapely,pandas as pd
from shapely import wkb
from PIL import Image,ImageDraw,ImageFilter
import scipy.ndimage as N, contourpy
sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
OUT='/root/work/game/data/';R=np.random.default_rng(7)
X0,Z0,W,H=868,-640,640,1280;K=2
HG=np.array(json.load(open('d.json'))['H']).reshape(366,286)
def gy(x,z):
    fx=np.clip((np.asarray(x,float)-560)/4,0,284.99);fz=np.clip((np.asarray(z,float)+700)/4,0,364.99);i=fx.astype(int);j=fz.astype(int);a=fx-i;b=fz-j
    return (HG[j,i]*(1-a)+HG[j,i+1]*a)*(1-b)+(HG[j+1,i]*(1-a)+HG[j+1,i+1]*a)*b
def load(f):
    d=pd.read_parquet('/root/work/osm/'+f+'.parquet');d['g']=[shapely.transform(wkb.loads(bytes(g)),lambda a:np.c_[(a[:,0]-35.2278)*94600,-(a[:,1]-31.7767)*110900]) for g in d.geometry];return d
BX=shapely.box(X0,Z0,X0+W,Z0+H);BM=shapely.box(560,-420,930,140)
lu,ld,inf,seg,bl=[load(f) for f in('land_use','land','infrastructure','segment','building')]
def at(d,k,x,z,t=6):
    for _,r in d.iterrows():
        c=r.g.centroid
        if r['class']==k and abs(c.x-x)<t and abs(c.y-z)<t:return r.g
    raise SystemExit(f'нет {k} {x},{z}')
sel=lambda d,k,b=BX:[r.g for _,r in d.iterrows() if r['class'] in k and r.g.intersects(b)]
park=at(lu,'park',1016,-202);bare=at(lu,'meadow',968,179);jew=shapely.union_all([at(lu,'cemetery',1423,187),at(lu,'cemetery',1127,38)]);mus=at(lu,'cemetery',916,-219)
jew=jew.union(shapely.box(1378,58,1424,128))  # на снимке ряды подходят к самой площадке
cem=shapely.union_all(sel(lu,['cemetery']));orch=sel(lu,['orchard']);frs=[g for g in sel(ld,['forest'])]
other=cem.difference(jew.buffer(.5)).difference(mus.buffer(.5))
WID=dict(secondary=10.5,tertiary=8.5,unclassified=5,residential=5.6,service=4)
lines=[(r['class'],r.g) for _,r in seg.iterrows() if r.g.intersects(BX) and r.g.geom_type=='LineString']
roads=shapely.union_all([g.buffer(WID[k]/2) for k,g in lines if k in WID]);walks=shapely.union_all([g.buffer(WID[k]/2+1.8) for k,g in lines if k in('secondary','tertiary')])
paths=shapely.union_all([g.buffer(1.0) for k,g in lines if k in('footway','path','steps','pedestrian')])
blds=[r.g for _,r in bl.iterrows() if r.g.intersects(BX) and r.g.geom_type in('Polygon','MultiPolygon')];BU=shapely.union_all(blds)
# ---------- маска надгробий, 1 м
def ras(g,s=1):
    im=Image.new('L',(W*s,H*s));d=ImageDraw.Draw(im)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon':continue
        d.polygon([((x-X0)*s,(z-Z0)*s) for x,z in p.exterior.coords],fill=1)
        for q in p.interiors:d.polygon([((x-X0)*s,(z-Z0)*s) for x,z in q.coords],fill=0)
    return np.array(im)
wl=[(r['class'],r.g) for _,r in inf.iterrows() if r.g.geom_type=='LineString' and r['class'] in('wall','retaining_wall','fence') and r.g.intersects(BX)]
WU=shapely.union_all([g for k,g in wl]);LOOK=shapely.unary_union([shapely.box(1422,58,1460,130),shapely.Polygon([(1414.6,74.5),(1424,65.5),(1424,120.5),(1414.6,111.5)])])
bad=shapely.union_all([roads.buffer(1.5),paths.buffer(.1),BU.buffer(1.6),WU.buffer(.9),LOOK])
M=np.zeros((H,W),np.uint8)
for k,g in((1,jew),(2,mus),(3,other)):M[ras(g.buffer(-1.5).difference(bad))>0]=k
print('надгробий, м²',[(M==k).sum() for k in(1,2,3)])
# ---------- стенки: террасы по горизонталям, подпорные стены дорог, ограды
walls=[]  # [вид, высота дм, точки]; вид 0 терраса (лицо справа по ходу), 1 ограда
xs=np.arange(X0-8,X0+W+8,4.);zs=np.arange(Z0-8,Z0+H+8,4.);GX,GZ=np.meshgrid(xs,zs);GH=N.gaussian_filter(gy(GX,GZ),1.6);cg=contourpy.contour_generator(xs,zs,GH)
def terr(poly,step,h,off=0,keep=1.,kind=0):
    poly=poly.difference(roads.buffer(3)).difference(BU.buffer(3))
    for lv in np.arange(math.floor(GH.min()/step)*step+off,GH.max(),step):
        for l in cg.lines(lv):
            if len(l)<4:continue
            q=shapely.LineString(l).simplify(1.).intersection(poly)
            for s in getattr(q,'geoms',[q]):
                if s.geom_type!='LineString' or s.length<14:continue
                c=np.array(s.segmentize(9).coords)+0
                a=c[len(c)//2];b=c[len(c)//2-1];t=a-b;n=np.array([-t[1],t[0]])/np.hypot(*t)  # справа (x вправо, z вниз)
                if gy(*(a+n*5))>gy(*(a-n*5)):c=c[::-1]
                if R.random()<keep:walls.append([kind,round(h*(.8+R.random()*.4)*10),np.round(c*10).astype(int).ravel().tolist()])
terr(park,2.5,1.7);terr(at(lu,'orchard',1180,-167,30),3.,1.6)
for g in orch:
    if g.centroid.y<-250:terr(g.intersection(BX),4.,1.5,1.,.8)
terr(mus.buffer(-2),4.5,1.,2.,kind=1)
terr(jew.difference(LOOK.buffer(16)),6.5,.9,1.,.75,kind=1)
nt=len(walls)
hof=[g for k,g in lines if k in('tertiary','secondary') and g.intersects(shapely.box(880,-420,1240,330))]
for g in shapely.line_merge(shapely.union_all(hof)).geoms if len(hof)>1 else hof:
    for sd in(-1,1):
        o=g.offset_curve(sd*7.6)
        for s in getattr(o,'geoms',[o]):
            s=s.intersection(shapely.box(884,-440,1240,330)).difference(shapely.union_all([q.buffer(7.4) for q in hof])).difference(paths.buffer(1)).difference(BU.buffer(.5))
            for s in getattr(s,'geoms',[s]):
                if s.geom_type!='LineString' or s.length<8:continue
                c=np.array(s.simplify(.3).segmentize(10).coords);mid=s.interpolate(.5,normalized=True);q=g.interpolate(g.project(mid));up=gy(mid.x,mid.y)-gy(q.x,q.y)
                m=c[len(c)//2];t=c[len(c)//2]-c[len(c)//2-1];n=np.array([-t[1],t[0]]);d=np.array([q.x-mid.x,q.y-mid.y])
                if up>0: # склон выше дороги: подпорная стена лицом к дороге
                    if n@d<0:c=c[::-1]
                    walls.append([0,22,np.round(c*10).astype(int).ravel().tolist()])
                else: walls.append([1,11,np.round(c*10).astype(int).ravel().tolist()])
for k,g in wl:
    if g.length<6 or g.centroid.x<930:continue
    walls.append([1,20 if k!='fence' else 9,np.round(np.array(g.simplify(.3).segmentize(12).coords)*10).astype(int).ravel().tolist()])
for g in getattr(jew.boundary,'geoms',[jew.boundary]):
    g=g.difference(roads.buffer(3)).difference(LOOK.buffer(20)).difference(WU.buffer(4)).difference(paths.buffer(2.5)).intersection(BX)
    for s in getattr(g,'geoms',[g]):
        if s.geom_type=='LineString' and s.length>8:walls.append([1,14,np.round(np.array(s.simplify(.4).segmentize(12).coords)*10).astype(int).ravel().tolist()])
ow=[]
for k,h,p in walls: # у самой площадки стенок не ставим
    g=shapely.LineString(np.array(p).reshape(-1,2)/10).difference(LOOK.buffer(20))
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='LineString' and q.length>5:ow.append([k,h,np.round(np.array(q.coords)*10).astype(int).ravel().tolist()])
walls=ow
print('стен',len(walls),'террас',nt,'длина',round(sum(np.hypot(*np.diff(np.array(w[2]).reshape(-1,2),axis=0).T).sum() for w in walls)/10))
# ---------- деревья: вид 1 сосна, 2 олива, 3 кипарис, 6 куст
T=[];from scipy.spatial import cKDTree
no=shapely.union_all([roads.buffer(2.2),paths.buffer(.8),BU.buffer(2.2),LOOK.buffer(14)])
def sow(poly,sp,kinds,p=1.,sc=(.85,1.2)):
    poly=poly.difference(no)
    if poly.is_empty:return
    a,b,c,d=poly.bounds;n=int((c-a)*(d-b)/sp/sp*6)+20;P=np.c_[R.uniform(a,c,n),R.uniform(b,d,n)];P=P[shapely.contains_xy(poly,P[:,0],P[:,1])];keep=[]
    for q in P:
        if all((q[0]-k[0])**2+(q[1]-k[1])**2>sp*sp for k in keep[-9999:]):keep.append(q)
    for q in keep:
        if R.random()<p:T.append((q[0],q[1],R.choice(list(kinds),p=list(kinds.values())),R.uniform(*sc)))
def row(pts,sp,k,s):
    g=shapely.LineString(pts)
    for d in np.arange(0,g.length,sp):
        q=g.interpolate(d+R.uniform(-.6,.6));T.append((q.x,q.y,k,s*R.uniform(.8,1.15)))
sow(park,8.2,{2:.93,6:.07},.62)
for g in orch:sow(g.intersection(BX),8 if g.centroid.y>-250 else 9.5,{2:.8,1:.1,3:.1},.72)
for g in frs:
    if g.intersects(BX) and g.centroid.x>930:sow(g.intersection(BX),5.6,{1:.6,3:.32,2:.08},.95,(.95,1.4))
sow(mus,15,{2:.5,6:.45,3:.05},.5,(.6,1.));sow(bare,17,{6:.7,2:.3},.35,(.8,1.7));sow(jew,24,{6:.8,2:.12,3:.08},.42,(.5,1.))
sow(shapely.box(885,60,960,128).difference(BU),9,{2:.5,6:.5},.7)
row([(1012,22),(1020,8),(1034,-4)],4.2,3,1.05);row([(1036,-34),(1044,-72)],4.4,3,1.1);row([(1062,-98),(1080,-126),(1104,-150)],4.4,3,1.15)
for x,z,s in((931,138,1.5),(938,132,1.6),(956,113,1.6),(962,117,1.4),(1027,83,1.7),(1024,63,1.5),(1015,72,1.2),(900,150,1.5)):T.append((x,z,6 if s<1.5 else 1,s if s<1.5 else .8))
for _,r in ld.iterrows():
    if r['class']=='tree' and r.g.within(BX) and r.g.x>930 and not no.contains(r.g):T.append((r.g.x,r.g.y,2,1.2))
t=np.array([(a,b) for a,b,_,_ in T]);kd=cKDTree(t);drop=set()
for i,j in kd.query_pairs(3.2):drop.add(max(i,j))
T=[q for i,q in enumerate(T) if i not in drop];nv=len(T)
# ---------- Храмовая гора
MT=shapely.Polygon(np.array(json.load(open('d.json'))['mount']).reshape(-1,2)[:-1]).buffer(-4)
onb=[r.g for _,r in bl.iterrows() if r.g.intersects(BM) and r.g.geom_type in('Polygon','MultiPolygon') and not(r.g.area>3000 and False)];OB=shapely.union_all(onb).buffer(1.6)
gard=[];up=at(lu,'pedestrian',722,-170,8);UP=up.buffer(2.5)
gs=[g for g in sel(ld,['forest'],BM) if g.centroid.x<900 and g.intersects(MT)]+[g for g in sel(lu,['garden','flowerbed','grass'],BM) if g.within(MT.buffer(6))]
for g in gs:
    g=g.intersection(MT).difference(UP).difference(OB)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type=='Polygon' and p.area>25:gard.append(shapely.Polygon(p.exterior).simplify(.4))
no=OB;n0=len(T)
for g in gard:
    if g.centroid.y>-60:sow(g,6,{2:.6,3:.3,1:.1},.9,(.95,1.3))
    elif g.centroid.x>770:sow(g,5.0,{1:.66,3:.2,2:.14},.98,(1.15,1.55))
    else:sow(g,5.6,{1:.45,3:.3,2:.25},.93,(1.,1.4))
row([(826,-70),(840,40)],7,3,1.2);row([(700,-62),(780,-52)],8,3,1.1)
print('деревьев',nv,'на горе',len(T)-n0,'садов',len(gard),'верх',round(up.area),len(up.exterior.coords))
# ---------- рисунок земли
def L(g,b=0):
    a=ras(g,K).astype(np.float32);return N.gaussian_filter(a,b) if b else a
hh,ww=H*K,W*K
def ns(s,seed):
    r=np.random.default_rng(seed).random((max(2,int(hh/s))+2,max(2,int(ww/s))+2)).astype(np.float32);return np.asarray(Image.fromarray(r).resize((ww,hh),Image.BICUBIC))
n1,n2,n3,n4=ns(60,1),ns(14,2),ns(4,3),ns(1.3,4)
C=lambda r,g,b:np.array([r,g,b],np.float32)
mix=lambda a,c,m:a+(c-a)*m[...,None]
dry=C(176,152,112);im=np.empty((hh,ww,3),np.float32);im[:]=dry;im=mix(im,C(146,138,88),np.clip((n1*.6+n2*.5-.45)*2.2,0,.75));im=mix(im,C(196,178,146),np.clip((n2*.5+n3*.6-.62)*3,0,.7))
im=mix(im,C(206,194,168),np.clip((n3*.55+n4*.6-.80)*6,0,.8)*.8) # камни
for g in orch:im=mix(im,C(166,142,100),L(g.intersection(BX),2)*.5)
for g in frs:im=mix(im,C(112,104,66),L(g.intersection(BX),3)*.7)
grd=L(cem,1.5);im=mix(im,C(200,186,160)*1.0,grd*.85);im=mix(im,C(150,136,108),grd*np.clip((n2*.4+n3*.7-.55)*2.4,0,.6))
Mk=np.asarray(Image.fromarray((M>0).astype(np.uint8)*255).resize((ww,hh),Image.BILINEAR),np.float32)/255;im=mix(im,C(128,113,90),Mk*.62)
im=mix(im,C(208,196,170),L(paths,.8)*.8);im=mix(im,C(204,198,184),L(walks,.6)*.9);im=mix(im,C(104,103,102)*1.0,L(roads,.6)*(.9+.1*n3));
mk=Image.new('L',(ww,hh));d=ImageDraw.Draw(mk)
for k,g in lines:
    if k in('secondary','tertiary'):
        for s in np.arange(2,g.length,7):
            a,b=g.interpolate(s),g.interpolate(min(s+3,g.length));d.line([((q.x-X0)*K,(q.y-Z0)*K) for q in(a,b)],fill=255)
im=mix(im,C(225,225,220),np.asarray(mk,np.float32)/255*.7)
im*=1-.42*np.clip(L(BU.buffer(1.2),2.5)-L(BU,.5)*.6,0,1)[...,None]
sh=Image.new('L',(ww,hh));d=ImageDraw.Draw(sh)
for k,h,p in walls:
    q=np.array(p).reshape(-1,2)/10
    for a,b in zip(q[:-1],q[1:]):
        t=(b-a)/max(np.hypot(*(b-a)),.1);n=np.array([-t[1],t[0]])*.9;d.line([((v+n-[X0,Z0])*K).tolist()[i] for v in(a,b) for i in(0,1)],fill=150,width=3)
for x,z,k,s in T[:nv]:
    r={1:3.4,2:2.4,3:1.3,6:1.2}[int(k)]*s*K;d.ellipse([(x-X0)*K-r,(z-Z0)*K-r,(x-X0)*K+r,(z-Z0)*K+r],fill=165)
im*=1-.55*(N.gaussian_filter(np.asarray(sh,np.float32)/255,1.6))[...,None]
im=np.clip(im*(.93+.14*n4[...,None]),0,255).astype(np.uint8);I=Image.fromarray(im);I.save(OUT+'vale.webp',quality=70,method=6);I.resize((ww//2,hh//2),Image.LANCZOS).save(OUT+'valem.webp',quality=74,method=6);I.save('vale.png')
# ---------- упаковка
def enc(T):
    a=np.zeros(len(T),dtype=[('x','<i2'),('z','<i2'),('k','u1'),('s','u1')]);a['x']=[round(q[0]*16) for q in T];a['z']=[round(q[1]*16) for q in T];a['k']=[int(q[2]) for q in T];a['s']=[round(q[3]*100) for q in T];return a[np.argsort(a['z'],kind='stable')]
r2=lambda g:np.round(np.array(g.exterior.coords if g.geom_type=='Polygon' else g.coords)[:-1]*10).astype(int).ravel().tolist()
RW=[np.round(np.array(r.g.simplify(.2).coords)*10).astype(int).ravel().tolist() for _,r in inf.iterrows() if r['class']=='retaining_wall' and r.g.geom_type=='LineString' and r.g.within(UP.buffer(6))]
J=dict(box=[X0,Z0,W,H],m=pack.z([(M.tobytes(),[(1,1,0)])]),w=walls,t=pack.z([(enc(T).tobytes(),[(6,1,0),(6,2,0)])]),nv=nv,g=[r2(g) for g in gard],up=r2(up.simplify(.3)),aq=r2(at(bl,'mosque',736,64,4).simplify(.3)))
hs=[]
for g in blds:
    c=g.centroid
    if jew.buffer(3).contains(c) and g.area<900 and 1100<c.x<1500 and not (abs(c.x-1335)<9 and abs(c.y+143)<9):
        q=np.array(g.minimum_rotated_rectangle.exterior.coords)[:3];u=q[1]-q[0];v=q[2]-q[1]
        if np.hypot(*u)<np.hypot(*v):u,v=v,u
        m=np.array(g.minimum_rotated_rectangle.exterior.coords)[:4].mean(0);hs.append([round(float(m[0]),1),round(float(m[1]),1),round(float(np.hypot(*u)),1),round(float(np.hypot(*v)),1),round(math.atan2(u[1],u[0]),3)])
J['h']=hs;print('дома на кладбище',hs)
s=json.dumps(J,separators=(',',':')).encode();json.dump(pack.z([(s,[(1,1,0)])]),open(OUT+'vale.z.json','w'),separators=(',',':'))
import os;print({f:os.path.getsize(OUT+f) for f in('vale.webp','valem.webp','vale.z.json')})
Image.fromarray((M*80).astype(np.uint8)).save('mask.png')
