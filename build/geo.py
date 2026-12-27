import pyarrow.parquet as pq,shapely.wkb as W,shapely.ops as O,math,shapely.geometry as G
D='/root/work/osm/'
LON0,LAT0=35.2278,31.7767
KX=111320*math.cos(math.radians(LAT0))*1.00112; KY=110870
def P(g): return O.transform(lambda x,y,z=None:((x-LON0)*KX,-(y-LAT0)*KY),g)
def xy(lon,lat): return ((lon-LON0)*KX,-(lat-LAT0)*KY)
def ll(x,z): return (x/KX+LON0,-z/KY+LAT0)
def L(n):
    r=pq.read_table(D+n+'.parquet').to_pylist()
    for q in r: q['g']=P(W.loads(q['geometry'])); del q['geometry']
    return r
def nm(r): return (r.get('names') or {}).get('primary')
def names(r): 
    n=r.get('names') or {}; d=dict(n.get('common') or []); d['_']=n.get('primary'); return d
