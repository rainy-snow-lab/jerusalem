# Улицы Старого города, пропавшие при первой сборке: участок с отметкой «ниже уровня» (проход под аркой) выбрасывал всю улицу целиком.
# Вход: исходный city.json и segment.parquet (Overture/OSM). Выход: out/city_src.json с недостающими улицами, врезанными в общую сеть.
import sys,json,math,collections;sys.path.insert(0,'/root/work/scripts')
from geo import *
C=json.load(open('/root/work/src12/data/city.json'));E=C['edges'];NM=[tuple(n) for n in C['names']];ND=[tuple(n) for n in C['nodes']]
import numpy as np
mount=G.Polygon([(C['mount'][i],C['mount'][i+1]) for i in range(0,len(C['mount']),2)])
line=lambda p:G.LineString([(p[i],p[i+1]) for i in range(0,len(p),2)])
oldE=[line(e[6]) for e in E if e[4] and len(e[6])>=4]
CW=[line(p) for p in C['cwall']]
# Старый город: выпуклая оболочка стен
OLD=G.Polygon([(-200,-268),(-17,21),(-17,430),(275,430),(275,418),(420,375),(545,215),(762,185),(762,116),(924,95),(924,69),(877,-399),(868,-470),(860,-782),(520,-782),(400,-690),(242,-550)])
KOT=G.box(528,-48,660,215);SKIP=('תעלת','נקבת','פיר וורן','מנהרת הכותל','מעלות המדרשה')
have=O.unary_union([line(e[6]).buffer(4) for e in E if len(e[6])>=4 and -300<e[6][0]<1100])
fl=lambda r:[(v,x.get('between')) for x in(r['road_flags']or[]) for v in x['values']]
def nameid(r):
    n=names(r)
    if not n.get('_'):return -1
    t=(n.get('he') or n['_'],n.get('en') or '',n.get('ar') or '',n.get('ru') or '')
    if t not in NM:NM.append(t)
    return NM.index(t)
def cut(g,a,b):return O.substring(g,a,b,normalized=True)
new=[]
for r in L('segment'):
    g=r['g']
    if r['subtype']!='road' or g.geom_type!='LineString' or g.length<6:continue
    c=g.interpolate(.5,normalized=True);k=r['class'];n=nm(r) or ''
    if k not in('residential','living_street','pedestrian','footway','steps','path','service'):continue
    if not OLD.contains(c) or mount.contains(c) or g.intersection(have).length>g.length*.35:continue
    if KOT.contains(c) and g.length<130:continue
    F=fl(r)
    if any(s in n for s in SKIP) and 'המדרשה' not in n:continue
    if 'is_under_construction' in [v for v,_ in F] or n=='גשר הלל / המוגרבים':continue
    if not n and any(v=='is_tunnel' and b is None for v,b in F) and g.length>35:continue
    T=[(b or [0,1]) for v,b in F if v in('is_tunnel','is_covered')];T.sort();P=[];t=0
    for a,b in T:
        if a-t>1e-6:P.append((t,a,0))
        P.append((max(a,t),b,2));t=max(t,b)
    if t<1-1e-6:P.append((t,1,0))
    hw={'pedestrian':2.0,'residential':2.1,'living_street':2.1,'service':1.9}.get(k,1.9 if 'סראיה' in n else 1.3);nid=nameid(r)
    for a,b,cv in P:
        if cv==2 and 'המדרשה' in n and (b-a)*g.length>40:cv=0
        q=cut(g,a,b)
        if q.geom_type!='LineString' or q.length<.6:continue
        cv=1 if 'הקצבים' in n else cv
        # часть улицы за стенами Храмовой горы не нужна
        q=q.difference(mount.buffer(.5)).intersection(OLD.buffer(6)) if 'שער' not in n else q;q=max(getattr(q,'geoms',[q]),key=lambda s:s.length)
        if q.length<2:continue
        new.append([q,k,hw,cv,nid,n])
print('добавлено участков',len(new),'длина',round(sum(q[0].length for q in new)));[print(round(q[0].length),q[1],q[3],q[5],[round(v) for v in (*q[0].coords[0],*q[0].coords[-1])]) for q in new]
key=lambda c:(round(c[0],1),round(c[1],1));ids={tuple(n):i for i,n in enumerate(ND)}
def nid(c):
    c=key(c)
    if c not in ids:ids[c]=len(ND);ND.append(c)
    return ids[c]
# концы и общие вершины: собираем все вершины, где новая улица касается сети
V=collections.Counter()
for e in E:
    for i in range(0,len(e[6]),2):V[key(e[6][i:i+2])]+=1
W2=collections.Counter()
for q in new:
    for c in q[0].coords:W2[key(c)]+=1
# врезаем старые рёбра
ns=0
for i in range(len(E)):
    p=E[i][6];cs=[key(p[j:j+2]) for j in range(0,len(p),2)];br=[j for j in range(1,len(cs)-1) if cs[j] in W2]
    if not br:continue
    ids_=[0]+br+[len(cs)-1];first=True
    for a,b in zip(ids_[:-1],ids_[1:]):
        part=cs[a:b+1];e=[nid(part[0]) if a else E[i][0],nid(part[-1]) if b<len(cs)-1 else E[i][1],*E[i][2:6],[v for c in part for v in c],E[i][7]]
        if first:keep=e;first=False
        else:E.append(e);ns+=1
    E[i]=keep
st=len(E);loose=0;ND0=set(V)
for q,k,hw,cv,ni,n in new:
    cs=[key(c) for c in q.coords];s=0
    for j in range(1,len(cs)):
        if j==len(cs)-1 or cs[j] in V or W2[cs[j]]>1:
            part=cs[s:j+1];s=j
            if line([v for c in part for v in c]).length<.4:continue
            E.append([nid(part[0]),nid(part[-1]),k,hw,1,cv,[v for c in part for v in c],ni])
    if k=='steps':C['steps'].append([hw,[v for c in cs for v in c]])
    if cv==1:C['vault'].append([n,hw,[v for c in cs for v in c]])
    if cv==0 and k in('residential','living_street','pedestrian'):
        l=q.length;t=9;s=1
        while t<l:
            a=q.interpolate(t);b=q.interpolate(min(t+1,l));dx,dz=b.x-a.x,b.y-a.y;m=math.hypot(dx,dz) or 1;o=hw-.25;C['lamps'].append([round(a.x-dz/m*o*s,1),round(a.y+dx/m*o*s,1),round(math.atan2(dz*s,-dx*s)+math.pi/2,2),1]);s=-s;t+=24
deg=collections.Counter(v for e in E for v in e[:2]);print('врезок',ns,'новых рёбер',len(E)-st,'висячих концов у новых',sum(deg[v]==1 for e in E[st:] for v in e[:2]))
C['names']=[list(n) for n in NM];C['nodes']=[list(n) for n in ND];json.dump(C,open('out/city_src.json','w'),ensure_ascii=False,separators=(',',':'))
