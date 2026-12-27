// Ищет недопустимые и слишком яркие точки в кадре до обработки: node nan.mjs <вид[,вид]> <имя> ; ставит объект перед камерой
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');import fs from 'fs';import http from 'http';import path from 'path';
const R=process.env.ROOT||'/root/work/game',TT='/root/work/av/tools/node_modules/three/build/';const mt={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
const srv=http.createServer((q,s)=>{const p=path.join(R,decodeURI(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{s.writeHead(e?404:200,{'content-type':mt[p.split('.').pop()]||''});s.end(d)})}).listen(0);await new Promise(r=>srv.once('listening',r));const PO=srv.address().port;
const [,,kinds,out='n',time='gold']=process.argv;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await b.newPage({viewport:{width:1000,height:640}});pg.on('console',m=>{const t=m.text();if(/Shader Error/.test(t))console.log('[shader]',t.split('\n').filter(l=>/^ERROR|^>/.test(l)).join('\n').slice(0,900))});pg.on('pageerror',e=>console.log('[err]',e.stack.slice(0,700)));
await pg.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({body:fs.readFileSync(TT+(/core/.test(r.request().url())?'three.core.js':'three.module.js')),contentType:'text/javascript'}));
await pg.goto(`http://localhost:${PO}/index.html#test`);await pg.waitForFunction('window.READY||window.ERR',null,{timeout:110000});
const res=await pg.evaluate(async([kinds,time,ZM])=>{document.getElementById('load').hidden=true;G.size();G.renderer.setPixelRatio(1);G.renderer.setSize(innerWidth,innerHeight,false);
 const {THREE,scene,camera,renderer}=await import('./js/core.js'),V=await import('./js/veh.js');G.setTime(time);const m=G.me;m.x=612;m.z=-5;m.yaw=-1.5;m.yaw=-1.57;m.y=G.gy(m.x,m.z);G.frame(0,false);let n=0;while(G.stream(m,400)&&n++<200);for(let k=0;k<4;k++)G.frame(.05,false);
 const rt=new THREE.WebGLRenderTarget(1000,640,{type:THREE.FloatType,samples:4});const o={};
 for(const k of kinds.split(',')){const g=k==='street'?null:V.V[k].geo;let add=[];
  if(g){const S=/tram|bus/.test(k)?9:/pram|vespa|bike|cat|pigeon/.test(k)?2:4.6;const c=new THREE.Matrix4();const y=G.gy(-700,-545)+30;
   for(const [i,mat] of [[0,k==='vespa'&&V.vespaMat||V.vehMat],[1,V.vehGlass]]){if(!g[i].index.count)continue;const q=g[i].clone();q.setAttribute('ist',new THREE.InstancedBufferAttribute(new Float32Array(16).fill(0),4));const M=new THREE.InstancedMesh(q,mat,4);[0,1,2,3].forEach(j=>{c.makeRotationY(j*1.6+.5);c.setPosition(-700+(j-1.5)*S*.75,y,-545);M.setMatrixAt(j,c);M.setColorAt(j,new THREE.Color(...[[.8,.35,.02],[.8,.75,.65],[.1,.3,.35],[.5,.02,.02]][j]))});M.frustumCulled=false;scene.add(M);add.push(M)}
   camera.position.set(-700,y+S*.75*ZM,-545+S*1.7*ZM);camera.lookAt(-700,y+S*.2,-545)}
  camera.updateMatrixWorld();const P=await import('./js/post.js');const {U}=await import('./js/core.js');U.uCam.value.copy(camera.position);
  renderer.setRenderTarget(rt);renderer.render(scene,camera);const a=new Float32Array(1000*640*4);renderer.readRenderTargetPixels(rt,0,0,1000,640,a);let bad=0,hot=0,neg=0;for(let i=0;i<a.length;i+=4){let f=0;for(let j=0;j<3;j++){const v=a[i+j];if(!isFinite(v))f=1;else if(v>60)f=f||2;else if(v<-.001)f=f||3}if(f===1)bad++;else if(f===2)hot++;else if(f===3)neg++}
  renderer.setRenderTarget(null);P.post.reset();for(let i=0;i<4;i++)P.draw(camera,.016);const u=renderer.domElement.toDataURL('image/jpeg',.93);o[k]={bad,hot,neg,u};add.forEach(x=>scene.remove(x))}return o},[kinds,time,+(process.env.ZM||1)]);
for(const k in res){const r=res[k];console.log(k,'недопустимых',r.bad,'слишком ярких',r.hot,'отрицательных',r.neg);fs.writeFileSync(`/root/work/test/${out}_${k}.jpg`,Buffer.from(r.u.split(',')[1],'base64'))}
await b.close();srv.close();process.exit(0)
