# Колёса: что крутится, а что стоит. python3 wheels.py каталог_игры. Читает нетронутые модели из in/, пишет игра/veh. Можно запускать повторно.
# awh в вершине: (r, z) крутится вокруг оси на высоте r; (-r, z) суппорт: поворачивает с колесом, но не крутится; (-100, 0) подножка мопеда, на ходу убрана.
import json,base64,zlib,sys,os,numpy as np
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../v13');import pack
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
G=sys.argv[1]+'/veh/'
def dz(z):
    if isinstance(z,str):return base64.b64decode(z)
    a=zlib.decompress(base64.b64decode(z[3]),31);o=0;r=b''
    for n,s,w,d in z[2]:r+=pack.dec(a[o:o+n],s,w,d);o+=n
    return r
class Mesh:
    def __init__(s,k):
        j=s.j=json.load(open(f'{H}/in/{k}.z.json'));s.k=k;P=np.frombuffer(dz(j['P']),np.int16).reshape(-1,4)
        s.p=P[:,:3]*j['s'];s.w=P[:,3].astype(int);s.c=np.frombuffer(dz(j['C']),np.uint8).reshape(-1,4).copy();s.n=np.frombuffer(dz(j['N']),np.int8).reshape(-1,4)/127.
        s.t=np.frombuffer(dz(j['T']),np.uint16).reshape(-1,2).copy() if 'T' in j else None;s.L=[np.frombuffer(dz(l),np.uint32 if j['u32'] else np.uint16).reshape(-1,3).astype(int) for l in j['L']];s.wh=[list(w) for w in j['wheels']]
        _,q=np.unique(np.round(s.p/.0005).astype(int),axis=0,return_inverse=True);q=q.ravel();m=q.max()+1;I=q[s.L[0]]
        s.lab=cc(coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),(m,m)),False)[1][q]
        s.on=np.zeros(len(s.p),bool);s.on[np.unique(s.L[0])]=True
    def parts(s):
        for c in np.unique(s.lab[s.on]):yield np.where((s.lab==c)&s.on)[0]
    def add(s,P,N,C,W,T,lv):
        T=np.array(T);cr=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);bad=(cr*N[T].mean(1)).sum(1)<0;T[bad]=T[bad][:,[0,2,1]] # обход вершин по нормали, иначе свет вывернется
        b=len(s.p);s.p=np.r_[s.p,P];s.n=np.r_[s.n,np.c_[N,np.zeros(len(N))]];s.c=np.r_[s.c,np.array(C,np.uint8)];s.w=np.r_[s.w,np.full(len(P),W)];s.L[lv]=np.r_[s.L[lv],np.array(T)+b]
    def freeze(s,lv,drop=False):
        """Треугольник, где часть вершин на колесе, а часть на кузове: иначе он растягивался бы при вращении."""
        T=s.L[lv]
        if not len(T):return
        k=s.w[T]>0;mix=k.any(1)&~k.all(1)
        if drop:s.L[lv]=T[~mix];return
        u,inv=np.unique(T[mix],return_inverse=True);b=len(s.p);T=T.copy();T[mix]=inv.reshape(-1,3)+b
        for f in'pnc':setattr(s,f,np.r_[getattr(s,f),getattr(s,f)[u]])
        s.w=np.r_[s.w,np.zeros(len(u),int)];s.L[lv]=T
    def cut(s,lv):s.L[lv]=s.L[lv][~(s.w[s.L[lv]]>0).all(1)]
    def save(s):
        used=np.unique(np.concatenate([l.ravel() for l in s.L]));m=np.full(len(s.p),-1);m[used]=np.arange(len(used));p=s.p[used];n=len(used);S=np.abs(p).max()/32000
        P=np.c_[np.round(p/S),s.w[used]].astype('<i2');z=lambda b:pack.z([(b,pack.ALL)]);big=n>=65536
        o={**s.j,'s':S,'n':n,'wheels':s.wh,'u32':big,'P':z(P.tobytes()),'N':z(np.clip(np.round(s.n[used]*127),-127,127).astype(np.int8).tobytes()),'C':z(s.c[used].tobytes()),'L':[z(m[l].astype('<u4' if big else '<u2').tobytes()) if len(l)>99 else base64.b64encode(m[l].astype('<u4' if big else '<u2').tobytes()).decode() for l in s.L]}
        if s.t is not None:o['T']=z(s.t[used].tobytes())
        json.dump(o,open(G+s.k+'.z.json','w'),separators=(',',':'));print(s.k,'вершин',n,'треугольников',[len(l) for l in s.L],'осей',len(s.wh))
