# Площадь у Дамасских ворот: ровная площадка у ворот и лестница амфитеатром вверх к дороге (по снимкам Mapillary)
import json,base64,math,numpy as np
S=json.load(open('/root/work/src12/data/terrain.b64.json'));C=json.load(open('out/city_src.json'));X0,Z0,W,H=C['x0'],C['z0'],C['w']//4+1,C['h']//4+1
Y=np.frombuffer(base64.b64decode(S),'<u2').reshape(H,W).astype('f8')/100-100;Q=Y.copy()
zz,xx=np.mgrid[0:H,0:W];x=xx*4+X0-238;z=zz*4+Z0+553;u=-.6606*x-.7507*z;v=.7507*x-.6606*z
F=56.7;a=np.clip((np.hypot(u,.75*v)-15)/13,0,1);b=np.clip((np.hypot(u*1.4,.75*v)-19)/9,0,1);t=np.where(u>0,a,b)
Q=np.where(t<1,F+(Y-F)*t,Y);print('изменено узлов',(np.abs(Q-Y)>.01).sum(),'глубже всего',(Q-Y).min(),'выше',(Q-Y).max())
json.dump(base64.b64encode(np.round((Q+100)*100).astype('<u2').tobytes()).decode(),open('out/terrain.b64.json','w'))
# Под Храмовой горой в исходных высотах яма на отметке 31: концы переулков у её ворот проваливались. Поднимаем землю возле переулков до соседней высоты
from scipy.ndimage import distance_transform_edt as edt
pit=(np.abs(Q-31)<.005)&(xx*4+X0>540)&(xx*4+X0<900)&(zz*4+Z0>-460)&(zz*4+Z0<140);d,(ii,jj)=edt(pit,return_indices=True)
near=np.zeros_like(pit)
for e in C['edges']:
    if not e[4]: continue
    p=np.array(e[6],float).reshape(-1,2)
    for a,b in zip(p[:-1],p[1:]):
        for t in np.linspace(0,1,max(2,int(np.hypot(*(b-a))//2)+1)):
            q=a+(b-a)*t;near|=np.hypot(xx*4+X0-q[0],zz*4+Z0-q[1])<7
from shapely.geometry import Polygon,Point
from shapely import contains_xy
MO=Polygon([(C['mount'][i],C['mount'][i+1]) for i in range(0,len(C['mount']),2)]).buffer(1)
full=Q.copy();full[pit]=Q[ii,jj][pit];json.dump(base64.b64encode(np.round((full+100)*100).astype('<u2').tobytes()).decode(),open('out/terrain_full.b64.json','w'))
m=pit&(near&(d<8)|~contains_xy(MO,xx*4+X0,zz*4+Z0));Q[m]=np.minimum(Q[ii,jj][m],60);print('яма закрыта в узлах',m.sum(),'до',Q[m].min() if m.any() else 0,Q[m].max() if m.any() else 0)
json.dump(base64.b64encode(np.round((Q+100)*100).astype('<u2').tobytes()).decode(),open('out/terrain.b64.json','w'))
