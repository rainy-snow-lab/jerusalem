import json,sys
# кадры: автобус на реальном месте одной из едущих машин на широкой улице
N=[["bus",0,0,0,[7,75,38069,0]],["bus2a",-4.2,2,0,[7,78,41269,1]],["bus2b",-4.2,-3.24,0,[7,78,41269,1]],["sedan",-8.2,0,0,[8,4172,3802,0]],["prius",-8.2,-6,0,[7,413,5526,0]],["vespa",-7.4,5,0,[7,63,21812,0]]]
js="""(()=>{const D=G;if(!window.SP){let best=null;for(const c of D.moving)c.on=c.on;const E=G.city.roads||[];}})()"""
pre="""const T=G,P=T.parked;const [X,Z,H]=%s,s=Math.sin(H),c=Math.cos(H);P.length=0;for(const [k,dx,dz,dh,pl] of %s)P.push({k,x:X+dx*c+dz*s,z:Z-dx*s+dz*c,c:new (G.U&&T.camera.position.constructor)(),h:H+dh,l:12,pl});for(const p of P){p.c.r=p.c.g=p.c.b=1;p.c.isColor=true}for(const q of T.moving){q.on=false}T.post.dof=T.post.mb=false;"""
import math
def shot(n,spot,cam,to,items=N,**k):
    X,Z,H=spot;s,c=math.sin(H),math.cos(H);w=lambda q:[X+q[0]*c+q[2]*s,q[1],Z-q[0]*s+q[2]*c]
    a=w(cam);return dict(n=n,x=a[0],z=a[2],yaw=0,t=12,js="(()=>{%s})()"%(pre%(json.dumps(spot),json.dumps(items))),at=a,to=w(to),rel=1,**k)
