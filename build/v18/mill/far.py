# Окрестности города: рельеф 25 м, спутниковый альбедо, дороги и парки с карты, дома прямоугольниками, деревья по NDVI
import sys,json,math,base64,time,random;sys.path.insert(0,'/root/work/scripts');sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13')
import numpy as np,pyarrow.parquet as pq,shapely,shapely.geometry as SG
from scipy import ndimage as N
from PIL import Image,ImageDraw
import dem;from geo import xy,ll,KX,KY,LON0,LAT0
from sat import T as UTM
import pack
R=np.random.default_rng(5);T0=time.time();SRC='/mnt/project-files/jerusalem-walk/build/v14/src/'
C=json.load(open(SRC+'city.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w'],C['h'];X1,Z1=X0+W,Z0+H
terr=np.frombuffer(base64.b64decode(json.load(open(SRC+'terrain.b64.json'))),'<u2').reshape(H//4+1,W//4+1)/100-100
def edge(x,z): return N.map_coordinates(terr,[(np.clip(z,Z0,Z1)-Z0)/4,(np.clip(x,X0,X1)-X0)/4],order=1,mode='nearest')
dout=lambda x,z:np.hypot(np.maximum(np.maximum(X0-x,x-X1),0),np.maximum(np.maximum(Z0-z,z-Z1),0))
# ---- рельеф
def grid(x0,z0,n,m,st,op,sig):
    M=max(300,3*st);A,T=dem.win(x0-M,z0-M,x0+(n-1)*st+M,z0+(m-1)*st+M)
    if op:A=N.grey_opening(A,size=(op,op))
    A=N.gaussian_filter(A.astype('f4'),sig);xx,zz=np.meshgrid(x0+np.arange(n)*st,z0+np.arange(m)*st)
    lo=xx/KX+LON0;la=-zz/KY+LAT0;return xx,zz,N.map_coordinates(A,[(la-T.f)/T.e-.5,(lo-T.c)/T.a-.5],order=1,mode='nearest')-700
xx,zz,Y=grid(-7000,-7000,561,561,25,4,1.1);d=dout(xx,zz);k=np.clip(d/170,0,1);k=k*k*(3-2*k);Y=edge(xx,zz)*(1-k)+Y*k
gy=lambda x,z:N.map_coordinates(Y,[(np.asarray(z)+7000)/25,(np.asarray(x)+7000)/25],order=1,mode='nearest')
Ox,Oz,Ow=grid(-21000,-24000,190,170,500,0,8)
print('рельеф',Y.min(),Y.max(),Ow.shape,Ow.min(),Ow.max(),round(time.time()-T0))
# ---- альбедо спутника в нашей сетке
B={b:np.load(b+'.npy').astype('f4')/10000 for b in('B04','B03','B02','B08')};TX,TZ=703510.,3525300.
e0,n0=UTM.transform(LON0,LAT0);e1,n1=UTM.transform(LON0+1000/KX,LAT0);e2,n2=UTM.transform(LON0,LAT0-1000/KY)
def samp(a,x,z,ox=TX,oz=TZ,st=10.,order=1): # местные метры -> UTM (аффинно)
    E=e0+x*(e1-e0)/1000+z*(e2-e0)/1000;S=n0+x*(n1-n0)/1000+z*(n2-n0)/1000;return N.map_coordinates(a,[(oz-S)/st-.5,(E-ox)/st-.5],order=order,mode='nearest')
def rgb(x,z,order=3): return np.stack([samp(B[b],x,z,order=order) for b in('B04','B03','B02')],-1)
ndvi=(B['B08']-B['B04'])/(B['B08']+B['B04']+1e-4)
srgb=lambda v:np.where(v<.0031308,v*12.92,1.055*np.clip(v,1e-6,1)**(1/2.4)-.055)
save=lambda a,f,q:Image.fromarray(np.clip(srgb(a)*255,0,255).astype('u1')).save(f,quality=q,method=6)
# ---- карта
def rows(t): return pq.read_table(t+'.parquet').to_pylist()
def geom(r):
    g=shapely.from_wkb(r['geometry']);return shapely.transform(g,lambda a:np.c_[(a[:,0]-LON0)*KX,-(a[:,1]-LAT0)*KY])
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>4]
bl=[]
for r in rows('building'):
    if r.get('is_underground'):continue
    for p in polys(geom(r).buffer(0)):bl.append((r,p))
sg=[(r,geom(r)) for r in rows('segment') if r['subtype']=='road'];lu=[(r,geom(r)) for r in rows('land_use')]
print('дома',len(bl),'дороги',len(sg),round(time.time()-T0))
WID={'motorway':14,'trunk':13,'primary':12,'secondary':10,'tertiary':8,'residential':6,'unclassified':6,'service':4,'living_street':5,'pedestrian':4,'footway':2,'steps':2,'path':1.6,'track':3,'cycleway':2}
def ortho(x0,z0,w,h,px,f,q,ss=2,minw=0):
    n,m=int(w/px),int(h/px);x,z=np.meshgrid(x0+(np.arange(n)+.5)*px,z0+(np.arange(m)+.5)*px);a=rgb(x,z)
    s=ss/px;I=Image.new('L',(n*ss,m*ss));D=ImageDraw.Draw(I);tr=lambda P:[((u-x0)*s,(v-z0)*s) for u,v in P]
    G_=Image.new('L',(n*ss,m*ss));Dg=ImageDraw.Draw(G_);Bm=Image.new('L',(n*ss,m*ss));Db=ImageDraw.Draw(Bm)
    for r,g in lu:
        if r['class'] in('park','garden','grass','golf_course','recreation_ground','playground','village_green'):
            for p in polys(g):Dg.polygon(tr(p.exterior.coords),fill=255)
    for r,g in sg:
        if g.geom_type!='LineString' or any('is_tunnel' in y['values'] for y in(r['road_flags'] or [])):continue
        wd=WID.get(r['class'],3)
        if wd<minw:continue
        D.line(tr(g.coords),fill=255 if wd>2.5 else 110,width=max(1,round(wd*s)),joint='curve')
    for r,p in bl:Db.polygon(tr(p.exterior.coords),fill=255)
    dn=lambda i:np.asarray(i.resize((n,m),Image.BOX),'f4')[...,None]/255
    road,gr,bd=dn(I),dn(G_),dn(Bm);nz=N.gaussian_filter(R.normal(size=(m,n)),.8)[...,None];nz/=nz.std()
    lum=a.mean(-1,keepdims=True);a=a*(1+.05*nz)
    a=a*(1-gr*.55)+np.array([.10,.135,.055])*(1+.12*nz)*gr*.55 # парки
    asph=np.array([.115,.115,.12])*(1+.05*nz);a=a*(1-road*.8)+asph*road*.8
    a=a*(1-bd*.5)+np.array([.30,.27,.22])*bd*.5
    save(a,f,q);print(f,n,m,a.mean((0,1)),round(time.time()-T0));return a
WX0,WZ0,WW,WH=-3200,-2560,5632,4864
ortho(WX0,WZ0,WW,WH,2.75,'out/farn.webp',72)
ortho(WX0,WZ0,WW,WH,5.5,'out/farnm.webp',74)
ortho(-7000,-7000,14000,14000,10,'out/farw.webp',72,1,8)
wb={b:np.load('w_'+b+'.npy').astype('f4')/10000 for b in('B04','B03','B02')};st=109800/1373
xo,zo=np.meshgrid(-21000+(np.arange(700)+.5)*135,-24000+(np.arange(620)+.5)*135)
o=np.stack([samp(wb[b],xo,zo,699960.,3600000.,st) for b in('B04','B03','B02')],-1)
E_=e0+xo;bad=(E_<700200);med=np.array([.13,.14,.08]);o=np.where(bad[...,None],med,o);save(o,'out/faro.webp',74)
# ---- дома прямоугольниками
def obb(p):
    r=p.minimum_rotated_rectangle
    if r.geom_type!='Polygon':return None
    c=np.array(r.exterior.coords)[:4];a,b=c[1]-c[0],c[2]-c[1];la,lb=np.hypot(*a),np.hypot(*b)
    if la<lb:a,la,lb=b,lb,la
    return c.mean(0),la,lb,math.atan2(a[1],a[0])%math.pi,la*lb
def split(p,dep=0):
    o=obb(p)
    if o is None:return []
    if dep>2 or p.area<130 or (p.area/o[4]>.8 and o[1]<120):return [(p,o)]
    c,l,w,t,_=o;u=np.array([math.cos(t),math.sin(t)]);v=np.array([-u[1],u[0]]);best=None
    for ax,L_ in((u,l),(v,w)):
        for f in(-.2,0,.2):
            q=c+ax*f*L_;nx=np.array([-ax[1],ax[0]]);S=SG.LineString([q-nx*400,q+nx*400])
            try:P_=[x for x in shapely.ops.split(p,S).geoms if x.area>12]
            except Exception:continue
            if len(P_)<2:continue
            s=sum((obb(x) or [0,0,0,0,x.area])[4] for x in P_)
            if best is None or s<best[0]:best=(s,P_)
    if best is None or (best[0]>o[4]*.93 and o[1]<120):return [(p,o)]
    return sum((split(x,dep+1) for x in best[1]),[])
import shapely.ops
A2,T2=dem.win(-7300,-7300,7300,7300);op=N.gaussian_filter(N.grey_opening(A2,size=(4,4)),1.);DS=N.maximum_filter(A2,2)-op
ds=lambda x,z:N.map_coordinates(DS,[((-z/KY+LAT0)-T2.f)/T2.e-.5,((x/KX+LON0)-T2.c)/T2.a-.5],order=1,mode='nearest')
CX=np.array([(p.centroid.x,p.centroid.y) for _,p in bl]);DSV=ds(CX[:,0],CX[:,1]);RGB=rgb(CX[:,0],CX[:,1],1);DO=dout(CX[:,0],CX[:,1])
JB=C.get('_');out=[];near=[]
LM={'Church of All Nations','Church of Mary Magdalene','Dominus Flevit Church','Chapel of the Ascension','Marom Tower','Saint Andrews','Tomb of Absalom','Tomb of Zacharias','Augusta Victoria Hospital','Teddy Stadium','Pais Arena','Holyland-Tower'}
WB=SG.box(X0+4,Z0+4,X1-4,Z1-4);h2=lambda i,s:(math.sin(i*12.9898+s*78.233)*43758.5453)%1
for i,((r,p),c,dz,co,do) in enumerate(zip(bl,CX,DSV,RGB,DO)):
    if WB.contains(p) or p.area<14:continue
    nm=(r.get('names') or {});en=dict(nm.get('common') or []).get('en') or nm.get('primary') or ''
    if en in LM or max(abs(c))>6900:continue
    east=c[0]>950 or (c[0]>330 and c[1]>650) or (c[0]>150 and c[1]<-1000);a=p.area;q=h2(i,1)
    if r.get('height'):h=r['height']
    elif r.get('num_floors'):h=3.2*r['num_floors']+1
    else:
        fl=1 if a<45 else 1+q*2 if a<90 else 2+q*2.2 if a<220 else 2.6+q*2.6 if a<500 else 3+q*3
        if east and a>90:fl+=.6
        h=round(fl)*3.1+.9
        if dz>9 and a>150:h=max(h,min(dz*1.35,48))
        if a>2500 and dz<7:h=min(h,11)
    red=co[0]/(co[1]+1e-3);roof=1 if red>1.32 and co[0]<.32 and 50<a<900 and not east else 0
    if do<70 or (c[1]>Z1-10 and c[1]<1010 and -720<c[0]<420): near.append((r,p,h,roof,east));continue
    for sp,o in split(p):
        (x,z),l,w,t,_=o
        if w<2.5:continue
        out.append((x,z,min(l,127),min(w,127),t,h,(roof and w<22)|(int(east)<<1)|(int(h2(i,2)*8)<<2)|(int(co.mean()>.2)<<5),max(l,w)*h/ (math.hypot(x-(-100),z-0)+300)))
out.sort(key=lambda o:-o[7]);print('прямоугольников',len(out),'ближних домов',len(near),round(time.time()-T0))
a=np.zeros(len(out),dtype=[('x','<i2'),('z','<i2'),('l','u1'),('w','u1'),('t','u1'),('h','u1'),('s','u1'),('p','u1')])
o=np.array([q[:7] for q in out]);a['x']=np.round(o[:,0]*4);a['z']=np.round(o[:,1]*4);a['l']=np.round(o[:,2]*2);a['w']=np.round(o[:,3]*2);a['t']=np.round(o[:,4]/math.pi*256)%256;a['h']=np.clip(np.round(o[:,5]*2),1,255);a['s']=o[:,6]
# ---- деревья: NDVI, не на домах и не на дорогах
tr=[]
def trees(x0,z0,x1,z1,st,far):
    gx,gz=np.meshgrid(np.arange(x0,x1,st),np.arange(z0,z1,st));gx=(gx+R.uniform(-.45,.45,gx.shape)*st).ravel();gz=(gz+R.uniform(-.45,.45,gz.shape)*st).ravel()
    m=dout(gx,gz)>(3 if not far else 900)
    if far:m&=True
    else:m&=dout(gx,gz)<=900
    gx,gz=gx[m],gz[m];v=samp(ndvi,gx,gz);dk=samp(B['B04'],gx,gz);m=(v>.40)&(dk<.13)&(R.random(len(v))<np.clip((v-.36)*3.2,0,.95));return gx[m],gz[m],v[m]
def clean(x,z):
    t=shapely.STRtree([p.buffer(1.5) for _,p in bl]);pt=shapely.points(x,z);bad=np.zeros(len(x),bool);bad[t.query(pt,predicate='intersects')[0]]=1
    rd=[g.buffer(WID.get(r['class'],3)/2+1.2) for r,g in sg if g.geom_type=='LineString' and WID.get(r['class'],3)>1.7];t=shapely.STRtree(rd);bad[t.query(pt,predicate='intersects')[0]]=1;return ~bad
x,z,v=trees(-2600,-2200,1960,1720,8.5,0);x2,z2,v2=trees(-4200,-4000,4200,4200,17,1);x=np.r_[x,x2];z=np.r_[z,z2];v=np.r_[v,v2];m=clean(x,z);x,z,v=x[m],z[m],v[m];print('деревья',len(x),'до 130 м',(dout(x,z)<130).sum(),round(time.time()-T0))
i=np.argsort(dout(x,z));x,z=x[i],z[i];t=np.zeros(len(x),dtype=[('x','<i2'),('z','<i2'),('k','u1'),('s','u1')]);t['x']=np.round(x*4);t['z']=np.round(z*4);q=R.random(len(x));ol=(x>950)&(z>-700)&(z<400);t['k']=np.where(ol,np.where(q<.55,2,np.where(q<.8,3,1)),np.where(q<.42,1,np.where(q<.62,3,np.where(q<.8,0,2))));t['s']=np.round(R.uniform(.75,1.35,len(x))*100)
np.save('out/trees.npy',t)
import pickle;pickle.dump([(shapely.to_wkb(p),h,roof,east) for r,p,h,roof,east in near],open('out/near.pkl','wb'))
J=lambda b,o:pack.z([(b,o)]);O2=[(2,2,0),(2,2,1)]
json.dump(dict(h=J(np.round((Y+200)*50).clip(0,65535).astype('<u2').tobytes(),O2),o=J(np.round((Ow+1200)*20).clip(0,65535).astype('<u2').tobytes(),O2),b=J(a.tobytes(),[(10,1,0),(10,2,0)]),t=J(t.tobytes(),[(6,1,0),(6,2,0)]),n=len(a),nt=len(t),tex=[WX0,WZ0,WW,WH]),open('out/around.z.json','w'),separators=(',',':'))
import os
for f in os.listdir('out'):print(f,os.path.getsize('out/'+f))
print(round(time.time()-T0),'с')
# ---- могилы Масличной горы и ближние дома для общей сборки
if 1:
    cem=[g.buffer(-1.5) for r,g in lu if r['class']=='cemetery' and 1040<g.centroid.x<1650 and -240<g.centroid.y<500];cu=shapely.union_all(cem)
    hole=shapely.union_all([p.buffer(2) for _,p in bl if 1000<p.centroid.x<1900 and -300<p.centroid.y<520]+[g.buffer(2.5) for r,g in sg if g.geom_type=='LineString' and 1000<g.centroid.x<1900 and -300<g.centroid.y<520]);cu=cu.difference(hole)
    gx,gz=np.meshgrid(np.arange(1040,1850,2.6),np.arange(-240,495,3.6));gx=gx+R.uniform(-.35,.35,gx.shape);gz=gz+R.uniform(-.25,.25,gz.shape);m=shapely.contains_xy(cu,gx,gz)&(R.random(gx.shape)<.86);gx,gz=gx[m],gz[m];i=R.permutation(len(gx));gx,gz=gx[i],gz[i]
    gr=np.zeros(len(gx),dtype=[('x','<i2'),('z','<i2')]);gr['x']=np.round(gx*16);gr['z']=np.round(gz*16);print('могилы',len(gx))
    j=json.load(open('out/around.z.json'));j['g']=J(gr.tobytes(),[(4,1,0),(4,2,0)]);json.dump(j,open('out/around.z.json','w'),separators=(',',':'));print(os.path.getsize('out/around.z.json'))
