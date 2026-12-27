import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R='/root/work/game',T='/root/work/av/tools/node_modules/three/build/',mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg'};
const srv=http.createServer((q,s)=>fs.readFile(path.join(R,decodeURI(q.url.split('?')[0])),(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[q.url.split('.').pop()]||''});s.end(d)})).listen(8156);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await b.newPage({viewport:{width:640,height:400}});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,500)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:T+(/core/.test(r.request().url())?'three.core.js':'three.module.js'),contentType:'text/javascript'}));
await pg.goto('http://localhost:8156/index.html#test');await pg.waitForFunction('window.READY||window.ERR',null,{timeout:60000});


const r=await pg.evaluate(async()=>{document.getElementById('load').hidden=true;G.size();G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false);const m=G.me,C=G.camera;m.x=-760;m.z=-330;m.y=G.gy(m.x,m.z);G.setTime('day');let n=0;G.frame(0,false);for(let k=0;k<200;k++)G.frame(.05,false);const o=[];const shot=(nm,x,y,z,tx,ty,tz)=>{const X=m.x,Z=m.z;m.x=x;m.z=z;G.frame(0,false);n=0;while(G.stream(m,400)&&n++<200);C.position.set(x,y,z);C.lookAt(tx,ty,tz);C.updateMatrixWorld();G.frame(0,false);C.position.set(x,y,z);C.lookAt(tx,ty,tz);C.updateMatrixWorld();for(let u=0;u<3;u++){G.post.reset();G.draw(C,0)}o.push([nm,document.getElementById('c').toDataURL('image/jpeg',.9)])};
const near=k=>G.moving.filter(c=>c.on&&(!k||c.k===k)).sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z))[0];const c=near('prius');{const s=Math.sin(c.h),q=Math.cos(c.h),y=G.gy(c.x,c.z);shot('taxi',c.x+s*4.6+q*2.4,y+1.7,c.z+q*4.6-s*2.4,c.x,y+.8,c.z)}
{let b=null,bs=0;for(let k=0;k<400;k++){G.uc(1/20,m);for(const c of G.moving)if(c.on&&Math.abs(c.st)>bs&&c.v>1){bs=Math.abs(c.st);if(bs>.25){b=c;break}}if(b)break}if(b){const s=Math.sin(b.h),q=Math.cos(b.h),y=G.gy(b.x,b.z);shot('turn',b.x+s*7+q*3,y+3.2,b.z+q*7-s*3,b.x,y+.6,b.z)}}
{const b=near();const y=G.gy(b.x,b.z);shot('road',b.x+14,y+7,b.z+14,b.x,y,b.z)}
m.x=-520;m.z=-412;m.y=G.gy(m.x,m.z);for(let k=0;k<160;k++)G.frame(.05,false);{const y=G.gy(-520,-412);shot('jaffa',-508,y+1.7,-404,-530,y+1.2,-418)}return o});
r.forEach(q=>fs.writeFileSync('/tmp/dr_'+q[0]+'.jpg',Buffer.from(q[1].split(',')[1],'base64')));console.log(r.map(q=>q[0]));await b.close();process.exit(0)

