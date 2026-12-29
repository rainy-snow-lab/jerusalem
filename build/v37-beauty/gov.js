const out=[];for(const [n,f] of [['fast',p=>16.7],['gpu',p=>Math.max(16.7,8+26*p*p)],['cpu',p=>36],['recover',(p,t)=>t<30?Math.max(16.7,45*p*p):16.7]]){
 let T=performance.now(),b=T;const o=performance.now;performance.now=()=>T;const q={pr:1,max:1},h=[];let tl=0;
 try{for(let i=0;i<9000&&T-b<180000;i++){const d=f(q.pr,(T-b)/1000);T+=d;G.govern(d,q,()=>{h.push([((T-b)/1000)|0,+q.pr.toFixed(2)])},l=>tl=l)}}finally{performance.now=o}
 out.push(n,h.slice(0,14),+q.pr.toFixed(2),tl);G.govern.r;const m=await import('./js/show.js');m.calm()}
return JSON.stringify([devicePixelRatio,out])
