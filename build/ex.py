import pyarrow.parquet as pq,collections,shapely.wkb as W,json
D='/root/work/osm/'
def L(n): return pq.read_table(D+n+'.parquet').to_pylist()
b=L('building');C=collections.Counter
nm=lambda r:(r.get('names') or {}).get('primary')
print(b[0].keys())
print(C(s['dataset'] for r in b for s in (r['sources'] or [])[:1]))
print('height',sum(r['height'] is not None for r in b),'floors',sum(r['num_floors'] is not None for r in b),C(r['class'] for r in b).most_common(25),C(r['roof_shape'] for r in b), C(r['facade_material'] for r in b))
def ll(r): c=W.loads(r['geometry']).centroid; return round(c.x,5),round(c.y,5)
for r in b:
  if nm(r): print(nm(r)[:40],(dict((r['names'].get('common') or [])).get('en') or '')[:40],ll(r),r['height'],r['num_floors'],end=' | ')
print()
i=L('infrastructure');print(C((r['subtype'],r['class']) for r in i))
l=L('land');print(C((r['subtype'],r['class']) for r in l))
l=L('land_use');print(C((r['subtype'],r['class']) for r in l))
s=L('segment');print(s[0].keys());print(C((r['subtype'],r['class']) for r in s));print(C(f for r in s for x in (r['road_flags'] or []) for f in x['values']))
print(C(json.dumps(x['value']) for r in s for x in (r['level_rules'] or [])))
p=L('place');print(p[0]);print(sum(r['confidence']>.6 for r in p))
