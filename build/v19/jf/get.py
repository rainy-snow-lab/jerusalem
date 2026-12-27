import json,urllib.request,concurrent.futures as c,time
R=json.load(open('/root/work/mly/jaffa_all.json'));H={'User-Agent':'street-research/1.0'}
F='id,computed_rotation,computed_geometry,computed_altitude,camera_parameters,camera_type,exif_orientation,width,height,sequence,captured_at,sfm_cluster,merge_cc,atomic_scale'
def f(r):
  for t in range(3):
    try:return json.load(urllib.request.urlopen(urllib.request.Request(f"https://graph.mapillary.com/{r['id']}?fields={F}",headers=H),timeout=30))
    except Exception as e:er=str(e)[:200];time.sleep(1)
  return {'id':r['id'],'er':er}
L=list(c.ThreadPoolExecutor(24).map(f,R));json.dump(L,open('meta.json','w'))
import collections
print(len(L),'ошибок',sum('er' in x for x in L));ok=[x for x in L if 'computed_rotation' in x];print('с поворотом',len(ok));print(ok[0] if ok else L[0]);cl=collections.Counter((x.get('sfm_cluster')or{}).get('id') for x in L);print(len(cl),cl.most_common(12));print(collections.Counter(tuple(round(v,3) for v in x.get('camera_parameters',[])) for x in ok).most_common(8));print(collections.Counter(x.get('merge_cc') for x in ok).most_common(8))