def lathe(s,W,lv,y,z,prof,seg,col):
    """Тело вращения вокруг оси x: prof = [(x, r)], нормали по профилю."""
    P=[];N=[];T=[];q=np.array(prof,float)
    for i in range(len(q)-1):
        (x0,r0),(x1,r1)=q[i],q[i+1];d=np.array([x1-x0,r1-r0]);nx,nr=-d[1],d[0];l=np.hypot(nx,nr) or 1;nx/=l;nr/=l;b=len(P)
        for a in np.arange(seg+1)/seg*2*np.pi:
            cs,sn=np.cos(a),np.sin(a)
            for x,r in((x0,r0),(x1,r1)):P.append((x,y+cs*r,z+sn*r));N.append((nx,cs*nr,sn*nr))
        for k in range(seg):
            a=b+k*2;T+=[(a,a+1,a+3),(a,a+3,a+2)]
    s.add(np.array(P),np.array(N),[col]*len(P),W,T,lv)
def spokes(s,W,lv,y,z,x0,x1,r0,r1,w0,w1,num,col,a0=0.,flat=None):
    """Спицы: бруски от r0 до r1, ширина w0 у ступицы и w1 у обода; flat = +1/-1/0: одна пластина."""
    P=[];N=[];T=[]
    for i in range(num):
        a=a0+i/num*2*np.pi;u=np.array([0,np.cos(a),np.sin(a)]);v=np.array([0,-np.sin(a),np.cos(a)]);o=np.array([0,y,z]);X=np.array([1.,0,0])
        def quad(q,n):
            b=len(P);P.extend(q);N.extend([n]*4);T.extend([(b,b+1,b+2),(b,b+2,b+3)])
        A=lambda x,r,w:o+X*x+u*r+v*w
        for x,g in(((x1,1),) if flat==1 else ((x0,-1),) if flat==-1 else (((x0+x1)/2,1),) if flat==0 else ((x0,-1),(x1,1))):quad([A(x,r0,-w0),A(x,r1,-w1),A(x,r1,w1),A(x,r0,w0)],X*g)
        if flat is None:
            for g in(-1,1):quad([A(x0,r0,g*w0),A(x0,r1,g*w1),A(x1,r1,g*w1),A(x1,r0,g*w0)],v*g)
    s.add(np.array(P),np.array(N),[col]*len(P),W,T,lv)
def bar(m,lv,p0,p1,wx,wz,col,X=None):
    """Брусок от p0 до p1, полуширины wx и wz."""
    p0,p1=np.array(p0,float),np.array(p1,float);d=p1-p0;d/=np.linalg.norm(d);X=np.array(X,float) if X is not None else np.array([1.,0,0]) if abs(d[0])<.9 else np.array([0.,1,0]);Z=np.cross(X,d);Z/=np.linalg.norm(Z);X=np.cross(d,Z);P=[];N=[];T=[]
    def quad(q,n):
        b=len(P);P.extend(q);N.extend([n]*4);T.extend([(b,b+1,b+2),(b,b+2,b+3)])
    for A,B,wa,wb in((X,Z,wx,wz),(Z,X,wz,wx)):
        for e in(-1,1):quad([p0+A*e*wa-B*wb,p1+A*e*wa-B*wb,p1+A*e*wa+B*wb,p0+A*e*wa+B*wb],A*e)
    for e,c in((-1,p0),(1,p1)):quad([c-X*wx-Z*wz,c+X*wx-Z*wz,c+X*wx+Z*wz,c-X*wx+Z*wz],d*e)
    m.add(np.array(P),np.array(N),[col]*len(P),0,T,lv)
