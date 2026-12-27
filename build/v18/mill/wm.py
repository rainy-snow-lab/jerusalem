import hashlib,urllib.request,urllib.parse,sys,time,os
UA={'User-Agent':'Mozilla/5.0 (compatible; ref-fetch/1.0)'}
def get(n,out,w=960):
    if os.path.exists(out) and os.path.getsize(out)>5000: return 1
    n=n.replace(' ','_');h=hashlib.md5(n.encode()).hexdigest();q=urllib.parse.quote(n)
    u=f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}"
    try: d=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read();open(out,'wb').write(d);print('ok',out,len(d));return 1
    except Exception as e: print(out,e)
for i,n in enumerate(open(sys.argv[1]).read().strip().split('\n')): get(n,f'{sys.argv[2]}{i}.jpg');time.sleep(1.5)
