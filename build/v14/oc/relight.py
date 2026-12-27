# Высоты домов и открытость неба (data/height.webp, data/light.webp) после замены застройки; расчёт как в build.py
import json,math,base64,numpy as np
from scipy import ndimage as N
from PIL import Image,ImageDraw
import shapely.geometry as G
OUT='/root/work/oc/out/';GAME='/root/work/game/data/'
B=json.load(open(OUT+'buildings.json'));C=json.load(open(OUT+'city.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w'],C['h']
Y=np.frombuffer(base64.b64decode(json.load(open('/root/work/oc/out/terrain.b64.json'))),'<u2').reshape(H//4+1,W//4+1).astype('f4')/100+600
gy=lambda x,z:N.map_coordinates(Y,[[(z-Z0)/4],[(x-X0)/4]],order=1,mode='nearest')[0]
rng=lambda r:[(r[i]/10-X0,r[i+1]/10-Z0) for i in range(0,len(r),2)];pr=lambda p:[(p[i]-X0,p[i+1]-Z0) for i in range(0,len(p),2)]
yy,xx=np.mgrid[0:H,0:W];Y1=N.map_coordinates(Y,[(yy+.5)/4,(xx+.5)/4],order=1).astype('f4')
im=Image.new('F',(W,H),0);d=ImageDraw.Draw(im)
for b in sorted(B,key=lambda b:b[1]):
    if b[3]==0 and b[0]!=7:
        d.polygon(rng(b[8]),fill=(732 if b[7] else b[4])+float(max(b[1],b[1]+(b[5]-b[4])*.5)))
        for h in b[10]:
            if len(h)>=6:d.polygon(rng(h),fill=0)
for h,p in C['infill']:
    if len(p)>=4:d.line(pr(p),fill=float(gy(p[0],p[1])+h),width=1)
for p in C['cwall']:
    q=pr(p)
    for i in range(len(q)-1):d.line([q[i],q[i+1]],fill=float(gy(p[2*i],p[2*i+1])+11),width=3)
m=pr(C['mount']);d.polygon(m,outline=742.)
hb=np.array(im);hs=np.maximum(hb-Y1,0)
one=lambda P:(lambda i:(ImageDraw.Draw(i).polygon(P,fill=1),np.array(i)>0)[1])(Image.new('L',(W,H)))
mi=one(m);base1=np.where(mi,np.maximum(Y1,738),Y1)
for cx,cz,rr,hh in[(710,-146,14,34),(738,30,9,26),(-343,573,4,17)]:
    q=(xx+X0-cx)**2+(yy+Z0-cz)**2<rr*rr;hs[q]=np.maximum(hs[q],hh)
for k,v in(('Al-Aqsa Mosque',18),('Western Wall',20)):
    if k in C['marks']:q=one(pr(C['marks'][k][0]));hs[q]=np.maximum(hs[q],v)
ci=Image.new('L',(W,H));dc=ImageDraw.Draw(ci)
for e in C['edges']:
    if e[5]==1 or e[5]==2 and e[4]:
        for q in [G.LineString(pr(e[6])).buffer(e[3]+.6)]:dc.polygon(list(q.exterior.coords),fill=255)
for b in B:
    if b[3]>0 or b[0]==7:dc.polygon(rng(b[8]),fill=230)
cov=N.gaussian_filter(np.array(ci).astype('f4')/255,.8)
h2=(base1+hs).reshape(H//2,2,W//2,2).max((1,3)).astype('f4');g2=base1.reshape(H//2,2,W//2,2).mean((1,3)).astype('f4')+1.2;vis=np.zeros_like(g2);ND=16
for k in range(ND):
    a=2*math.pi*k/ND;dx,dz=math.cos(a),math.sin(a);tan=np.zeros_like(g2)
    for s in[1,2,3,4,5,6,8,10,13,17,22,30]:
        sx,sz=round(dx*s),round(dz*s);sh=np.roll(np.roll(h2,-sz,0),-sx,1);tan=np.maximum(tan,(sh-g2)/max(math.hypot(sx,sz)*2-1,1))
    vis+=1-np.sin(np.arctan(tan))
vis/=ND;inb=(hs>2.5).reshape(H//2,2,W//2,2).max((1,3));idx=N.distance_transform_edt(inb,return_distances=False,return_indices=True);vis=vis[tuple(idx)];vis=N.zoom(N.gaussian_filter(vis,.7),2,order=1)
top=N.gaussian_filter(N.maximum_filter(hs,9),4);L=np.dstack([np.clip(vis*255,0,255),np.clip(top*4,0,255),np.clip(cov*255,0,255)]).astype('u1');HT=np.clip(np.round(hs*3),0,255).astype('u1')
o=np.array(Image.open('/root/work/src12/data/light.png'));print('свет вне Старого города отличается на',np.abs(o[:,:1400].astype(int)-L[:,:1400]).mean(),'внутри',np.abs(o[600:1500,1700:].astype(int)-L[600:1500,1700:]).mean())
Image.fromarray(L).save(GAME+'light.webp',lossless=True,method=4);Image.fromarray(HT).save(GAME+'height.webp',lossless=True,method=4)
