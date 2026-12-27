# Трава не заходит в переулки Старого города: расстояние до травы ограничивается расстоянием до полосы переулка
import json,numpy as np,shapely.geometry as G
from PIL import Image,ImageDraw
from scipy import ndimage as N
C=json.load(open('out/city.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w'],C['h'];g=np.array(Image.open('/root/work/src12/data/ground.png').convert('RGB'));print(g.shape,W,H);k=g.shape[1]/W
im=Image.new('L',(g.shape[1],g.shape[0]));d=ImageDraw.Draw(im)
for e in C['edges']:
    if e[4] and e[3]<3.4 and len(e[6])>=4:
        p=e[6];q=G.LineString([((p[i]-X0)*k,(p[i+1]-Z0)*k) for i in range(0,len(p),2)]).buffer((e[3]+1.6)*k)
        for z in getattr(q,'geoms',[q]):d.polygon(list(z.exterior.coords),fill=255)
m=np.array(im)>0;sd=(N.distance_transform_edt(~m)-N.distance_transform_edt(m))/k
b=g[...,2].astype('f4');nb=np.minimum(b,np.clip(128+24*sd,0,255)).round().astype('u1');print('изменено',(nb!=g[...,2]).sum());g[...,2]=nb
# у асфальта то же: дворы Старого города не дорога
Image.fromarray(g).save('/root/work/game/data/ground.webp',lossless=True,method=4)
