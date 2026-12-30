(async()=>{const {D}=await import('./js/core.js'),R=await import('./js/drive.js'),{curb}=await import('./js/ways.js');
const E=D.city.edges,o={};const cr=(x,z)=>{const c=D.city,g=D.ground;const i=Math.floor(x-c.x0),j=Math.floor(z-c.z0);if(i<0||j<0||i>=g.w||j>=g.h)return null;const k=(j*g.w+i)*4,d=g.d.data;return [(d[k]-128)/24,(d[k+1]-128)/24]};
o.g=[D.ground.w,D.ground.h,D.city.w,D.city.h];o.e=[];let tot=0,bad=0,pedn=0;
for(const L of R.laneAll()){let n=0,p=0,worst=9,at=null;for(let k=0;k<L.p.length;k++){const a=L.p[Math.max(0,k-1)],b=L.p[Math.min(L.p.length-1,k+1)],h=Math.atan2(b[0]-a[0],b[1]-a[1]),[x,z]=L.p[k];if(!cr(x,z))continue;tot++;let m=9,q=-9;for(const s of [-.8,0,.8]){const X=x+Math.cos(h)*s,Z=z-Math.sin(h)*s;m=Math.min(m,curb(X,Z));q=Math.max(q,(cr(X,Z)||[0,-9])[1])}if(m<-.1){n++;if(q>.1)p++;if(m<worst){worst=m;at=[+x.toFixed(1),+z.toFixed(1)]}}}
bad+=n;pedn+=p;const e=E[L.i];if(n)o.e.push({i:L.i,k:e[2],hw:e[3],nm:e[7]!=null&&D.city.names?D.city.names[e[7]]:e[7],dir:L.dir,n,p,len:L.p.length,w:+worst.toFixed(2),at})}
o.tot=tot;o.bad=bad;o.ped=pedn;return o})()
