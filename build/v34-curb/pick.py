import json,math,gzip,base64
from collections import defaultdict
D=json.loads(gzip.decompress(base64.b64decode(json.load(open('/root/w/game/data/city.z.json'))[3])))
A=json.load(open('/root/w/mly/all.json'));G=defaultdict(list)
for i in A:
  if i.get('is_pano') or i['captured_at']<1.4e12: continue
  g=(i.get('computed_geometry') or i['geometry'])['coordinates'];x=(g[0]-35.2278)*94600;z=(31.7767-g[1])*110900
  a=math.radians(i.get('computed_compass_angle') or i['compass_angle']);G[int(x//20),int(z//20)].append((x,z,math.sin(a),-math.cos(a),i['id'],i['captured_at']))
P={};n=0;tot=0
for k,e in enumerate(D['edges']):
  if e[4] or e[2] not in('primary','secondary','tertiary','residential','living_street','service'):continue
  p=e[6];s=0
  for a in range(0,len(p)-2,2):
    ax,az,bx,bz=p[a:a+4];l=math.hypot(bx-ax,bz-az)
    if l<.5:continue
    ux,uz=(bx-ax)/l,(bz-az)/l;t=0
    while t<l:
      cx,cz=ax+ux*t,az+uz*t;tot+=1
      for d in(1,-1):
        C=[q for i in(-1,0,1) for j in(-1,0,1) for q in G[int(cx//20)+i,int(cz//20)+j] if abs((q[0]-cx)*ux+(q[1]-cz)*uz)<5 and abs((q[0]-cx)*-uz+(q[1]-cz)*ux)<6 and (q[2]*ux+q[3]*uz)*d>.88]
        C.sort(key=lambda q:-q[5])
        for q in C[:2]:P.setdefault(q[4],[]).append((k,round(s+t,1),d))
      t+=10
    s+=l
print(len(P),tot);json.dump(P,open('/root/w/mly/pick.json','w'))
