# Листы снимков участка: каждая ячейка подписана id, место, курс, дата
import json,math,time,sys,urllib.request,concurrent.futures as c,io,os
from PIL import Image,ImageDraw,ImageOps
A=json.load(open('idx.json'));H={'User-Agent':'street-research/1.0'};g=lambda x:(x.get('computed_geometry') or x['geometry'])['coordinates']
P=[]
CT=json.load(open('/root/work/game/data/city.json'))['rails'][0];CT=[(CT[i],CT[i+1]) for i in range(0,len(CT),2)]
def rd(X,Z):
  b=(1e9,0);s=0
  for a,e in zip(CT,CT[1:]):
    dx,dz=e[0]-a[0],e[1]-a[1];l=dx*dx+dz*dz or 1;t=min(1,max(0,((X-a[0])*dx+(Z-a[1])*dz)/l));b=min(b,(math.hypot(X-a[0]-dx*t,Z-a[1]-dz*t),s+t*l**.5));s+=l**.5
  return b
for x in A:
  if x['is_pano']:continue
  p=g(x);X=(p[0]-35.2278)*94600;Z=-(p[1]-31.7767)*110900
  if x['captured_at']/1000>1.53e9 and -1420<X<-290 and -1000<Z<-270 and rd(X,Z)[0]<16: P.append((X,Z,x.get('computed_compass_angle',x.get('compass_angle')),x))
# разрежаем: не ближе 22 м и 50 градусов
K=[]
P.sort(key=lambda t:-t[3]['captured_at'])
for q in P:
  if all(math.hypot(q[0]-k[0],q[1]-k[1])>20 or abs((q[2]-k[2]+180)%360-180)>55 for k in K):K.append(q)
K.sort(key=lambda t:rd(t[0],t[1])[1]);print(len(P),len(K))
def get(x,sz=1024):
  fn=f"t/{x['id']}.jpg"
  if not os.path.exists(fn):
    for t in range(3):
      try:
        d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{x['id']}?fields=thumb_{sz}_url",headers=H),timeout=30));open(fn,'wb').write(urllib.request.urlopen(d[f'thumb_{sz}_url'],timeout=40).read());break
      except Exception:time.sleep(1)
  return fn
F=list(c.ThreadPoolExecutor(16).map(lambda q:get(q[3]),K))
n=35;W,Hh=280,210
for s in range(0,len(K),n):
  o=Image.new('RGB',(7*W,5*Hh))
  for i,(q,f) in enumerate(zip(K[s:s+n],F[s:s+n])):
    try:im=ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'),(W-3,Hh-3))
    except Exception:continue
    ImageDraw.Draw(im).text((3,3),f"{s+i} {q[0]:.0f},{q[1]:.0f} k{q[2]:.0f} {time.strftime('%y-%m',time.gmtime(q[3]['captured_at']/1000))}",fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(i%7*W,i//7*Hh))
  o.save(f'/tmp/jaf{s//n}.jpg',quality=88)
json.dump([(q[0],q[1],q[2],q[3]['id'],q[3]['creator'].get('username')) for q in K],open('jaf.json','w'))
