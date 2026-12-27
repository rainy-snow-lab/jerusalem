import numpy as np,sys
from PIL import Image
from scipy import ndimage as N
B='/root/work/ph2/big/';O='/root/work/game/tex/';S=1024
def load(i): return np.asarray(Image.open(f'{B}{i}.jpg').convert('RGB')).astype('f4')
def warp(a,q,w,h):
    q=np.array(q,'f4');u,v=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
    p=q[0]*((1-u)*(1-v))[...,None]+q[1]*(u*(1-v))[...,None]+q[2]*(u*v)[...,None]+q[3]*((1-u)*v)[...,None]
    return np.dstack([N.map_coordinates(a[...,c],[p[...,1],p[...,0]],order=3,mode='nearest') for c in range(3)])
def blocks739():
    R=[];L=[(240,361,[0,130,290]),(361,490,[0,204,385]),(490,620,[23,255,385]),(620,748,[50,218,378]),(882,1020,[0,160]),(1020,1165,[14,250,368]),(1165,1311,[0,122,365]),(1311,1476,[0,232,362]),(1476,1636,[0,146,362])]
    for y0,y1,x in L:
        for a,b in zip(x,x[1:]): R.append([(a,y0),(b,y0-1),(b,y1-1),(a,y1)])
    L=[(366,494,[935,1018,1220]),(493,625,[940,1096,1279]),(626,756,[1070,1220]),(756,886,[1030,1279]),(886,1018,[950,1136,1279]),(1017,1161,[1070,1279]),(1161,1317,[967,1175]),(1315,1476,[1080,1279]),(1473,1634,[980,1155,1279])]
    for y0,y1,x in L:
        for a,b in zip(x,x[1:]): R.append([(a,y0),(b,y0),(b,y1),(a,y1)])
    return R
def blocks762():
    r=[(432,.212),(503,.196),(579,.188),(654,.173),(732,.157),(802,.141),(880,.133),(966,.118)]
    J=[[50,170,278,390],[20,100,238,335],[57,178,278,380],[20,97,247,392],[42,180,312,392],[20,104,223,392],[46,182,282,392]]
    R=[]
    for k,x in enumerate(J):
        f=lambda q,X:q[0]+q[1]*(X-100)
        for a,b in zip(x,x[1:]): a+=80;b+=80;R.append([(a,f(r[k],a)),(b,f(r[k],b)),(b,f(r[k+1],b)),(a,f(r[k+1],a))])
    return R
