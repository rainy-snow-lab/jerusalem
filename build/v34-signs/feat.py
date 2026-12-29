import json,urllib.request,concurrent.futures as F,sys,time
# сетка
X0,Z0,X1,Z1=35.2020,31.7630,35.2500,31.7920
S=.004
def get(b,d=0):
    u='https://graph.mapillary.com/map_features?bbox=%.5f,%.5f,%.5f,%.5f&fields=id,object_value,object_type,geometry,aligned_direction,first_seen_at,last_seen_at&limit=2000'%b
    for t in range(5):
        try: r=json.load(urllib.request.urlopen(u,timeout=60))['data'];break
        except Exception as e: time.sleep(1+t); r=None
    if r is None: print('fail',b); r=[]
    if len(r)>=1900 and d<4:
        x,z=(b[0]+b[2])/2,(b[1]+b[3])/2
        return sum((get(c,d+1) for c in [(b[0],b[1],x,z),(x,b[1],b[2],z),(b[0],z,x,b[3]),(x,z,b[2],b[3])]),[])
    return r
B=[];x=X0
while x<X1:
    z=Z0
    while z<Z1: B.append((x,z,x+S,z+S)); z+=S
    x+=S
R={}
with F.ThreadPoolExecutor(8) as p:
    for r in p.map(get,B):
        for q in r: R[q['id']]=q
json.dump(list(R.values()),open('feat.json','w'))
from collections import Counter
print(len(R)); 
for k,v in Counter(q['object_value'] for q in R.values()).most_common(): print(v,k)
