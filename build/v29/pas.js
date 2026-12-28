(async()=>{const M=await import('./js/tram.js'),Dr=await import('./js/drive.js'),W=await import('./js/ways.js'),Pr=await import('./js/props.js');const m=G.me,out={J:[]};const c=Pr.plats.find(p=>p.i===3).c;G.go('jaffa',true);m.x=c.x+14;m.z=c.z+14;m.y=G.gy(m.x,m.z);G.uc;
const st=G.trams.map(()=>({w:0,mx:0,n:0}));let inb=0,inbT=0,tot=0,w8=new Map(),mxw=0,hit=0,ped=0;const bad={};
for(let i=0;i<4200;i++){G.frame(.05,false);if(i<100)continue;G.trams.forEach((T,k)=>{const s=st[k];if(Math.hypot(T.cx-m.x,T.cz-m.z)>190){s.w=0;return}if(T.wait<=0&&T.v<.3){s.w+=.05;s.mx=Math.max(s.mx,s.w)}else{if(s.w>1)out.J.push([T.id,+(i*.05).toFixed(0),+s.w.toFixed(1),T.s|0]);s.w=0}});
if(i%4===0){const f=(o,a)=>{ped++;const z=M.tramZone(o.x,o.z,3,{});if(z&&z.d<0&&z.d>-M.dbgTram.TL&&Math.abs(z.l)<1.25&&!z.T.wait){hit++;const id=(a.m?'с':'ч');bad[id]=(bad[id]||0)+1}};for(const a of G.PP.people)if(a.on){if(a.m)a.m.forEach(q=>f(q,a));else f(a,a);const k=a.sc_&&Math.hypot(a.vx,a.vz)<.1;w8.set(a,k?(w8.get(a)||0)+.2:0);mxw=Math.max(mxw,w8.get(a))}
for(const c of Dr.cars||[]){}}}
out.st=st.map(s=>+s.mx.toFixed(1));out.ped=ped;out.hit=hit;out.bad=bad;out.maxWait=mxw;return out})()
