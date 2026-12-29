"""Кипы готовых фигур солдат, без пересборки из исходных моделей: python3 kip.py idf4|idf2 каталог_игры каталог_build/v13
idf4: новая кипа, материал 11: шейдер js/people.js показывает её только у Стены Плача. Рисунок берётся у idf2 и перекрашивается.
idf2: кипа сдвинута к затылку, иначе у склонившего голову её не видно сзади. Пряди под ней убраны.
Повторный запуск безопасен: прежняя кипа снимается."""
import json,base64,zlib,sys,io,numpy as np
from PIL import Image
WHO=sys.argv[1];G=sys.argv[2]+'/people/';sys.path.insert(0,sys.argv[3]);from pack import dec,pad,z,sections
ID,SRC,MAT=WHO,'idf2',11 if WHO=='idf4' else 0;J=json.load(open(G+'people.json'));A={a['id']:a for a in J['avatars']};a=A[ID]
def load(a):
    _,n,parts,b=json.load(open(G+a['id']+'.z.json'));r=zlib.decompress(base64.b64decode(b),31);o=0;out=b''
    for q in parts:out+=dec(r[o:o+q[0]],*q[1:]);o+=q[0]
    assert len(out)==n;v=a['nv'];o=0;d=[]
    for t,c,w in(('<i2',v,4),('i1',v,4),('<u2',v,2),('u1',v,4),('u1',v,4),('<u2',a['i1'],0),('<u2',a['i2'],0),('<u2',a['i3'],0)):
        x=np.frombuffer(out,t,c*(w or 1),o);o+=pad(x.nbytes);d.append(x.reshape(-1,w).copy() if w else x.copy())
    return d
d=load(a);n0=a['nv'];fresh=not (d[0][:,3]==11).any()
def keep(ok): # убирает треугольники, где ok ложно, и лишние вершины
    global n0
    L=[t[ok[t].all(1)] for t in(d[k].reshape(-1,3) for k in(5,6,7))];u=np.unique(np.concatenate([t.ravel() for t in L]));m=np.zeros(n0,int);m[u]=np.arange(len(u))
    for k in range(5):d[k]=d[k][u]
    for k,t in zip((5,6,7),L):d[k]=m[t].ravel().astype('<u2')
    n0=len(u)
_u=d[2]/65535;keep(~((_u[:,0]>.8745)&(_u[:,1]>.687)&(_u[:,1]<.813)&(d[0][:,3]!=1)))
# место головы в позе сборки
def mat(r,q):
    x,y,z_,w=np.array(q)/np.linalg.norm(q);M=np.eye(4);M[:3,:3]=np.array([[1-2*(y*y+z_*z_),2*(x*y-z_*w),2*(x*z_+y*w)],[2*(x*y+z_*w),1-2*(x*x+z_*z_),2*(y*z_-x*w)],[2*(x*z_-y*w),2*(y*z_+x*w),1-2*(x*x+y*y)]])*r[3];M[:3,3]=r[:3];return M
W=[]
for i,(r,q) in enumerate(zip(a['rest'],a['restq'])):m=mat(r,q);W.append(m if J['parents'][i]<0 else W[J['parents'][i]]@m)
hj=J['joints'].index('Bip01 Head');hc=W[hj][:3,3]
P=d[0][:,:3]/12000;T=d[5].reshape(-1,3);T=T[(P[T][:,:,1]>hc[1]+.03).all(1)&(d[0][T][:,:,3]==0).all(1)];Q=P[T];sk=P[(P[:,1]>hc[1]+.09)&(d[0][:,3]==0)];cz=(sk[:,2].min()+sk[:,2].max())/2
O=np.array([hc[0],hc[1]+.115,cz-.004]);ax=np.array([0,1,-.80]);ax/=np.linalg.norm(ax);e1=np.array([1.,0,0]);e2=np.cross(ax,e1)
S,TH,NU,NV=.68,.0065,32,9
_q=P-O;_q/=np.linalg.norm(_q,axis=1,keepdims=True);keep(~((d[0][:,3]==1)&(np.arccos(np.clip(_q@ax,-1,1))<S*1.03)))
def ray(D):
    e,f=Q[:,1]-Q[:,0],Q[:,2]-Q[:,0];h=np.cross(D,f);det=(e*h).sum(1);ok=np.abs(det)>1e-12;inv=1/np.where(ok,det,1);s=O-Q[:,0];u=(s*h).sum(1)*inv;q=np.cross(s,e);v=(q@D)*inv;t=(f*q).sum(1)*inv
    t=t[ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>.05)&(t<.2)];return t.max()
def di(u,v):
    p=u*2*np.pi;t=v*S;return ax*np.cos(t)+(e1*np.sin(p)+e2*np.cos(p))*np.sin(t)
