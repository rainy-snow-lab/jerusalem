(async()=>{const M=await import('./js/tram.js'),In=await import('./js/input.js'),Pr=await import('./js/props.js');const m=G.me,L=[];const say=(...a)=>L.push(a.map(v=>typeof v==='number'?+v.toFixed(2):v).join(' '));const f=(n,dt=.05)=>{for(let i=0;i<n;i++)G.frame(dt,false)};const ok=(n,c,...x)=>say(c?'ok  ':'FAIL',n,...x);
const R=M.runs[0],P=R.P,T=G.trams[0];const at=(s)=>{let i=0;return P.find?null:null};
const put=(s,v=6)=>{T.run=R;T.ri=0;T.flip=false;T.s=s;T.v=v;T.stop=null;T.wait=0;T.door=0;for(const t of G.trams)if(t!==T&&t.ri===0&&Math.abs(t.s-T.s)<140)t.s+=(t.s>T.s?180:-180)};
const S=R.stops[2];const q={};
// 1 человек на путях
put(S.s+150);f(1);M.inTram(T,0,0,q);const h=q.h;const F=[Math.sin(h),Math.cos(h)];/* вперёд по ходу */ const s0=T.s;put(S.s+150);f(1);const x0=T.fx,z0=T.fz;f(10);const d=[T.fx-x0,T.fz-z0],l=Math.hypot(...d);m.x=T.fx+d[0]/l*24;m.z=T.fz+d[1]/l*24;m.y=G.gy(m.x,m.z);const x1=m.x,z1=m.z;f(300);const gap=Math.hypot(T.fx-m.x,T.fz-m.z);{const e=M.toTram(T,m.x,m.z,{},9);ok('трамвай остановился перед человеком',T.v===0&&!e,gap,'в координатах вагона',JSON.stringify(e),'ob',T.ob,'сдвиг',m.x-x1,m.z-z1);}
// 2 автоматическая прогулка упирается в трамвай
// 3 посадка и перенос по меню, карте
const S3=R.stops[3];const board=()=>{put(S3.s-2,2);let k=0;const p=S3.p.at((S3.p.s0+S3.p.s1)/2+10,2.4,{});m.x=p.x;m.z=p.z;m.y=G.gy(p.x,p.z);while(!(M.doorsOpen(T)&&T.wait>4)&&k++<900)f(1);G.tramButtons();const n=M.nearDoor(m.x,m.z,8);if(!n)return false;G.getOn(n);f(40);return !!m.ride};
ok('вошёл',board());let i=-1;for(let y=0;y<12&&i<0;y++){m.yaw+=.6;i=M.freeSeat(T,m)}if(i>=0)G.sit(i);f(30);ok('сел',m.seat===i&&i>=0,i);G.go('kotel',true);f(5);ok('перенос из меню во время поездки',!m.ride&&m.seat===null&&!T.occ.has(i)&&Math.abs(m.x-577)<20&&Math.abs(m.eye-1.68)<.1,m.x,m.z,m.eye,'T.ride',T.ride);
ok('вошёл 2',board());G.panel('menu');const b0=T.s;f(60);G.panel();ok('меню во время поездки',!!m.ride);G.setBig(true);f(3);G.setBig(false);
document.getElementById('auto').click();f(5);ok('«Вести меня» во время поездки',G.auto()?!m.ride&&!M.toTram(T,m.x,m.z,{},1.3):!!m.ride,'auto',G.auto(),'в стене',G.trapped(m.x,m.z),'в вагоне',!!M.toTram(T,m.x,m.z,{},1.3));if(G.auto())document.getElementById('auto').click();
// 4 стоит в дверях при закрытии
ok('вошёл 3',board());{const dd=M.doorFor(T,m.tb);m.tb=dd.b;m.to=T.ds*1.1;m.go=null;let k=0;const e0=T.el;while(T.wait>0&&k++<1600)f(1);ok('в дверях',m.ride&&k<1600,'ждал',k*.05,'el');f(60);ok('едет, человек внутри',m.ride?Math.abs(m.to)<1.0:false,m.to)}
// 5 конечная, разворот
let k=0;put(R.stops.at(-1).s-20,4);while(!(T.wait>0&&T.stop?.last)&&k++<1000)f(1);k=0;while((T.wait>0||T.v<1)&&k++<2600)f(1);ok('после конечной едет обратно вместе с человеком',!!m.ride&&T.v>1,T.ri,T.v,'край',m.x>-1600);M.inTram(T,m.tb,m.to,q);ok('стоит на полу',Math.abs(m.y-q.y)<.1,m.y-q.y);
// 6 сохранение
G.keep();f(2);say('настройки',JSON.stringify(G.prefs.pos||null));G.offTram();
// 7 граница карты
for(const [x,z,dx,dz] of [[-1545,-900,-1,0],[930,-300,1,0],[-900,690,0,1],[-800,-1100,0,-1]]){m.x=x;m.z=z;m.y=G.gy(x,z);f(1);for(let t=0;t<40;t++){m.yaw=Math.atan2(-dx,-dz);In.keys.KeyW=1;f(5)}In.keys.KeyW=0;f(2);ok('край',isFinite(m.y)&&m.x>=-1581&&m.x<=941&&m.z<=701&&m.z>=-1181,m.x,m.z,m.y-G.gy(m.x,m.z),document.getElementById('note').textContent)}
// 8 тёмная сторона: рельсы и платформа
return L})()
