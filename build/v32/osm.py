import pyarrow.parquet as pq,shapely.wkb as W,shapely.ops as O,math,shapely.geometry as G,json
D='/mnt/project-files/jerusalem-walk/build/osm/';LON0,LAT0=35.2278,31.7767
KX=111320*math.cos(math.radians(LAT0))*1.00112;KY=110870
def P(g): return O.transform(lambda x,y,z=None:((x-LON0)*KX,-(y-LAT0)*KY),g)
box=G.box(-1600,-1200,960,720)
def L(n):
    r=pq.read_table(D+n+'.parquet').to_pylist();o=[]
    for q in r:
        g=P(W.loads(q['geometry']))
        if g.intersects(box): q['g']=g;del q['geometry'];o.append(q)
    return o
nm=lambda r:(r.get('names') or {}).get('primary')
