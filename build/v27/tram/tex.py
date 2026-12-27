# Атлас трамвая: нос (маска стекла в альфа-канале), ткань сидений, пол, наклейки, строки табло.
import numpy as np, math, json, sys
from PIL import Image, ImageDraw, ImageFont
R=np.random.default_rng(3)
W=1.325;NZ=1.55;PW=3.0;Y0,Y1=.10,3.06
bend=lambda y:1-.062*np.maximum(0,(y-1)/1.9)**1.5
TY=[.10,.30,.55,1.0,1.5,2.0,2.5,2.86,3.06];TZ=[3.72,3.90,3.95,3.90,3.70,3.36,2.90,2.48,2.20]
SS=2;w,h=1024*SS,512*SS
u=(np.arange(w)+.5)/w*2-1;y=Y1-(np.arange(h)+.5)/h*(Y1-Y0);U,Y=np.meshgrid(u,y)
a=np.abs(U)*np.pi/2;X=W*bend(Y)*np.sin(a)**(2/PW);Z=NZ+(np.interp(Y,TY,TZ)-NZ)*np.maximum(0,np.cos(a))**(2/PW)
im=np.zeros((h,w,4),np.uint8);im[...]=(178,182,185,255)
def fill(m,c,al=255):im[m]=(*c,al)
# чёрный щит лобового стекла: сверху широкий, снизу дуга
S=np.where(Y>1.05,1.06-.10*np.clip((Y-1.9)/1.0,0,1)**2,1.06*np.sqrt(np.clip(1-((1.05-Y)/.62)**2,0,1)))
S=np.where(Y>2.80,S*np.sqrt(np.clip(1-((Y-2.80)/.16)**2,0,1)),S)
front=Z>NZ+.45
fill((X<S)&front,(13,15,17))
g=(X<S-.05)&front&(Y>1.08)&(Y<2.80);fill(g,(16,22,24),90)
fill((X<S-.05)&front&(Y>2.50)&(Y<2.80)&((X>.78)|(Y>2.785)|(Y<2.515)),(9,10,11))
# боковое стекло кабины: каплей, до дуги
lim=S+.115
q=(Z>NZ+.10)&(Y>1.10+.0*Z)&(Y<2.74-.10*np.clip((Z-2.2),0,2))&~((X<lim)&front)
q&=~((Z>2.9)&(Y<1.10+.55*(Z-2.9)))
fill(q,(12,14,15));q2=q&(Z>NZ+.15)&(Y>1.15)&(Y<2.69-.10*np.clip((Z-2.2),0,2))&~((X<lim+.05)&front)&~((Z>2.85)&(Y<1.17+.55*(Z-2.85)));fill(q2,(16,22,24),90)
# швы кузова, нижняя губа
fill((np.abs(Y-.42)<.007),(96,100,103));fill(Y<.17,(30,32,34));fill((np.abs(Z-(NZ+.02))<.008),(90,94,96))
n=Image.fromarray(im).resize((1024,512),Image.LANCZOS)
# сжатие сохраняет цвет под полупрозрачным стеклом
A=Image.new('RGBA',(1024,1024),(20,22,24,255));A.paste(n,(0,0))
F='/root/work/bus/npm/fontsource-rubik-6.0.0/package/files/'
import os,glob,subprocess
def font(sz,wt=700,he=True):
    p='/tmp/rub-%s-%d.ttf'%('he' if he else 'la',wt)
    if not os.path.exists(p):
        from fontTools.ttLib import TTFont
        f=TTFont(F+'rubik-%s-%d-normal.woff2'%('hebrew' if he else 'latin',wt));f.flavor=None;f.save(p)
    return ImageFont.truetype(p,sz,layout_engine=ImageFont.Layout.BASIC)
isH=lambda c:'\u0590'<=c<='\u05ff'
def text(d,xy,s,sz,col,wt=700,anchor='m'):
    # видимый порядок: справа налево, числа и латиница остаются как есть
    import re
    if any(isH(c) for c in s):
        t=re.findall(r'[\u0590-\u05ff]+|[A-Za-z0-9/][A-Za-z0-9/ ]*[A-Za-z0-9/]|[A-Za-z0-9/]|[^\u0590-\u05ffA-Za-z0-9]',s)[::-1];s=''.join(p[::-1] if isH(p[0]) else p for p in t)
    runs=re.findall(r'[\u0590-\u05ff]+|[^\u0590-\u05ff]+',s);wd=sum(font(sz,wt,isH(r[0])).getlength(r) for r in runs);x=xy[0]-(wd/2 if anchor=='m' else wd if anchor=='r' else 0)
    for r in runs:f=font(sz,wt,isH(r[0]));d.text((x,xy[1]),r,font=f,fill=col,anchor='lm');x+=f.getlength(r)
    return wd
d=ImageDraw.Draw(A)
def cell(b,f):
    x,y,w,h=b;c=Image.new('RGBA',(w+8,h+8),(0,0,0,255));f(c,ImageDraw.Draw(c));A.paste(c,(x-4,y-4))
