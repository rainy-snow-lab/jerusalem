import sys;_a=sys.argv;sys.argv=['x'];exec(open('/root/work/jf/ort.py').read().split("if __name__")[0])
import warnings;warnings.filterwarnings('ignore')
E={(int(a[0]),int(a[1])):a for a in S}
def views(c,mid,t,nn,a,s0,s1,mxd=22):
  g=c['gx']-a;gs=g@t;gd=g@nn;o=[]
  for j in np.where((gd>1.5)&(gd<24)&(gs>s0-mxd)&(gs<s1+mxd))[0]:o.append((j,gs[j],gd[j]))
  return o
def samp(c,j,a,t,nn,s_,y_,off,yg,k=1):
  s=c['SS'][j];ss,yy=np.meshgrid(s_,y_);x=a[0]+t[0]*ss+nn[0]*off;z=a[1]+t[1]*ss+nn[1]*off;u,v,d=proj(c,s,x,yy+yg,z);im=imgk(s['id'],k);K=max(im.shape[:2]);mu=(u*K+im.shape[1]/2-.5).astype('f4');mv=(v*K+im.shape[0]/2-.5).astype('f4');q=np.isfinite(mu)&(mu>1)&(mu<im.shape[1]-2)&(mv>1)&(mv<im.shape[0]-2);mu[~q]=-9;mv[~q]=-9
  D=np.sqrt((x-c['gx'][j,0])**2+(z-c['gx'][j,1])**2+(yy-1.65)**2);gd=(c['gx'][j]-a)@nn-off;return cv2.remap(im,mu,mv,cv2.INTER_LINEAR),np.where(q,(max(gd,0)/D)**1.4/np.maximum(D,4.5)*8,0).astype('f4')
@lru_cache(140)
def imgk(i,k):
  im=cv2.imread(f'/root/work/jf/im/{i}.jpg');return im if k==1 else cv2.resize(im,None,fx=1/k,fy=1/k,interpolation=cv2.INTER_AREA)
def chunk(c,a,t,nn,s0,s1,top=15):
  mid=a+t*(s0+s1)/2;V=views(c,mid,t,nn,a,s0,s1)
  if len(V)<1:return None
  yg=c['g'][V[int(np.argmin([abs(v[1]-(s0+s1)/2) for v in V]))][0],1]-1.65
  s_=np.arange(s0,s1,.125);y_=np.arange(7.5,1.,-.125);W=[(samp(c,j,a,t,nn,s_[::6],y_[::6],0,yg,4)[1],j) for j,_,_ in V];W=[(w.mean(),j) for w,j in W if (w>0).mean()>.3];W.sort(key=lambda q:-q[0])
  if not W:return None
  J=[W[0][1]]
  for w,j in W[1:]:
    if len(J)<6 and min(np.hypot(*(c['gx'][j]-c['gx'][k])) for k in J)>1.1:J.append(j)
  if len(J)<2:J=[j for _,j in W[:3]]
  P=c['Pf']-a;ps=P@t;pd=P@nn;m=(ps>s0-1)&(ps<s1+1)&(np.abs(pd)<3.2)&(c['P'][:,1]>yg+2.4)&(c['P'][:,1]<yg+12);h,_=np.histogram(pd[m],np.arange(-3.3,3.31,.2));h=np.convolve(h,[.5,1,.5],'same');h=h/max(h.max(),12)
  best=[]
  for i,off in enumerate(np.arange(-3.2,3.21,.2)):
    I=[];M=[]
    for j in J:
      im,w=samp(c,j,a,t,nn,s_,y_,off,yg,4);g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4');mu=cv2.blur(g,(17,17));sd=np.sqrt(np.maximum(cv2.blur(g*g,(17,17))-mu*mu,9));I.append((g-mu)/sd);M.append(w>0)
    n=0;z=0
    for p in range(len(I)):
      for q in range(p+1,len(I)):
        k=M[p]&M[q]
        if k.mean()>.3:z+=(I[p]*I[q])[k].mean();n+=1
    best.append((z/n if n else .15)+.25*h[i]-.012*abs(off))
  k=int(np.argmax(best));return dict(off=round(-3.2+k*.2,2),cc=best[k],n=int(m.sum()),q=float(np.mean([w for w,_ in W[:4]])),yg=yg)
