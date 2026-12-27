import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R='/root/work/game',T='/root/work/av/tools/node_modules/three/build/',mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg'};
const srv=http.createServer((q,s)=>fs.readFile(path.join(R,decodeURI(q.url.split('?')[0])),(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[q.url.split('.').pop()]||''});s.end(d)})).listen(8156);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await b.newPage({viewport:{width:320,height:200}});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,500)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:T+(/core/.test(r.request().url())?'three.core.js':'three.module.js'),contentType:'text/javascript'}));
await pg.goto('http://localhost:8156/index.html#test');await pg.waitForFunction('window.READY||window.ERR',null,{timeout:60000});
console.log(await pg.evaluate(async()=>{const K=await import('./js/kotel.js'),Pe=await import('./js/people.js');const o=[];const T={};G.D.city.edges.forEach((e,i)=>{if(!e.len)return;const c={m:0,f:0};for(let s=0;s<=e.len;s+=1){Pe.along(e,s,T);const h=K.half(T.x,T.z);if(h)c[h]++}if(c.m||c.f)o.push([i,e[2],+e.len.toFixed(0),c,e.w,!!e.men,e[4],e[6].map(v=>+v.toFixed(0)).join(' ')])});return JSON.stringify(o)}));await b.close();process.exit(0)

