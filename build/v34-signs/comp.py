import json,urllib.request,concurrent.futures as F,math,collections
from base import *
fe=[f for f in json.load(open('feat.json')) if f['object_value'].split('--')[0] in('regulatory','warning','information','general') or 'direction-front' in f['object_value'] or f['object_value'] in('object--traffic-sign--front','object--traffic-sign--information-parking')]
fe=[f for f in fe if -1650<xy(*f['geometry']['coordinates'])[0]<960 and -1200<xy(*f['geometry']['coordinates'])[1]<720]
def J(u):
    for t in range(4):
        try:return json.load(urllib.request.urlopen('https://graph.mapillary.com/'+u,timeout=40))
        except Exception:pass
def one(f):
    r=J(f"{f['id']}?fields=images{{computed_compass_angle,computed_geometry,captured_at}}".replace('{','%7B').replace('}','%7D'))
    f['im']=[(i.get('computed_compass_angle'),(i.get('computed_geometry') or {}).get('coordinates')) for i in (r or {}).get('images',{}).get('data',[])]
    return f
with F.ThreadPoolExecutor(12) as p: R=list(p.map(one,fe))
json.dump(R,open('feat2.json','w'))
h=collections.Counter();h2=collections.Counter()
for f in R:
    A=[a for a,_ in f['im'] if a is not None]
    if not A or f['aligned_direction'] is None: continue
    m=math.degrees(math.atan2(sum(math.sin(math.radians(a)) for a in A),sum(math.cos(math.radians(a)) for a in A)))
    h[round((f['aligned_direction']-m)%360/45)%8*45]+=1; h2[round((-f['aligned_direction']-m)%360/45)%8*45]+=1
print(len(R),sum(1 for f in R if f['im']),sorted(h.items()),sorted(h2.items()))
