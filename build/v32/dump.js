const {D,gy}=await import('/js/core.js'),W=await import('/js/ways.js'),T=await import('/js/traffic.js'),St=await import('/js/street.js');
const c=D.city,w=c.w,h=c.h,o=new Uint8Array(w*h);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=c.x0+i+.5,z=c.z0+j+.5;let v=0;if(D.walk(x,z))v|=1;if(D.height[j*w+i]>.4)v|=2;if((v&1)){if(!W.clearAt(x,z,.4))v|=4;if(x<560&&W.railDist(x,z)<2.6)v|=8}o[j*w+i]=v}
let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode(...o.subarray(i,i+8192));
return JSON.stringify({w,h,x0:c.x0,z0:c.z0,m:btoa(s),keys:Object.keys(D),ck:Object.fromEntries(Object.entries(c).map(([k,v])=>[k,Array.isArray(v)?[v.length,JSON.stringify(v[0])?.slice(0,200)]:v])),trees:c.trees.map(t=>[t[0],t[1]]),flora:D.flora.map(f=>[f[0],f[1],f[2]]),cars:T.parkedCars.map(p=>[p.k,p.x,p.z,p.h]),gw:D.ground.w,gh:D.ground.h,edges:c.edges.map(e=>[e[2],e[3],e[6],e[4],e[5],(c.names[e[7]]||[])[0]]),bld:D.bld.map(b=>b.skip?0:b[8])})