# ткань: тёмно-синяя с мелкими точками
def fab(c,d):
    N=np.zeros((128,128,3))+(34,52,84);N+=R.normal(0,3,(128,128,1));yy,xx=np.mgrid[:128,:128]
    for i,(dx,dy,col) in enumerate([(0,0,(120,146,186)),(8,8,(86,112,160))]):
        m=((xx+dx)%16-8)**2+((yy+dy)%16-8)**2<3.2;N[m]=col
    N*=(.93+.07*np.sin(xx*3.14159))[...,None];c.paste(Image.fromarray(np.clip(N,0,255).astype(np.uint8)))
cell((4,516,120,120),fab)
def flo(c,d):
    N=np.zeros((128,128,3))+(134,146,160);v=R.random((128,128));N[v<.16]=(108,120,136);N[v>.86]=(170,180,190);N[(v>.80)&(v<.82)]=(86,96,112);c.paste(Image.fromarray(N.astype(np.uint8)))
cell((132,516,120,120),flo)
def logo(c,d):
    d.rectangle([0,0,200,100],fill=(178,182,185,60));d.polygon([(26,70),(60,18),(66,40),(100,14),(78,72)],fill=(196,30,38,255));d.polygon([(40,76),(84,60),(96,76)],fill=(28,30,34,255));text(d,(140,58),'כפיר',36,(28,30,34,255),700)
cell((260,516,184,88),logo)
def num(c,d):d.rectangle([0,0,200,100],fill=(178,182,185,60));text(d,(48,24),'030 M1',20,(28,30,34,255),700)
cell((260,608,88,40),num)
def warn(c,d):
    d.rectangle([0,0,80,140],fill=(16,17,18));d.polygon([(34,8),(56,44),(12,44)],fill=(236,190,30));d.rectangle([32,20,36,34],fill=(16,17,18));d.rectangle([32,37,36,40],fill=(16,17,18))
    for k in(70,108):d.ellipse([18,k-16,50,k+16],outline=(214,40,40),width=5);d.line([24,k-10,44,k+10],fill=(214,40,40),width=5);d.rectangle([32,k-8,36,k+8],fill=(230,230,230))
cell((452,516,60,120),warn)
def scr(c,d):d.rectangle([0,0,80,100],fill=(22,24,26));d.rectangle([10,10,57,56],fill=(214,226,234));d.rectangle([14,14,53,24],fill=(232,186,40));d.rectangle([14,30,40,34],fill=(60,80,110));d.rectangle([14,40,46,44],fill=(60,80,110));d.ellipse([24,62,44,82],fill=(60,150,210))
cell((516,516,60,80),scr)
def btn(c,d):d.rectangle([0,0,50,50],fill=(24,26,28));d.ellipse([6,6,41,41],fill=(240,196,30));d.ellipse([13,13,34,34],fill=(90,200,90));
cell((580,516,40,40),btn)
ST=json.load(open('stops.json'))
def lmap(c,d):
    d.rectangle([0,0,400,60],fill=(236,238,240));d.line([24,30,374,30],fill=(200,32,40),width=5)
    for i,(k,e) in enumerate(ST):
        x=374-i*70;d.ellipse([x-6,24,x+6,36],fill=(255,255,255),outline=(200,32,40),width=3);text(d,(min(360,max(38,x)),14 if i%2 else 42),k,11,(30,34,40),700)
cell((628,516,390,40),lmap)
# точечные табло
def dots(b,s,sz,wt=700):
    x,y,w,h=b;k=2;c=Image.new('L',(w//k,h//k),0);dd=ImageDraw.Draw(c);wd=text(dd,(w//k/2,h//k/2),s,sz,255,wt)
    if wd>w//k-6:c=Image.new('L',(int(wd)+8,h//k),0);dd=ImageDraw.Draw(c);text(dd,(c.width/2,h//k/2),s,sz,255,wt);c=c.resize((w//k,h//k),Image.LANCZOS)
    m=np.asarray(c)>105;o=np.zeros((h,w,4),np.uint8);o[...]=(12,9,7,255)
    M=np.kron(m,np.array([[1,1],[1,1]]))>0;o[M[:h,:w]]=(255,138,24,255);A.paste(Image.fromarray(o),(x,y))
E='מחנה יהודה'
rows=[]
for i,(k,e) in enumerate(ST):rows.append(f'{k}   {e}')
rows+=['תחנה סופית   Last stop','כל הנוסעים מתבקשים לרדת','קו L1   הרכבת הקלה']
for i,s in enumerate(rows):dots((0,660+i*26,512,24),s,11)
for i,s in enumerate(['L1 '+ST[0][0],'L1 '+ST[-1][0]]):dots((512,660+i*42,512,40),s,18)
A.save('tram.png')
json.dump(rows,open('rows.json','w'),ensure_ascii=False)
A.save('/root/work/game/veh/tram.webp',quality=92,alpha_quality=100,exact=True,method=6)
v=Image.new('RGBA',A.size,(200,60,200,255));v.alpha_composite(A);v.convert('RGB').save('view.png')
