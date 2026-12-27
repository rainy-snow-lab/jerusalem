import pyarrow.parquet as pq,shapely,shapely.wkb as W,json,sys
sys.path.insert(0,'/root/work/scripts')
from geo import xy
from PIL import Image,ImageDraw
B=(1000,-300,1720,560);S=2.6
im=Image.new('RGB',(int((B[2]-B[0])*S),int((B[3]-B[1])*S)),'white');d=ImageDraw.Draw(im)
P=lambda x,z:((x-B[0])*S,(z-B[1])*S)
box=shapely.box(*B);out={'b':[],'r':[]}
def loc(g):return shapely.transform(g,lambda a:__import__('numpy').array([xy(*p) for p in a]))
for t in('land_use','segment','building','infrastructure'):
  T=pq.read_table('/root/work/mill/'+t+'.parquet')
  bb=T['bbox'].combine_chunks()
  for r in T.to_pylist():
    b=r['bbox']
    if b['xmax']<35.2375 or b['xmin']>35.2475 or b['ymax']<31.7695 or b['ymin']>31.782: continue
    g=loc(W.loads(r['geometry']))
    if not g.intersects(box):continue
    nm=(r.get('names') or {}).get('primary') if r.get('names') else None
    if t=='building':
      ps=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
      for p in ps:
        d.polygon([P(*c) for c in p.exterior.coords],fill=(230,190,160),outline='black');c=p.centroid
        out['b'].append([[ [round(a,1) for a in q] for q in p.exterior.coords[:-1]],r.get('height'),r.get('num_floors'),nm,r.get('class')])
        d.text(P(c.x-4,c.y-4),str(len(out['b'])-1),fill='red')
    elif t=='segment' and r['subtype']=='road':
      d.line([P(*c) for c in g.coords],fill='blue' if r['class'] not in('footway','path','steps') else 'green',width=2)
      out['r'].append([[[round(a,1) for a in q] for q in g.coords],r['class'],nm]);c=g.interpolate(.5,normalized=True)
      if nm:d.text(P(c.x,c.y),r['class'][:4],fill='blue')
    else:
      if nm or r.get('class'):print(t,r.get('class'),nm,[round(v) for v in g.bounds])
json.dump(out,open('/tmp/tr/plan.json','w'),ensure_ascii=False)
d.rectangle([P(1413,62),P(1456,124)],outline='magenta',width=2)
im.save('/tmp/tr/plan.png')
for i,b in enumerate(out['b']):
  if b[1] or b[2] or b[3]:print(i,b[1:],len(b[0]))
for r in out['r']:print(r[1],r[2],r[0][:3],len(r[0]))
