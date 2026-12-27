# Фасады площади со снимков: выпрямление, свет, замена закрытых людьми мест кладкой с того же снимка.
import cv2,numpy as np,sys,json,os
O='/root/work/mly/oo/';OUT='/root/work/game/tex/ph/'
rd=lambda f:cv2.imread(f)[:,:,::-1].copy()
def rect(im,q,w,h):return cv2.warpPerspective(im,cv2.getPerspectiveTransform(np.float32(q),np.float32([(0,0),(w,0),(w,h),(0,h)])),(w,h),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC)
def tone(a,tg,mask=None,flat=0,ct=1.0):
    a=a.astype('f4');l=a if mask is None else a[mask];m=np.median(l.reshape(-1,3),0);g=np.array(tg)/m;a=a*g
    if flat:
        s=cv2.GaussianBlur(cv2.resize(a.mean(2),None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),(0,0),flat/8,borderType=cv2.BORDER_REFLECT);s=cv2.resize(s,(a.shape[1],a.shape[0]));a*=np.clip(np.mean(tg)/s,.72,1.5)[...,None]**.85
    t=np.array(tg);a=t+(a-t)*ct;return a.clip(0,255).astype('u1')
def clone(a,dst,src,flip=False,f=14):
    """dst=(x0,y0,x1,y1) заполняется участком, начинающимся в src=(x,y), с мягким краем."""
    x0,y0,x1,y1=dst;w,h=x1-x0,y1-y0;p=a[src[1]:src[1]+h,src[0]:src[0]+w].copy()
    if flip:p=p[:,::-1]
    m=np.zeros((h+2*f,w+2*f),'f4');m[f:-f,f:-f]=1;m=cv2.GaussianBlur(m,(0,0),f/2.5)[f:-f,f:-f];m=np.maximum(m,0)
    H,W=a.shape[:2]
    if x0<=0:m[:,:w//2]=np.maximum(m[:,:w//2],m[:,w//2][:,None])
    if x1>=W:m[:,w//2:]=np.maximum(m[:,w//2:],m[:,w//2][:,None])
    if y1>=H:m[h//2:]=np.maximum(m[h//2:],m[h//2][None])
    m=np.clip(m*2-1,0,1)[...,None] if 0 else m[...,None]
    a[y0:y1,x0:x1]=(a[y0:y1,x0:x1]*(1-m)+p*m).astype('u1')
save=lambda n,a:cv2.imwrite(f'{OUT}{n}.jpg',a[:,:,::-1],[cv2.IMWRITE_JPEG_QUALITY,90])
rot=lambda a:np.ascontiguousarray(a.transpose(1,0,2)[::-1]) # широкий фасад лежит боком: см. photo(), признак r
if __name__=='__main__':
    # старое здание с контрфорсами: 24,6 x 14,4 м
    im=rd(O+'kot52.jpg');W,H=2048,1024;a=rect(im,[(642,112),(1712,262),(1700,1101),(642,1122)],W,H)
    a=tone(a,(206,186,146));cv2.imwrite('/tmp/m0.jpg',a[:,:,::-1])
    im=rd(O+'kot36.jpg');s=rect(im,[(72,487),(1205,484),(1205,797),(72,797)],2048,1024);s=tone(s,(204,192,166),flat=300);cv2.imwrite('/tmp/s0.jpg',s[:,:,::-1])

    # здание: низ закрыт людьми и стульями
    r=a.copy();rows=(60,560)
    for x0,x1,sx,fl in((0,330,60,0),(320,640,100,1),(630,920,130,0),(910,1200,910,0),(1190,1420,130,1),(1410,1625,960,0)):
        clone(a,(x0,800,x1,1024),(sx,576),fl)
    clone(a,(600,455,930,815),(100,455));clone(a,(1262,455,1640,815),(20,455),1);clone(a,(0,480,50,680),(60,480))
    b=a[880:1024,1626:2048].astype('f4');yy,xx=np.mgrid[880:1024,1626:2048];k=((xx>1648)&(yy>905+np.abs(xx-1790)*.12)).astype('f4');k=cv2.GaussianBlur(k,(0,0),4)[...,None];a[880:1024,1626:2048]=(b*(1-k)+(b.mean(2,keepdims=True)*.16+8)*k).clip(0,255)
    but=r[520:800,712:890];cv2.imwrite('/tmp/m2.jpg',a[:,:,::-1])
    save('97',rot(cv2.resize(a,(1024,512),interpolation=cv2.INTER_AREA)))
    P=s.copy()
    def plain(x0,y0,x1,y1,sy):
        x=x0;n=0
        while x<x1:
            e=min(x+188,x1);clone_from(s,P,(x,y0,e,y1),(974,sy+(n*7)%20),n%2,e<x1);x=e-(12 if e<x1 else 0);n+=1
    def clone_from(a,P,d,src,fl,more=False):
        t=a.copy();h=d[3]-d[1];t2=P[src[1]:src[1]+h,src[0]:src[0]+d[2]-d[0]];Q=np.concatenate([a,np.zeros_like(a[:h])]);Q[-h:,:t2.shape[1]]=t2;clone(Q[:],d,(0,a.shape[0]),fl) if 0 else None
        m=np.ones((h,d[2]-d[0]),'f4');f=10;rx=np.arange(d[2]-d[0]);ry=np.arange(h)
        if d[0]>0:m*=np.clip(rx/f,0,1)[None]
        if d[2]<a.shape[1] and not more:m*=np.clip((d[2]-d[0]-rx)/f,0,1)[None]
        m*=np.clip(ry/f,0,1)[:,None];m=m[...,None];t2=t2[:,::-1] if fl else t2
        a[d[1]:d[3],d[0]:d[2]]=(a[d[1]:d[3],d[0]:d[2]]*(1-m)+t2*m).astype('u1')
    plain(0,540,905,880,440);plain(150,462,312,545,300)
    t=P[60:760,908:956];s[545:1024,905:958]=cv2.resize(t[300:779],(53,479)) if t.shape[0]>=779 else np.concatenate([t[200:],t[::-1]])[:479][:, np.clip(np.arange(53),0,47)]
    clone_from(s,P,(1080,780,1238,880),(1000,560),0);clone_from(s,P,(1895,790,1965,880),(1895,690),0);clone_from(s,P,(1960,780,2048,880),(1000,600),0)
    plain(0,878,2048,1024,600);s[877:883]=(s[877:883]*.72).astype('u1')
    cv2.imwrite('/tmp/s2.jpg',s[:,:,::-1]);save('98',rot(cv2.resize(s,(1024,512),interpolation=cv2.INTER_AREA)))
    # мелочи: контрфорс, шкаф для свитков, часы
    im=rd(O+'kot5.jpg');k=rect(im,[(457,768),(658,768),(663,1000),(462,1000)],512,512);k=k[:372,256:];k=np.concatenate([k[:,::-1],k],1);u=np.concatenate([k[232:372],k[232:372]])[:140].copy();c0,c1=128,384;q=cv2.resize(k[240:256,c0:c1],(c1-c0,16));q=np.concatenate([q,q[::-1]]*9);u[:,c0:c1]=q[:140];k[256:372,c0:c1]=q[:116];u[:,:14]=k[60:200,:14];u[:,-14:]=k[60:200,-14:];k[215:,:14]=k[58:215,:14];k[215:,-14:]=k[58:215,-14:];k=np.concatenate([k,u])[:512]
    im=rd(O+'kot52.jpg');c=rect(im,[(533,797),(628,797),(628,893),(533,893)],256,256)
    m=np.full((1024,512,3),180,'u1');m[:512]=k;m[512:768,:256]=tone(c,np.median(c.reshape(-1,3),0));m[512:1024,256:]=cv2.resize(but,(256,512))
    save('99',m);cv2.imwrite('/tmp/k2.jpg',m[:,:,::-1])
