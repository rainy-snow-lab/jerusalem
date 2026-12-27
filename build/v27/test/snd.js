(async()=>{const M=await import('./js/tram.js'),Au=await import('./js/audio.js');const m=G.me,T=G.trams[0],R=M.runs[0],S=R.stops[3],L=[];const cnt={};const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){const d=this.buffer?.duration.toFixed(1)+(this.loop?'L':'');cnt[d]=(cnt[d]||0)+1;return o.apply(this,a)};
Au.startAudio();await new Promise(r=>setTimeout(r,6000));
T.run=R;T.ri=0;T.flip=false;T.s=S.s-40;T.v=6;T.stop=null;T.wait=0;for(const t of G.trams)if(t!==T&&t.ri===0&&Math.abs(t.s-T.s)<120)t.s+=(t.s>T.s?160:-160);
const p=S.p.at((S.p.s0+S.p.s1)/2+10,2.4,{});m.x=p.x;m.z=p.z;m.y=G.gy(p.x,p.z);const snap=k=>{L.push(k+' '+JSON.stringify(cnt));for(const q in cnt)delete cnt[q]};
const run=async n=>{for(let i=0;i<n;i++){G.frame(.1,false);G.sound();if(i%10===0)await new Promise(r=>setTimeout(r,20))}};
snap('старт');let k=0;while(!M.doorsOpen(T)&&k++<300)await run(1);snap('приехал и открыл');await run(20);const n=M.nearDoor(m.x,m.z,8);G.getOn(n);await run(20);L.push('внутри '+!!m.ride);k=0;while(T.wait>0&&k++<300)await run(1);snap('закрыл');await run(80);snap('поехал');G.go('kotel',true);await run(5);L.push('ошибок нет');return L})()
