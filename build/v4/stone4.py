# Камень с настоящим рельефом: раскладка блоков -> высоты в метрах -> нормали, цвет с затенением швов, шероховатость.
import numpy as np,sys
from PIL import Image
from scipy import ndimage as N
from scipy.spatial import cKDTree
import stone2 as S2
O='/root/work/game/tex/';S=1024;g=lambda a,s:N.gaussian_filter(a,s,mode='wrap')
FX=np.hypot(*np.meshgrid(np.fft.fftfreq(S)*S,np.fft.fftfreq(S)*S));FX[0,0]=1
def fbm(seed,p=1.6,lo=2,hi=512):
    r=np.random.default_rng(seed).standard_normal((S,S));F=np.fft.fft2(r)*FX**-p*(FX>=lo)*(FX<=hi);h=np.real(np.fft.ifft2(F));return ((h-h.mean())/h.std()).astype('f4')
yy,xx=np.mgrid[0:S,0:S].astype('f4')
def cells(n,seed,warp=0,aspect=1):
    r=np.random.default_rng(seed);p=r.random((n,2))*S;x=xx+(fbm(seed+1,1.8,3)*warp if warp else 0);y=yy+(fbm(seed+2,1.8,3)*warp if warp else 0)
    q=np.concatenate([p+[a*S,b*S] for a in(-1,0,1) for b in(-1,0,1)]);d,i=cKDTree(q*[1,aspect]).query(np.dstack([x,y*aspect]).reshape(-1,2),k=2)
    return d.astype('f4').reshape(S,S,2),(i%n).reshape(S,S,2),q[i[:,0]].reshape(S,S,2).astype('f4'),x,y
def facets(n,seed,tilt=.5,warp=5): # колотый камень: наклонные грани
    d,i,q,x,y=cells(n,seed,warp,1.5);r=np.random.default_rng(seed+9);t=r.normal(0,tilt,(n,2));o=r.normal(0,.35,n);L=S/np.sqrt(n);k=i[...,0]
    return ((x-q[...,0])*t[k,0]+(y-q[...,1])*t[k,1])/L+o[k]
def layout(rows,wr,seed,jit=.12): # ряды блоков; -> id, расстояние до края (px), локальные u,v, размеры
    r=np.random.default_rng(seed);rows=np.round(np.cumsum([0]+list(np.array(rows)/sum(rows)*S))).astype(int);ID=np.zeros((S,S),int);E=np.zeros((S,S),'f4');U=np.zeros((S,S),'f4');V=np.zeros((S,S),'f4');n=0
    ex=fbm(seed+20,1.5,4,200)*.75;ey=fbm(seed+21,1.5,4,200)*.75
    for a,b in zip(rows,rows[1:]):
        h=b-a;w=[]
        while sum(w)<S*.94: w.append(r.uniform(*wr)*h)
        xs=np.round(np.cumsum([0]+[q*S/sum(w) for q in w])).astype(int);sh=int(r.integers(S))
        for c,d in zip(xs,xs[1:]):
            ix=(np.arange(d-c)+c+sh)%S;Y=np.arange(h);G=np.ix_(a+Y,ix);W=d-c
            tl=r.normal(0,jit*4,4);x=np.arange(W)[None]+ex[G];y=Y[:,None]+ey[G]
            e=np.minimum(np.minimum(x+tl[0],W-1-x+tl[1]),np.minimum(y+tl[2],h-1-y+tl[3]))
            ID[G]=n;E[G]=e;U[G]=(np.arange(W)[None]-W/2);V[G]=(Y[:,None]-h/2);n+=1
    return ID,np.maximum(E,0),U,V,n
