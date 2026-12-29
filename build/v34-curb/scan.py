import json,urllib.request,concurrent.futures as c,time
def g(u,n=3):
  for k in range(n):
    try:return json.load(urllib.request.urlopen(u,timeout=40))
    except Exception as e:
      er=e;time.sleep(1+k*2)
  return {'data':[],'err':str(er)}
def tile(b):
  x0,z0,x1,z1=b
  r=g(f"https://graph.mapillary.com/images?bbox={35.2278+x0/94600},{31.7767-z1/110900},{35.2278+x1/94600},{31.7767-z0/110900}&fields=id,captured_at,is_pano,compass_angle,computed_compass_angle,computed_geometry,geometry,thumb_1024_url,sequence&limit=2000",2)
  if r.get('err') or len(r['data'])>=1990:
    if x1-x0>30:
      a,b_=(x0+x1)/2,(z0+z1)/2; o=[]
      for q in ((x0,z0,a,b_),(a,z0,x1,b_),(x0,b_,a,z1),(a,b_,x1,z1)):o+=tile(q)
      return o
    print('fail',b,r.get('err'))
  return r['data']
T=[(x,z,x+160,z+160) for x in range(-1600,960,160) for z in range(-1200,720,160)]
R={}
for L in c.ThreadPoolExecutor(10).map(tile,T):
  for i in L:R[i['id']]=i
json.dump(list(R.values()),open('/root/w/mly/all.json','w'));print(len(R),sum(1 for i in R.values() if i.get('is_pano')))
