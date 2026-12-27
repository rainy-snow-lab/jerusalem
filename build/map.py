import sys;sys.path.insert(0,'/root/work/scripts')
from geo import *
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1,S=map(float,sys.argv[1:6]);out=sys.argv[6];lab=sys.argv[7] if len(sys.argv)>7 else 'n'
im=Image.new('RGB',(int((x1-x0)*S),int((z1-z0)*S)),'#f4f0e8');d=ImageDraw.Draw(im)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
T=lambda c:[((x-x0)*S,(z-z0)*S) for x,z,*_ in c]
def poly(g,f,o=None):
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon':
            d.polygon(T(q.exterior.coords),fill=f,outline=o)
        elif 'Line' in q.geom_type: d.line(T(q.coords),fill=f,width=2)
box=G.box(x0,z0,x1,z1)
for r in L('land_use'):
    if r['g'].intersects(box) and r['class'] in('park','garden','pedestrian','plaza','cemetery','grass'): poly(r['g'],{'pedestrian':'#e0d0ff','plaza':'#e0d0ff'}.get(r['class'],'#cfe8c0'))
for i,r in enumerate(L('building')):
    if r['g'].intersects(box):
        poly(r['g'],'#d9b48a' if r['class']!='roof' else '#aac','#775533')
C={'pedestrian':'#c0f','steps':'red','footway':'#08f','light_rail':'black','residential':'#888','secondary':'#f80','tertiary':'#fa0','trunk':'#f40'}
txt=[]
for r in L('segment'):
    if r['g'].intersects(box):
        fl=[f for x in (r['road_flags'] or []) for f in x['values']]
        w=3 if 'is_tunnel' in fl else 1
        c=C.get(r['class'],'#aaa')
        d.line(T(r['g'].coords),fill=c,width=w)
        if lab!='n' and nm(r):
            p=r['g'].interpolate(.5,normalized=True); e=names(r); txt.append((p.x,p.y,(e.get('en') or e['_'])[:22]))
for r in L('infrastructure'):
    if r['class']in('city_wall','wall','retaining_wall') and r['g'].intersects(box): poly(r['g'],{'city_wall':'#060'}.get(r['class'],'#6a6'))
    if r['class']in('gate','bell_tower','minaret','platform') and r['g'].intersects(box):
        c=r['g'].centroid; X,Y=T([(c.x,c.y)])[0]; d.ellipse((X-3,Y-3,X+3,Y+3),fill='green'); txt.append((c.x,c.y,r['class'][:4]+(names(r).get('en')or nm(r) or '')[:18]))
if lab!='n':
    for r in L('building'):
        if nm(r) and r['g'].intersects(box): c=r['g'].centroid; e=names(r);txt.append((c.x,c.y,'#'+(e.get('en')or e['_'])[:22]))
seen=set()
for x,z,t in txt:
    k=(t,int(x//60),int(z//60))
    if k in seen: continue
    seen.add(k);X,Y=T([(x,z)])[0]; d.text((X,Y),t,fill='#003',font=F)
for gx in range(int(x0//100)*100,int(x1),100): d.line([((gx-x0)*S,0),((gx-x0)*S,8)],fill='blue');d.text(((gx-x0)*S,8),str(gx),fill='blue',font=F)
for gz in range(int(z0//100)*100,int(z1),100): d.line([(0,(gz-z0)*S),(8,(gz-z0)*S)],fill='blue');d.text((10,(gz-z0)*S),str(gz),fill='blue',font=F)
im.save(out)
