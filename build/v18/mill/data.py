# Правки данных мира: ближние дома за границей, высоты домов у мельницы, площадка мельницы, деревья за границей
import json,base64,pickle,shapely,numpy as np,sys,math
sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
from shapely.geometry import Polygon,Point
SRC='/mnt/project-files/jerusalem-walk/build/v14/src/';OUT='/root/work/mill/src/';import os;os.makedirs(OUT,exist_ok=True)
B=json.load(open(SRC+'buildings.json'));C=json.load(open(SRC+'city.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w'],C['h']
T=np.frombuffer(base64.b64decode(json.load(open(SRC+'terrain.b64.json'))),'<u2').reshape(H//4+1,W//4+1)/100-100
import re
A=json.load(open('out/around.z.json'))
def unz(z):
    import zlib;b=zlib.decompress(base64.b64decode(z[3]),31);o=0;r=b''
    for n,s,w,d in z[2]:r+=pack.dec(b[o:o+n],s,w,d);o+=n
    return r
Y=np.frombuffer(unz(A['h']),'<u2').reshape(561,561)/50-200
from scipy import ndimage as N
gyo=lambda x,z:float(N.map_coordinates(Y,[[(z+7000)/25],[(x+7000)/25]],order=1)[0])
def gy(x,z):
    if X0<=x<=X0+W and Z0<=z<=Z0+H:return float(N.map_coordinates(T,[[(z-Z0)/4],[(x-X0)/4]],order=1)[0])
    return gyo(x,z)
# --- рельеф у мельницы: ровная терраса мельницы и смотровая площадка
zz,xx=np.mgrid[0:H//4+1,0:W//4+1];wx,wz=xx*4+X0,zz*4+Z0;T=T.copy();Told=T.copy()
MILL=Polygon([(-329,564.6),(-352.6,564),(-358.7,571.3),(-354.5,585.5),(-345,611),(-331,624),(-321.5,621),(-321.8,586),(-329.5,585)])
def dist(P): return shapely.distance(P,shapely.points(wx,wz))
# --- высоты: Йемин-Моше один-два этажа, Мишкенот одноэтажный
FL={2399:(4.4,1,0),2400:None,2401:(4.6,1,0),2402:(3.6,1,0),2403:(5.4,1,0),2404:(5.2,1,0),2405:(3.6,1,0),2406:(4.8,1,0),2548:(4.2,1,0)}
r=np.random.default_rng(3)
for i in range(2393,2439):
    b=B[i];c=np.array(b[8]).reshape(-1,2).mean(0)/10
    if i in FL:
        if FL[i] is None:continue
        b[1],b[0],b[2]=FL[i];b.append if 0 else None
    elif -335<c[0]<-205 and 380<c[1]<575:
        b[1]=round(float(r.choice([6.2,6.8,7.2,8.6],p=[.35,.3,.2,.15])),1);b[0]=0 if r.random()<.45 else 1;b[2]=1 if r.random()<.62 else 0
for i in (2438,2424,2423):print(i,B[i][:6])
n0=len(B)
# --- дома за границей мира
near=pickle.load(open('out/near.pkl','rb'));k=0
def fr(p):
    p=p.simplify(.35);p=p if p.geom_type=='Polygon' else max(p.geoms,key=lambda q:q.area);p=shapely.geometry.polygon.orient(p,1);return p
smp=[b for b in B if b[11]!=B[0][11]][:1]
print('знак обхода',{(b[11]) for b in B[:50]},[ (b[11],Polygon(np.array(b[8]).reshape(-1,2)).exterior.is_ccw) for b in B[:4]])
for w,h,roof,east in near:
    p=fr(shapely.from_wkb(w))
    if p.area<18:continue
    q=np.round(np.array(p.exterior.coords)[:-1]*10).astype(int);g=[gy(*(v/10)) for v in q];sg=1 if Polygon(q).exterior.is_ccw==Polygon(np.array(B[0][8]).reshape(-1,2)).exterior.is_ccw and B[0][11]==1 or (Polygon(q).exterior.is_ccw!=Polygon(np.array(B[0][8]).reshape(-1,2)).exterior.is_ccw and B[0][11]==-1) else -1
    s=3 if h>45 else 2 if h>13 else (1 if r.random()<.7 else 2)
    B.append([s,round(float(h),1),int(roof),0,round(min(g)+700,1),round(max(g)+700,1),0,0,q.ravel().tolist(),'1'*len(q),[],sg]);k+=1
print('домов было',n0,'добавлено',k)
# --- деревья за границей рядом с миром
t=np.load('out/trees.npy');x,z=t['x']/4,t['z']/4;dd=np.hypot(np.maximum(np.maximum(X0-x,x-X0-W),0),np.maximum(np.maximum(Z0-z,z-Z0-H),0))
m=(dd<70)|((z>Z0+H)&(z<1010)&(x>-720)&(x<420));K={1:1,3:3,0:0,2:2}
bp=shapely.STRtree([Polygon(np.array(b[8]).reshape(-1,2)/10).buffer(1.2) for b in B]);n1=len(C['trees'])
for a,b,kk,s in zip(x[m],z[m],t['k'][m],t['s'][m]):C['trees'].append([round(float(a),1),round(float(b),1),K[int(kk)]])
C['trees']=[q for q in C['trees'] if not(MILL.buffer(1).contains(Point(q[0],q[1])))]
print('деревья',n1,len(C['trees']))
json.dump(B,open(OUT+'buildings.json','w'),separators=(',',':'),ensure_ascii=False);json.dump(C,open(OUT+'city.json','w'),separators=(',',':'),ensure_ascii=False)
tb=np.round((T+100)*100).astype('<u2').tobytes()
g='/root/work/game/data/'
json.dump(pack.z([(tb,pack.ALL)]),open(g+'terrain.z.json','w'),separators=(',',':'))
for f in('buildings','city'):json.dump(pack.z([(open(OUT+f+'.json','rb').read(),[(1,1,0)])]),open(g+f+'.z.json','w'),separators=(',',':'))
json.dump(base64.b64encode(tb).decode(),open(OUT+'terrain.b64.json','w'))
import shutil
for f in('around.z.json','farn.webp','farnm.webp','farw.webp','faro.webp'):shutil.copy('out/'+f,g+f)
print({f:os.path.getsize(g+f) for f in os.listdir(g)})
# --- карта высот домов: новые высоты у мельницы
from PIL import Image,ImageDraw
im=Image.open('/mnt/project-files/jerusalem-walk/game/data/height.webp');print(im.mode,im.size);a=np.asarray(im.convert('RGB')).copy()
I=Image.fromarray(a[:,:,0].copy());D=ImageDraw.Draw(I)
for i in list(range(2393,2439)):
    b=B[i];D.polygon([(q[0]/10-X0,q[1]/10-Z0) for q in np.array(b[8]).reshape(-1,2)],fill=0 if i==2400 else int(min(255,b[1]*3)))
D.ellipse((-343-4-X0,573-4-Z0,-343+4-X0,573+4-Z0),fill=42)
h=np.asarray(I);Image.fromarray(np.stack([h]*3,-1)).save(g+'height.webp',lossless=True,method=6);print('height',os.path.getsize(g+'height.webp'))

# --- земля: сады на склоне под Мишкенот-Шеананим, мощёная дорожка вдоль дома
a=np.asarray(Image.open('/mnt/project-files/jerusalem-walk/game/data/ground.webp').convert('RGB')).copy().astype(int)
yy,xw=np.mgrid[0:1920,0:2560];pt=shapely.points(xw[1700:,1200:1500]+X0+.5,yy[1700:,1200:1500]+Z0+.5)
def sd(P): return np.where(shapely.contains(P,pt),shapely.distance(P.exterior,pt),-shapely.distance(P,pt))
G1=Polygon([(-262,565),(-203,566),(-198,600),(-206,650),(-232,664),(-240,700),(-262,712)]);W1=Polygon([(-272,563),(-261.5,563),(-261.5,690),(-272,690)])
S=a[1700:,1200:1500];gg=np.clip(sd(G1)*24+128,0,255);road=S[...,0]>100
S[...,2]=np.where(road,S[...,2],np.maximum(S[...,2],gg).astype(int));w=sd(W1);m=w>-4
S[...,0]=np.where(m,np.minimum(S[...,0],np.clip(128-w*24-30,0,255)),S[...,0]);S[...,1]=np.where(w>0,np.maximum(S[...,1],np.clip(128+w*24+20,0,255)),S[...,1]);S[...,2]=np.where(w>0,0,S[...,2])
a[1700:,1200:1500]=S;Image.fromarray(a.astype('u1')).save(g_:='/root/work/game/data/ground.webp',lossless=True,method=5);print('ground',os.path.getsize(g_))
