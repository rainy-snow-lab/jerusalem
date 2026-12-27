# out.bin -> упаковка 16 байт на гауссиану: splat/<имя>.json + части base64
import sys,struct,json,base64,numpy as np,os,cv2
S,NAME=sys.argv[1:3];OUT='/root/work/game/splat';os.makedirs(OUT,exist_ok=True)
def rd(p):
    f=open(p,'rb');n,V,W,H=struct.unpack('4i',f.read(16));g=lambda *s:np.frombuffer(f.read(4*int(np.prod(s))),'<f4').reshape(s).copy();d=dict(P=g(n,3),Q=g(n,4),S=g(n,3),O=g(n),C=g(n,3),cam=g(V,15),gain=g(V,3));return d
def sel(d):
    o=1/(1+np.exp(-d['O']));t=np.array([-(c[:9].reshape(3,3).T@c[9:12]) for c in d['cam']]);k=(o>.035)&np.isfinite(d['P']).all(1)&(np.exp(d['S']).max(1)<6)
    # большие мутные пятна рядом с тропой мешают смотреть
    dm=np.full(len(o),1e9)
    from scipy.spatial import cKDTree
    dm,ii=cKDTree(t).query(d['P']);low=d['P'][:,1]<t[ii,1]-1.;sz=np.exp(d['S']).max(1);k&=low|(~(dm<1.2)&~((sz>.28*dm)&(dm<25)))
    return {a:v[k] if a not in('cam','gain') else v for a,v in d.items()},t
def morton(q):
    r=np.zeros(len(q),np.uint64)
    for b in range(10):
        for a in range(3):r|=((q[:,a]>>b)&1).astype(np.uint64)<<np.uint64(3*b+a)
    return np.argsort(r)
