# Мостовая базарных улиц: настоящие плиты со снимка mapfool 2023 (dol21), уложены рядами поперёк улицы
import cv2,numpy as np
from scipy import ndimage as N
OUT='/root/work/game/tex/';S=1024;m=2.4;l=20;px=S/m;r=np.random.default_rng(20)
im=cv2.imread('/root/work/mly/oo/dol21.jpg');P=[np.array([[float(v) for v in p.split(',')] for p in q.split()],'f4')*1.4+np.array([0,560],'f4') for q in '''20,380 235,358 262,388 48,418;0,330 120,328 150,352 5,368;160,284 318,274 340,298 172,312;240,398 405,365 435,392 262,432;2,428 218,402 248,434 10,475;115,474 330,436 368,466 148,514;2,490 100,476 142,520 5,545;240,508 350,484 395,522 288,556;368,484 528,440 560,474 408,518;258,590 480,522 530,555 312,632;2,568 225,520 268,558 10,622;400,625 525,588 560,630 450,672;490,508 628,464 668,494 540,542;530,578 658,530 708,562 585,614;660,598 800,530 850,560 712,650;640,452 765,418 795,448 680,486;775,464 880,426 918,446 820,490;680,500 790,474 828,500 722,540;335,420 500,390 530,412 375,460;245,352 400,332 432,354 272,380;415,360 548,332 585,356 450,388;550,344 640,318 668,336 585,358;590,408 685,384 718,404 628,432;695,374 800,350 826,370 730,394;735,410 835,384 868,402 770,436;2,648 230,594 290,635 90,695;825,590 905,536 975,566 890,628;505,680 640,616 700,650 620,695;415,314 540,300 565,318 440,342'''.split(';')]
T0=np.array(cv2.imread(OUT+'c4.jpg').reshape(-1,3).mean(0));T0=np.array([153.,170.,182.])
wn=lambda s:(lambda q:q/q.std())(N.gaussian_filter(r.standard_normal((S,S)),s,mode='wrap'));G=lambda x,s:N.gaussian_filter(x,s,mode='wrap')
ws=np.array([.30,.27,.32,.29,.26,.33,.31,.28]);xs=np.r_[0,np.cumsum(ws)/ws.sum()*S].round().astype(int);col=np.zeros((S,S,3),'f4');ht=np.zeros((S,S),'f4');ed=np.zeros((S,S),'f4');order=[]
for i in range(8):
    n=int(r.integers(4,6));h=np.array([r.uniform(.72,1.3) for _ in range(n)]);ys=np.r_[0,np.cumsum(h/h.sum())*S].round().astype(int);off=int(r.integers(0,S))
    for j in range(n):
        if not order:order=list(r.permutation(len(P)))
        q=P[order.pop()];c=q.mean(0);q=c+(q-c)*.93;q=np.roll(q,1,0);W=int(xs[i+1]-xs[i]);H=int(ys[j+1]-ys[j]);t=cv2.warpPerspective(im,cv2.getPerspectiveTransform(q.astype('f4'),np.array([[0,0],[W,0],[W,H],[0,H]],'f4')),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype('f4')
        if r.random()<.5:t=t[:,::-1]
        if r.random()<.5:t=t[::-1]
        lo=cv2.GaussianBlur(t,(0,0),22,borderType=cv2.BORDER_REFLECT);t=t-lo*.8;mc=lo.reshape(-1,3).mean(0);t=t+(T0*1.06+(mc-mc.mean())*.35-t.reshape(-1,3).mean(0));t*=r.uniform(.90,1.09);yy,xx=np.mgrid[0:H,0:W];Y=(np.arange(ys[j],ys[j+1])+off)%S
        col[Y,xs[i]:xs[i+1]]=t;ed[Y,xs[i]:xs[i+1]]=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy)*1.25);ht[Y,xs[i]:xs[i+1]]=r.uniform(-.10,.10)+(xx/W-.5)*r.uniform(-.1,.1)+(yy/H-.5)*r.uniform(-.1,.1)
g=wn(.7);g2=wn(1.6);col*=(1+.055*g+.045*g2+.03*wn(9))[...,None] # зерно базальта мельче разрешения снимка
e=ed/px*1000+wn(3)*.7+wn(12)*.7;J=1/(1+np.exp((e-7)/1.3));lt=np.clip(.68+.5*wn(55),0,1)[...,None] # швы: местами светлый раствор, местами тёмный песок
mort=(T0*.72*lt+T0*.42*(1-lt))*(1+wn(1.3)[...,None]*.07);a=col*(1-J[...,None])+mort*J[...,None];a=a*(1-.10*np.exp(-np.maximum(e-5,0)/9)*(1-J))[...,None]
sp=(G(r.random((S,S)),1.7));sp=sp>np.percentile(sp,99.86);a=a*(1-.35*G(sp.astype('f4'),1.2).clip(0,1)[...,None]);a*=T0/a.reshape(-1,3).mean(0)
LM=G(a.mean(2)/T0.mean(),1.2);H=.62+ht+.05*g2+.03*g+.55*np.clip(LM-G(LM,14),-.35,.2)-.5*J-.16*np.exp(-np.maximum(e-4,0)/6);p0,p1=np.percentile(H,[.3,99.7]);H=((H-p0)/(p1-p0)).clip(0,1);D=H*.012*px;gx=(np.roll(D,-1,1)-np.roll(D,1,1))/2;gy=(np.roll(D,-1,0)-np.roll(D,1,0))/2;q=np.sqrt(gx*gx+gy*gy+1);R=(.52+.05*g2-.10*np.clip(wn(60),-1,1.5)*.6)*(1-J)+.92*J
w=lambda n,x,*k:cv2.imwrite(OUT+f'{n}{l}.jpg',x.clip(0,255).astype('u1'),[1,90,*k]);w('c',a);w('n',np.dstack([R*255,gy/q*127.5+127.5,-gx/q*127.5+127.5]),cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444);w('h',H*255);print(xs)
