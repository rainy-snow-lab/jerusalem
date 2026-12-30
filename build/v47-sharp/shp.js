// чёткость: средний перепад яркости соседних точек, каждый режим стоя и на ходу
G.wet=false;G.setTime('day');await at({go:'jaffa',t:3,pitch:.02});const r=G.renderer,gl=r.getContext(),out={dpr:devicePixelRatio,mob:/Android/.test(navigator.userAgent)};const y0=G.me.yaw,x0=G.me.x,z0=G.me.z;
const sh=()=>{const w=r.domElement.width,h=r.domElement.height,u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);let s=0,n=0;for(let y=0;y<h-1;y+=1)for(let x=0;x<w-1;x+=2){const i=(y*w+x)*4+1;s+=Math.abs(u[i]-u[i+4])+Math.abs(u[i]-u[i+w*4]);n++}return +(s/n).toFixed(2)};
const v={auto:()=>G.setQ('auto'),max:()=>G.setQ('max'),max_bezDof:()=>{G.setQ('max');G.post.dof=false},max_bezTaa:()=>{G.setQ('max');G.post.taa=false},fast:()=>G.setQ('fast')};
for(const k in v){v[k]();G.me.x=x0;G.me.z=z0;G.me.yaw=y0;G.post.reset();for(let i=0;i<40;i++)G.frame(.016,true);const a=sh();for(let i=0;i<20;i++){G.me.yaw+=.004;G.frame(.016,true)}const b=sh();for(let i=0;i<8;i++){G.me.yaw+=.012;G.frame(.05,true)}out[k]=[r.domElement.width+'x'+r.domElement.height,a,b,sh()]}
G.setQ('auto');return out
