import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R='/root/work/game',T='/root/work/av/tools/node_modules/three/build/',mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg'};
const srv=http.createServer((q,s)=>fs.readFile(path.join(R,decodeURI(q.url.split('?')[0])),(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[q.url.split('.').pop()]||''});s.end(d)})).listen(8155);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await b.newPage({viewport:{width:320,height:200}});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,500)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:T+(/core/.test(r.request().url())?'three.core.js':'three.module.js'),contentType:'text/javascript'}));
await pg.goto('http://localhost:8155/index.html#test');await pg.waitForFunction('window.READY||window.ERR',null,{timeout:60000});
console.log(await pg.evaluate(()=>{const P=G.path(),n=P.length;const k=P.findIndex((p,i)=>i>n-40&&p[0]>500);const m=G.me;m.x=P[k][0];m.z=P[k][1];m.y=G.gy(m.x,m.z);G.setAuto(true);const o=[];for(let i=0;i<9000;i++){G.move(1/30);if(i%200==0)o.push([+m.x.toFixed(1),+m.z.toFixed(1)])}return JSON.stringify({tail:P.slice(k).map(p=>p.map(v=>+v.toFixed(1))),o,end:[m.x,m.z]})}));await b.close();process.exit(0)
