# crops.py ключ N out.jpg [только в карте] : вырезки распознанных знаков со снимков Mapillary
import os,sys,json,base64,io,urllib.request,concurrent.futures as F,os
import mapbox_vector_tile as M
from PIL import Image,ImageDraw
from base import *
pat,N,out=sys.argv[1].split(','),int(sys.argv[2]),sys.argv[3]; A='https://graph.mapillary.com/'
def J(u):
    for t in range(3):
        try: return json.load(urllib.request.urlopen(A+u,timeout=40))
        except Exception as e: err=e
    return None
fe=[f for f in json.load(open('feat.json')) if any(p in f['object_value'] for p in pat) and -1600<xy(*f['geometry']['coordinates'])[0]<960 and -1200<xy(*f['geometry']['coordinates'])[1]<720]

MODE=os.environ.get('MODE')
BX=os.environ.get('BX')
if BX:
    X0,Z0,X1,Z1=map(float,BX.split(','));fe=[f for f in fe if X0<xy(*f['geometry']['coordinates'])[0]<X1 and Z0<xy(*f['geometry']['coordinates'])[1]<Z1]
if MODE=='types':
    k={};g=[]
    for f in sorted(fe,key=lambda f:f['last_seen_at'],reverse=True):
        v=f['object_value'];k[v]=k.get(v,0)+1
        if k[v]<=int(os.environ.get('K','2')): g.append(f)
    fe=g
if MODE=='dir':
    g=[]
    for f in sorted(fe,key=lambda f:f['last_seen_at'],reverse=True):
        x,z=xy(*f['geometry']['coordinates'])
        if all((x-a)**2+(z-b)**2>14**2 for a,b in g_) if (g_:=[xy(*q['geometry']['coordinates']) for q in g]) else True: g.append(f)
    fe=g[int(os.environ.get('OFF','0')):]
if 0: fe.sort(key=lambda f:f['last_seen_at'],reverse=True)
os.makedirs('im',exist_ok=True)
def one(f):
    r=J(f"{f['id']}?fields=images");
    if not r or 'images' not in r: return None
    best=None
    for im in r['images']['data'][:6]:
        d=J(f"{im['id']}/detections?fields=value,geometry")
        for q in (d or {}).get('data',[]):
            if q['value']!=f['object_value']: continue
            t=M.decode(base64.b64decode(q['geometry']));l=list(t.values())[0];e=l['extent'];c=l['features'][0]['geometry']['coordinates'];c=c[0] if isinstance(c[0][0],(list,tuple)) else c
            xs=[p[0]/e for p in c];ys=[1-p[1]/e for p in c];a=(max(xs)-min(xs))*(max(ys)-min(ys))
            if best is None or a>best[0]: best=(a,im['id'],min(xs),min(ys),max(xs),max(ys))
    if not best: return None
    p='im/%s.jpg'%best[1]
    if not os.path.exists(p):
        u=J(best[1]+'?fields=thumb_2048_url')
        if not u: return None
        import threading;t_=p+str(threading.get_ident())+str(os.getpid());open(t_,'wb').write(urllib.request.urlopen(u['thumb_2048_url'],timeout=60).read());os.replace(t_,p)
    im=Image.open(p).convert('RGB');w,h=im.size;_,_,a,b,c,d=best;cx,cy=(a+c)/2*w,(b+d)/2*h;s=max((c-a)*w,(d-b)*h)*float(os.environ.get('SC','.95'))+6; cy+=s*float(os.environ.get('DN','0'))
    k=im.crop((int(cx-s),int(cy-s),int(cx+s),int(cy+s))).resize((420,420),3);x,z=xy(*f['geometry']['coordinates']);ImageDraw.Draw(k).text((4,4),f"{x:.0f},{z:.0f} {f['object_value'].split('--')[1][:22]} {f['last_seen_at'][:4]}",fill=(255,0,0));return k
def safe(f):
    try: return one(f)
    except Exception as e: print(repr(e)[:90])
with F.ThreadPoolExecutor(10) as p: K=[k for k in p.map(safe,fe[:N]) if k]
c=5;S=Image.new('RGB',(420*c,420*((len(K)+c-1)//c)))
for i,k in enumerate(K): S.paste(k,(i%c*420,i//c*420))
S.save(out,quality=85);print(len(fe),len(K))
