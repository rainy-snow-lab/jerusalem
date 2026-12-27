import * as C from './catrig.mjs';import fs from 'fs';import sharp from 'sharp';
const G=C.G,nv=G.P.length/3,I=[];let dr=0;for(let t=0;t<G.I.length;t+=3){const a=[G.I[t],G.I[t+1],G.I[t+2]];if(a.every(i=>{const u=G.U[i*2],v=G.U[i*2+1];return u>.80&&u<.89&&v>.23&&v<.37})){dr++;continue}I.push(...a)}
const p=new Int16Array(nv*4),n=new Int8Array(nv*4),u=new Uint16Array(nv*2),j=new Uint8Array(nv*4),w=new Uint8Array(nv*4);
for(let i=0;i<nv;i++){for(let k=0;k<3;k++){p[i*4+k]=Math.round(G.P[i*3+k]*16000);n[i*4+k]=Math.round(G.N[i*3+k]*127)}u[i*2]=Math.min(1,Math.max(0,G.U[i*2]))*65535;u[i*2+1]=Math.min(1,Math.max(0,G.U[i*2+1]))*65535;let s=0;for(let k=0;k<4;k++){j[i*4+k]=G.JI[i*4+k];w[i*4+k]=Math.round(G.WT[i*4+k]*255);s+=w[i*4+k]}w[i*4]+=255-s}
const pad=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);const b=Buffer.concat([p,n,u,j,w,new Uint16Array(I)].map(a=>pad(Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
fs.writeFileSync('/root/work/game/veh/cat.b64.json',JSON.stringify({nv,ni:I.length,par:C.J.map(q=>q.p),rest:C.REST.map(m=>C.pos(m).toArray().map(v=>+v.toFixed(5))),b:b.toString('base64')}));
await sharp('/tmp/cat_tex0.png').webp({quality:88}).toFile('/root/work/game/veh/cat.webp');console.log(nv,I.length/3,'усов убрано',dr,fs.statSync('/root/work/game/veh/cat.b64.json').size>>10,fs.statSync('/root/work/game/veh/cat.webp').size>>10);process.exit(0)