B791=[(50,12,247,35,240,152,52,122),(247,45,530,85,527,197,247,155),(130,145,342,185,342,318,135,298),(345,178,500,205,500,333,347,320),(500,205,645,228,640,345,500,333),(617,75,725,92,725,222,617,212),(655,222,759,238,759,362,650,352),(55,300,195,310,193,400,82,398),(270,320,410,330,405,405,270,403),(408,330,553,345,553,410,405,405),(85,398,330,410,328,500,103,490),(340,412,560,425,560,505,340,497),(230,500,392,505,385,640,230,636),(395,508,648,512,648,640,395,640),(313,642,553,645,553,722,313,728),(187,738,390,735,390,828,195,833),(392,732,557,728,557,800,392,815),(262,830,463,818,463,950,262,965),(470,815,630,808,630,920,470,935),(0,710,180,705,183,850,0,860),(0,868,140,862,140,1000,0,1000),(572,650,759,648,759,800,572,803),(573,360,759,370,759,500,570,503)]
B791=[[tuple(q[i:i+2]) for i in(0,2,4,6)] for q in B791]
P=[787,113,893,158,767,168,846,208,848,168,893,205,920,15,978,68,1000,105,1085,158,1020,55,1108,103,1112,50,1190,100,1196,55,1258,102,1262,55,1330,102,1335,55,1392,103,1398,52,1462,100,1332,168,1410,215,1412,170,1482,218,1048,220,1115,268,1118,218,1205,272,1208,222,1270,270,1274,218,1342,270,1076,276,1140,330,1142,274,1232,332,1236,275,1305,332,1308,275,1395,328,1065,335,1178,380,1182,335,1325,378,1330,330,1420,380,903,245,965,308,905,312,1028,380,900,475,1050,552,1055,540,1130,598,1145,590,1298,640,1012,645,1180,698,1230,635,1358,685,1200,695,1322,742,985,700,1108,750,1095,748,1250,793,1252,742,1362,788,978,755,1088,793,1290,535,1385,580,767,318,892,375,767,385,893,447,767,458,892,540]
B786=[]
for i in range(0,len(P),4): x0,y0,x1,y1=P[i:i+4];x0-=768;x1-=764;y0+=148;y1+=152;B786.append([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
def inset(q,m):
    q=np.array(q,'f4');c=q.mean(0);return q+np.sign(c-q)*np.array([m,m*.8])
def dims(q): q=np.array(q);return (np.hypot(*(q[1]-q[0]))+np.hypot(*(q[2]-q[3])))/2,(np.hypot(*(q[3]-q[0]))+np.hypot(*(q[2]-q[1])))/2
def nrm(h,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;n=np.dstack([-gx,gy,np.ones_like(h)]);return n/np.linalg.norm(n,axis=2,keepdims=True)
def compose(layer,src,rowh,seed,target,var,nk,flat=.75,mort=None,mj=5,rough=.88,ins=5,con=1.,shp=.7):
    r=np.random.default_rng(seed);out=np.zeros((S,S,3),'f4');E=np.full((S,S),99.,'f4');y=0;order=[];prev=None
    IM={i:load(i) for i,_ in src};A=[(IM[i],inset(q,ins)) for i,qs in src for q in qs];rowh=(np.array(rowh)/sum(rowh)*S).round().astype(int);rowh[-1]+=S-rowh.sum()
    bag=[]
    for rh in rowh:
        x=0;W=[];T=0
        while T<S*.93:
            if not bag: bag=list(r.permutation(len(A)))
            j=bag.pop();w,h=dims(A[j][1]);w=w*rh/h
            if w>rh*3.2 : w=rh*3.2
            if w<rh*.55: w=rh*.55
            W.append((j,w));T+=w
        W=[(j,w*S/T) for j,w in W];xs=np.round(np.cumsum([0]+[w for j,w in W])).astype(int);sh=int(r.integers(0,S))
        for k,(j,w) in enumerate(W):
            ww=xs[k+1]-xs[k];b=warp(A[j][0],A[j][1],ww,rh)
            if r.random()<.5: b=b[:,::-1]
            m=b.reshape(-1,3).mean(0);low=np.dstack([N.gaussian_filter(b[...,c],max(ww,rh)*.22,mode='nearest') for c in range(3)]);b=b*(m/low)**flat
            t=np.array(target)*(1+r.standard_normal()*var)*(1+np.array([.5,0,-1])*r.standard_normal()*var*.45)
            b=b*(.35+.65*(t/m)) if False else b*(t/m)**.8*(np.mean(target)/m.mean())**.2
            mm=b.reshape(-1,3).mean(0);b=mm+(b-mm)*con
            ix=(np.arange(ww)+xs[k]+sh)%S;yy=np.arange(rh)
            out[np.ix_(y+yy,ix)]=b;e=np.minimum(np.minimum(np.arange(ww),ww-1-np.arange(ww))[None],np.minimum(yy,rh-1-yy)[:,None]);E[np.ix_(y+yy,ix)]=e
        y+=rh
    g=N.gaussian_filter
    if mort is not None:
        rn=np.random.default_rng(1).standard_normal((S,S));n1=g(rn,3,mode='wrap')*10;n2=g(rn,1,mode='wrap')*3
        k=1/(1+np.exp((E-mj+n1*1.1)/1.6));out=out*(1-k[...,None])+(np.array(mort)*(1+.07*n2+.05*n1)[...,None])*k[...,None]
    # микрошум вместо размытия исходника
    rn=np.random.default_rng(2).standard_normal((S,S));mic=(rn-g(rn,1.2,mode='wrap'))*2.2
    sharp=out+(out-np.dstack([g(out[...,c],1.3,mode='wrap') for c in range(3)]))*shp+mic[...,None]
    l=out.mean(2);h=(g(l,1.0,mode='wrap')-g(l,14,mode='wrap'))*.6+(g(l,3,mode='wrap')-g(l,30,mode='wrap'))*.8
    h=np.clip(h,-55,55)+22*np.clip(E/(mj+6),0,1)
    n=nrm(h,nk);rg=np.clip(rough+(g(l,2,mode='wrap')-l.mean())/255*-.25,0,1)
    Image.fromarray(np.clip(sharp,0,255).astype('u1')).save(O+f'c{layer}.jpg',quality=86)
    Image.fromarray(np.clip(np.dstack([n[...,0]*127.5+127.5,n[...,1]*127.5+127.5,rg*255]),0,255).astype('u1')).save(O+f'n{layer}.jpg',quality=86,subsampling=0);print(layer,out.reshape(-1,3).mean(0).round())
def kotel():
    Y=[287,335,381,436,492,545,592,645,690,745,795];X=[[(0,52),(78,125),(125,173),(173,220),(220,270),(270,322),(322,385),(385,440),(440,492)],[(0,50),(200,262),(262,330),(330,406),(406,492)],[(0,48),(202,254),(254,300),(300,345),(412,492)],[(0,52),(52,88),(88,143),(200,272),(272,322),(386,492)],[(0,55),(55,130),(130,188),(188,245),(393,492)],[(0,90),(90,165),(165,262),(262,330)],[(0,108),(108,250),(250,300)],[(0,132),(132,236),(420,492)],[(0,106),(106,166),(166,214)]]
    k=2.587;A={0:7,4:8};Z={3:7};return [[(a*k,(Y[r]+A.get(r,0))*k),(b*k,(Y[r]+A.get(r,0))*k),(b*k,(Y[r+1]-Z.get(r,0))*k),(a*k,(Y[r+1]-Z.get(r,0))*k)] for r,x in enumerate(X) for a,b in x]
if __name__=='__main__':
    w=set(sys.argv[1:]);D=blocks739();T=blocks762()
    if not w or '0' in w: compose(0,[(739,D)],[1]*10,3,(214,198,166),.05,.030,mort=(196,181,152),mj=4,ins=9,con=.62,shp=.25)
    if not w or '16' in w: compose(16,[(762,T)],[1]*10,5,(216,196,158),.05,.036,flat=.6,mort=(188,168,134),mj=2.5,con=.9,shp=.5,ins=2)
    if not w or '1' in w: compose(1,[(791,B791)],[1.1,.8,1.15,.95,1.2,.75,1.05,1.1,.85],7,(210,186,146),.075,.034,mort=(192,172,136),mj=4.5,con=.88,shp=.4,ins=3)
    if not w or '15' in w: compose(15,[(786,B786)],[.9,1.1,.8,1.2,1,.75,1.1,.95,1.15,.85,1.2],9,(200,184,158),.08,.034,mort=(186,170,142),mj=4,con=.9,shp=.4,ins=2)
    if not w or '3' in w: compose(3,[(1886,kotel())],[1.06,1.12,1.02,1.1,1.05,1.15,1.0],11,(212,194,160),.05,.05,flat=.35,mort=(98,82,60),mj=.8,ins=1.,con=.9,shp=.45)
