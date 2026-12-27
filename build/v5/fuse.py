# глубины + позы -> гауссианы: чистка пролетающих точек, выравнивание экспозиции, прореживание по уровням
import sys,json,numpy as np,cv2,time,struct
from align import run
S=sys.argv[1];NMAX=int(sys.argv[2]);CMIN=float(sys.argv[3]) if len(sys.argv)>3 else .016;FAR=float(sys.argv[4]) if len(sys.argv)>4 else 130;UP=float(sys.argv[5]) if len(sys.argv)>5 else 1.5;SKY=int(sys.argv[6]) if len(sys.argv)>6 else 1
M,W,B=run(S,0);n=len(M);t0=time.time();F=[]
H0,W0=W[0]['d'].shape[1:];H,Wd=int(H0*UP),int(W0*UP);uu,vv=np.meshgrid(np.arange(Wd)+.5,np.arange(H)+.5)
for i in range(n):
    b=B[i];w=W[b['k']];d=(w['d'][b['j']]*b['s']).astype('f4');c=w['c'][b['j']].astype('f4');K=b['K']*UP;K[2,2]=1
    im=cv2.resize(cv2.imread(f"{S}/{M[i]['id']}.jpg"),(Wd,H),interpolation=cv2.INTER_AREA)
    gx=cv2.Sobel(np.log(d),cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(np.log(d),cv2.CV_32F,0,1,ksize=3)/8;edge=np.hypot(gx,gy)
    D=cv2.resize(d,(Wd,H),interpolation=cv2.INTER_LINEAR);e=cv2.resize(cv2.dilate(edge,np.ones((2,2))),(Wd,H));cf=cv2.resize(c,(Wd,H))
    ok=(D<FAR)&(D>.6)&(e<.055+.25*0);m=int(6*UP);ok[:m]=ok[-m:]=0;ok[:,:m]=ok[:,-m:]=0
    if SKY:
        hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(0,0),1.2).astype('f4');br=((hsv[...,2]>165)&(hsv[...,1]<38)|((hsv[...,0]>92)&(hsv[...,0]<128)&(hsv[...,2]>110)&(hsv[...,1]>25)&(im[...,0].astype(int)>im[...,2]+14))).astype('u1');br[int(H*.62):]=0;nl,lb=cv2.connectedComponents(br);top=np.unique(lb[int(m)+1:int(H*.10)]);sky=np.isin(lb,top[top>0]);
        cnt=np.bincount(lb.ravel());big=np.where((cnt>400*UP*UP))[0];far=[q for q in big[big>0] if np.median(D[lb==q])>18];sky|=np.isin(lb,far)&(D>12);sky=cv2.dilate(sky.astype('u1'),np.ones((3,3)))>0;ok&=~sky
    X=np.stack([(uu-K[0,2])/K[0,0]*D,(vv-K[1,2])/K[1,1]*D,D],-1);Pw=X@b['R'].T+b['t']
    dx=np.gradient(cv2.GaussianBlur(Pw,(0,0),1.6*UP),axis=1);dy=np.gradient(cv2.GaussianBlur(Pw,(0,0),1.6*UP),axis=0);N=np.cross(dy,dx);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;V=b['t']-Pw;V/=np.linalg.norm(V,axis=-1,keepdims=True);cs=(N*V).sum(-1);N[cs<0]*=-1;cs=np.abs(cs)
    F.append(dict(P=Pw[ok].astype('f4'),N=N[ok].astype('f4'),C=im[ok][:,::-1].astype('f4')/255,f=(D[ok]/K[0,0]).astype('f4'),cs=cs[ok].astype('f4'),cf=cf[ok].astype('f4'),ok=ok,d=d,b=b,sky=cv2.resize((sky if SKY else ok*0).astype('u1'),(W0,H0),interpolation=cv2.INTER_NEAREST)))
