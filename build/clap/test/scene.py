# Сцены для build/v13/test/shot.mjs: группа k в моменты u (секунды от первого хлопка). python3 scene.py out.json zion back|front|near u1,u2...
import json,sys
o,k,view,us=sys.argv[1:5];S=[]
V={'back':("[5.6,1.5,6.2]","[-.3,1.0,1.6]"),'front':("[1.9,1.75,-1.4]","[-.2,1.15,3.2]"),'near':("[.9,1.55,.4]","[.0,1.15,3.2]"),'band':("[.6,1.5,4.0]","[0,1.0,0]"),'ring':("[2.6,2.1,8.6]","[0,.9,4.6]")}[view]
for u in us.split(','):
    js="(()=>{const b=G.D.bands.find(b=>b.k==='%s');b.test=['x',95.4+(%s),100];const n=Math.sin(b.h),c=Math.cos(b.h),W=q=>[b.px+n*q[2]+c*q[0],G.gy(b.px,b.pz)+q[1],b.pz+c*q[2]-n*q[0]];const A=W(%s),B=W(%s);S_.at=A;S_.to=B;G.me.x=A[0];G.me.z=A[2];G.me.y=G.gy(A[0],A[2])})()"%(k,u,*V)
    S.append(dict(n=f'{k}_{view}_{u}',js=js.replace('S_','s'),t=2,at=1))
json.dump(S,open(o,'w'))
