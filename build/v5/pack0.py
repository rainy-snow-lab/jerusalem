# прореживание по видимому размеру пикселя -> вход обучения
import sys,numpy as np,cv2,struct,time
S=sys.argv[1];NMAX=int(sys.argv[2]);OUT=sys.argv[3];g=np.load(S+'/pts.npz');A={k:g[k] for k in('P','N','f','cs','cf','su','C')};cmin=.004;t0=time.time()
if len(sys.argv)>4: # подвыборка кадров/обрезка по расстоянию от пути
    pass
def pick(kf):
    lv=np.maximum(0,np.ceil(np.log2(np.maximum(A['f']*kf,cmin)/cmin)-.5)).astype(int);keep=np.zeros(len(lv),bool);score=A['f']*(1.6-.6*np.minimum(A['cs']*1.6,1))/(1+.10*np.minimum(A['su'],5));occ=None;h=1<<19;M=(1<<21)-1
    for L in range(lv.min(),lv.max()+1):
        c=cmin*2.**L;idx=np.where(lv==L)[0];q=np.clip(np.floor(A['P'][idx]/c).astype(np.int64)+h,0,M);k=(q[:,0]<<42)|(q[:,1]<<21)|q[:,2]
        if occ is not None:
            hit=np.isin(k,occ);idx=idx[~hit];k=k[~hit]
        o=np.lexsort((score[idx],k));k2=k[o];first=np.r_[True,k2[1:]!=k2[:-1]] if len(k2) else np.zeros(0,bool);keep[idx[o[first]]]=1;me=k2[first];alld=me if occ is None else np.concatenate([me,occ]);x,y,z=alld>>42,(alld>>21)&M,alld&M;occ=np.unique(((((x-h)>>1)+h)<<42)|((((y-h)>>1)+h)<<21)|(((z-h)>>1)+h))
    return keep,lv
kf=1.6
while True:
    keep,lv=pick(kf);n=keep.sum();print('k',round(kf,2),n,round(time.time()-t0,1),flush=True)
    if n<=NMAX*1.04:break
    kf*=max(1.05,(n/NMAX)**.45)
k=np.where(keep)[0];rg=np.random.default_rng(1)
if len(k)>NMAX:k=rg.choice(k,NMAX,replace=False)
def quat(N):
    w=1+N[:,2];q=np.stack([w,-N[:,1],N[:,0],0*w],1);bad=w<1e-4;q[bad]=[0,1,0,0];return q/np.linalg.norm(q,axis=1,keepdims=True)
cell=cmin*2.**lv[k];sg=np.clip(np.maximum(A['f'][k]/np.sqrt(np.clip(A['cs'][k],.2,1)),cell*.8)*.6,.003,2.);PP=A['P'][k];QQ=quat(A['N'][k]);LS=np.log(np.stack([sg,sg,sg*.18],1));OO=np.full(len(k),1.4);CC=A['C'][k]
if len(sys.argv)>4: # продолжить обучение с готовых гауссиан
    f=open(sys.argv[4],'rb');n,v_,_,_=struct.unpack('4i',f.read(16));r=lambda *z:np.frombuffer(f.read(4*int(np.prod(z))),'<f4').reshape(z).copy();PP,QQ,LS,OO,CC,CAMS=r(n,3),r(n,4),r(n,3),r(n),r(n,3),r(v_,15);z=OO>-3.3;PP,QQ,LS,OO,CC=PP[z],QQ[z],LS[z],OO[z],CC[z]
else:CAMS=None
# земля вокруг тропы без дыр
from scipy.spatial import cKDTree
cam=g['cam'];gd=(A['N'][:,1]>.9)&(A['su']>=1);gp=A['P'][gd];gc=A['C'][gd];st_=max(1,len(gp)//600000);gp=gp[::st_];gc=gc[::st_];dc,ic=cKDTree(cam[:,[0,2]]).query(gp[:,[0,2]]);z=(dc<9)&(np.abs(cam[ic,1]-1.6-gp[:,1])<.7);gp=gp[z];gc=gc[z];h=.2;lo=cam[:,[0,2]].min(0)-7;hi=cam[:,[0,2]].max(0)+7;xx,zz=np.meshgrid(np.arange(lo[0],hi[0],h),np.arange(lo[1],hi[1],h));q=np.stack([xx.ravel(),zz.ravel()],1);d,_=cKDTree(cam[:,[0,2]]).query(q);q=q[d<6.5];T=cKDTree(gp[:,[0,2]]);d,ix=T.query(q,k=24);y=np.median(gp[ix,1],1);col=np.median(gc[ix],1)
near=cKDTree(PP).query(np.stack([q[:,0],y,q[:,1]],1),k=1)[0]>.16;q,y,col=q[near],y[near],col[near];m=len(q);print('подложка земли',m)
PP=np.r_[PP,np.stack([q[:,0],y-.03,q[:,1]],1)];QQ=np.r_[QQ,quat(np.tile([0,1.,0],(m,1)))];LS=np.r_[LS,np.log(np.tile([h*.62,h*.62,.012],(m,1)))];OO=np.r_[OO,np.full(m,1.6)];CC=np.r_[CC,col];n=len(PP)
V=len(g['ids']);MK=g['MK'];H,W=MK.shape[1:];ims=[cv2.resize(cv2.imread(f"{S}/{i}.jpg"),(W,H),interpolation=cv2.INTER_AREA)[:,:,::-1] for i in g['ids']]
with open(OUT,'wb') as f:
    f.write(struct.pack('4i',n,V,W,H));[f.write(a.astype('<f4').tobytes()) for a in(PP,QQ,LS,OO,CC)]
    if CAMS is not None:f.write(CAMS.astype('<f4').tobytes())
    for i in range(V if CAMS is None else 0):
        R=g['R'][i].T;t=-R@g['cam'][i];K=g['K'][i];f.write(np.r_[R.ravel(),t,(K[0,0]+K[1,1])/2,K[0,2],K[1,2]].astype('<f4').tobytes())
    f.write(np.array(ims,'u1').tobytes());f.write(MK.tobytes())
print('гауссиан',n,'кадр',W,H)
