import numpy as np,json,pickle,math,cv2,os,sys
from functools import lru_cache
cv2.setNumThreads(1)
C=[c for c in pickle.load(open('/root/work/jf/C.pkl','rb')) if c.get('fix')];S=np.load('/root/work/jf/segx.npy')
B=json.load(open('/mnt/project-files/jerusalem-walk/build/v18/src/buildings.json'))
A=np.array(json.load(open('/mnt/project-files/jerusalem-walk/build/v18/src/city.json'))['rails'][0]).reshape(-1,2);_c=np.r_[0,np.cumsum(np.hypot(*np.diff(A,axis=0).T))];_q=np.arange(0,_c[-1],1.);A=np.c_[np.interp(_q,_c,A[:,0]),np.interp(_q,_c,A[:,1])];CS=np.r_[0,np.cumsum(np.hypot(*np.diff(A,axis=0).T))]
def st(p):k=np.argmin(np.hypot(*(A-p).T));return CS[k],np.hypot(*(A[k]-p)),k
def fwd(c,p):o,q,_=c['fix'];cs,sn=math.cos(q[2]),math.sin(q[2]);r=p-o;return np.stack([r[...,0]*cs-r[...,1]*sn,r[...,0]*sn+r[...,1]*cs],-1)*q[3]+o+q[:2]
def inv(c,p):o,q,_=c['fix'];cs,sn=math.cos(q[2]),math.sin(q[2]);r=(p-o-q[:2])/q[3];return np.stack([r[...,0]*cs+r[...,1]*sn,-r[...,0]*sn+r[...,1]*cs],-1)+o
for c in C:
  c['SS']=[s for s in c['S'].values() if s['id'] and os.path.exists(f"/root/work/jf/im/{s['id']}.jpg")];c['g']=np.array([s['g'] for s in c['SS']]);c['gx']=fwd(c,c['g'][:,[0,2]]) if len(c['SS']) else np.zeros((0,2));c['Pf']=fwd(c,c['P'][:,[0,2]]);c['yg']=0
@lru_cache(60)
def img(i):return cv2.imread(f'/root/work/jf/im/{i}.jpg')
def proj(c,s,x,y,z): # игровые x,z и высота в системе кластера
  q=inv(c,np.stack([x,z],-1));e=(q[...,0]-c['ox'])/c['ke'];n=-(q[...,1]-c['oz']);X=np.stack([e,n,y],-1)@s['R'].T+(-s['R']@s['o']);d=X[...,2];d=np.where(d<.3,np.nan,d);u=X[...,0]/d;v=X[...,1]/d;r2=u*u+v*v;m=s['cam'];k=m['focal']*(1+m.get('k1',0)*r2+m.get('k2',0)*r2*r2);k=np.where(r2>.55,np.nan,k);return u*k,v*k,d
