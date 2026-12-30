import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'../../docs',P=+(process.env.P||8123),T=(process.env.THREE||'node_modules/three/build')+'/';
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(P);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1100,height:620}});pg.on('console',m=>{if(/^\[(?!.WebGL)|пути|OUT|BOOT|Error/.test(m.text()))console.log(m.text().slice(0,1500))});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,600)));
await pg.route('**/cdn.jsdelivr.net/**',r=>{const n=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(T+n),contentType:'text/javascript'})});
await pg.route('**/js/lite.js',async r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(R+'/js/lite.js','utf8').replace('drop = function () { this.array = null }','drop = function () { }')}));
await pg.goto(`http://localhost:${P}/index.html#test`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:500000});console.log('ready',await pg.evaluate('String(window.ERR||"ok")'));
await pg.evaluate(()=>{document.getElementById('load').hidden=true;G.size();G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false);
window.pic=async(at,to)=>{const m=G.me;m.x=at[0];m.z=at[2];m.y=G.gy(m.x,m.z);G.frame(0,false);let n=0;while(G.stream(m,400)&&n++<200);const st=await import('./js/street.js');for(let i=0;i<60;i++)st.streetNear(m,true);for(let k=0;k<4;k++)G.frame(.05,false);const c=G.camera;at=[at[0],G.gy(at[0],at[2])+at[1],at[2]];to=[to[0],G.gy(to[0],to[2])+to[1],to[2]];c.position.set(...at);c.lookAt(...to);c.updateMatrixWorld();G.renderer.shadowMap.needsUpdate=true;G.post.reset();G.draw(c,1);return G.renderer.domElement.toDataURL('image/jpeg',.88)}});
const out=process.argv[3]||'o';
for(const s of JSON.parse(fs.readFileSync(process.argv[2]))){if(s.js){console.log(s.n,JSON.stringify(await pg.evaluate(`(async()=>{${s.js}})()`)));continue}const u=await pg.evaluate(([a,t])=>pic(a,t),[s.at,s.to]);fs.writeFileSync(`${out}_${s.n}.jpg`,Buffer.from(u.split(',')[1],'base64'));console.log('shot',s.n)}
await b.close();process.exit(0)
