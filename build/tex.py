import numpy as np,os,sys
from PIL import Image
from scipy import ndimage as N
P='/root/work/tex/ph/';O='/root/work/game/tex/';os.makedirs(O,exist_ok=True)
S=1024;rg=np.random.default_rng(5)
def fbm(oct0=4,octs=6,seed=0,pers=.55,ax=1,ay=1):
    r=np.random.default_rng(seed);out=np.zeros((S,S),'f4');a=1;t=0
    for o in range(octs):
        n=oct0*2**o
        if n*max(ax,ay)>S: break
        g=r.standard_normal((int(n*ay),int(n*ax))).astype('f4')
        g=np.pad(g,2,mode='wrap');z=N.zoom(g,(S/int(n*ay),S/int(n*ax)),order=3,mode='grid-wrap',grid_mode=True)
        py,px=int(2*S/int(n*ay)),int(2*S/int(n*ax));z=z[py:py+S,px:px+S]
        if z.shape!=(S,S): z=np.pad(z,((0,S-z.shape[0]),(0,S-z.shape[1])),mode='wrap')
        out+=a*z;t+=a*a;a*=pers
    return out/np.sqrt(t)
def nrm(h,m): # h in metres, m tile metres -> gl normal
    px=m/S;gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px);gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px)
    n=np.dstack([-gx,gy,np.ones_like(h)]);return n/np.linalg.norm(n,axis=2,keepdims=True)
def save(i,a,n,r,name):
    Image.fromarray(np.clip(a,0,255).astype('u1')).save(O+f'c{i}.jpg',quality=84)
    q=np.dstack([n[...,0]*127.5+127.5,n[...,1]*127.5+127.5,np.clip(r,0,1)*255]);Image.fromarray(np.clip(q,0,255).astype('u1')).save(O+f'n{i}.jpg',quality=84,subsampling=0)
    print(i,name,a.reshape(-1,3).mean(0).round())
def load(f): 
    im=Image.open(P+f).convert('RGB').resize((S,S));return np.asarray(im).astype('f4')
def photo(i,n,name,mean=None,k=1,con=1):
    try:a=load(n+'_diff.jpg')
    except Exception:a=load(n+'.jpg')
    if mean is not None:
        m=a.reshape(-1,3).mean(0);a=(a-m)*con+m;a=a*(np.array(mean)/m)
    l=a.mean(2)
    try:nn=load(n+'_nor_gl.jpg')/127.5-1
    except Exception:
        h=(l-N.gaussian_filter(l,20,mode='wrap'))/255*.02;nn=nrm(N.gaussian_filter(h,1,mode='wrap'),2)
    nn[...,:2]*=k
    try:r=load(n+'_rough.jpg')[...,0]/255
    except Exception:r=np.full((S,S),.85)
    save(i,a,nn,r,name)
def ashlar(tw,courses,wr,joint,bev,relief,seed,margin=0,round_=0):
    """returns height(m), block id map, edge distance(m)"""
    th=sum(courses);r=np.random.default_rng(seed);px=tw/S;py=th/S
    ID=np.zeros((S,S),int);ED=np.zeros((S,S),'f4');y=0;bid=0
    X=(np.arange(S)+.5)*px;Y=(np.arange(S)+.5)*py
    for c in courses:
        rows=(Y>=y)&(Y<y+c);ws=[];t=0
        while t<tw: w=r.uniform(*wr);ws.append(w);t+=w
        ws=np.array(ws)*tw/t;x=r.uniform(0,tw)
        for w in ws:
            d=(X-x)%tw;cols=d<w;dx=np.minimum(d[cols],w-d[cols]);yy=Y[rows]-y;dy=np.minimum(yy,c-yy)
            e=np.minimum(dx[None,:],dy[:,None])
            if round_: 
                k=round_;e=np.where((dx[None,:]<k)&(dy[:,None]<k),k-np.hypot(k-dx[None,:],k-dy[:,None]),e)
            ix=np.ix_(rows,cols);ID[ix]=bid;ED[ix]=e;bid+=1;x+=w
        y+=c
    return ID,ED,bid,th