def under(h):
    from scipy.spatial import cKDTree
    g=np.load(S+'/pts.npz');cam=g['cam'];cy=[0,2];N=g['N'];gd=(N[:,1]>.9)&(g['su']>=1);gp=g['P'][gd];gc=g['C'][gd];st=max(1,len(gp)//800000);gp,gc=gp[::st],gc[::st];K=cKDTree(cam[:,cy]);dc,ic=K.query(gp[:,cy]);z=(dc<16)&(np.abs(cam[ic,1]-1.6-gp[:,1])<.9);gp,gc=gp[z],gc[z];lo=cam[:,cy].min(0)-14;hi=cam[:,cy].max(0)+14;xx,zz=np.meshgrid(np.arange(lo[0],hi[0],h),np.arange(lo[1],hi[1],h));q=np.stack([xx.ravel(),zz.ravel()],1);d,_=K.query(q);q=q[d<13];T=cKDTree(gp[:,cy]);d,ix=T.query(q,k=48);k=d[:,0]<2.2;q,ix=q[k],ix[k];y=np.median(gp[ix,1],1);c=np.median(gc[ix],1);n=len(q);print('подложка',n)
    # задник фасадов: крупные плотные пятна на 30 см глубже стены, закрывают просветы
    P,N,C=g['P'],g['N'],g['C'];dm,ii=K.query(P[:,cy]);w=(np.abs(N[:,1])<.35)&(g['su']>=1)&(dm>3.5)&(dm<26)&(P[:,1]>cam[ii,1]-1.7);P,N,C=P[w],N[w],C[w];hc=h*2;v=np.floor(P/hc).astype(np.int64)+4096;key=(v[:,0]<<40)|(v[:,1]<<20)|v[:,2];uk,inv,cn=np.unique(key,return_inverse=True,return_counts=True);m=lambda a:np.stack([np.bincount(inv,a[:,j])/cn for j in range(3)],1);p_,n_,c_=m(P),m(N),m(C);l=np.linalg.norm(n_,axis=1);z=(l>.9)&(cn>=14);vz=np.stack([uk>>40,(uk>>20)&0xfffff,uk&0xfffff],1);kt=cKDTree(vz[z]);nb=np.zeros(len(z),int);nb[z]=[len(e) for e in kt.query_ball_point(vz[z],3.05)];z&=nb>=26;p_,n_,c_,l=p_[z],n_[z],c_[z],l[z];n_/=l[:,None];w_=1+n_[:,2];qq=np.stack([w_,-n_[:,1],n_[:,0],0*w_],1);qq[w_<1e-3]=[0,1,0,0];qq/=np.linalg.norm(qq,axis=1,keepdims=True);k=len(p_);print('задник',k);dv,di=K.query(p_[:,cy]);ry=p_-cam[di];rl=np.linalg.norm(ry,axis=1,keepdims=True);BK=(p_-n_*.25+ry/rl*(.3+.11*rl),qq,np.log(np.tile([hc*.62,hc*.62,.02],(k,1))),np.full(k,4.),c_)
    r=dict(P=np.stack([q[:,0],y-.07,q[:,1]],1).astype('f4'),Q=np.tile([.7071068,-.7071068,0,0],(n,1)).astype('f4'),S=np.log(np.tile([h*.75,h*.75,.01],(n,1))).astype('f4'),O=np.full(n,5.,'f4'),C=c.astype('f4'))
    return {a:np.r_[r[a],b.astype('f4')] for a,b in zip('PQSOC',BK)}
res={}
for tag,p in(('full',S+'/out.bin'),('mob',S+'/outm.bin')):
    if not os.path.exists(p):p=S+'/out.bin'
    d,t=sel(rd(p));u_=under(.26 if tag=='full' else .4);d={a:np.r_[v,u_[a]] if a in u_ else v for a,v in d.items()};P=d['P']
    if tag=='full':lo=P.min(0);sz=P.max(0)-lo;res.update(lo=lo.tolist(),sz=sz.tolist())
    k=np.all((P>=lo)&(P<=lo+sz),1);d={a:v[k] if a not in('cam','gain') else v for a,v in d.items()};P=d['P'];u=np.round((P-lo)/sz*65535).astype(np.uint32);o=morton((u>>6).astype(np.int64));u=u[o];s=np.clip(np.round((d['S'][o]+7.5)/9*255),0,255).astype(np.uint32);q=d['Q'][o];q*=np.where(q[:,:1]<0,-1,1);q=np.clip(np.round((q[:,1:]+1)*127.5),0,255).astype(np.uint32);c=np.clip(np.round(d['C'][o]*255),0,255).astype(np.uint32);a=np.round(255/(1+np.exp(-d['O'][o]))).astype(np.uint32)
    D=np.stack([u[:,0]|u[:,1]<<16,u[:,2]|s[:,0]<<16|s[:,1]<<24,s[:,2]|q[:,0]<<8|q[:,1]<<16|q[:,2]<<24,c[:,0]|c[:,1]<<8|c[:,2]<<16|a<<24],1).astype('<u4');fs=[];st=130000
    for i in range(0,len(D),st):
        f=f'{NAME}_{tag[0]}{i//st}';json.dump(base64.b64encode(D[i:i+st].tobytes()).decode(),open(f'{OUT}/{f}.b64.json','w'));fs.append(f)
    res[tag]=dict(n=len(D),f=fs);print(tag,len(D),'гауссиан',round(sum(os.path.getsize(f'{OUT}/{f}.b64.json') for f in fs)/1e6,1),'МБ')
    if tag=='full':
        from scipy.ndimage import gaussian_filter1d as gf
        pt=gf(t,1.0,axis=0,mode='nearest');res['path']=np.round(pt,3).tolist()
sky=json.load(open(S+'/sky.json')) if os.path.exists(S+'/sky.json') else [[.86,.88,.90],[.70,.75,.82]]
res['sky']=sky;res.update(json.loads(sys.argv[3]) if len(sys.argv)>3 else {});res['path']=res['path'][:res.pop('cut',999)];json.dump(res,open(f'{OUT}/{NAME}.json','w'));print('путь',len(res['path']),'длина',round(float(np.linalg.norm(np.diff(t,axis=0),axis=1).sum()),1),'старт',t[0].round(1),'конец',t[-1].round(1))
