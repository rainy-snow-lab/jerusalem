from base import *
from collections import Counter
F=json.load(open('feat.json'));c=jz('data/city.z.json')
E=[e for e in c['edges'] if e[2] in('secondary','tertiary','residential','living_street','service') and not e[4]]
import numpy as np
S=[];I=[]
for i,e in enumerate(c['edges']):
    if e not in E: continue
    p=e[6]
    for j in range(0,len(p)-2,2): S.append(p[j:j+4]);I.append(i)
S=np.array(S);I=np.array(I)
def near(x,z):
    a=S[:,:2];d=S[:,2:]-a;l=(d**2).sum(1)+1e-9;t=np.clip(((x-a[:,0])*d[:,0]+(z-a[:,1])*d[:,1])/l,0,1)
    q=a+d*t[:,None];r=np.hypot(q[:,0]-x,q[:,1]-z);k=r.argmin();return r[k],I[k],d[k]/l[k]**.5
R=[]
for f in F:
    v=f['object_value']
    if not v.split('--')[0] in('regulatory','warning','information','complementary','general') and 'crosswalk' not in v and 'stop-line' not in v and 'arrow' not in v and 'traffic-light' not in v and v!='information--parking--g1' and 'traffic-sign' not in v: continue
    x,z=xy(*f['geometry']['coordinates'])
    if not(-1600<x<960 and -1200<z<720): continue
    d,i,u=near(x,z)
    R.append((v,round(x,1),round(z,1),round(d,1),int(i),f.get('aligned_direction'),f['last_seen_at'][:4],c['edges'][i][2],c['edges'][i][3]))
json.dump(R,open('in.json','w'))
print(len(R));C=Counter(r[0] for r in R)
for k,v in C.most_common(75): print(v,k,'d50=%.1f'%np.median([r[3] for r in R if r[0]==k]), end=' | ')
print(Counter(r[6] for r in R if r[0].startswith('reg')))
xs=[(int(r[1]//160),int(r[2]//160)) for r in R if r[0].split('--')[0] in('regulatory','warning','information')]
q=Counter(xs)
for z in range(-8,5): print(' '.join('%3d'%q[(x,z)] for x in range(-10,6)))
