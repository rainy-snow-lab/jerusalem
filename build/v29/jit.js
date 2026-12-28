(async()=>{const M=await import('./js/tram.js');const m=G.me,out={};const T=G.trams[0],R=M.runs[0],q={};
const wrap=d=>d-Math.round(d/6.2831853)*6.2831853;
for(const t of G.trams)if(t!==T){t.ri=1;t.run=M.runs[1];t.flip=true;t.s=200+130*t.id;t.stop=null;t.wait=0;t.v=5}
// салон: переменный шаг кадров
const S0=R.stops[2].s+8;T.run=R;T.ri=0;T.flip=false;T.s=S0;T.v=7;T.stop=R.stops[2];T.wait=0;

const a=M.inTram(T,20,0,{});m.x=a.x;m.z=a.z;m.y=a.y;G.board(T,20,0);let L=[],prev=null;const rows=[],ms=[],V=[];let geo=G.renderer?.info.memory.geometries;
for(let i=0;i<2600&&T.wait<=0;i++){const dt=i%7===3?1/30:1/60;const t0=performance.now();G.frame(dt,false);const c=performance.now()-t0;ms.push(c);
const g=M.toTram(T,G.camera.position.x,G.camera.position.z,{},9),h=M.inTram(T,m.tb,m.to,q);if(i>30&&g)rows.push([g.b-m.tb,g.o-m.to,wrap(m.yaw-h.h),G.camera.position.y-h.y]);V.push([T.v,m.x,m.z,h.h,h.y,dt,T.s])}
const rng=k=>{let lo=1e9,hi=-1e9,j=0;rows.forEach((r,i)=>{lo=Math.min(lo,r[k]);hi=Math.max(hi,r[k]);if(i)j=Math.max(j,Math.abs(r[k]-rows[i-1][k]))});return[lo,hi,j].map(v=>+v.toFixed(4))};
out.rel={b:rng(0),o:rng(1),yaw:rng(2),y:rng(3)};
const sm=[...ms].sort((x,y)=>x-y);out.ms={n:ms.length,med:sm[sm.length>>1],p95:sm[sm.length*.95|0],p99:sm[sm.length*.99|0],max:sm[sm.length-1]};
// путь: рывки угла, высоты и скорости
let yr=[],vy=[],lat=[];for(let i=2;i<V.length;i++){const a=V[i-2],b=V[i-1],c=V[i];const w1=wrap(b[3]-a[3])/b[5],w2=wrap(c[3]-b[3])/c[5];yr.push([Math.abs(w2-w1),c[6],w1,w2]);const y1=(b[4]-a[4])/b[5],y2=(c[4]-b[4])/c[5];vy.push([Math.abs(y2-y1),c[6],y1,y2])}
const top=(A)=>A.sort((x,y)=>y[0]-x[0]).slice(0,6).map(r=>r.map(v=>+v.toFixed(3)));out.yawJ=top(yr);out.vyJ=top(vy);let br=0,sg=0;for(let i=1;i<V.length;i++){const d=V[i][0]-V[i-1][0],s=Math.sign(Math.abs(d)<1e-5?0:d);if(s&&s!==sg){br++;sg=s}}out.vturn=br;
return out})()
