import pyarrow.parquet as pq,shapely.wkb as W,json,numpy as np
from shapely.geometry import LineString,Point
from shapely.strtree import STRtree
c=json.load(open('/root/work/game/data/city.json'))
T=pq.read_table('/mnt/project-files/jerusalem-walk/build/osm/segment.parquet').to_pylist();S=[];M=[]
for r in T:
    if r['subtype']!='road' or r['class'] not in('tertiary','secondary','primary','residential','unclassified','service','living_street','trunk'):continue
    g=W.loads(r['geometry']);co=[((x-35.2278)*94600,-(y-31.7767)*110900) for x,y in g.coords]
    one=0
    for a in r['access_restrictions'] or []:
        w=a.get('when') or {}
        if a['access_type']=='denied' and w.get('heading') and not w.get('mode') and not w.get('using') and not w.get('vehicle'):one=1 if w['heading']=='backward' else -1
    S.append(LineString(co));M.append((r['class'],one,any('roundabout' in (f['values'] or []) for f in r['road_flags'] or [])))
t=STRtree(S);out={};miss=0
for i,e in enumerate(c['edges']):
    if e[2] not in('tertiary','secondary','residential','service','living_street'):continue
    p=np.array(e[6]).reshape(-1,2);L=LineString(p);b=None
    for k in t.query(L.buffer(3)):
        if M[k][0]!=e[2]:continue
        s=S[k];q=[L.interpolate(f,normalized=True) for f in(.1,.3,.5,.7,.9)];d=np.mean([s.distance(x) for x in q])
        if b is None or d<b[0]:b=(d,k)
    if b is None or b[0]>2:miss+=1;continue
    s=S[b[1]];o=M[b[1]][1]
    if o:
        a,z=s.project(L.interpolate(.25,normalized=True)),s.project(L.interpolate(.75,normalized=True));out[i]=int(o*(1 if z>a else -1))
print(len(out),'miss',miss);json.dump(out,open('/root/work/game/data/oneway.json','w'),separators=(',',':'))
