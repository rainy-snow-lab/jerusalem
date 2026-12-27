import json,math,time,urllib.request,concurrent.futures as c,os
exec(open('ref.py').read().split('x0,x1')[0])
P=[]
for x in A:
  if x['is_pano']:continue
  p=g(x);X=(p[0]-35.2278)*94600;Z=-(p[1]-31.7767)*110900;d=math.hypot(X+343,Z-573)
  k=x.get('computed_compass_angle',x.get('compass_angle')) or 0;b=math.degrees(math.atan2(-343-X,-(573-Z)))%360
  if 20<d<650 and abs((k-b+180)%360-180)<30: P.append((X,Z,k,x,d))
P.sort(key=lambda t:-(t[3].get('quality_score') or 0));K=[]
for q in P:
  if all(math.hypot(q[0]-k[0],q[1]-k[1])>18 for k in K):K.append(q)
K=K[:48];K.sort(key=lambda t:t[4]);print(len(P),len(K))
exec('def get(x'+open('ref.py').read().split('def get(x')[1].split("W,Hh=")[0]);W,Hh=330,248
o=Image.new('RGB',(6*W,8*Hh))
for i,(q,f) in enumerate(zip(K,F)):
    try:im=ImageOps.fit(ImageOps.exif_transpose(Image.open(f)).convert('RGB'),(W-3,Hh-3))
    except Exception:continue
    ImageDraw.Draw(im).text((3,3),f"{i} {q[0]:.0f},{q[1]:.0f} d{q[4]:.0f}",fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));o.paste(im,(i%6*W,i//6*Hh))
o.save('/tmp/r3.jpg',quality=88);json.dump([(q[0],q[1],q[2],q[3]['id']) for q in K],open('/tmp/r3.json','w'))
