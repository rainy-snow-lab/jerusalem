import json,urllib.request,concurrent.futures as c,time,os,sys
L=json.load(open('meta.json'));H={'User-Agent':'street-research/1.0'};T0=time.time()
def g(u,fn):
  if os.path.exists(fn) and os.path.getsize(fn):return 0
  for t in range(3):
    try:
      d=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read();open(fn+'.p','wb').write(d);os.rename(fn+'.p',fn);return 0
    except Exception as e:er=e;time.sleep(1)
  return str(er)[:80]
if sys.argv[1]=='c':
  U={x['sfm_cluster']['id']:x['sfm_cluster']['url'] for x in L if (x.get('sfm_cluster')or{}).get('url')};r=list(c.ThreadPoolExecutor(24).map(lambda k:g(U[k],f'cl/{k}'),U));print(len(U),[x for x in r if x][:5])
else:
  def im(x):
    if os.path.exists(f"im/{x['id']}.jpg"):return 0
    try:
      u=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{x['id']}?fields=thumb_2048_url",headers=H),timeout=30))['thumb_2048_url'];return g(u,f"im/{x['id']}.jpg")
    except Exception as e:return str(e)[:80]
  r=list(c.ThreadPoolExecutor(32).map(im,L));print(len(L),'ошибок',sum(1 for x in r if x),[x for x in r if x][:3])
print(time.time()-T0)
