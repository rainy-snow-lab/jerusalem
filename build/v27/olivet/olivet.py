# Настоящие дома и дороги за смотровой площадкой (Overture Maps): /tmp/tr/plan.json -> game/data/olivet.json
import json
p=json.load(open('/tmp/tr/plan.json'));out={'b':[],'r':[]}
KEEP={4:'own',256:'tomb',1:'hotel',2:'hotel',262:'hotel',302:'chapel',335:'church',312:'church',313:'church'}
for i,(r,h,f,nm,c) in enumerate(p['b']):
    cx=sum(q[0] for q in r)/len(r);cz=sum(q[1] for q in r)/len(r)
    if (cx-1419)**2+(cz-97)**2>(480 if cz>200 else 400)**2 or cx<975: continue
    s=sum(r[k][0]*r[(k+1)%len(r)][1]-r[(k+1)%len(r)][0]*r[k][1] for k in range(len(r)))
    if abs(s)/2<14: continue
    out['b'].append([KEEP.get(i,''),[round(v*10) for q in r for v in q],1 if s>0 else -1,round(abs(s)/2)])
W={'residential':6.4,'tertiary':7,'unclassified':5,'service':5,'living_street':4.6,'footway':1.8,'steps':2,'path':1.6,'unknown':4}
for g,c,nm in p['r']:
    if max(q[1] for q in g)<-330 or max(q[0] for q in g)<1430 and max(q[1] for q in g)<330: continue
    out['r'].append([W.get(c,7),[v for q in g for v in q]])
json.dump(out,open('/root/work/game/data/olivet.json','w'),separators=(',',':'));print(len(out['b']),len(out['r']))
