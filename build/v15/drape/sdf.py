# поле расстояний до фигуры для расчёта ткани
import json,sys,numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
id=sys.argv[1];d=json.load(open(id+'_body.json'));p=np.array(d['p'],np.float32).reshape(-1,3);n=np.array(d['n'],np.float32).reshape(-1,3);part=np.array(d['part']);ix=np.array(d['ix']).reshape(-1,3)
ix=ix[(part[ix]<2).all(1)]
r=np.random.default_rng(1);a=p[ix[:,1]]-p[ix[:,0]];b=p[ix[:,2]]-p[ix[:,0]];ar=np.linalg.norm(np.cross(a,b),axis=1);k=r.choice(len(ix),90000,p=ar/ar.sum());u,v=r.random((2,90000));m=u+v>1;u[m]=1-u[m];v[m]=1-v[m]
w=np.stack([1-u-v,u,v],1)[:,:,None];P=(p[ix[k]]*w).sum(1);N=(n[ix[k]]*w).sum(1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
h=.0125;o=np.array([-.8,.0,-.8]);D=(128,164,128)
g=np.stack(np.meshgrid(*[np.arange(q)*h for q in D],indexing='ij'),-1).reshape(-1,3)+o
T=cKDTree(P);ds,i=T.query(g.astype(np.float32),k=6,workers=4);s=((g[:,None]-P[i])*N[i]).sum(2);sg=np.where((s/(ds+1e-4)).sum(1)>=0,1,-1);f=(ds[:,0]*sg).reshape(D).astype(np.float32)
# сидур и свободное место над страницами: ткань их обходит
bk=d.get('bk')
if bk:
    c,(x,y,z,w)=np.array(bk[:3]),bk[3:];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    l=(g-c)@R-np.array([0,.085,0]);e=np.abs(l)-np.array([.125,.105,.092]);b=np.linalg.norm(np.maximum(e,0),axis=1)+np.minimum(e.max(1),0);f=np.minimum(f,b.reshape(D).astype(np.float32))
f=gaussian_filter(f,.8);f.tofile(id+'.sdf');c=d['fh']+d['neck']+d['head'];open(id+'.txt','w').write(' '.join(map(str,[d['mode']=='sh' and 1 or 0]+c)));print(id,p.min(0),p.max(0),d['fh'],d['neck'],d['head'],(f<0).mean())