R=np.array([[ray(di(i/64,j/18*1.1)) for i in range(64)] for j in range(19)]);H=R.copy()
for _ in range(6):
    K=np.vstack([H[:1],H,H[-1:]]);H=np.maximum(R,(H*2+K[:-2]+K[2:]+np.roll(H,1,1)+np.roll(H,-1,1))/6)
H[0]=H[0].max()
def hh(u,v):
    x=(u%1)*64;y=min(v/1.1*18,17.999);i,j=int(x),int(y);f,g=x-i,y-j;i%=64;k=(i+1)%64;return (H[j,i]*(1-f)+H[j,k]*f)*(1-g)+(H[j+1,i]*(1-f)+H[j+1,k]*f)*g
ss=lambda a_,b_,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a_)/(b_-a_))))
V=np.array([[O+di(i/NU,j/NV)*(hh(i/NU,j/NV)+TH*(1-.45*ss(.72,.99,j/NV))-(.0035 if j==NV else 0)) for i in range(NU+1)] for j in range(NV+1)])
ix=lambda j,i:n0+j*(NU+1)+i
def grid(us,rows):
    L=[]
    for j0,j1 in zip(rows,rows[1:]):
        for i in range(0,NU,us):
            p,q,r,s=ix(j0,i),ix(j0,i+us),ix(j1,i),ix(j1,i+us)
            if j0:L+=[(p,q,r)]
            L+=[(q,s,r)]
    F=V.reshape(-1,3);t=np.array(L);c=F[t-n0];n=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);bad=(n*(c.mean(1)-O)).sum(1)<0;t[bad]=t[bad][:,::-1];return t
G1=grid(1,range(NV+1));F=V.reshape(-1,3);N=np.zeros_like(F)
c=F[G1-n0];n=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0])
for k in range(3):np.add.at(N,G1[:,k]-n0,n)
N=N.reshape(NV+1,NU+1,3);N[:,0]+=N[:,NU];N[:,NU]=N[:,0];N[0]=ax;N/=np.linalg.norm(N,axis=2,keepdims=True)
uv=np.array([[(1024+768+256*(.5+.468*j/NV*np.sin(i/NU*2*np.pi)),1024+384+256*(.5+.468*j/NV*np.cos(i/NU*2*np.pi)))for i in range(NU+1)]for j in range(NV+1)]).reshape(-1,2)/2048
# та же развёртка, что у кипы idf2 (проверка места на картинке)
m=len(F);d[0]=np.vstack([d[0],np.column_stack([np.round(F*12000),np.full(m,MAT)]).astype('<i2')]);d[1]=np.vstack([d[1],np.column_stack([np.round(N.reshape(-1,3)*127),np.full(m,127)]).astype('i1')])
d[2]=np.vstack([d[2],np.round(uv*65535).astype('<u2')]);d[3]=np.vstack([d[3],np.tile([hj,0,0,0],(m,1)).astype('u1')]);d[4]=np.vstack([d[4],np.tile([255,0,0,0],(m,1)).astype('u1')])
for k,g in((5,G1),(6,grid(2,[0,3,6,9])),(7,grid(4,[0,5,9]))):d[k]=np.concatenate([d[k],g.ravel().astype('<u2')]);a['i%d'%(k-4)]=len(d[k])
a['nv']=len(d[0]);b=b''.join(x.tobytes()+b'\0'*(-x.nbytes%4) for x in d);v=a['nv']
json.dump(z(sections(b,[v*8,v*4,v*4,v*4,v*4,*[pad(len(d[k])*2) for k in(5,6,7)]])),open(G+ID+'.z.json','w'),separators=(',',':'));open(G+'people.json','w').write(json.dumps(J,separators=(',',':'),ensure_ascii=False))
if fresh and ID=='idf4':
    for s in('','_m'):
        im=Image.open(G+ID+s+'.webp');k=Image.open(G+SRC+s+'.webp');w,w2=im.width,k.width;md=im.mode;c=k.crop([int(w2*q) for q in(.875,.6875,1,.8125)]).convert(md).resize((w//8,w//8))
        if 1: # светлая с оливковой каймой, её видно на тёмных волосах, вместо синей с белой
            q=np.array(c).astype(float);l=q[...,:3].mean(2);f=np.clip((l-75)/95,0,1)[...,None];lo=np.array([214,206,184])*np.clip(l/52,.9,1.1)[...,None];hi=np.array([92,98,62])*np.clip(l/200,.7,1.15)[...,None];q[...,:3]=np.clip(lo*(1-f)+hi*f,0,255);c=Image.fromarray(q.astype('u1'),md)
        im.paste(c,(int(w*.875),int(w*.6875)));im.save(G+ID+s+'.webp',quality=90,method=6)
        print(ID+s,md,w,w2)
print('голова',hc.round(3),'центр',O.round(3),'радиус',R.min().round(3),R.max().round(3),'вершин',v,[a['i1'],a['i2'],a['i3']])
