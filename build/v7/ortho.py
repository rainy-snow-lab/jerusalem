# Ортофото стены и мостовой по позам COLMAP. python ortho.py <модель>
import pycolmap,sys,json,numpy as np,cv2
D='/root/work/gsv/s_wall';k=sys.argv[1];R=pycolmap.Reconstruction(f'{D}/{k}');M={f"{m['i']:02d}.jpg":m for m in json.load(open('/root/work/mly/s_wall/meta.json'))}
P=np.array([p.xyz for p in R.points3D.values() if p.track.length()>=3 and p.error<1.5]);IM=[i for i in R.images.values() if i.has_pose];cam=list(R.cameras.values())[0];f,cx,cy,k1=cam.params
C={i.name:i.projection_center() for i in IM};N=sorted(C);G=np.array([[M[n]['x'],M[n]['z']] for n in N]);X=np.array([C[n] for n in N]);s=np.median(np.linalg.norm(G[1:]-G[:-1],axis=1)/np.linalg.norm(X[1:]-X[:-1],axis=1));s2=np.linalg.norm(G[-1]-G[0])/np.linalg.norm(X[-1]-X[0]);print('масштаб',s,s2,'точек',len(P),'f',f,k1);s=s2
P=P*s;X=X*s;r=np.random.default_rng(1)
def plane(P,t,n=3000,chk=None,al=None):
    b=(0,None)
    for _ in range(n):
        q=P[r.choice(len(P),3,False)];v=np.cross(q[1]-q[0],q[2]-q[0]);l=np.linalg.norm(v)
        if l<1e-6:continue
        v/=l
        if chk is not None and abs(v@chk)>.25:continue
        if al is not None and abs(v@al)>.12:continue
        c=(abs((P-q[0])@v)<t).sum()
        if c>b[0]:b=(c,(v,q[0]))
    v,o=b[1];I=abs((P-o)@v)<t;o=P[I].mean(0);v=np.linalg.svd(P[I]-o,full_matrices=False)[2][2];return v,o,I
td=np.linalg.svd(X-X.mean(0),full_matrices=False)[2][0];cen=X.mean(0);sp=np.linalg.norm(X[-1]-X[0])/max(1,len(X)-1)
up=np.mean([-(i.cam_from_world().rotation.matrix().T@np.array([0,1,0])) for i in IM],0);up/=np.linalg.norm(up)
def pick(P,t,lo,hi,al): # плоскость вдоль пути, нормаль под нужным углом к верху
    b=(0,None)
    for _ in range(20000):
        q=P[r.choice(len(P),3,False)];v=np.cross(q[1]-q[0],q[2]-q[0]);l=np.linalg.norm(v)
        if l<1e-9:continue
        v/=l;v=v if v@(cen-q[0])>0 else -v
        if abs(v@td)>al or not lo<=v@up<=hi:continue
        c=(abs((P-q[0])@v)<t).sum()
        if c>b[0]:b=(c,(v,q[0]))
    v,o=b[1];I=abs((P-o)@v)<t;o=P[I].mean(0);w=np.linalg.svd(P[I]-o,full_matrices=False)[2][2];w=w if w@v>0 else -w;return w,o,I
