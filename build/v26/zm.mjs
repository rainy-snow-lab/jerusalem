import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'/root/work/game',T='/root/work/av/tools/node_modules/three/build/',three=fs.readFileSync(T+'three.module.js'),core=fs.readFileSync(T+'three.core.js');
const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',css:'text/css'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(8177);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const c=await b.newContext({viewport:{width:390,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'he-IL'}),pg=await c.newPage();pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,400)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({body:/core/.test(r.request().url())?core:three,contentType:'text/javascript'}));
await pg.goto('http://localhost:8177/index.html#test');await pg.waitForFunction('window.READY||window.ERR',null,{timeout:100000});
const shot=async n=>{const d=await pg.evaluate(()=>{for(let i=0;i<3;i++)G.frame?.(1/30);return 1}).catch(e=>e.message.slice(0,90));await pg.screenshot({path:'/tmp/ol/zm_'+n+'.jpg',type:'jpeg',timeout:60000})};
await pg.evaluate(()=>{document.getElementById('load').hidden=true;document.body.classList.remove('start');G.begin?.();G.go('olives')});await pg.evaluate(()=>G.hud());await shot(0);
const v=await pg.evaluate(()=>{const z=document.getElementById('zm'),r=z.getBoundingClientRect();return [r.x,r.y,r.width,r.height,z.hidden,getComputedStyle(z).display,z.title||z.ariaLabel]});console.log('btn',v.join(' '));
await pg.evaluate(()=>document.getElementById('zm').click());await pg.evaluate(()=>{for(let i=0;i<30;i++)G.draw?0:0});await pg.waitForTimeout(5000);await pg.evaluate(()=>{for(let i=0;i<20;i++)G.frame(.1,false);G.hud()});await shot(1);console.log('zoom',await pg.evaluate(()=>JSON.stringify(G.zoom)+' fov '+G.camera.fov));
await pg.evaluate(()=>{document.getElementById('zm').click();G.go('kotel');G.setBig(true)});await shot(2);
const m=await pg.evaluate(()=>{const M=document.getElementById('map'),r=M.getBoundingClientRect(),[k,ox,oz,d]=M._t,X=720,Z=-180;return [r.left+M.clientLeft+(X*k+ox)/d,r.top+M.clientTop+(Z*k+oz)/d,G.me.x,G.me.z]});console.log('map',m.join(' '));
await pg.touchscreen.tap(m[0],m[1]);await pg.waitForTimeout(500);await shot(3);console.log('after',await pg.evaluate(()=>[G.me.x,G.me.z,[...document.querySelectorAll('body *')].filter(e=>!e.children.length&&!e.hidden&&/[а-яё]/i.test(e.textContent)&&e.offsetParent&&!/^(SCRIPT|STYLE)$/.test(e.tagName)).map(e=>e.textContent.slice(0,40)).join('|')].join(' ')));
await b.close();srv.close();process.exit(0)