TY=[34,34,34,4];DK=[22,22,23,0]
# --- машины: вокруг оси крутится только то, что целиком лежит в колесе; суппорт стоит
CAR={'suv':(.65,.885,[34,34,34,0],None),'duster':(.67,.88,[190,190,192,7],1),'sedan':(.65,.895,[190,190,194,7],None),'prius':(.62,.85,[14,14,15,1],1),'van':(.71,.955,[120,120,122,7],None)}
for k,(xi,xo,rim,mid) in CAR.items():
    m=Mesh(k);w0=m.w.copy();m.w[:]=0;nw=len(m.wh);cal=0
    for v in m.parts():
        q=m.p[v];f=w0[v]
        if not(f>0).all() or f.min()!=f.max() or np.abs(q[:,0]).min()<.5 and k!='van':continue
        i=f[0]-1;y,z,r=m.wh[i];mid_=(q.min(0)+q.max(0))/2;off=np.hypot(mid_[1]-y,mid_[2]-z);d=np.hypot(q[:,1]-y,q[:,2]-z)
        c=k in('suv','duster') and d.min()>.13 and d.max()<.195 and off>.1 or k=='prius' and off>.1 and (m.c[v,3]==6).all();cal+=c
        m.w[v]=i+1+(nw if c else 0)
    if k=='prius': # красный суппорт бывает приварен к диску
        r=(m.c[:,3]==6)&(m.w>0)&(m.w<=nw);m.w[r]+=nw
    m.wh+=[[-y,z,r] for y,z,r in m.wh[:nw]]
    # уровни детализации берут те же вершины; вершин, которых нет в самом подробном, на колесе нет
    if mid:m.cut(2)
    m.cut(3)
    for lv in range(4):m.freeze(lv)
    for i in range(nw):
        y,z,r=m.wh[i]
        for g in(-1,1):
            if mid:
                lathe(m,i+1,2,y,z,[(g*xi,r),(g*(xo-.02),r),(g*xo,r*.92),(g*xo,r*.66)][::g],18,TY);lathe(m,i+1,2,y,z,[(g*(xo-.05),r*.68),(g*(xo-.05),.001)][::g],18,DK);spokes(m,i+1,2,y,z,xo-.03,xo-.03,.0,r*.68,.045,.035,5,rim,flat=1) if g>0 else spokes(m,i+1,2,y,z,-xo+.03,-xo+.03,.0,r*.68,.045,.035,5,rim,flat=-1)
            lathe(m,i+1,3,y,z,[(g*(xi+.1),r),(g*xo,r),(g*xo,r*.62)][::g],10,TY);lathe(m,i+1,3,y,z,[(g*(xo-.02),r*.64),(g*(xo-.02),.001)][::g],10,DK);spokes(m,i+1,3,y,z,g*(xo-.012),g*(xo-.012),0,r*.62,.05,.05,5,rim,flat=g)
    print(k,'суппортов',cal,end=' ');m.save()
# --- мопед: модель стояла задом наперёд
m=Mesh('vespa');m.p[:,[0,2]]*=-1;m.n[:,[0,2]]*=-1;m.wh=[[.203,.664,.203],[.203,-.485,.203],[-100,0,0]];n=0
for v in m.parts():
    q=m.p[v];a,b=q.min(0),q.max(0)
    for i,(y,z,r) in enumerate(m.wh[:2]):
        if np.hypot(q[:,1]-y,q[:,2]-z).max()<r*1.04 and np.abs(q[:,0]).max()<.09 and b[1]-a[1]>.3:m.w[v]=i+1;n+=1
    if a[1]<.05 and b[1]<.3 and abs(a[2]-.026)<.02:m.w[v]=3;n+=1
assert n==4,n
def fz(lv): # у мопеда есть развёртка: новые вершины копируют и её
    T=m.L[lv];k=m.w[T];mix=(k!=k[:,:1]).any(1)
    if mix.any():
        u,inv=np.unique(T[mix],return_inverse=True);b=len(m.p);T=T.copy();T[mix]=inv.reshape(-1,3)+b
        for f in'pnct':setattr(m,f,np.r_[getattr(m,f),getattr(m,f)[u]])
        m.w=np.r_[m.w,np.zeros(len(u),int)];m.L[lv]=T
    print('смешанных',lv,mix.sum(),end=' ')
