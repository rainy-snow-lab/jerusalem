(async()=>{const Pe=await import('./js/people.js'),m=G.me,P=G.PP,C=G.D.city;const out=[];
const S=[['яффо',-905,-686],['сион',-762,-585],['рынок',-1411,-872],['давид',150,1],['котель',577,2],['кардо',297,-60],['хурва',377,170],['долороза',550,-399],['дамасские',222,-578],['армянский',92,160],['мельница',-334,604],...(window.SIDE||[])];
for(const [n,x,z] of S){m.x=x;m.z=z;m.y=G.gy(x,z);G.camera.position.set(x,m.y+1.7,z);G.camera.updateMatrixWorld();Pe.refill();let t=0,k,tot=0,ent=0,nr=0,on=0;const by={};
for(k=0;k<600;k++){Pe.updatePeople(1/15,t,m);t+=1/15;if(k<100||k%25)continue;on++;for(const a of P.people)if(a.on&&a.h!==null){ent++;const c=a.m?a.m.length:1;tot+=c;if(Math.hypot(a.x-x,a.z-z)<30)nr+=c;const nm=C.names[a.e[7]];const key=(a.e[4]?'ст ':'')+a.e[2]+' '+((nm&&nm[0])||'-');by[key]=(by[key]||0)+c}}
const len={};for(const e of C.edges)if(e.w>0){let l=0,o={};for(let s=1;s<e.len;s+=2){Pe.along(e,s,o);if(Math.hypot(o.x-x,o.z-z)<105)l+=2}if(l){const nm=C.names[e[7]];const key=(e[4]?'ст ':'')+e[2]+' '+((nm&&nm[0])||'-');len[key]=(len[key]||0)+l}}
const L=Object.values(len).reduce((a,b)=>a+b,0);
out.push(`${n}: групп ${ent/on|0}, людей ${tot/on|0}, ближе 30м ${nr/on|0}, улиц ${L}м, на 100м: `+Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>`${k} ${(v/on/(len[k]||1)*100).toFixed(0)} (${len[k]||0}м)`).join('; '))}
return out.join('\n')})()
