(async()=>{const M=await import('./js/tram.js');const m=G.me,out={log:[],min:1e9,gapbad:0};const N=G.trams;let t=0;const far={x:1e5,z:1e5};const S=N.map(T=>({w:0,stops:[],maxw:0}));let lastTerm=0;
for(let i=0;i<24000;i++){M.updateTrams(.1,far);t+=.1;N.forEach((T,k)=>{const s=S[k];if(T.wait>0){if(!s.in){s.in=1;s.stops.push([Math.round(t),T.run===M.runs[0]?0:1,T.stop.i])}}else s.in=0;if(T.v<.05&&!(T.wait>0))s.w+=.1;else{s.maxw=Math.max(s.maxw,s.w);s.w=0}
if(Math.max(Math.abs(T.fx),0)>1598||T.fz<-1198)out.gapbad++;
for(let j=k+1;j<N.length;j++){const O=N[j];for(const a of T.mod)for(const b of O.mod){const d=Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);if(d<3.0&&d<out.min){out.min=d;out.at=[k,j,T.s|0,T.ri,O.s|0,O.ri,t|0]}}}})}
out.S=S.map(s=>[s.stops.length,+s.maxw.toFixed(0),s.stops.slice(0,13).map(e=>e.join('/')).join(' ')]);out.v=N.map(T=>[T.ri,T.s|0,+T.v.toFixed(1),T.riders.length]);return out})()
