# замыкает свободные концы дворовых стен: dump.json (ev.mjs + dump.js) -> infill.json {infill, posts}
import json,math
from collections import defaultdict
D=json.load(open('/tmp/dump.json'));I=D['infill'][:485];sk=set(D['skip'])
segs=[]
for r in D['bld']:
    if r and r[2]==0:
        p=r[6];n=len(p)//2
        for i in range(n):j=(i+1)%n;segs.append((p[2*i]/10,p[2*i+1]/10,p[2*j]/10,p[2*j+1]/10,'b',-1))
for w in D['cwall']:
    for i in range(0,len(w)-2,2):segs.append((*w[i:i+4],'w',-1))
for r in D['runs']:segs.append((*r[:4],'r',-1))
inf=[(*p[j:j+4],'i',i,j,h) for i,(h,p) in enumerate(I) for j in range(0,len(p)-2,2) if i*100+j not in sk]
G=defaultdict(list)
def add(s,o):
    n=int(math.hypot(s[2]-s[0],s[3]-s[1])/2)+1
    for q in {(int((s[0]+(s[2]-s[0])*t/n)//8),int((s[1]+(s[3]-s[1])*t/n)//8)) for t in range(n+1)}:G[q].append(o)
for s in segs+inf:add(s,s)
E=defaultdict(list)
for ty,hw,_,_,p in D['edges']:
    for j in range(0,len(p)-2,2):
        s=p[j:j+4]+[hw];n=int(math.hypot(s[2]-s[0],s[3]-s[1])/2)+1
        for q in {(int((s[0]+(s[2]-s[0])*t/n)//8),int((s[1]+(s[3]-s[1])*t/n)//8)) for t in range(n+1)}:E[q].append(s)
def near(g,x,z):
    X,Z=int(x//8),int(z//8);return {id(o):o for a in(-1,0,1) for b in(-1,0,1) for o in g[X+a,Z+b]}.values()
def cp(s,x,z):
    a,b,c,d=s[:4];dx,dz=c-a,d-b;t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz or 1)));px,pz=a+dx*t,b+dz*t;return math.hypot(x-px,z-pz),px,pz
def cross(a,b,s):
    d=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);c,e=s[:2],s[2:4]
    return d(a,b,c)*d(a,b,e)<0 and d(c,e,a)*d(c,e,b)<0
def clear(x,z):return min([cp(s,x,z)[0]-s[4] for s in near(E,x,z)]+[9])
new=[];posts=[];rem=[];st=defaultdict(int)
for s in inf:
    l=math.hypot(s[2]-s[0],s[3]-s[1])
    for e in(0,1):
        x,z=s[2*e:2*e+2];u=((s[2]-s[0])/(l or 1)*(1 if e else -1),(s[3]-s[1])/(l or 1)*(1 if e else -1));c=[]
        N=[q for q in near(G,x,z) if q is not s]
        if not N or min(cp(q,x,z)[0] for q in N)<=.45:continue
        c0=clear(x,z)
        for q in N:
            if q[5]==s[5]:continue
            n=max(1,int(math.hypot(q[2]-q[0],q[3]-q[1])/.5));P=[cp(q,x,z)[1:]]+[(q[0]+(q[2]-q[0])*t/n,q[1]+(q[3]-q[1])*t/n) for t in range(n+1)]
            for px,pz in P:
                d=math.hypot(px-x,pz-z)
                if d>8 or d<.05:continue
                f=((px-x)*u[0]+(pz-z)*u[1])/d
                if f<-.75 and d>1:continue
                c.append((d*(1.25-.25*f),px,pz))
        c.sort();ok=None
        for w,px,pz in c[:60]:
            a=(x,z);b=(px,pz);d=math.hypot(px-x,pz-z)
            if any(cross(a,b,q) for q in near(E,x,z)):continue
            m=[clear(x+(px-x)*t/4,z+(pz-z)*t/4) for t in(1,2,3,4)]
            if d>1.2 and min(m)<min(.1,c0-.15):continue
            a2=(x+(px-x)*.03,z+(pz-z)*.03);b2=(x+(px-x)*.97,z+(pz-z)*.97)
            if any(cross(a2,b2,q) for q in N if q[5]!=s[5]):continue
            ok=(px,pz,d);break
        if ok:st['дотянуто']+=1;new.append([s[7],[round(x,2),round(z,2),round(ok[0],2),round(ok[1],2)],s[5]]);add((x,z,ok[0],ok[1]),(x,z,ok[0],ok[1],'i',s[5]))
        else:
            st['столб']+=1;posts.append([round(x,2),round(z,2),round(math.atan2(s[3]-s[1],s[2]-s[0]),3),s[7],s[5]]);print('столб',s[5],e,round(x,1),round(z,1),'c0',round(c0,2),[round(q,1) for q in(c[0] if c else ())])
print(dict(st),'длины',sorted(round(math.hypot(n[1][2]-n[1][0],n[1][3]-n[1][1]),1) for n in new))
json.dump({'infill':I+new,'posts':posts},open('/tmp/infill.json','w'))