def arris(E,j,r): return np.sqrt(np.clip(1-np.clip(1-(E-j)/r,0,1)**2,0,1)) # скруглённая кромка
def save(l,col,h,m,dep,rough,ex=1.0,cav=.42,ao_r=(3,12)):
    px=S/m;H=h*px*ex;gx=(np.roll(H,-1,1)-np.roll(H,1,1))/2;gy=(np.roll(H,-1,0)-np.roll(H,1,0))/2;q=np.sqrt(gx*gx+gy*gy+1)
    lo,hi=np.percentile(h,[.7,99.6]);hn=np.clip((h-max(lo,hi-dep*1.05))/(hi-max(lo,hi-dep*1.05)),0,1)
    ao=1.;
    for s in ao_r: ao=ao*np.clip(1-np.clip((g(h,s)-h)*px/s*1.5*cav,-.10,.75),.3,1.12)
    c=np.clip(col*ao[...,None],0,255);Image.fromarray(c.astype('u1')).save(O+f'c{l}.jpg',quality=87)
    Image.fromarray(np.clip(np.dstack([-gx/q*127.5+127.5,gy/q*127.5+127.5,np.clip(rough,0.05,1)*255]),0,255).astype('u1')).save(O+f'n{l}.jpg',quality=87,subsampling=0)
    Image.fromarray((hn*255).astype('u1')).save(O+f'h{l}.jpg',quality=88);print(l,'range cm',round((hi-lo)*100,1),'mean h',hn.mean().round(2),'mean col',c.reshape(-1,3).mean(0).round(),flush=True)
PAL=np.array([[222,205,170],[232,220,194],[208,184,146],[214,196,172],[198,186,166],[226,206,160],[205,178,150]],'f4')
GRY=np.array([[190,182,168],[176,170,160],[206,198,182],[196,180,156],[168,164,158],[214,206,192],[186,170,148]],'f4')
def tone(ID,n,pal,seed,var): r=np.random.default_rng(seed);t=pal[r.integers(0,len(pal),n)];t=t.mean(0)+(t-t.mean(0))*.52;t=t*(1+r.normal(0,var,n))[:,None];return t[ID],r
def pits(seed,thr,s=1.): f=fbm(seed,.55,40,420);return np.clip((f-thr)*1.2,0,1)
def mott(seed): return fbm(seed,1.3,3,60)*.5+fbm(seed+1,.7,30,500)*.5
# ---- стены по настоящим фотографиям кладки: рельеф от блока, цвет от фото
def wall(l,src,rowh,seed,target,var,m,dep,boss,fac,mort,mj,con,shp,ins,flat=.6,margin=0):
    store={};of=S2.Image.fromarray
    r=np.random.default_rng(seed);out=np.zeros((S,S,3),'f4');E=np.zeros((S,S),'f4');ID=np.zeros((S,S),int);cx=np.zeros((S,S),'f4');cy=cx.copy();nb=0;y=0
    IM={i:S2.load(i) for i,_ in src};A=[(IM[i],S2.inset(q,ins)) for i,qs in src for q in qs];rowh=(np.array(rowh)/sum(rowh)*S).round().astype(int);rowh[-1]+=S-rowh.sum();bag=[]
    ex=fbm(seed+20,1.4,4,160)*1.0
    for rh in rowh:
        W=[];T=0
        while T<S*.93:
            if not bag: bag=list(r.permutation(len(A)))
            j=bag.pop();w,h=S2.dims(A[j][1]);w=np.clip(w*rh/h,rh*.55,rh*2.6);W.append((j,w));T+=w
        xs=np.round(np.cumsum([0]+[w*S/T for j,w in W])).astype(int);sh=int(r.integers(S))
        for k,(j,_) in enumerate(W):
            ww=xs[k+1]-xs[k];b=S2.warp(A[j][0],A[j][1],ww,rh);b=b[:,::-1] if r.random()<.5 else b
            mn=b.reshape(-1,3).mean(0);low=np.dstack([N.gaussian_filter(b[...,c],max(ww,rh)*.22,mode='nearest') for c in range(3)]);b=b*(mn/low)**flat
            t=np.array(target)*(1+r.standard_normal()*var)*(1+np.array([.5,0,-1])*r.standard_normal()*var*.45);b=b*(t/mn)**.97;mm=b.reshape(-1,3).mean(0);b=mm+(b-mm)*con
            G=np.ix_(y+np.arange(rh),(np.arange(ww)+xs[k]+sh)%S);out[G]=b;q=ex[G];e=np.minimum(np.minimum(np.arange(ww),ww-1-np.arange(ww))[None]+q,np.minimum(np.arange(rh),rh-1-np.arange(rh))[:,None]+q);E[G]=e;ID[G]=nb;nb+=1
        y+=rh
    px=S/m;E=np.maximum(E,0);lum=out.mean(2);R=np.random.default_rng(seed+5);rgh=R.uniform(.45,1.25,nb)[ID];off=R.normal(0,.004,nb)[ID]
    a=arris(E,mj,.018*px);dome=np.clip((E-mj)/(.07*px),0,1);dome=dome*(2-dome)
    ph=(g(lum,1.2)-g(lum,16));ph=np.clip(ph/28,-1.3,1.3) # рельеф из светотени фото
    f=g(facets(420,seed+30,.75),1.1)*.7+g(facets(2600,seed+40,.7),.8)*.3
    k=dome if not margin else np.clip((E-mj-margin*px)/(.012*px),0,1)
    h=a*(.55*dep)+off*a+boss*dome*rgh*a+k*fac*rgh*f*.55+a*fac*.38*g(ph,.8)+a*.0006*fbm(seed+3,.6,50,512)
    mo=1/(1+np.exp((E-mj)/1.1));mt=fbm(seed+6,1.,10,400);h=h*(1-mo)+mo*(.0022*mt)
    rn=fbm(seed+8,.3,100,512);c=out+(out-np.dstack([g(out[...,q],1.3) for q in range(3)]))*shp+rn[...,None]*2
    lit=np.clip(f*.5,-1,1)*k*rgh;c=c*(1+.07*lit)[...,None];c=c*(1-mo[...,None])+np.array(mort,'f4')*(1+.05*mt[...,None])*mo[...,None]
    save(l,c,h,m,dep,np.clip(.80-.16*np.clip(h/dep,0,1)+.05*rn*.3+mo*.15,0,1))
