// Едущие машины по всей карте: доля машин, чей кузов задевает стену, и сколько стоит в тупике.
(async()=>{const C=await import('./js/city.js'),{D}=await import('./js/core.js'),R=await import('./js/drive.js');let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const o={n:0,hit:{},hn:0,end:0,on:0,fr:0,cars:R.cars.length,at:{},ms:0,mx:0,v:0,dead:0};
const P=[];for(let x=-1400;x<=900;x+=330)for(let z=-1100;z<=700;z+=330)P.push([x,z]);
for(const [x,z] of P){for(const c of R.cars)c.on=false;const m={x,z,vx:0,vz:0};for(let k=0;k<30*30;k++){const t=performance.now();R.stepCars(1/30,m,[],()=>false);const d=performance.now()-t;o.ms+=d;o.mx=Math.max(o.mx,d);if(k<60||k%10)continue;o.fr++;for(const c of R.cars){if(!c.on)continue;o.n++;o.v+=c.v;if(c.end){o.end++;if(c.v<.2)o.dead++}const [L,w]=R.SIZE[c.k];if(C.boxHit(c.x,c.z,c.h,L/2-.05,w-.05)||c.k==='bus2'&&C.boxHit(c.hx-Math.sin(c.th)*3.1,c.hz-Math.cos(c.th)*3.1,c.th,3,w-.05)){o.hn++;o.hit[c.k]=(o.hit[c.k]||0)+1;const q=c.k+' '+Math.round(c.x/15)*15+','+Math.round(c.z/15)*15;o.at[q]=(o.at[q]||0)+1}}}}
o.onAvg=o.n/o.fr;o.v/=o.n;o.ms/=P.length*900;o.at=Object.entries(o.at).sort((a,b)=>b[1]-a[1]).slice(0,25);return o})()
