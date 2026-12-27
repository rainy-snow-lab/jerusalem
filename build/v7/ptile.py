# Бесшовный камень из настоящих снимков: выпрямление, сшивка по швам кладки, выравнивание света, рельеф из Depth Anything и светотени
import cv2,sys,numpy as np,onnxruntime as ort
from scipy import ndimage as N
OUT='/root/work/game/tex/';S=1024;sess=None
def rect(fn,q,w,h,k=1): # q: углы TL,TR,BR,BL в пикселях источника * k -> w×h пикселей
    im=cv2.imread(fn);q=np.array(q,'f4')*k;M=cv2.getPerspectiveTransform(q,np.array([[0,0],[w,0],[w,h],[0,h]],'f4'));s=max(1,np.linalg.norm(q[1]-q[0])/w);im=cv2.GaussianBlur(im,(0,0),.35*s) if s>1.3 else im
    return cv2.warpPerspective(im,M,(w,h),flags=cv2.INTER_CUBIC).astype('f4')
def flat(a,s,k): # убрать крупные перепады света
    L=a.mean(2);g=np.dstack([cv2.GaussianBlur(a[...,c],(0,0),s,borderType=cv2.BORDER_REFLECT) for c in range(3)]);m=a.reshape(-1,3).mean(0);return a*(m/g)**k
def cut(E): # путь наименьшей разницы сверху вниз
    H,W=E.shape;C=E.copy()
    for y in range(1,H):
        p=np.pad(C[y-1],1,constant_values=1e9);C[y]+=np.minimum(np.minimum(p[:-2],p[2:])+.0,p[1:-1])
    x=int(C[-1].argmin());P=[x]
    for y in range(H-2,-1,-1):
        a=max(0,x-1);x=a+int(C[y,a:x+2].argmin());P.append(x)
    return np.array(P[::-1])
def joinx(A,B,o,soft=2.5): # правый край A на левый край B, перекрытие o
    a=A[:,-o:];b=B[:,:o];E=((cv2.GaussianBlur(a,(0,0),2)-cv2.GaussianBlur(b,(0,0),2))**2).sum(2);dk=np.minimum(cv2.GaussianBlur(a,(0,0),2).mean(2),cv2.GaussianBlur(b,(0,0),2).mean(2));p=cut(E+20)
    m=1/(1+np.exp((np.arange(o)[None]-p[:,None])/soft));m=m[...,None];return np.concatenate([A[:,:-o],a*m+b*(1-m),B[:,o:]],1)
