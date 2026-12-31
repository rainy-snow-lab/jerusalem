"""Бороды и усы из прядей: python3 beards.py игра [id,id...]
Старая борода вырезается из готовой модели, новая растёт из той же кожи. Остальное в модели не меняется.
Материал вершин 12: развёртка смотрит в people/beard.webp (hairtex.py), цвет в people.json, поле bd."""
import sys,json,re,os,shutil,numpy as np
from scipy.spatial import cKDTree
from mesh import *
from style import STYLE
H=os.path.dirname(os.path.abspath(__file__))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def mask(u,v,b):
    """Где растёт борода, по развёртке лица (у всех мужчин Rocketbox она одинаковая)."""
    x=np.abs(u-.5);low=b.get('low',0)
    top=np.where(x<.048,.372,np.where(x<.17,.392-.030*(x-.048)/.122+low,np.where(x<.222,.362-.105*ss(.165,.205,x)+low*.5,9)));bot=.535-.115*ss(.02,.215,x)
    m=ss(top-.004,top+.022,v)*(1-ss(bot-.03,bot+.008,v))*(1-ss(.208,.224,x));lip=np.hypot(x/.058,(v-.4045)/.0195);m=m*ss(.95,1.20,lip)
    m=np.where(x>.16,m*ss(.255,.31,v),m);m=np.where((x>.045)&(x<.07)&(v<.40),m*(ss(.040,.066,x)*.6+.4),m)
    if b.get('must'):m=m*((v<.400)&(x<.072))
    return m
isM=lambda u,v:(v<.398)&(np.abs(u-.5)<.07)
def length(u,v,b):
    x=np.abs(u-.5);ch=np.exp(-((x/.078)**2))*ss(.405,.465,v);jaw=ss(.36,.46,v)*(1-ss(.1,.24,x)*.6)
    return b['cheek']+(b['chin']-b['cheek'])*np.maximum(ch,jaw*b.get('side',.45))
def thin(P,r,n,R):
    """Равномерно прореживает точки: не ближе r друг к другу, не больше n."""
    T=cKDTree(P);dead=np.zeros(len(P),bool);out=[]
    for i in R.permutation(len(P)):
        if dead[i]:continue
        out.append(i);dead[T.query_ball_point(P[i],r)]=True
        if len(out)>=n:break
    return np.array(out,int)