def lerp(a,b,k): return a+(b-a)*k
f1=fbm(4,7,1);f2=fbm(16,6,2,.7);f3=fbm(3,4,3);f4=fbm(64,4,4,.8);chis=fbm(24,5,9,.75,1,2.2)
which=set(sys.argv[1:]) 
W=lambda i:not which or str(i) in which
def stone(i,name,tw,courses,wr,joint,bev,relief,seed,base,var,mort,margin=0,rnd=0,rough=.86,stain=1.,boss=0,wob=.004):
    ID,ED,n,th=ashlar(tw,courses,wr,joint,bev,relief,seed,margin,rnd)
    ED=ED+wob*f2+wob*.6*f4
    r=np.random.default_rng(seed+1);bt=r.standard_normal((n,3))
    face=np.clip((ED-joint)/bev,0,1);face=face*face*(3-2*face)
    rel=(chis*.6+f4*.35)*relief
    offs=r.uniform(-1,1,n)*relief*.6
    h=face*bev*.7+rel*np.clip((ED-joint)/(bev*1.6),0,1)+offs[ID]*face
    if margin: 
        b=np.clip((ED-margin)/.02,0,1);b=b*b*(3-2*b);h+=b*boss*(1+.35*f1);h-=rel*(1-b)*.75
    tone=1+bt[ID][...,0]*var
    warm=bt[ID][...,1]
    a=np.array(base,'f4')[None,None]*tone[...,None]
    a=a*(1+warm[...,None]*np.array([.01,.0,-.022]))
    a*=(1+(f2*.035+f4*.045+f1*.03))[...,None]
    cav=np.clip((N.gaussian_filter(h,2,mode='wrap')-h)/ (relief+.001),-1,1);a*=(1-cav*.22)[...,None]
    pits=np.clip(f4-1.7,0,1);a*=(1-pits*.5)[...,None];h-=pits*.004
    st=np.clip(f3*.5+f1*.3,0,1)*stain;a=a*(1-st[...,None]*np.array([.15,.18,.22]))
    j=1-np.clip((ED-joint*.4)/(joint*.9),0,1);a=lerp(a,np.array(mort,'f4')*(1+f4[...,None]*.06),j[...,None])
    rn=np.clip(rough+f4*.04+j*.1,0,1)
    save(i,a,nrm(h,tw),rn,name)
    print('   tile',tw,th)
if W(0): stone(0,'dressed',3.0,[.27,.25,.28,.25,.27,.25,.28,.25,.27,.31,.32],(.32,.62),.006,.018,.012,11,(212,197,168),.055,(176,160,132),rnd=.01)
if W(1): photo(1,'white_sandstone_blocks_02','oldwall',(204,183,148),.9,1.0)
if W(2): stone(2,'sawn',3.0,[.3]*10,(.55,.75),.003,.004,.0016,21,(222,207,178),.035,(168,155,132),rough=.72,stain=.5,wob=.0004)
if W(3): stone(3,'kotel',8.0,[1.06,1.12,1.02,1.1,1.05,1.15,1.0,.5],(1.1,3.2),.02,.06,.016,31,(212,197,168),.075,(96,80,58),margin=.09,rnd=.07,boss=.022,stain=.55,wob=.014)
if W(4): stone(4,'flag',3.2,[.4,.36,.44,.4,.38,.42,.4,.4],(.38,.85),.008,.014,.0022,41,(198,184,160),.07,(112,100,82),rnd=.03,rough=.52,stain=1.1,wob=.003)
if W(5): stone(5,'pave',2.4,[.2]*12,(.3,.42),.003,.005,.0012,51,(180,172,158),.05,(118,110,98),rough=.7,stain=.7,wob=.0005)
if W(6): photo(6,'asphalt_02','asphalt',(92,90,88),.8,.8)
if W(7):
    h=(f2*.4+f4*.5)*.0012;a=np.array([206,196,178.])[None,None]*(1+f1*.035+f4*.02-np.clip(f3-.6,0,1)*.12)[...,None];save(7,a,nrm(h,2),np.full((S,S),.9),'plaster')
if W(8): photo(8,'withered_grass','grass',(136,124,82),1,1)
if W(9): photo(9,'weathered_planks','planks',(168,150,128),1,.9)
if W(10): photo(10,'painted_metal_shutter','shutter',(205,205,205),1,.9)
if W(11): photo(11,'concrete_floor_worn_001','roof',(188,180,164),1,1)
if W(12): photo(12,'roof_tiles_14','tiles',(172,92,62),1,.9)
if W(13):
    n=16;yy,xx=np.mgrid[0:S,0:S]/S*n;best=np.full((S,S),9.);idm=np.zeros((S,S),int);r=np.random.default_rng(3);k=0
    for gy in range(n):
        for gx in range(n):
            cx,cy=gx+(.5 if gy%2 else 0)+r.uniform(-.13,.13),gy+r.uniform(-.13,.13);rr=r.uniform(.56,.66)
            dx=(xx-cx+n/2)%n-n/2;dy=(yy-cy+n/2)%n-n/2;d=(dx*dx+dy*dy)/rr**2+r.uniform(0,.22);m=d<best;best[m]=d[m];idm[m]=k;k+=1
    h=np.sqrt(np.clip(1.2-best,0,1.2));tv=r.uniform(.82,1.12,k)[idm];a=(150+95*h/1.1)*tv;a=np.dstack([a,a*(.97+.03*tv),a*.95])*np.clip(h*1.6,.15,1)[...,None]
    save(13,a,nrm(h*.045,1.3),np.full((S,S),.42),'produce')
if W(14): photo(14,'dry_ground_01','earth',(176,156,122),1,1)
if W(15): photo(15,'white_sandstone_bricks_03','rubble',(208,190,156),1,1)