T=lambda a:a.transpose(1,0,2)
def wrapx(A,o): # сделать бесшовным по x: последние o столбцов вплавить в первые
    J=joinx(A[:,A.shape[1]//2:],A[:,:A.shape[1]//2],o);return J
def joiny(A,B,o): return T(joinx(T(A),T(B),o))
def wrapy(A,o): return T(wrapx(T(A),o))
def depth(a): # относительная глубина плитки (с запасом по краям)
    global sess
    sess=sess or ort.InferenceSession('/root/work/da3/base/model.onnx',providers=['CPUExecutionProvider']);H,W=a.shape[:2];p=W//6;b=np.pad(a,((p,p),(p,p),(0,0)),mode='wrap');n=1008;x=((cv2.resize(b,(n,n),interpolation=cv2.INTER_AREA)[:,:,::-1]/255-[.485,.456,.406])/[.229,.224,.225]).astype('f4').transpose(2,0,1)[None,None]
    d=sess.run(None,{'pixel_values':x})[0].squeeze();d=cv2.resize(d.astype('f4'),(b.shape[1],b.shape[0]),interpolation=cv2.INTER_CUBIC);d=-d/d.mean();d=d-cv2.GaussianBlur(d,(0,0),W/22);return d[p:-p,p:-p]
def bake(l,a,m,dep,kd=.6,rough=(.86,.62),mean=None,dark=.35,view=True):
    a=cv2.resize(a.clip(0,255),(S,S),interpolation=cv2.INTER_AREA).astype('f4');g=lambda x,s:N.gaussian_filter(x,s,mode='wrap');px=S/m
    if mean is not None:a=a*(np.array(mean[::-1],'f4')/a.reshape(-1,3).mean(0))
    L=a.mean(2);d=depth(a);d/=d.std()+1e-6;lo=L/g(L,px*.35)-1;h=kd*np.tanh(d*.7)+(1-kd)*np.tanh((g(lo,1.)-g(lo,px*.05)*.4)*5);h=h+.25*(1-kd)*np.tanh((L/g(L,2.5)-1)*9)
    p0,p1=np.percentile(h,[.8,99.4]);hn=((h-p0)/(p1-p0)).clip(0,1);H=hn*dep*px;gx=(np.roll(H,-1,1)-np.roll(H,1,1))/2;gy=(np.roll(H,-1,0)-np.roll(H,1,0))/2;q=np.sqrt(gx*gx+gy*gy+1)
    sh=np.minimum(L/g(L,px*.12),1);a=a*(sh**(-dark))[...,None] # тени, снятые вместе с камнем, ослабляем: их даст солнце в игре
    e=g(np.abs(np.gradient(a.mean(2))[1]),2).mean(1)*0+N.gaussian_filter1d(hn.mean(1),5,mode='wrap');r0=int(e.argmin());a,hn,gx,gy,q=[np.roll(v,-r0,0) for v in(a,hn,gx,gy,q)] # край плитки по шву кладки: ряды плиток в игре сдвигаются
    cv2.imwrite(OUT+f'c{l}.jpg',a.clip(0,255).astype('u1'),[1,90]);nr=np.dstack([np.clip(rough[0]+(rough[1]-rough[0])*hn,0,1)*255,gy/q*127.5+127.5,-gx/q*127.5+127.5]);cv2.imwrite(OUT+f'n{l}.jpg',nr.clip(0,255).astype('u1'),[1,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]);cv2.imwrite(OUT+f'h{l}.jpg',(hn*255).astype('u1'),[1,90]);print(l,'размер',m,'цвет',a.reshape(-1,3).mean(0)[::-1].round(),'высота ср.',hn.mean().round(2),flush=True)
def level(a): # выпрямить ряды: наклон слева и справа отдельно
    H,W=a.shape[:2];L=cv2.GaussianBlur(a.mean(2),(0,0),1.2);L=L-cv2.GaussianBlur(L,(0,0),14);b=(0,)
    X=np.arange(W,dtype='f4')[None].repeat(H,0);Y=np.arange(H,dtype='f4')[:,None].repeat(W,1)
    for t0 in np.arange(-.2,.21,.02):
        for t1 in np.arange(-.2,.21,.02): # сдвиг на краю верх/низ
            my=Y+(X/W-.5)*W*(t0+(t1-t0)*Y/H);v=cv2.remap(L,X,my.astype('f4'),1,borderMode=cv2.BORDER_REFLECT)[H//8:-H//8].mean(1).std();b=max(b,(v,t0,t1))
    print('наклон',b);my=Y+(X/W-.5)*W*(b[1]+(b[2]-b[1])*Y/H);return cv2.remap(a,X,my.astype('f4'),2,borderMode=cv2.BORDER_REFLECT)
def heal(a,t,g=9): # приметные чёрные пятна закрыть соседним камнем
    L=cv2.GaussianBlur(a.mean(2),(0,0),3);k=cv2.connectedComponentsWithStats((L<t).astype('u1'));m=np.zeros(L.shape,'u1')
    for i in range(1,k[0]):
        if k[2][i,4]>250 and k[2][i,2]<3.5*k[2][i,3]:m[k[1]==i]=1
    m=cv2.dilate(m,np.ones((g,g),'u1'));print('заделано',m.mean().round(4))
    f=cv2.GaussianBlur(m.astype('f4'),(0,0),3)[...,None].clip(0,1);src=np.roll(a,(190,-330),(0,1));q=cv2.inpaint(a.clip(0,255).astype('u1'),m,7,cv2.INPAINT_TELEA).astype('f4');tex=src-cv2.GaussianBlur(src,(0,0),9);return a*(1-f)+(q+tex*.8)*f
def slabs(l,m,rows,seed,rough,mean,dep): # мостовая: настоящие плиты, вырезанные из прямого вида, уложены рядами
    g=cv2.imread('s_wall/g1.jpg');r=np.random.default_rng(seed);px=S/m;a1=(10500,220);a2=(3050,-580)
    Q=[(a1,q) for q in ([(925,133),(1063,82),(1120,238),(975,238)],[(1068,80),(1222,20),(1278,205),(1118,205)],[(1122,210),(1280,210),(1328,358),(1180,358)],[(1302,254),(1472,254),(1490,394),(1345,394)],[(985,242),(1122,242),(1178,372),(1050,376)],[(1182,364),(1330,364),(1375,478),(1232,478)],[(1350,398),(1490,398),(1520,512),(1388,512)],[(1236,482),(1378,482),(1415,580),(1280,580)],[(1392,516),(1522,516),(1546,600),(1420,604)],[(810,245),(890,245),(958,362),(888,366)],[(715,526),(836,526),(892,616),(795,616)])]
    Q+=[(a2,q) for q in ([(352,990),(448,988),(482,1100),(395,1140)],[(205,1090),(383,1090),(442,1240),(285,1240)],[(492,1102),(578,1102),(608,1230),(525,1230)],[(160,1018),(325,950),(382,1085),(205,1088)],[(590,1178),(678,1170),(700,1265),(612,1270)],[(320,1332),(485,1332),(495,1395),(355,1400)],[(135,1158),(228,1155),(280,1290),(215,1298)],[(530,1235),(610,1233),(628,1345),(550,1350)])]
    ysz=np.array([r.uniform(.8,1.2) for _ in range(rows)]);ys=np.r_[0,np.cumsum(ysz/ysz.sum())*S].round().astype(int);col=np.zeros((S,S,3),'f4');ht=np.zeros((S,S),'f4');ed=np.zeros((S,S),'f4');order=[];sg=np.array([106,132,152],'f4')
    wn=lambda s:(lambda q:q/q.std())(N.gaussian_filter(r.standard_normal((S,S)),s,mode='wrap'))
    for j in range(rows):
        h=ys[j+1]-ys[j];w=[]
        while sum(w)<S-h*.6:w.append(h*r.uniform(.85,1.75))
        xs=np.r_[0,np.cumsum(np.array(w)/sum(w))*S].round().astype(int);off=r.integers(0,S)
        for i in range(len(w)):
            if not order:order=list(r.permutation(len(Q)))
            o,q=Q[order.pop()];q=np.array(q,'f4')+o;c=q.mean(0);q=c+(q-c)*.955;W=xs[i+1]-xs[i]
            if W<h*1.0:q=q[[1,2,3,0]]
            M=cv2.getPerspectiveTransform(q.astype('f4'),np.array([[0,0],[W,0],[W,h],[0,h]],'f4'));t=cv2.warpPerspective(g,M,(int(W),int(h)),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype('f4')
            if r.random()<.5:t=t[:,::-1]
            if r.random()<.5:t=t[::-1]
            u=t.reshape(-1,3).mean(0);t=t+(sg-u)*.45;t*=r.uniform(.95,1.05);yy,xx=np.mgrid[0:h,0:W];e=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,h-1-yy));X=(np.arange(xs[i],xs[i+1])+off)%S;col[ys[j]:ys[j+1],X]=t;ed[ys[j]:ys[j+1],X]=e;ht[ys[j]:ys[j+1],X]=r.uniform(-.12,.12)+(xx/W-.5)*r.uniform(-.12,.12)+(yy/h-.5)*r.uniform(-.12,.12)
    e=ed/px*1000+wn(3)*1.6+wn(14)*2.2;J=1/(1+np.exp((e-5.5)/1.1));L=col.mean(2);G=lambda x,s:N.gaussian_filter(x,s,mode='wrap');pit=np.tanh((G(L,.8)/G(L,9)-1)*4.5)
    mort=np.array([112,134,150],'f4')*(1+wn(1.2)[...,None]*.05)*(1+.16*wn(22)[...,None].clip(-1.6,1.2));dirt=np.exp(-((e-9)/7)**2)*(.5+.5*np.tanh(wn(18)))*.22
    a=col*(1-dirt[...,None]);a=a*(1-J[...,None])+mort*J[...,None];a*=np.array(mean[::-1],'f4')/a.reshape(-1,3).mean(0)
    H=.6+ht+.22*pit-.5*J*(.8+.2*np.tanh(wn(20)))-.22*np.exp(-np.maximum(e-4,0)/7);p0,p1=np.percentile(H,[.3,99.7]);H=((H-p0)/(p1-p0)).clip(0,1);D=H*dep*px;gx=(np.roll(D,-1,1)-np.roll(D,1,1))/2;gy=(np.roll(D,-1,0)-np.roll(D,1,0))/2;q=np.sqrt(gx*gx+gy*gy+1)
    R=(rough[0]+(rough[1]-rough[0])*np.clip(.5+.5*pit+.25*wn(40),0,1))*(1-J)+.93*J;cv2.imwrite(OUT+f'c{l}.jpg',a.clip(0,255).astype('u1'),[1,90]);cv2.imwrite(OUT+f'n{l}.jpg',np.dstack([R*255,gy/q*127.5+127.5,-gx/q*127.5+127.5]).clip(0,255).astype('u1'),[1,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]);cv2.imwrite(OUT+f'h{l}.jpg',(H*255).astype('u1'),[1,90]);print(l,'плиты',m,flush=True)
if __name__=='__main__':
    W3='s_wall/w3.jpg';W1='s_wall/w1.jpg';O='/root/work/mly/o/';only=set(map(int,sys.argv[1:])) or {0,1,2,4,5,15,16}
    if 15 in only: # стена Старого города: крупные блоки у Яффских ворот
        a=cv2.imread(W1)[130:1420,11790:13290].astype('f4');a=flat(a,260,.6);a=wrapy(wrapx(a,260),150);a=heal(a,70);n=min(a.shape[:2]);bake(15,cv2.resize(a,(n,n)),n*.004,.075,kd=.45)
    if 1 in only: # кладка помельче: дома Старого города
        b=cv2.imread(W3).astype('f4');A=b[375:1215,620:2130];B=b[375:1215,1250:2760];A,B=flat(A,220,.7),flat(B,220,.7);B=np.roll(wrapx(B,250),400,1);A=wrapx(A,250);c=joiny(A,B,120);c=wrapy(c,120);n=c.shape[1];bake(1,cv2.resize(c,(n,n)),n*.004,.06,kd=.45)
    if 0 in only: # колотый тёсаный камень, как у новых домов
        k=3.264;ox,oy,W,H=60,230,1500,640;M=cv2.getPerspectiveTransform(np.array([[40,125],[695,213],[697,412],[40,465]],'f4')*k,np.array([[ox,oy],[ox+W,oy],[ox+W,oy+H],[ox,oy+H]],'f4'));a=cv2.warpPerspective(cv2.imread(O+'n110.jpg'),M,(1620,1500)).astype('f4')
        A=a[2:882,30:1545];A=flat(A,170,.7);A=wrapx(A,130);B=np.roll(A[:, ::-1],500,1)[212:882];c=joiny(A,B,24);c=wrapy(c,24);print(c.shape);n=c.shape[1];bake(0,cv2.resize(c,(1200,1200),interpolation=cv2.INTER_AREA),2.1,.03,kd=.35,rough=(.86,.66),mean=(198,184,158),dark=.2)
    if 2 in only: # гладкие блоки, башня Яффских ворот
        a=cv2.imread(O+'n185.jpg').astype('f4');A=heal(flat(level(a[620:1640,6:746])[70:-80],200,.7),105);B=heal(flat(level(a[620:1640,992:1530])[70:-80],200,.7),105);B=B*(A.reshape(-1,3).mean(0)/B.reshape(-1,3).mean(0));c=wrapx(joinx(A,B,110),110);C=np.roll(c[:,::-1],330,1)[300:640];c=wrapy(joiny(c,C,60),60);lo=cv2.GaussianBlur(c,(0,0),16,borderType=cv2.BORDER_REFLECT);me=c.reshape(-1,3).mean(0);c=c-lo*.5+me*.5;bake(2,cv2.resize(c,(1024,1024),interpolation=cv2.INTER_CUBIC),3.3,.022,kd=.3,rough=(.8,.5),mean=(203,184,160),dark=.3)
    if 16 in only: # грубый руст, улица Яффо
        a=cv2.imread(O+'n17.jpg').astype('f4');A=flat(a[62:1235,2400:3095],160,.5);A=wrapy(A,50);B=np.roll(A[:, ::-1],A.shape[0]//2,0);c=wrapx(joinx(A,B,90),90);q=c.mean(2);q=(cv2.GaussianBlur(q,(0,0),1)/q.mean());c=c*(np.clip(q,.25,2)**-.45)[...,None];bake(16,cv2.resize(c,(1200,1200)),2.1,.075,kd=.6,rough=(.9,.66),mean=(196,179,148),dark=.35)
    if 4 in only: slabs(4,4.,7,5,(.62,.34),(186,168,140),.012)
    if 5 in only: slabs(5,3.6,8,11,(.74,.46),(188,173,148),.011)