def facade(a,b,nn,ppm=40,top=16.5,mx=9,dbg=0):
  l=np.hypot(*(b-a));t=(b-a)/l;out=[]
  mid=(a+b)/2
  for c in C:
    if not len(c['gx']) or np.min(np.hypot(*(c['gx']-mid).T))>26:continue
    r=c['gx']-a;gs=r@t;gd=r@nn;ok=[]
    P=c['Pf']-a;ps=P@t;pd=P@nn;gi=np.argmin(np.hypot(*(c['gx']-mid).T));yg=c['g'][gi,1]-1.65;m=(ps>-.5)&(ps<l+.5)&(np.abs(pd)<2.6)&(c['P'][:,1]>yg+2.6)&(c['P'][:,1]<yg+14);off=0;n=int(m.sum())
    if n>25:
      h,e=np.histogram(pd[m],np.arange(-2.6,2.61,.2));h=np.convolve(h,[.5,1,.5],'same');off=e[h.argmax()]+.1;k=np.abs(pd[m]-off)<.4;off=float(np.median(pd[m][k]))
    W=int(l*ppm);H=int(top*ppm);s_=(np.arange(W)+.5)/ppm;y_=top-(np.arange(H)+.5)/ppm;ss,yy=np.meshgrid(s_,y_);x=a[0]+t[0]*ss+nn[0]*off;z=a[1]+t[1]*ss+nn[1]*off
    cand=[]
    for j,s in enumerate(c['SS']):
      if gd[j]-off<2 or gd[j]>24 or gs[j]<-24 or gs[j]>l+24:continue
      u,v,d=proj(c,s,x[::24,::24],yy[::24,::24]+yg,z[::24,::24]);m=s['cam'];hw=.5*m['width']/max(m['width'],m['height']);hh=.5*m['height']/max(m['width'],m['height']);ins=(np.abs(u)<hw*.985)&(np.abs(v)<hh*.985)
      if ins.mean()<.08:continue
      D=np.sqrt((x[::24,::24]-c['gx'][j,0])**2+(z[::24,::24]-c['gx'][j,1])**2+(yy[::24,::24]-1.65)**2);co=(gd[j]-off)/D;w=np.where(ins,co**1.3/np.maximum(D,5)*8,0);cand.append((w,j,s))
    if not cand:continue
    # жадный выбор: каждый следующий снимок добавляет больше всего
    acc=np.zeros_like(cand[0][0]);sel=[];cc=list(cand)
    for _ in range(min(mx,len(cc))):
      g=[np.minimum(np.maximum(w-acc*.6,0),1).sum()+w.sum()*.15 for w,_,_ in cc];k=int(np.argmax(g));w,j,s=cc.pop(k);sel.append((j,s));acc=np.maximum(acc,w)
      if not cc:break
    I=[];Wt=[]
    for j,s in sel:
      im=img(s['id'])
      u,v,d=proj(c,s,x,yy+yg,z);k=max(im.shape[:2]);mu=(u*k+im.shape[1]/2-.5).astype('f4');mv=(v*k+im.shape[0]/2-.5).astype('f4');q=np.isfinite(mu)&(mu>2)&(mu<im.shape[1]-3)&(mv>2)&(mv<im.shape[0]-3);mu[~q]=-9;mv[~q]=-9;I.append(cv2.remap(im,mu,mv,cv2.INTER_LINEAR));D=np.sqrt((x-c['gx'][j,0])**2+(z-c['gx'][j,1])**2+(yy-1.65)**2);Wt.append(np.where(q,((gd[j]-off)/D)**1.5/np.maximum(D,5)*8,0).astype('f4'))
    cov=float((np.max(Wt,0)>.03)[int((top-7)*ppm):].mean());out.append(dict(c=c['id'],off=off,n=n,I=I,W=Wt,q=float(np.max(Wt,0)[int((top-8)*ppm):].mean()),cov=cov,yg=yg,sel=[s['id'] for _,s in sel]))
  return out
def fuse(o):
  I=np.stack(o['I']).astype('f4');W=np.stack(o['W']);m=W>0;n=len(I)
  if n==1:return I[0].astype('u1'),W[0]
  # выравнивание яркости по общей медиане
  G=I.mean(3);ref=np.nanmedian(np.where(m,G,np.nan)[:, ::4, ::4],0)
  for i in range(n):
    q=m[i,::4,::4]&np.isfinite(ref)
    if q.sum()>50:I[i]*=np.clip(np.nanmedian(ref[q])/max(1,np.median(G[i,::4,::4][q])),.6,1.7)
  sm=np.stack([cv2.blur(i,(5,5)) for i in I]);med=np.nanmedian(np.where(m[...,None],sm,np.nan),0);med=np.nan_to_num(med)
  e=np.abs(sm-med).mean(3);w=W*np.exp(-(e/22)**2)+W*.004;w=np.stack([cv2.blur(v,(9,9)) for v in w])*m;w=w**4;s=w.sum(0)+1e-12;return ((I*w[...,None]).sum(0)/s[...,None]).clip(0,255).astype('u1'),W.max(0)
if __name__=='__main__':
  import time
  i=int(sys.argv[1]) if len(sys.argv)>1 else None;L=[]
  for a in S:
    s,d,k=st((a[2:4]+a[4:6])/2);tt=A[min(k+2,len(A)-1)]-A[max(k-2,0)];tt=tt/np.hypot(*tt);v=(a[2:4]+a[4:6])/2-A[k]
    if d<22 and a[8]>3.5 and (a[6:8]@v)/max(d,.1)<-.55:L.append((round(s),1 if tt[0]*v[1]-tt[1]*v[0]>0 else -1,int(a[0]),int(a[1]),round(a[8],1),round(d,1),B[int(a[0])][0],B[int(a[0])][1]))
  L.sort();print(len(L),sum(x[4] for x in L));json.dump(L,open('L.json','w'));print(*[x for x in L if 2200<x[0]<2300],sep='\n')
