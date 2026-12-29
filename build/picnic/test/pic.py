import json,sys
S=[]
for n,k,i,d,y in [('fam','family',0,3.4,1.75),('fri','friends',1,3.2,1.75),('cou','couple',0,2.9,1.7),('solo','solo',1,2.8,1.6),('play','play',0,6.2,1.7),('wide','family',2,13,1.8)]:
    js="(async()=>{const c=await import('./js/core.js');const q=c.D.picnics.filter(e=>e[3]==='%s')[%d];m.x=q[0];m.z=q[1]+%f;m.y=G.gy(m.x,m.z);s.at=[q[0]+.6,%f,q[1]+%f];s.to=[q[0],.45,q[1]];s.rel=1})()"%(k,i,d+1,y,d)
    S.append(dict(n=n,js=js,t=3,yaw=0))
json.dump(S[:3],open('q1.json','w'));json.dump(S[3:],open('q2.json','w'))
