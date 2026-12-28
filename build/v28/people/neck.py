"""Удлиняет шею фигуры, у которой голова взята от другой модели и край шеи не доходит до ворота.
Запуск после av.mjs, до pack15.py: python3 neck.py. Меняет out/<id>.bin и out/people.json.
Край шеи головы продолжается вниз до того места, где кончалась родная шея этого же тела (фигура REF)."""
import json,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from rim import O,load,loops
FIX={'dati5':'tour2'} # фигура: другая фигура с тем же телом и своей головой
RINGS=4;UVD=.009      # колец; сдвиг развёртки вниз, в запас кожи под краем
def rim(d,l):
    R,_=loops(d,d[l]);P=d[0][:,:3]/12000;top=P[:,1].max()
    R=[L for L,c in R if c and len(L)>8 and np.ptp(P[L,0])>.08 and P[L,1].mean()<top-.17];assert len(R)==1;return R[0]
def ang(p,c):return np.arctan2(p[...,0]-c[0],p[...,2]-c[2])
def fix(A,id,ref):
    a=A[id];d=load(a);r=load(A[ref]);P=d[0][:,:3]/12000;Q=r[0][:,:3]/12000
    L=np.array(rim(r,5));c=Q[L].mean(0);t=ang(Q[L],c);o=np.argsort(t);L,t=L[o],t[o]
    if P[rim(d,5),1].mean()-Q[L,1].mean()<.008:print(id,'шея уже длинная');return
    def target(p):
        x=ang(p,c);k=np.searchsorted(t,x)%len(L);j=(k-1)%len(L);w=(t[k]-t[j])%(2*np.pi);f=((x-t[j])%(2*np.pi))/w
        W=np.zeros(256)
        for v,g in((L[j],1-f),(L[k],f)):
            for q in range(4):W[r[3][v,q]]+=r[4][v,q]/255*g
        return Q[L[j]]*(1-f)+Q[L[k]]*f,W
    key=lambda i:tuple(d[0][i,:3]//6);new=[[] for _ in range(5)];col={};n0=len(P);geo={}
    def column(i):
        if i in col:return col[i]
        T,WT=target(P[i]);W0=np.zeros(256)
        for q in range(4):W0[d[3][i,q]]+=d[4][i,q]/255
        ids=[i]
        for k in range(1,RINGS+1):
            s=k/RINGS;p=P[i]+(T-P[i])*np.array([s**1.35,s,s**1.35]);W=W0*(1-s)+WT*s;e=np.argsort(-W)[:4];w=np.round(W[e]/W[e].sum()*255).astype(int);w[0]+=255-w.sum()
            ids.append(n0+len(new[0]));new[0].append([*np.round(p*12000),0]);new[1].append([0,0,0,127])
            new[2].append([d[2][i,0],d[2][i,1]+UVD*65535*s]);new[3].append(e);new[4].append(w);geo[ids[-1]]=(i,k)
        col[i]=ids;return ids
    add=[]
    for l in(5,6,7):
        S={key(i) for i in rim(d,l)};E={}
        for q in d[l].reshape(-1,3):
            for k in range(3):
                x,y=int(q[k]),int(q[(k+1)%3])
                if key(x) in S and key(y) in S and key(x)!=key(y):E.setdefault(frozenset((key(x),key(y))),[]).append((x,y))
        I=[]
        for e in E.values():
            if len(e)>1:continue
            (x,y),=e;X,Y=column(x),column(y)
            for k in range(RINGS):I+=[Y[k],X[k],X[k+1],Y[k],X[k+1],Y[k+1]] # обход тот же, что у головы
        add.append(I)
    d[0]=np.vstack([d[0],np.array(new[0]).astype('<i2')])
    # нормали: у края как у головы, ниже по самой поверхности (общие для шва развёртки)
    V=d[0][:,:3]/12000;N={};kk=lambda i:tuple(d[0][i,:3]//6)
    for q in np.array(add[0]).reshape(-1,3):
        n=np.cross(V[q[1]]-V[q[0]],V[q[2]]-V[q[0]])
        for i in q:N[kk(i)]=N.get(kk(i),0)+n
    nn=np.array(new[1])
    for j in range(len(nn)):
        i,k=geo[n0+j];m=N.get(kk(n0+j));h=d[1][i,:3]/127.;m=h if m is None else m/np.linalg.norm(m);s=min(1,k/2);m=h*(1-s)+m*s;nn[j,:3]=np.round(m/np.linalg.norm(m)*127)
        assert m@h>0,(i,k)
    d[1]=np.vstack([d[1],nn.astype('i1')]);d[2]=np.vstack([d[2],np.array(new[2]).astype('<u2')]);d[3]=np.vstack([d[3],np.array(new[3]).astype('u1')]);d[4]=np.vstack([d[4],np.array(new[4]).astype('u1')])
    for k,I in enumerate(add):d[5+k]=np.concatenate([d[5+k],np.array(I,'<u2')]);a['i%d'%(k+1)]=len(d[5+k])
    a['nv']=len(d[0]);assert a['nv']<65536
    with open(O+id+'.bin','wb') as f:
        for v in d:b=v.tobytes();f.write(b+b'\0'*(-len(b)%4))
    e=sorted({i for i,_ in geo.values()});paint(id,d[2][e]/65535.)
    print(id,'вершин добавлено',len(new[0]),'треугольников',[len(I)//3 for I in add])
def paint(id,uvr):
    """Запас кожи под краем шеи: убирает полосы и тёмные волосы, которые там размазаны. uvr: развёртка края."""
    o=np.argsort(uvr[:,0]);u,v=uvr[o,0],uvr[o,1]
    for suf in('','_m'):
        f=O+id+suf+'.webp';im=Image.open(f).convert('RGBA');a=np.array(im);W=im.width;x0=W//2;xs=np.arange(x0,W);y=np.interp((xs+.5)/W,u,v)*W;h=W/1536
        ref=a[np.clip((y-5*h).astype(int),0,W-1),xs,:3].astype(float);ok=(ref.sum(1)>330).astype(float)
        sm=np.stack([gaussian_filter1d(ref[:,k]*ok,22*h) for k in range(3)],1)/np.maximum(gaussian_filter1d(ok,22*h),1e-3)[:,None]
        low=gaussian_filter1d(ok,22*h)<.02
        if low.any():
            for k in range(3):sm[low,k]=np.interp(xs[low],xs[~low],sm[~low,k])
        rn=np.random.default_rng(3).normal(0,2.2,(W,W-x0,1))
        for i,x in enumerate(xs):
            t=np.arange(max(0,int(y[i]-9*h)),min(W,int(y[i]+26*h)));w=np.clip((t-y[i]+9*h)/(9*h),0,1)[:,None]
            a[t,x,:3]=np.clip(a[t,x,:3]*(1-w)+(sm[i]+rn[t,i])*w,0,255);a[t,x,3]=np.maximum(a[t,x,3],(w[:,0]>=1)*255)
        Image.fromarray(a).save(f,quality=88,alpha_quality=80,method=6)
if __name__=='__main__':
    J=json.load(open(O+'people.json'));A={a['id']:a for a in J['avatars']}
    for k,v in FIX.items():fix(A,k,v)
    json.dump(J,open(O+'people.json','w'),separators=(',',':'),ensure_ascii=False)
