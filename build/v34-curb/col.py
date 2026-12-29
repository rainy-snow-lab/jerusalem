import json,urllib.request,concurrent.futures as c,time,base64,io,os,colorsys,sys
import numpy as np
from PIL import Image,ImageDraw
P=json.load(open('/root/w/mly/pick.json'));OUT='/root/w/mly/col.json';R=json.load(open(OUT)) if os.path.exists(OUT) else {}
def vi(b,i):
  r=s=0
  while 1:
    x=b[i];i+=1;r|=(x&127)<<s;s+=7
    if x<128:return r,i
def fields(b):
  i=0
  while i<len(b):
    k,i=vi(b,i)
    if k&7==2:
      n,i=vi(b,i);yield k>>3,b[i:i+n];i+=n
    elif k&7==0:
      n,i=vi(b,i);yield k>>3,n
    else:return
def polys(g):
  o=[];ext=4096
  for f,l in fields(base64.b64decode(g)):
    if f!=3:continue
    F=list(fields(l));ext=next((v for k,v in F if k==5),4096)
    for k,ft in F:
      if k!=2:continue
      for kk,gg in fields(ft):
        if kk!=4:continue
        i=0;x=y=0;r=[]
        while i<len(gg):
          cm,i=vi(gg,i)
          if cm&7==7:
            if len(r)>2:o.append(r)
            r=[];continue
          for _ in range(cm>>3):
            a,i=vi(gg,i);b,i=vi(gg,i);x+=(a>>1)^-(a&1);y+=(b>>1)^-(b&1);r.append((x/ext,y/ext))
  return o
def one(i):
  for k in range(3):
    try:
      r=json.load(urllib.request.urlopen(f'https://graph.mapillary.com/{i}?fields=thumb_2048_url,detections.value,detections.geometry',timeout=40))
      im=Image.open(io.BytesIO(urllib.request.urlopen(r['thumb_2048_url'],timeout=40).read())).convert('RGB');break
    except Exception as e:
      if k==2:return i,None
      time.sleep(1+k)
  w,h=im.size;a=np.asarray(im).astype(np.float32)/255;out={}
  ps=[p for d in r.get('detections',{}).get('data',[]) if d['value']=='construction--barrier--curb' for p in polys(d['geometry'])]
  flip=None
  for side in(0,1):
    m=Image.new('L',(w,h));dr=ImageDraw.Draw(m)
    for p in ps:
      ys=[q[1] for q in p];xs=[q[0] for q in p];cx=sum(xs)/len(xs)
      if (cx>.5)!=bool(side):continue
      dr.polygon([(q[0]*w,q[1]*h) for q in p],fill=1)
    m=np.asarray(m)>0;m[:int(h*.5)]=False;n=int(m.sum())
    if n<250:continue
    v=a[m];mx=v.max(1);mn=v.min(1);d=mx-mn+1e-6;sat=d/(mx+1e-6);rr,gg,bb=v.T
    hue=np.where(mx==rr,((gg-bb)/d)%6,np.where(mx==gg,(bb-rr)/d+2,(rr-gg)/d+4))*60
    ok=mx>.12
    red=ok&(sat>.33)&((hue<16)|(hue>335));yel=ok&(sat>.42)&(hue>32)&(hue<56)&(mx>.35);blu=ok&(sat>.33)&(hue>195)&(hue<235)
    wh=(mx>.55)&(sat<.18)
    out[side]=[n]+[round(float(q.sum()/n),3) for q in(red,yel,blu,wh)]
  return i,out
T=time.time();todo=[i for i in P if i not in R];print('todo',len(todo))
ex=c.ThreadPoolExecutor(24);fs=[]
lim=float(sys.argv[1])
def w(i):
  return one(i) if time.time()-T<lim else (i,0)
for i,o in ex.map(w,todo):
  if o!=0:R[i]=o
json.dump(R,open(OUT,'w'));print(len(R),sum(1 for v in R.values() if v),time.time()-T)
