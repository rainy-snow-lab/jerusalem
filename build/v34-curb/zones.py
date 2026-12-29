"""Окраска поребриков: снимки Mapillary (col.json) + правила. Выход: curb.json [[x0,z0,x1,z1,сторона,цвет,полуширина дороги],...]; цвет 0 серый, 1 сине-белый, 2 красно-белый, 3 красно-жёлтый; сторона 1 = справа по ходу отрезка (x вправо, z вниз)."""
import json,math,gzip,base64,os
from collections import defaultdict,Counter
D=json.loads(gzip.decompress(base64.b64decode(json.load(open('/root/w/game/data/city.z.json'))[3])))
P=json.load(open('/root/w/mly/pick.json'));C=json.load(open('/root/w/mly/col.json'))
E=D['edges'];DR=('primary','secondary','tertiary','residential','living_street','service');ST=5.0
def at(e,s):
  p=e[6]
  for a in range(0,len(p)-2,2):
    l=math.hypot(p[a+2]-p[a],p[a+3]-p[a+1])
    if s<=l or a==len(p)-4:
      t=min(1,max(0,s/(l or 1)));return p[a]+(p[a+2]-p[a])*t,p[a+1]+(p[a+3]-p[a+1])*t,(p[a+2]-p[a])/(l or 1),(p[a+3]-p[a+1])/(l or 1)
    s-=l
ln=lambda e:sum(math.hypot(e[6][a+2]-e[6][a],e[6][a+3]-e[6][a+1]) for a in range(0,len(e[6])-2,2))
def cls(v):
  n,r,y,b,w=v
  if n<700:return None
  if y>.05 and r>.02:return 3
  if r>.018 and r>b:return 2
  if b>.09:return 1   # синеватые тени дают до .05
  if n>2500 and r<.004 and b<.01 and y<.01:return 0
  return None
V=defaultdict(Counter)
for i,l in P.items():
  o=C.get(i) or {}
  for sd,v in o.items():
    c=cls(v)
    if c is None:continue
    for k,s,d in l:
      side=(1 if sd=='1' else -1)*d
      for a in(5,10): V[k,side,int((s+d*a)//ST)][c]+=1 if c else .3   # серый часто значит «краска стёрта или в тени»
print('голоса',Counter(max(v,key=v.get) for v in V.values()))
K=[k for k,e in enumerate(E) if not e[4] and e[2] in DR]
deg=Counter(n for k in K for n in E[k][:2]);near=lambda L,x,z,r:any(abs(q[0]-x)<r and math.hypot(q[0]-x,q[1]-z)<r for q in L)
stops=[]  # остановка -> ближайшее ребро и сторона
for sx,sz in D['stops']:
  b=(1e9,)
  for k in K:
    e=E[k]
    if e[2]=='service' or min(abs(e[6][0]-sx),abs(e[6][-2]-sx))>250:continue
    for j in range(int(ln(e)//4)+1):
      x,z,ux,uz=at(e,j*4);d=math.hypot(x-sx,z-sz)
      if d<b[0]:b=(d,k,j*4,1 if (sx-x)*-uz+(sz-z)*ux>0 else -1)
  if b[0]<16:stops.append(b)
print('остановок',len(stops))
# знаки «Стоянка запрещена» и «Остановка запрещена» из Mapillary: 25 м поребрика за знаком и перед ним
NP=defaultdict(list);NF='/mnt/project-files/jerusalem-walk/build/v34-curb/in/noparking.json'
for sx,sz,*_ in json.load(open(NF)) if os.path.exists(NF) else []:
  b=(1e9,)
  for k in K:
    e=E[k]
    if min(abs(e[6][0]-sx),abs(e[6][-2]-sx))>250:continue
    for j in range(int(ln(e)//4)+1):
      x,z,ux,uz=at(e,j*4);d=math.hypot(x-sx,z-sz)
      if d<b[0]:b=(d,k,j*4,1 if (sx-x)*-uz+(sz-z)*ux>0 else -1)
  if b[0]<14:NP[b[1],b[3]].append(b[2])
print('знаков у дороги',sum(map(len,NP.values())))
# снимок на соседних метрах той же улицы: заполнение промежутков
nm=lambda e:e[7] if len(e)>7 else -1
out=[];cnt=Counter();src=Counter();L_=Counter()
streets=defaultdict(Counter)
for (k,s,j),v in V.items():streets[nm(E[k]),s][max(v,key=v.get)]+=1
h=lambda a:(math.sin(a*127.1+3.7)*43758.5453)%1
for k in K:
  e=E[k];L=ln(e);n=max(1,round(L/ST))
  for side in(1,-1):
    col=[]
    for j in range(n):
      s=(j+.5)*L/n;x,z,ux,uz=at(e,s);jj=int(s//ST);c=None;w='правило'
      if any(b[1]==k and b[3]==side and abs(b[2]-s)<11 for b in stops):c=3
      elif near(D['cross'],x,z,9) or e[2]!='service' and (s<8 and deg[e[0]]>2 or L-s<8 and deg[e[1]]>2):c=2
      if c is None and any(abs(q-s)<13 for q in NP[k,side]):c=2;w='знак'
      if c is None:
        t=Counter();own=0  # до 35 м в обе стороны, ближние голоса весомее
        for q in range(-6,7):
          for a,b in V.get((k,side,jj+q),{}).items():
            if a==3 and abs(q)>1:a=2
            t[a]+=b/(1+abs(q)*.6)
        if t:c=max(t,key=t.get);w='снимок'
      if c is None:
        st=streets.get((nm(e),side)) if nm(e)>=0 else None
        if st and sum(st.values())>=3:c=max(st,key=st.get);c=2 if c==3 else c;w='та же улица'
        elif e[2]=='tertiary' or e[2]=='secondary' or e[2]=='primary':c=2
        elif e[2]=='service':c=0
        else:c=(1 if h(nm(e)+side*.31)<.55 else 0) if x<-40 else (0 if h(nm(e)+side*.31)<.7 else 2)
      col.append(c);src[w]+=L/n;L_[c]+=L/n
    j=0
    while j<n:
      i=j
      while j<n and col[j]==col[i]:j+=1
      # отрезки по изломам улицы
      s0,s1=i*L/n,j*L/n;S=[s0];a=0
      for q in range(0,len(e[6])-2,2):
        a+=math.hypot(e[6][q+2]-e[6][q],e[6][q+3]-e[6][q+1])
        if s0+.5<a<s1-.5:S.append(a)
      S.append(s1)
      for u,v in zip(S,S[1:]):
        p=at(e,u);r=at(e,v);out.append([round(p[0],1),round(p[1],1),round(r[0],1),round(r[1],1),side,col[i],round(E[k][3],1)])
print('м по источнику',{k:round(v) for k,v in src.items()},'м по цвету',{k:round(v) for k,v in L_.items()},len(out))
json.dump(out,open('/root/w/curb.json','w'),separators=(',',':'));print(os.path.getsize('/root/w/curb.json'))
