// ev.mjs скрипт.js out.json : выполняет код в странице игры
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'/root/work/game',three=fs.readFileSync('/root/work/av/tools/node_modules/three/build/three.module.js'),core=fs.readFileSync('/root/work/av/tools/node_modules/three/build/three.core.js'),PORT=+(process.env.P||8191);
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(PORT);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--js-flags=--expose-gc','--enable-precise-memory-info']});
const pg=await b.newPage({viewport:{width:320,height:200}});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,500)));await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({body:/core/.test(r.request().url())?core:three,contentType:'text/javascript'}));
await pg.goto(`http://localhost:${PORT}/index.html#test`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:150000});
const r=await pg.evaluate(fs.readFileSync(process.argv[2],'utf8'));fs.writeFileSync(process.argv[3],JSON.stringify(r));await b.close();srv.close();process.exit(0)
