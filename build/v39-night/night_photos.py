import json,subprocess,datetime as D,concurrent.futures as F
def q(b):
    u='https://graph.mapillary.com/images?fields=id,captured_at,computed_geometry,geometry,compass_angle,is_pano,creator&limit=1000&bbox='+','.join('%.4f'%v for v in b)
    try:return json.loads(subprocess.run(['curl','-s','-m','40',u],capture_output=True,text=True).stdout).get('data',[])
    except Exception as e:return []
B=[]
x=35.19
while x<35.26:
    y=31.755
    while y<31.80:B.append((x,y,x+.006,y+.006));y+=.006
    x+=.006
with F.ThreadPoolExecutor(8) as e:R=[i for r in e.map(q,B) for i in r]
N=[]
for i in R:
    t=D.datetime.fromtimestamp(i['captured_at']/1000,D.timezone.utc)+D.timedelta(hours=2)
    s=16.7+1.6*(1-abs(t.month-6.5)/5.5)*1.6
    if t.hour>=s+.9 or t.hour<5:N.append((str(t)[:16],i['id'],i['geometry']['coordinates'],round(i.get('compass_angle') or 0),i.get('is_pano'),(i.get('creator') or {}).get('username')))
print(len(R),len(N));json.dump(N,open('n.json','w'))
import collections
for k,v in collections.Counter((n[0][:10],n[5]) for n in N).most_common(25):print(k,v)