u0=np.median(np.linalg.norm(P-cen,axis=1));v1,o1,I1=pick(P,.01*u0,-.8,.8,.4);T=td-(td@v1)*v1;T/=np.linalg.norm(T);U=np.cross(v1,T);U=U if U@up>0 else -U;T=np.cross(U,v1);v2=U-0;print('стена',I1.sum(),len(P),'до стены',((X-o1)@v1).round(1)[:5])
o2=o1.copy()
O=o1+((cen-o1)@T)*T+((cen-o1)@U)*U;px=.004;Rm={i.name:(i.cam_from_world().rotation.matrix(),i.cam_from_world().translation*s) for i in IM};ims={n:cv2.imread(f'{D}/full/{n}') for n in N};q=4032/1600
def ortho(o,a,b,nn,x0,x1,y0,y1,name):
    xs=np.arange(x0,x1,px);ys=np.arange(y1,y0,-px);Xg,Yg=np.meshgrid(xs,ys);W3=o+Xg[...,None]*a+Yg[...,None]*b;best=np.full(Xg.shape,0.,'f4');acc=np.zeros(Xg.shape+(3,),'f4');wa=np.zeros(Xg.shape,'f4');idx=np.full(Xg.shape,-1,'i2')
    for ii,n in enumerate(N):
        r_,t=Rm[n];c=W3@r_.T+t;z=c[...,2];u=c[...,0]/z;v=c[...,1]/z;r2=u*u+v*v;g=(1+k1*r2)*f;uu=(u*g+cx)*q;vv=(v*g+cy)*q;H,Wd=ims[n].shape[:2]
        ok=(z>.3)&(uu>30)&(uu<Wd-30)&(vv>30)&(vv<H-30);vd=X[ii]-W3;l=np.linalg.norm(vd,axis=-1);cs=(vd@nn)/l;w=np.where(ok,(cs/l)**2*np.minimum(np.minimum(uu,Wd-uu)/(Wd*.12),1).clip(.02)*np.minimum(np.minimum(vv,H-vv)/(H*.12),1).clip(.02),0).astype('f4')
        c_=cv2.remap(ims[n],uu.astype('f4'),vv.astype('f4'),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR);m=w>best;acc[m]=c_[m];best[m]=w[m];idx[m]=ii
    cv2.imwrite(f'{D}/{name}{k}.jpg',acc.clip(0,255).astype('u1'),[1,95]);cv2.imwrite(f'/tmp/{name}{k}.jpg',cv2.resize(acc.clip(0,255).astype('u1'),None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA));np.save(f'{D}/{name}{k}_i.npy',idx);print(name,acc.shape,'покрытие',(best>0).mean().round(2))
e=(X-O)@T;px=.01
# высота земли относительно камеры: согласованность соседних кадров
def patch(h,al,st=.03):
    n=np.cos(al)*U+np.sin(al)*v1;e2=np.cross(T,n);e2=e2 if e2@v1>0 else -e2;er=[]
    for i in range(0,len(N)-1):
        m=(X[i]+X[i+1])/2;o=X[i]-n*h;xs=np.arange(-1.2,1.2,st);x0=((X[i+1]-X[i])@T)/2;ys=np.arange(-4.6,-2.4,st);Xg,Yg=np.meshgrid(xs+x0,ys);W3=o+Xg[...,None]*T+Yg[...,None]*e2;c2=[]
        for n_ in (N[i],N[i+1]):
            r_,t=Rm[n_];c=W3@r_.T+t;z=c[...,2];u=c[...,0]/z;v=c[...,1]/z;c2.append(cv2.remap(sm[n_],((u*f+cx)*q/4).astype('f4'),((v*f+cy)*q/4).astype('f4'),1,borderValue=0).astype('f4'))
        ok=(c2[0]>0)&(c2[1]>0)
        if ok.mean()>.25:
            A,B=[(c-cv2.GaussianBlur(c,(0,0),4))[ok].clip(-25,25) for c in c2];er.append((A*B).sum()/np.sqrt((A*A).sum()*(B*B).sum()+1))
    return np.median(er) if len(er)>2 else -1.
sm={n:cv2.resize(cv2.cvtColor(ims[n],6),None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA) for n in N}
best=max((patch(h,al),h,al) for h in np.arange(1.,2.6,.06) for al in np.radians(np.arange(-14,14.1,1.)))
best=max((patch(h,al,.02),h,al) for h in best[1]+np.arange(-.06,.061,.015) for al in best[2]+np.radians(np.arange(-1,1.01,.25)));print('земля: сходство, высота, наклон',[float(np.round(v,3)) for v in best]);h,al=best[1:]
gn=np.cos(al)*U+np.sin(al)*v1;e2=np.cross(T,gn);e2=e2 if e2@v1>0 else -e2
px=.004 if len(sys.argv)<3 else float(sys.argv[2]);d=np.median((X-O)@v1);ortho(O,T,U,v1,e.min()-3,e.max()+3,-h-.4,5.,'w');Go=cen-gn*h;ortho(Go,T,e2,gn,((X-Go)@T).min()-2,((X-Go)@T).max()+2,-9.,.5,'g')
