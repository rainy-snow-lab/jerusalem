import sys;sys.path.insert(0,'/root/work/scripts')
from geo import *;import collections
for r in L('segment'):
    if r['subtype']=='rail': print('RAIL',r['class'],nm(r),[f for x in(r['rail_flags'] or []) for f in x['values']],[x['value'] for x in(r['level_rules']or[])],round(r['g'].length),[tuple(map(round,r['g'].coords[0][:2])),tuple(map(round,r['g'].coords[-1][:2]))])
for r in L('segment'):
    fl=[f for x in (r['road_flags'] or []) for f in x['values']]
    if ('is_tunnel' in fl or 'is_covered' in fl) and r['class'] in('pedestrian','steps','footway','path') and -60<r['g'].centroid.x<700 and -600<r['g'].centroid.y<300: print(r['class'],nm(r),[x['value'] for x in(r['level_rules']or[])],[tuple(map(round,r['g'].coords[0][:2])),tuple(map(round,r['g'].coords[-1][:2]))],round(r['g'].length))
b=L('building')
for r in b:
    n=names(r); 
    if any(k in str(n) for k in('Clal','כלל','Tower','City Tower','Hurva','Rock','Aqsa','Damascus Gate','Generali','YMCA','Mill','טחנ','Holy Sep','Redeemer','Notre','Mamil','Tower of David',"Lions'",'Western Wall','Yehuda Market')): print(n.get('en')or n['_'],r['class'],r['height'],r['num_floors'],round(r['g'].area),[round(v) for v in r['g'].bounds],len(getattr(r['g'],'interiors',[])))
for r in b:
    if r['height'] or (r['num_floors'] or 0)>9: print((names(r).get('en')or nm(r)),r['height'],r['num_floors'],[round(v) for v in r['g'].centroid.coords[0]],end=';')
print()
for r in L('infrastructure'):
    if r['class'] in('city_wall','bell_tower','minaret','artwork','observation','fountain','platform'): print(r['class'],nm(r),r['height'],r['g'].geom_type,[round(v) for v in r['g'].bounds],round(r['g'].length))
print(collections.Counter(p['basic_category'] for p in L('place')).most_common(90))
