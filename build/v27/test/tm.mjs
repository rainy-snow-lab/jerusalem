import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'/root/work/game',T='/root/work/av/tools/node_modules/three/build/',three=fs.readFileSync(T+'three.module.js'),core=fs.readFileSync(T+'three.core.js');
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',css:'text/css'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(8178);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const c=await b.newContext({viewport:{width:+(process.argv[3]||390),height:+(process.argv[4]||760)},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:process.argv[2]||'ru-RU'}),pg=await c.newPage();pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,400)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({body:/core/.test(r.request().url())?core:three,contentType:'text/javascript'}));
await pg.goto('http://localhost:8178/index.html#test');await pg.waitForFunction('window.READY||window.ERR',null,{timeout:100000});
const shot=async n=>{const d=await pg.evaluate(()=>{for(let i=0;i<3;i++)G.frame?.(1/30);return 1}).catch(e=>e.message.slice(0,90));await pg.screenshot({path:'/tmp/tr/tm_'+n+'.jpg',type:'jpeg',timeout:60000})};

await pg.evaluate(()=>{document.getElementById('load').hidden=true;document.body.classList.remove('start');G.begin?.()});
const r=await pg.evaluate(async()=>{const M=await import('./js/tram.js');const m=G.me,T=G.trams[0],R=M.runs[0],S=R.stops[3];const f=n=>{for(let i=0;i<n;i++)G.frame(.05,false)};T.run=R;T.ri=0;T.flip=false;T.s=S.s-5;T.v=3;T.stop=null;T.wait=0;for(const t of G.trams)if(t!==T&&t.ri===0&&Math.abs(t.s-T.s)<120)t.s+=(t.s>T.s?160:-160);
const p=S.p.at((S.p.s0+S.p.s1)/2+10,2.4,{});m.x=p.x;m.z=p.z;m.y=G.gy(p.x,p.z);let k=0;while(!M.doorsOpen(T)&&k++<400)f(1);const n=M.nearDoor(m.x,m.z,9);M.inTram(T,n.d.b,0,p);m.yaw=Math.atan2(-(p.x-m.x),-(p.z-m.z));f(4);G.hud();return [!!n,document.getElementById('ride').textContent]});console.log(r);
const box=()=>pg.evaluate(()=>['ride','sit','auto','mn','st','note'].map(i=>{const e=document.getElementById(i);if(!e||e.hidden)return i+':-';const b=e.getBoundingClientRect();return i+':'+[b.x,b.y,b.right,b.bottom].map(Math.round).join(',')+' «'+e.textContent.slice(0,40)+'»'}).join(' | '));
await shot(0);console.log(await box());
await pg.evaluate(()=>{document.getElementById('ride').click();for(let i=0;i<45;i++)G.frame(.05,false);const m=G.me;return import('./js/tram.js').then(M=>{for(let y=0;y<14&&M.freeSeat(m.ride,m)<0;y++)m.yaw+=.45;G.frame(.05,false);G.hud()})});await shot(1);console.log(await box());
await pg.evaluate(()=>{const s=document.getElementById('sit');(s.hidden?document.getElementById('ride'):s).click();for(let i=0;i<60;i++)G.frame(.05,false);let k=0;while(G.me.ride.v<4&&k++<900)G.frame(.05,false);for(let i=0;i<30;i++)G.frame(.05,false);G.hud()});await shot(2);console.log(await box(),await pg.evaluate(()=>[!!G.me.ride,G.me.seat,G.me.ride?.v]));
await b.close();srv.close();process.exit(0)
