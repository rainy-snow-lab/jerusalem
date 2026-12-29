// держит игру открытой: POST /  тело = js (async), ответ JSON. node srv.mjs port [mob]
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const PT=+process.argv[2]||8200,MOB=process.argv[3]==='mob',R=process.env.ROOT||'/home/user/w/game',T='/root/work/av/tools/node_modules/three/build/';
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});if(d&&/city\.js$/.test(p))d=Buffer.from(d.toString().replace("ops.push({ a: c - w,","(globalThis.DOORS||=[]).push(F.p(c,0,0));ops.push({ a: c - w,"));s.end(d)})}).listen(PT+1);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const cx=await b.newContext(MOB?{viewport:{width:450,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:960,height:540}});let pg,log=[];
async function boot(){if(pg)await pg.close();log=[];pg=await cx.newPage();pg.on('console',m=>{const t=m.text();if(!/GPU stall|swiftshader|useProgram/i.test(t))log.push(t.slice(0,600))});pg.on('pageerror',e=>log.push('[err] '+e.stack.slice(0,900)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:T+(/core/.test(r.request().url())?'three.core.js':'three.module.js'),contentType:'text/javascript'}));
const t=Date.now();await pg.goto(`http://localhost:${PT+1}/index.html#test`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:200000});await pg.evaluate(()=>{document.getElementById('load').hidden=true;G.size();G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false)});return 'boot '+(Date.now()-t)+' ERR '+await pg.evaluate('window.ERR')}
const boot0=await boot();console.log(boot0);
http.createServer((q,s)=>{let d='';q.on('data',c=>d+=c).on('end',async()=>{try{let r;if(q.url==='/boot')r=await boot();else if(q.url==='/log')r=log;else r=await pg.evaluate(c=>(0,eval)('(async()=>{'+c+'})()'),d);
if(r&&r.img){fs.writeFileSync(r.out,Buffer.from(r.img.split(',')[1],'base64'));delete r.img}s.end(typeof r==='string'?r:JSON.stringify(r)??'')}catch(e){s.end('ERR '+e.message.slice(0,1500))}})}).listen(PT);
