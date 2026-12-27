# Стена Плача: прямой вид 59,2 x 19 м из вечернего снимка без теней (K31), нижние ряды со снимка K5, рельеф из яркости.
import cv2,numpy as np
O='/root/work/mly/oo/';OUT='/root/work/game/tex/ph/'
a=cv2.imread(O+'K31.png');k5=cv2.imread(O+'K5.png')
def rect(im,q,w,h):return cv2.warpPerspective(im,cv2.getPerspectiveTransform(np.float32(q),np.float32([(0,0),(w,0),(w,h),(0,h)])),(w,h),flags=cv2.INTER_CUBIC)
# углы кадра найдены перебором: ряды кладки должны лечь горизонтально
r=rect(a,[(800,410),(3990,272),(3990,1220),(800,1330)],2700,1024).astype('f4')
b=rect(k5,[(0,700),(4600,556),(4600,1585),(0,1735)],2300,520).astype('f4')

PX=66.7;W,H=int(59.2*PX),int(19*PX);rng=np.random.default_rng(5)
M=np.zeros((H,W,3),'f4');M[:1024,:2700]=r
# к югу от кадра (женская половина, под мостом) ряды продолжены камнями с того же снимка
n=W-2700;t=r[:,380:380+n+60].copy();up=r[:,::-1][:,20:20+n+60];k=np.clip((np.arange(1024)-355)/14,0,1)[:,None,None];t=up*(1-k)+t*k
lo=lambda q,s:cv2.resize(cv2.GaussianBlur(cv2.resize(q,None,fx=.1,fy=.1,interpolation=cv2.INTER_AREA),(0,0),s/10,borderType=cv2.BORDER_REFLECT),(q.shape[1],q.shape[0]))
m=np.clip(np.arange(60)/45,0,1)[None,:,None];M[:1024,2640:2700]=M[:1024,2640:2700]*(1-m)+t[:,:60]*m;M[:1024,2700:]=t[:,60:]
# нижние ряды
ref=np.median(r[850:980,200:2600].reshape(-1,3),0);g=ref/np.median(b[:,:2000].reshape(-1,3),0);b=(b*g-ref)*.92+ref
C=[[(5,178),[(0,160),(410,560),(562,975),(1122,1405),(1410,1650),(1655,2005)]],[(183,343),[(45,315),(325,500),(505,690),(695,860),(865,1030),(1035,1215),(1915,2095),(2105,2280)]],[(347,478),[(0,235),(565,835),(850,1130),(1720,1905),(2000,2290)]]]
Y0=985;ch=(H-Y0)/4
for c in range(4):
    y0=int(Y0+c*ch);y1=int(Y0+(c+1)*ch);x=-int(rng.integers(0,40));last=None
    while x<W:
        k=[2,0,1,0,2,0][int(rng.integers(0,6))] if c else [0,2,1][int(rng.integers(0,3))];(v0,v1),S=C[k];q=int(rng.integers(0,len(S)))
        if (k,q)==last:continue
        last=(k,q);u0,u1=S[q];w=int((u1-u0)*.43*(rng.uniform(.92,1.12)));p=cv2.resize(b[v0:v1,u0:u1],(w,y1-y0),interpolation=cv2.INTER_AREA)
        if rng.random()<.5:p=p[:,::-1]
        p=p*rng.uniform(.94,1.05);a0=max(x,0);a1=min(x+w,W)
        if a1>a0:M[y0:y1,a0:a1]=p[:,a0-x:a1-x];M[y0:y1,max(a1-2,0):a1]*=.55
        x+=w
    M[y0:y0+2]*=.62
# настоящий ряд у большого куста каперсов стоит на своём месте
p=cv2.resize(b[347:478],(989,int(ch)));M[Y0:Y0+int(ch),944:944+500]=p[:,:500]*1;M[Y0:Y0+int(ch),944+500:1500+0]=p[:,500:556]
M[:22]=M[22:44][::-1]
M=M.clip(0,255)
L=M.mean(2);gm=np.median(M.reshape(-1,3),0);T=np.array([146,173,189],'f4');A=(M*T/gm);l=lo(A,170);A=A*(np.mean(T)/(l.mean(2,keepdims=True)+1))**.35;A=T+(A-T)*1.16;A=A.clip(0,250)
# рельеф: камень высоко, швы, трещины и пустоты низко
L=A.mean(2);loc=cv2.GaussianBlur(cv2.resize(L,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),7);loc=cv2.resize(loc,(W,H));q=L/(loc+1);grn=(A[:,:,1]>A[:,:,2]*1.0)&(L<150);h=np.clip(.80+1.15*(q-1),0,1);h[grn]=.85;h=cv2.GaussianBlur(h.astype('f4'),(0,0),.8);h=np.clip(h*.8+.2*cv2.GaussianBlur(h,(0,0),3),0,1)
A=cv2.resize(A.astype('u1'),(3072,1024),interpolation=cv2.INTER_AREA);h=cv2.resize((h*255).astype('u1'),(3072,1024),interpolation=cv2.INTER_AREA)
for i in range(6):cv2.imwrite(f'{OUT}{91+i}.jpg',A[:,i*512:(i+1)*512],[cv2.IMWRITE_JPEG_QUALITY,91]);cv2.imwrite(f'{OUT}{91+i}h.jpg',h[:,i*512:(i+1)*512],[cv2.IMWRITE_JPEG_QUALITY,88])
cv2.imwrite('/tmp/v.jpg',np.vstack([cv2.resize(A,(2000,667)),cv2.cvtColor(cv2.resize(h,(2000,667)),cv2.COLOR_GRAY2BGR)]))
