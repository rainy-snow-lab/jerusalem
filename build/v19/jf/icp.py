import numpy as np,json,pickle,math
from rec import load
from scipy.optimize import least_squares
C=load();M=json.load(open('meta.json'));by={}
for x in M:by.setdefault(round(x['captured_at']/1000,1),[]).append(x)
R=json.load(open('/root/work/mly/jaffa_all.json'));info={r['id']:r for r in R}
n=0
for c in C:
  for s in c['S'].values():
    s['id']=None
    for d in(0,.1,-.1):
      for x in by.get(round(s['t']+d,1),[]):
        if x['sequence']==s['seq']:s['id']=x['id']
    n+=s['id'] is not None
print('связано',n,'из',sum(len(c['S']) for c in C),'разных',len({s['id'] for c in C for s in c['S'].values() if s['id']}))
B=json.load(open('/mnt/project-files/jerusalem-walk/build/v18/src/buildings.json'))
rl=json.load(open('/mnt/project-files/jerusalem-walk/build/v18/src/city.json'))['rails'][0];A=np.array(rl).reshape(-1,2)
seg=[]
for i,q in enumerate(B):
  r=np.array(q[8]).reshape(-1,2)/10;c0=r.mean(0)
  if not(-1520<c0[0]<-180 and -1080<c0[1]<-180):continue
  if np.min(np.hypot(*(A-c0).T))>90:continue
  ar=np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1])
  for e in range(len(r)):
    a,b=r[e],r[(e+1)%len(r)];l=np.hypot(*(b-a))
    if l<2:continue
    t=(b-a)/l;nn=np.array([t[1],-t[0]])*(1 if ar>0 else -1);seg.append((i,e,a[0],a[1],b[0],b[1],nn[0],nn[1],l))
S=np.array(seg);np.save('seg.npy',S);print('граней',len(S))

from scipy.ndimage import distance_transform_edt
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
polys=[];pid=[]
for i,q in enumerate(B):
  r=np.array(q[8]).reshape(-1,2)/10
  if -1520<r[0,0]<-180 and -1080<r[0,1]<-180:polys.append(Polygon(r).buffer(0));pid.append(i)
tr=STRtree(polys);ex=np.array([len([k for k in tr.query(Point((a[2]+a[4])/2+a[6]*.7,(a[3]+a[5])/2+a[7]*.7),predicate='intersects') if pid[k]!=a[0]])==0 for a in S])
S=S[ex];np.save('segx.npy',S);print('наружных',len(S))
X0,Z0,K=-1560,-1120,4;W,H=1420*K,980*K;from PIL import Image,ImageDraw
im=Image.new('1',(W,H),1);d=ImageDraw.Draw(im)
for a in S:d.line([((a[2]-X0)*K,(a[3]-Z0)*K),((a[4]-X0)*K,(a[5]-Z0)*K)],fill=0)
DT=distance_transform_edt(np.array(im)).astype('f4')/K
def D2(q):
  x=np.clip(((q[...,0]-X0)*K).astype(int),0,W-1);z=np.clip(((q[...,1]-Z0)*K).astype(int),0,H-1);return DT[z,x]
from scipy.optimize import minimize
for c in C:
  c['fix']=None;G=np.array([s['g'] for s in c['S'].values()]);P=c['P']
  if len(P)<500 or len(G)<6:continue
  o=G[:,[0,2]].mean(0)
  if not(-1500<o[0]<-200 and -1050<o[1]<-200):continue
  yc=np.median(G[:,1]);
  from scipy.spatial import cKDTree
  gd,gk=cKDTree(G[:,[0,2]]).query(P[:,[0,2]]);yy=P[:,1]-G[gk,1];m=(yy>.6)&(yy<14)&(gd<20);Q=P[m][:,[0,2]];yy=yy[m]
  if len(Q)<200:continue
  cell=np.floor(Q/.4).astype(int);u,inv,cnt=np.unique(cell,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
  sd=np.array([np.ptp(yy[inv==k]) if cnt[k]>1 else 0 for k in range(len(u))]);w=np.minimum(cnt,8)*np.clip(sd/2.5,0,1);k=w>.4;q=(u[k]+.5)*.4;w=w[k]
  if len(q)<25:continue
  if len(q)>900:
    r=np.argsort(-w)[:900];q=q[r];w=w[r]
  w=w/w.sum();v=G[-1,[0,2]]-G[0,[0,2]];k=np.argmin(np.hypot(*(A-o).T));tt=A[min(k+3,len(A)-1)]-A[max(k-3,0)];tt=tt/np.hypot(*tt)
  def TT(p,q,o=o):cs,sn=math.cos(p[2]),math.sin(p[2]);r=q-o;return np.stack([(r[...,0]*cs-r[...,1]*sn),(r[...,0]*sn+r[...,1]*cs)],-1)*p[3]+o+np.asarray(p[:2])
  def cost(p):
    e=D2(TT(p,q));al=p[0]*tt[0]+p[1]*tt[1];ac=-p[0]*tt[1]+p[1]*tt[0];return float((np.minimum(e/1.3,1)*w).sum())+.10*(al/5)**2+.05*(ac/5)**2+.03*(p[2]/.04)**2+.03*((p[3]-1)/.03)**2
  bs=[]
  for a in np.arange(-9,9.1,.75):
    for b in np.arange(-7,7.1,.5):
      for th in(-.03,0,.03):
        p=[a*tt[0]-b*tt[1],a*tt[1]+b*tt[0],th,1.];bs.append((cost(p),p))
  bs.sort(key=lambda t:t[0]);z=(9,None)
  for _,p in bs[:4]:
    r=minimize(cost,p,method='Nelder-Mead',options=dict(initial_simplex=[np.array(p)+np.array(e) for e in([0,0,0,0],[.8,0,0,0],[0,.8,0,0],[0,0,.02,0],[0,0,0,.012])],maxiter=160))
    if r.fun<z[0]:z=(r.fun,r.x)
  e=D2(TT(z[1],q));c['fix']=(o,z[1],z[0]);al=z[1][0]*tt[0]+z[1][1]*tt[1];ac=-z[1][0]*tt[1]+z[1][1]*tt[0]
  sg=np.median([np.argmin(np.hypot(*(A-g[[0,2]]).T)) for g in G])
  print(c['id'][-5:],len(G),'вдоль %.1f поперёк %.1f угол %.3f масштаб %.3f'%(al,ac,z[1][2],z[1][3]),'цена %.2f<-%.2f'%(z[0],cost([0,0,0,1])),'<.6м %.2f'%((e<.6)*w).sum(),np.round(o),flush=True)
pickle.dump(C,open('C.pkl','wb'));print('готово')