print('точек',sum(len(f['P']) for f in F),round(time.time()-t0,1))
MK=[]
# проверка соседними кадрами: сквозь прохожих видно дальше
for i,f in enumerate(F):
    fr=np.zeros(len(f['P']),'i1');su=np.zeros(len(f['P']),'i1')
    for j in range(max(0,i-7),min(n,i+10)):
        if j==i:continue
        g=F[j];b=g['b'];q=(f['P']-b['t'])@b['R'];z=q[:,2];ok=z>.5;u=np.zeros(len(z),int);v=u.copy();u[ok]=(q[ok,0]/z[ok]*b['K'][0,0]+b['K'][0,2]).astype(int);v[ok]=(q[ok,1]/z[ok]*b['K'][1,1]+b['K'][1,2]).astype(int);ok&=(u>5)&(u<W0-6)&(v>5)&(v<H0-6);u[~ok]=0;v[~ok]=0
        dj=g['d'][v,u];sk=g['sky'][v,u]>0;fr+=(ok&((dj>z*1.10+.25)|sk&(z<70)));su+=(ok&(np.abs(dj-z)<.06*z+.08)&~sk)
    k=(fr==0)|(su>=fr*1.0+0);k&=~((fr>=1)&(su==0))
    for a in('P','N','C','f','cs','cf'):f[a]=f[a][k]
    f['su']=su[k]
    mk=np.zeros(H*Wd,'u1');ix=np.where(f['ok'].ravel())[0];mk[ix[k]]=1;mk=mk.reshape(H,Wd);bad=np.zeros(H*Wd,'u1');bad[ix[~k]]=1;bad=cv2.morphologyEx(bad.reshape(H,Wd),cv2.MORPH_OPEN,np.ones((3,3)));bad=cv2.dilate(bad,np.ones((5,5)));sk=cv2.resize(f['sky'],(Wd,H),interpolation=cv2.INTER_NEAREST);m=np.where(sk>0,2,np.where(bad>0,0,1)).astype('u1');q=int(6*UP);m[:q]=0;m[-q:]=0;m[:,:q]=0;m[:,-q:]=0;MK.append(m)
print('после чистки',sum(len(f['P']) for f in F),round(time.time()-t0,1))
# экспозиция кадров
key=[];lc=[];fi=[]
for i,f in enumerate(F):
    s=slice(None,None,7);q=np.floor(f['P'][s]/.35).astype(np.int64);key.append((q[:,0]+20000)*(1<<40)+(q[:,1]+2000)*(1<<20)+q[:,2]+20000);lc.append(np.log(f['C'][s]+.03));fi.append(np.full(len(q),i))
key,lc,fi=map(np.concatenate,(key,lc,fi));uk,inv=np.unique(key,return_inverse=True);g=np.zeros((n,3))
for it in range(25):
    r=lc-g[fi];cnt=np.bincount(inv);mu=np.stack([np.bincount(inv,r[:,c]) for c in range(3)],1)/cnt[:,None];e=lc-mu[inv];ww=(cnt[inv]>3)*1.;g=np.stack([np.bincount(fi,e[:,c]*ww,n)/(np.bincount(fi,ww,n)+800) for c in range(3)],1);g-=g.mean(0)
print('экспозиция',np.exp(g.mean(1)).min().round(2),np.exp(g.mean(1)).max().round(2))
A={a:np.concatenate([f[a] for f in F]) for a in('P','N','f','cs','cf','su')};A['C']=np.concatenate([np.clip((f['C']+.03)*np.exp(-g[i])-.03,0,1) for i,f in enumerate(F)]);A['i']=np.concatenate([np.full(len(f['P']),i,'i2') for i,f in enumerate(F)]);del F
np.savez(S+'/pts.npz',**A,MK=np.array(MK),cam=np.array([B[i]['t'] for i in range(n)]),R=np.array([B[i]['R'] for i in range(n)]),K=np.array([B[i]['K']*UP for i in range(n)]),ids=[m['id'] for m in M])