for lv in(0,2,3):fz(lv)
m.save()
# --- коляски
def ring(m,W,lv,y,z,xa,xb,r,ri,seg,col):lathe(m,W,lv,y,z,[(xa,ri),(xa,r),(xb,r),(xb,ri)],seg,col)
for k,ax,R,x0,xw in(('pram_a',[(.104,.246),(.104,-.2755)],.1055,.23,(.235,.261)),('pram_b',[(.1372,.3512),(.1372,-.1308)],.1385,.188,(.2,.236))):
    m=Mesh(k);m.wh=[[y,z,y] for y,z in ax];n=0
    for v in m.parts():
        q=m.p[v]
        for i,(y,z) in enumerate(ax):
            if np.hypot(q[:,1]-y,q[:,2]-z).max()<R and np.abs(q[:,0]).min()>x0:m.w[v]=i+1;n+=1
    print(k,'деталей колёс',n,end=' ')
    for lv in(2,3):m.freeze(lv,True);m.cut(lv)
    if k=='pram_a': # средний уровень потерял раму: каждую пропавшую деталь заменяет брусок по её размерам
        have=set(m.lab[m.L[2]].ravel());c0=0
        for v in list(m.parts()):
            if m.w[v[0]] or m.lab[v[0]] in have:continue
            q=m.p[v];c=(q.min(0)+q.max(0))/2;_,_,A=np.linalg.svd(q-q.mean(0),full_matrices=False);u=(q-c)@A.T;lo,hi=u.min(0),u.max(0);c=c+((lo+hi)/2)@A;h=(hi-lo)/2
            if h[1]>.04:
                T=m.L[0];T=T[m.lab[T[:,0]]==m.lab[v[0]]];m.L[2]=np.r_[m.L[2],T];print('+%d'%len(T),end=' ');continue
            U,cn=np.unique(m.c[v],axis=0,return_counts=True);bar(m,2,c-A[0]*h[0],c+A[0]*h[0],h[1],h[2],U[cn.argmax()].tolist(),A[1]);c0+=1
        print('рама',c0,end=' ')
    else:
        F=[217,217,217,3]
        for g in(-1,1):
            x=g*.178
            for lv in(2,3):bar(m,lv,(x,.255,-.03),(x,.41,.27),.008,.012,F);bar(m,lv,(x,.40,.262),(x,.50,.272),.008,.022,F)
            bar(m,3,(x,.47,-.16),(x,.25,.33),.008,.014,F);bar(m,3,(x,.157,-.13),(x,.157,.35),.007,.008,F)
            for z in(-.12,.34):bar(m,3,(x,.15,z),(x,.27,z+(.05 if z<0 else -.04)),.007,.012,F)
    for i,(y,z) in enumerate(ax):
        for g in(-1,1):
            a,b=sorted((g*xw[0],g*xw[1]))
            for lv,seg in((2,18),(3,10)):
                if k=='pram_a':ring(m,i+1,lv,y,z,a,b,y,.078,seg,[43,43,43,4]);spokes(m,i+1,lv,y,z,a,b,0,.08,.012,.027,3,[43,43,43,4],np.pi/3*0,flat=None if lv==2 else 0)
                else:ring(m,i+1,lv,y,z,a,b,y,.112,seg,[202,202,199,4]);spokes(m,i+1,lv,y,z,a,b,0,.114,.003,.003,16 if lv==2 else 8,[217,217,217,3],flat=0)
    m.save()
# pram_c снята с настоящей коляски одним куском: колёса срезаны и сделаны заново, передним добавлены вилки
m=Mesh('pram_c');m.wh=[[.1,.315,.1],[.148,-.232,.148]];FX,RX=.178,.262
for lv in(0,2,3):
    q=m.p[m.L[lv]].mean(1);a=np.abs(q[:,0]);m.L[lv]=m.L[lv][~((a>.222)&(np.hypot(q[:,1]-.15,q[:,2]+.23)<.168)|(a>.075)&(q[:,1]<.205)&(q[:,2]>.262))]
    for g in(-1,1):
        for i,(xc,h,r) in enumerate(((g*FX,.019,.1),(g*RX,.021,.148))):
            y,z,_=m.wh[i];tr,rc=[40,40,42,4],[96,97,102,0]
            if lv==0:
                lathe(m,i+1,0,y,z,[(xc-h*.7,r*.76),(xc-h,r*.84),(xc-h*.9,r*.93),(xc-h*.5,r*.985),(xc,r),(xc+h*.5,r*.985),(xc+h*.9,r*.93),(xc+h,r*.84),(xc+h*.7,r*.76)],30,tr)
                lathe(m,i+1,0,y,z,[(xc+h*.75,r*.79),(xc+h*.75,r*.68),(xc-h*.75,r*.68),(xc-h*.75,r*.79)],30,rc);spokes(m,i+1,0,y,z,xc-h*.45,xc+h*.45,r*.1,r*.71,r*.12,r*.085,5,rc)
                lathe(m,i+1,0,y,z,[(xc-h*.95,.001),(xc-h*.95,r*.2),(xc+h*.95,r*.2),(xc+h*.95,.001)],16,[60,61,65,0])
            else:
                seg=18 if lv==2 else 10;ring(m,i+1,lv,y,z,xc-h,xc+h,r,r*.7,seg,tr);spokes(m,i+1,lv,y,z,xc-h*.4,xc+h*.4,0,r*.72,r*.13,r*.09,5,rc,flat=None if lv==2 else 0)
        # вилка: две щеки, перемычка и стойка до рамы; ось задних колёс
        F=[104,103,106,0];x=g*FX
        for e in(-1,1):bar(m,lv,(x+e*.027,.094,.315),(x+e*.027,.212,.322),.004,.013,F)
        bar(m,lv,(x,.206,.321),(x,.222,.323),.031,.017,F);bar(m,lv,(x,.218,.322),(g*.166,.285,.315),.014,.014,F)
        lv<3 and bar(m,lv,(g*.15,.148,-.232),(g*(RX-.018),.148,-.232),.011,.011,F)
m.save()
