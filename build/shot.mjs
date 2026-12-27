import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R='/root/work/game',three=fs.readFileSync('/root/work/av/tools/node_modules/three/build/three.module.js'),core=fs.readFileSync('/root/work/av/tools/node_modules/three/build/three.core.js');
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',bin:'application/octet-stream'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(+(process.env.P||8123));
const [,,shots,out='s',W=960,H=540]=process.argv;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await b.newPage({viewport:{width:+W,height:+H}});pg.on('console',m=>{const t=m.text();if(!/GPU stall|swiftshader/i.test(t))console.log('[c]',t.slice(0,1500))});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,900)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({body:/core/.test(r.request().url())?core:three,contentType:'text/javascript'}));
await pg.goto(`http://localhost:${process.env.P||8123}/index.html#test`);
await pg.waitForFunction('window.READY||window.ERR',null,{timeout:150000}).catch(e=>console.log('timeout'));const er=await pg.evaluate('window.ERR');if(er){console.log(er);process.exit(1)}
await pg.evaluate(()=>{document.getElementById('load').hidden=true;G.size();G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false)});
const S=JSON.parse(fs.readFileSync(shots));let i=0;
for(const s of S){const t=Date.now();const r=await pg.evaluate(async s=>{const m=G.me;if(s.time)G.setTime(s.time);if(s.go)G.go(s.go,true);if(s.x!==undefined){m.x=s.x;m.z=s.z;m.y=G.gy(s.x,s.z)}if(s.yaw!==undefined)m.yaw=s.yaw;m.pitch=s.pitch||0;m.vx=m.vz=0;if(s.js)eval(s.js);G.frame(0,false);let n=0;while(G.stream(m,400)&&n++<200);for(let k=0;k<(s.t||8);k++)G.frame(.05,false);if(s.at){const c=G.camera;c.position.set(...s.at);c.lookAt(...s.to);c.updateMatrixWorld();const o=G.camera.position.clone();G.renderer.shadowMap.needsUpdate=true;G.renderer.render(G.scene,c)}else{G.frame(0,false);G.frame(0,true)}G.hud();const i=G.renderer.info;return {u:G.renderer.domElement.toDataURL('image/jpeg',.88),inf:[i.render.calls,i.render.triangles,i.memory.geometries],p:[m.x,m.z,m.y].map(v=>+v.toFixed(1))}},s);
fs.writeFileSync(`${out}${s.n??i}.jpg`,Buffer.from(r.u.split(',')[1],'base64'));if(s.ui)await pg.screenshot({path:`${out}${s.n??i}_ui.png`});console.log(s.n??i,JSON.stringify(r.inf),r.p,Date.now()-t,'ms');i++}
await b.close();srv.close();process.exit(0)
