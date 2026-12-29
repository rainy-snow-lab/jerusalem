# лист снимков Mapillary у точек, смотрящих на площадь
import json,urllib.request,sys,math,io,concurrent.futures as F
from PIL import Image,ImageDraw
from osm import KX,KY,LON0,LAT0
Q={'safra':(-384,-403,60),'zion':(-775,-582,40),'cats':(-708,-356,40),'france':(-972,186,45),'davidka':(-1200,-885,45),'auster':(-1001,278,35),'hurva':(365,165,40),'batei':(428,260,40),'kotel':(580,40,70),'damas':(223,-575,35),'herod':(551,-707,40),'zahal':(-229,-233,45),'omar':(38,4,40),'rome':(-987,-403,40),'moon':(-851,-387,30),'moscow':(-560,-560,60)}
def get(u):
    for k in range(3):
        try:return urllib.request.urlopen(u,timeout=40).read()
        except Exception as e: er=e
    print(er);return None
def one(kv):
    n,(x,z,r)=kv;lon=lambda X:X/KX+LON0;lat=lambda Z:-Z/KY+LAT0
    b=get(f'https://graph.mapillary.com/images?fields=id,computed_geometry,geometry,captured_at,is_pano,compass_angle,thumb_1024_url,creator&bbox={lon(x-r):.5f},{lat(z+r):.5f},{lon(x+r):.5f},{lat(z-r):.5f}&limit=300')
    L=json.loads(b)['data'] if b else []
    C=[]
    for q in L:
        c=(q.get('computed_geometry') or q['geometry'])['coordinates'];X=(c[0]-LON0)*KX;Z=-(c[1]-LAT0)*KY;d=math.hypot(X-x,Z-z);a=math.degrees(math.atan2(x-X,-(z-Z)));df=abs((a-q.get('compass_angle',0)+180)%360-180)
        s=(0 if q.get('is_pano') else df/60)+(0 if d>8 else .7)-(q['captured_at']/3.15e10-2015-(-45))*0;C.append((s,q,X,Z))
    C.sort(key=lambda t:t[0]);pick=[]
    for c in C:
        if all(math.hypot(c[2]-p[2],c[3]-p[3])>12 for p in pick): pick.append(c)
        if len(pick)==4: break
    S=Image.new('RGB',(1280,960))
    for i,c in enumerate(pick):
        im=get(c[1]['thumb_1024_url'])
        if im:
            im=Image.open(io.BytesIO(im)).convert('RGB');im.thumbnail((640,480));ImageDraw.Draw(im).text((5,5),f"{n} {c[2]:.0f},{c[3]:.0f} a{c[1].get('compass_angle',0):.0f}",fill=(255,0,0));S.paste(im,(i%2*640,i//2*480))
    S.save(f'mp/{n}.jpg');return n,len(L)
with F.ThreadPoolExecutor(8) as E:
    for r in E.map(one,Q.items()): print(r)
