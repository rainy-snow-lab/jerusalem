import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'/root/w/game',mob=process.env.MOB==='1',T='/root/w/three/',mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp',css:'text/css'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const c=await b.newContext(mob?{viewport:{width:390,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:+(process.env.W||320),height:+(process.env.H||200)}});export const pg=await c.newPage();pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,500)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:T+(/core/.test(r.request().url())?'three.core.js':'three.module.js'),contentType:'text/javascript'}));
await pg.goto(`http://localhost:${srv.address().port}/index.html#test`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:45000});
export const done=async()=>{await b.close();process.exit(0)};