def pave(l,rows,wr,seed,m,dep,joint,rad,pil,pal,var,grit,wear,groove,jc,steps):
    px=S/m;ID,E,U,V,n=layout(rows,wr,seed);T,r=tone(ID,n,pal,seed,var);j=joint*px/2
    a=arris(E,j,rad*px);d=np.clip((E-j)/(.11*px),0,1);d=d*(2-d);tx=r.normal(0,.011,n)[ID];ty=r.normal(0,.011,n)[ID];of=r.normal(0,steps,n)[ID]
    h=a*dep*.72+(pil*d+of+(tx*U+ty*V)/px)*a;und=fbm(seed+50,1.9,5,60);h+=a*und*.0011
    gr=(r.random(n)<groove)[ID];ang=r.integers(0,2,n)[ID];w=np.where(ang,U,V)+fbm(seed+51,1.8,3,30)*.7;gv=np.clip(np.cos(w/px*2*np.pi/.045)-.55,0,1)/.45;kk=gr*np.clip((E-j-.02*px)/(.01*px),0,1);h-=kk*gv*.0032
    p=pits(seed+52,2.05)*np.clip(E/8,0,1);p2=np.clip(fbm(seed+53,1.,18,140)-2.35,0,1);h-=(p*.0028+p2*.006)*a;fine=fbm(seed+54,.45,90,512);h+=a*grit*fine
    chip=np.clip(fbm(seed+55,1.3,10,160)-1.1,0,1)*np.clip(1-(E-j)/(.05*px),0,1);h-=chip*dep*.35*a
    mo=1/(1+np.exp((E-j)/.8));sand=fbm(seed+56,.8,20,500);h=h*(1-mo)+mo*(.0018*sand)
    mm=mott(seed+57);vein=np.exp(-np.abs(fbm(seed+58,1.7,3,120))*26)*(r.random(n)<.35)[ID]
    c=T*(1+.050*mm+.018*fine)[...,None];c=c*(1-.10*vein)[...,None];c+=np.clip(fbm(seed+59,1.8,3,40),-1,2)[...,None]*np.array([5,2,-5],'f4');c=c*(1-.16*p-.18*p2-.08*chip-.10*kk*gv)[...,None]
    edge=np.clip(1-(E-j)/(.035*px),0,1);c=c*(1+.05*(edge*(1-edge)*4)*a)[...,None];c=c*(1-mo[...,None])+np.array(jc,'f4')*(1+.09*sand[...,None])*mo[...,None]
    top=np.clip(h/(dep*.9),0,1);R=.82-wear*top**3*(.75+.25*np.clip(mm,-1,1))+p*.3+mo*.12+kk*gv*.2
    save(l,c,h,m,dep,R)
