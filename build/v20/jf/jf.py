# jf.py out "face@m:dist:off:h" ... : снимки фасадов, до 8, двумя процессами
import json,sys,subprocess,os
from PIL import Image
a=sys.argv[2:];S=[]
for i,q in enumerate(a):
    f,r=q.split('@');v=[float(x) for x in r.split(':')]+[None]*4;m,d,o,h=v[0],v[1] or 16,v[2] or 0,v[3] or 5
    js="(async()=>{const {D,gy}=await import('./js/core.js');const {edgeFrame}=await import('./js/city.js');const B=D.bld[%s],e=edgeFrame(B[8],%s,B[11]),F=e.F;const p=F.p(%f,0,%f),g=gy(p[0],p[2]),q=F.p(%f,0,.3),y=gy(q[0],q[2]);m.x=p[0];m.z=p[2];m.y=g;s.at=[p[0],g+2.2,p[2]];s.to=[q[0],y+%f,q[2]]})()"%(f.split('_')[0],f.split('_')[1],m+o,d,m,h)
    S.append({"n":f"j{i}","time":os.environ.get('T','day'),"t":2,"rel":0,"at":[0,0,0],"to":[0,0,0],"js":js})
P=[]
for k in range(2):
    json.dump(S[k::2],open(f'/tmp/jf{k}.json','w'))
    if S[k::2]:P.append(subprocess.Popen(['timeout','115','node','/root/work/test/shot.mjs',f'/tmp/jf{k}.json','/tmp/jf_','1000','620'],env={**os.environ,'P':str(8141+k)},stdout=open(f'/tmp/jf{k}.log','w'),stderr=subprocess.STDOUT,cwd='/root/work/test'))
for p in P:p.wait()
for k in range(len(P)):
    for l in open(f'/tmp/jf{k}.log'):
        if any(w in l for w in('err','shader','timeout','фасады','нет дома','Error',' ms')):print(l[:500].strip())
n=len(S);o=Image.new('RGB',(2000,620*((n+1)//2)))
for i in range(n):
    try:o.paste(Image.open(f'/tmp/jf_j{i}.jpg'),(i%2*1000,i//2*620))
    except Exception as e:print(e)
o.save(sys.argv[1],quality=86)
