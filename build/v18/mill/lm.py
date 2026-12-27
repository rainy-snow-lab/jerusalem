import sys;sys.path.insert(0,'/root/work/scripts')
from geo import *
import re
t=pq.read_table('building.parquet').to_pylist();n=h=f=0;O_=[]
for r in t:
    if r.get('height'):h+=1
    if r.get('num_floors'):f+=1
    if (r.get('names') or {}).get('primary'):
        g=P(W.loads(r['geometry']));c=g.centroid
        if not(-1600<c.x<960 and -1200<c.y<720):
            q=dict(r['names'].get('common') or []);O_.append((r.get('class'),q.get('en') or r['names']['primary'],round(c.x),round(c.y),round(g.area),r.get('height'),r.get('num_floors')))
print(len(t),h,f,len(O_))
K=re.compile('church|tower|abbey|monast|augusta|ascension|universit|hotel|museum|parliament|knesset|mosque|court|station|convent|tomb|shrine|center|centre|arena|stadium|hospital|cinema|begin|andrew|gethsem|nations|magdal|pater|dominus|flevit|arches|absalom|zechar|gallic|UN|govern|palace|gateway|bank|ministry|holy',re.I)
for o in sorted(O_,key=lambda o:-(o[5] or 0)):
    if K.search(o[1]) and (o[2]**2+o[3]**2)**.5<6500: print(*o,sep='|')