def build(bi,e,ppm=40,top=16.5,force=None):
  x=E[(bi,e)];a,b,nn=x[2:4],x[4:6],x[6:8];l=np.hypot(*(b-a));t=(b-a)/l;n=max(1,round(l/9));ch=np.linspace(0,l,n+1);mid=(a+b)/2;CC=[c for c in C if len(c['gx']) and np.min(np.hypot(*(c['gx']-mid).T))<l/2+22]
  T=[]
  for i in range(n):T.append({c['id']:r for c in CC if (r:=chunk(c,a,t,nn,ch[i],ch[i+1]))})
  sc={c['id']:np.array([ (max(r['cc'],0)+.05)*min(r['q'],.35) if (r:=q.get(c['id'])) else 0 for q in T]) for c in CC};ids=sorted(sc,key=lambda k:-sc[k].sum())
  if not ids:return None
  R=[];H=int(top*ppm);W=int(l*ppm);y_=top-(np.arange(H)+.5)/ppm;F=np.zeros((H,W,3),'f4');Z=np.zeros((H,W),'f4');of=[]
  def layer(c,r,i):
    x0,x1=int(ch[i]*ppm),int(ch[i+1]*ppm);s_=(np.arange(x0,x1)+.5)/ppm;V=views(c,mid,t,nn,a,ch[i],ch[i+1]);cand=[]
    for j,_,_ in V:
      w=samp(c,j,a,t,nn,s_[::24],y_[::24],r['off'],r['yg'],4)[1]
      if (w>0).mean()>.08:cand.append((w,j))
    acc=0*y_[::24][:,None]*s_[::24][None];sel=[]
    while cand and len(sel)<9:
      g=[np.maximum(w-acc*.7,0).sum()+w.sum()*.2 for w,_ in cand];q=int(np.argmax(g));w,j=cand.pop(q);sel.append(j);acc=np.maximum(acc,w)
    if not sel:return None
    I,Q=zip(*[samp(c,j,a,t,nn,s_,y_,r['off'],r['yg']) for j in sel]);f,w=fuse(dict(I=I,W=Q));return x0,x1,f.astype('f4'),w
  for i in range(n):
    o=sorted([(sc[k][i]*(1.35 if k==ids[0] else 1),k) for k in ids if sc[k][i]>0],reverse=True)[:4];of.append([])
    for _,k in o:
      c=next(c for c in CC if c['id']==k);r=T[i][k];q=layer(c,r,i)
      if q is None:continue
      x0,x1,f,w=q;z=Z[:,x0:x1];m=(z>0)&(w>0);cur=F[:,x0:x1]
      if m.sum()>4000:
        g=np.median(cur[m][::7],0)/np.maximum(np.median(f[m][::7],0),1);f=f*np.clip(g,.45,2.2)
      hole=(z<=0).astype('f4');al=cv2.blur(hole,(31,31));al=np.where(z<=0,1,np.clip((al-.02)*2,0,1)*0+np.where(al>0,al*.9,0))*(w>0);F[:,x0:x1]=np.where((w>0)[...,None],cur*(1-al[...,None])+f*al[...,None],cur);Z[:,x0:x1]=np.maximum(z,np.where(z<=0,w*.6,0));
      if len(of[-1])==0:Z[:,x0:x1]=w
      of[-1].append((k[-5:],float(r['off']),round(float(r['cc']),2),r['n']))
      if (Z[:,x0:x1]>0)[int(3*ppm):].mean()>.985:break
  return [dict(F=F.clip(0,255).astype('u1'),W=Z,of=of,l=l)]
if __name__=='__main__':
  from multiprocessing import Pool;import time
  L=json.load(open('/root/work/jf/L.json'));lo,hi=float(_a[1]),float(_a[2]);J=[x for x in L if lo<=x[0]<hi];os.makedirs('/root/work/jf/st',exist_ok=True)
  def go(x):
    n=f"/root/work/jf/st/{x[2]}_{x[3]}"
    if os.path.exists(n+'.json') and len(_a)<4:return
    t=time.time();R=build(x[2],x[3])
    if not R:return print(x,'нет снимков',flush=True)
    for k,r in enumerate(R):cv2.imwrite(f"{n}_{k}.jpg",r['F'],[1,92]);cv2.imwrite(f"{n}_{k}w.png",(r['W']*400).clip(0,255).astype('u1')[::4,::4])
    json.dump(dict(x=x,of=[r['of'] for r in R]),open(n+'.json','w'),default=float);print(x[2],x[3],round(time.time()-t),[len(q) for q in R[0]['of']],flush=True)
  J.sort(key=lambda x:-x[4])
  with Pool(4) as p:p.map(go,J,chunksize=1)
