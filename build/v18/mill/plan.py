import sys;sys.path.insert(0,'/root/work/scripts')
import geo;from geo import *
import pyarrow.parquet as pq,shapely,json
from PIL import Image,ImageDraw
def LL(t):
    import pyarrow.parquet as pq
    rows=pq.read_table(f'/root/work/mill/{t}.parquet').to_pylist()
    return rows
x0,x1,z0,z1,s=map(float,sys.argv[1:6]);out=sys.argv[6]
im=Image.new('RGB',(int((x1-x0)*s),int((z1-z0)*s)),(240,238,230));d=ImageDraw.Draw(im);T=lambda P:[((x-x0)*s,(z-z0)*s) for x,z in P]
def G2(b):
    g=shapely.from_wkb(b);return shapely.transform(g,lambda a:__import__('numpy').array([xy(p[0],p[1]) for p in a]))
import shapely.geometry as SG
la1=31.7767-z0/110900;la0=31.7767-z1/110900;lo0=35.2278+x0/94600;lo1=35.2278+x1/94600
def sel(t):
    tb=pq.read_table(f'{t}.parquet');b=tb['bbox'].combine_chunks();import pyarrow.compute as pc
    m=pc.and_(pc.and_(pc.less(b.field('xmin'),lo1),pc.greater(b.field('xmax'),lo0)),pc.and_(pc.less(b.field('ymin'),la1),pc.greater(b.field('ymax'),la0)));return tb.filter(m).to_pylist()
P=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon']
for r in sel('land_use'):
    for p in P(G2(r['geometry'])):
        if p.area<3e5:d.polygon(T(p.exterior.coords),fill=(205,225,190),outline=(150,180,140));c=p.representative_point();d.text(T([(c.x,c.y)])[0],str(r['class'])+' '+str((r['names'] or {}).get('primary')),fill=(0,100,0))
for r in sel('segment'):
    g=G2(r['geometry'])
    if g.geom_type=='LineString':d.line(T(g.coords),fill={'steps':(200,60,60),'footway':(120,120,200),'pedestrian':(90,90,220)}.get(r['class'],(110,110,110)),width=int(1+s*(2 if r['class'] in('footway','steps','path') else 5)))
k=0
for r in sel('building'):
    for p in P(G2(r['geometry'])):
        d.polygon(T(p.exterior.coords),fill=(230,200,150),outline=(90,60,20));c=p.representative_point();d.text(T([(c.x-3,c.y-3)])[0],f"{(r['names'] or {}).get('primary') or ''} {r.get('num_floors') or ''} {r.get('height') or ''}",fill=(120,0,0))
for r in sel('infrastructure'):
    g=G2(r['geometry']);c=g.representative_point();n=(r['names'] or {}).get('primary')
    if g.geom_type=='LineString':d.line(T(g.coords),fill=(150,0,150),width=2)
    d.text(T([(c.x,c.y)])[0],f"{r['class']}"+(f" {n}" if n else ''),fill=(130,0,130))
im.save(out)