def grow(M,a,d,b):
    R=np.random.default_rng(sum(map(ord,a['id']))*7+3);J=joints(M,a);JN=M['joints'];hj,nj,sj=(JN.index('Bip01 '+n) for n in('Head','Neck','Spine2'))
    hc=J['Bip01 Head'];up=np.array([0,1.,0]);fwd=nz(np.array(a['fwd'],float));lat=np.cross(up,fwd)
    P=d[0][:,:3]/12000.;N=nz(d[1][:,:3]/127.);mt=d[0][:,3];U=d[2]/65535.;head=(mt==0)&(U[:,0]>.5)&(U[:,1]<.5);u=(U[:,0]-.5)*2;v=U[:,1]*2
    L3=lambda p:np.stack([(p-hc)@lat,p[...,1]-hc[1],(p-hc)@fwd],-1)
    T=d[5].reshape(-1,3);solid=T[(mt[T]!=1).all(1)&(mt[T]<7).all(1)];hT=T[head[T].all(1)]
    hz=L3(P[head&(P[:,1]>hc[1]+.03)])[:,2];cz=(hz.max()*.8+hz.min())/2
    # преграды: лицо, шея, грудь, одежда
    y=P[solid][:,:,1];z=((P[solid]-hc)@fwd);S=solid[(y.max(1)>hc[1]-.42)&(y.min(1)<hc[1]+.10)&(z.max(1)>-.06)]
    ar=np.linalg.norm(np.cross(P[S[:,1]]-P[S[:,0]],P[S[:,2]]-P[S[:,0]]),axis=1)/2;q=R.choice(len(S),90000,p=ar/ar.sum());w=R.dirichlet((1,1,1),len(q));Bp=(P[S[q]]*w[...,None]).sum(1);Bn=nz((N[S[q]]*w[...,None]).sum(1));BT=cKDTree(Bp)
    def push(p,e):
        D,i=BT.query(p,k=4);D=np.maximum(D,1e-5);w=1/D**2;w/=w.sum(-1,keepdims=True);h=(((p[...,None,:]-Bp[i])*Bn[i]).sum(-1)*w).sum(-1);n=nz((Bn[i]*w[...,None]).sum(-2));k=np.where((D[...,0]<.05),np.clip(e-h,0,.03),0);return p+n*k[...,None]
    # корни
    ar=np.linalg.norm(np.cross(P[hT[:,1]]-P[hT[:,0]],P[hT[:,2]]-P[hT[:,0]]),axis=1)/2;q=R.choice(len(hT),160000,p=ar/ar.sum());w=R.dirichlet((1,1,1),len(q));f=lambda A:(A[hT[q]]*w.reshape(-1,3,*[1]*(A.ndim-1))).sum(1)
    ru,rv=f(u),f(v);m=mask(ru,rv,b);k=R.random(len(m))<m;q,w,ru,rv,m=q[k],w[k],ru[k],rv[k],m[k];rp,rn=f(P),nz(f(N));W=np.zeros((len(P),len(JN)),np.float32);np.add.at(W,(np.arange(len(P))[:,None],d[3]),d[4]/255.);rw=f(W)
    mu=isM(ru,rv);Lr=length(ru,rv,b);zc=L3(rp[np.abs(ru-.5)<.02])[:,2].max()
    chin=b['chin'];wav=b.get('wave',1.);puff=b.get('puff',0);NS=15
    def paths(I,Lk,lift,kind,clump=.5,gn=9):
        """Оси прядей: I корни, Lk длина."""
        n=len(I);p=rp[I].copy();nn=rn[I];l=L3(p);x0=l[:,0];sg=np.sign(x0);X=np.abs(ru[I]-.5);t=np.linspace(0,1,NS);out=[p-nn*.0012];ds=(Lk/(NS-1))[:,None];big=ss(.03,.07,Lk)[:,None]
        for k in range(1,NS):
            s=(t[k]*Lk)[:,None];lp=L3(p)
            if kind=='m':
                side=np.minimum(1,X*24+.12)[:,None];D=lat*sg[:,None]*(.30+.95*side)*(1-.55*t[k])-up*(.42+7*X[:,None]+1.0*t[k])+nn*(.34*(1-t[k])**2)
            else:
                li=lift*np.exp(-s/(.012+.022*big+.03*puff));zt=(zc-.004-lp[:,2:])*9*big*ss(.0,.06,s);ct=-lp[:,:1]*(3.0+7*t[k])*big*ss(.015,.07,s)*b.get('taper',1.)
                D=-up+nn*li+fwd*(zt+.16*(1-big)+.10)+lat*(ct-.10*sg[:,None]*(1-big))
            p=push(p+nz(D)*ds,.0016+.0055*big[:,0]*t[k]);out.append(p)
        Q=np.stack(out,1)
        for _ in range(3):Q[:,1:-1]=Q[:,1:-1]*.5+(Q[:,:-2]+Q[:,2:])*.25 # складки одежды не должны ломать прядь
        # пряди собираются в локоны, у локона своя волна
        G=thin(rp[I],.0001,max(3,n//gn),R);g=cKDTree(rp[I][G]).query(rp[I])[1];gi=G[g]
        if kind!='m':
            c=(clump*ss(.25,1,t)[None,:]*big)[...,None];e=(Q[gi]-Q[gi][:,:1])*(Lk/Lk[gi])[:,None,None]+Q[gi][:,:1];of=(Q[:,:1]-Q[gi][:,:1])*.30;Q=Q*(1-c)+(e+of)*c
            lam=.085*(.8+.5*R.random(len(G)))[g];ph=(2.2*np.sin(x0[G]*70+1)+R.normal(0,.9,len(G)))[g]+l[:,1]*30+R.normal(0,.35,n);sx=(t[None]*Lk[:,None])/lam[:,None]*6.283;am=(.0040*wav*ss(.02,.09,Lk)*(.6+.8*R.random(n)))[:,None]*ss(0,.5,t)[None]
            ns=nz(np.where(big>0,rn[I]*np.array([1,.3,1]),rn[I]));Q=Q+(lat*(am*np.sin(sx+ph[:,None]))[...,None])+ns[:,None]*(am*.8*np.cos(sx*.9+ph[:,None]*1.7))[...,None]
        s=Q.shape;Q[:,1:]=push(Q[:,1:].reshape(-1,3),.0012).reshape(s[0],-1,3)
        for _ in range(2):Q[:,1:-1]=Q[:,1:-1]*.5+(Q[:,:-2]+Q[:,2:])*.25
        return Q
    sets=[[],[],[]] # по дальности: (оси, корни, ширина, столбец, строка, сколько строк, отрезков, поворот, затенение, номер слоя)
    def pick(ok,n,r):
        i=np.flatnonzero(ok);return i[thin(rp[i],r,n,R)]
    def area(ok):return ok.sum()/160000*ar.sum()
    def lay(lod,ok,n,kind,Lf,lift,wd,cols,seg,sh=1.,roll=.5,clump=.5,gn=9,short=False):
        if n<1 or ok.sum()<3:return
        r=np.sqrt(area(ok)/n)*.72;I=pick(ok,n,r);Lk=Lf(I)*(R.uniform(.80,1.15,len(I)));Q=paths(I,Lk,lift,kind,clump,gn);wd=wd*R.uniform(.8,1.25,len(I));c=R.choice(cols,len(I));sets[lod].append((Q,I,wd,c,R.integers(0,4,len(I)) if short else None,seg,R.normal(0,roll,len(I)),np.full(len(I),sh)*R.uniform(.88,1.10,len(I)),kind,Lk))
    q=b.get('q',1.);bd=~mu;ml=b.get('mus',.017)
    LL=lambda I:Lr[I];ms=lambda k:(lambda I:ml*k*(.75+10*np.minimum(.07,np.abs(ru[I]-.5))))
    if not b.get('must'):
        lg=Lr>.026
        for z,den in((bd&~lg,3.4 if chin>.03 else 4.6),(bd&lg,1.9)):lay(0,z,int(area(z)/1e-4*den*q),'b',lambda I:np.minimum(Lr[I],.022)*1.05+.003,.42,.0115,[6,7],2,1.,.45,short=True)
        if lg.sum()>200:
            LB=ss(.04,.12,np.array(chin))
            lay(0,lg&bd,int((70+70*LB)*q),'b',lambda I:Lr[I]*.86,.75,.021,[5],4+int(LB*2),.66,.30,.25)
            lay(0,lg&bd,int((150+150*LB)*q),'b',LL,.95+puff*2,.0140,[0,1,2],4+int(LB*3),1.,.30,.55)
            lay(0,(Lr>.022)&bd,int((60+50*LB)*q),'b',lambda I:Lr[I]*1.06,1.15+puff*3,.0135,[3,4],3+int(LB*3),1.04,.9,.25)
        # издали: те же пряди шире и реже
        n2=int(120+110*ss(.03,.13,np.array(chin)));lay(1,bd&~lg,int(110 if lg.any() else 190),'b',lambda I:np.minimum(Lr[I],.022)*1.25+.004,.40,.020,[5],1,.95,.3)
        lay(1,lg&bd,n2,'b',LL,.90+puff*2,.026,[5,0,1,2],2,.95,.4,.4)
        lay(2,bd&~lg,34 if lg.any() else 60,'b',lambda I:np.minimum(Lr[I],.022)*1.3+.006,.40,.036,[5],1,.92,.2)
        lay(2,lg&bd,int(36+40*ss(.03,.13,np.array(chin))),'b',LL,.85+puff*2,.048,[5],1 if chin<.06 else 2,.92,.25,.3)
    k=1.5 if b.get('must') else 1.
    lay(0,mu,int(150*k*q),'m',ms(1.),1,.0085,[6,7],3,.98,.35,short=True);lay(0,mu,int(70*k*q),'m',ms(1.12),1,.0075,[0,2],3,.94,.4)
    lay(1,mu,int(40*k),'m',ms(1.15),1,.013,[5,0],2,.95,.3);lay(2,mu,int(13*k),'m',ms(1.2),1,.026,[5],1,.95,.2)
    # сетка из лент
    cen=hc+up*.03+fwd*(cz-.01);oP,oN,oU,oW,oS,oI=[],[],[],[],[],[[],[],[]];base=0
    for lod in range(3):
        if not sets[lod]:continue
        AL=np.concatenate([s[0][:,::2].reshape(-1,3) for s in sets[lod]]);AT=cKDTree(AL)
        for Q,I,wd,c,row,seg,roll,sh,kind,Lk in sets[lod]:
            n=len(I);ti=np.linspace(0,NS-1,seg+1);i0=np.minimum(ti.astype(int),NS-2);fr=(ti-i0)[None,:,None];C=Q[:,i0]*(1-fr)+Q[:,i0+1]*fr;t=np.linspace(0,1,seg+1)
            D=nz(np.gradient(C,axis=1));ns=nz(nz((C-cen)*np.array([1,.45,1]))*.7+rn[I][:,None]*.3);sd=nz(np.cross(D,ns));bi=np.cross(sd,D);ca,sa=np.cos(roll)[:,None,None],np.sin(roll)[:,None,None];sd=sd*ca+bi*sa
            pr=(.72+.42*np.sin(np.minimum(1,t*1.5)*1.57)-.30*ss(.6,1,t)) if row is None else np.ones(seg+1);hw=(wd[:,None]*pr[None])[...,None]*.5
            E=np.stack([C-sd*hw,C+sd*hw],2);nn=nz(ns[:,:,None]+np.stack([-sd,sd],2)*.55+D[:,:,None]*0) # локон круглый
            s=E.shape;E=E.reshape(-1,3)
            fr_=np.repeat(np.repeat(t[None],n,0)[...,None],2,-1).ravel();E=push(E,.0004+.0012*fr_)-np.repeat(rn[I],2*(seg+1),0)*(.0010*(fr_==0))[:,None]
            # затенение: сколько прядей лежит снаружи от этой точки
            cn=ns.reshape(-1,3);cp=C.reshape(-1,3);nb=AT.query_ball_point(cp+cn*.009,.011);cnt=np.array([len(x) for x in nb]).reshape(n,seg+1);ref=np.percentile(cnt,85)+3
            ao=1-.74*np.clip(cnt/ref,0,1)**.9;ao=np.where(Lk[:,None]<.026,.72+.28*ao,ao);y=L3(C)[...,1];und=ss(0,.35,-ns[...,1]);ao=ao*(1-.18*und)*(.80+.20*ss(0,.35,t))[None]*sh[:,None]*(1.10 if lod==0 else [0,1.04,1.02][lod])
            # развёртка
            m0=c/8+.03/8;m1=c/8+.97/8;flip=R.random(n)<.5;m0,m1=np.where(flip,m1,m0),np.where(flip,m0,m1)
            if row is None:v0=np.clip(1-Lk/.10,0,.55);vv=v0[:,None]+(.995-v0)[:,None]*t[None]
            else:vv=(row[:,None]+.01+.98*t[None])/4
            uv=np.stack([np.stack([np.repeat(m0[:,None],seg+1,1),vv],-1),np.stack([np.repeat(m1[:,None],seg+1,1),vv],-1)],2)
            # веса: у корня как у кожи, ниже борода частью держится за грудь
            k=ss(0,1,(hc[1]-.03-E[:,1])/.13)*.62;far=np.zeros((len(E),len(JN)),np.float32);far[:,hj]=1-k;far[:,sj]+=k*.7;far[:,nj]+=k*.3;rt=np.repeat(rw[I],2*(seg+1),0);tt=np.repeat(ss(0,.03,(np.repeat(t[None],n,0)*Lk[:,None])),2,1).ravel()[:,None]
            oP.append(E);oN.append(nn.reshape(-1,3));oU.append(uv.reshape(-1,2));oW.append(rt*(1-tt)+far*tt);oS.append(np.repeat(ao.ravel(),2))
            o=np.arange(n)[:,None]*2*(seg+1)+np.arange(seg)[None]*2;o=(o.ravel()+base)[:,None];tri=np.concatenate([o+[0,1,2],o+[1,3,2]],1).reshape(-1,3);oI[lod].append(tri);base+=len(E)
    P_,N_,U_,W_,S_=(np.concatenate(x) for x in(oP,oN,oU,oW,oS))
    top=np.argsort(-W_,1)[:,:4];w=np.take_along_axis(W_,top,1);w/=w.sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1)
    pos=np.concatenate([np.round(P_*12000),np.full((len(P_),1),12)],1);nor=np.concatenate([np.round(N_*127),np.round(np.clip(S_,.12,1)*127)[:,None]],1)
    return [pos.astype('<i2'),nor.astype('i1'),np.round(U_*65535).astype('<u2'),top.astype('u1'),w.astype('u1')],[np.concatenate(x) if x else np.zeros((0,3),int) for x in oI]
def strip(d):
    """Вырезает старую бороду (полоса прядей A.bs из groom.mjs) и прежнюю новую (материал 12). Пейсы остаются: их 10 прядей идут сразу за завитком."""
    m=d[0][:,3];uv=d[2]/65535*2048-1024;bs=(m==1)&(uv[:,0]>0)&(uv[:,0]<384)&(uv[:,1]>128)&(uv[:,1]<640);bt=(m==1)&(uv[:,0]>768)&(uv[:,0]<864)&(uv[:,1]>128)&(uv[:,1]<384)
    i=0;n=len(m)
    while i<n:
        if bt[i]:
            while i<n and bt[i]:i+=1
            bs[i:i+60]=False;i+=60
        else:i+=1
    kill=bs|(m==12);new=np.cumsum(~kill)-1;out=[x[~kill] for x in d[:5]]
    for k in(5,6,7):t=d[k].reshape(-1,3);out.append(new[t[~kill[t].any(1)]].ravel())
    return out,int(kill.sum())
lin=lambda c:[round(((x/255+.055)/1.055)**2.4 if x>10 else x/255/12.92,4) for x in(int(c[i:i+2],16) for i in(1,3,5))]
if __name__=='__main__':
    G=sys.argv[1];only=sys.argv[2].split(',') if len(sys.argv)>2 else None;f=G+'/people/people.json';M=json.load(open(f));tot=0
    for a in M['avatars']:
        b=STYLE.get(a['id'])
        if not b or only and a['id'] not in only:continue
        d=load(a,G);n0=(a['nv'],a['i1']//3,a['i2']//3,a['i3']//3);d,k=strip(d);V,T=grow(M,a,d,b);o=len(d[0]);d=[np.concatenate([x,y]) for x,y in zip(d[:5],V)]+[np.concatenate([x,(t+o).ravel()]) for x,t in zip(d[5:],T)]
        save(a,d,G);a['bd']=lin(b['c'])+[b.get('grey',0)];print(a['id'],'было',n0,'стало',(a['nv'],a['i1']//3,a['i2']//3,a['i3']//3),'борода',[len(t) for t in T],os.path.getsize(G+'/people/%s.z.json'%a['id'])>>10,'КБ')
    json.dump(M,open(f,'w'),separators=(',',':'),ensure_ascii=False)
