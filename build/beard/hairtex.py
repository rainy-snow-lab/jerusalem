"""Картинка волосков бороды, общая для всех фигур: python3 hairtex.py игра
R яркость волоска, G его случайное число (седина), A непрозрачность. Вниз по картинке от корня к кончику.
Столбцы по 128 точек: 0-2 густая волнистая прядь, 3 рыхлая, 4 отдельные волоски, 5 плотная основа, 6-7 короткие пучки (по 4 друг под другом)."""
import sys,numpy as np
from PIL import Image
W=1024;S=2;K=W*S;C=128*S
R=np.random.default_rng(11)
al=np.zeros((K,K),np.float32);br=np.full((K,K),.5,np.float32);idc=np.full((K,K),.5,np.float32)
def strand(x,y,r,g,q,x0,x1):
    """x,r по строкам y; рисуется поверх прежних"""
    for d in range(int(-np.ceil(r.max())-1),int(np.ceil(r.max()))+2):
        c=np.floor(x).astype(int)+d;cv=np.clip(r+.5-np.abs(c+.5-x),0,1);ok=(c>=x0+2)&(c<x1-2)&(cv>0);j,i,v=y[ok],c[ok],cv[ok]
        e=(c[ok]+.5-x[ok])/np.maximum(r[ok],.6);s=g[ok]*(1-.22*e*e) # волосок круглый: края темнее
        br[j,i]=br[j,i]*(1-v)+s*v;idc[j,i]=idc[j,i]*(1-v)+q*v;al[j,i]=np.maximum(al[j,i],v)
def lock(col,n,spread,wave,conv,wd,tip=(.62,1.0),root=.0,y0=0,h=K,lay=.45,bendy=.10,even=0):
    x0=col*C;w1=R.uniform(0,6.28);tone=R.uniform(.66,1.18,24);lam=R.uniform(1.3,1.9)
    for k in range(n):
        z=k/n;off=(R.uniform(-1,1) if even else np.clip(R.normal()*.5,-1,1))*spread;st=R.uniform(0,root)*h;en=h*min(.992,R.uniform(*tip)*(1-.10*abs(off)/max(spread,.01)))
        y=np.arange(int(st),int(en));t=y/h;tt=np.clip((y-st)/(en-st),0,1)
        ph=w1+R.normal()*.55;a=wave*(.55+.75*R.random());fr=lam*(1+R.normal()*.08)
        x=.5+off*(.62+.38*np.sin(np.minimum(1,t*2.2)*1.57))*(1-conv*tt**1.7)+a*np.sin(6.283*fr*t+ph)*np.minimum(1,t*2.5)+.35*a*np.sin(6.283*fr*2.7*t+ph*3)+R.normal()*bendy*tt**2.2*.5
        r=wd*S*(.7+.6*R.random())*(1-.72*tt**2.5)*np.minimum(1,.75+tt*4)
        g=(1-lay+lay*z)*(.60+.56*R.random()+(.25 if R.random()<.08 else 0))*tone[int((off/spread+1)*11.9)]*np.ones(len(y))*(1+.05*np.sin(t*40+ph))
        strand(x0+x*C,(y+y0).astype(int),np.maximum(r,.35),g.astype(np.float32),R.random(),x0,x0+C)
for c in range(3):lock(c,150,.30,[.035,.060,.045][c],[.45,.55,.35][c],1.05,bendy=.12)
lock(3,46,.36,.050,.25,.95,bendy=.20);lock(4,9,.34,.070,.0,.85,tip=(.75,1),bendy=.25)
lock(5,330,.46,.030,.06,1.15,tip=(.60,1.0),bendy=.05)
for c in(6,7):
    for r in range(4):lock(c,[64,50,56,38][r],.43,.030,-.04,1.05,tip=(.55,1.0),root=.48,y0=r*K//4,h=K//4,lay=.35,bendy=.22,even=1)
d=lambda a:a.reshape(W,S,W,S).mean((1,3))
A=d(al);w=np.maximum(al,1e-4);B=d(br*w)/d(w);G=d(idc*w)/d(w)
# под прозрачным цвет соседних волосков: на дальних уровнях картинки не будет тёмной каймы
from scipy.ndimage import distance_transform_edt
ix=distance_transform_edt(A<.25,return_distances=False,return_indices=True);B=B[tuple(ix)];G=G[tuple(ix)]
im=np.stack([np.clip(B,0,1.2)/1.2,G,B*0+.5,A],-1);im=Image.fromarray((im*255+.5).astype('u1'),'RGBA')
O=sys.argv[1]+'/people/';im.save(O+'beard.webp',quality=82,alpha_quality=85,method=6,exact=True)
im.resize((512,512),Image.BOX).save(O+'beard_m.webp',quality=82,alpha_quality=85,method=6,exact=True)
import os;print([os.path.getsize(O+f) for f in('beard.webp','beard_m.webp')],'яркость',float((B*A).sum()/A.sum()))
if len(sys.argv)>2:bg=Image.new('RGBA',im.size,(120,140,160,255));q=np.array(im);q[...,1]=q[...,2]=q[...,0];bg.alpha_composite(Image.fromarray(q));bg.convert('RGB').save(sys.argv[2])
