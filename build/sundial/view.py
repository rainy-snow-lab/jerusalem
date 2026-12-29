# v.py out "u,v,d>u,v,d[:time]" ... виды в координатах фасада
import json,sys,subprocess,os
from PIL import Image
S=[]
for i,q in enumerate(sys.argv[2:]):
    q,_,T=q.partition(':');a,b=[[float(x) for x in p.split(',')] for p in q.split('>')]
    js="(async()=>{const {D,gy}=await import('./js/core.js');const {edgeFrame}=await import('./js/city.js');const B=D.bld[3736],F=edgeFrame(B[8],3,B[11]).F,y=D.jfac.get(3736003).spans.find(v=>v.a<46.7&&v.b>46.7).y;const p=F.p(46.7+%f,0,Math.max(6,%f)),g=gy(p[0],p[2]);m.x=p[0];m.z=p[2];m.y=g;s.at=F.p(46.7+%f,y+%f,%f);s.to=F.p(46.7+%f,y+%f,%f)})()"%(a[0],a[2],a[0],a[1],a[2],b[0],b[1],b[2])
    S.append({"n":f"v{i}","time":T or 'day',"t":2,"rel":0,"at":[0,0,0],"to":[0,0,0],"js":js})
P=[];n=len(S);W,H=os.environ.get('WH','1000,900').split(',')
for k in range(min(2,n)):
    json.dump(S[k::2],open(f'/tmp/v{k}.json','w'));P.append(subprocess.Popen(['timeout','110','node','/root/work/test/shot.mjs',f'/tmp/v{k}.json','/tmp/v_',W,H],env={**os.environ,'P':str(8151+k)},stdout=open(f'/tmp/v{k}.log','w'),stderr=subprocess.STDOUT))
for p in P:p.wait()
for k in range(len(P)):
    for l in open(f'/tmp/v{k}.log'):
        if any(w in l for w in('err','hader','timeout','rror')):print(l[:500].strip())
w,h=int(W),int(H);o=Image.new('RGB',(w*2,h*((n+1)//2)))
for i in range(n):o.paste(Image.open(f'/tmp/v_v{i}.jpg'),(i%2*w,i//2*h))
o.save(sys.argv[1],quality=90)
