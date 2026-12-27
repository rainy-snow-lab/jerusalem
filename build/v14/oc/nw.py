import json,math
c=json.load(open('out/city.json'));n0=14964
import sys
s=json.load(open('/root/work/src12/data/city.json'));k0=len(s['edges'])
L=[]
for i,e in enumerate(c['edges'][k0:]):
    p=e[6];ln=sum(math.hypot(p[j+2]-p[j],p[j+3]-p[j+1]) for j in range(0,len(p)-2,2))
    if ln<9: continue
    for t0,step in [(ln*.25,30)]:
        t=t0
        while t<ln-3:
            a=t
            for j in range(0,len(p)-2,2):
                l=math.hypot(p[j+2]-p[j],p[j+3]-p[j+1])
                if a<=l and l>0: break
                a-=l
            x=p[j]+(p[j+2]-p[j])*a/l;z=p[j+1]+(p[j+3]-p[j+1])*a/l;dx=(p[j+2]-p[j])/l;dz=(p[j+3]-p[j+1])/l
            L.append(dict(n='%d'%(500+len(L)),x=round(x,1),z=round(z,1),yaw=round(math.atan2(-dx,-dz),2),t=1,nm=(c['names'][e[7]][1] or c['names'][e[7]][0]) if e[7]>=0 else ''));t+=60
print(len(L));json.dump(L[::2],open('n0.json','w'));json.dump(L[1::2],open('n1.json','w'))
for q in L: print(q['n'],q['x'],q['z'],q['nm'],end='; ')
