(async()=>{const M=await import('./js/tram.js'),In=await import('./js/input.js');const m=G.me,L=[];const R=M.runs[0],S=R.stops[3],T=G.trams[0];
T.run=R;T.ri=0;T.flip=false;T.s=S.s-60;T.v=5;T.stop=null;T.wait=0;for(const t of G.trams)if(t!==T&&t.ri===0&&Math.abs(t.s-T.s)<120)t.s+=(t.s>T.s?160:-160);
const p=S.p.at((S.p.s0+S.p.s1)/2+10,2.4,{});m.x=p.x;m.z=p.z;m.y=G.gy(p.x,p.z);
const say=(...a)=>L.push(a.map(v=>typeof v==='number'?+v.toFixed(2):v));const f=(n,dt=.05)=>{for(let i=0;i<n;i++)G.frame(dt,false)};
f(20);say('ждут',S.p.ppl.length,'y',m.y-G.gy(m.x,m.z));let k=0;while(!M.doorsOpen(T)&&k++<800)f(1);say('двери',k*.05,T.s-S.s,'в вагоне',T.riders.length,'выходят',T.riders.filter(r=>r.out).length,'садятся',T.want?.length);
f(60);G.tramButtons();say('кнопка',document.getElementById('ride').textContent,document.getElementById('ride').hidden);document.getElementById('ride').onclick();f(40);say('внутри',!!m.ride,m.tb,m.to);
let seen=0;for(let i=0;i<400&&T.wait>0;i++){f(1)}say('поехали',T.riders.length,'на платформе',S.p.ppl.map(r=>r.st).join(','),'выходящих',T.riders.filter(r=>r.out||r.dw).length,m.tb,m.to);
// ходьба вдоль
const h=M.inTram(T,m.tb,m.to,{}).h;m.yaw=h+Math.PI;In.keys.KeyW=1;const b0=m.tb;f(200);say('к началу',b0,m.tb,m.to);m.yaw=M.inTram(T,m.tb,m.to,{}).h;const b1=m.tb;f(360);say('к хвосту',b1,m.tb,m.to);In.keys.KeyW=0;f(5);
G.tramButtons();const act=document.getElementById('ride').textContent;say(act,document.getElementById('sit').hidden);let i=M.freeSeat(T,m);let tr=0;while(i<0&&tr++<40){m.yaw+=.6;In.keys.KeyW=1;f(12);In.keys.KeyW=0;i=M.freeSeat(T,m)}say('место',i,tr);if(i>=0)G.sit(i);f(40);say('сижу',m.seat,m.tb,m.to,m.eye,G.camera.position.y-m.y);
k=0;while(!(T.wait>0&&M.doorsOpen(T))&&k++<2500)f(1);say('остановка',T.stop.i,k*.05);G.tramButtons();say(document.getElementById('ride').textContent,document.getElementById('sit').textContent);G.getOff();k=0;while(m.ride&&k++<500)f(1);say('вышел',!m.ride,k*.05,m.x-S.p.c.x,'t',T.wait,'plat',(await import('./js/props.js')).platAt(m.x,m.z));
f(20);const o=M.toTram(T,m.x,m.z,{},9);say('от вагона',o);return L})()
