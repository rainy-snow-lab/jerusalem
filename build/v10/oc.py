import json,math,time,sys,urllib.request,concurrent.futures as c,os
from PIL import Image,ImageDraw,ImageOps
A=json.load(open('idx.json'));H={'User-Agent':'street-research/1.0'};g=lambda x:(x.get('computed_geometry') or x['geometry'])['coordinates']
B=[float(v) for v in sys.argv[2:6]];NM=sys.argv[1];MX=int(sys.argv[6]);P=[]
for x in A:
  p=g(x);X=(p[0]-35.2278)*94600;Z=-(p[1]-31.7767)*110900
  if B[0]<X<B[1] and B[2]<Z<B[3]: P.append((X,Z,x.get('computed_compass_angle',x.get('compass_angle')) or 0,x))
from collections import Counter
print(len(P),Counter((q[3]['creator'].get('username'),time.strftime('%Y',time.gmtime(q[3]['captured_at']/1000)),q[3]['is_pano']) for q in P))
P=[p for p in P if not p[3]['is_pano']];K=[];P.sort(key=lambda t:-t[3]['captured_at'])
for q in P:
  if all(math.hypot(q[0]-k[0],q[1]-k[1])>5 or abs((q[2]-k[2]+180)%360-180)>40 for k in K):K.append(q)
K.sort(key=lambda t:(round(t[0]/25),t[1]));K=K[::max(1,-(-len(K)//MX))];print(len(K))
def get(q):
  x=q[3];fn=f"t/{x['id']}.jpg"
  if not os.path.exists(fn):
    for t in range(3):
      try:
        d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{x['id']}?fields=thumb_1024_url",headers=H),timeout=30));open(fn,'wb').write(urllib.request.urlopen(d['thumb_1024_url'],timeout=40).read());break
      except Exception:time.sleep(1)
  return fn
F=list(c.ThreadPoolExecutor(16).map(get,K));W,Hh=280,210
for s in range(0,len(K),35):
  o=Image.new('RGB',(7*W,5*Hh))
  for i,(q,f) in enumerate(zip(K[s:s+35],F[s:s+35])):
    try:im=ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'),(W-3,Hh-3))
    except Exception:continue
    ImageDraw.Draw(im).text((3,3),f"{s+i} {q[0]:.0f},{q[1]:.0f} k{q[2]:.0f} {time.strftime('%y-%m',time.gmtime(q[3]['captured_at']/1000))}",fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(i%7*W,i//7*Hh))
  o.save(f'/tmp/{NM}{s//35}.jpg',quality=88)
json.dump([(q[0],q[1],q[2],q[3]['id'],q[3]['creator'].get('username')) for q in K],open(f'{NM}.json','w'))
