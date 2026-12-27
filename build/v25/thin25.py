# v25: придуманные дома тоньше 1,1 м становятся каменными стенами, узкие «хвосты» срезаются (после cut25.py)
import sys;sys.path.insert(0,'/root/work/opt');A=sys.argv;sys.argv=['x']
from cut25 import B,C,save
from shapely.geometry import Polygon,Point,LineString
shop={s[0] for s in C['shops']};w=[];t=[];sk=[]
for i,b in enumerate(B):
    if not b[1] or b[0]==7 or b[3]:continue
    r=b[8];n=len(r)//2;P=Polygon([(r[2*k]/10,r[2*k+1]/10) for k in range(n)])
    if not P.is_valid:continue
    o=P.buffer(-.55,join_style=2).buffer(.56,join_style=2,mitre_limit=2.5)
    if o.is_empty or (b[1]==15 and o.area<P.area*.25):
        b[1]=2.7 if i>=5230 else 5;b[2]=0;b[9]='0'*n;w.append(i);continue
    d=P.difference(o);L=max([g.length/2 for g in (getattr(d,'geoms',[d]))]+[0])
    if L<2.6 or i<5230:continue
    if i in shop:sk.append(i);continue
    Q=o.intersection(P);Q=max(getattr(Q,'geoms',[Q]),key=lambda g:g.area)
    if P.area<13 and i not in shop:b[1]=2.7;b[2]=0;b[9]='0'*n;w.append(i);continue
    if Q.area<P.area*.6 or Q.interiors or b[10]:sk.append((i,round(P.area),round(Q.area)));continue
    c=list(Q.simplify(.12).exterior.coords)[:-1]
    if P.exterior.is_ccw!=Polygon(c).exterior.is_ccw:c=c[::-1]
    E=[LineString([(r[2*k]/10,r[2*k+1]/10),(r[2*((k+1)%n)]/10,r[2*((k+1)%n)+1]/10)]) for k in range(n)];f=''
    for k in range(len(c)):
        a,q=c[k],c[(k+1)%len(c)];m=Point((a[0]+q[0])/2,(a[1]+q[1])/2);j=min(range(n),key=lambda j:E[j].distance(m));f+=b[9][j] if E[j].distance(m)<.2 else '0'
    b[8]=[round(v*10) for q in c for v in q];b[9]=f;t.append(i)
print('стены',len(w),w,'\nсрезаны хвосты',len(t),'пропуск',sk)
if 'go' in A:save('buildings',B)
