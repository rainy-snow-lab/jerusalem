import gzip,json,sys,urllib.request,os
from concurrent.futures import ThreadPoolExecutor
P=json.load(gzip.open('paths.gz'))
def d(k):
    u=[x for x in P if x.startswith(k)]
    if not u: return k+' none'
    f='g/'+k+'.glb'
    if not os.path.exists(f):
        urllib.request.urlretrieve('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+P[u[0]],f)
    return k,os.path.getsize(f)//1000
print(list(ThreadPoolExecutor(8).map(d,sys.argv[1:])))