def asphalt():
    m=4;px=S/m;r=np.random.default_rng(4);h=np.full((S,S),-9.,'f4');d,i,q,x,y=cells(52000,60,.6);k=i[...,0];L=S/np.sqrt(52000);sz=r.uniform(.55,1.05,52000)[k];hg=r.random(52000)[k];b=np.clip(1-(d[...,0]/(L*.62*sz))**2,0,1);st=b>0
    h=np.sqrt(b)*.0032*(.4+.6*hg)+.0010*fbm(61,1.4,4,60);old=Image.open('/root/work/tex_v3/c6.jpg').convert('RGB');o=np.asarray(old,'f4');lum=o.mean(2);crack=np.clip((40-g(lum,.8))/24,0,1);cr2=np.exp(-np.abs(fbm(62,1.75,3,200))*60)*np.clip(fbm(63,1.8,2,12)-.5,0,1)
    cr=np.clip(crack+cr2,0,1);h-=cr*.007;tn=np.array([[96,95,96],[124,120,114],[74,75,79],[150,143,132],[104,92,84],[88,92,98]],'f4')[r.integers(0,6,52000)][k]*(.8+.4*hg)[...,None];tar=np.array([50,49,50],'f4');w=np.clip(b*2.2,0,1)*(.45+.55*(hg>.35));lw=fbm(64,1.8,3,30)
    c=tar*(1-w[...,None])+tn*w[...,None];c=c*(1+.09*lw)[...,None]*(1-.75*cr)[...,None];save(6,c,h,m,.009,.86-.34*w*hg+cr*.1,ex=.9,cav=.6,ao_r=(2,))
def macro():
    # 17: поверхность известняка вблизи (плитка 0,6 м), 18: зёрна асфальта (0,5 м)
    m=.6;px=S/m;gr=fbm(70,.55,60,512);me=fbm(71,1.2,8,200);d,i,q,x,y=cells(5200,72,3);r=np.random.default_rng(1);cr=r.random(5200)[i[...,0]];gb=np.clip((d[...,1]-d[...,0])/3,0,1);po=np.clip(fbm(73,.9,20,220)-1.55,0,1);po2=np.clip(fbm(74,.8,60,400)-1.9,0,1)
    h=.0016+.00030*me+.00010*gr+.00035*(cr-.5)*gb-.0016*np.clip(po*1.6,0,1)-.0008*np.clip(po2*2,0,1);sh=np.exp(-((np.abs(fbm(75,1.6,6,60))-.0)*22)**2);h-=sh*.0004
    c=np.full((S,S,3),150.,'f4')*(1+.055*me+.05*gr+.10*(cr-.5))[...,None]*(1-.35*np.clip(po*1.6,0,1)-.25*np.clip(po2*2,0,1)-.10*sh)[...,None];c*=1+np.array([.012,0,-.02])*np.clip(fbm(76,1.6,3,40),-2,2)[...,None]
    save(17,c,h,m,.0025,.78-.25*(cr>.8),ex=1.3,cav=.8)
    m=.5;px=S/m;n=2600;d,i,q,x,y=cells(n,80,5);r=np.random.default_rng(2);k=i[...,0];L=S/np.sqrt(n);e=(d[...,1]-d[...,0])/L;sz=r.uniform(.05,.35,n)[k];b=np.clip((e-sz)/.35,0,1);hg=r.random(n)[k];up=hg>.22;st=np.sqrt(np.clip(b*(2-b),0,1))*up;gr=fbm(81,.5,60,512);t=facets(9000,82,.4)
    h=st*.0026*(.45+.55*hg)+.00018*gr+.0002*t*st+.0004*fbm(83,1.3,8,90)*(1-st);tn=np.array([[150,147,146],[196,188,176],[112,114,120],[222,212,196],[160,140,126],[134,140,150]],'f4')[r.integers(0,6,n)][k]*(.8+.4*r.random(n)[k])[...,None]
    w=np.clip(st*1.7,0,1)*(.35+.65*(hg>.4));c=np.array([92,90,92],'f4')*(1+.12*gr)[...,None]*(1-w[...,None])+tn*(1+.06*gr+.08*t)[...,None]*w[...,None];save(18,c,h,m,.003,.88-.5*w*(hg>.5),ex=1.1,cav=.7)
