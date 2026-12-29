// Машины в стенах: стоящие и все полосы движения по всей карте. Запуск: ev.mjs cars.js out.json
(async()=>{const C=await import('./js/city.js'),{D}=await import('./js/core.js'),R=await import('./js/drive.js');
const BB=[];for(const B of D.bld){if(!B||B.skip||B[7]||B[3]||B[0]===7)continue;const r=B[8];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<r.length;i+=2){a=Math.min(a,r[i]);c=Math.max(c,r[i]);b=Math.min(b,r[i+1]);d=Math.max(d,r[i+1])}BB.push([a/10,b/10,c/10,d/10,r])}
const inb=(x,z)=>BB.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]&&C.inside(q[4],x*10,z*10));
const SZ={...R.SIZE,bike:[1.7,.25]},o={parked:{},bad:{},badAt:[]};
for(const p of G.parked||(await import('./js/traffic.js')).parkedCars){const [L,w]=SZ[p.k];o.parked[p.k]=(o.parked[p.k]||0)+1;const i=inb(p.x,p.z);if(i||C.boxHit(p.x,p.z,p.h,L/2-.05,w-.05)){o.bad[p.k]=(o.bad[p.k]||0)+1;o.badAt.push([p.k,+p.x.toFixed(1),+p.z.toFixed(1),+p.h.toFixed(2),i])}}
if(R.laneAll){const T=R.laneAll();o.lanes=T.length;o.pts=0;o.lbad=[];for(const L of T){let n=0,b=null;for(let k=1;k<L.p.length-1;k++){const a=L.p[k-1],c=L.p[k+1],h=Math.atan2(c[0]-a[0],c[1]-a[1]),x=L.p[k][0],z=L.p[k][1];o.pts++;const i=inb(x,z);if(i||C.boxHit(x,z,h,1.2,.95)){n++;b=[+x.toFixed(1),+z.toFixed(1),i]}}if(n)o.lbad.push([L.i,D.city.edges[L.i][2],D.city.edges[L.i][3],L.dir,L.side,n,L.p.length,...b])}}
return o})()
