import pickle,json,urllib.request,concurrent.futures as c,os,time
C=pickle.load(open('C.pkl','rb'));I=json.load(open('/root/work/mly/idx.json'));by={}
for x in I:by.setdefault((x['sequence'],round(x['captured_at']/1000,1)),[]).append(x['id'])
need=set();n=0
for q in C:
  if not q.get('fix'):continue
  for s in q['S'].values():
    if s['id']:continue
    n+=1
    for d in(0,.1,-.1):
      k=(s['seq'],round(round(s['t'],1)+d,1))
      if k in by:s['id']=by[k][0];need.add(s['id']);break
print('без id',n,'нашлось',len(need));pickle.dump(C,open('C.pkl','wb'));H={'User-Agent':'street-research/1.0'}
def im(i):
  if os.path.exists(f'im/{i}.jpg'):return 0
  for t in range(3):
    try:
      u=json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{i}?fields=thumb_2048_url",headers=H),timeout=30))['thumb_2048_url'];open(f'im/{i}.jpg','wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read());return 0
    except Exception as e:er=e;time.sleep(1)
  return 1
print('ошибок',sum(c.ThreadPoolExecutor(24).map(im,need)))