def kotel():
    old=np.asarray(Image.open('/root/work/tex_v3/c3.jpg').convert('RGB'),'f4');m=8;px=S/m;l=old.mean(2);l0=g(l,26);j=np.clip((l0*.70-g(l,.9))/26,0,1);j=N.grey_closing(j,3,mode='wrap');dist=N.distance_transform_edt(np.tile(j<.5,(3,3)))[S:2*S,S:2*S].astype('f4');a=arris(dist,.5,.09*px)
    ph=np.clip((g(l,2.2)-g(l,14))/26,-1.3,1.3);f=g(facets(3000,90,.7),1);h=a*.055+np.clip(dist/(.45*px),0,1)*.02+a*(.014*ph+.006*f+.0008*fbm(91,.6,60,512));h=h*(1-j)+j*.002*fbm(92,1,20,300)
    c=old+(old-np.dstack([g(old[...,q],1.2) for q in range(3)]))*.1;c=c*(1+.03*fbm(93,.4,90,512))[...,None];save(3,c,h,m,.10,.80-.18*np.clip(h/.08,0,1),ex=.85,cav=.35)
if __name__=='__main__':
    D=S2.blocks739();T=S2.blocks762();J={
    '0':lambda:wall(0,[(739,D)],[1]*10,3,(216,199,166),.06,3,.045,.007,.006,(196,180,152),2.2,.6,.2,9,margin=.022),
    '16':lambda:wall(16,[(762,T)],[1]*10,5,(218,197,158),.055,3,.06,.016,.012,(188,170,138),2.,.85,.45,2),
    '1':lambda:wall(1,[(791,S2.B791)],[1.1,.8,1.15,.95,1.2,.75,1.05,1.1,.85],7,(212,187,146),.08,3,.06,.015,.011,(190,170,136),2.6,.85,.4,3),
    '15':lambda:wall(15,[(786,S2.B786)],[.9,1.1,.8,1.2,1,.75,1.1,.95,1.15,.85,1.2],9,(202,186,158),.085,3,.06,.015,.011,(182,166,138),2.6,.88,.4,2),
    '2':lambda:pave(2,[1]*10,(1.7,2.3),12,3,.012,.006,.006,.0006,PAL,.05,.00022,.30,0,(170,157,132),.0008),
    '4':lambda:pave(4,[1.1,.95,1.15,1.05,1,1.1,.9,1.05],(1.15,2.0),21,3.2,.020,.016,.020,.0035,np.vstack([GRY,GRY,PAL[:3]*.93]),.06,.00030,.52,.15,(112,99,80),.0022),
    '5':lambda:pave(5,[1]*9+[1.2,.9,.9],(1.25,2.1),33,2.4,.011,.008,.008,.0010,GRY,.065,.00026,.40,0,(128,119,103),.0011),
    '6':asphalt,'m':macro,'3':kotel}
    for k in sys.argv[1:]: J[k]()
