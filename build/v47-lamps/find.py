import json,urllib.request,concurrent.futures as F
B=[(35.202+i*.004,31.763+j*.004,35.206+i*.004,31.767+j*.004) for i in range(9) for j in range(6)]
def g(b):
    for t in range(4):
        try:return json.load(urllib.request.urlopen('https://graph.mapillary.com/map_features?bbox=%.5f,%.5f,%.5f,%.5f&fields=id,object_value,geometry,last_seen_at&object_values=object--street-light,object--manhole&limit=2000'%b,timeout=60))['data']
        except Exception as e:print(e)
    return []
R={}
for r in F.ThreadPoolExecutor(8).map(g,B):
    for q in r:R[q['id']]=q
json.dump(list(R.values()),open('feat.json','w'));print(len(R))
