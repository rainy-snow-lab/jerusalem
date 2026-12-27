# точные позы COLMAP + глубины Depth Anything 3, подогнанные к точкам сцены -> плотное облако без дублей
import sys,json,numpy as np,cv2,time,glob,pycolmap
from align import run
S=sys.argv[1];FAR=float(sys.argv[2]);UP=float(sys.argv[3]);SKY=int(sys.argv[4]);TR=sys.argv[5] if len(sys.argv)>5 else None
rec=pycolmap.Reconstruction(S+'/sfm/0');cam=list(rec.cameras.values())[0];M,W_,B=run(S,0);t0=time.time()
im={int(i.name[:3]):i for i in rec.images.values() if i.has_pose};fr=sorted(im);print('кадров',len(fr),'камера',cam.params)
Rw={i:im[i].cam_from_world().rotation.matrix().T for i in fr};Cw={i:im[i].projection_center() for i in fr}
# сцена COLMAP -> игра: поворот по кадрам, масштаб и сдвиг по пути
from scipy.spatial.transform import Rotation as RR
Q=RR.from_matrix([B[i]['R']@Rw[i].T for i in fr]);q=Q.mean()
for _ in range(8):
    e=(q.inv()*Q).magnitude();q=Q.mean(1/(.01+e))
P0=np.array([Cw[i] for i in fr])@q.as_matrix().T;G=np.array([[M[i]['x'],M[i]['z']] for i in fr]);z=(P0[:,0]-P0[:,0].mean())+1j*(P0[:,2]-P0[:,2].mean());gg=(G-G.mean(0))@[1,1j];s=(np.conj(z)@gg)/(np.conj(z)@z);yaw=np.angle(s);sc=abs(s);Ry=np.array([[np.cos(yaw),0,-np.sin(yaw)],[0,1,0],[np.sin(yaw),0,np.cos(yaw)]]);A=Ry@q.as_matrix();T=np.array([G[:,0].mean(),0,G[:,1].mean()])-sc*(np.array([Cw[i] for i in fr])@A.T).mean(0);Cg={i:sc*A@Cw[i]+T for i in fr};Rg={i:A@Rw[i] for i in fr}
y0=Cg[fr[0]][1];err=np.linalg.norm(np.array([Cg[i][[0,2]] for i in fr])-G,axis=1);print('масштаб',sc.round(3),'доворот',np.degrees(yaw).round(1),'разброс',np.degrees(e).max().round(1),'ошибка м',np.median(err).round(2),err.max().round(2),'высота',(Cg[fr[-1]][1]-y0).round(2))
for i in fr:Cg[i]=Cg[i]-[0,y0,0]
H0,W0=W_[0]['d'].shape[1:];H,Wd=int(H0*UP),int(W0*UP);uu,vv=np.meshgrid(np.arange(Wd)+.5,np.arange(H)+.5);f0=cam.params[0]/cam.width;ap=cv2.imread(f"{S}/{M[fr[0]]['id']}.jpg").shape;F=[];fpx=f0*Wd
def fit(i,d):
    p=[(q.xy,rec.points3D[q.point3D_id]) for q in im[i].points2D if q.has_point3D()];uv=np.array([a for a,_ in p]);X=np.array([b.xyz for _,b in p]);er=np.array([b.error for _,b in p]);z=((X-Cw[i])@Rw[i][:,2])*sc;u=uv[:,0]/cam.width*W0;v=uv[:,1]/cam.height*H0;D=cv2.remap(d,(u-.5).astype('f4'),(v-.5).astype('f4'),cv2.INTER_LINEAR).ravel();k=(z>.3)&(z<FAR*1.5)&(er<1.5)&(D>0);y=np.log(z[k]/D[k]);bas=lambda u,v,D:np.stack([u*0+1,u,v,u*v,u*u,v*v,D,D*D,D*u,D*v],-1);b=bas(u[k]/W0-.5,v[k]/H0-.5,np.log(D[k])-2);w=np.ones(len(y));lam=np.diag([0]+[2.]*9)
    for _ in range(12):
        c=np.linalg.solve((b*w[:,None]).T@b+lam,(b*w[:,None]).T@y);r=y-b@c;w=1/np.maximum(np.abs(r),.02)*.02
    a,b2=np.meshgrid((np.arange(W0)+.5)/W0-.5,(np.arange(H0)+.5)/H0-.5);g=bas(a,b2,np.log(d)-2)@c;med=np.median(y);return d*np.exp(np.clip(g,med-.5,med+.5)).astype('f4'),len(y),np.median(np.abs(r)),med
