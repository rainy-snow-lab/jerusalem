# Тёмная мостовая улицы Яффо: настоящие плиты со снимков (jp0.py даёт прямой вид), уложены рядами поперёк путей
import cv2,numpy as np
from scipy import ndimage as N
OUT='/root/work/game/tex/';S=1024;m=2.42;l=19;px=S/m;r=np.random.default_rng(19)
Q={246:'''240,10 425,5 418,118 236,122;430,5 585,5 572,212 422,210;592,5 778,5 766,118 588,118;784,5 1010,5 988,212 765,212;1018,5 1203,5 1187,120 1004,120;236,135 418,130 408,318 228,320;420,226 568,226 560,408 410,408;582,133 764,133 744,318 568,318;762,225 984,225 964,410 744,410;1000,137 1186,137 1160,322 982,322;1182,230 1328,230 1302,412 1156,412;226,332 404,332 396,480 216,480;562,332 742,332 728,476 552,476;978,338 1156,338 1138,484 960,484;742,424 958,424 946,590 724,590''',
253:'''404,92 572,92 545,236 358,236;592,5 744,5 716,150 568,150;740,96 918,96 898,240 712,240;934,5 1154,5 1144,158 918,155;142,166 362,166 324,314 94,314;566,168 714,168 690,314 532,314;916,172 1138,172 1128,318 896,318;1158,103 1338,103 1332,246 1146,246;1344,180 1494,180 1492,328 1334,328;1504,110 1684,112 1688,254 1500,254;710,258 892,258 878,380 688,380;1142,264 1326,264 1320,386 1130,386;84,330 318,330 280,468 40,470;534,330 684,330 660,470 502,470;1330,346 1492,346 1490,482 1324,482;688,400 874,400 852,590 656,590''',
91:'''296,10 508,10 516,128 314,130;516,10 690,10 690,198 530,198;318,155 518,155 530,338 348,340;698,160 892,160 880,344 698,344;896,260 1126,260 1094,434 880,434;542,222 690,222 692,426 546,426;352,362 530,362 542,490 372,492;124,254 318,252 352,424 142,430'''}
im={n:cv2.imread(f'/tmp/r{n}.png') for n in Q};P=[(n,np.array([[float(v) for v in p.split(',')] for p in q.split()],'f4')) for n in Q for q in Q[n].split(';')]
wn=lambda s:(lambda q:q/q.std())(N.gaussian_filter(r.standard_normal((S,S)),s,mode='wrap'));G=lambda x,s:N.gaussian_filter(x,s,mode='wrap')
ws=np.array([.37,.30,.24,.30]*2);xs=np.r_[0,np.cumsum(ws)/ws.sum()*S].round().astype(int);col=np.zeros((S,S,3),'f4');ht=np.zeros((S,S),'f4');ed=np.zeros((S,S),'f4');order=[]
for i in range(8):
    n=9 if i%2 else 8;h=np.array([r.uniform(.94,1.06) for _ in range(n)]);ys=np.r_[0,np.cumsum(h/h.sum())*S].round().astype(int);off=int((i%2)*S/n/2+r.integers(-12,12)+(i//2)*31)
    for j in range(n):
        if not order:order=list(r.permutation(len(P)))
        k,q=P[order.pop()];c=q.mean(0);q=c+(q-c)*.95;W=int(xs[i+1]-xs[i]);H=int(ys[j+1]-ys[j]);t=cv2.warpPerspective(im[k],cv2.getPerspectiveTransform(q.astype('f4'),np.array([[0,0],[W,0],[W,H],[0,H]],'f4')),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype('f4')
        if r.random()<.5:t=t[:,::-1]
        if r.random()<.5:t=t[::-1]
        lo=cv2.GaussianBlur(t,(0,0),22,borderType=cv2.BORDER_REFLECT);t=t-lo*.7;t=t+(np.array([118,124,121],'f4')-t.reshape(-1,3).mean(0));t*=r.uniform(.93,1.07);yy,xx=np.mgrid[0:H,0:W];Y=(np.arange(ys[j],ys[j+1])+off)%S
        col[Y,xs[i]:xs[i+1]]=t;ed[Y,xs[i]:xs[i+1]]=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy)*1.25);ht[Y,xs[i]:xs[i+1]]=r.uniform(-.10,.10)+(xx/W-.5)*r.uniform(-.1,.1)+(yy/H-.5)*r.uniform(-.1,.1)
g=wn(.7);g2=wn(1.6);col*=(1+.055*g+.045*g2+.03*wn(9))[...,None] # зерно базальта мельче разрешения снимка
e=ed/px*1000+wn(3)*.7+wn(12)*.7;J=1/(1+np.exp((e-4.6)/.8));lt=np.clip(.68+.5*wn(55),0,1)[...,None] # швы: местами светлый раствор, местами тёмный песок
mort=(np.array([146,158,162],'f4')*lt+np.array([64,70,72],'f4')*(1-lt))*(1+wn(1.3)[...,None]*.07);a=col*(1-J[...,None])+mort*J[...,None];a=a*(1-.10*np.exp(-np.maximum(e-5,0)/9)*(1-J))[...,None]
sp=(G(r.random((S,S)),1.7));sp=sp>np.percentile(sp,99.86);a=a*(1-.35*G(sp.astype('f4'),1.2).clip(0,1)[...,None]);a*=np.array([100,106,103],'f4')/a.reshape(-1,3).mean(0)
H=.62+ht+.05*g2+.04*g-.5*J-.16*np.exp(-np.maximum(e-4,0)/6);p0,p1=np.percentile(H,[.3,99.7]);H=((H-p0)/(p1-p0)).clip(0,1);D=H*.009*px;gx=(np.roll(D,-1,1)-np.roll(D,1,1))/2;gy=(np.roll(D,-1,0)-np.roll(D,1,0))/2;q=np.sqrt(gx*gx+gy*gy+1);R=(.52+.05*g2-.10*np.clip(wn(60),-1,1.5)*.6)*(1-J)+.92*J
w=lambda n,x,*k:cv2.imwrite(OUT+f'{n}{l}.jpg',x.clip(0,255).astype('u1'),[1,90,*k]);w('c',a);w('n',np.dstack([R*255,gy/q*127.5+127.5,-gx/q*127.5+127.5]),cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444);w('h',H*255);print(xs)
