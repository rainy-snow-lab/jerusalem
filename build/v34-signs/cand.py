# Распознанные Mapillary знаки -> столбы-кандидаты (cand.json)
from base import *
import math
M={'regulatory--stop--g7':'stop','regulatory--stop--g1':'stop','regulatory--stop--g8':'stop','regulatory--yield--g1':'yield','regulatory--no-entry--g1':'noentry','regulatory--road-closed-to-vehicles--g3':'closed','regulatory--no-parking--g1':'nopark','regulatory--no-parking--g2':'nopark','regulatory--no-parking--g4':'nopark','regulatory--no-stopping--g1':'nostop','regulatory--no-parking-or-no-stopping--g2':'nostop',
'regulatory--no-left-turn--g1':'noleft','regulatory--no-left-turn--g2':'noleft','regulatory--no-right-turn--g1':'noright','regulatory--no-right-turn--g2':'noright','regulatory--no-u-turn--g1':'nouturn','regulatory--no-u-turn--g3':'nouturn','regulatory--go-straight--g1':'straight','regulatory--turn-left--g1':'left','regulatory--turn-right--g1':'right','regulatory--turn-left-ahead--g1':'leftahead','regulatory--turn-right-ahead--g1':'rightahead',
'regulatory--go-straight-or-turn-right--g1':'sr','regulatory--go-straight-or-turn-left--g1':'sl','regulatory--keep-right--g1':'keepr','regulatory--keep-left--g1':'keepl','regulatory--pass-on-either-side--g1':'either','regulatory--roundabout--g1':'round','regulatory--one-way-straight--g1':'oneway','information--dead-end--g1':'deadend','information--pedestrians-crossing--g1':'cross',
'information--parking--g1':'park','information--parking--g2':'park','information--disabled-persons--g1':'dis','information--disabled-persons--g2':'dis','regulatory--trams-only--g1':'tram','regulatory--buses-only--g1':'tram','regulatory--maximum-speed-limit-30--g1':'s30','regulatory--maximum-speed-limit-40--g1':'s40','regulatory--maximum-speed-limit-70--g1':'s70','regulatory--height-limit--g1':'h45',
'regulatory--no-motorcycles--g1':'nomoto','regulatory--no-bicycles--g2':'nobike','regulatory--weight-limit--g1':'w35','regulatory--weight-limit--g4':'w35','warning--trams-crossing--g1':'wtram','warning--road-bump--g1':'bump','warning--children--g1':'kids','warning--children--g3':'kids','warning--road-narrows--g1':'narrow','warning--two-way-traffic--g1':'twoway','warning--traffic-signals--g1':'lights'}
R=[]
for f in json.load(open('feat2.json')):
    k=M.get(f['object_value'])
    if not k or f['aligned_direction'] is None: continue
    x,z=xy(*f['geometry']['coordinates'])
    if k=='h45' and abs(x+37)<15 and abs(z-61)<20:k='h435'
    if k=='s70' and x<-300: continue
    R.append((k,x,z,f['aligned_direction'],len(f['im']),int(f['last_seen_at'][:4])))
R.sort(key=lambda r:(-r[4],-r[5]))
ad=lambda a,b:abs((a-b+180)%360-180)
# один и тот же знак, распознанный дважды
U=[]
for r in R:
    if any(u[0]==r[0] and math.hypot(u[1]-r[1],u[2]-r[2])<7.5 and ad(u[3],r[3])<60 for u in U): continue
    U.append(r)
C=[]
for r in U:
    for c in C:
        if math.hypot(c['x']-r[1],c['z']-r[2])<2.6 and ad(c['f'],r[3])<50 and len(c['s'])<3: c['s'].append(r[0]);break
    else: C.append(dict(x=round(r[1],1),z=round(r[2],1),f=round(r[3]),s=[r[0]],n=r[4]))
print(len(R),len(U),len(C)); json.dump(C,open('cand.json','w'))
from boards import B,T
json.dump([dict(x=b[0],z=b[1],f=b[2],k=b[3],r=b[4],p=len(b)>5) for b in B],open('bcand.json','w'))
