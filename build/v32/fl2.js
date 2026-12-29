(async()=>{const W=await import('./js/ways.js');const [X0,Z0,w,h]=window.RR;const s=new Uint8Array(w*h);let i,j;const R=G.D.walk;
for(j=0;j<h;j++)for(i=0;i<w;i++){const x=X0+i/2+.25,z=Z0+j/2+.25;if(z<700&&x<900&&R(x,z)){const p={x,z};s[j*w+i]=W.shove(p,.2)?2:1}}
const st=new Int32Array(w*h);const comp=[];for(let q=0;q<w*h;q++){if(s[q]!==1)continue;let n=1,sp=0,m=0;st[sp++]=q;s[q]=3;while(m<sp){const c=st[m++];for(const e of[1,-1,w,-w])if(s[c+e]===1){s[c+e]=3;st[sp++]=c+e}}comp.push([sp/4,+(X0+(q%w)/2).toFixed(0),+(Z0+Math.floor(q/w)/2).toFixed(0)])}
let ob=0;for(let q=0;q<w*h;q++)if(s[q]===2)ob++;comp.sort((a,b)=>b[0]-a[0]);return {ob:ob/4,n:comp.length,lost:comp.slice(1).reduce((a,c)=>a+c[0],0),top:comp.slice(0,14)}})()
