import json,urllib.request,concurrent.futures as c,math,gzip,base64,sys
from PIL import Image,ImageDraw
D=json.loads(gzip.decompress(base64.b64decode(json.load(open('/root/work/game/data/city.z.json'))[3])))
r=D['rails'][0];P=[(r[i],r[i+1]) for i in range(0,len(r),2)];print(P[0],P[-1],len(P))
g=lambda u:json.load(urllib.request.urlopen(u,timeout=40))
pts=[];s=0;nx=0
for a,b in zip(P,P[1:]):
  l=math.dist(a,b);s+=l
  if s>=nx and (a[0]>-236 or a[0]<-1500): pts.append(a);nx=s+130
def q(p):
  lo=35.2278+p[0]/94600;la=31.7767-p[1]/110900;d=.00022
  try: return p,[x for x in g(f"https://graph.mapillary.com/images?bbox={lo-d},{la-d},{lo+d},{la+d}&fields=id,captured_at,is_pano,thumb_1024_url&limit=60")['data'] if not x.get('is_pano') and x['captured_at']>1.33e12]
  except Exception as e: return p,[]
R=list(c.ThreadPoolExecutor(8).map(q,pts));T=[]
for p,L in R:
  print([int(v) for v in p],len(L)); L.sort(key=lambda x:-x['captured_at']); T+=[(p,x) for x in L[::max(1,len(L)//3)][:3]]
def im(t):
  try:return Image.open(urllib.request.urlopen(t[1]['thumb_1024_url'],timeout=40)).convert('RGB')
  except Exception:return None
T=T[:25];I=list(c.ThreadPoolExecutor(10).map(im,T));o=Image.new('RGB',(2000,1500))
for i,(t,a) in enumerate(zip(T,I)):
  if a: a.thumbnail((400,300));ImageDraw.Draw(a).text((5,5),f"{int(t[0][0])},{int(t[0][1])} #{i}",fill=(255,0,0));o.paste(a,(i%5*400,i//5*300));print(i,t[1]['id'])
o.save('ref3.jpg')