st=[]
for i in fr:
    b=B[i];w=W_[b['k']];d=(w['d'][b['j']]*b['s']).astype('f4');d,n_,r_,md=fit(i,d);st.append((n_,r_,md));img=cv2.resize(cv2.imread(f"{S}/{M[i]['id']}.jpg"),(Wd,H),interpolation=cv2.INTER_AREA);ld=np.log(np.maximum(d,.05))
    gx=cv2.Sobel(ld,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(ld,cv2.CV_32F,0,1,ksize=3)/8;edge=np.hypot(gx,gy);D=cv2.resize(d,(Wd,H),interpolation=cv2.INTER_LINEAR);e=cv2.resize(cv2.dilate(edge,np.ones((2,2))),(Wd,H));ok=(D<FAR)&(D>.5)&(e<.06);m=int(5*UP);ok[:m]=ok[-m:]=0;ok[:,:m]=ok[:,-m:]=0;sky=np.zeros((H,Wd),bool)
    if SKY:
        hsv=cv2.cvtColor(img,cv2.COLOR_BGR2HSV);br=(((hsv[...,2]>165)&(hsv[...,1]<38))|((hsv[...,0]>92)&(hsv[...,0]<128)&(hsv[...,2]>110)&(hsv[...,1]>25)&(img[...,0].astype(int)>img[...,2]+14))).astype('u1');br[int(H*.62):]=0;nl,lb=cv2.connectedComponents(br);top=np.unique(lb[int(m)+1:int(H*.10)]);sky=np.isin(lb,top[top>0]);cnt=np.bincount(lb.ravel());big=np.where(cnt>300*UP*UP)[0];far=[q for q in big[big>0] if np.median(D[lb==q])>18];sky|=np.isin(lb,far)&(D>12);sky=cv2.morphologyEx(sky.astype('u1'),cv2.MORPH_CLOSE,np.ones((3,3)))>0;ok&=~(cv2.dilate(sky.astype('u1'),np.ones((3,3)))>0)
    X=np.stack([(uu-Wd/2)/fpx*D,(vv-H/2)/fpx*D,D],-1);Pw=(X@Rg[i].T+Cg[i]).astype('f4');sm=cv2.GaussianBlur(Pw,(0,0),1.6*UP);N=np.cross(np.gradient(sm,axis=0),np.gradient(sm,axis=1));N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;V=Cg[i]-Pw;V/=np.linalg.norm(V,axis=-1,keepdims=True);cs=(N*V).sum(-1);N[cs<0]*=-1;cs=np.abs(cs)
    F.append(dict(P=Pw[ok],N=N[ok].astype('f4'),C=img[ok][:,::-1].astype('f4')/255,f=(D[ok]/fpx).astype('f4'),cs=cs[ok].astype('f4'),z=D[ok],ok=ok,gr=(N[...,1]>.8)&(Pw[...,1]<Cg[i][1]-1.),d=d,sky=cv2.resize(sky.astype('u1'),(W0,H0),interpolation=cv2.INTER_NEAREST),sk=sky,R=Rg[i],t=Cg[i]))
st=np.array(st);print((st[:,1]*100).round(1).tolist());print('точек на кадр',st[:,0].min(),'ошибка глубины',st[:,1].max().round(3),'поправка',np.exp(st[:,2]).min().round(2),np.exp(st[:,2]).max().round(2));n=len(F);f1=f0*W0;print('точек',sum(len(f['P']) for f in F),round(time.time()-t0,1),flush=True);MK=[]
def look(f,g):
    L=len(f['P']);q=(f['P']-g['t'].astype('f4'))@g['R'].astype('f4');z=q[:,2];ok=z>.5;u=np.zeros(L,int);v=u.copy();iz=f1/z[ok];u[ok]=np.clip(q[ok,0]*iz+W0/2,-9,W0+9);v[ok]=np.clip(q[ok,1]*iz+H0/2,-9,H0+9);ok&=(u>6)&(u<W0-7)&(v>6)&(v<H0-7);u[~ok]=0;v[~ok]=0;return z,ok,u,v
for i,f in enumerate(F):
    L=len(f['P']);fr_=np.zeros(L,'i1');su=np.zeros(L,'i1');f['pr']=[]
    for j in range(max(0,i-8),min(n,i+17)):
        if j==i:continue
        g=F[j];z,ok,u,v=look(f,g);dj=g['d'][v,u];sk=g['sky'][v,u]>0
        fr_+=ok&((dj>z*1.09+.2)|(sk&(z<60)));su+=ok&~sk&(np.abs(dj-z)<.05*z+.08);f['pr'].append((j,np.where(ok&~sk&(np.abs(dj-z)<.12*z+.12)&(z<.93*f['z']))[0].astype('i4'),))
    good=(fr_==0)|(su>=fr_);good&=~((fr_>=1)&(su==0));f['good']=good;f['su']=su;gm=np.zeros(H*Wd,'u1');ix=np.where(f['ok'].ravel())[0];gm[ix[good]]=1;f['gm']=cv2.resize(gm.reshape(H,Wd),(W0,H0),interpolation=cv2.INTER_NEAREST)
    bad=np.zeros(H*Wd,'u1');bad[ix[~good]]=1;bad=cv2.dilate(cv2.morphologyEx(bad.reshape(H,Wd),cv2.MORPH_OPEN,np.ones((3,3))),np.ones((5,5)));m=np.where(f['sk']&~f['gr'],2,np.where((bad>0)&~f['gr'],0,1)).astype('u1');q=int(5*UP);m[:q]=0;m[-q:]=0;m[:,:q]=0;m[:,-q:]=0;MK.append(m)
for f in F:
    bet=np.zeros(len(f['P']),bool)
    for j,ix in f['pr']:
        ix=ix[~bet[ix]];q=(f['P'][ix]-F[j]['t'].astype('f4'))@F[j]['R'].astype('f4');u=(q[:,0]*f1/q[:,2]+W0/2).astype(int);v=(q[:,1]*f1/q[:,2]+H0/2).astype(int);bet[ix[F[j]['gm'][v,u]>0]]=1
    f['k']=f['good']&~bet;del f['pr']
for f in F:
    for a in('P','N','C','f','cs','su'):f[a]=f[a][f['k']]
print('после чистки',sum(len(f['P']) for f in F),round(time.time()-t0,1),flush=True)
A={a:np.concatenate([f[a] for f in F]) for a in('P','N','f','cs','su','C')};K=np.array([[fpx,0,Wd/2],[0,fpx,H/2],[0,0,1]]);np.savez(S+'/pts.npz',**A,cf=A['f'],i=np.concatenate([np.full(len(f['P']),j,'i2') for j,f in enumerate(F)]),MK=np.array(MK),cam=np.array([f['t'] for f in F]),R=np.array([f['R'] for f in F]),K=np.array([K]*n),ids=[M[i]['id'] for i in fr])
