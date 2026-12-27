import json,math,time,sys,urllib.request,concurrent.futures as c,os
from PIL import Image,ImageDraw,ImageOps
A=json.load(open('/root/work/mly/idx.json'));H={'User-Agent':'street-research/1.0'};g=lambda x:(x.get('computed_geometry') or x['geometry'])['coordinates']
x0,x1,z0,z1,sp,pan,out=*map(float,sys.argv[1:6]),int(sys.argv[6]),sys.argv[7]
P=[]
for x in A:
  if x['is_pano']!=bool(pan):continue
  p=g(x);X=(p[0]-35.2278)*94600;Z=-(p[1]-31.7767)*110900
  if x0<X<x1 and z0<Z<z1: P.append((X,Z,x.get('computed_compass_angle',x.get('compass_angle')) or 0,x))
P.sort(key=lambda t:-(t[3].get('quality_score') or 0));K=[]
for q in P:
  if all(math.hypot(q[0]-k[0],q[1]-k[1])>sp or abs((q[2]-k[2]+180)%360-180)>50 for k in K):K.append(q)
K=K[:35];K.sort(key=lambda t:(t[0]+t[1]));print(len(P),len(K))
def get(x,sz=1024):
  fn=f"/root/work/mill/t/{x['id']}.jpg"
  if not os.path.exists(fn):
    for t in range(3):
      try:
        d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{x['id']}?fields=thumb_{sz}_url",headers=H),timeout=30));open(fn,'wb').write(urllib.request.urlopen(d[f'thumb_{sz}_url'],timeout=40).read());break
      except Exception:time.sleep(1)
  return fn
F=list(c.ThreadPoolExecutor(16).map(lambda q:get(q[3]),K));W,Hh=340,255
o=Image.new('RGB',(6*W,6*Hh))
for i,(q,f) in enumerate(zip(K,F)):
    try:im=ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'),(W-3,Hh-3))
    except Exception:continue
    ImageDraw.Draw(im).text((3,3),f"{i} {q[0]:.0f},{q[1]:.0f} k{q[2]:.0f} {time.strftime('%y-%m',time.gmtime(q[3]['captured_at']/1000))}",fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(i%6*W,i//6*Hh))
o.save(out,quality=88);json.dump([(q[0],q[1],q[2],q[3]['id'],q[3]['creator'].get('username')) for q in K],open(out+'.json','w'))
